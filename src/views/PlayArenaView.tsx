import { RotateCcw, ShieldCheck } from 'lucide-react';
import { KarutaCard } from '../components/KarutaCard';
import { PoetAvatar } from '../components/PoetAvatar';
import { getPartnerPoem, resolveAssetUrl } from '../data/poems';
import type { MatchViewSnapshot } from '../domain/matchSessionEngine';
import { useTranslation } from '../i18n';
import type { ProfileSettings } from '../types/models';

interface PlayArenaViewProps {
  settings: ProfileSettings;
  snapshot: MatchViewSnapshot;
  onCardTap: (poemId: number, nativeTimestampMs: number) => void;
  onReread: () => void;
  onKaraPass: () => void;
  onToggleHint: () => void;
  onQuit: () => void;
}

export function PlayArenaView({
  settings,
  snapshot,
  onCardTap,
  onReread,
  onKaraPass,
  onToggleHint,
  onQuit,
}: PlayArenaViewProps) {
  const { t } = useTranslation();

  const partner = getPartnerPoem(settings.partnerPoemId);

  const count = snapshot.fieldCards.length;
  let colsClass = 'grid-cols-2 sm:grid-cols-5';
  let compact = false;
  if (count <= 10) {
    colsClass = 'grid-cols-2 sm:grid-cols-5';
  } else if (count <= 20) {
    colsClass = 'grid-cols-3 sm:grid-cols-5 lg:grid-cols-5';
    compact = true;
  } else if (count <= 30) {
    colsClass = 'grid-cols-3 sm:grid-cols-5 lg:grid-cols-6';
    compact = true;
  } else {
    colsClass = 'grid-cols-3 sm:grid-cols-5 md:grid-cols-8 lg:grid-cols-10';
    compact = true;
  }

  const renderReadingContent = () => {
    if (snapshot.shownReadingText === null) {
      return t('play.waiting');
    }
    if (settings.showKimariji) {
      const chars = Array.from(snapshot.shownReadingText);
      const part1 = chars.slice(0, snapshot.kimarijiLen).join('');
      const part2 = chars.slice(snapshot.kimarijiLen).join('');
      return (
        <>
          <span className="kimariji-badge px-1 rounded font-extrabold">{part1}</span>
          <span>{part2}</span>
        </>
      );
    }
    return snapshot.shownReadingText;
  };

  return (
    <section className="space-y-3 sm:space-y-4">
      {/* Top HUD */}
      <div className="surface rounded-2xl p-2.5 sm:p-4 flex flex-col min-[520px]:flex-row min-[520px]:items-center justify-between gap-2.5 shadow-sm">
        <div className="grid grid-cols-5 min-[520px]:flex items-center gap-1.5 sm:gap-5 text-center min-[520px]:text-left">
          <div className="min-w-0">
            <div className="text-[9px] sm:text-[10px] font-bold text-muted truncate">
              {t('play.hud.remainField')}
            </div>
            <div className="text-sm sm:text-lg font-extrabold text-accent whitespace-nowrap">
              {snapshot.remainField}枚
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-[9px] sm:text-[10px] font-bold text-muted truncate">
              {t('play.hud.remainDeck')}
            </div>
            <div className="text-sm sm:text-lg font-extrabold whitespace-nowrap">
              {snapshot.remainDeck}首
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-[9px] sm:text-[10px] font-bold text-muted truncate">
              {t('play.hud.score')}
            </div>
            <div className="text-sm sm:text-lg font-extrabold whitespace-nowrap">
              {settings.opponentMode === 'solo'
                ? `${snapshot.playerTaken}枚`
                : `${snapshot.playerTaken} - ${snapshot.cpuTaken}`}
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-[9px] sm:text-[10px] font-bold text-muted truncate">
              {t('play.hud.combo')}
            </div>
            <div className="text-sm sm:text-lg font-extrabold text-amber-500 whitespace-nowrap">
              {snapshot.combo}
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-[9px] sm:text-[10px] font-bold text-muted truncate">
              {t('play.hud.otetsuki')}
            </div>
            <div className="text-sm sm:text-lg font-extrabold text-rose-500 whitespace-nowrap">
              {snapshot.otetsukiCount}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleHint}
            className="flex-1 min-[520px]:flex-none px-3 py-2 rounded-xl surface-alt text-xs font-bold hover:opacity-80 min-h-10 whitespace-nowrap"
          >
            {settings.showCardHint ? t('play.hintOn') : t('play.hintOff')}
          </button>
          <button
            type="button"
            onClick={onQuit}
            className="px-3.5 py-2 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400 text-xs font-bold hover:bg-rose-500/25 min-h-10 whitespace-nowrap"
          >
            {t('play.quit')}
          </button>
        </div>
      </div>

      {/* Reading Stage */}
      <div className="surface rounded-2xl p-3 sm:p-5 shadow-sm relative overflow-hidden">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-4">
          {/* Desktop Partner Portrait */}
          <div className="hidden sm:block relative shrink-0 pb-1">
            <PoetAvatar
              poem={partner}
              sizeClass="w-20 h-24"
              shapeClass="rounded-2xl"
              textSizeClass="text-2xl"
              alt={t('home.partnerAlt')}
              className="border-2 border-amber-400 shadow-md"
            />
            <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap px-2 py-0.5 rounded-full text-[10px] font-extrabold btn-accent shadow">
              {partner.author}
            </span>
          </div>

          <div className="flex-1 w-full space-y-2 min-w-0">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 min-w-0">
                <PoetAvatar
                  poem={partner}
                  sizeClass="w-8 h-8"
                  shapeClass="rounded-xl"
                  textSizeClass="text-xs"
                  alt=""
                  className="sm:hidden border border-amber-400 shadow-sm"
                />
                <span className="text-xs font-bold text-accent leading-snug">
                  {snapshot.readerComment}
                </span>
              </div>

              {snapshot.reactionBadge && (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 shrink-0">
                  反応 {(snapshot.reactionBadge.reactionMs / 1000).toFixed(2)}秒
                  {snapshot.reactionBadge.combo >= 3
                    ? ` 🔥${snapshot.reactionBadge.combo}コンボ`
                    : ''}
                </span>
              )}
            </div>

            {/* Live Reading Text */}
            <div className="surface-alt rounded-xl px-3.5 py-2.5 sm:px-4 sm:py-3 min-h-[54px] sm:min-h-[62px] flex items-center justify-center sm:justify-start">
              <p className="font-mincho text-base sm:text-2xl font-bold tracking-wide sm:tracking-wider leading-relaxed text-center sm:text-left">
                {renderReadingContent()}
              </p>
            </div>

            {/* Reading Progress & Controls */}
            <div className="flex items-center justify-between gap-2.5 pt-0.5">
              <div className="flex-1 min-w-[3.5rem] h-2 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
                <div
                  className="h-full btn-accent transition-all duration-100"
                  style={{ width: `${snapshot.readProgressPct}%` }}
                />
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={onReread}
                  className="px-2.5 sm:px-3 py-2 rounded-xl surface-alt text-xs font-bold flex items-center gap-1 hover:opacity-80 min-h-10 whitespace-nowrap"
                >
                  <RotateCcw aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />
                  <span>{t('play.reread')}</span>
                </button>
                <button
                  type="button"
                  onClick={onKaraPass}
                  className="px-2.5 sm:px-3 py-2 rounded-xl bg-amber-500 text-white text-xs font-extrabold flex items-center gap-1 hover:bg-amber-600 shadow-sm min-h-10 whitespace-nowrap"
                >
                  <ShieldCheck aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />
                  <span>{t('play.karaPass')}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Poet Summon Cut-in Banner */}
      {snapshot.cutin && (
        <div
          key={snapshot.cutin.nonce}
          className="rounded-2xl overflow-hidden shadow-lg border-2 border-amber-400/80 animate-cutin"
        >
          <div
            className={`class-bg-${snapshot.cutin.poem.poetClass} text-white p-3 sm:p-3.5 flex items-center gap-3`}
          >
            {snapshot.cutin.poem.hasArt ? (
              <img
                src={resolveAssetUrl(snapshot.cutin.poem.art)}
                alt={snapshot.cutin.poem.author}
                loading="lazy"
                className="w-14 h-[4.5rem] sm:w-20 sm:h-24 rounded-xl object-cover object-top border-2 border-amber-300 shadow-md shrink-0"
              />
            ) : (
              <div className="w-14 h-16 sm:w-16 sm:h-20 rounded-xl border border-white/40 bg-black/25 flex flex-col items-center justify-center shrink-0">
                <span className="font-mincho text-2xl font-extrabold">
                  {snapshot.cutin.poem.author.slice(0, 1)}
                </span>
                <span className="text-[9px] opacity-80">
                  {t(`poetClass.${snapshot.cutin.poem.poetClass}`)}
                </span>
              </div>
            )}

            <div className="flex-1 min-w-0 space-y-1">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span
                  className={`px-1.5 py-0.5 rounded text-[10px] font-black rarity-${snapshot.cutin.poem.rarity}`}
                >
                  {snapshot.cutin.poem.rarity}
                </span>
                <span className="text-[11px] font-bold text-amber-300">
                  {snapshot.cutin.poem.epithet}
                </span>
                <span className="font-mincho font-extrabold text-sm sm:text-base">
                  {snapshot.cutin.poem.author}
                </span>
                {snapshot.cutin.isFirstTime && (
                  <span className="px-1.5 py-0.5 rounded-full text-[9px] font-black bg-emerald-400 text-gray-900">
                    {t('play.cutin.newBadge')}
                  </span>
                )}
                <span className="sm:hidden px-1.5 py-0.5 rounded-full text-[10px] font-black bg-black/35 text-amber-200">
                  {(snapshot.cutin.reactionMs / 1000).toFixed(2)}s
                </span>
              </div>
              <p className="text-xs sm:text-sm font-bold text-white/95 leading-snug">
                「{snapshot.cutin.poem.quote}」
              </p>
              <div className="text-[11px] text-white/75 truncate">
                決まり字「{snapshot.cutin.poem.kimariji}」 / {snapshot.cutin.poem.meaning}
              </div>
            </div>

            <div className="text-right shrink-0 hidden sm:block">
              <div className="text-[10px] text-amber-200 font-bold">
                {t('play.cutin.reactionLabel')}
              </div>
              <div className="text-lg font-black text-white">
                {(snapshot.cutin.reactionMs / 1000).toFixed(2)}s
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Standard Feedback Toast Banner (Otetsuki / Kara / CPU) */}
      {snapshot.feedback && (
        <div className="surface-alt rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-semibold flex items-center justify-between gap-2 border-l-4 border-accent">
          <span className="min-w-0">{snapshot.feedback.text}</span>
          <span className="shrink-0 text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-accent-soft text-accent">
            {snapshot.feedback.tag}
          </span>
        </div>
      )}

      {/* Field Cards Grid */}
      <div className={`grid gap-2 sm:gap-2.5 ${colsClass}`}>
        {snapshot.fieldCards.map((fc) => {
          const isShaking = snapshot.shakingCard?.poemId === fc.poem.id;
          const cardKey = isShaking
            ? `${fc.poem.id}-shake-${snapshot.shakingCard?.nonce}`
            : String(fc.poem.id);
          return (
            <KarutaCard
              key={cardKey}
              poem={fc.poem}
              taken={fc.takenBy !== null}
              isPopping={snapshot.poppingCardId === fc.poem.id}
              isShaking={isShaking}
              horizontalText={settings.horizontalText}
              hiraganaOnly={settings.hiraganaOnly}
              showCardHint={settings.showCardHint}
              compact={compact}
              onSelect={onCardTap}
            />
          );
        })}
      </div>
    </section>
  );
}
