import { Crown, Layers, Palette, Play, Sparkles } from 'lucide-react';
import {
  BADGES,
  FEATURED_POEMS,
  FIELD_COUNTS,
  getPartnerPoem,
  GOSHIKI_COLORS,
  KARA_COUNTS,
  OPPONENT_MODES,
  resolveAssetUrl,
  SET_MODES,
  SKINS,
  TEMPO_IDS,
} from '../data/poems';
import { getMaxKaraCount } from '../domain/deckBuilder';
import { computeGlobalAvgMs, getCollectedCount, getRankInfo } from '../domain/progression';
import { useTranslation } from '../i18n';
import { PoetCard } from '../components/PoetCard';
import type { ProfileData, ProfileSettings, SkinId } from '../types/models';

interface HomeViewProps {
  profile: ProfileData;
  onUpdateSettings: (patch: Partial<ProfileSettings>) => void;
  onApplySkin: (skinId: SkinId) => void;
  onSelectPartner: (poemId: number) => void;
  onSpeakPartner: () => void;
  onOpenZukan: () => void;
  onStartGame: () => void;
}

export function HomeView({
  profile,
  onUpdateSettings,
  onApplySkin,
  onSelectPartner,
  onSpeakPartner,
  onOpenZukan,
  onStartGame,
}: HomeViewProps) {
  const { t } = useTranslation();
  const { settings, matchStats, progression } = profile;

  const partner = getPartnerPoem(settings.partnerPoemId);
  const partnerArtUrl = resolveAssetUrl(
    partner.hasArt ? partner.art : (FEATURED_POEMS[0]?.art ?? ''),
  );
  const rank = getRankInfo(progression.xp);
  const collectedCount = getCollectedCount(matchStats.perPoem);
  const overallAcc =
    matchStats.totalRounds > 0
      ? Math.round((matchStats.totalTaken / matchStats.totalRounds) * 100)
      : null;
  const globalAvgMs = computeGlobalAvgMs(matchStats.perPoem);
  const maxKara = getMaxKaraCount(settings.cardCount);

  return (
    <section className="space-y-5">
      {/* Partner Poet & Player Rank Banner */}
      <div className="surface rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-3.5 min-w-0">
          <button
            type="button"
            onClick={onSpeakPartner}
            title={t('home.partnerVoiceTitle')}
            className="relative shrink-0 group"
          >
            <img
              src={partnerArtUrl}
              alt={t('home.partnerAlt')}
              fetchPriority="high"
              className="w-16 h-20 rounded-2xl object-cover object-top border-2 border-amber-400 shadow-md group-hover:scale-105 transition"
            />
            <span
              className={`absolute -top-1.5 -left-1.5 px-1.5 py-0.5 rounded-md text-[10px] font-black rarity-${partner.rarity}`}
            >
              {partner.rarity}
            </span>
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold btn-accent">
                {t(`rank.${rank.current.id}.label`)} Lv.{rank.level}
              </span>
              <span className="text-xs font-extrabold">
                {t('home.partnerLabel', { author: partner.author, epithet: partner.epithet })}
              </span>
              <span className="text-[11px] font-bold text-muted">
                {t(`rank.${rank.current.id}.title`)}
              </span>
            </div>
            <p className="text-xs text-muted mt-1 line-clamp-1">「{partner.quote}」</p>
            <div className="mt-2 flex items-center gap-2">
              <div className="w-36 sm:w-48 h-2 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
                <div
                  className="h-full btn-accent transition-all duration-300"
                  style={{ width: `${rank.pct}%` }}
                />
              </div>
              <span className="text-[11px] font-semibold text-muted">
                {rank.next
                  ? `${progression.xp} / ${rank.next.minXp} XP`
                  : `${progression.xp} XP (MAX)`}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4 sm:gap-5 w-full md:w-auto justify-between md:justify-end border-t md:border-t-0 pt-3 md:pt-0 border-gray-200/50 shrink-0">
          <div className="text-center">
            <div className="text-[11px] text-muted font-semibold">{t('home.stat.collected')}</div>
            <div className="text-lg font-extrabold text-amber-500">{collectedCount} / 100</div>
          </div>
          <div className="text-center">
            <div className="text-[11px] text-muted font-semibold">{t('home.stat.accuracy')}</div>
            <div className="text-lg font-extrabold text-accent">
              {overallAcc !== null ? `${overallAcc}%` : '--%'}
            </div>
          </div>
          <div className="text-center">
            <div className="text-[11px] text-muted font-semibold">{t('home.stat.speed')}</div>
            <div className="text-lg font-extrabold">
              {globalAvgMs !== null ? `${(globalAvgMs / 1000).toFixed(2)}秒` : '--秒'}
            </div>
          </div>
          <div className="text-center">
            <div className="text-[11px] text-muted font-semibold">{t('home.stat.badges')}</div>
            <div className="text-lg font-extrabold">
              {progression.unlockedBadges.length} / {BADGES.length}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Game Rules & Difficulty */}
        <div className="lg:col-span-7 space-y-5">
          {/* Card Count & Kara-fuda */}
          <div className="surface rounded-2xl p-4 sm:p-5 space-y-4 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-extrabold text-base flex items-center gap-2">
                <Layers className="w-5 h-5 text-accent" />
                {t('home.rules.heading')}
              </h2>
              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-accent-soft text-accent">
                {t('home.rules.deckSummary', {
                  cardCount: settings.cardCount,
                  karaCount: settings.karaCount,
                })}
              </span>
            </div>

            {/* Field Cards */}
            <div>
              <div className="block text-xs font-bold text-muted mb-2">
                {t('home.rules.fieldLabel')}
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {FIELD_COUNTS.map((count) => {
                  const active = settings.cardCount === count;
                  return (
                    <button
                      key={count}
                      type="button"
                      onClick={() => onUpdateSettings({ cardCount: count })}
                      className={`py-2 px-2 rounded-xl text-xs font-extrabold border transition ${
                        active
                          ? 'btn-accent border-transparent shadow-sm'
                          : 'surface-alt hover:opacity-80'
                      }`}
                    >
                      {count}枚
                      <span className="block text-[10px] font-normal opacity-75">
                        {t(`home.field.${count}.sub`)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Kara-fuda */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-muted">{t('home.rules.karaLabel')}</span>
                <span className="text-[11px] text-muted">
                  {maxKara === 0
                    ? t('home.rules.karaNoteZero')
                    : t('home.rules.karaNoteMax', { maxKara })}
                </span>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {KARA_COUNTS.map((kara) => {
                  const disabled = kara > maxKara;
                  const active = settings.karaCount === kara;
                  return (
                    <button
                      key={kara}
                      type="button"
                      disabled={disabled}
                      onClick={() => onUpdateSettings({ karaCount: kara })}
                      className={`py-2 px-2 rounded-xl text-xs font-extrabold border transition ${
                        disabled
                          ? 'opacity-30 cursor-not-allowed surface-alt'
                          : active
                            ? 'btn-accent border-transparent shadow-sm'
                            : 'surface-alt hover:opacity-80'
                      }`}
                    >
                      {kara}枚
                      <span className="block text-[10px] font-normal opacity-75">
                        {t(`home.kara.${kara}.sub`)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Deck Set Selection */}
            <div>
              <div className="block text-xs font-bold text-muted mb-2">
                {t('home.rules.setLabel')}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {SET_MODES.map((mode) => {
                  const active = settings.setMode === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => onUpdateSettings({ setMode: mode })}
                      className={`py-2 px-2 rounded-xl text-xs font-bold border transition ${
                        active
                          ? 'btn-accent border-transparent shadow-sm'
                          : 'surface-alt hover:opacity-80'
                      }`}
                    >
                      {t(`home.set.${mode}`)}
                    </button>
                  );
                })}
              </div>

              {settings.setMode === 'goshiki' && (
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {GOSHIKI_COLORS.map((color) => {
                    const active = settings.goshikiColor === color;
                    return (
                      <button
                        key={color}
                        type="button"
                        onClick={() => onUpdateSettings({ goshikiColor: color })}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold border flex items-center gap-1.5 transition ${
                          active ? 'btn-accent border-transparent' : 'surface-alt'
                        }`}
                      >
                        <span className={`w-3 h-3 rounded-full goshiki-${color}`} />
                        {t('home.goshikiOption', { color: t(`color.${color}`) })}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Opponent, Tempo & Kids Assist */}
          <div className="surface rounded-2xl p-4 sm:p-5 space-y-4 shadow-sm">
            <h2 className="font-extrabold text-base flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-accent" />
              {t('home.mode.heading')}
            </h2>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {OPPONENT_MODES.map((opp) => {
                const active = settings.opponentMode === opp;
                return (
                  <button
                    key={opp}
                    type="button"
                    onClick={() => onUpdateSettings({ opponentMode: opp })}
                    className={`py-2 px-2 rounded-xl text-xs font-extrabold border transition ${
                      active
                        ? 'btn-accent border-transparent shadow-sm'
                        : 'surface-alt hover:opacity-80'
                    }`}
                  >
                    {t(`home.opp.${opp}.label`)}
                    <span className="block text-[10px] font-normal opacity-75">
                      {t(`home.opp.${opp}.sub`)}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Reading Tempo */}
            <div>
              <div className="block text-xs font-bold text-muted mb-1.5">
                {t('home.tempo.heading')}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {TEMPO_IDS.map((tempo) => {
                  const active = settings.tempoId === tempo;
                  return (
                    <button
                      key={tempo}
                      type="button"
                      onClick={() => onUpdateSettings({ tempoId: tempo })}
                      className={`py-1.5 px-2 rounded-xl text-xs font-bold border transition ${
                        active
                          ? 'btn-accent border-transparent shadow-sm'
                          : 'surface-alt hover:opacity-80'
                      }`}
                    >
                      {t(`home.tempo.${tempo}`)}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <label className="surface-alt rounded-xl p-2.5 flex items-center justify-between cursor-pointer">
                <div>
                  <div className="text-xs font-bold">{t('home.assist.hiragana.title')}</div>
                  <div className="text-[11px] text-muted">{t('home.assist.hiragana.desc')}</div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.hiraganaOnly}
                  onChange={(e) => onUpdateSettings({ hiraganaOnly: e.target.checked })}
                  className="w-4 h-4 accent-emerald-600"
                />
              </label>

              <label className="surface-alt rounded-xl p-2.5 flex items-center justify-between cursor-pointer">
                <div>
                  <div className="text-xs font-bold">{t('home.assist.horizontal.title')}</div>
                  <div className="text-[11px] text-muted">{t('home.assist.horizontal.desc')}</div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.horizontalText}
                  onChange={(e) => onUpdateSettings({ horizontalText: e.target.checked })}
                  className="w-4 h-4 accent-emerald-600"
                />
              </label>

              <label className="surface-alt rounded-xl p-2.5 flex items-center justify-between cursor-pointer">
                <div>
                  <div className="text-xs font-bold">{t('home.assist.kimariji.title')}</div>
                  <div className="text-[11px] text-muted">{t('home.assist.kimariji.desc')}</div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.showKimariji}
                  onChange={(e) => onUpdateSettings({ showKimariji: e.target.checked })}
                  className="w-4 h-4 accent-emerald-600"
                />
              </label>

              <label className="surface-alt rounded-xl p-2.5 flex items-center justify-between cursor-pointer">
                <div>
                  <div className="text-xs font-bold">{t('home.assist.hint.title')}</div>
                  <div className="text-[11px] text-muted">{t('home.assist.hint.desc')}</div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.showCardHint}
                  onChange={(e) => onUpdateSettings({ showCardHint: e.target.checked })}
                  className="w-4 h-4 accent-emerald-600"
                />
              </label>

              <label className="surface-alt rounded-xl p-2.5 flex items-center justify-between cursor-pointer sm:col-span-2">
                <div>
                  <div className="text-xs font-bold">{t('home.assist.voice.title')}</div>
                  <div className="text-[11px] text-muted">{t('home.assist.voice.desc')}</div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.voiceOn}
                  onChange={(e) => onUpdateSettings({ voiceOn: e.target.checked })}
                  className="w-4 h-4 accent-emerald-600"
                />
              </label>
            </div>
          </div>
        </div>

        {/* Right: Featured Poets & Skins */}
        <div className="lg:col-span-5 space-y-5">
          {/* Featured Poets Selector */}
          <div className="surface rounded-2xl p-4 sm:p-5 space-y-3 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-extrabold text-base flex items-center gap-2">
                <Crown className="w-5 h-5 text-amber-500" />
                {t('home.gallery.heading')}
              </h2>
              <button
                type="button"
                onClick={onOpenZukan}
                className="text-[11px] font-extrabold text-accent hover:underline"
              >
                {t('home.gallery.viewAll')}
              </button>
            </div>
            <p className="text-[11px] text-muted -mt-1">{t('home.gallery.caption')}</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-2.5">
              {FEATURED_POEMS.map((poem) => (
                <PoetCard
                  key={poem.id}
                  variant="showcase"
                  poem={poem}
                  selected={poem.id === settings.partnerPoemId}
                  onSelect={onSelectPartner}
                />
              ))}
            </div>
          </div>

          {/* Skin Selector */}
          <div className="surface rounded-2xl p-4 sm:p-5 space-y-3 shadow-sm">
            <h2 className="font-extrabold text-base flex items-center gap-2">
              <Palette className="w-5 h-5 text-accent" />
              {t('home.skin.heading')}
            </h2>
            <div className="grid grid-cols-2 gap-2.5">
              {SKINS.map((sk) => {
                const selected = sk.id === settings.skinId;
                return (
                  <button
                    key={sk.id}
                    type="button"
                    onClick={() => onApplySkin(sk.id)}
                    className={`text-left rounded-2xl p-3 border-2 transition ${
                      selected
                        ? 'border-accent bg-accent-soft shadow-sm'
                        : 'surface-alt border-transparent hover:border-gray-300'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 mb-1.5">
                      {sk.swatch.map((colorHex) => (
                        <span
                          key={colorHex}
                          className="w-4 h-4 rounded-full border border-black/15"
                          style={{ background: colorHex }}
                        />
                      ))}
                    </div>
                    <div className="font-extrabold text-xs">{t(`skin.${sk.id}.name`)}</div>
                    <div className="text-[10px] text-muted">{t(`skin.${sk.id}.desc`)}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Start Game CTA */}
          <button
            type="button"
            onClick={onStartGame}
            className="w-full py-4 rounded-2xl btn-accent font-extrabold text-lg shadow-lg flex items-center justify-center gap-2.5"
          >
            <Play className="w-6 h-6 fill-current" />
            {t('home.startGame')}
          </button>
        </div>
      </div>
    </section>
  );
}
