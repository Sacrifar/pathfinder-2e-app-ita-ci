/**
 * Strato 5 dell'audit «compagni»: forme di battaglia (incantesimi di polimorfismo).
 * Oracolo indipendente: il TESTO dell'incantesimo (src/data/pf2e/spells/**), rango per rango («Heightened (Nth) You instead gain...»): CA = N + livello,
 * PF temporanei, modificatore di attacco, bonus ai danni, Atletica/Acrobazia, dadi raddoppiati; per le varianti elencate nel testo anche Velocita' e dadi
 * dei Colpi. L'app invece legge l'effetto Foundry (spell-effects) tramite data/battleForms. Le frasi che il parser non riconosce non si controllano: il
 * conteggio per campo e' nel rapporto (audit-out/compagni.json).
 * Regole «la piu' alta»: il proprio modificatore si usa solo se piu' alto (Colpi e abilita'), con +2 di stato per Forma Indomita.
 * Testo: la scheda «Forma» in italiano non deve mostrare parole inglesi di gioco.
 */
import { createElement } from 'react';
import fs from 'node:fs';
import path from 'node:path';
import { BattleFormTab } from '../components/desktop/BattleFormTab';
import { getBattleForms, getBattleFormNameIt, type BattleFormDef } from '../data/battleForms';
import { activateBattleForm, maxBattleFormRank } from '../utils/battleFormState';
import { computeBattleFormView, type BattleFormView } from '../utils/battleFormView';
import { getBattleFormStrikeName } from '../utils/battleFormTab';
import { getContentNameIt } from '../data/translations';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { Findings, LEVELS, master, renderUi, visibleText } from './compagniLib';
import { findSpellFiles, slugify, spellText, variantChunk } from './compagniFormeTesto';

export { spellText, variantChunk };

export interface TextNumbers { ac?: number; tempHp?: number; attack?: number; damage?: number; skill?: number; diceMultiplier: number }

const PATTERNS: Array<[Exclude<keyof TextNumbers, 'diceMultiplier'>, RegExp]> = [
    ['ac', /\bAC(?: =| of| equal to)? (\d+) \+ your level/i],
    ['tempHp', /\b(\d+) temporary (?:Hit Points|HP)\b/i],
    ['attack', /\battack modifier (?:is |of )?\+(\d+)/i],
    ['damage', /\bdamage bonus (?:is |of )?\+(\d+)/i],
    ['skill', /\b(?:Athletics|Acrobatics)(?: \([^)]*\))?(?: or (?:Athletics|Acrobatics)(?: \([^)]*\))?)?(?: modifier(?: of)?)? \+(\d+)/i],
];

/** I numeri del testo al rango chiesto: quelli di base, poi ogni potenziamento fino a quel rango (quello che non nomina resta) */
export function numbersAtRank(text: string, rank: number): TextNumbers {
    const parts = text.split(/(?=Heightened \(\d+(?:st|nd|rd|th)\))/);
    const out: TextNumbers = { diceMultiplier: 1 };
    for (const [index, part] of parts.entries()) {
        const at = index === 0 ? 0 : Number(/Heightened \((\d+)/.exec(part)![1]);
        if (at > rank) continue;
        for (const [key, pattern] of PATTERNS) {
            const m = pattern.exec(part);
            if (m) out[key] = Number(m[1]);
        }
        if (index > 0) out.diceMultiplier = /double (?:the (?:number of )?)?damage dice/i.test(part) ? 2 : 1;
    }
    return out;
}

/** I nomi dei Colpi a distanza che il testo della variante elenca («Ranged 1 hurled debris (...)»), come slug */
export function textRangedStrikes(chunk: string): Set<string> {
    const names = (kind: 'Ranged' | 'Melee') => [...chunk.matchAll(new RegExp(`${kind} (?:\\d |one-action )?(?:a |an )?([a-z][a-z’' -]*?)(?: \\(|,? Damage)`, 'g'))].map(m => m[1].trim().replace(/\s+/g, '-'));
    // Un'arma che si puo' anche lanciare (tridente) resta tra i Colpi in mischia
    const melee = new Set(names('Melee'));
    return new Set(names('Ranged').filter(name => !melee.has(name)));
}

/** Valore proprio di una variante per i PF temporanei («40 temporary Hit Points when you choose this form instead of 30», «increases to 30») */
export function variantTempHp(chunk: string): number | undefined {
    const m = /(\d+) temporary (?:Hit Points|HP) when you choose this form|temporary (?:Hit Points|HP) (?:you )?gain(?:ed)? increases? to (\d+)/i.exec(chunk);
    return m ? Number(m[1] ?? m[2]) : undefined;
}

const STRIKE = /Melee (?:\d |one-action )?(?:a |an )?[A-Za-z ]+?(?: \([^)]*\))?,? Damage (\d+)d(\d+)/g;

export function textStrikeDice(chunk: string, multiplier: number): string[] {
    return [...chunk.matchAll(STRIKE)].map(m => `${Number(m[1]) * multiplier}d${m[2]}`).sort();
}

export function textSpeeds(chunk: string): Record<string, number> {
    const before = chunk.split('Melee')[0];
    const out: Record<string, number> = {};
    // Solo numeri preceduti da «Speed» o da un tipo di movimento: «echolocation 40 feet», «scent 30 feet» e «reach 15 feet» sono altro
    for (const m of before.matchAll(/(?:\b(fly|swim|climb|burrow) (?:Speed )?|\bSpeed )(\d+) feet/g)) out[m[1] ?? 'land'] = Number(m[2]);
    return out;
}

interface Subject { def: BattleFormDef; variant?: string; choices: Record<string, string> }

/** Una voce per effetto; gli effetti con una scelta di variante (Forma Elementale) danno una voce per opzione */
function subjects(): Subject[] {
    return getBattleForms().flatMap<Subject>(def => {
        const first = def.choices[0];
        if (!first) return [{ def, variant: def.variant, choices: {} }];
        return first.options.map(option => ({
            def,
            variant: def.variant ?? option.key.replace(/(^|[-_ ])\w/g, c => c.toUpperCase()),
            choices: { ...Object.fromEntries(def.choices.map(c => [c.flag, c.options[0].key])), [first.flag]: option.key },
        }));
    });
}

/** Confronti col testo Foundry dove il manuale da' ragione all'app: eccezione con il motivo */
// Oggi nessuna: Element Embodied segue Impossible Magic p. 134 come il testo dell'incantesimo (+15; l'app usava il «listed damage» di Secrets of Magic)
export const TEXT_EXCEPTIONS: Record<string, string> = {};

function checkAgainstText(findings: Findings, coverage: Record<string, number>, noSpellText: Set<string>, notInText: Set<string>): number {
    const files = findSpellFiles();
    const all = subjects();
    let cases = 0;
    const covered = (key: string) => { coverage[key] = (coverage[key] ?? 0) + 1; };
    for (const subject of all) {
        const { def } = subject;
        if (def.source !== 'spell') continue;
        const file = files.get(slugify(def.family));
        if (!file) { noSpellText.add(def.family); continue; }
        const text = spellText(file);
        const variants = [...new Set(all.filter(s => s.def.family === def.family && s.variant).map(s => s.variant!))];
        for (let rank = def.rank; rank <= 10; rank++) {
            const character = master('wizard', Math.min(20, rank * 2 - 1));
            const view = computeBattleFormView(character, { formId: def.id, rank, choices: subject.choices, source: 'spell' });
            if (!view) { findings.add(`forma:vista-mancante:${def.name}`, `rango ${rank}`); continue; }
            cases += 1;
            const want = numbersAtRank(text, rank);
            const where = `${def.name}${subject.variant && !def.variant ? ` [${subject.variant}]` : ''} rango ${rank}`;
            // Effetti di una variante che il testo dell'incantesimo di oggi non nomina (versioni legacy: deva di Forma Angelica, ceustodaemon...):
            // il testo non e' il loro oracolo
            if (subject.variant && !text.toLowerCase().includes(subject.variant.toLowerCase().replace(/-/g, ' '))) {
                notInText.add(`${def.family}: ${subject.variant}`);
                continue;
            }
            const compare = (field: string, got: unknown, expected: unknown) => {
                if (expected === undefined || TEXT_EXCEPTIONS[`${def.family}:${field}`]) return;
                covered(field);
                if (JSON.stringify(got) !== JSON.stringify(expected)) findings.add(`forma:testo-diverso:${def.family}:${field}`, `${where}: app ${JSON.stringify(got)}, testo ${JSON.stringify(expected)}`);
            };
            if (want.ac !== undefined) compare('ca', view.ac?.base, want.ac + character.level);
            const chunk = subject.variant ? variantChunk(text, subject.variant, variants) : undefined;
            const ownTempHp = chunk ? variantTempHp(chunk) : undefined;
            // Con un valore proprio della variante il testo non dice come cresce ai ranghi superiori: si confronta solo il rango base
            if (ownTempHp === undefined) compare('pf-temporanei', view.tempHp?.granted, want.tempHp);
            else if (rank === def.rank) compare('pf-temporanei', view.tempHp?.granted, ownTempHp);
            // Il bonus ai danni e i dadi del testo valgono per la mischia: i Colpi a distanza (gittata nell'app o «Ranged» nel testo) restano fuori
            const rangedNames = chunk ? textRangedStrikes(chunk) : new Set<string>();
            const melee = view.strikes.filter(s => !s.range && !rangedNames.has(s.slug));
            if (want.attack !== undefined) {
                const bonuses = [...new Set(view.strikes.map(s => s.formBonus))];
                compare('attacco', bonuses, bonuses.length ? [want.attack] : undefined);
            }
            if (want.damage !== undefined) {
                const bonuses = [...new Set(melee.filter(s => s.damage.dice).map(s => s.damage.modifier))];
                compare('bonus-danni', bonuses, bonuses.length ? [want.damage] : undefined);
            }
            if (want.skill !== undefined) {
                const skills = view.skills.filter(s => s.id === 'athletics' || s.id === 'acrobatics').map(s => s.formMod);
                if (skills.length) compare('abilita', Math.max(...skills), want.skill);
                else compare('abilita', 'assente', want.skill);
            }
            if (chunk) {
                const dice = textStrikeDice(chunk, want.diceMultiplier);
                // «increase damage by one damage die» ai ranghi superiori: il parser non lo rappresenta, i dadi non si confrontano da li' in su
                const oneMoreDie = [...text.matchAll(/Heightened \((\d+)[^)]*\)(?:(?!Heightened).)*?one (?:additional )?damage die/gi)].some(m => rank >= Number(m[1]));
                if (dice.length && !oneMoreDie) compare('dadi-dei-colpi', melee.filter(s => s.damage.dice).map(s => `${s.damage.dice}${s.damage.die}`).sort(), dice);
                // I Colpi a distanza del testo devono avere una gittata nell'app (altrimenti passano per mischia)
                // Solo quelli con una gittata scritta («range increment 20 feet», «range 90 feet»): un'arma lanciata («thrown 20 feet») e' lo stesso Colpo
                const ranged = (chunk.match(/Ranged (?:\d |one-action )?[^()]*\([^)]*\brange\b[^)]*\)/g) ?? []).length;
                if (rank === def.rank && ranged > 0) compare('colpi-a-distanza', view.strikes.filter(s => s.range).length, ranged);
                const speeds = textSpeeds(chunk);
                // Solo al rango base: i potenziamenti non ripetono le Velocita' della variante
                if (rank === def.rank && Object.keys(speeds).length) compare('velocita', Object.fromEntries(Object.entries(view.speeds).sort()), Object.fromEntries(Object.entries(speeds).sort()));
            }
        }
    }
    return cases;
}

/** «Il tuo, se piu' alto»: Colpi (attacco senz'armi) e abilita'; Forma Indomita aggiunge +2 di stato quando si usa il proprio attacco */
function checkOwnIfHigher(findings: Findings): { casi: number; proprioPiuAlto: number; formaPiuAlta: number } {
    const tally = { casi: 0, proprioPiuAlto: 0, formaPiuAlta: 0 };
    for (const level of LEVELS) {
        for (const id of ['fighter', 'wizard', 'druid'] as const) {
            const character = master(id, level);
            for (const { def, choices } of subjects()) {
                if (def.source === 'spell' && def.rank > maxBattleFormRank(character)) continue;
                const rank = def.source === 'feat' ? def.rank : maxBattleFormRank(character);
                const view = computeBattleFormView(character, { formId: def.id, rank, choices, source: 'spell' });
                const untamed = computeBattleFormView(character, { formId: def.id, rank, choices, source: 'untamed-form' });
                if (!view || !untamed) continue;
                tally.casi += 1;
                const check = (v: BattleFormView, isUntamed: boolean) => {
                    for (const strike of v.strikes) {
                        const raw = v.resolved.strikes[strike.slug];
                        const own = strike.ownBonus;
                        const useOwn = own > strike.formBonus && raw.ownIfHigher !== false;
                        const bonus = isUntamed && useOwn && def.family !== 'Pest Form' ? 2 : 0;
                        if (useOwn) tally.proprioPiuAlto += 1; else tally.formaPiuAlta += 1;
                        const want = useOwn ? own + bonus : strike.formBonus;
                        if (strike.attack !== want) findings.add(`forma:regola-il-piu-alto:attacco${isUntamed ? '-indomita' : ''}`, `${def.name} ${id} ${level} ${strike.slug}: ${strike.attack}, atteso ${want}`);
                    }
                    for (const skill of v.skills) {
                        const flag = v.resolved.skills[skill.id].ownIfHigher;
                        const want = skill.ownMod > skill.formMod && flag !== false ? skill.ownMod : skill.formMod;
                        if (skill.total !== want) findings.add('forma:regola-il-piu-alto:abilita', `${def.name} ${id} ${level} ${skill.id}: ${skill.total}, atteso ${want}`);
                    }
                };
                check(view, false);
                check(untamed, true);
            }
        }
    }
    return tally;
}

// «Agile» e' anche italiano: non e' nell'elenco
const ENGLISH_IN_IT = /\b(?:feet|bludgeoning|piercing|slashing|fire damage|cold|electricity|low-light|darkvision|scent|imprecise|resistance|weakness|immunity|temporary|Speed|fly|swim|climb|burrow|Melee|Strike|Athletics|Acrobatics|Stealth|persistent|bleed|critical|visual|reach|deadly|finesse|backswing|thrown|volley|nonlethal|forceful|sweep|demon|devil)\b/gi;

function checkRendering(findings: Findings, italian: Findings): number {
    let cases = 0;
    for (const { def, choices } of subjects()) {
        const rank = def.source === 'feat' ? def.rank : Math.max(def.rank, 1);
        const level = Math.min(20, Math.max(7, rank * 2 - 1));
        const on = recalculateCharacter(activateBattleForm(master('wizard', level), { formId: def.id, rank, choices }));
        if (!on.battleForm) { findings.add(`forma:non-attivabile:${def.family}`, `${def.name} rango ${rank} livello ${level}`); continue; }
        const text = visibleText(renderUi(createElement(BattleFormTab, { character: on, onCharacterUpdate: () => undefined }), 'it'));
        cases += 1;
        if (/undefined|NaN|\[object|PF2E\.|\bbattleForm\.[a-z]/.test(text)) findings.add(`forma:testo-rotto:${def.family}`, `${def.name}: ${/.{0,60}(undefined|NaN|\[object|PF2E\.|\bbattleForm\.[a-z]).{0,60}/.exec(text)?.[0]}`);
        // La descrizione dell'effetto e' testo Foundry in inglese: si controlla a parte
        const interfaceText = def.description ? text.split(def.description.slice(0, 40))[0] : text;
        const seen = new Set<string>();
        for (const hit of interfaceText.matchAll(ENGLISH_IN_IT)) {
            const word = hit[0].toLowerCase();
            if (seen.has(word)) continue;
            seen.add(word);
            italian.add(`testo:forma-parola-inglese:${word}`, `${def.name}: …${interfaceText.slice(Math.max(0, hit.index - 50), hit.index + 40)}…`);
        }
        if (def.description && text.includes(def.description.slice(0, 60))) italian.add('testo:forma-descrizione-in-inglese', def.name);
        const nameIt = getBattleFormNameIt(def);
        if (nameIt === def.name) italian.add(`testo:forma-nome-in-inglese:${def.family}`, def.name);
        const view = computeBattleFormView(on, on.battleForm!);
        for (const strike of view?.strikes ?? []) {
            const it = getBattleFormStrikeName(strike.slug, 'it', strike.label);
            const en = getBattleFormStrikeName(strike.slug, 'en', strike.label);
            // Un'arma che le traduzioni dell'app chiamano allo stesso modo nelle due lingue («Glaive», equipment.it.json) non e' rimasta in inglese
            if (it === en && getContentNameIt('equipment', en) !== en) italian.add(`testo:forma-colpo-in-inglese:${strike.slug}`, `${def.name}: ${it}`);
        }
    }
    return cases;
}

export function auditForme() {
    const findings = new Findings();
    const italian = new Findings();
    const coverage: Record<string, number> = {};
    const noSpellText = new Set<string>();
    const notInText = new Set<string>();
    const counts = {
        forme: getBattleForms().length,
        confrontiColTesto: checkAgainstText(findings, coverage, noSpellText, notInText),
        campiConfrontati: coverage,
        ilPiuAlto: checkOwnIfHigher(findings),
        schedeInItaliano: checkRendering(findings, italian),
        famiglieDaIncantesimoSenzaTesto: [...noSpellText],
        variantiNonNominateDalTesto: [...notInText].sort(),
    };
    return { findings, italian, counts };
}
