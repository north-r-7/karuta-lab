import { BarChart3, BookOpen, Home, Settings, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { useTranslation, type TranslationKey } from '../i18n';
import type { PrimaryTabId, ViewId } from '../types/models';

interface HeaderProps {
  activeView: ViewId;
  soundOn: boolean;
  onSelectTab: (tab: PrimaryTabId) => void;
  onToggleSound: () => void;
  onToggleSettings: () => void;
}

const NAV_ITEMS: ReadonlyArray<{
  tab: PrimaryTabId;
  labelKey: TranslationKey;
  Icon: typeof Home;
}> = [
  { tab: 'home', labelKey: 'nav.home', Icon: Home },
  { tab: 'train', labelKey: 'nav.train', Icon: BookOpen },
  { tab: 'stats', labelKey: 'nav.stats', Icon: BarChart3 },
  { tab: 'zukan', labelKey: 'nav.zukan', Icon: Sparkles },
];

export function Header({
  activeView,
  soundOn,
  onSelectTab,
  onToggleSound,
  onToggleSettings,
}: HeaderProps) {
  const { t } = useTranslation();
  const isSettingsActive = activeView === 'settings';

  return (
    <header className="surface sticky top-0 z-30 shadow-sm">
      <div className="max-w-6xl mx-auto px-2 sm:px-5 h-14 flex items-center justify-between gap-1 sm:gap-2">
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          className="flex items-center gap-2 min-w-0 text-left hover:opacity-90 transition"
        >
          <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-xl btn-accent flex items-center justify-center font-mincho font-extrabold text-sm sm:text-lg shrink-0 shadow-sm">
            {t('app.logoChar')}
          </div>
          <div className="truncate hidden min-[520px]:block">
            <div className="font-extrabold text-sm sm:text-base tracking-tight leading-tight truncate">
              {t('app.title')}
            </div>
            <div className="text-[11px] text-muted hidden md:block">{t('app.subtitle')}</div>
          </div>
        </button>

        <nav
          className="flex items-center gap-1 sm:gap-1.5 shrink-0"
          aria-label={t('header.navAria')}
        >
          {NAV_ITEMS.map(({ tab, labelKey, Icon }) => {
            const isActive = activeView === tab;
            return (
              <button
                key={tab}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onSelectTab(tab)}
                className={`px-2 sm:px-3.5 py-1.5 rounded-lg text-[11px] sm:text-sm font-bold flex items-center gap-1 sm:gap-1.5 whitespace-nowrap shrink-0 transition ${
                  isActive ? 'btn-accent shadow-sm' : 'surface-alt hover:opacity-80'
                }`}
              >
                <Icon
                  aria-hidden="true"
                  className="hidden min-[430px]:block w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0"
                />
                <span>{t(labelKey)}</span>
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleSound}
            aria-pressed={soundOn}
            aria-label={t('header.soundToggleTitle')}
            className="p-1.5 sm:p-2 rounded-lg surface-alt hover:opacity-80 transition"
          >
            {soundOn ? (
              <Volume2 aria-hidden="true" className="w-4 h-4" />
            ) : (
              <VolumeX aria-hidden="true" className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={onToggleSettings}
            aria-current={isSettingsActive ? 'page' : undefined}
            aria-label={t('header.settingsTitle')}
            className={`p-1.5 sm:p-2 rounded-lg transition ${
              isSettingsActive ? 'btn-accent shadow-sm' : 'surface-alt hover:opacity-80'
            }`}
          >
            <Settings aria-hidden="true" className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
