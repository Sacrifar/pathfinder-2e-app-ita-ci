// Pagina 4 della scheda stampabile: incantesimi (voci di classe e di archetipo, trucchetti, slot per rango con le caselle,
// focus, innati, oggetti, rituali). Solo presentazione: le righe e la loro capienza vengono da utils/printSpellPage.ts, che parte
// dagli stessi dati del pannello Incantesimi (utils/printSpells.ts).
import type { ReactNode } from 'react';
import type { PrintPage4 as PrintPage4Data, SpellCostKey, SpellPageLine, SpellUsage } from '../../utils/printSpellPage';
import { formatPrintBonus } from '../../utils/printSheet';
import { PageHead } from './printParts';
import type { Translate } from './printParts';

type SpellLine = Extract<SpellPageLine, { kind: 'spell' }>;

const COST_GLYPH: Record<SpellCostKey, string> = { '1': '◆', '2': '◆◆', '3': '◆◆◆' };
/** Oltre questo numero di usi le caselle non entrano nella riga: si scrive «usi/massimo». */
const MAX_BOXES = 8;

/** Caselle spese (piene) e ancora disponibili (vuote), da segnare a penna. */
function Boxes({ max, spent }: { max: number; spent: number }) {
    return (
        <span className="ps-ranks" aria-hidden="true">
            {Array.from({ length: Math.min(max, 12) }, (_, i) => <span key={i} className={`ps-box${i < spent ? ' ps-box-on' : ''}`} />)}
        </span>
    );
}

function Usage({ usage, t }: { usage: SpellUsage; t: Translate }) {
    if (usage.mode === 'unlimited') return <span className="ps-sp-usage">∞</span>;
    if (usage.mode === 'constant') return <span className="ps-sp-usage">{t('customItem.spellFrequency.constant')}</span>;
    const period = usage.period ? ` ${usage.period}` : '';
    if (usage.max > MAX_BOXES || usage.max <= 0) return <span className="ps-sp-usage">{usage.left}/{usage.max}{period}</span>;
    return <span className="ps-sp-usage"><Boxes max={usage.max} spent={Math.max(0, usage.max - usage.left)} />{period}</span>;
}

const HEADING_KEY = { cantrips: 'spells.cantrips', focus: 'stats.focusSpells', innate: 'spells.innateStats', items: 'print.spells.items', rituals: 'tabs.rituals' } as const;

/** «Sag · Attacco +10 · CD 20 · Addestrato» */
function statsText(l: { keyAbility: string; proficiency: string; attack: number; dc: number }, t: Translate): string {
    return `${t(`ability.short.${l.keyAbility}`)} · ${t('print.attack')} ${formatPrintBonus(l.attack)} · ${t('print.spells.dc')} ${l.dc} · ${t(`proficiency.${l.proficiency}`)}`;
}

function SpellRow({ l, t }: { l: SpellLine; t: Translate }) {
    const cast = l.castCost ? COST_GLYPH[l.castCost] : l.castText;
    const name: ReactNode = l.miraculous
        ? t('spell.miraculousSlot')
        : <>{l.signature ? '★ ' : ''}{l.name}{l.altName ? ` ${l.combined ? '+' : '/'} ${l.altName}` : ''}</>;
    return (
        <div className={`ps-sp-line ps-sp-spell${l.empty ? ' ps-sp-empty' : ''}`}>
            {l.slotBox && <span className={`ps-box${l.slotBox.spent ? ' ps-box-on' : ''}`} />}
            <span className="ps-sp-name">{name}</span>
            {l.heightenedFrom !== undefined && <span className="ps-sp-up">↑{t('print.rankShort')}{l.heightenedFrom}</span>}
            {l.note && <span className="ps-sp-note">{l.note}</span>}
            {cast && <span className="ps-sp-cast">{cast}</span>}
            {l.rank !== undefined && <span className="ps-sp-rank">{t('print.rankShort')}{l.rank}</span>}
            {l.usage && <Usage usage={l.usage} t={t} />}
        </div>
    );
}

function Line({ l, t }: { l: SpellPageLine; t: Translate }) {
    switch (l.kind) {
        case 'entry': {
            const head = [
                // Classe Doppia: il nome della classe distingue le due voci di classe
                ...(l.className ? [l.className] : []),
                ...(l.entryKind === 'archetype' ? [t('spells.archetypeSpellcasting')] : l.entryKind === 'apparition' ? [t('spells.apparitionSpellcasting')] : []),
                ...(l.archetype && l.entryKind !== 'class' && l.entryKind !== 'secondaryClass' ? [l.archetype] : []),
                t(`traditions.${l.tradition}`),
                t(`spellcasting.type.${l.spellcastingType}`),
            ];
            return (
                <div className="ps-sp-entry" data-entry={l.entryKind}>
                    <div className="ps-sp-entry-title">{head.join(' · ')}</div>
                    <div className="ps-sp-entry-stats">{statsText(l, t)}</div>
                </div>
            );
        }
        case 'all-signature':
            return <div className="ps-sp-stats">{t('print.spells.allSignature')}</div>;
        case 'heading':
            return (
                <div className="ps-sp-heading" data-heading={l.id}>
                    <span>{t(HEADING_KEY[l.id])}</span>
                    {l.count && <span className="ps-sp-heading-count">{l.count}</span>}
                    {l.points && <><span className="ps-sp-heading-count">{t('stats.focusPoints')}</span><Boxes max={l.points.max} spent={l.points.spent} /></>}
                </div>
            );
        case 'stats':
            return <div className="ps-sp-stats">{[...(l.tradition ? [t(`traditions.${l.tradition}`)] : []), statsText(l, t)].join(' · ')}</div>;
        case 'item-stats':
            return <div className="ps-sp-stats">{[l.item, ...(l.attack !== undefined ? [`${t('print.attack')} ${formatPrintBonus(l.attack)}`] : []), `${t('print.spells.dc')} ${l.dc}`].join(' · ')}</div>;
        case 'item-name':
            return <div className="ps-sp-stats">{l.item}</div>;
        case 'rank':
            return (
                <div className="ps-sp-rank-line" data-rank={l.rank}>
                    <span className="ps-sp-rank-name">{t('spell.rank')} {l.rank}</span>
                    {l.boxes && <Boxes max={l.boxes.max} spent={l.boxes.spent} />}
                    {l.known && <span className="ps-sp-heading-count">{t('print.spells.repertoire')} {l.known}</span>}
                </div>
            );
        case 'restricted':
            // `allowed` e' gia' fatto di etichette nella lingua della stampa: l'unico punto che le risolve e' printSpellPage (restrictedSpellLabel)
            return (
                <div className="ps-sp-rank-line" data-restricted={l.source}>
                    <span className="ps-sp-rank-name">{t(`spells.restrictedSource.${l.source}`)} · {t('spell.rank')} {l.rank}</span>
                    <Boxes max={l.max} spent={l.spent} />
                    <span className="ps-sp-heading-count">{l.allowed.join(' / ')}</span>
                </div>
            );
        case 'spell':
            return <SpellRow l={l} t={t} />;
        case 'blank':
            return <div className="ps-sp-blank" />;
    }
}

export function PrintPage4({ data, subtitle, t }: { data: PrintPage4Data; subtitle: string; t: Translate }) {
    return <>{[data.columns, ...data.additionalPages].map((page, i) => (
        <section key={i} className="ps-page ps-page-4" data-page="4">
            <PageHead name={data.name} subtitle={subtitle} />
            <div className="ps-sp-cols">
                {page.columns.map((col, c) => (
                    <div key={c} className="ps-sp-col">
                        {col.map((l, i) => <Line key={i} l={l} t={t} />)}
                    </div>
                ))}
            </div>
        </section>
    ))}</>;
}
