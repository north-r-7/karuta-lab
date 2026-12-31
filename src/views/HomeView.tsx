import {
  Compass,
  Flag,
  Layers,
  Play,
  SlidersHorizontal,
  Sparkles,
  Users,
  Volume2,
} from 'lucide-react';
import { useState } from 'react';
import { PoetAvatar } from '../components/PoetAvatar';
import { RuleBottomSheetModal } from '../components/RuleBottomSheetModal';
import {
  BADGES,
  FIELD_COUNTS,
  getPartnerPoem,
  GOSHIKI_COLORS,
  KARA_COUNTS,
  OPPONENT_MODES,
  SET_MODES,
} from '../data/poems';
import { getMaxKaraCount } from '../domain/deckBuilder';
import { computeGlobalAvgMs, getCollectedCount, getRankInfo } from '../domain/progression';
import { useTranslation } from '../i18n';
import type { ProfileData, ProfileSettings } from '../types/models';

interface HomeViewProps {
  profile: ProfileData;
  profileCount: number;
  onUpdateSettings: (patch: Partial<ProfileSettings>) => void;
  onSpeakPartner: () => void;
  onOpenProfileModal: () => void;
  onOpenZukan: () => void;
  onOpenSettings: () => void;
  onStartGame: () => void;
  onStartSoloPractice: () => void;
}

export function HomeView({
  profile,
  profileCount,
  onUpdateSettings,
  onSpeakPartner,
  onOpenProfileModal,
  onOpenZukan,
  onOpenSettings,
  onStartGame,
  onStartSoloPractice,
}: HomeViewProps) {
  const { t } = useTranslation();
  const [ruleSheetOpen, setRuleSheetOpen] = useState(false);
  const { meta, settings, matchStats, progression } = profile;

  const partner = getPartnerPoem(settings.partnerPoemId);
  const rank = getRankInfo(progression.xp);
  const collectedCount = getCollectedCount(matchStats.perPoem);
  const overallAcc =
    matchStats.totalRounds > 0
      ? Math.round((matchStats.totalTaken / matchStats.totalRounds) * 100)
      : null;
  const globalAvgMs = computeGlobalAvgMs(matchStats.perPoem);
  const maxKara = getMaxKaraCount(settings.cardCount);
  const hasKimarijiAssist = settings.showKimariji || settings.showCardHint;

  const setChipLabel =
    settings.setMode === 'goshiki'
      ? t('home.lobby.chip.goshiki', { color: t(`color.${settings.goshikiColor}`) })
      : t(`home.set.${settings.setMode}`);

  return (
    <>
      {/* =========================================================
          Mobile First-View Lobby (< 768px / md:hidden)
         ========================================================= */}
      <section className="md:hidden space-y-2.5">
        {/* 1. Partner Poet Hero */}
        <div className="surface rounded-2xl p-3 space-y-2.5 shadow-sm">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onSpeakPartner}
              aria-label={t('home.partnerVoiceTitle')}
              title={t('home.partnerVoiceTitle')}
              className="relative shrink-0 group"
            >
              <PoetAvatar
                poem={partner}
                sizeClass="w-16 h-20"
                shapeClass="rounded-2xl"
                textSizeClass="text-2xl"
                alt={t('home.partnerAlt')}
                priority
                className="border-2 border-amber-400 shadow-md group-active:scale-95 transition"
              />
              <span
                className={`absolute -top-1.5 -left-1.5 px-1.5 py-0.5 rounded-md text-[10px] font-black rarity-${partner.rarity}`}
              >
                {partner.rarity}
              </span>
              <span
                aria-hidden="true"
                className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full btn-accent flex items-center justify-center shadow"
              >
                <Volume2 className="w-3 h-3" />
              </span>
            </button>

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={onOpenProfileModal}
                  aria-label={t('header.profileSwitchAria', { name: meta.name })}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full surface-alt text-[11px] font-extrabold"
                >
                  <Users aria-hidden="true" className="w-3 h-3 text-accent shrink-0" />
                  <span className="truncate max-w-[6.5rem]">{meta.name}</span>
                  <span className="text-[10px] font-bold text-accent">
                    {t('home.profileSwitch', { count: profileCount })}
                  </span>
                </button>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-extrabold btn-accent">
                  {t(`rank.${rank.current.id}.label`)} Lv.{rank.level}
                </span>
              </div>

              <div className="flex items-center justify-between gap-1.5">
                <span className="text-xs font-extrabold truncate">
                  {partner.author}
                  <span className="text-[11px] font-bold text-muted ml-1">
                    （{partner.epithet}）
                  </span>
                </span>
                <button
                  type="button"
                  onClick={onOpenZukan}
                  className="text-[11px] font-extrabold text-accent shrink-0 hover:underline"
                >
                  {t('home.partnerChange')}
                </button>
              </div>

              <p className="text-[11px] text-muted line-clamp-1">「{partner.quote}」</p>

              <div className="flex items-center gap-2 pt-0.5">
                <div className="flex-1 h-1.5 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
                  <div
                    className="h-full btn-accent transition-all duration-300"
                    style={{ width: `${rank.pct}%` }}
                  />
                </div>
                <span className="text-[10px] font-semibold text-muted shrink-0">
                  {rank.next
                    ? `${progression.xp}/${rank.next.minXp} XP`
                    : `${progression.xp} XP`}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-1 pt-2 border-t border-[var(--border-color)] text-center">
            <div>
              <div className="text-[10px] text-muted font-semibold">{t('home.stat.collected')}</div>
              <div className="text-xs font-extrabold text-amber-500">{collectedCount}/100</div>
            </div>
            <div>
              <div className="text-[10px] text-muted font-semibold">{t('home.stat.accuracy')}</div>
              <div className="text-xs font-extrabold text-accent">
                {overallAcc !== null ? `${overallAcc}%` : '--%'}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-muted font-semibold">{t('home.stat.speed')}</div>
              <div className="text-xs font-extrabold">
                {globalAvgMs !== null ? `${(globalAvgMs / 1000).toFixed(2)}秒` : '--秒'}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-muted font-semibold">{t('home.stat.badges')}</div>
              <div className="text-xs font-extrabold">
                {progression.unlockedBadges.length}/{BADGES.length}
              </div>
            </div>
          </div>
        </div>

        {/* 2. Main Match Card (Rule Summary Chips + 1-Tap Start CTA + Change Rules Sheet Trigger) */}
        <div className="surface rounded-2xl p-3.5 space-y-2.5 shadow-sm">
          <div className="space-y-1.5">
            <div className="text-xs font-extrabold text-muted flex items-center gap-1.5">
              <Layers aria-hidden="true" className="w-3.5 h-3.5 text-accent" />
              {t('home.lobby.matchHeading')}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="px-2.5 py-1 rounded-lg bg-accent-soft text-accent text-xs font-extrabold">
                {t(`home.opp.${settings.opponentMode}.label`)}
              </span>
              <span className="px-2.5 py-1 rounded-lg surface-alt text-xs font-extrabold">
                {t('home.lobby.chip.cards', { count: settings.cardCount })}
              </span>
              <span className="px-2.5 py-1 rounded-lg surface-alt text-xs font-bold">
                {setChipLabel}
              </span>
              <span className="px-2.5 py-1 rounded-lg surface-alt text-xs font-bold">
                {t('home.lobby.chip.kara', { count: settings.karaCount })}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onStartGame}
            className="w-full py-3.5 rounded-2xl btn-accent font-extrabold text-base shadow-lg flex items-center justify-center gap-2 min-h-[52px]"
          >
            <Play aria-hidden="true" className="w-5 h-5 fill-current" />
            {t('home.startGame')}
          </button>

          <button
            type="button"
            onClick={() => setRuleSheetOpen(true)}
            className="w-full py-2.5 px-3 rounded-xl surface-alt font-extrabold text-xs flex items-center justify-center gap-1.5 hover:opacity-85 transition min-h-11"
          >
            <SlidersHorizontal aria-hidden="true" className="w-4 h-4 text-accent" />
            {t('home.lobby.changeRules')}
          </button>
        </div>

        {/* 3. Sub-Cards (2 Immediate Quick Actions: Solo Practice & Poet Zukan) */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onStartSoloPractice}
            className="surface rounded-2xl p-3 text-left flex items-center gap-2.5 shadow-sm hover:opacity-90 transition min-h-[60px]"
          >
            <span className="w-9 h-9 rounded-xl bg-accent-soft text-accent flex items-center justify-center shrink-0">
              <Compass aria-hidden="true" className="w-5 h-5" />
            </span>
            <span className="min-w-0">
              <span className="block text-xs font-extrabold truncate">
                {t('home.lobby.quickSolo.title')}
              </span>
              <span className="block text-[10px] text-muted truncate mt-0.5">
                {t('home.lobby.quickSolo.sub')}
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenZukan}
            className="surface rounded-2xl p-3 text-left flex items-center gap-2.5 shadow-sm hover:opacity-90 transition min-h-[60px]"
          >
            <span className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-500 flex items-center justify-center shrink-0">
              <Sparkles aria-hidden="true" className="w-5 h-5" />
            </span>
            <span className="min-w-0">
              <span className="block text-xs font-extrabold truncate">
                {t('home.lobby.quickZukan.title')}
              </span>
              <span className="block text-[10px] text-muted truncate mt-0.5">
                {t('home.lobby.quickZukan.sub', { collected: collectedCount })}
              </span>
            </span>
          </button>
        </div>

        {/* 4. Compact 1-Line Environment & Assist Summary Strip */}
        <button
          type="button"
          onClick={onOpenSettings}
          className="w-full surface rounded-xl px-3 py-2.5 flex items-center justify-between gap-2 text-left shadow-sm hover:opacity-90 transition min-h-11"
        >
          <span className="flex items-center gap-1.5 min-w-0 text-[11px] font-bold text-muted">
            <SlidersHorizontal aria-hidden="true" className="w-3.5 h-3.5 text-accent shrink-0" />
            <span className="truncate">
              {t(`home.tempo.${settings.tempoId}`)} ・{' '}
              {settings.voiceOn ? t('home.envSummary.voiceOn') : t('home.envSummary.voiceOff')} ・{' '}
              {hasKimarijiAssist ? t('home.envSummary.assistOn') : t('home.envSummary.assistOff')}
            </span>
          </span>
          <span className="text-[11px] font-extrabold text-accent shrink-0">
            {t('home.lobby.envStripLabel')}
          </span>
        </button>
      </section>

      {/* =========================================================
          Tablet & Desktop Full Layout (>= 768px / hidden md:block)
         ========================================================= */}
      <section className="hidden md:block space-y-5">
        {/* Partner Poet & Player Rank Banner */}
        <div className="surface rounded-2xl p-5 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 shadow-sm">
          <div className="flex items-center gap-3.5 min-w-0">
            <button
              type="button"
              onClick={onSpeakPartner}
              aria-label={t('home.partnerVoiceTitle')}
              title={t('home.partnerVoiceTitle')}
              className="relative shrink-0 group"
            >
              <PoetAvatar
                poem={partner}
                sizeClass="w-16 h-20"
                shapeClass="rounded-2xl"
                textSizeClass="text-2xl"
                alt={t('home.partnerAlt')}
                priority
                className="border-2 border-amber-400 shadow-md group-hover:scale-105 transition"
              />
              <span
                className={`absolute -top-1.5 -left-1.5 px-1.5 py-0.5 rounded-md text-[10px] font-black rarity-${partner.rarity}`}
              >
                {partner.rarity}
              </span>
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap mb-1">
                <button
                  type="button"
                  onClick={onOpenProfileModal}
                  aria-label={t('header.profileSwitchAria', { name: meta.name })}
                  className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full surface-alt text-xs font-extrabold hover:opacity-85 transition"
                >
                  <Users aria-hidden="true" className="w-3.5 h-3.5 text-accent shrink-0" />
                  <span className="truncate max-w-[13rem]">{meta.name}</span>
                  <span className="text-[10px] font-bold text-accent">
                    {t('home.profileSwitch', { count: profileCount })}
                  </span>
                </button>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold btn-accent">
                  {t(`rank.${rank.current.id}.label`)} Lv.{rank.level}
                </span>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-extrabold">
                  {t('home.partnerLabel', { author: partner.author, epithet: partner.epithet })}
                </span>
                <button
                  type="button"
                  onClick={onOpenZukan}
                  className="text-[11px] font-extrabold text-accent hover:underline"
                >
                  {t('home.partnerChange')}
                </button>
              </div>
              <div className="text-[11px] font-bold text-muted mt-0.5">
                {t(`rank.${rank.current.id}.title`)}
              </div>
              <p className="text-xs text-muted mt-0.5 line-clamp-1">「{partner.quote}」</p>
              <div className="mt-2 flex items-center gap-2">
                <div className="w-48 h-2 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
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

          <div className="flex items-center gap-5 w-full lg:w-auto justify-between lg:justify-end border-t lg:border-t-0 pt-3 lg:pt-0 border-[var(--border-color)] shrink-0">
            <div className="text-center">
              <div className="text-[11px] text-muted font-semibold">{t('home.stat.collected')}</div>
              <div className="text-lg font-extrabold text-amber-500 whitespace-nowrap">
                {collectedCount} / 100
              </div>
            </div>
            <div className="text-center">
              <div className="text-[11px] text-muted font-semibold">{t('home.stat.accuracy')}</div>
              <div className="text-lg font-extrabold text-accent whitespace-nowrap">
                {overallAcc !== null ? `${overallAcc}%` : '--%'}
              </div>
            </div>
            <div className="text-center">
              <div className="text-[11px] text-muted font-semibold">{t('home.stat.speed')}</div>
              <div className="text-lg font-extrabold whitespace-nowrap">
                {globalAvgMs !== null ? `${(globalAvgMs / 1000).toFixed(2)}秒` : '--秒'}
              </div>
            </div>
            <div className="text-center">
              <div className="text-[11px] text-muted font-semibold">{t('home.stat.badges')}</div>
              <div className="text-lg font-extrabold whitespace-nowrap">
                {progression.unlockedBadges.length} / {BADGES.length}
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Match Rules & Opponent Selection */}
          <div className="lg:col-span-7 space-y-5">
            {/* Card Count, Kara-fuda & Set Selection */}
            <div className="surface rounded-2xl p-5 space-y-4 shadow-sm">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h2 className="font-extrabold text-base flex items-center gap-2">
                  <Layers aria-hidden="true" className="w-5 h-5 text-accent" />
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
                <div className="grid grid-cols-6 gap-2">
                  {FIELD_COUNTS.map((count) => {
                    const active = settings.cardCount === count;
                    return (
                      <button
                        key={count}
                        type="button"
                        aria-pressed={active}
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
                <div className="flex items-center justify-between mb-2 gap-2 flex-wrap">
                  <span className="text-xs font-bold text-muted">{t('home.rules.karaLabel')}</span>
                  <span className="text-[11px] text-muted">
                    {maxKara === 0
                      ? t('home.rules.karaNoteZero')
                      : t('home.rules.karaNoteMax', { maxKara })}
                  </span>
                </div>
                <div className="grid grid-cols-6 gap-2">
                  {KARA_COUNTS.map((kara) => {
                    const disabled = kara > maxKara;
                    const active = settings.karaCount === kara;
                    return (
                      <button
                        key={kara}
                        type="button"
                        disabled={disabled}
                        aria-pressed={active}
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
                <div className="grid grid-cols-5 gap-2">
                  {SET_MODES.map((mode) => {
                    const active = settings.setMode === mode;
                    return (
                      <button
                        key={mode}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onUpdateSettings({ setMode: mode })}
                        className={`py-2 px-1.5 rounded-xl text-xs font-bold border whitespace-nowrap transition ${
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
                          aria-pressed={active}
                          onClick={() => onUpdateSettings({ goshikiColor: color })}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold border flex items-center gap-1.5 transition ${
                            active ? 'btn-accent border-transparent' : 'surface-alt'
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className={`w-3 h-3 rounded-full goshiki-${color}`}
                          />
                          {t('home.goshikiOption', { color: t(`color.${color}`) })}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Opponent Mode */}
            <div className="surface rounded-2xl p-5 space-y-3.5 shadow-sm">
              <h2 className="font-extrabold text-base flex items-center gap-2">
                <Sparkles aria-hidden="true" className="w-5 h-5 text-accent" />
                {t('home.mode.heading')}
              </h2>

              <div className="grid grid-cols-5 gap-2">
                {OPPONENT_MODES.map((opp) => {
                  const active = settings.opponentMode === opp;
                  return (
                    <button
                      key={opp}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onUpdateSettings({ opponentMode: opp })}
                      className={`py-2.5 px-2 rounded-xl text-xs font-extrabold border transition ${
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
            </div>
          </div>

          {/* Right: Start CTA, Environment Summary & Mission Slot */}
          <div className="lg:col-span-5 space-y-5">
            {/* Start Game CTA */}
            <button
              type="button"
              onClick={onStartGame}
              className="w-full py-4 rounded-2xl btn-accent font-extrabold text-lg shadow-lg flex items-center justify-center gap-2.5"
            >
              <Play aria-hidden="true" className="w-6 h-6 fill-current" />
              {t('home.startGame')}
            </button>

            {/* Current Environment & Learning Assist Summary */}
            <div className="surface rounded-2xl p-5 space-y-3 shadow-sm">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h2 className="font-extrabold text-sm flex items-center gap-2">
                  <SlidersHorizontal aria-hidden="true" className="w-4 h-4 text-accent" />
                  {t('home.envSummary.heading')}
                </h2>
                <button
                  type="button"
                  onClick={onOpenSettings}
                  className="text-xs font-extrabold text-accent hover:underline"
                >
                  {t('home.envSummary.openSettings')}
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                <span className="px-2.5 py-1 rounded-lg surface-alt text-[11px] font-bold">
                  {t('home.envSummary.skin', { skin: t(`skin.${settings.skinId}.name`) })}
                </span>
                <span className="px-2.5 py-1 rounded-lg surface-alt text-[11px] font-bold">
                  {t('home.envSummary.tempo', { tempo: t(`home.tempo.${settings.tempoId}`) })}
                </span>
                <span className="px-2.5 py-1 rounded-lg surface-alt text-[11px] font-bold">
                  {settings.voiceOn ? t('home.envSummary.voiceOn') : t('home.envSummary.voiceOff')}
                </span>
                <span className="px-2.5 py-1 rounded-lg surface-alt text-[11px] font-bold">
                  {settings.hiraganaOnly
                    ? t('home.envSummary.scriptHiragana')
                    : t('home.envSummary.scriptKanji')}
                </span>
                <span className="px-2.5 py-1 rounded-lg surface-alt text-[11px] font-bold">
                  {settings.horizontalText
                    ? t('home.envSummary.dirHorizontal')
                    : t('home.envSummary.dirVertical')}
                </span>
                <span
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                    hasKimarijiAssist ? 'bg-accent-soft text-accent' : 'surface-alt text-muted'
                  }`}
                >
                  {hasKimarijiAssist
                    ? t('home.envSummary.assistOn')
                    : t('home.envSummary.assistOff')}
                </span>
              </div>
            </div>

            {/* Missions Slot (Phase 3 Placeholder) */}
            <div className="surface rounded-2xl p-5 space-y-2.5 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-extrabold text-sm flex items-center gap-2">
                  <Flag aria-hidden="true" className="w-4 h-4 text-amber-500" />
                  {t('home.mission.heading')}
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-accent-soft text-accent">
                  {t('home.mission.comingSoonBadge')}
                </span>
              </div>
              <p className="text-xs text-muted leading-relaxed">{t('home.mission.desc')}</p>
              <div>
                <button
                  type="button"
                  onClick={onOpenZukan}
                  className="text-xs font-extrabold text-accent hover:underline"
                >
                  {t('home.mission.openZukan')}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <RuleBottomSheetModal
        open={ruleSheetOpen}
        settings={settings}
        onClose={() => setRuleSheetOpen(false)}
        onUpdateSettings={onUpdateSettings}
        onStartGame={onStartGame}
      />
    </>
  );
}
