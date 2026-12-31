import type { ProfileSettings, ViewId } from '../types/models';
import { sanitizeKaraCount } from './deckBuilder';

/**
 * Returns true when the mobile bottom navigation bar should be rendered.
 * During match play ('arena'), the bottom navigation is hidden so the card arena
 * gets maximum vertical space without accidental tab taps.
 */
export function shouldShowMobileBottomNav(view: ViewId): boolean {
  return view !== 'arena';
}

/**
 * Builds a settings patch for 1-tap Solo Practice quick start from the mobile home lobby,
 * switching opponentMode to 'solo' while keeping cardCount/karaCount valid.
 */
export function createSoloPracticePatch(settings: ProfileSettings): Partial<ProfileSettings> {
  return {
    opponentMode: 'solo',
    karaCount: sanitizeKaraCount(settings.cardCount, settings.karaCount),
  };
}
