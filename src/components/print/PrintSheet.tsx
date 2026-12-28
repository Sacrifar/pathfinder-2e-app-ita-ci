import { useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useLanguage } from '../../hooks/useLanguage';
import { getCharacter } from '../../utils/characterStorage';
import { prepareStoredCharacter } from '../../utils/prepareStoredCharacter';
import { buildPrintPage1, formatPrintBonus } from '../../utils/printSheet';
import type { PrintBreakdown, PrintPage1 } from '../../utils/printSheet';
import { buildPrintPage2, buildPrintPage3 } from '../../utils/printPages';
import { layoutPage1, moreLabel } from '../../utils/printLayout';
import type { ClippedList, StrikeBlock } from '../../utils/printLayout';
import { layoutActions, layoutPage2 } from '../../utils/printLayoutPages';
import type { Character } from '../../types';
import { Field, Section } from './printParts';
import type { Translate } from './printParts';
import { PrintPage2 } from './PrintPage2';
import { PrintPage3 } from './PrintPage3';
import { PrintPage4 } from './PrintPage4';
import { PrintPage5 } from './PrintPage5';
import { buildPrintPage4 } from '../../utils/printSpellPage';
import { buildPrintPage5 } from '../../utils/printCompanions';
import { getSummons } from '../../utils/summonedCreatures';
import { loadSummonTexts } from '../../utils/summonTexts';
import { useCreatureTexts } from '../../hooks/useCreatureTexts';
import { printPageScaleFor } from '../../utils/printPageScale';
import '../../styles/print-sheet.css';

/** Scala dell'anteprima a schermo (solo lì: la stampa ignora la variabile CSS) */
function usePageScale(): number {
    const [scale, setScale] = useState(() => (typeof window === 'undefined' ? 1 : printPageScaleFor(document.documentElement.clientWidth)));
    useEffect(() => {
        const update = () => setScale(printPageScaleFor(document.documentElement.clientWidth));
        update();
        window.addEventListener('resize', update);
        return () => window.removeEventListener('resize', update);
    }, []);
    return scale;
}

const RANK_ORDER =['trained', 'expert', 'master', 'legendary'] as const;

/** Caselle T/E/M/L: piene fino al grado raggiunto (pieno = grado raggiunto). */
function RankBoxes({ rank, t }: { rank: string; t: Translate }) {
    const reached = RANK_ORDER.indexOf(rank as typeof RANK_ORDER[number]) + 1;
    return (
        <span className="ps-ranks" aria-label={t(`proficiency.${rank}`)}>
            {RANK_ORDER.map((r, i) => (
                <span key={r} className={`ps-box${i < reached ? ' ps-box-on' : ''}`} title={t(`prof.short.${r}`)} />
            ))}
        </span>
    );
}


/** «Car 3 · Prof +7 · Ogg 0»: le tre parti del totale, in piccolo. */
function Parts({ data, abilityLabel, t }: { data: PrintBreakdown; abilityLabel: string; t: Translate }) {
    return (
        <span className="ps-parts">
            {abilityLabel} {formatPrintBonus(data.ability)} · {t('print.part.prof')} {formatPrintBonus(data.proficiency)} · {t('print.part.condition')} {formatPrintBonus(data.condition)} · {t('print.part.other')} {formatPrintBonus(data.other)}
        </span>
    );
}

/** Elenco su una riga («a, b, c +2 altri») o «—» se vuoto. */
function listText(list: ClippedList<string>, t: Translate, separator = ', '): string {
    if (list.items.length === 0) return '';
    return list.items.join(separator) + (list.hidden > 0 ? ` ${moreLabel(t, list.hidden)}` : '');
}

function StrikeTable({ title, block, t }: { title: string; block: StrikeBlock; t: Translate }) {
    const { rows, blanks, hidden } = block;
    return (
        <div className="ps-strikes">
            <div className="ps-strikes-head">
                <span className="ps-strikes-kind">{title}</span>
                <span>{t('print.attack')}</span>
                <span>{t('print.damage')}</span>
            </div>
            {rows.map(r => (
                <div key={r.key} className="ps-strike-row">
                    <div className="ps-strike-name">{r.name}</div>
                    <div className="ps-strike-attack">{r.attackWithMAP}</div>
                    <div className="ps-strike-damage">{r.damage}</div>
                    {(r.traits.length > 0 || r.notes.length > 0 || r.persistentNotes.length > 0) && (
                        <div className="ps-strike-traits">{[...r.traits, ...r.notes, ...r.persistentNotes].join(', ')}</div>
                    )}
                    {r.critSpecEffect && <div className="ps-strike-traits">{t('weapons.criticalSpecialization')}: {r.critSpecEffect}</div>}
                </div>
            ))}
            {Array.from({ length: blanks }, (_, i) => <div key={`blank-${i}`} className="ps-strike-row ps-strike-blank" />)}
            {hidden > 0 && <div className="ps-more" data-more="strikes">{moreLabel(t, hidden)}</div>}
        </div>
    );
}

function Page1({ data, t }: { data: PrintPage1; t: Translate }) {
    const { header, abilities, ac, saves, perception } = data;
    // capienza della pagina: righe adattive e «+N altri» al posto del taglio
    const layout = layoutPage1(data);
    const { skills, strikes, defenses } = layout;
    const dyingBoxes = Math.max(data.dyingMax, data.dying);
    const woundedBoxes = Math.max(data.dyingMax - 1, data.wounded);
    const defenseRows: [string, ClippedList<string>][] = [
        [t('print.resistances'), defenses.resistances],
        [t('print.weaknesses'), defenses.weaknesses],
        [t('print.immunities'), defenses.immunities],
        [t('print.fastHealing'), defenses.fastHealing],
        // la riga «Rigenerazione» compare solo se il PG ha rigenerazione: niente riga vuota in più (layoutPage1 non la conta)
        ...(defenses.regeneration.items.length > 0 ? [[t('print.regeneration'), defenses.regeneration] as [string, ClippedList<string>]] : []),
        [t('print.conditions'), defenses.conditions],
    ];
    const profText = (list: ClippedList<{ category: string; rank: string }>) =>
        list.items.map(p => `${p.category} (${t(`prof.short.${p.rank}`)})`).join(', ') + (list.hidden > 0 ? ` ${moreLabel(t, list.hidden)}` : '');
    return (
        <section className="ps-page ps-page-1" data-page="1">
            <header className="ps-header">
                <div className="ps-header-row">
                    <Field label={t('character.name')} value={header.name} wide />
                    <Field label={t('character.player')} value={header.player} />
                    <Field label={t('stats.level')} value={header.level} />
                    <Field label={t('print.xp')} value={header.xp ?? ''} />
                    <Field label={t(header.mythic ? 'stats.mythicPoints' : 'stats.heroPoints')} value={header.heroPoints || ''} />
                </div>
                <div className="ps-header-row">
                    <Field label={t('label.ancestry')} value={header.ancestry} />
                    <Field label={t('builder.heritage')} value={header.heritage} />
                    <Field label={t('stats.size')} value={header.size} />
                    <Field label={t('builder.background')} value={header.background} />
                    <Field label={t('label.class')} value={header.className} />
                </div>
            </header>

            <div className="ps-body">
                <div className="ps-col ps-col-left">
                    <div className="ps-abilities">
                        {abilities.map(a => (
                            <div key={a.key} className="ps-ability">
                                <div className="ps-ability-label">{a.label}</div>
                                <div className="ps-ability-mod">{formatPrintBonus(a.modifier)}</div>
                                <div className="ps-ability-score">{a.score}</div>
                            </div>
                        ))}
                    </div>

                    <Section title={t('stats.armorClass')} className="ps-ac">
                        <div className="ps-ac-main">
                            <div className="ps-ac-total" aria-label={t('stats.armorClass')}>{ac.total}</div>
                            <div className="ps-ac-side">
                                <Parts data={ac} abilityLabel={t('ability.short.dex')} t={t} />
                                <div className="ps-ac-armor">
                                    <span className="ps-muted">{t('print.armor')}:</span> {ac.armorName || t('armorProficiency.unarmored')}
                                    {' '}<RankBoxes rank={ac.rank} t={t} />
                                </div>
                                <div className="ps-ac-shield">
                                    <span className="ps-muted">{t('label.shield')}:</span>{' '}
                                    {ac.shield
                                        ? `${ac.shield.name} · ${t('print.hardness')} ${ac.shield.hardness} · ${t('ui.hitPoints')} ${ac.shield.maxHp} · ${t('print.break')} ${ac.shield.breakThreshold}`
                                        : '—'}
                                    {ac.shield?.blockNotes.map(note => <div key={note}>{note}</div>)}
                                </div>
                            </div>
                        </div>
                    </Section>

                    <Section title={t('print.saves')} className="ps-saves">
                        {saves.map(s => (
                            <div key={s.key} className="ps-save-row">
                                <RankBoxes rank={s.rank} t={t} />
                                <span className="ps-save-name">{s.label}</span>
                                <span className="ps-save-total">{formatPrintBonus(s.total)}</span>
                                <Parts data={s} abilityLabel={t(`ability.short.${{ fortitude: 'con', reflex: 'dex', will: 'wis' }[s.key]}`)} t={t} />
                            </div>
                        ))}
                    </Section>

                    <Section title={t('stats.perception')} className="ps-perception">
                        <div className="ps-save-row">
                            <RankBoxes rank={perception.rank} t={t} />
                            <span className="ps-save-name">{t('stats.perception')}</span>
                            <span className="ps-save-total">{formatPrintBonus(perception.total)}</span>
                            <Parts data={perception} abilityLabel={t('ability.short.wis')} t={t} />
                        </div>
                        <div className="ps-line"><span className="ps-muted">{t('stats.senses')}:</span> {listText(layout.senses, t) || '—'}</div>
                    </Section>

                    <Section title={t('ui.hitPoints')} className="ps-hp">
                        <div className="ps-hp-row">
                            <div className="ps-hp-cell"><div className="ps-hp-value">{data.hitPoints.max}</div><div className="ps-field-label">{t('print.max')}</div></div>
                            <div className="ps-hp-cell"><div className="ps-hp-value">{' '}</div><div className="ps-field-label">{t('print.current')}</div></div>
                            <div className="ps-hp-cell"><div className="ps-hp-value">{' '}</div><div className="ps-field-label">{t('print.temporary')}</div></div>
                        </div>
                        <div className="ps-track">
                            <span className="ps-muted">{t('print.dying')}</span>
                            {Array.from({ length: dyingBoxes }, (_, i) => <span key={i} className={`ps-box ps-box-lg${i < data.dying ? ' ps-box-on' : ''}`} />)}
                            <span className="ps-muted ps-track-gap">{t('print.wounded')}</span>
                            {Array.from({ length: woundedBoxes }, (_, i) => <span key={i} className={`ps-box ps-box-lg${i < data.wounded ? ' ps-box-on' : ''}`} />)}
                        </div>
                    </Section>

                    <Section title={t('print.defenses')} className="ps-defenses">
                        {defenseRows.map(([label, values]) => (
                            <div key={label} className="ps-line"><span className="ps-muted">{label}:</span> {listText(values, t)}</div>
                        ))}
                    </Section>
                </div>

                <div className="ps-col ps-col-right">
                    <Section title={t('print.skills')} className="ps-skills">
                        <div className="ps-skill-head">
                            <span />
                            <span />
                            <span>{t('print.part.ability')}</span>
                            <span>{t('print.total')}</span>
                            <span className="ps-skill-parts">{t('print.part.ability')} · {t('print.part.prof')} · {t('print.part.item')} · {t('print.part.armor')}</span>
                        </div>
                        {skills.items.map(s => (
                            <div key={s.key} className="ps-skill-row" data-skill={s.key}>
                                <RankBoxes rank={s.rank} t={t} />
                                <span className="ps-skill-name">{s.name}</span>
                                <span className="ps-skill-ability">{s.abilityLabel}</span>
                                <span className="ps-skill-total">{formatPrintBonus(s.total)}</span>
                                <span className="ps-skill-parts">
                                    {formatPrintBonus(s.ability)} · {formatPrintBonus(s.proficiency)} · {formatPrintBonus(s.item)} · {formatPrintBonus(s.armor)}
                                </span>
                            </div>
                        ))}
                        {skills.hidden > 0 && <div className="ps-more" data-more="skills">{moreLabel(t, skills.hidden)}</div>}
                    </Section>

                    <Section title={t('print.strikes')} className="ps-strikes-section">
                        <StrikeTable title={t('print.melee')} block={strikes.melee} t={t} />
                        <StrikeTable title={t('print.ranged')} block={strikes.ranged} t={t} />
                    </Section>

                    <Section title={t('print.other')} className="ps-other">
                        <div className="ps-line"><span className="ps-muted">{t('stats.speed')}:</span> {listText(layout.speed, t, ' · ')}</div>
                        <div className="ps-line"><span className="ps-muted">{t('stats.languages')}:</span> {listText(layout.languages, t) || '—'}</div>
                        <div className="ps-line">
                            <span className="ps-muted">{t('stats.classDC')}:</span>{' '}
                            {layout.classDCs.items.length > 0
                                ? layout.classDCs.items.map(d => `${d.name} ${d.value}`).join(' · ') + (layout.classDCs.hidden > 0 ? ` ${moreLabel(t, layout.classDCs.hidden)}` : '')
                                : '—'}
                        </div>
                        <div className="ps-line">
                            <span className="ps-muted">{t('print.weapons')}:</span>{' '}
                            {profText(layout.weapons) || '—'}
                        </div>
                        <div className="ps-line">
                            <span className="ps-muted">{t('print.armors')}:</span>{' '}
                            {profText(layout.armors) || '—'}
                        </div>
                    </Section>
                </div>
            </div>
        </section>
    );
}

/** Rotta /sheet/:id/print: anteprima a schermo identica alla carta (A4) e stampa. Con `?print=1` apre il dialogo di stampa da sola. */
export default function PrintSheet() {
    const { id } = useParams<{ id: string }>();
    const [search, setSearch] = useSearchParams();
    const { language, t } = useLanguage();
    const printedRef = useRef(false);

    // La stampa non modifica il personaggio: stesso passo di preparazione della scheda (migrazione + ricalcolo), senza salvarlo
    const character: Character | null = useMemo(() => {
        const found = id ? getCharacter(id) : undefined;
        return found ? prepareStoredCharacter(found) : null;
    }, [id]);
    const printLanguage = language === 'it' ? 'it' : 'en';
    const page1 = useMemo(() => character ? buildPrintPage1(character, printLanguage) : null, [character, printLanguage]);
    // pagine 2 e 3: dati e capienza (righe adattive, «+N altri» al posto del taglio)
    const pages23 = useMemo(() => {
        if (!character) return null;
        const page2 = buildPrintPage2(character, printLanguage);
        const page3 = buildPrintPage3(character, printLanguage);
        // pagina 4: solo se il PG ha incantesimi, focus, innati, oggetti con incantesimi o rituali
        return { page2, layout2: layoutPage2(page2.levels, page2.inventory), page3, actions: layoutActions(page3.actions), page4: buildPrintPage4(character, printLanguage) };
    }, [character, printLanguage]);

    // pagina 5: i compagni. I testi italiani delle creature evocate arrivano a richiesta: quando arrivano la pagina si ricalcola
    const creatureTexts = useCreatureTexts();
    const page5 = useMemo(() => {
        void creatureTexts;
        return character ? buildPrintPage5(character, printLanguage) : null;
    }, [character, printLanguage, creatureTexts]);

    // Il nome del file del PDF e' il titolo del documento
    useEffect(() => {
        if (!character) return;
        const previous = document.title;
        document.title = character.name || previous;
        return () => { document.title = previous; };
    }, [character]);

    const autoPrint = search.get('print') === '1';
    useEffect(() => {
        if (!autoPrint || !page1 || printedRef.current) return;
        let cancelled = false;
        const run = async () => {
            try { await document.fonts?.ready; } catch { /* nessun font da attendere */ }
            // le evocazioni in italiano hanno i testi a richiesta: si aspettano prima di aprire la finestra di stampa
            if (printLanguage === 'it' && character && getSummons(character).length > 0) {
                try { await loadSummonTexts(); } catch { /* offline: si stampa con i nomi e i testi disponibili */ }
            }
            // un frame per far dipingere le pagine prima del dialogo
            await new Promise(resolve => setTimeout(resolve, 250));
            if (cancelled) return;
            // una sola volta per apertura: la pulizia dell'effetto non azzera il segno (un nuovo calcolo dei dati non rilancia la stampa)
            printedRef.current = true;
            // il parametro non resta nell'indirizzo: un ricaricamento o un «indietro» non riapre il dialogo
            setSearch(prev => { const next = new URLSearchParams(prev); next.delete('print'); return next; }, { replace: true });
            window.print();
        };
        void run();
        return () => { cancelled = true; };
    }, [autoPrint, page1, setSearch, character, printLanguage]);

    const pageScale = usePageScale();

    if (!character || !page1 || !pages23) {
        return (
            <div className="print-sheet-root">
                <div className="ps-toolbar"><Link to="/characters" className="ps-toolbar-link">{t('print.back')}</Link></div>
                <p className="ps-notfound">{t('print.notFound')}</p>
            </div>
        );
    }

    const subtitle = [`${t('stats.level')} ${page1.header.level}`, page1.header.className].filter(Boolean).join(' · ');
    return (
        <div className="print-sheet-root">
            <div className="ps-toolbar">
                <Link to={`/sheet/${character.id}`} className="ps-toolbar-link">{t('print.back')}</Link>
                <button type="button" className="ps-toolbar-print" onClick={() => window.print()}>{t('menu.printPDF')}</button>
            </div>
            {/* su schermo stretto le pagine A4 si rimpiccioliscono (zoom) per stare intere; in stampa la scala non vale */}
            <div className="ps-pages" style={{ '--ps-scale': pageScale } as CSSProperties}>
                <Page1 data={page1} t={t} />
                <PrintPage2 data={pages23.page2} layout={pages23.layout2} subtitle={subtitle} t={t} />
                <PrintPage3 data={pages23.page3} actions={pages23.actions} subtitle={subtitle} language={printLanguage} t={t} />
                {pages23.page4 && <PrintPage4 data={pages23.page4} subtitle={subtitle} t={t} />}
                {page5 && <PrintPage5 data={page5} subtitle={subtitle} t={t} />}
            </div>
        </div>
    );
}
