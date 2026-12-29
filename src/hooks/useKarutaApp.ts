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
import { translate } from '../i18n';
import { defaultStorageRepository } from '../storage/localStorageAdapter';
import type { StorageRepository } from '../storage/storageRepository';
import type {
  AppStorageStateV3,
  Poem,
  PrimaryTabId,
  ProfileData,
  ProfileSettings,
  SkinId,
  ViewId,
} from '../types/models';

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

export function useKarutaApp(repository: StorageRepository = defaultStorageRepository) {
  const [appState, setAppState] = useState<AppStorageStateV3>(() => repository.loadState());
  const [view, setView] = useState<ViewId>('home');
  const [lastPrimaryTab, setLastPrimaryTab] = useState<PrimaryTabId>('home');
  const [matchSnapshot, setMatchSnapshot] = useState<MatchViewSnapshot>(INITIAL_MATCH_SNAPSHOT);
  const [resultModalData, setResultModalData] = useState<MatchResultSummary | null>(null);
  const [selectedModalPoem, setSelectedModalPoem] = useState<Poem | null>(null);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const engineRef = useRef<MatchSessionEngine | null>(null);

  const activeProfile: ProfileData = useMemo(() => {
    return (
      appState.profiles[appState.activeProfileId] ??
      appState.profiles[Object.keys(appState.profiles)[0]]
    );
  }, [appState]);

  const activeProfileRef = useRef<ProfileData>(activeProfile);
  activeProfileRef.current = activeProfile;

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

  // Apply skin attribute to <html> whenever active profile's skinId changes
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

  // Cleanup timers and speech on unmount
  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        clearTimeout(toastTimerRef.current);
      }
      engineRef.current?.dispose();
    };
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
    setView('settings');
  }, []);

  const closeSettings = useCallback(() => {
    setResultModalData(null);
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

  const exportStatsJson = useCallback(() => {
    const prof = activeProfileRef.current;
    const exportPayload = {
      xp: prof.progression.xp,
      ...prof.matchStats,
      unlockedBadges: prof.progression.unlockedBadges,
    };
    const blob = new Blob([JSON.stringify(exportPayload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'karuta_lab_stats.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast(translate(prof.settings.lang, 'stats.exportJsonToast'));
  }, [showToast]);

  const confirmResetStats = useCallback(() => {
    const lang = activeProfileRef.current.settings.lang;
    const nextState = repository.resetProfileStats(activeProfileRef.current.meta.id);
    setAppState(nextState);
    setResetModalOpen(false);
    showToast(translate(lang, 'stats.resetDoneToast'));
  }, [repository, showToast]);

  const closePoemModal = useCallback(() => {
    audioService.stopSpeech();
    setSelectedModalPoem(null);
  }, []);

  return {
    activeProfile,
    view,
    lastPrimaryTab,
    matchSnapshot,
    resultModalData,
    selectedModalPoem,
    resetModalOpen,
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
    startNewGame,
    startWeakTraining,
    quitPlayToHome,
    handleCardTap,
    handleReread,
    handleKaraPass,
    togglePlayHint,
    exportStatsJson,
    setResetModalOpen,
    confirmResetStats,
    setSelectedModalPoem,
    closePoemModal,
    setResultModalData,
  };
}
