/**
 * K16 per occorrenza, forme di battaglia (battle-form-library.json). Le destinazioni sono la vista della scheda «Forma» (computeBattleFormView, senza i
 * campi che portano le regole) e le spunte sui tiri salvezza del personaggio in forma (getBattleFormSaveModifiers). Per le chiavi che data/battleForms
 * legge (PARSED) si toglie dalla definizione gia' analizzata l'elemento nato dalla regola (la cache di getBattleForms non si puo' azzerare) e si
 * confrontano le destinazioni a ogni rango e scelta; le altre chiavi non entrano nella definizione e quindi non possono cambiare niente (che siano
 * proprio queste lo controlla un test sui sorgenti).
 */
import fs from 'node:fs';
import path from 'node:path';
import library from '../data/battle-form-library.json';
import effectLibrary from '../data/effect-library.json';
import { getBattleForms, type BattleFormDef } from '../data/battleForms';
import { computeBattleFormView } from '../utils/battleFormView';
import { getBattleFormSaveModifiers } from '../utils/battleFormRollModifiers';
import type { Character } from '../types/character';
import type { OccurrenceResult } from './k16OccorrenzeRun';
import type { AuditedRule } from './k16OccorrenzeLib';

const DATA = path.resolve(__dirname, '../data/pf2e');

export interface FormOccurrence { id: string; form: string; formName: string; rule: AuditedRule; def: BattleFormDef; parsed?: unknown[]; element?: unknown }

/** La lista della definizione dove finisce quella chiave, con il filtro con cui il lettore la accetta */
const PARSED: Record<string, { list: (def: BattleFormDef) => unknown[]; accepts: (rule: AuditedRule) => boolean }> = {
    BattleForm: { list: def => def.rules, accepts: () => true },
    DamageDice: { list: def => def.damageDice, accepts: r => typeof r.dieSize === 'string' && (typeof r.diceNumber === 'number' || typeof r.diceNumber === 'string') },
    Resistance: { list: def => def.resistanceRules, accepts: r => (typeof r.value === 'number' || typeof r.value === 'string') && [r.type].flat().some(t => typeof t === 'string') },
    ChoiceSet: { list: def => def.choices, accepts: r => Array.isArray(r.choices) && (typeof r.flag === 'string' || typeof r.rollOption === 'string') },
    RollOption: { list: def => def.rollOptions, accepts: r => typeof r.option === 'string' },
    FlatModifier: { list: def => def.flatModifiers, accepts: r => (typeof r.value === 'number' || typeof r.value === 'string') && [r.selector ?? r.selectors].flat().some(s => typeof s === 'string') },
    BaseSpeed: { list: def => def.speedRules, accepts: r => typeof r.selector === 'string' && (typeof r.value === 'number' || typeof r.value === 'string') },
    Strike: { list: def => def.ownStrikeRules, accepts: r => typeof r.slug === 'string' && !!(r.damage as { base?: { die?: string } } | undefined)?.base?.die },
    CreatureSize: { list: def => def.sizeRules, accepts: r => typeof r.value === 'string' },
    AdjustStrike: { list: def => def.strikePropertyRules, accepts: r => r.mode === 'add' && typeof r.value === 'string' },
};

export const PARSED_KEYS = Object.keys(PARSED);

/**
 * Chiavi che battleFormView nomina per le regole degli EFFETTI accesi sul personaggio (`source.kind === 'effect'`), non per quelle della forma: le forme
 * non stanno nella libreria degli effetti, quindi le loro regole non arrivano a quel lettore.
 * ItemAlteration: il tipo di danno che One with the Spirits dà anche ai Colpi della forma (effectStrikeAlterations).
 */
export const NAMED_FOR_EFFECTS = ['ItemAlteration'];

/** Il sorgente che analizza la definizione delle forme */
export const FORM_PARSER = '../data/battleForms.ts';

/** Le chiavi di regola delle forme che i lettori dell'app NOMINANO tra apici nei loro sorgenti: devono essere quelle di PARSED più NAMED_FOR_EFFECTS */
export function keysNamedByFormReaders(keys: string[], files: string[] = [FORM_PARSER, '../utils/battleFormView.ts']): string[] {
    const sources = files.map(file => fs.readFileSync(path.resolve(__dirname, file), 'utf8')).join('\n');
    return keys.filter(key => new RegExp(`['"\`]${key}['"\`]`).test(sources));
}

/** Le forme che stanno anche nella libreria degli effetti: le loro regole arriverebbero ai lettori degli effetti (devono essere zero) */
export function formsInEffectLibrary(): string[] {
    const effects = new Set((effectLibrary as Array<{ path: string }>).map(e => e.path));
    return (library as Array<{ path: string }>).map(f => f.path).filter(file => effects.has(file));
}

export function formOccurrences(ruleForm: (rule: Record<string, unknown>) => string): FormOccurrence[] {
    const defs = new Map(getBattleForms().map(d => [d.id, d]));
    const out: FormOccurrence[] = [];
    for (const { path: file } of library as Array<{ path: string }>) {
        const raw = JSON.parse(fs.readFileSync(path.join(DATA, file), 'utf8')) as { _id: string; name: string; system: { rules?: AuditedRule[] } };
        const def = defs.get(raw._id);
        if (!def) throw new Error(`Forma senza definizione: ${raw.name}`);
        const seen: Record<string, number> = {};
        (raw.system.rules ?? []).forEach((rule, index) => {
            const key = String(rule.key);
            const reader = PARSED[key];
            let parsed: unknown[] | undefined;
            let element: unknown;
            if (reader && reader.accepts(rule)) {
                const n = seen[key] ?? 0;
                seen[key] = n + 1;
                parsed = reader.list(def);
                element = parsed[n];
            }
            out.push({ id: `battleForms:${def.name}#${index}:${key}`, form: ruleForm(rule), formName: def.name, rule, def, parsed, element });
        });
    }
    return out;
}

const viewReplacer = (key: string, value: unknown) => (key === 'def' || key === 'resolved' ? undefined : value);

/** Le combinazioni di scelte: tutte quando sono poche (Forma Draconica: certe resistenze chiedono drago E tradizione), una scelta per volta altrimenti */
function pickSets(def: BattleFormDef): Array<Record<string, string>> {
    const combinations = def.choices.reduce((n, c) => n * c.options.length, 1);
    if (combinations <= 300) {
        return def.choices.reduce<Array<Record<string, string>>>(
            (sets, choice) => sets.flatMap(set => choice.options.map(option => ({ ...set, [choice.flag]: option.key }))), [{}]);
    }
    const first = Object.fromEntries(def.choices.map(c => [c.flag, c.options[0].key]));
    return def.choices.flatMap(choice => choice.options.map(option => ({ ...first, [choice.flag]: option.key })));
}

function views(character: Character, def: BattleFormDef): string {
    // Senza scelte c'e' una sola combinazione, quella vuota; con le scelte si prova anche la vista senza averne fatta nessuna
    const picks = def.choices.length > 0 ? [{}, ...pickSets(def)] : [{}];
    const out: string[] = [];
    for (let rank = def.rank; rank <= Math.max(def.rank, 10); rank++) {
        for (const choices of picks) {
            try {
                out.push(JSON.stringify(computeBattleFormView(character, { formId: def.id, rank, choices, source: 'spell' }), viewReplacer));
                // L'altra destinazione delle forme: le spunte sui tiri salvezza del personaggio in forma (utils/battleFormRollModifiers.ts)
                out.push(JSON.stringify(getBattleFormSaveModifiers({ ...character, battleForm: { formId: def.id, rank, choices, source: 'spell' } })));
            } catch (error) {
                out.push(`errore: ${(error as Error).message}`);
            }
        }
    }
    return out.join('\n');
}

export function createFormRunner(character: Character) {
    const baselines = new Map<string, string>();
    return (o: FormOccurrence): OccurrenceResult => {
        if (!o.parsed || o.element === undefined) return { outcome: 'niente', detail: 'chiave non letta da data/battleForms' };
        let before = baselines.get(o.def.id);
        if (before === undefined) { before = views(character, o.def); baselines.set(o.def.id, before); }
        const at = o.parsed.indexOf(o.element);
        if (at < 0) throw new Error(`Elemento non trovato: ${o.id}`);
        o.parsed.splice(at, 1);
        try {
            return views(character, o.def) === before ? { outcome: 'niente' } : { outcome: 'effetto', where: ['scheda Forma'] };
        } finally {
            o.parsed.splice(at, 0, o.element);
        }
    };
}
