import { describe, expect, it } from 'vitest';
import { translate } from '../../i18n';
import { createDefaultProfile } from '../../storage/migration';
import type { ViewId } from '../../types/models';
import { createSoloPracticePatch, shouldShowMobileBottomNav } from '../mobileUiHelpers';

describe('mobileUiHelpers & mobile UI i18n keys', () => {
  it('hides mobile bottom navigation only during active play arena view', () => {
    const visibleViews: ViewId[] = ['home', 'train', 'stats', 'zukan', 'settings'];
    for (const view of visibleViews) {
      expect(shouldShowMobileBottomNav(view)).toBe(true);
    }
    expect(shouldShowMobileBottomNav('arena')).toBe(false);
  });

  it('creates a valid solo practice settings patch preserving card/kara constraints', () => {
    const profile = createDefaultProfile({ lang: 'ja' });
    const patchFromCpu = createSoloPracticePatch({
      ...profile.settings,
      opponentMode: 'hard',
      cardCount: 100,
      karaCount: 30,
    });
    expect(patchFromCpu.opponentMode).toBe('solo');
    expect(patchFromCpu.karaCount).toBe(0);

    const patchNormal = createSoloPracticePatch({
      ...profile.settings,
      opponentMode: 'normal',
      cardCount: 20,
      karaCount: 10,
    });
    expect(patchNormal.opponentMode).toBe('solo');
    expect(patchNormal.karaCount).toBe(10);
  });

  it('resolves all newly added mobile lobby and bottom sheet i18n keys without uninterpolated tokens', () => {
    expect(translate('ja', 'header.mobileNavAria')).toBe('モバイルメインナビゲーション');
    expect(translate('ja', 'home.lobby.changeRules')).toBe('ルール・対戦相手をかえる');
    expect(translate('ja', 'home.lobby.chip.cards', { count: 20 })).toBe('場札20枚');
    expect(translate('ja', 'home.lobby.chip.kara', { count: 5 })).toBe('空札5枚');
    expect(translate('ja', 'home.lobby.chip.goshiki', { color: '青' })).toBe('五色:青');
    expect(translate('ja', 'home.lobby.quickSolo.title')).toBe('ひとりで練習');
    expect(translate('ja', 'home.lobby.quickZukan.sub', { collected: 12 })).toBe(
      '獲得 12 / 100首',
    );
    expect(translate('ja', 'home.ruleSheet.title')).toBe('ルール・対戦相手をかえる');
    expect(translate('ja', 'home.ruleSheet.startWithRules')).toBe('このルールで対局スタート！');
  });
});
