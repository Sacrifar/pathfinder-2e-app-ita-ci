import { useMemo, useState } from 'react';
import { VirtualList } from '../common/VirtualList';
import { useLanguage } from '../../hooks/useLanguage';
import { useMediaQuery } from '../../hooks/useMediaQuery';
// Dataset e funzioni di etichetta vivono in browseData.ts (condivise con la ricerca rapida GM).
import {
    compareByDisplayName, sortByDisplayName, getDataset, browseLabel, type BrowseItem, type ContentCategory,
} from './browseData';
import { BrowseItemDetailModal } from './BrowseItemDetailModal';
import { formerNameCategory, searchWithFormerNames } from '../../data/formerItalianNames';
import { useFormerNames } from '../../hooks/useFormerNames';
import { FormerNameNote } from '../common/FormerNameNote';

const ROW_HEIGHT = 64;
/** On a phone the tags sit under a name of up to two lines (browse-page.css) */
const ROW_HEIGHT_NARROW = 92;
const LIST_HEIGHT = 560;

export function ContentBrowser({ category }: { category: ContentCategory }) {
    const { t, language } = useLanguage();
    const rowHeight = useMediaQuery('(max-width: 767.98px)') ? ROW_HEIGHT_NARROW : ROW_HEIGHT;
    // Localize a generic English label/tag (falls back to capitalised English)
    const lab = (s: string) => browseLabel(s, category, t, language);
    const data = useMemo(() => getDataset(category), [category]);
    const [search, setSearch] = useState('');
    const [filters, setFilters] = useState<Record<string, string>>({});
    const [selected, setSelected] = useState<BrowseItem | null>(null);

    const findFormer = useFormerNames();
    const formerCategory = formerNameCategory(category);
    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        const active = Object.entries(filters).filter(([, v]) => v);
        const matches = (it: BrowseItem) => !q || it.search.includes(q);
        const isFormer = (it: BrowseItem) => !!formerCategory && !!findFormer?.(formerCategory, it, q);
        const found = sortByDisplayName(data.items.filter(it => {
            if (!matches(it) && !isFormer(it)) return false;
            return active.every(([k, v]) => {
                const fv = it.f[k];
                return Array.isArray(fv) ? fv.includes(v) : fv === v;
            });
        }), language);
        return formerCategory ? searchWithFormerNames(found, q, matches, formerCategory, findFormer) : found;
    }, [data, search, filters, language, formerCategory, findFormer]);

    const name = (i: BrowseItem) => (language === 'it' && i.nameIt ? i.nameIt : i.name);

    return (
        <div className="content-browser">
            <div className="search-input mb-4">
                <input
                    type="text"
                    placeholder={t('builder.search')}
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    style={{ width: '100%' }}
                    aria-label={t('builder.search')}
                />
            </div>
            {data.filters.length > 0 && (
                <div className="flex gap-2 mb-4" style={{ flexWrap: 'wrap' }}>
                    {data.filters.map(fd => (
                        <label key={fd.key} className="text-sm" style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center' }}>
                            {t(fd.labelKey)}
                            <select
                                value={filters[fd.key] || ''}
                                onChange={e => setFilters(prev => ({ ...prev, [fd.key]: e.target.value }))}
                            >
                                <option value="">{t('browse.all')}</option>
                                {(fd.key === 'domain' ? [...fd.options].sort((a, b) => compareByDisplayName(lab(a), lab(b), language)) : fd.options).map(o => <option key={o} value={o}>{lab(o)}</option>)}
                            </select>
                        </label>
                    ))}
                </div>
            )}
            <p className="text-sm text-muted mb-2">{filtered.length} {t(filtered.length === 1 ? 'browse.result' : 'browse.results')}</p>
            {filtered.length === 0 ? (
                <div className="empty-state"><p className="empty-state-description">{t('browse.noResults')}</p></div>
            ) : (
                <VirtualList
                    items={filtered}
                    itemHeight={rowHeight}
                    height={LIST_HEIGHT}
                    renderItem={item => (
                        <button
                            key={item.id}
                            onClick={() => setSelected(item)}
                            className="card card-interactive content-browser-row"
                            style={{ width: '100%', height: rowHeight - 8, textAlign: 'left', overflow: 'hidden' }}
                        >
                            <div className="flex justify-between items-center">
                                <div className="content-browser-row-name" style={{ minWidth: 0 }}>
                                    <h3 className="card-title" style={{ fontSize: 'var(--font-size-base)' }}>{name(item)}{formerCategory && <FormerNameNote find={findFormer} category={formerCategory} item={item} query={search} />}</h3>
                                    {language === 'it' && item.nameIt && item.nameIt !== item.name && <span className="text-sm text-muted" title={t('browse.originalName')}>{item.name}</span>}
                                </div>
                                <div className="flex gap-1 content-browser-row-tags" style={{ flexShrink: 0 }}>
                                    {item.level !== undefined && category !== 'spells' && <span className="tag tag-level">{t('ui.levelShort')} {item.level}</span>}
                                    {item.tags.slice(0, 3).map(tag => <span key={tag} className="tag">{lab(tag)}</span>)}
                                </div>
                            </div>
                        </button>
                    )}
                />
            )}
            {selected && (
                <BrowseItemDetailModal item={selected} category={category} onClose={() => setSelected(null)} />
            )}
        </div>
    );
}
