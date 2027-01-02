// Pagina 2 della scheda stampabile: tabella dei livelli 1-20 (talenti per slot, privilegi di classe, righe vuote per gli slot non
// scelti) e inventario con Ingombro per riga e totale, investiti e ricchezza. Solo presentazione: i dati vengono da
// utils/printPages.ts e la capienza da utils/printLayoutPages.ts.
import { useEffect, useRef } from 'react';
import type { PrintPage2 as PrintPage2Data } from '../../utils/printPages';
import type { InventoryLine, LevelLine, PrintPage2Layout } from '../../utils/printLayoutPages';
import { formatBulk } from '../../utils/bulk';
import { moreLabel } from '../../utils/printLayout';
import { PageHead, Section } from './printParts';
import type { Translate } from './printParts';

const SLOT_LABEL_KEY: Record<string, string> = {
    ancestry: 'builder.ancestryFeat',
    class: 'builder.classFeat',
    secondClass: 'builder.secondClassFeatShort',
    general: 'builder.generalFeat',
    skill: 'builder.skillFeat',
    archetype: 'builder.archetypeFeat',
};

function LevelCell({ lines, t }: { lines: LevelLine[]; t: Translate }) {
    return (
        <div className="ps-level-cell">
            {lines.map((line, i) => {
                if (line.kind === 'slot') {
                    const { slot } = line;
                    return (
                        <div key={i} className="ps-cell-line ps-slot" data-slot={slot.type}>
                            <span className="ps-slot-tag">{t(SLOT_LABEL_KEY[slot.type] ?? 'builder.generalFeat')}</span>
                            <span className={`ps-slot-name${slot.name ? '' : ' ps-slot-empty'}${slot.invalid ? ' ps-slot-struck' : ''}${slot.planned ? ' ps-slot-planned' : ''}`}>{slot.name}</span>
                            {slot.invalid && <span className="ps-slot-invalid">{t('print.invalid')}</span>}
                        </div>
                    );
                }
                if (line.kind === 'marker') {
                    const parts = [
                        ...(line.boost ? [t('builder.abilityBoost')] : []),
                        ...(line.skillIncrease !== undefined ? [`${t(line.custom ? 'builder.skillIncreaseCustom' : 'builder.skillIncrease')}: ${line.skillIncrease || '________'}`] : []),
                    ];
                    return <div key={i} className="ps-cell-line ps-marker">{parts.join(' · ')}</div>;
                }
                if (line.kind === 'features') {
                    if (line.inactive) {
                        return (
                            <div key={i} className="ps-cell-line ps-features">
                                <span className="ps-slot-struck">{line.names[0]}</span> <span className="ps-slot-invalid">({t(line.inactive)})</span>
                            </div>
                        );
                    }
                    if (!line.planned) return <div key={i} className="ps-cell-line ps-features">{line.names.join(', ')}</div>;
                    return (
                        <div key={i} className="ps-cell-line ps-features">
                            {line.names.map((n, j) => (
                                <span key={j}>{j > 0 ? ', ' : ''}{line.planned!.includes(n) ? <span className="ps-slot-planned">{n}</span> : n}</span>
                            ))}
                        </div>
                    );
                }
                return <div key={i} className="ps-cell-line ps-more" data-more="level">{moreLabel(t, line.hidden)}</div>;
            })}
        </div>
    );
}

function InventoryColumn({ lines, t }: { lines: InventoryLine[]; t: Translate }) {
    return (
        <div className="ps-inv-col">
            {lines.map((line, i) => {
                if (line.kind === 'group') return <div key={i} className="ps-inv-line ps-inv-group">{t(`print.group.${line.id}`)}</div>;
                if (line.kind === 'blank') return <div key={i} className="ps-inv-line ps-inv-blank" />;
                if (line.kind === 'more') return <div key={i} className="ps-inv-line ps-more" data-more="inventory">{moreLabel(t, line.hidden)}</div>;
                const { row } = line;
                return (
                    <div key={i} className="ps-inv-line ps-inv-item" data-item={row.key}>
                        <span className="ps-inv-name">
                            {row.quantity > 1 ? `${row.name} ×${row.quantity}` : row.name}
                            {row.container && <span className="ps-inv-container"> ({row.container})</span>}
                        </span>
                        <span className="ps-inv-mark">{row.invested && <span className="ps-box ps-box-on ps-box-sm" title={t('gear.invested')} />}</span>
                        <span className="ps-inv-bulk">{row.bulkLabel}</span>
                    </div>
                );
            })}
        </div>
    );
}

export function PrintPage2({ data, layout, subtitle, t }: { data: PrintPage2Data; layout: PrintPage2Layout; subtitle: string; t: Translate }) {
    const tableRef = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const table = tableRef.current!;
        const space = table.parentElement!;
        // The inventory has its natural height. Fit only the level table, after the browser wraps the actual names.
        const fit = () => {
            table.style.removeProperty('zoom');
            const available = space.getBoundingClientRect().height;
            if (!available) return;
            let zoom = 1;
            for (let i = 0; i < 3; i++) {
                const height = table.getBoundingClientRect().height;
                if (height <= available) break;
                zoom *= (available - 1) / height;
                table.style.setProperty('zoom', String(zoom));
            }
        };
        fit();
        window.addEventListener('beforeprint', fit);
        window.addEventListener('afterprint', fit);
        window.addEventListener('resize', fit);
        return () => {
            window.removeEventListener('beforeprint', fit);
            window.removeEventListener('afterprint', fit);
            window.removeEventListener('resize', fit);
        };
    }, [layout]);
    const { inventory } = data;
    const wealth = (['pp', 'gp', 'sp', 'cp'] as const).map(c => `${inventory.wealth[c]} ${t(`currency.${c}`)}`).join(' · ');
    return (
        <section className="ps-page ps-page-2" data-page="2">
            <PageHead name={data.name} subtitle={subtitle} />
            <div className="ps-level-space">
                <div className="ps-levels" ref={tableRef}>
                    <div className="ps-level-head">
                        <span>{t('print.level')}</span>
                        <span>{t('print.levels.left')}</span>
                        <span>{t('print.levels.right')}</span>
                    </div>
                    {layout.levels.rows.map(row => (
                        <div key={row.level} className="ps-level-row" data-level={row.level}>
                            <div className="ps-level-num">{row.level}</div>
                            <LevelCell lines={row.left} t={t} />
                            <LevelCell lines={row.right} t={t} />
                        </div>
                    ))}
                </div>
            </div>
            <Section title={t('print.inventory')} className="ps-inventory">
                <div className="ps-inv-strip">
                    <div className="ps-line-strip">
                        <span className="ps-muted">{t('print.bulk')}:</span> <strong className="ps-bulk-total" data-bulk={inventory.bulk.current}>{inventory.bulk.label}</strong>
                        {' '}<span className="ps-muted">({t('print.bulkLimits').replace('{n}', formatBulk(inventory.bulk.encumberedAfter, '0')).replace('{m}', formatBulk(inventory.bulk.max, '0'))})</span>
                        {' · '}<span className="ps-muted">{t('print.invested')}:</span> {inventory.invested.count}/{inventory.invested.max}
                    </div>
                    <div className="ps-line-strip"><span className="ps-muted">{t('print.wealth')}:</span> <strong className="ps-wealth">{wealth}</strong></div>
                </div>
                <div className="ps-inv-cols">
                    <InventoryColumn lines={layout.inventory.columns[0]} t={t} />
                    <InventoryColumn lines={layout.inventory.columns[1]} t={t} />
                </div>
            </Section>
        </section>
    );
}
