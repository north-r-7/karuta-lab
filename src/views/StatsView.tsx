import { Award, BarChart3, Settings, Zap } from 'lucide-react';
import { useId, useMemo, useState, type CSSProperties } from 'react';
import { BadgeIcon } from '../components/BadgeIcon';
import { BADGES, POEMS } from '../data/poems';
import { computeGlobalAvgMs, computePoemAnalytics } from '../domain/progression';
import { useTranslation } from '../i18n';
import type { PoemGradeId, ProfileData } from '../types/models';
import { StatsCharts } from './StatsCharts';

interface StatsViewProps {
  profile: ProfileData;
  onTrainWeak: () => void;
  onOpenSettings: () => void;
}

type KimarijiFilter = 'all' | '1' | '2' | '3' | '4' | '5' | '6' | 'weak' | 'played';
type SortOption = 'id' | 'accAsc' | 'speedDesc' | 'otetsukiDesc';

const GRADE_STYLES: Record<PoemGradeId, { label: string; className: string }> = {
  S: { label: 'S', className: 'bg-amber-500 text-white' },
  A: { label: 'A', className: 'bg-emerald-500 text-white' },
  B: { label: 'B', className: 'bg-sky-500 text-white' },
  C: { label: 'C', className: 'bg-rose-500 text-white' },
  none: { label: '-', className: 'surface text-muted border border-[var(--border-color)]' },
};

export default function StatsView({ profile, onTrainWeak, onOpenSettings }: StatsViewProps) {
  const { t } = useTranslation();
  const tableHeadingId = useId();
  const { matchStats, progression, settings } = profile;

  const [searchQuery, setSearchQuery] = useState('');
  const [kFilter, setKFilter] = useState<KimarijiFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('id');

  const overallAcc =
    matchStats.totalRounds > 0
      ? Math.round((matchStats.totalTaken / matchStats.totalRounds) * 100)
      : null;
  const avgMs = computeGlobalAvgMs(matchStats.perPoem);
  const otetsukiRate =
    matchStats.totalRounds > 0
      ? Math.round((matchStats.totalOtetsuki / matchStats.totalRounds) * 100)
      : null;

  const tableRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let rows = POEMS.map((poem) => computePoemAnalytics(poem, matchStats.perPoem[poem.id]));

    if (q) {
      rows = rows.filter(
        (r) =>
          r.poem.kami.toLowerCase().includes(q) ||
          r.poem.kamiKana.includes(q) ||
          r.poem.shimo.toLowerCase().includes(q) ||
          r.poem.shimoKana.includes(q) ||
          r.poem.kimariji.includes(q) ||
          r.poem.author.toLowerCase().includes(q) ||
          r.poem.epithet.toLowerCase().includes(q) ||
          String(r.poem.id) === q,
      );
    }

    if (kFilter === 'weak') {
      rows = rows.filter(
        (r) => r.stat.seen > 0 && ((r.acc !== null && r.acc < 70) || r.stat.otetsuki > 0),
      );
    } else if (kFilter === 'played') {
      rows = rows.filter((r) => r.stat.seen > 0);
    } else if (kFilter !== 'all') {
      rows = rows.filter((r) => r.poem.kimarijiLen === Number(kFilter));
    }

    const sorted = rows.slice();
    if (sortBy === 'accAsc') {
      sorted.sort((a, b) => (a.acc === null ? 999 : a.acc) - (b.acc === null ? 999 : b.acc));
    } else if (sortBy === 'speedDesc') {
      sorted.sort((a, b) => (b.avgMs ?? 0) - (a.avgMs ?? 0));
    } else if (sortBy === 'otetsukiDesc') {
      sorted.sort((a, b) => b.stat.otetsuki - a.stat.otetsuki);
    } else {
      sorted.sort((a, b) => a.poem.id - b.poem.id);
    }

    return sorted;
  }, [kFilter, matchStats.perPoem, searchQuery, sortBy]);

  const tableCssVars = {
    '--label-seen': JSON.stringify(t('stats.table.col.seen')),
    '--label-acc': JSON.stringify(t('stats.table.col.acc')),
    '--label-otetsuki': JSON.stringify(t('stats.table.col.otetsuki')),
    '--label-speed': JSON.stringify(t('stats.table.col.avgSpeed')),
  } as CSSProperties;

  return (
    <section className="space-y-4 sm:space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold flex items-center gap-2">
            <BarChart3 aria-hidden="true" className="w-6 h-6 text-accent shrink-0" />
            {t('stats.heading')}
          </h1>
          <p className="text-xs text-muted mt-0.5">{t('stats.caption')}</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={onTrainWeak}
            className="flex-1 sm:flex-none justify-center px-3.5 py-2.5 rounded-xl btn-accent text-xs font-extrabold flex items-center gap-1.5 shadow-sm min-h-11"
          >
            <Zap aria-hidden="true" className="w-4 h-4 shrink-0" />
            {t('stats.trainWeak')}
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="flex-1 sm:flex-none justify-center px-3 py-2.5 rounded-xl surface text-xs font-bold flex items-center gap-1.5 hover:opacity-80 min-h-11"
          >
            <Settings aria-hidden="true" className="w-4 h-4 shrink-0" />
            {t('stats.openDataSettings')}
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3">
        <div className="surface rounded-2xl p-3 sm:p-3.5">
          <div className="text-[11px] font-bold text-muted">{t('stats.kpi.games')}</div>
          <div className="text-xl sm:text-2xl font-extrabold mt-1">{matchStats.totalGames}回</div>
        </div>
        <div className="surface rounded-2xl p-3 sm:p-3.5">
          <div className="text-[11px] font-bold text-muted">{t('stats.kpi.accuracy')}</div>
          <div className="text-xl sm:text-2xl font-extrabold text-accent mt-1">
            {overallAcc !== null ? `${overallAcc}%` : '--%'}
          </div>
        </div>
        <div className="surface rounded-2xl p-3 sm:p-3.5">
          <div className="text-[11px] font-bold text-muted">{t('stats.kpi.avgSpeed')}</div>
          <div className="text-xl sm:text-2xl font-extrabold mt-1">
            {avgMs !== null ? `${(avgMs / 1000).toFixed(2)}秒` : '--秒'}
          </div>
        </div>
        <div className="surface rounded-2xl p-3 sm:p-3.5">
          <div className="text-[11px] font-bold text-muted">{t('stats.kpi.fastest')}</div>
          <div className="text-xl sm:text-2xl font-extrabold text-amber-500 mt-1">
            {matchStats.fastestMs !== null ? `${(matchStats.fastestMs / 1000).toFixed(2)}秒` : '--秒'}
          </div>
        </div>
        <div className="surface rounded-2xl p-3 sm:p-3.5">
          <div className="text-[11px] font-bold text-muted">{t('stats.kpi.otetsukiRate')}</div>
          <div className="text-xl sm:text-2xl font-extrabold text-rose-500 mt-1">
            {otetsukiRate !== null ? `${otetsukiRate}%` : '--%'}
          </div>
        </div>
        <div className="surface rounded-2xl p-3 sm:p-3.5">
          <div className="text-[11px] font-bold text-muted">{t('stats.kpi.karaAvoided')}</div>
          <div className="text-xl sm:text-2xl font-extrabold text-emerald-500 mt-1">
            {matchStats.totalKaraAvoided}回
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <StatsCharts matchStats={matchStats} skinId={settings.skinId} />

      {/* Badges */}
      <div className="surface rounded-2xl p-3.5 sm:p-5 shadow-sm">
        <h3 className="font-extrabold text-sm mb-3 flex items-center gap-2">
          <Award aria-hidden="true" className="w-4 h-4 text-accent" />
          {t('stats.badges.heading')}
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {BADGES.map((badge) => {
            const unlocked = progression.unlockedBadges.includes(badge.id);
            return (
              <div
                key={badge.id}
                className={`rounded-xl p-2.5 border text-center space-y-1 transition ${
                  unlocked ? 'bg-accent-soft border-accent' : 'surface-alt opacity-45'
                }`}
              >
                <div
                  className={`w-8 h-8 mx-auto rounded-full flex items-center justify-center ${
                    unlocked ? 'btn-accent' : 'bg-gray-300 dark:bg-gray-700 text-gray-500'
                  }`}
                >
                  <BadgeIcon name={badge.icon} className="w-4 h-4" />
                </div>
                <div className="text-xs font-extrabold">{t(`badge.${badge.id}.name`)}</div>
                <div className="text-[10px] text-muted leading-tight">
                  {t(`badge.${badge.id}.desc`)}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Per-Poem Detailed Table (Container-Query Responsive Stacked Cards on Mobile / 9-Col Table on Wide) */}
      <div className="surface rounded-2xl p-3.5 sm:p-5 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <h3 id={tableHeadingId} className="font-extrabold text-sm">
            {t('stats.table.heading')}
          </h3>
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('stats.table.searchPlaceholder')}
              aria-label={t('stats.table.searchPlaceholder')}
              className="col-span-2 sm:w-auto surface-alt rounded-xl px-3 py-2 sm:py-1.5 text-base sm:text-xs min-h-11 sm:min-h-9"
            />
            <select
              value={kFilter}
              aria-label={t('stats.filter.all')}
              onChange={(e) => setKFilter(e.target.value as KimarijiFilter)}
              className="w-full sm:w-auto surface-alt rounded-xl px-2.5 py-2 sm:py-1.5 text-base sm:text-xs font-semibold min-h-11 sm:min-h-9"
            >
              <option value="all">{t('stats.filter.all')}</option>
              <option value="1">{t('stats.filter.k1')}</option>
              <option value="2">{t('stats.filter.k2')}</option>
              <option value="3">{t('stats.filter.k3')}</option>
              <option value="4">{t('stats.filter.k4')}</option>
              <option value="5">{t('stats.filter.k5')}</option>
              <option value="6">{t('stats.filter.k6')}</option>
              <option value="weak">{t('stats.filter.weak')}</option>
              <option value="played">{t('stats.filter.played')}</option>
            </select>
            <select
              value={sortBy}
              aria-label={t('stats.sort.id')}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="w-full sm:w-auto surface-alt rounded-xl px-2.5 py-2 sm:py-1.5 text-base sm:text-xs font-semibold min-h-11 sm:min-h-9"
            >
              <option value="id">{t('stats.sort.id')}</option>
              <option value="accAsc">{t('stats.sort.accAsc')}</option>
              <option value="speedDesc">{t('stats.sort.speedDesc')}</option>
              <option value="otetsukiDesc">{t('stats.sort.otetsukiDesc')}</option>
            </select>
          </div>
        </div>

        <div
          tabIndex={0}
          role="region"
          aria-labelledby={tableHeadingId}
          className="stats-table-container"
        >
          <table className="stats-table w-full text-left border-collapse text-xs" style={tableCssVars}>
            <thead>
              <tr className="border-b border-gray-200 dark:border-gray-700 text-muted">
                <th scope="col" className="py-2 px-2">
                  #
                </th>
                <th scope="col" className="py-2 px-2">
                  {t('stats.table.col.poet')}
                </th>
                <th scope="col" className="py-2 px-2">
                  {t('stats.table.col.kimariji')}
                </th>
                <th scope="col" className="py-2 px-2">
                  {t('stats.table.col.poem')}
                </th>
                <th scope="col" className="py-2 px-2 text-right">
                  {t('stats.table.col.seen')}
                </th>
                <th scope="col" className="py-2 px-2 text-right">
                  {t('stats.table.col.acc')}
                </th>
                <th scope="col" className="py-2 px-2 text-right">
                  {t('stats.table.col.otetsuki')}
                </th>
                <th scope="col" className="py-2 px-2 text-right">
                  {t('stats.table.col.avgSpeed')}
                </th>
                <th scope="col" className="py-2 px-2 text-center">
                  {t('stats.table.col.grade')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {tableRows.length === 0 ? (
                <tr className="stats-empty-row">
                  <td colSpan={9} className="py-8 text-center text-muted">
                    {t('stats.table.empty')}
                  </td>
                </tr>
              ) : (
                tableRows.map((row) => {
                  const gradeMeta = GRADE_STYLES[row.grade];
                  return (
                    <tr
                      key={row.poem.id}
                      className="stats-poem-row hover:bg-black/5 dark:hover:bg-white/5"
                    >
                      <td className="col-id py-2 px-2 font-bold text-muted">{row.poem.id}</td>
                      <th scope="row" className="col-poet py-2 px-2 whitespace-nowrap font-normal">
                        <div className="font-bold flex items-center gap-1.5 flex-wrap">
                          <span className="stats-mobile-id text-[11px] font-extrabold text-muted">
                            #{row.poem.id}
                          </span>
                          <span>{row.poem.author}</span>
                        </div>
                        <div className="text-[10px] text-muted">{row.poem.epithet}</div>
                      </th>
                      <td className="col-kimariji py-2 px-2 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded font-extrabold kimariji-badge">
                          {row.poem.kimariji}
                        </span>
                        <span className="text-[10px] text-muted ml-1">{row.poem.kimarijiLen}字</span>
                      </td>
                      <td className="col-poem py-2 px-2">
                        <div className="font-bold">{row.poem.kami}</div>
                        <div className="text-[11px] text-muted">{row.poem.shimo}</div>
                      </td>
                      <td className="col-seen py-2 px-2 text-right font-semibold">
                        {row.stat.seen}
                      </td>
                      <td
                        className={`col-acc py-2 px-2 text-right font-extrabold ${
                          row.acc !== null && row.acc < 60 ? 'text-rose-500' : 'text-accent'
                        }`}
                      >
                        {row.acc !== null ? `${row.acc}%` : '--'}
                      </td>
                      <td
                        className={`col-otetsuki py-2 px-2 text-right font-bold ${
                          row.stat.otetsuki > 0 ? 'text-rose-500' : 'text-muted'
                        }`}
                      >
                        {row.stat.otetsuki}
                      </td>
                      <td className="col-speed py-2 px-2 text-right font-semibold">
                        {row.avgMs !== null ? `${(row.avgMs / 1000).toFixed(2)}秒` : '--'}
                      </td>
                      <td className="col-grade py-2 px-2 text-center">
                        <span
                          className={`inline-block w-6 py-0.5 rounded-md font-extrabold text-[11px] text-center ${gradeMeta.className}`}
                        >
                          {gradeMeta.label}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
