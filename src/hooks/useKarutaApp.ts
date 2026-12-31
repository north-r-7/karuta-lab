import confetti from 'canvas-confetti';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getPartnerPoem, getPoemById } from '../data/poems';
import { audioService } from '../domain/audioService';
import { sanitizeKaraCount } from '../domain/deckBuilder';
import {
  MatchSessionEngine,
  type MatchResultSummary,
  type MatchViewSnapshot,
} from '../domain/matchSessionEngine';
import { createSoloPracticePatch } from '../domain/mobileUiHelpers';
import { translate } from '../i18n';
import {
  buildBackupFilename,
  MAX_BACKUP_BYTES,
  serializeAllProfilesBackup,
  serializeSingleProfileBackup,
  validateBackupJson,
  type ValidatedBackupPayload,
} from '../storage/backupService';
import { defaultStorageRepository } from '../storage/localStorageAdapter';
import { MAX_PROFILES } from '../storage/migration';
import type {
  CreateProfileInput,
  SingleProfileImportMode,
  StorageRepository,
  UpdateProfileMetaInput,
} from '../storage/storageRepository';
import type {
  AppStorageStateV3,
  Poem,
  PrimaryTabId,
  ProfileData,
  ProfileSettings,
  SkinId,
  ViewId,
} from '../types/models';

export type ResetModalMode = 'profile' | 'all' | null;

export interface UseKarutaAppOptions {
  onProfileCreated?: (newProfile: ProfileData) => void;
}

const INITIAL_MATCH_SNAPSHOT: MatchViewSnapshot = {
  active: false,
  fieldCards: [],
  remainField: 0,
  remainDeck: 0,
  playerTaken: 0,
  cpuTaken: 0,
  combo: 0,
  otetsukiCount: 0,
  karaAvoided: 0,
  currentPoem: null,
  isKara: false,
  roundDone: false,
  shownReadingText: null,
  kimarijiLen: 1,
  readProgressPct: 0,
  readerComment: '',
  reactionBadge: null,
  cutin: null,
  feedback: null,
  poppingCardId: null,
  shakingCard: null,
  result: null,
};

export function useKarutaApp(
  repository: StorageRepository = defaultStorageRepository,
  options?: UseKarutaAppOptions,
) {
  const [appState, setAppState] = useState<AppStorageStateV3>(() => repository.loadState());
  const [view, setView] = useState<ViewId>('home');
  const [lastPrimaryTab, setLastPrimaryTab] = useState<PrimaryTabId>('home');
  const [matchSnapshot, setMatchSnapshot] = useState<MatchViewSnapshot>(INITIAL_MATCH_SNAPSHOT);
  const [resultModalData, setResultModalData] = useState<MatchResultSummary | null>(null);
  const [selectedModalPoem, setSelectedModalPoem] = useState<Poem | null>(null);
  const [resetModalMode, setResetModalMode] = useState<ResetModalMode>(null);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [pendingBackupImport, setPendingBackupImport] = useState<ValidatedBackupPayload | null>(
    null,
  );
  const [backupImportError, setBackupImportError] = useState<string | null>(null);
  const [newlyCreatedProfileId, setNewlyCreatedProfileId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const downloadCleanupsRef = useRef<
    Array<{ timerId: ReturnType<typeof setTimeout>; url: string }>
  >([]);
  const engineRef = useRef<MatchSessionEngine | null>(null);
  const onProfileCreatedRef = useRef(options?.onProfileCreated);
  onProfileCreatedRef.current = options?.onProfileCreated;

  const profilesList: ProfileData[] = useMemo(() => {
    return Object.values(appState.profiles);
  }, [appState.profiles]);

  const activeProfile: ProfileData = useMemo(() => {
    return (
      appState.profiles[appState.activeProfileId] ??
      appState.profiles[Object.keys(appState.profiles)[0]]
    );
  }, [appState]);

  const activeProfileRef = useRef<ProfileData>(activeProfile);
  activeProfileRef.current = activeProfile;

  const appStateRef = useRef<AppStorageStateV3>(appState);
  appStateRef.current = appState;

  const viewRef = useRef<ViewId>(view);
  viewRef.current = view;

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = setTimeout(() => {
      toastTimerRef.current = null;
      setToastMessage(null);
    }, 2600);
  }, []);

  const triggerJsonDownload = useCallback((jsonText: string, filename: string) => {
    const blob = new Blob([jsonText], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    const timerId = setTimeout(() => {
      URL.revokeObjectURL(url);
      downloadCleanupsRef.current = downloadCleanupsRef.current.filter(
        (entry) => entry.timerId !== timerId,
      );
    }, 1000);
    downloadCleanupsRef.current.push({ timerId, url });
  }, []);

  // Apply skin attribute to <html> whenever active profile changes
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-skin', activeProfile.settings.skinId);
    }
  }, [activeProfile.settings.skinId]);

  // Instantiate MatchSessionEngine once and keep callbacks synchronized
  if (!engineRef.current) {
    engineRef.current = new MatchSessionEngine({
      onSnapshotChange: (snap) => setMatchSnapshot(snap),
    });
  }

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;

    engine.setCallbacks({
      onSnapshotChange: (snap) => setMatchSnapshot(snap),
      onPlaySfx: (type) => {
        audioService.playSfx(type, activeProfileRef.current.settings.soundOn);
      },
      onSpeakPoem: (text) => {
        const s = activeProfileRef.current.settings;
        audioService.speakText(text, { voiceOn: s.voiceOn, tempoId: s.tempoId });
      },
      onStopSpeech: () => {
        audioService.stopSpeech();
      },
      onMatchFinished: (updatedProfile, resultSummary) => {
        const nextState = repository.updateActiveProfile(() => updatedProfile);
        setAppState(nextState);
        setResultModalData(resultSummary);
        if (resultSummary.acc >= 60) {
          try {
            confetti({ particleCount: 75, spread: 70, origin: { y: 0.6 } });
          } catch {
            // Ignore canvas errors in headless environments
          }
        }
      },
    });
  }, [repository]);

  // Cleanup timers, pending blob URL revocations, and speech on unmount
  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        clearTimeout(toastTimerRef.current);
      }
      for (const entry of downloadCleanupsRef.current) {
        clearTimeout(entry.timerId);
        URL.revokeObjectURL(entry.url);
      }
      downloadCleanupsRef.current = [];
      engineRef.current?.dispose();
    };
  }, []);

  const stopActiveSessionForProfileChange = useCallback(() => {
    if (engineRef.current?.isActive()) {
      engineRef.current.abortGame();
    }
    audioService.stopSpeech();
    setResultModalData(null);
    setSelectedModalPoem(null);
    if (viewRef.current === 'arena') {
      setLastPrimaryTab('home');
      setView('home');
    }
  }, []);

  const updateSettings = useCallback(
    (patch: Partial<ProfileSettings>) => {
      const nextState = repository.updateActiveProfile((prof) => {
        const merged: ProfileSettings = {
          ...prof.settings,
          ...patch,
        };
        merged.karaCount = sanitizeKaraCount(merged.cardCount, merged.karaCount);
        return {
          ...prof,
          settings: merged,
        };
      });
      const updatedProfile = nextState.profiles[nextState.activeProfileId];
      if (updatedProfile) {
        engineRef.current?.syncSettings(updatedProfile.settings);
      }
      setAppState(nextState);
    },
    [repository],
  );

  const startNewGame = useCallback((overrideProfile?: ProfileData) => {
    const targetProfile = overrideProfile ?? activeProfileRef.current;
    setResultModalData(null);
    setView('arena');
    engineRef.current?.startNewGame(targetProfile);
  }, []);

  const switchTab = useCallback((nextTab: PrimaryTabId) => {
    if (engineRef.current?.isActive()) {
      engineRef.current.abortGame();
    }
    setResultModalData(null);
    setLastPrimaryTab(nextTab);
    setView(nextTab);
  }, []);

  const openSettings = useCallback(() => {
    if (engineRef.current?.isActive()) {
      engineRef.current.abortGame();
    }
    setResultModalData(null);
    setBackupImportError(null);
    setView('settings');
  }, []);

  const closeSettings = useCallback(() => {
    setResultModalData(null);
    setBackupImportError(null);
    setView(lastPrimaryTab);
  }, [lastPrimaryTab]);

  const toggleSettings = useCallback(() => {
    if (view === 'settings') {
      closeSettings();
    } else {
      openSettings();
    }
  }, [closeSettings, openSettings, view]);

  const startGameFromHome = useCallback(() => {
    engineRef.current?.abortGame();
    startNewGame();
  }, [startNewGame]);

  const startSoloPractice = useCallback(() => {
    const lang = activeProfileRef.current.settings.lang;
    const nextState = repository.updateActiveProfile((prof) => {
      const patch = createSoloPracticePatch(prof.settings);
      return {
        ...prof,
        settings: {
          ...prof.settings,
          ...patch,
        },
      };
    });
    setAppState(nextState);
    const updatedProfile = nextState.profiles[nextState.activeProfileId];
    engineRef.current?.abortGame();
    startNewGame(updatedProfile);
    showToast(translate(lang, 'home.lobby.quickSoloToast'));
  }, [repository, showToast, startNewGame]);

  const startWeakTraining = useCallback(() => {
    const lang = activeProfileRef.current.settings.lang;
    const nextState = repository.updateActiveProfile((prof) => {
      const nextCardCount = Math.min(prof.settings.cardCount, 20) as ProfileSettings['cardCount'];
      const nextSettings: ProfileSettings = {
        ...prof.settings,
        setMode: 'weak',
        cardCount: nextCardCount,
        karaCount: sanitizeKaraCount(nextCardCount, prof.settings.karaCount),
      };
      return {
        ...prof,
        settings: nextSettings,
      };
    });
    setAppState(nextState);
    const updatedProfile = nextState.profiles[nextState.activeProfileId];
    engineRef.current?.abortGame();
    startNewGame(updatedProfile);
    showToast(translate(lang, 'stats.trainWeakToast'));
  }, [repository, showToast, startNewGame]);

  const quitPlayToHome = useCallback(() => {
    engineRef.current?.abortGame();
    setResultModalData(null);
    setLastPrimaryTab('home');
    setView('home');
  }, []);

  const toggleSound = useCallback(() => {
    const current = activeProfileRef.current.settings;
    const nextSound = !current.soundOn;
    updateSettings({ soundOn: nextSound });
    showToast(translate(current.lang, nextSound ? 'toast.soundOn' : 'toast.soundOff'));
  }, [showToast, updateSettings]);

  const applySkin = useCallback(
    (skinId: SkinId) => {
      updateSettings({ skinId });
    },
    [updateSettings],
  );

  const selectPartnerPoet = useCallback(
    (poemId: number, withModalFeedback = false) => {
      const s = activeProfileRef.current.settings;
      updateSettings({ partnerPoemId: poemId });
      const poem = getPoemById(poemId);
      if (poem) {
        audioService.speakText(poem.quote, { voiceOn: s.voiceOn, tempoId: s.tempoId });
        if (withModalFeedback) {
          showToast(translate(s.lang, 'modal.poem.setPartnerToast', { author: poem.author }));
        } else {
          showToast(`${poem.author}「${poem.quote}」`);
        }
      }
    },
    [showToast, updateSettings],
  );

  const speakPartnerQuote = useCallback(() => {
    const s = activeProfileRef.current.settings;
    const partner = getPartnerPoem(s.partnerPoemId);
    audioService.speakText(partner.quote, { voiceOn: s.voiceOn, tempoId: s.tempoId });
    showToast(`${partner.author}「${partner.quote}」`);
  }, [showToast]);

  const speakFullPoem = useCallback((poem: Poem) => {
    const s = activeProfileRef.current.settings;
    audioService.speakText(`${poem.kamiRead}　${poem.shimoRead}`, {
      voiceOn: s.voiceOn,
      tempoId: s.tempoId,
    });
  }, []);

  const handleCardTap = useCallback((poemId: number, nativeTimestampMs?: number) => {
    engineRef.current?.handleCardTap(poemId, nativeTimestampMs);
  }, []);

  const handleReread = useCallback(() => {
    engineRef.current?.rereadCurrentPoem();
  }, []);

  const handleKaraPass = useCallback(() => {
    engineRef.current?.resolveKaraPass(true);
  }, []);

  const togglePlayHint = useCallback(() => {
    updateSettings({ showCardHint: !activeProfileRef.current.settings.showCardHint });
  }, [updateSettings]);

  // --- Multi-Profile Management ---
  const createProfile = useCallback(
    (input: CreateProfileInput) => {
      const prevIds = new Set(Object.keys(appStateRef.current.profiles));
      if (prevIds.size >= MAX_PROFILES) return;

      stopActiveSessionForProfileChange();
      const nextState = repository.createProfile(input);
      setAppState(nextState);
      setProfileModalOpen(false);

      const created = nextState.profiles[nextState.activeProfileId];
      if (created && !prevIds.has(created.meta.id)) {
        setNewlyCreatedProfileId(created.meta.id);
        onProfileCreatedRef.current?.(created);
        showToast(
          translate(created.settings.lang, 'modal.profile.createdToast', {
            name: created.meta.name,
          }),
        );
      }
    },
    [repository, showToast, stopActiveSessionForProfileChange],
  );

  const clearNewlyCreatedProfile = useCallback(() => {
    setNewlyCreatedProfileId(null);
  }, []);

  const updateProfileMeta = useCallback(
    (profileId: string, patch: UpdateProfileMetaInput) => {
      const nextState = repository.updateProfileMeta(profileId, patch);
      setAppState(nextState);
      const updated = nextState.profiles[profileId];
      if (updated) {
        if (profileId === nextState.activeProfileId) {
          engineRef.current?.syncSettings(updated.settings);
        }
        showToast(
          translate(activeProfileRef.current.settings.lang, 'modal.profile.updatedToast', {
            name: updated.meta.name,
          }),
        );
      }
    },
    [repository, showToast],
  );

  const switchProfile = useCallback(
    (profileId: string) => {
      if (profileId === appStateRef.current.activeProfileId) {
        setProfileModalOpen(false);
        return;
      }
      stopActiveSessionForProfileChange();
      const nextState = repository.switchProfile(profileId);
      setAppState(nextState);
      setProfileModalOpen(false);
      const nextProf = nextState.profiles[nextState.activeProfileId];
      if (nextProf) {
        showToast(
          translate(nextProf.settings.lang, 'modal.profile.switchedToast', {
            name: nextProf.meta.name,
          }),
        );
      }
    },
    [repository, showToast, stopActiveSessionForProfileChange],
  );

  const deleteProfile = useCallback(
    (profileId: string) => {
      const currentProfiles = appStateRef.current.profiles;
      if (Object.keys(currentProfiles).length <= 1) return;
      const targetName = currentProfiles[profileId]?.meta.name ?? '';
      if (profileId === appStateRef.current.activeProfileId) {
        stopActiveSessionForProfileChange();
      }
      const nextState = repository.deleteProfile(profileId);
      setAppState(nextState);
      const nextActive = nextState.profiles[nextState.activeProfileId];
      showToast(
        translate(nextActive?.settings.lang ?? 'ja', 'modal.profile.deletedToast', {
          name: targetName,
        }),
      );
    },
    [repository, showToast, stopActiveSessionForProfileChange],
  );

  // --- JSON Backup Export & Validated Import ---
  const exportAllBackupJson = useCallback(() => {
    const state = appStateRef.current;
    const lang = activeProfileRef.current.settings.lang;
    const json = serializeAllProfilesBackup(state);
    const filename = buildBackupFilename('all');
    triggerJsonDownload(json, filename);
    showToast(translate(lang, 'settings.data.exportAllToast'));
  }, [showToast, triggerJsonDownload]);

  const exportActiveProfileJson = useCallback(() => {
    const prof = activeProfileRef.current;
    const json = serializeSingleProfileBackup(prof);
    const filename = buildBackupFilename('single-profile', prof.meta.name);
    triggerJsonDownload(json, filename);
    showToast(
      translate(prof.settings.lang, 'settings.data.exportSingleToast', { name: prof.meta.name }),
    );
  }, [showToast, triggerJsonDownload]);

  const handleBackupFileSelected = useCallback(async (file: File) => {
    const lang = activeProfileRef.current.settings.lang;
    setBackupImportError(null);

    if (file.size > MAX_BACKUP_BYTES) {
      setBackupImportError(translate(lang, 'settings.data.importError.FILE_TOO_LARGE'));
      return;
    }

    let rawText: string;
    try {
      rawText = await file.text();
    } catch {
      setBackupImportError(translate(lang, 'settings.data.importError.READ_FAILED'));
      return;
    }

    const validation = validateBackupJson(rawText);
    if (!validation.ok) {
      setBackupImportError(
        translate(lang, `settings.data.importError.${validation.errorCode}`),
      );
      return;
    }

    setPendingBackupImport(validation.payload);
  }, []);

  const cancelBackupImport = useCallback(() => {
    setPendingBackupImport(null);
  }, []);

  const confirmBackupImport = useCallback(
    (singleMode: SingleProfileImportMode = 'add') => {
      if (!pendingBackupImport) return;
      stopActiveSessionForProfileChange();

      if (pendingBackupImport.scope === 'all') {
        const nextState = repository.replaceAllProfiles(pendingBackupImport.state);
        setAppState(nextState);
        setPendingBackupImport(null);
        setBackupImportError(null);
        const nextActive = nextState.profiles[nextState.activeProfileId];
        const count = Object.keys(nextState.profiles).length;
        showToast(
          translate(nextActive?.settings.lang ?? 'ja', 'settings.data.importDoneAllToast', {
            count,
          }),
        );
        return;
      }

      const canAdd = Object.keys(appStateRef.current.profiles).length < MAX_PROFILES;
      const effectiveMode: SingleProfileImportMode =
        singleMode === 'add' && canAdd ? 'add' : 'overwrite-active';
      const nextState = repository.importSingleProfile(
        pendingBackupImport.profile,
        effectiveMode,
      );
      setAppState(nextState);
      setPendingBackupImport(null);
      setBackupImportError(null);
      const nextActive = nextState.profiles[nextState.activeProfileId];
      showToast(
        translate(
          nextActive?.settings.lang ?? 'ja',
          effectiveMode === 'add'
            ? 'settings.data.importDoneAddToast'
            : 'settings.data.importDoneOverwriteToast',
          { name: pendingBackupImport.profile.meta.name },
        ),
      );
    },
    [pendingBackupImport, repository, showToast, stopActiveSessionForProfileChange],
  );

  // --- Data Reset (Active Profile vs All Data) ---
  const confirmReset = useCallback(() => {
    if (resetModalMode === 'profile') {
      const target = activeProfileRef.current;
      const nextState = repository.resetProfileStats(target.meta.id);
      setAppState(nextState);
      setResetModalMode(null);
      showToast(
        translate(target.settings.lang, 'stats.resetProfileDoneToast', {
          name: target.meta.name,
        }),
      );
    } else if (resetModalMode === 'all') {
      stopActiveSessionForProfileChange();
      const nextState = repository.resetAllData();
      setAppState(nextState);
      setResetModalMode(null);
      const nextActive = nextState.profiles[nextState.activeProfileId];
      showToast(translate(nextActive?.settings.lang ?? 'ja', 'stats.resetAllDoneToast'));
    }
  }, [repository, resetModalMode, showToast, stopActiveSessionForProfileChange]);

  const closePoemModal = useCallback(() => {
    audioService.stopSpeech();
    setSelectedModalPoem(null);
  }, []);

  return {
    appState,
    profilesList,
    activeProfile,
    view,
    lastPrimaryTab,
    matchSnapshot,
    resultModalData,
    selectedModalPoem,
    resetModalMode,
    profileModalOpen,
    pendingBackupImport,
    backupImportError,
    newlyCreatedProfileId,
    toastMessage,
    switchTab,
    openSettings,
    closeSettings,
    toggleSettings,
    updateSettings,
    applySkin,
    toggleSound,
    selectPartnerPoet,
    speakPartnerQuote,
    speakFullPoem,
    startGameFromHome,
    startSoloPractice,
    startNewGame,
    startWeakTraining,
    quitPlayToHome,
    handleCardTap,
    handleReread,
    handleKaraPass,
    togglePlayHint,
    setProfileModalOpen,
    createProfile,
    clearNewlyCreatedProfile,
    updateProfileMeta,
    switchProfile,
    deleteProfile,
    exportAllBackupJson,
    exportActiveProfileJson,
    handleBackupFileSelected,
    cancelBackupImport,
    confirmBackupImport,
    setBackupImportError,
    setResetModalMode,
    confirmReset,
    setSelectedModalPoem,
    closePoemModal,
    setResultModalData,
  };
}
