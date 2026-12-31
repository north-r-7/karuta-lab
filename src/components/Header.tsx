import { BarChart3, BookOpen, Home, Settings, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { getPartnerPoem } from '../data/poems';
import { useTranslation, type TranslationKey } from '../i18n';
import type { PrimaryTabId, ProfileData, ViewId } from '../types/models';
import { PoetAvatar } from './PoetAvatar';

interface HeaderProps {
  activeView: ViewId;
  activeProfile: ProfileData;
  soundOn: boolean;
  onSelectTab: (tab: PrimaryTabId) => void;
  onOpenProfileModal: () => void;
  onToggleSound: () => void;
  onToggleSettings: () => void;
}

export const PRIMARY_NAV_ITEMS: ReadonlyArray<{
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
  activeProfile,
  soundOn,
  onSelectTab,
  onOpenProfileModal,
  onToggleSound,
  onToggleSettings,
}: HeaderProps) {
  const { t } = useTranslation();
  const isSettingsActive = activeView === 'settings';
  const partner = getPartnerPoem(activeProfile.settings.partnerPoemId);
  const profileAriaLabel = t('header.profileSwitchAria', { name: activeProfile.meta.name });

  return (
    <header className="surface sticky top-0 z-30 shadow-sm pt-[env(safe-area-inset-top,0px)]">
      <div className="max-w-6xl mx-auto px-3 sm:px-5 h-14 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          className="flex items-center gap-2 min-w-0 text-left hover:opacity-90 transition min-h-10"
        >
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl btn-accent flex items-center justify-center font-mincho font-extrabold text-base sm:text-lg shrink-0 shadow-sm">
            {t('app.logoChar')}
          </div>
          <div className="min-w-0">
            <div className="font-extrabold text-xs min-[390px]:text-sm sm:text-base tracking-tight leading-tight truncate">
              {t('app.title')}
            </div>
            <div className="text-[11px] text-muted hidden lg:block truncate">
              {t('app.subtitle')}
            </div>
          </div>
        </button>

        <nav
          className="hidden md:flex items-center gap-1.5 shrink-0"
          aria-label={t('header.navAria')}
        >
          {PRIMARY_NAV_ITEMS.map(({ tab, labelKey, Icon }) => {
            const isActive = activeView === tab;
            return (
              <button
                key={tab}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onSelectTab(tab)}
                className={`px-3.5 py-2 rounded-lg text-sm font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition min-h-10 ${
                  isActive ? 'btn-accent shadow-sm' : 'surface-alt hover:opacity-80'
                }`}
              >
                <Icon aria-hidden="true" className="w-4 h-4 shrink-0" />
                <span>{t(labelKey)}</span>
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenProfileModal}
            aria-label={profileAriaLabel}
            title={profileAriaLabel}
            className="px-2 sm:px-2.5 py-1.5 rounded-xl surface-alt hover:opacity-85 transition flex items-center gap-1.5 min-h-10"
          >
            <PoetAvatar
              poem={partner}
              sizeClass="w-5 h-5"
              shapeClass="rounded-full"
              textSizeClass="text-[10px]"
              alt=""
              className="border border-amber-400/80"
            />
            <span className="max-w-[4.5rem] min-[420px]:max-w-[6rem] sm:max-w-[7rem] truncate text-[11px] sm:text-xs font-extrabold">
              {activeProfile.meta.name}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            aria-pressed={soundOn}
            aria-label={t('header.soundToggleTitle')}
            className="w-10 h-10 rounded-xl surface-alt hover:opacity-80 transition flex items-center justify-center shrink-0"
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
            className={`w-10 h-10 rounded-xl transition flex items-center justify-center shrink-0 ${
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
