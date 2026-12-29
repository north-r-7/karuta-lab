import {
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  Filler,
  Legend,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js';
import { useEffect, useRef } from 'react';
import { POEMS } from '../data/poems';
import { useTranslation } from '../i18n';
import type { ProfileMatchStats, SkinId } from '../types/models';

Chart.register(
  BarController,
  BarElement,
  LineController,
  LineElement,
  PointElement,
  CategoryScale,
  LinearScale,
  Filler,
  Legend,
  Tooltip,
);

interface StatsChartsProps {
  matchStats: ProfileMatchStats;
  skinId: SkinId;
}

export function StatsCharts({ matchStats, skinId }: StatsChartsProps) {
  const { t } = useTranslation();
  const kimarijiCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const trendCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const isDark = skinId === 'cyber';
    const textColor = isDark ? '#cbd5e1' : '#475569';
    const gridColor = isDark ? 'rgba(148,163,184,0.15)' : 'rgba(15,23,42,0.08)';

    const labels = ['1字(7首)', '2字(42首)', '3字(37首)', '4字(6首)', '5字(2首)', '6字(6首)'];
    const accData: number[] = [];
    const speedData: number[] = [];

    for (let len = 1; len <= 6; len++) {
      let seen = 0;
      let taken = 0;
      let ms = 0;
      for (const p of POEMS) {
        if (p.kimarijiLen !== len) continue;
        const ps = matchStats.perPoem[p.id];
        if (ps) {
          seen += ps.seen;
          taken += ps.taken;
          ms += ps.totalMs;
        }
      }
      accData.push(seen > 0 ? Math.round((taken / seen) * 100) : 0);
      speedData.push(taken > 0 ? Number((ms / taken / 1000).toFixed(2)) : 0);
    }

    let chartKimariji: Chart | null = null;
    if (kimarijiCanvasRef.current) {
      chartKimariji = new Chart(kimarijiCanvasRef.current, {
        type: 'bar',
        data: {
          labels,
          datasets: [
            {
              label: '獲得率 (%)',
              data: accData,
              backgroundColor: 'rgba(16, 185, 129, 0.72)',
              borderRadius: 6,
              yAxisID: 'y',
            },
            {
              label: '平均反応速度 (秒)',
              data: speedData,
              type: 'line',
              borderColor: '#f59e0b',
              backgroundColor: '#f59e0b',
              tension: 0.3,
              yAxisID: 'y1',
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            x: { ticks: { color: textColor }, grid: { display: false } },
            y: {
              beginAtZero: true,
              max: 100,
              ticks: { color: textColor },
              grid: { color: gridColor },
              title: { display: true, text: '獲得率(%)', color: textColor },
            },
            y1: {
              beginAtZero: true,
              position: 'right',
              ticks: { color: textColor },
              grid: { display: false },
              title: { display: true, text: '反応(秒)', color: textColor },
            },
          },
          plugins: { legend: { labels: { color: textColor } } },
        },
      });
    }

    const hist = matchStats.history.slice(-15);
    const tLabels = hist.length > 0 ? hist.map((_, i) => `#${i + 1}`) : ['データなし'];
    const tAcc = hist.length > 0 ? hist.map((h) => h.acc) : [0];
    const tSpeed = hist.length > 0 ? hist.map((h) => Number((h.avgMs / 1000).toFixed(2))) : [0];

    let chartTrend: Chart | null = null;
    if (trendCanvasRef.current) {
      chartTrend = new Chart(trendCanvasRef.current, {
        type: 'line',
        data: {
          labels: tLabels,
          datasets: [
            {
              label: '獲得率 (%)',
              data: tAcc,
              borderColor: '#06b6d4',
              backgroundColor: 'rgba(6, 182, 212, 0.15)',
              fill: true,
              tension: 0.3,
              yAxisID: 'y',
            },
            {
              label: '平均反応 (秒)',
              data: tSpeed,
              borderColor: '#ec4899',
              backgroundColor: '#ec4899',
              tension: 0.3,
              yAxisID: 'y1',
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            x: { ticks: { color: textColor }, grid: { display: false } },
            y: {
              beginAtZero: true,
              max: 100,
              ticks: { color: textColor },
              grid: { color: gridColor },
            },
            y1: {
              beginAtZero: true,
              position: 'right',
              ticks: { color: textColor },
              grid: { display: false },
            },
          },
          plugins: { legend: { labels: { color: textColor } } },
        },
      });
    }

    return () => {
      chartKimariji?.destroy();
      chartTrend?.destroy();
    };
  }, [matchStats, skinId]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <div className="surface rounded-2xl p-4 sm:p-5 shadow-sm">
        <h3 className="font-extrabold text-sm mb-1">{t('stats.chart.kimarijiTitle')}</h3>
        <p className="text-[11px] text-muted mb-3">{t('stats.chart.kimarijiDesc')}</p>
        <div className="relative h-64">
          <canvas ref={kimarijiCanvasRef} />
        </div>
      </div>

      <div className="surface rounded-2xl p-4 sm:p-5 shadow-sm">
        <h3 className="font-extrabold text-sm mb-1">{t('stats.chart.trendTitle')}</h3>
        <p className="text-[11px] text-muted mb-3">{t('stats.chart.trendDesc')}</p>
        <div className="relative h-64">
          <canvas ref={trendCanvasRef} />
        </div>
      </div>
    </div>
  );
}
