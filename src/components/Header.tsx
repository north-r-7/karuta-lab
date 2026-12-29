import { BarChart3, Home, Sparkles, Swords, Volume2, VolumeX } from 'lucide-react';
import { useTranslation, type TranslationKey } from '../i18n';
import type { TabId } from '../types/models';

interface HeaderProps {
  activeTab: TabId;
  soundOn: boolean;
  onSelectTab: (tab: TabId) => void;
  onToggleSound: () => void;
}

const NAV_ITEMS: ReadonlyArray<{
  tab: TabId;
  labelKey: TranslationKey;
  Icon: typeof Home;
}> = [
  { tab: 'home', labelKey: 'nav.home', Icon: Home },
  { tab: 'play', labelKey: 'nav.play', Icon: Swords },
  { tab: 'stats', labelKey: 'nav.stats', Icon: BarChart3 },
  { tab: 'zukan', labelKey: 'nav.zukan', Icon: Sparkles },
];

export function Header({ activeTab, soundOn, onSelectTab, onToggleSound }: HeaderProps) {
  const { t } = useTranslation();

  return (
    <header className="surface sticky top-0 z-30 shadow-sm">
      <div className="max-w-6xl mx-auto px-2.5 sm:px-5 h-14 flex items-center justify-between gap-1.5 sm:gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl btn-accent flex items-center justify-center font-mincho font-extrabold text-base sm:text-lg shrink-0 shadow-sm">
            {t('app.logoChar')}
          </div>
          <div className="truncate hidden min-[440px]:block">
            <div className="font-extrabold text-sm sm:text-base tracking-tight leading-tight truncate">
              {t('app.title')}
            </div>
            <div className="text-[11px] text-muted hidden sm:block">{t('app.subtitle')}</div>
          </div>
        </div>

        <nav className="flex items-center gap-1 sm:gap-1.5 shrink-0" aria-label="Main Navigation">
          {NAV_ITEMS.map(({ tab, labelKey, Icon }) => {
            const isActive = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => onSelectTab(tab)}
                className={`px-2 sm:px-3.5 py-1.5 rounded-lg text-[11px] sm:text-sm font-bold flex items-center gap-1 sm:gap-1.5 whitespace-nowrap shrink-0 transition ${
                  isActive ? 'btn-accent shadow-sm' : 'surface-alt hover:opacity-80'
                }`}
              >
                <Icon className="hidden min-[390px]:block w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                <span>{t(labelKey)}</span>
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleSound}
            title={t('header.soundToggleTitle')}
            aria-label={t('header.soundToggleTitle')}
            className="p-2 rounded-lg surface-alt hover:opacity-80 transition"
          >
            {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </header>
  );
}
