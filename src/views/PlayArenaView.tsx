import { RotateCcw, ShieldCheck } from 'lucide-react';
import { FEATURED_POEMS, getPartnerPoem, resolveAssetUrl } from '../data/poems';
import type { MatchViewSnapshot } from '../domain/matchSessionEngine';
import { useTranslation } from '../i18n';
import { KarutaCard } from '../components/KarutaCard';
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
  const partnerImgUrl = resolveAssetUrl(
    partner.hasArt ? partner.art : (FEATURED_POEMS[0]?.art ?? ''),
  );

  const count = snapshot.fieldCards.length;
  let colsClass = 'grid-cols-2 sm:grid-cols-5';
  let compact = false;
  if (count <= 10) {
    colsClass = 'grid-cols-2 sm:grid-cols-5';
  } else if (count <= 20) {
    colsClass = 'grid-cols-3 sm:grid-cols-5 lg:grid-cols-5';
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
    <section className="space-y-4">
      {/* Top HUD */}
      <div className="surface rounded-2xl p-3 sm:p-4 flex flex-wrap items-center justify-between gap-3 shadow-sm">
        <div className="flex items-center gap-3 sm:gap-5 flex-wrap">
          <div>
            <div className="text-[10px] font-bold text-muted uppercase">
              {t('play.hud.remainField')}
            </div>
            <div className="text-lg font-extrabold text-accent">{snapshot.remainField}枚</div>
          </div>
          <div>
            <div className="text-[10px] font-bold text-muted uppercase">
              {t('play.hud.remainDeck')}
            </div>
            <div className="text-lg font-extrabold">{snapshot.remainDeck}首</div>
          </div>
          <div>
            <div className="text-[10px] font-bold text-muted uppercase">{t('play.hud.score')}</div>
            <div className="text-lg font-extrabold">
              {settings.opponentMode === 'solo'
                ? `${snapshot.playerTaken}枚`
                : `${snapshot.playerTaken} - ${snapshot.cpuTaken}`}
            </div>
          </div>
          <div>
            <div className="text-[10px] font-bold text-muted uppercase">{t('play.hud.combo')}</div>
            <div className="text-lg font-extrabold text-amber-500">{snapshot.combo}</div>
          </div>
          <div>
            <div className="text-[10px] font-bold text-muted uppercase">
              {t('play.hud.otetsuki')}
            </div>
            <div className="text-lg font-extrabold text-rose-500">{snapshot.otetsukiCount}</div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleHint}
            className="px-3 py-1.5 rounded-xl surface-alt text-xs font-bold hover:opacity-80"
          >
            {settings.showCardHint ? t('play.hintOn') : t('play.hintOff')}
          </button>
          <button
            type="button"
            onClick={onQuit}
            className="px-3 py-1.5 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400 text-xs font-bold hover:bg-rose-500/25"
          >
            {t('play.quit')}
          </button>
        </div>
      </div>

      {/* Reading Stage */}
      <div className="surface rounded-2xl p-4 sm:p-5 shadow-sm relative overflow-hidden">
        <div className="flex flex-col sm:flex-row items-center gap-4">
          <div className="relative shrink-0">
            <img
              src={partnerImgUrl}
              alt={t('home.partnerAlt')}
              loading="lazy"
              className="w-16 h-20 sm:w-20 sm:h-24 rounded-2xl object-cover object-top border-2 border-amber-400 shadow-md"
            />
            <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap px-2 py-0.5 rounded-full text-[10px] font-extrabold btn-accent shadow">
              {partner.author}
            </span>
          </div>

          <div className="flex-1 w-full space-y-2 text-center sm:text-left">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-xs font-bold text-accent">{snapshot.readerComment}</span>
              {snapshot.reactionBadge && (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                  反応 {(snapshot.reactionBadge.reactionMs / 1000).toFixed(2)}秒
                  {snapshot.reactionBadge.combo >= 3
                    ? ` 🔥${snapshot.reactionBadge.combo}コンボ`
                    : ''}
                </span>
              )}
            </div>

            {/* Live Reading Text */}
            <div className="surface-alt rounded-xl px-4 py-3 min-h-[62px] flex items-center justify-center sm:justify-start">
              <p className="font-mincho text-lg sm:text-2xl font-bold tracking-wider leading-relaxed">
                {renderReadingContent()}
              </p>
            </div>

            {/* Reading Progress & Controls */}
            <div className="flex items-center justify-between gap-3 pt-1">
              <div className="flex-1 h-2 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
                <div
                  className="h-full btn-accent transition-all duration-100"
                  style={{ width: `${snapshot.readProgressPct}%` }}
                />
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={onReread}
                  className="px-3 py-1.5 rounded-xl surface-alt text-xs font-bold flex items-center gap-1 hover:opacity-80"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {t('play.reread')}
                </button>
                <button
                  type="button"
                  onClick={onKaraPass}
                  className="px-3 py-1.5 rounded-xl bg-amber-500 text-white text-xs font-extrabold flex items-center gap-1 hover:bg-amber-600 shadow-sm"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {t('play.karaPass')}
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
            className={`class-bg-${snapshot.cutin.poem.poetClass} text-white p-3 sm:p-3.5 flex items-center gap-3.5`}
          >
            {snapshot.cutin.poem.hasArt ? (
              <img
                src={resolveAssetUrl(snapshot.cutin.poem.art)}
                alt={snapshot.cutin.poem.author}
                loading="lazy"
                className="w-16 h-20 sm:w-20 sm:h-24 rounded-xl object-cover object-top border-2 border-amber-300 shadow-md shrink-0"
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
        <div className="surface-alt rounded-xl px-4 py-2.5 text-xs sm:text-sm font-semibold flex items-center justify-between gap-2 border-l-4 border-accent">
          <span>{snapshot.feedback.text}</span>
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
