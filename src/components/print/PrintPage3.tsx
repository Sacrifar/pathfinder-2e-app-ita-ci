// Pagina 3 della scheda stampabile: biografia, divinita', note di campagna, alleati/nemici/organizzazioni e azioni. Solo
// presentazione: i dati vengono da utils/printPages.ts, i testi sono gia' tagliati alle righe del riquadro da printLayoutPages.ts
// (i riquadri senza dato restano vuoti, da compilare a penna).
import type { PrintPage3 as PrintPage3Data } from '../../utils/printPages';
import type { PrintActionsLayout, Page3BoxKey } from '../../utils/printLayoutPages';
import { clampPage3Box, PAGE3_BOX_LINES } from '../../utils/printLayoutPages';
import { moreLabel } from '../../utils/printLayout';
import { localizeTrait } from '../../utils/traitLabel';
import type { PrintLanguage } from '../../utils/printSheet';
import { Field, PageHead, Section } from './printParts';
import type { Translate } from './printParts';

function TextBox({ label, text, boxKey, className }: { label: string; text: string; boxKey: Page3BoxKey; className?: string }) {
    return (
        <div className={`ps-text-box${className ? ` ${className}` : ''}`} data-box={boxKey}>
            <div className="ps-field-label">{label}</div>
            <div className={`ps-clamp ps-lines-${PAGE3_BOX_LINES[boxKey]}`}>{clampPage3Box(boxKey, text)}</div>
        </div>
    );
}

const ACTION_GLYPH: Record<string, string> = { '1': '◆', '2': '◆◆', '3': '◆◆◆' };

export function PrintPage3({ data, actions, subtitle, language, t }: { data: PrintPage3Data; actions: PrintActionsLayout; subtitle: string; language: PrintLanguage; t: Translate }) {
    const { biography: b, deity } = data;
    const deityText = [deity?.name, b.beliefs].filter(Boolean).join('\n');
    return (
        <section className="ps-page ps-page-3" data-page="3">
            <PageHead name={data.name} subtitle={subtitle} />
            <div className="ps-bio-top">
                <div className="ps-bio-left">
                    <div className="ps-sketch">
                        {data.avatar && <img className="ps-sketch-img" src={data.avatar} alt="" />}
                    </div>
                    <div className="ps-field-label">{t('print.sketch')}</div>
                    <div className="ps-bio-fields">
                        <Field label={t('biography.ethnicity')} value={b.ethnicity} />
                        <Field label={t('biography.nationality')} value={b.nationality} />
                        <Field label={t('biography.birthplace')} value={b.birthplace} />
                        <Field label={t('biography.age')} value={b.age} />
                        <Field label={t('print.genderPronouns')} value={b.genderPronouns} />
                        <Field label={t('biography.height')} value={b.height} />
                        <Field label={t('biography.weight')} value={b.weight} />
                    </div>
                </div>
                <div className="ps-bio-right">
                    <TextBox label={t('biography.appearance')} text={b.appearance} boxKey="appearance" />
                    <TextBox label={t('print.attitude')} text={b.attitude} boxKey="attitude" />
                    <TextBox label={t('print.deity')} text={deityText} boxKey="beliefs" />
                    <TextBox label={t('deity.edicts')} text={deity?.edicts ?? ''} boxKey="edicts" />
                    <TextBox label={t('deity.anathema')} text={deity?.anathema ?? ''} boxKey="anathema" />
                    <TextBox label={t('biography.likes')} text={b.likes} boxKey="likes" />
                    <TextBox label={t('biography.dislikes')} text={b.dislikes} boxKey="dislikes" />
                    <TextBox label={t('biography.catchphrases')} text={b.catchphrases} boxKey="catchphrases" />
                </div>
            </div>
            <TextBox label={t('print.campaignNotes')} text={data.notes} boxKey="notes" className="ps-notes-box" />
            <div className="ps-relations">
                <TextBox label={t('biography.allies')} text={b.allies} boxKey="relation" />
                <TextBox label={t('biography.enemies')} text={b.enemies} boxKey="relation" />
                <TextBox label={t('biography.organizations')} text={b.organizations} boxKey="relation" />
            </div>
            <Section title={t('print.actions')} className="ps-actions">
                <div className="ps-act-rows">
                    {actions.rows.map((pair, i) => (
                        <div key={i} className="ps-act-row">
                            {pair.map(({ row, text, lines }) => (
                                <div key={row.id} className="ps-act" data-action={row.id}>
                                    <div className="ps-act-head">
                                        <span className="ps-act-cost" data-cost={row.cost}>{row.passive ? '' : ACTION_GLYPH[row.cost] ?? row.costLabel}</span>
                                        <span className="ps-act-name">{row.name}</span>
                                        {row.traits.length > 0 && <span className="ps-act-traits">{row.traits.map(tr => localizeTrait(tr, language, t)).join(', ')}</span>}
                                    </div>
                                    {row.trigger && <div className="ps-act-trigger"><strong>{t('print.trigger')}:</strong> {row.trigger}</div>}
                                    {lines > 0 && <div className={`ps-act-text ps-clamp ps-alines-${lines}`}>{text}</div>}
                                </div>
                            ))}
                        </div>
                    ))}
                </div>
                {actions.hidden > 0 && <div className="ps-more" data-more="actions">{moreLabel(t, actions.hidden)}</div>}
            </Section>
        </section>
    );
}
