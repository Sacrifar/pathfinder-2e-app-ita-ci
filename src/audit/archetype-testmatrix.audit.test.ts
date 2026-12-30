/*
 * Matrice di test archetipi (E0): ogni Dedizione e ogni talento con trait `archetype`.
 * Nessuna modifica al codice di produzione: rileva soltanto.
 *
 * Run:  npm run audit:effects -- src/audit/archetype-testmatrix.audit.test.ts
 * Output: docs/audit/archetype-testmatrix.md (rigenerato a ogni run, deterministico) + audit-out/archetype-testmatrix.json
 *
 * Meccanismo bug noti: ogni "finding" ha un codice; KNOWN_BUGS mappa codice -> ID dell'audit (docs/audit/archetype.md).
 * - finding senza ID noto  => test rosso (bug nuovo: aggiungerlo a KNOWN_BUGS con severita' e descrizione)
 * - bug noto non piu' osservato => test rosso ("corretto: togli l'eccezione")
 * I test `it.fails` sono i casi minimi espliciti: diventano rossi appena il bug viene corretto.
 */
import { describe, it, expect } from 'vitest';
import { writeFileSync, mkdirSync } from 'fs';
import { dirname } from 'path';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { classes, ancestries } from '../data';
import { getAdditionalFeatOffer } from '../data/archetypeAdditionalFeats';
import { getAllArcaneSchools } from '../utils/wizardArcaneSchool';
import { getFeats, getSpellById, getWeapons } from '../data/pf2e-loader';
import type { LoadedFeat } from '../data/pf2e-loader';
import { recalculateCharacter } from '../utils/characterRecalculator';
import {
    isArchetypeDedication, getArchetypeNameFromDedication, isFeatOfArchetype,
    removeDedicationAndArchetypeFeats, recalculateDedicationTracking,
} from '../utils/archetypeDedication';
import { parseFeatChoices, getChoiceOptions, parseGrantedItems } from '../utils/featChoices';
import { calculateDedicationAdditionalChoices } from '../utils/dedicationAnalyzer';
import { applyFeatSelection } from '../utils/featSelection';
import { getWeaponProficiencyIndexForWeapon, matchesWeaponPredicate } from '../utils/weaponFamiliarity';
import { isInnateSpellSource } from '../data/innateSpellSources';
import { isInactiveArchetypeFeat } from '../utils/featSlotUsage';
import { getRequiredDedications } from '../utils/dedicationRequirements';
import { getFeatSkillGrantByName } from '../data/featSkillGrants';
import { ARCHETYPE_SPELL_FEATS } from '../utils/archetypeSpellFeats';
import { isEsotericCasting } from '../utils/featSpellChoices';
import { getFeatChoiceValue } from '../utils/featChoiceParsing';

const OUT = process.env.AUDIT_OUT ?? 'audit-out';
const REPORT_MD = 'docs/audit/archetype-testmatrix.md';

// ---------------------------------------------------------------- catalogo bug

type Severity = 'ALTA' | 'MEDIA' | 'BASSA';
interface KnownBug { id: string; severity: Severity; title: string; new?: boolean }
/** codice finding -> bug. `new: true` = non presente in docs/audit/archetype.md, scoperto da questa matrice. */
const KNOWN_BUGS: Record<string, KnownBug> = {
    // E2: B3, B4 e B9 chiusi (corretti o falsi positivi documentati in TABLE_EXCEPTIONS / SPELL_TEXT_EXCEPTIONS / SKILL_TEXT_EXCEPTIONS).
    // Residui dichiarati (non sono finding): Animist (abilita di apparizione situazionali).
}

/**
 * Bug dell'audit docs/audit/archetype.md GIA' CORRETTI nel branch (verificato dalla matrice il 2026-11-08): se il codice
 * ricompare e' una regressione (finding non classificato => test rosso) e i test espliciti sotto diventano rossi.
 * A1 REMOVE_LOSES_FEATS, B4 RULE_MARTIAL (era un falso positivo del controllo: la familiarita' e' per-arma), B1 BOGUS_SKILL, B2 RULE_SKILL_*, B5 RULE_SENSE, B6 RULE_SPEED/GATE_SPEED, B7 RULE_RESIST, B8 TEXT_SNEAK,
 * N1 GATE_FOCUS, N2 LANG_UNSTABLE.
 */

/** JSON con chiavi ordinate: confronta lo stato senza dipendere dall'ordine di inserimento delle proprieta' (falso positivo REMOVE_RESIDUE su spellcasting: ordine chiavi, array vuoto contro assente). */
function stableJson(v: unknown): string {
    // array vuoto == proprieta' assente (focusSpells: [] dopo la rimozione contro undefined del PG di base)
    return JSON.stringify(v, (_k, val) => (Array.isArray(val) && val.length === 0 ? undefined
        : val && typeof val === 'object' && !Array.isArray(val)
            ? Object.fromEntries(Object.entries(val as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b)))
            : val));
}

/** Eccezioni documentate: regole passive che NON producono variazione sulla scheda per scelta (gestite al tavolo / toggle). Chiave: slug talento. */
const TABLE_EXCEPTIONS: Record<string, string> = {
    // esempio: 'werecreature-form': 'solo in forma: toggle situazionale',
    'only-my-doom-may-claim-me': 'B7 non applicabile al Mago della matrice: la resistenza dipende dal tipo di danno maledetto del Guerriero (Character.fighterWarriorOfLegend); verificata in dragonDiscipleLabels.test.ts',
};

/** Eccezioni TEXT_SPELL (slug -> motivo): candidati verificati a mano sulla descrizione completa. Non sopprimono i controlli sulle regole. */
const SPELL_TEXT_EXCEPTIONS: Record<string, string> = {
    'beastmaster-dedication': 'B9 falso positivo: concede il compagno animale; i focus spell arrivano da altri talenti beastmaster (gia registrati)',
    'knight-reclaimant-dedication': 'B9 falso positivo: abilita Furtivita/Sopravvivenza (ActiveEffectLike) e bonus ai TS; nessun incantesimo',
    'magic-warrior-dedication': 'B9 falso positivo: Animal Form e solo il riferimento alla maschera; nessun incantesimo',
    'tactile-magic-feedback': 'B9 falso positivo: senso impreciso spellsense (non un incantesimo)',
    'innate-magical-intuition': 'B9 falso positivo: Ricordare Conoscenze su incantesimi innati altrui',
    'soulforger-dedication': 'B9 falso positivo: armamento soulforged; nessun incantesimo',
    'wylderheart-dedication': 'B9 falso positivo: concede Additional Lore e iniziativa; i focus spell arrivano da altri talenti wylderheart',
    "pirate's-pet": 'B9 non modellabile: sceglie un incantesimo comune di 1°/2° grado che ha come bersaglio il famiglio (o Phase Familiar); scelta libera su filtro non esprimibile',
    'unstable-patronage': 'B9 non applicabile: la creatura che lancia la magia e un altro essere (il protetto), non il personaggio',
    'cathartic-focus-spell': 'B9 non modellabile: lo spell focus dipende dalla tabella delle emozioni (voce del giornale non presente nei dati)',
};

/** Eccezioni TEXT_SKILL (slug -> motivo): candidati verificati a mano sulla descrizione completa. */
const SKILL_TEXT_EXCEPTIONS: Record<string, string> = {
    'animist-dedication': 'B3 situazionale: abilita dell apparizione solo quando si e in sintonia (toggle giornaliero dell Animista), non permanenti',
    'talisman-dabbler-dedication': 'B3 falso positivo: addestramento all uso dei talismani (CraftingAbility), non un abilita',
};

// ---------------------------------------------------------------- helper

const cls = (n: string) => classes.find(c => c.name === n)!;
const all = getFeats();
const archetypeFeats = all.filter(f => f.traits.some(t => t.toLowerCase() === 'archetype'));
const dedications = archetypeFeats.filter(isArchetypeDedication);
const RANK: Record<string, number> = { untrained: 0, trained: 1, expert: 2, master: 3, legendary: 4 };
const PROF_OK = new Set(Object.keys(RANK));

function mkBase(className: string, level: number, over: Partial<Character> = {}): Character {
    const ab = { str: 14, dex: 14, con: 14, int: 14, wis: 14, cha: 14 };
    return recalculateCharacter({
        ...createEmptyCharacter(), ancestryId: ancestries.find(a => a.name === 'Human')!.id, classId: cls(className).id,
        level, abilityScores: ab, ...over,
    } as unknown as Character);
}
const FA_VR = { ...createEmptyCharacter().variantRules, freeArchetype: true };

function flatten(o: unknown, p = '', out: Record<string, string> = {}): Record<string, string> {
    if (o === null || o === undefined) { out[p] = String(o); return out; }
    if (Array.isArray(o)) { out[p + '#len'] = String(o.length); o.forEach((v, i) => flatten(v, `${p}[${i}]`, out)); return out; }
    if (typeof o === 'object') { for (const [k, v] of Object.entries(o)) flatten(v, p ? `${p}.${k}` : k, out); return out; }
    out[p] = String(o); return out;
}
const NOISE = /updatedAt|lastModified|createdAt|timestamp/i;
function diffPaths(a: Character, b: Character, skipFeats = true): string[] {
    const strip = (c: Character) => { const { feats, ...rest } = c as Character & { feats: unknown }; void feats; return skipFeats ? rest : c; };
    const fa = flatten(strip(a)), fb = flatten(strip(b));
    const out: string[] = [];
    for (const k of new Set([...Object.keys(fa), ...Object.keys(fb)])) if (fa[k] !== fb[k] && !NOISE.test(k)) out.push(k);
    return out;
}
const touches = (paths: string[], ...prefixes: string[]) => paths.some(p => prefixes.some(x => p === x || p.startsWith(x + '.') || p.startsWith(x + '[') || p.startsWith(x + '#')));

type Rule = { key: string; path?: string; value?: unknown; predicate?: unknown[]; selector?: string; uuid?: string; mode?: string };
const rulesOf = (f: LoadedFeat) => (f.rules || []) as Rule[];
const strip = (s: string) => (s || '').replace(/<[^>]+>/g, ' ').replace(/@\w+\[[^\]]*\](\{[^}]*\})?/g, ' ').replace(/\s+/g, ' ');

const errText = (e: unknown) => String((e as Error)?.stack ?? e).split(/\r?\n/).slice(0, 3).map(x => x.trim().replace(/\(.*[\\/](src[\\/][^)]*)\)/, '($1)')).join(' <- ').slice(0, 260);

interface Finding { code: string; featId: string; featName: string; detail: string }

function uiAdd(ch: Character, f: LoadedFeat, lvl: number, slot: 'class' | 'archetype'): Character {
    let cs = parseFeatChoices(f).filter(c => c.minLevel === undefined || ch.level >= c.minLevel);
    if (isArchetypeDedication(f)) cs = [...cs, ...calculateDedicationAdditionalChoices(f, ch)];
    const choices: Record<string, string> = {};
    // The first spell and the tradition are not independent picks. Greater must
    // also use a tradition the character actually gained from the base feat.
    const esoteric = isEsotericCasting(f);
    let traditions: string[] = f.id === 'greater-esoteric-spellcasting'
        ? ch.spellcasting?.innateSpells?.flatMap(r => r.sourceKey === byId('esoteric-spellcasting').rawId && r.tradition ? [r.tradition] : []) ?? []
        : cs.find(c => c.type === 'spell')?.filter?.traditions ?? [];
    cs.forEach((c, i) => {
        if (c.showWhen) {
            const idx = cs.findIndex(x => x.flag === c.showWhen!.flag);
            if (choices[`${f.id}_${cs[idx]?.flag}_${idx}`] !== c.showWhen.value) return;
        }
        let opts: unknown[] = [];
        try { opts = getChoiceOptions(c, ch, choices) as unknown[]; } catch { /* nessuna opzione */ }
        if (esoteric && c.type === 'spell') {
            opts = opts.filter(o => typeof o === 'string' && getSpellById(o)?.traditions.some(t => traditions.includes(t)));
            const spell = getSpellById(opts[0] as string);
            if (spell) traditions = traditions.filter(t => spell.traditions.includes(t));
        }
        if (esoteric && c.flag === 'tradition') opts = opts.filter(o => typeof o === 'string' && traditions.includes(o));
        const first = opts.find(o => o !== undefined && o !== null);
        if (first !== undefined) {
            const v = typeof first === 'string' || typeof first === 'number' ? first : (first as { value?: string | number }).value;
            if (v !== undefined) choices[`${f.id}_${c.flag}_${i}`] = String(v);
        }
    });
    return applyFeatSelection(ch, {
        feat: f, source: 'class', slotType: slot, level: lvl,
        choices: Object.keys(choices).length ? choices : undefined, grantedItems: parseGrantedItems(f),
    }, 99) || ch;
}

const hasFeat = (ch: Character, f: LoadedFeat) => ch.feats.some(x => x.featId === (f.rawId || f.id) || x.featId === f.id);

/** problemi di sanita' della scheda (NaN, abilita fasulle, proprieta' undefined) */
function sanity(ch: Character, base: Character): Array<{ code: string; detail: string }> {
    const out: Array<{ code: string; detail: string }> = [];
    const nan = Object.entries(flatten(ch)).filter(([k, v]) => (v === 'NaN' || v === 'Infinity' || v === '-Infinity') && !NOISE.test(k)).map(([k]) => k);
    if (nan.length) out.push({ code: 'NAN', detail: nan.slice(0, 3).join(',') });
    const baseNames = new Set(base.skills.map(s => s.name));
    for (const s of ch.skills || []) {
        const bad = typeof s.name !== 'string' || !s.name || /[.{}|$]/.test(s.name) || /^system/i.test(s.name);
        if (bad) out.push({ code: 'BOGUS_SKILL', detail: String(s.name) });
        else if (!baseNames.has(s.name) && !/lore$/i.test(s.name) && !/^(lore|.* lore)/i.test(s.name)) out.push({ code: 'UNKNOWN_SKILL', detail: s.name });
        const undef = Object.entries(s).filter(([, v]) => v === undefined).map(([k]) => k);
        if (undef.length) out.push({ code: 'UNDEF_SKILL_PROP', detail: `${s.name}:${undef.join(',')}` });
        if (!PROF_OK.has(s.proficiency)) out.push({ code: 'BAD_PROFICIENCY', detail: `${s.name}:${String(s.proficiency)}` });
    }
    return out;
}

/** Gruppo ordinario: un'offerta aggiuntiva non sposta il talento né i suoi successori in un altro archetipo. */
const dedFor = (f: LoadedFeat): LoadedFeat | undefined => {
    if (isArchetypeDedication(f)) return undefined;
    const traits = f.traits.map(t => t.toLowerCase());
    const byTrait = dedications.find(d => traits.includes(getArchetypeNameFromDedication(d.name)));
    // Un tratto col nome di un archetipo può indicare solo la classe (Form Lock: tratto `monk`, talento del Lottatore):
    // se la Dedizione richiesta è un'altra, vale quella.
    const required = getRequiredDedications(f);
    if (byTrait && required.length && !required.includes(byTrait.name)) {
        const named = dedications.find(d => required.includes(d.name));
        if (named) return named;
    }
    return byTrait || dedications.find(d => isFeatOfArchetype(f, getArchetypeNameFromDedication(d.name), 0, false));
};
const groups = new Map<string, { ded: LoadedFeat | null; members: LoadedFeat[] }>();
for (const d of dedications) groups.set(d.id, { ded: d, members: [] });
for (const f of archetypeFeats) {
    if (isArchetypeDedication(f)) continue;
    const d = dedFor(f);
    const key = d ? d.id : `(senza-dedizione${f.archetypeFolder ? `:${f.archetypeFolder}` : ''})`;
    if (!groups.has(key)) groups.set(key, { ded: null, members: [] });
    groups.get(key)!.members.push(f);
}

// ---------------------------------------------------------------- analisi per talento

interface FeatResult { f: LoadedFeat; findings: Finding[]; exceptions: string[] }
const results = new Map<string, FeatResult>(); // featId -> risultato
const archFindings = new Map<string, Finding[]>(); // groupKey -> finding a livello archetipo

function analyseFeat(f: LoadedFeat, ded: LoadedFeat | null): FeatResult {
    // Shared feats have no single owning archetype. Test the effect with one of
    // the listed alternatives, keeping the shared group for removal checks.
    if (!ded && !isArchetypeDedication(f)) {
        const alternatives = getRequiredDedications(f);
        ded = dedications.find(d => alternatives.includes(d.name)) ?? null;
    }
    const res: FeatResult = { f, findings: [], exceptions: [] };
    const add = (code: string, detail: string) => res.findings.push({ code, featId: f.id, featName: f.name, detail });
    const lvl = Math.max(2, f.level);
    const isDed = isArchetypeDedication(f);
    const rules = rulesOf(f);
    // Gradi di partenza reali per le caselle addestrato/esperto e maestro.
    const training: Partial<Character> = f.id === 'skill-mastery'
        ? { manualSkillTraining: ['nature'], skillIncreases: { 3: 'arcana' } }
        : f.id === 'mortal-possibility' ? { skillIncreases: { 3: 'arcana', 7: 'arcana' } } : {};
    const bare = mkBase('Wizard', lvl, training);
    let base = bare;
    try {
        if (ded) base = uiAdd(bare, ded, 2, 'class');
        // 1a. slot di classe, percorso UI
        const afterClass = isDed ? uiAdd(bare, f, lvl, 'class') : uiAdd(base, f, lvl, 'class');
        const ref = isDed ? bare : base;
        if (!hasFeat(afterClass, f)) add('NOT_ADDED', 'talento assente dopo applyFeatSelection (slot class)');
        for (const s of sanity(afterClass, bare)) add(s.code, `[class] ${s.detail}`);
        // 1b. slot Archetipo Gratuito
        const faBare = mkBase('Wizard', lvl, { ...training, variantRules: FA_VR } as Partial<Character>);
        const faBase = ded ? uiAdd(faBare, ded, 2, 'archetype') : faBare;
        const afterFA = isDed ? uiAdd(faBare, f, lvl, 'archetype') : uiAdd(faBase, f, lvl, 'archetype');
        if (!hasFeat(afterFA, f)) add('NOT_ADDED', 'talento assente dopo applyFeatSelection (slot archetype/FA)');
        for (const s of sanity(afterFA, faBare)) add(s.code, `[FA] ${s.detail}`);
        const dClass = diffPaths(ref, afterClass), dFA = diffPaths(isDed ? faBare : faBase, afterFA);
        const sig = (d: string[]) => d.filter(p => !/^(archetypeDedications|variantRules)/.test(p)).sort().join('|');
        if (sig(dClass) !== sig(dFA)) add('SLOT_MISMATCH', `class vs FA differiscono: ${sig(dClass).slice(0, 80)} / ${sig(dFA).slice(0, 80)}`);

        // 4. coerenza regole <-> scheda
        const except = TABLE_EXCEPTIONS[f.id];
        const skillsDiff = touches(dClass, 'skills');
        for (const r of rules) {
            if (r.predicate && r.predicate.length) { if (['Sense', 'BaseSpeed', 'Resistance', 'MartialProficiency'].includes(r.key) || (r.key === 'ActiveEffectLike' && /skills/.test(r.path || ''))) res.exceptions.push(`${r.key} con predicato (situazionale)`); continue; }
            if (except) { res.exceptions.push(except); continue; }
            if (r.key === 'ActiveEffectLike' && /^system\.skills\./.test(r.path || '') || (r.key === 'ActiveEffectLike' && /\{item\|/.test(r.path || '') && /skill/i.test(JSON.stringify(rules)))) {
                const m = /^system\.skills\.([a-z-]+)\.rank$/.exec(r.path || '');
                if (m && typeof r.value === 'number') {
                    const sk = afterClass.skills.find(s => s.name.toLowerCase() === m[1]);
                    if (!sk) add('RULE_SKILL_MISSING', `${m[1]} assente`);
                    else if (RANK[sk.proficiency] < r.value) add('RULE_SKILL_MISSING', `${m[1]} atteso rango ${r.value}, trovato ${sk.proficiency}`);
                } else if (m) {
                    if (!skillsDiff) add('RULE_SKILL_FORMULA', `${r.path} value=${JSON.stringify(r.value).slice(0, 60)}`);
                } else if (/^system\.skills\.[a-z0-9-]+-lore$/.test(r.path || '')) {
                    // Lore definito dalla regola (value oggetto con rank formula): deve esistere almeno trained
                    const nm = (r.path || '').split('.').pop()!.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
                    const sk = afterClass.skills.find(x => x.name === nm);
                    if (!sk || RANK[sk.proficiency] < 1) add('RULE_SKILL_CHOICE', `${r.path} value=${JSON.stringify(r.value).slice(0, 60)}`);
                } else if (/\{item\|/.test(r.path || '') && typeof r.value === 'number') {
                    // percorso scelto (Magic Warrior, Thaumaturge): la scelta fatta dal percorso UI deve avere rango >= valore
                    // Ogni aumento deve raggiungere l'abilità della sua casella, anche se ce ne sono due.
                    const entry = afterClass.feats.find(x => x.featId === (f.rawId || f.id) || x.featId === f.id);
                    const flag = /^system\.skills\.\{item\|flags\.system\.rulesSelections\.([^.}]+)(?:\.value)?\}\.rank$/.exec(r.path || '')?.[1];
                    const values = flag && entry ? [getFeatChoiceValue(entry, f, flag)] : Object.values(entry?.choiceMap ?? {});
                    const picked = values.map(v => { try { const o = JSON.parse(String(v)); return String(o?.value ?? v).toLowerCase(); } catch { return String(v).toLowerCase(); } });
                    const sk = afterClass.skills.find(x => picked.includes(x.name.toLowerCase()));
                    if (!sk || RANK[sk.proficiency] < r.value) add('RULE_SKILL_CHOICE', `${r.path} value=${r.value}`);
                } else if (!skillsDiff) add('RULE_SKILL_CHOICE', `${r.path} value=${JSON.stringify(r.value).slice(0, 60)}`);
            }
            if (r.key === 'Sense' && !touches(dClass, 'senses', 'senseDetails')) add('RULE_SENSE', `Sense ${r.selector ?? ''}`);
            if (r.key === 'BaseSpeed' && !touches(dClass, 'speed')) add('RULE_SPEED', `BaseSpeed ${r.selector ?? ''}`);
            if (r.key === 'Resistance' && !touches(dClass, 'resistances')) add('RULE_RESIST', 'Resistance');
            if (r.key === 'MartialProficiency' && (r as Rule & { kind?: string }).kind !== 'defense') {
                // B4 (corretto): la familiarita' e' per-arma (weaponFamiliarity.ts), non una riga di weaponProficiencies:
                // per ogni arma del catalogo che soddisfa la definizione il rango deve essere almeno quello della categoria `sameAs`.
                const sameAs = typeof (r as Rule & { sameAs?: unknown }).sameAs === 'string' ? String((r as Rule & { sameAs?: unknown }).sameAs) : '';
                const wp = (c: string) => RANK[afterClass.weaponProficiencies?.find(p => p.category === c)?.proficiency ?? 'untrained'];
                const expected = ['simple', 'martial', 'advanced'].includes(sameAs) ? wp(sameAs) : 0;
                const def = (r as Rule & { definition?: unknown }).definition;
                const hit = getWeapons().filter(w => matchesWeaponPredicate(def, w));
                if (hit.length === 0) res.exceptions.push(`MartialProficiency ${(r as Rule & { slug?: string }).slug ?? ''}: nessuna arma del catalogo soddisfa la definizione`);
                else if (hit.some(w => getWeaponProficiencyIndexForWeapon(afterClass, w) < expected)) add('RULE_MARTIAL', `MartialProficiency ${(r as Rule & { slug?: string }).slug ?? ''} non applicata a ${hit.find(w => getWeaponProficiencyIndexForWeapon(afterClass, w) < expected)!.name}`);
            }
            if (r.key === 'GrantItem' && typeof r.uuid === 'string' && /\.feats-srd\./.test(r.uuid) && !/[{]/.test(r.uuid)) {
                const nm = r.uuid.split('.').pop()!.toLowerCase();
                const g = all.find(x => x.name.toLowerCase() === nm);
                if (g && !hasFeat(afterClass, g)) add('GRANT_MISSING', `GrantItem ${g.name} non in character.feats`);
            }
        }
        // testo (solo passivi, nessuna regola utile)
        const txt = strip(f.description);
        // TEXT_SKILL: frasi "you become/are trained|expert in ..." che nominano davvero un'abilita o una Lore (non CA/armi/DC incantesimi/classe)
        const skillSentence = (txt.match(/[^.]*\byou (?:become|are) (?:trained|expert) in\b[^.]*\./gi) || []).some(x => /\b(Acrobatics|Arcana|Athletics|Crafting|Deception|Diplomacy|Intimidation|Medicine|Nature|Occultism|Performance|Religion|Society|Stealth|Survival|Thievery|Lore|skills?)\b/.test(x));
        const skillExc = SKILL_TEXT_EXCEPTIONS[f.id];
        const curated = !!getFeatSkillGrantByName(f.name);
        if (skillExc && skillSentence) res.exceptions.push(skillExc);
        if (!except && !skillExc && !curated && !rules.some(r => r.key === 'ActiveEffectLike' && /skills/.test(r.path || '')) && !skillsDiff && skillSentence) add('TEXT_SKILL', 'descrizione concede abilita, nessuna variazione skills');
        // registrato nei registri (innato per _id, focus per nome): le scelte si fanno nel modale del talento, non nel percorso UI di questa matrice
        const registered = isInnateSpellSource(f.rawId || f.id) || ARCHETYPE_SPELL_FEATS.some(d => d.feat === f.name);
        const spellDiff = registered || dClass.some(p => /^spellcasting|innate|focus|^knownSpells|^spells/i.test(p));
        const spellExc = SPELL_TEXT_EXCEPTIONS[f.id];
        if (spellExc && !spellDiff) res.exceptions.push(spellExc);
        if (!except && !spellExc && !spellDiff && f.actionType === 'passive' && /\byou (gain|learn|add|get) [^.]{0,80}\b(focus spell|innate)|\bfocus (spell|point)s? (from|of)|\bgain a focus pool|\binnate (spell|cantrip)/i.test(txt) && !/^(basic|expert|master) .*spellcasting/i.test(f.name)) add('TEXT_SPELL', 'descrizione concede incantesimo/focus, nessuna variazione spellcasting');
        if (!except && f.id === 'sneak-attack' && !dClass.some(p => /sneak/i.test(p))) add('TEXT_SNEAK', 'Sneak Attack archetipo senza voce sulla scheda');

        // livello: effetti sopra il livello corrente non devono contare (invariante builder)
        if (f.level > 2) {
            const low = mkBase('Wizard', 2);
            const lowDed = ded ? recalculateCharacter({ ...low, feats: [...low.feats, { featId: ded.rawId || ded.id, level: 2, source: 'class', slotType: 'class' } as never] }) : low;
            const lowWith = recalculateCharacter({ ...lowDed, feats: [...lowDed.feats, { featId: f.rawId || f.id, level: f.level, source: 'class', slotType: 'class' } as never] });
            // archetypeDedications.* (featsCount, dedicationLevel...) e' contabilita' di tracciamento, non un effetto sulla scheda:
            // da 85318746 reconcileDedicationTracking gira dentro recalculateCharacter e registra anche i talenti sopra il livello
            // del PG (il conteggio dei talenti dell'archetipo e' per definizione indipendente dal livello). Esclusa solo quella sottoalbero.
            const g = diffPaths(lowDed, lowWith).filter(p => !/^archetypeDedications\./.test(p));
            if (g.length) {
                const code = touches(g, 'speed') ? 'GATE_SPEED' : g.every(p => /^spellcasting\.focusPool/.test(p)) ? 'GATE_FOCUS' : g.every(p => /^languages/.test(p)) ? 'LANG_UNSTABLE' : 'GATE_OTHER';
                add(code, `con livello PG 2 < talento ${f.level}: ${g.slice(0, 4).join(',')}`);
            }
        }
    } catch (e) {
        add('THROW', errText(e));
    }
    return res;
}

// ---------------------------------------------------------------- analisi per archetipo (rimozione, livello)

const RESIDUE_KEYS = ['skills', 'senses', 'speed', 'resistances', 'immunities', 'weaknesses', 'languages', 'weaponProficiencies', 'armorProficiencies', 'spellcasting', 'saves', 'perception', 'classDCs'];
/** Quante Dedizioni, nel caso 2b (Guerriero, FA acceso), cambiano davvero la scheda prima della rimozione. */
let groupsWithEffectsBeforeRemoval = 0;

function analyseGroup(key: string, g: { ded: LoadedFeat | null; members: LoadedFeat[] }): Finding[] {
    const out: Finding[] = [];
    if (!g.ded) return out;
    const d = g.ded;
    const add = (code: string, detail: string) => out.push({ code, featId: d.id, featName: d.name, detail });
    const arch = getArchetypeNameFromDedication(d.name);
    try {
        // 3. builder-mode: livello su-giu'
        const maxL = Math.min(20, Math.max(2, ...g.members.map(m => m.level)));
        let ch = mkBase('Wizard', maxL);
        ch = uiAdd(ch, d, 2, 'class');
        for (const m of g.members.slice(0, 80)) ch = uiAdd(ch, m, Math.max(2, m.level), 'class');
        ch = recalculateCharacter(ch);
        for (const low of [1, 2]) {
            const down = recalculateCharacter({ ...ch, level: low });
            const back = recalculateCharacter({ ...down, level: maxL });
            const sig = (c: Character) => JSON.stringify(c.feats.map(x => [x.featId, x.level, x.choiceMap ?? null]));
            if (sig(down) !== sig(ch)) add('LEVEL_LOSES_FEATS', `${maxL}->${low}: feats/scelte cambiate`);
            if (sig(back) !== sig(ch)) add('LEVEL_LOSES_FEATS', `${maxL}->${low}->${maxL}: feats/scelte cambiate`);
            // focusPool.current e' stato di gioco (punti spesi), non una statistica derivata: recalcSpells lo limita al nuovo max
            // quando il livello scende e non lo rialza quando risale ("preserving current uses"). Escluso solo `current`, il max resta confrontato.
            const dd = diffPaths(ch, back).filter(p => p !== 'spellcasting.focusPool.current');
            if (dd.length) add(dd.every(p => /^languages/.test(p)) ? 'LANG_UNSTABLE' : 'LEVEL_ROUNDTRIP_DIFF', `${maxL}->${low}->${maxL}: ${dd.slice(0, 4).join(',')}`);
            for (const s of sanity(down, mkBase('Wizard', low))) add(s.code, `[level ${low}] ${s.detail}`);
        }
        // 2. rimozione della Dedizione
        const victims = all.filter(f => !f.traits.some(t => t.toLowerCase() === 'archetype') && getAdditionalFeatOffer(f.name, [arch]));
        // Il posto di classe da solo non prova che il talento sia nativo. Provarlo nella sua classe
        // anche quando l'offerta è già disponibile, poi nello stesso posto di una classe estranea.
        const classVictims = victims.filter(f => f.category === 'class');
        for (const v of classVictims) {
            const native = classes.find(c => v.traits.includes(c.name.toLowerCase()));
            const other = classes.find(c => !v.traits.includes(c.name.toLowerCase()));
            const offer = getAdditionalFeatOffer(v.name, [arch]);
            if (!native || !other || !offer) throw new Error(`Classe o offerta mancante per ${v.name}`);
            const available = Math.max(2, offer.level);
            for (const c of [native, other]) {
                const base = uiAdd(mkBase(c.name, Math.max(v.level, available)), d, 2, 'class');
                for (const taken of new Set([v.level, available])) {
                    const picked = uiAdd(base, v, taken, 'class');
                    const detail = `${c.name}: ${v.name} al ${taken}°`;
                    if (!hasFeat(picked, v)) throw new Error(`Scelta mancante: ${detail}`);
                    const kept = hasFeat(removeDedicationAndArchetypeFeats(picked, d.id).character, v);
                    const shouldStay = c === native || taken < available;
                    if (shouldStay && !kept) add('REMOVE_LOSES_FEATS', detail);
                    if (!shouldStay && kept) add('REMOVE_LEAVES_MEMBERS', detail);
                }
            }
        }
        const pick = victims.filter(f => f.category !== 'class').slice(0, 2);
        let rc = mkBase('Wizard', 8, { variantRules: FA_VR } as Partial<Character>); // FA acceso: gli slot 'archetype' sotto sono attivi
        rc = uiAdd(rc, d, 2, 'class');
        const own = g.members.filter(m => m.level <= 4).slice(0, 3);
        for (const m of own) rc = uiAdd(rc, m, Math.max(2, m.level), 'class');
        const ownIds = new Set(own.map(m => m.rawId || m.id));
        const personal = pick.map((v): CharacterFeat => ({
            featId: v.rawId || v.id, level: Math.max(1, v.level),
            source: v.category === 'ancestry' ? 'ancestry' : 'general',
            slotType: v.category === 'ancestry' || v.category === 'skill' ? v.category : 'general',
        }));
        rc = { ...rc, feats: [...rc.feats, ...personal] };
        const removed = removeDedicationAndArchetypeFeats(rc, d.id);
        const lost = pick.filter(v => !removed.character.feats.some(x => x.featId === (v.rawId || v.id) || x.featId === v.id));
        if (lost.length) add('REMOVE_LOSES_FEATS', `rimosse ${lost.length}/${pick.length} non-archetipo: ${lost.slice(0, 3).map(v => `${v.name}[${v.category}]`).join('; ')}`);
        const left = removed.character.feats.filter(x => x.featId === (d.rawId || d.id) || ownIds.has(x.featId));
        if (left.length) add('REMOVE_LEAVES_MEMBERS', `restano ${left.length} talenti dell'archetipo dopo la rimozione: ${left.map(x => all.find(f => f.id === x.featId || f.rawId === x.featId)?.name ?? x.featId).join('; ')}`);
        const rec = recalculateCharacter(recalculateDedicationTracking(removed.character));
        for (const s of sanity(rec, mkBase('Wizard', 8))) add(s.code, `[dopo rimozione] ${s.detail}`);

        // Anche la combinazione originale: stessi talenti del Mago con FA e offerte di classe
        // al livello stampato, tutte insieme (Archeologo: Trap Finder e Delay Trap).
        if (classVictims.length) {
            const extras = classVictims.map((v): CharacterFeat => ({
                featId: v.rawId || v.id, level: Math.max(1, v.level), source: 'class', slotType: 'class',
            }));
            const combined = { ...rc, feats: [...rc.feats, ...extras] };
            const after = removeDedicationAndArchetypeFeats(combined, d.id).character;
            for (const [i, v] of classVictims.entries()) {
                const offeredAt = getAdditionalFeatOffer(v.name, [arch])!.level;
                const shouldStay = v.traits.includes('wizard') || extras[i].level < Math.max(2, offeredAt);
                const kept = after.feats.some(f => f.slotType === 'class' && f.source === 'class'
                    && f.level === extras[i].level && (f.featId === v.id || f.featId === v.rawId));
                if (kept !== shouldStay) add(shouldStay ? 'REMOVE_LOSES_FEATS' : 'REMOVE_LEAVES_MEMBERS',
                    `Mago FA, caso cumulativo: ${v.name} al ${extras[i].level}°`);
            }
            for (const v of pick) if (!hasFeat(after, v)) add('REMOVE_LOSES_FEATS', `Mago FA, caso cumulativo: ${v.name}`);
            for (const v of [d, ...own]) if (hasFeat(after, v)) add('REMOVE_LEAVES_MEMBERS', `Mago FA, caso cumulativo: ${v.name}`);
            const recalculated = recalculateCharacter(recalculateDedicationTracking(after));
            for (const s of sanity(recalculated, mkBase('Wizard', 8))) add(s.code, `[Mago FA, caso cumulativo] ${s.detail}`);
        }
        // 2b. rimozione su un PG non incantatore (Guerriero): gli effetti della Dedizione e dei suoi talenti non devono restare
        // (QA browser lotti 1-3: spellcasting/abilita/sensi/velocita'/resistenze/lingue residui, talenti concessi a cascata).
        const gen = all.find(f => f.id === 'toughness')!;
        const withGen = (c: Character): Character => recalculateCharacter({ ...c, feats: [...c.feats, { featId: gen.rawId || gen.id, level: 1, source: 'general', slotType: 'general' } as never] });
        // Archetipo Gratuito ACCESO (FA_VR): i talenti messi a mano nello slot 'archetype' con FA spento sono inattivi (nessun effetto,
        // ricalcolo li ignora) e la rimozione non avrebbe nulla da ripulire: il caso non esercitava piu' REMOVE_RESIDUE/REMOVE_LEAVES_FEATS.
        const fMk = () => withGen(mkBase('Fighter', 20, { variantRules: FA_VR } as Partial<Character>));
        const fBase = fMk();
        let fc = fMk();
        fc = uiAdd(fc, d, 2, 'class');
        for (const m of g.members.slice(0, 80)) fc = uiAdd(fc, m, Math.max(2, m.level), 'archetype');
        // Anche le offerte di altri archetipi, al livello dell'offerta (es. Reactive Striker di Blackjacket al 6°).
        for (const m of archetypeFeats) {
            const offer = getAdditionalFeatOffer(m.name, [arch]);
            if (offer && !g.members.includes(m)) fc = uiAdd(fc, m, offer.level, 'archetype');
        }
        // prima della rimozione i talenti non devono essere inattivi e (se l'archetipo ha effetti sulla scheda) qualcosa deve essere applicato
        const fPre = recalculateCharacter(fc);
        if (fPre.feats.some(x => isInactiveArchetypeFeat(fPre, x))) add('INERT_ARCHETYPE_FEATS', 'talenti inattivi prima della rimozione: il caso 2b non esercita nulla');
        if (RESIDUE_KEYS.some(k => stableJson((fPre as unknown as Record<string, unknown>)[k]) !== stableJson((fBase as unknown as Record<string, unknown>)[k]))) groupsWithEffectsBeforeRemoval++;
        const fRemoved = removeDedicationAndArchetypeFeats(fc, d.id);
        const fRec = recalculateCharacter(recalculateDedicationTracking(fRemoved.character));
        const leftover = fRec.feats.filter(x => !fBase.feats.some(b => b.featId === x.featId)).map(x => getFeats().find(f => f.id === x.featId || f.rawId === x.featId)?.name ?? x.featId);
        if (leftover.length) add('REMOVE_LEAVES_FEATS', `restano ${leftover.length} talenti: ${leftover.slice(0, 4).join('; ')}`);
        const residue = RESIDUE_KEYS
            .filter(k => stableJson((fRec as unknown as Record<string, unknown>)[k]) !== stableJson((fBase as unknown as Record<string, unknown>)[k]));
        if (residue.length) add('REMOVE_RESIDUE', `dopo la rimozione restano effetti: ${residue.join(', ')}`);
    } catch (e) {
        add('THROW', errText(e));
    }
    return out;
}

// ---------------------------------------------------------------- esecuzione

let ran = false;
function runAll() {
    if (ran) return; ran = true;
    for (const [key, g] of groups) {
        if (g.ded) results.set(g.ded.id, analyseFeat(g.ded, null));
        for (const m of g.members) results.set(m.id, analyseFeat(m, g.ded));
        archFindings.set(key, analyseGroup(key, g));
    }
}

const sevOrder: Record<Severity, number> = { ALTA: 0, MEDIA: 1, BASSA: 2 };
function bugOf(code: string): KnownBug | undefined { return KNOWN_BUGS[code]; }

function buildReport() {
    const lines: string[] = [];
    const byCode = new Map<string, number>();
    const rows: string[] = [];
    let totFeats = 0, cleanFeats = 0;
    const sortedKeys = [...groups.keys()].sort();
    for (const key of sortedKeys) {
        const g = groups.get(key)!;
        const fr = [...(g.ded ? [results.get(g.ded.id)!] : []), ...g.members.map(m => results.get(m.id)!)].filter(Boolean);
        const fnd = [...fr.flatMap(r => r.findings), ...(archFindings.get(key) || [])];
        totFeats += fr.length;
        cleanFeats += fr.filter(r => !r.findings.length).length;
        const codes = new Map<string, number>();
        for (const x of fnd) { codes.set(x.code, (codes.get(x.code) || 0) + 1); byCode.set(x.code, (byCode.get(x.code) || 0) + 1); }
        const ids = [...new Set([...codes.keys()].map(c => bugOf(c)?.id ?? `?${c}`))].sort();
        const unknown = ids.some(i => i.startsWith('?'));
        const esito = !fnd.length ? 'OK' : unknown ? 'NUOVO' : 'BUG NOTO';
        rows.push(`| ${g.ded ? g.ded.name.replace(/ Dedication$/, '') : key} | ${fr.length} | ${esito} | ${ids.join(', ') || '-'} |`);
    }
    lines.push('# Matrice di test archetipi', '',
        `Generato da \`src/audit/archetype-testmatrix.audit.test.ts\` (\`npm run audit:effects -- src/audit/archetype-testmatrix.audit.test.ts\`). Non modificare a mano.`, '',
        `Archetipi (dedizioni): ${dedications.length}; talenti archetipo totali: ${archetypeFeats.length}; talenti senza alcun finding: ${cleanFeats}/${totFeats}.`, '',
        'Controlli per talento (base Mago L=max(2,livello talento); percorso UI parseFeatChoices + calculateDedicationAdditionalChoices + parseGrantedItems + applyFeatSelection): slot di classe e slot Archetipo Gratuito, NaN/abilita fasulle/proprieta undefined, slot class==FA, coerenza regole Foundry (ActiveEffectLike abilita, Sense, BaseSpeed, Resistance, MartialProficiency, GrantItem) e testi (TEXT_*), gate di livello (PG L2 con talento di livello piu alto). Per archetipo: rimozione Dedizione (A1) e livello su-giu (maxL->1->maxL, maxL->2->maxL) con tutti i membri (max 80).', '',
        'Regole con `predicate` sono classificate "situazionali" (toggle/tavolo) e non producono finding: vedi sezione Eccezioni.', '',
        '## Bug per codice', '', '| Codice | Bug | Gravita | Occorrenze | Descrizione |', '|---|---|---|---|---|');
    for (const [code, n] of [...byCode].sort((a, b) => (sevOrder[bugOf(a[0])?.severity ?? 'ALTA'] - sevOrder[bugOf(b[0])?.severity ?? 'ALTA']) || a[0].localeCompare(b[0]))) {
        const b = bugOf(code);
        lines.push(`| ${code} | ${b ? b.id + (b.new ? ' (nuovo)' : '') : '**NON CLASSIFICATO**'} | ${b?.severity ?? '?'} | ${n} | ${b?.title ?? ''} |`);
    }
    lines.push('', '## Per archetipo', '', '| Archetipo | Talenti (incl. dedizione) | Esito | Bug ID |', '|---|---|---|---|', ...rows);
    // dettagli
    lines.push('', '## Dettaglio finding', '');
    for (const key of sortedKeys) {
        const g = groups.get(key)!;
        const fr = [...(g.ded ? [results.get(g.ded.id)!] : []), ...g.members.map(m => results.get(m.id)!)].filter(Boolean);
        const fnd = [...fr.flatMap(r => r.findings), ...(archFindings.get(key) || [])];
        if (!fnd.length) continue;
        lines.push(`### ${g.ded ? g.ded.name.replace(/ Dedication$/, '') : key}`);
        for (const x of fnd) lines.push(`- \`${x.code}\` (${bugOf(x.code)?.id ?? '?'}) ${x.featName}: ${x.detail}`);
        lines.push('');
    }
    const exc: string[] = [];
    for (const r of results.values()) for (const e of new Set(r.exceptions)) exc.push(`| ${r.f.name} | ${e} |`);
    lines.push('## Eccezioni (regole passive non applicate per scelta)', '', '| Talento | Motivo |', '|---|---|', ...exc.sort(), '',
        `Tabella esplicita \`TABLE_EXCEPTIONS\` (slug -> motivo): ${Object.keys(TABLE_EXCEPTIONS).length} voci.`, '');
    return { md: lines.join('\n'), byCode };
}

describe('matrice archetipi', () => {
    it('esegue la matrice su tutte le Dedizioni e tutti i talenti', () => {
        runAll();
        expect(dedications.length).toBeGreaterThan(200);
        expect(results.size).toBe(archetypeFeats.length);
        const { md, byCode } = buildReport();
        mkdirSync(OUT, { recursive: true });
        // docs/audit puo' mancare in un worktree nuovo (il report e' un file non tracciato): crearla prima di scrivere
        mkdirSync(dirname(REPORT_MD), { recursive: true });
        writeFileSync(REPORT_MD, md);
        writeFileSync(`${OUT}/archetype-testmatrix.json`, JSON.stringify({ byCode: Object.fromEntries(byCode) }, null, 1));
    }, 900000);

    it('caso 2b: con Archetipo Gratuito acceso almeno una Dedizione applica effetti reali prima della rimozione', () => {
        runAll();
        expect(groupsWithEffectsBeforeRemoval).toBeGreaterThan(10);
    });

    it('nessun finding non classificato (bug nuovo => registralo in KNOWN_BUGS)', () => {
        runAll();
        const unk = new Map<string, string[]>();
        for (const r of results.values()) for (const x of r.findings) if (!bugOf(x.code)) unk.set(x.code, [...(unk.get(x.code) || []), `${x.featName}: ${x.detail}`]);
        for (const fs of archFindings.values()) for (const x of fs) if (!bugOf(x.code)) unk.set(x.code, [...(unk.get(x.code) || []), `${x.featName}: ${x.detail}`]);
        const msg = [...unk].map(([c, v]) => `${c} x${v.length} es. ${v.slice(0, 3).join(' | ')}`);
        expect(msg).toEqual([]);
    });

    it('ogni bug noto e ancora osservato (altrimenti: corretto, togli l\'eccezione)', () => {
        runAll();
        const seen = new Set<string>();
        for (const r of results.values()) for (const x of r.findings) seen.add(x.code);
        for (const fs of archFindings.values()) for (const x of fs) seen.add(x.code);
        const gone = Object.entries(KNOWN_BUGS).filter(([c]) => !seen.has(c)).map(([c, b]) => `${c} (${b.id})`);
        expect(gone).toEqual([]);
    });
});

// ---------------------------------------------------------------- casi minimi espliciti (it.fails: verdi finche' il bug esiste)

const byId = (id: string) => all.find(f => f.id === id)!;
it('Esoteric Spellcasting nella matrice sceglie una tradizione compatibile con il primo incantesimo', () => {
    const feat = byId('esoteric-spellcasting');
    const base = uiAdd(mkBase('Wizard', 4), byId('palatine-detective-dedication'), 2, 'class');
    const ch = uiAdd(base, feat, 4, 'class');
    const entry = ch.feats.find(f => f.featId === feat.rawId || f.featId === feat.id)!;
    const spell = getSpellById(getFeatChoiceValue(entry, feat, 'spell1'))!;
    expect(spell.traditions, spell.name).toContain(getFeatChoiceValue(entry, feat, 'tradition'));
    expect(ch.spellcasting?.innateSpells?.map(r => r.spellId)).toContain(spell.id);
});
describe('casi minimi: bug corretti (regressione) e bug aperti (it.fails: quando falliscono -> corretto, rimuovere it.fails)', () => {
    it('REGRESSIONE A1: rimuovere Cleric Dedication non cancella i talenti di classe condivisi del Mago', () => {
        const ded = byId('cleric-dedication');
        const shared = all.find(f => f.category === 'class' && !f.traits.includes('archetype') && f.traits.includes('cleric') && f.traits.includes('wizard') && f.level <= 4)!;
        let ch = uiAdd(mkBase('Wizard', 6), ded, 2, 'class');
        ch = { ...ch, feats: [...ch.feats, { featId: shared.rawId || shared.id, level: 2, source: 'class', slotType: 'class' } as never] };
        const r = removeDedicationAndArchetypeFeats(ch, ded.id);
        expect(r.character.feats.some(x => x.featId === (shared.rawId || shared.id))).toBe(true);
    });
    it('Form Lock sta nel gruppo del Lottatore e se ne va con la sua Dedizione (il tratto monk è la classe)', () => {
        const ded = byId('wrestler-dedication');
        const lock = byId('form-lock');
        expect([...groups.values()].filter(g => g.members.includes(lock)).map(g => g.ded?.id)).toEqual([ded.id]);
        const base = uiAdd(mkBase('Fighter', 20, { variantRules: FA_VR } as Partial<Character>), ded, 2, 'class');
        for (const slot of ['class', 'archetype'] as const) {
            const picked = uiAdd(base, lock, lock.level, slot);
            expect(hasFeat(picked, lock), slot).toBe(true);
            expect(hasFeat(removeDedicationAndArchetypeFeats(picked, ded.id).character, lock), slot).toBe(false);
        }
    });
    it('REGRESSIONE B1: Rogue Dedication rende Stealth/Thievery addestrata, nessuna abilita fasulla', () => {
        const base = mkBase('Fighter', 2);
        const ch = uiAdd(base, byId('rogue-dedication'), 2, 'class');
        expect(ch.skills.some(s => /system/i.test(s.name))).toBe(false);
    });
    it('REGRESSIONE B2 (Acrobat): Dedication da Acrobatics expert', () => {
        const ch = uiAdd(mkBase('Wizard', 2), byId('acrobat-dedication'), 2, 'class');
        expect(RANK[ch.skills.find(s => s.name === 'Acrobatics')!.proficiency]).toBeGreaterThanOrEqual(2);
    });
    it('REGRESSIONE B6: Trained Swimmer da velocita di nuoto', () => {
        const f = byId('trained-swimmer');
        const base = uiAdd(mkBase('Fighter', 8), byId('undersea-privateer-dedication'), 2, 'class');
        expect(base.speed.swim).toBeFalsy();
        const ch = uiAdd(base, f, 8, 'class');
        expect(ch.speed.swim).toBeGreaterThan(0);
    });
    it('REGRESSIONE B9: Arcane School Spell aggiunge il focus spell della scuola scelta (Scuola di Magia da Battaglia)', () => {
        const school = getAllArcaneSchools().find(s => s.name === 'School of Battle Magic')!;
        const base = recalculateCharacter({ ...uiAdd(mkBase('Fighter', 6), byId('wizard-dedication'), 2, 'class'), feats: [] } as Character);
        const withDed = { ...base, feats: [{ featId: byId('wizard-dedication').rawId, level: 2, source: 'class', choiceMap: { school: school.id } }] } as unknown as Character;
        const ch = recalculateCharacter({ ...withDed, feats: [...withDed.feats, { featId: byId('arcane-school-spell').rawId, level: 4, source: 'class' } as never] });
        expect(ch.spellcasting?.focusSpells).toContain(school.schoolSpells.initial);
        expect(ch.spellcasting?.focusPool?.max).toBeGreaterThanOrEqual(1);
    });
    it('REGRESSIONE B2: Linguist Dedication alza Society (rango da scelta)', () => {
        const f = byId('linguist-dedication');
        const b = mkBase('Wizard', 2);
        const ch = uiAdd(b, f, 2, 'class');
        expect(diffPaths(b, ch).some(p => /^skills/.test(p))).toBe(true);
    });
    it.fails('B3: Beastmaster Dedication addestra Nature (solo testo)', () => {
        const f = byId('beastmaster-dedication');
        const b = mkBase('Wizard', 2);
        const ch = uiAdd(b, f, 2, 'class');
        expect(RANK[ch.skills.find(s => s.name === 'Nature')!.proficiency]).toBeGreaterThanOrEqual(1);
    });
    it('REGRESSIONE B4: Archer Dedication da competenza arco marziale (per-arma)', () => {
        const ch = uiAdd(mkBase('Wizard', 2), byId('archer-dedication'), 2, 'class');
        const longbow = getWeapons().find(w => w.name === 'Longbow')!;
        expect(getWeaponProficiencyIndexForWeapon(ch, longbow)).toBeGreaterThanOrEqual(1);
    });
});
