import { lazy, Suspense } from 'react';
import { BackupImportConfirmModal } from './components/BackupImportConfirmModal';
import { Header } from './components/Header';
import { MobileBottomNav } from './components/MobileBottomNav';
import { PoemDetailModal } from './components/PoemDetailModal';
import { ProfileManagerModal } from './components/ProfileManagerModal';
import { ResetConfirmModal } from './components/ResetConfirmModal';
import { ResultModal } from './components/ResultModal';
import { getPoemById } from './data/poems';
import { shouldShowMobileBottomNav } from './domain/mobileUiHelpers';
import { useKarutaApp } from './hooks/useKarutaApp';
import { I18nContext, useCreateI18nValue } from './i18n';
import { HomeView } from './views/HomeView';
import { PlayArenaView } from './views/PlayArenaView';
import { SettingsView } from './views/SettingsView';
import { TrainView } from './views/TrainView';
import { ZukanView } from './views/ZukanView';

const StatsView = lazy(() => import('./views/StatsView'));

export function App() {
  const app = useKarutaApp();
  const i18nValue = useCreateI18nValue(app.activeProfile.settings.lang);
  const hasBottomNav = shouldShowMobileBottomNav(app.view);

  return (
    <I18nContext.Provider value={i18nValue}>
      <Header
        activeView={app.view}
        activeProfile={app.activeProfile}
        soundOn={app.activeProfile.settings.soundOn}
        onSelectTab={app.switchTab}
        onOpenProfileModal={() => app.setProfileModalOpen(true)}
        onToggleSound={app.toggleSound}
        onToggleSettings={app.toggleSettings}
      />

      <main
        className={`max-w-6xl mx-auto px-3 sm:px-5 pt-3 sm:pt-5 ${
          hasBottomNav
            ? 'pb-[calc(5.25rem+env(safe-area-inset-bottom,0px))] md:pb-10'
            : 'pb-[max(1.5rem,env(safe-area-inset-bottom,0px))]'
        }`}
      >
        {app.view === 'home' && (
          <HomeView
            profile={app.activeProfile}
            profileCount={app.profilesList.length}
            onUpdateSettings={app.updateSettings}
            onSpeakPartner={app.speakPartnerQuote}
            onOpenProfileModal={() => app.setProfileModalOpen(true)}
            onOpenZukan={() => app.switchTab('zukan')}
            onOpenSettings={app.openSettings}
            onStartGame={app.startGameFromHome}
            onStartSoloPractice={app.startSoloPractice}
          />
        )}

        {app.view === 'train' && (
          <TrainView profile={app.activeProfile} onTrainWeak={app.startWeakTraining} />
        )}

        {app.view === 'arena' && (
          <PlayArenaView
            settings={app.activeProfile.settings}
            snapshot={app.matchSnapshot}
            onCardTap={app.handleCardTap}
            onReread={app.handleReread}
            onKaraPass={app.handleKaraPass}
            onToggleHint={app.togglePlayHint}
            onQuit={app.quitPlayToHome}
          />
        )}

        {app.view === 'stats' && (
          <Suspense
            fallback={
              <div className="surface rounded-2xl p-8 text-center text-sm text-muted">
                読み込み中...
              </div>
            }
          >
            <StatsView
              profile={app.activeProfile}
              onTrainWeak={app.startWeakTraining}
              onOpenSettings={app.openSettings}
            />
          </Suspense>
        )}

        {app.view === 'zukan' && (
          <ZukanView
            perPoem={app.activeProfile.matchStats.perPoem}
            onSelectPoem={(poem) => app.setSelectedModalPoem(poem)}
          />
        )}

        {app.view === 'settings' && (
          <SettingsView
            activeProfile={app.activeProfile}
            profileCount={app.profilesList.length}
            backupImportError={app.backupImportError}
            onOpenProfileModal={() => app.setProfileModalOpen(true)}
            onUpdateSettings={app.updateSettings}
            onApplySkin={app.applySkin}
            onExportAllJson={app.exportAllBackupJson}
            onExportActiveProfileJson={app.exportActiveProfileJson}
            onSelectBackupFile={app.handleBackupFileSelected}
            onOpenResetProfileModal={() => app.setResetModalMode('profile')}
            onOpenResetAllModal={() => app.setResetModalMode('all')}
            onBack={app.closeSettings}
          />
        )}
      </main>

      <MobileBottomNav activeView={app.view} onSelectTab={app.switchTab} />

      <ResultModal
        result={app.resultModalData}
        onRetry={() => app.startNewGame()}
        onViewStats={() => {
          app.setResultModalData(null);
          app.switchTab('stats');
        }}
        onGoHome={() => {
          app.setResultModalData(null);
          app.switchTab('home');
        }}
        onDismiss={() => app.setResultModalData(null)}
      />

      <PoemDetailModal
        poem={app.selectedModalPoem}
        stat={
          app.selectedModalPoem
            ? app.activeProfile.matchStats.perPoem[app.selectedModalPoem.id]
            : undefined
        }
        onClose={app.closePoemModal}
        onSpeak={app.speakFullPoem}
        onSetPartner={(id) => {
          app.selectPartnerPoet(id, true);
          const next = getPoemById(id);
          if (next) app.setSelectedModalPoem(next);
        }}
      />

      <ProfileManagerModal
        open={app.profileModalOpen}
        profiles={app.profilesList}
        activeProfileId={app.activeProfile.meta.id}
        onClose={() => app.setProfileModalOpen(false)}
        onSwitchProfile={app.switchProfile}
        onCreateProfile={app.createProfile}
        onUpdateProfileMeta={app.updateProfileMeta}
        onDeleteProfile={app.deleteProfile}
      />

      <BackupImportConfirmModal
        payload={app.pendingBackupImport}
        currentProfileCount={app.profilesList.length}
        activeProfileName={app.activeProfile.meta.name}
        onCancel={app.cancelBackupImport}
        onConfirm={app.confirmBackupImport}
      />

      <ResetConfirmModal
        mode={app.resetModalMode}
        activeProfileName={app.activeProfile.meta.name}
        profileCount={app.profilesList.length}
        onCancel={() => app.setResetModalMode(null)}
        onConfirm={app.confirmReset}
      />

      {app.toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full bg-gray-900 text-white text-xs font-bold shadow-lg max-w-[90vw] text-center ${
            hasBottomNav
              ? 'bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] md:bottom-5'
              : 'bottom-[max(1.25rem,env(safe-area-inset-bottom,0px))]'
          }`}
        >
          {app.toastMessage}
        </div>
      )}
    </I18nContext.Provider>
  );
}
