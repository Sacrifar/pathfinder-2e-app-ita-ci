// Pagina 5 della scheda stampabile: compagni (animale, famiglio, eidolon, costrutto, evocazioni attive) con PF, CA, tiri salvezza, Percezione,
// Velocità, Colpi e capacità. Solo presentazione: le carte e la loro capienza vengono da utils/printCompanions.ts.
import type { PrintCompanionBlock, PrintCompanionCost, PrintCompanionStat, PrintPage5 as PrintPage5Data } from '../../utils/printCompanions';
import { moreLabel } from '../../utils/printLayout';
import { PageHead, Section } from './printParts';
import type { Translate } from './printParts';

const COST_GLYPH: Partial<Record<PrintCompanionCost, string>> = { '1': '◆', '2': '◆◆', '3': '◆◆◆' };

function costText(cost: PrintCompanionCost, t: Translate): string {
    if (cost === 'free') return t('print.cost.free');
    if (cost === 'reaction') return t('print.cost.reaction');
    return COST_GLYPH[cost] ?? '';
}

function Stat({ stat }: { stat: PrintCompanionStat }) {
    return (
        <span className="ps-cmp-stat">
            <b>{stat.label}</b>{' '}
            {/* i PF attuali si scrivono a penna davanti al massimo */}
            {stat.writeIn && <><span className="ps-cmp-blank" />{' '}/{' '}</>}
            {stat.text}
        </span>
    );
}

/** «PF ___ / 96 · CA 24 · Percezione +15»: le voci separate da un punto */
function StatRow({ stats }: { stats: PrintCompanionStat[] }) {
    return (
        <div className="ps-cmp-stats">
            {stats.map((stat, i) => <span key={stat.id}>{i > 0 && ' · '}<Stat stat={stat} /></span>)}
        </div>
    );
}

function Card({ block, t }: { block: PrintCompanionBlock; t: Translate }) {
    const { companion, abilities, hiddenAbilities } = block;
    return (
        <article className="ps-cmp" data-companion={companion.kind}>
            <div className="ps-cmp-name">{companion.name}</div>
            <div className="ps-cmp-sub">{companion.subtitle}</div>
            {companion.stats.length > 0 && (
                <>
                    <StatRow stats={companion.stats.slice(0, 3)} />
                    <StatRow stats={companion.stats.slice(3)} />
                </>
            )}
            {companion.lines.map(line => (
                <div key={line.id} className="ps-cmp-line">
                    {line.label && <><span className="ps-muted">{line.label}:</span>{' '}</>}{line.text}
                </div>
            ))}
            {companion.strikes.map((strike, i) => (
                <div key={i} className="ps-cmp-strike">
                    <div><b>{strike.name}</b>{' '}<b>{strike.attack}</b>{' '}{strike.damage}</div>
                    {(strike.traits.length > 0 || strike.notes.length > 0) && (
                        <div className="ps-cmp-detail">{[...strike.traits, ...strike.notes].join(', ')}</div>
                    )}
                </div>
            ))}
            {companion.effects.map(effect => (
                <div key={effect.id} className="ps-cmp-strike" data-effect={effect.id}>
                    <div><b>{effect.name}</b>{' '}{effect.roll}</div>
                    <div className="ps-cmp-detail">{effect.detail}</div>
                </div>
            ))}
            {abilities.map((ability, i) => (
                <div key={i} className="ps-cmp-ability">
                    <div className="ps-cmp-ability-head">
                        <b>{ability.name}</b>
                        {ability.cost && <span className="ps-cmp-cost">{' '}{costText(ability.cost, t)}</span>}
                        {ability.stat && <span className="ps-muted">{' '}{ability.stat}</span>}
                    </div>
                    {/* il supporto resta intero: nessun taglio nemmeno a video */}
                    {ability.lines > 0 && <div className={ability.full ? 'ps-cmp-text ps-cmp-full' : `ps-cmp-text ps-clamp ps-alines-${ability.lines}`}>{ability.text}</div>}
                </div>
            ))}
            {hiddenAbilities > 0 && <div className="ps-more" data-more="abilities">{moreLabel(t, hiddenAbilities)}</div>}
        </article>
    );
}

export function PrintPage5({ data, subtitle, t }: { data: PrintPage5Data; subtitle: string; t: Translate }) {
    return (
        <section className="ps-page ps-page-5" data-page="5">
            <PageHead name={data.name} subtitle={subtitle} />
            <Section title={t('pets.title')} className="ps-cmp-section">
                <div className="ps-cmp-cols">
                    {data.columns.map((column, c) => (
                        <div key={c} className="ps-cmp-col">
                            {column.map(block => <Card key={block.companion.key} block={block} t={t} />)}
                            {c === 1 && data.hidden > 0 && <div className="ps-more" data-more="companions">{moreLabel(t, data.hidden)}</div>}
                        </div>
                    ))}
                </div>
            </Section>
        </section>
    );
}
