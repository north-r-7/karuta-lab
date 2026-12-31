import { shouldShowMobileBottomNav } from '../domain/mobileUiHelpers';
import { useTranslation } from '../i18n';
import type { PrimaryTabId, ViewId } from '../types/models';
import { PRIMARY_NAV_ITEMS } from './Header';

interface MobileBottomNavProps {
  activeView: ViewId;
  onSelectTab: (tab: PrimaryTabId) => void;
}

export function MobileBottomNav({ activeView, onSelectTab }: MobileBottomNavProps) {
  const { t } = useTranslation();

  if (!shouldShowMobileBottomNav(activeView)) {
    return null;
  }

  return (
    <nav
      aria-label={t('header.mobileNavAria')}
      className="md:hidden fixed inset-x-0 bottom-0 z-30 surface border-t shadow-[0_-4px_16px_rgba(0,0,0,0.08)] pb-[env(safe-area-inset-bottom,0px)] pl-[env(safe-area-inset-left,0px)] pr-[env(safe-area-inset-right,0px)]"
    >
      <div className="grid grid-cols-4 max-w-lg mx-auto px-1.5 py-1 gap-1">
        {PRIMARY_NAV_ITEMS.map(({ tab, labelKey, Icon }) => {
          const isActive = activeView === tab;
          return (
            <button
              key={tab}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onSelectTab(tab)}
              className={`min-h-[52px] rounded-xl px-1 py-1.5 flex flex-col items-center justify-center gap-0.5 transition ${
                isActive ? 'btn-accent shadow-sm' : 'text-muted hover:opacity-85'
              }`}
            >
              <Icon aria-hidden="true" className="w-5 h-5 shrink-0" />
              <span className="text-[11px] font-extrabold leading-tight whitespace-nowrap">
                {t(labelKey)}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
