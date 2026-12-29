import { Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import { PoetCard } from '../components/PoetCard';
import { FEATURED_POEMS, GOSHIKI_COLORS, POEMS, POET_CLASSES } from '../data/poems';
import { getCollectedCount } from '../domain/progression';
import { useTranslation } from '../i18n';
import type { GoshikiColor, Poem, PoemStat, PoetClassId, RarityId } from '../types/models';

interface ZukanViewProps {
  perPoem: Readonly<Record<number, PoemStat>>;
  onSelectPoem: (poem: Poem) => void;
}

type RarityFilter = 'all' | 'art' | RarityId;
type ClassFilter = 'all' | PoetClassId;
type ColorFilter = 'all' | GoshikiColor;
type KLenFilter = 'all' | '1' | '2' | '3' | '4' | '5' | '6';

export function ZukanView({ perPoem, onSelectPoem }: ZukanViewProps) {
  const { t } = useTranslation();

  const [searchQuery, setSearchQuery] = useState('');
  const [rarityFilter, setRarityFilter] = useState<RarityFilter>('all');
  const [classFilter, setClassFilter] = useState<ClassFilter>('all');
  const [colorFilter, setColorFilter] = useState<ColorFilter>('all');
  const [kLenFilter, setKLenFilter] = useState<KLenFilter>('all');

  const collectedCount = getCollectedCount(perPoem);

  const filteredPoems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = POEMS.slice().sort(
      (a, b) => (b.hasArt ? 1 : 0) - (a.hasArt ? 1 : 0) || a.id - b.id,
    );

    if (rarityFilter === 'art') {
      list = list.filter((p) => p.hasArt);
    } else if (rarityFilter !== 'all') {
      list = list.filter((p) => p.rarity === rarityFilter);
    }

    if (classFilter !== 'all') {
      list = list.filter((p) => p.poetClass === classFilter);
    }

    if (colorFilter !== 'all') {
      list = list.filter((p) => p.color === colorFilter);
    }

    if (kLenFilter !== 'all') {
      list = list.filter((p) => p.kimarijiLen === Number(kLenFilter));
    }

    if (q) {
      list = list.filter(
        (p) =>
          p.kami.toLowerCase().includes(q) ||
          p.kamiKana.includes(q) ||
          p.shimo.toLowerCase().includes(q) ||
          p.shimoKana.includes(q) ||
          p.kimariji.includes(q) ||
          p.author.toLowerCase().includes(q) ||
          p.epithet.toLowerCase().includes(q) ||
          String(p.id) === q,
      );
    }

    return list;
  }, [classFilter, colorFilter, kLenFilter, rarityFilter, searchQuery]);

  return (
    <section className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-amber-500" />
            {t('zukan.heading')}
          </h1>
          <p className="text-xs text-muted mt-0.5">
            {t('zukan.progress', {
              collected: collectedCount,
              artCount: FEATURED_POEMS.length,
            })}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('zukan.searchPlaceholder')}
            className="surface rounded-xl px-3 py-1.5 text-xs focus:outline-none"
          />

          <select
            value={rarityFilter}
            onChange={(e) => setRarityFilter(e.target.value as RarityFilter)}
            className="surface rounded-xl px-2.5 py-1.5 text-xs font-semibold"
          >
            <option value="all">{t('zukan.rarity.all')}</option>
            <option value="art">
              {t('zukan.rarity.art', { count: FEATURED_POEMS.length })}
            </option>
            <option value="SSR">{t('zukan.rarity.SSR')}</option>
            <option value="SR">{t('zukan.rarity.SR')}</option>
            <option value="R">{t('zukan.rarity.R')}</option>
          </select>

          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value as ClassFilter)}
            className="surface rounded-xl px-2.5 py-1.5 text-xs font-semibold"
          >
            <option value="all">{t('zukan.class.all')}</option>
            {POET_CLASSES.map((cls) => (
              <option key={cls} value={cls}>
                {t(`poetClass.${cls}`)}
              </option>
            ))}
          </select>

          <select
            value={colorFilter}
            onChange={(e) => setColorFilter(e.target.value as ColorFilter)}
            className="surface rounded-xl px-2.5 py-1.5 text-xs font-semibold"
          >
            <option value="all">{t('zukan.color.all')}</option>
            {GOSHIKI_COLORS.map((color) => (
              <option key={color} value={color}>
                {t(`color.${color}`)}
              </option>
            ))}
          </select>

          <select
            value={kLenFilter}
            onChange={(e) => setKLenFilter(e.target.value as KLenFilter)}
            className="surface rounded-xl px-2.5 py-1.5 text-xs font-semibold"
          >
            <option value="all">{t('zukan.klen.all')}</option>
            {([1, 2, 3, 4, 5, 6] as const).map((n) => (
              <option key={n} value={String(n)}>
                {t('zukan.klen.n', { n })}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
        {filteredPoems.length === 0 ? (
          <div className="col-span-full text-center py-10 text-sm text-muted">
            {t('zukan.empty')}
          </div>
        ) : (
          filteredPoems.map((poem) => (
            <PoetCard
              key={poem.id}
              variant="zukan"
              poem={poem}
              stat={perPoem[poem.id]}
              onSelect={() => onSelectPoem(poem)}
            />
          ))
        )}
      </div>
    </section>
  );
}
