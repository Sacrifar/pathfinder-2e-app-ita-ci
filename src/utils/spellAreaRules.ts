/**
 * Aree degli incantesimi cambiate da un talento o da un oggetto con una spunta (lotto H3, L10): le regole `ItemAlteration` `area-size` per gli incantesimi che NON sono di un
 * plasmaggio della barra (quelli sono in spellshapeEffects.ts).
 *  - Overwhelming Harm (Necromante): Harm a 3 azioni, l'emanazione diventa 60 piedi (18 m) invece di 30 (`mode: upgrade`, valore 60: il massimo).
 *  - Folding Drums (oggetto): con l'attivazione, i trucchetti di composizione in emanazione guadagnano 30 piedi (9 m) (`mode: add`).
 * Nei dati il predicato mescola atomi dell'incantesimo (`item:slug:`, `item:cast:actions:`, `item:area:type:`, `item:trait:`) e la spunta (RollOption `toggleable`: l'atomo
 * `overwhelming-harm`, `folding-drums-emanation`): gli `item:*` si decidono qui sull'incantesimo, la spunta dai fatti della scheda. La spunta sta nel pannello situazionale
 * (`spellAreaToggleGroups`, `collectSituationalEffects`); le righe e i dettagli mostrano l'area (`renderShapedArea`).
 */
import type { Character } from '../types/character';
import { buildSheetFacts, evaluateSheetPredicate, foundrySlug, getActiveRules, type ActiveRule, type SheetFacts } from './activeRules';
import { spellNameSlug } from './spellSlug';
import { wideningRuleRead } from './wands';

const AREA_RE = /^(\d+)-foot\s+(burst|cone|line|emanation)$/i;

export interface SpellAreaSpell { name: string; area?: string | null; traits?: string[] }

/** Le regole d'area di un talento o di un oggetto (non di un plasmaggio della barra: `spellshape:` nel predicato) */
export function getSpellAreaRules(character: Character): ActiveRule[] {
    return getActiveRules(character, ['ItemAlteration']).filter(ar => ar.rule.property === 'area-size'
        && ar.rule.itemType === 'spell' && typeof ar.rule.value === 'number' && !JSON.stringify(ar.rule.predicate ?? '').includes('spellshape:'));
}

/** Gli atomi del predicato che non guardano l'incantesimo: la spunta del giocatore */
function toggleAtoms(predicate: unknown): string[] {
    const out: string[] = [];
    const walk = (n: unknown) => {
        if (typeof n === 'string') { if (!n.startsWith('item:')) out.push(n); }
        else if (Array.isArray(n)) n.forEach(walk);
        else if (n && typeof n === 'object') for (const v of Object.values(n as Record<string, unknown>)) walk(v);
    };
    walk(predicate);
    return out;
}

/** Il predicato su QUESTO incantesimo (gli `item:*`) e sulla scheda (la spunta): vero solo se tutto torna */
function ruleApplies(rule: ActiveRule, spell: SpellAreaSpell, actions: number | undefined, facts: SheetFacts): boolean {
    const slug = spellNameSlug(spell.name);
    const traits = (spell.traits ?? []).map(t => t.toLowerCase());
    const areaType = AREA_RE.exec((spell.area ?? '').trim())?.[2]?.toLowerCase();
    const atom = (a: string): boolean => {
        if (a.startsWith('item:slug:')) return a.slice('item:slug:'.length) === slug;
        if (a.startsWith('item:trait:')) return traits.includes(a.slice('item:trait:'.length));
        if (a.startsWith('item:area:type:')) return a.slice('item:area:type:'.length) === areaType;
        if (a.startsWith('item:cast:actions:')) return actions !== undefined && a.slice('item:cast:actions:'.length) === String(actions);
        if (a.startsWith('item:')) return false;
        return evaluateSheetPredicate(a, facts) === 'pass';
    };
    const check = (n: unknown): boolean => {
        if (typeof n === 'string') return atom(n);
        if (Array.isArray(n)) return n.every(check);
        if (n && typeof n === 'object') {
            const o = n as Record<string, unknown>;
            if ('not' in o) return !check(o.not);
            if (Array.isArray(o.or)) return o.or.some(check);
            if (Array.isArray(o.and)) return o.and.every(check);
        }
        return false;
    };
    return check(rule.rule.predicate ?? []);
}

export interface SpellAreaResult { area: string | null | undefined; sources: string[] }

/**
 * L'area dell'incantesimo con le regole a spunta accese. `spell.area` è l'area di partenza (già passata dal plasmaggio); `actions` le azioni scelte nella riga (Harm a 3 azioni).
 * `upgrade`: vale il massimo; `add`: si somma. Senza un'area di partenza di un tipo noto non cambia nulla.
 */
export function spellAreaWithRules(character: Character, spell: SpellAreaSpell, opts: { actions?: number } = {}): SpellAreaResult {
    const m = AREA_RE.exec((spell.area ?? '').trim());
    if (!m) return { area: spell.area, sources: [] };
    const rules = getSpellAreaRules(character);
    if (rules.length === 0) return { area: spell.area, sources: [] };
    const facts = buildSheetFacts(character);
    let size = parseInt(m[1], 10);
    const sources: string[] = [];
    for (const ar of rules) {
        if (!ruleApplies(ar, spell, opts.actions, facts)) continue;
        const value = ar.rule.value as number;
        const next = ar.rule.mode === 'upgrade' ? Math.max(size, value) : ar.rule.mode === 'add' ? size + value : size;
        if (next !== size) { size = next; sources.push(ar.source.name); }
    }
    return { area: sources.length ? `${size}-foot ${m[2].toLowerCase()}` : spell.area, sources };
}

/** Le spunte che accendono queste regole (una per atomo, con la fonte): il pannello situazionale le mostra */
export function spellAreaToggleAtoms(character: Character): Array<{ atom: string; source: ActiveRule['source'] }> {
    const out: Array<{ atom: string; source: ActiveRule['source'] }> = [];
    for (const ar of getSpellAreaRules(character)) {
        for (const atom of toggleAtoms(ar.rule.predicate)) {
            if (!out.some(o => o.atom === atom)) out.push({ atom, source: ar.source });
        }
    }
    return out;
}

/** Le regole d'area sono lette da qui: il rilevatore dell'audit lo chiede (la forma non letta resta `property:area-size`) */
export function spellAreaRuleRead(rule: Record<string, unknown>, itemSlug: string): boolean {
    // La Wand of Widening (lotto H8) non è una spunta: la legge il lancio dalla bacchetta (wands.ts `wideningBonus`), e il rilevatore lo chiede alla stessa funzione che descrive le due regole
    if (wideningRuleRead(rule, foundrySlug(itemSlug))) return true;
    return rule.property === 'area-size' && rule.itemType === 'spell' && typeof rule.value === 'number'
        && SPELL_AREA_SOURCE_SLUGS.has(foundrySlug(itemSlug)) && (rule.mode === 'upgrade' || rule.mode === 'add');
}

/** Talento o oggetto con una regola d'area a spunta letta qui (la Wand of Widening ha il suo lettore: wands.ts) */
export const SPELL_AREA_SOURCE_SLUGS: ReadonlySet<string> = new Set(['overwhelming-harm', 'folding-drums']);
