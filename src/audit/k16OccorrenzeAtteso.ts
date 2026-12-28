/**
 * Il VALORE ATTESO, per le regole dove l'ablazione e' cieca perche' le applica codice dedicato: il dato Foundry dice cosa deve comparire sulla scheda
 * e si controlla che ci sia, al livello del privilegio.
 *  - ActiveEffectLike sui gradi (abilita', armi, difese, incantesimi, CD di classe) e sul massimo dei Punti Focalizzazione: il grado della scheda
 *    deve essere almeno quello del dato;
 *  - GrantItem di un talento o di un'azione con uuid fisso: la scheda deve averlo;
 *  - difese di un solo tipo e limiti di Ingombro aggiunti.
 * `undefined` = forma che questo controllo non sa leggere (non conta ne' come presente ne' come assente).
 */
import { getFeats } from '../data/pf2e-loader';
import type { Character, Proficiency } from '../types/character';
import { evaluateFormulaWithCharacter } from '../utils/formulaEvaluator';
import { foundrySlug } from '../utils/activeRules';
import { getCharacterActions } from '../utils/characterActions';
import { getBulkLimitAddends } from '../utils/equipmentRules';
import { getActiveFeats } from '../utils/featSlotUsage';
import type { AuditedRule } from './k16OccorrenzeLib';

const RANK: Record<Proficiency, number> = { untrained: 0, trained: 1, expert: 2, master: 3, legendary: 4 };

export interface Expectation {
    present: boolean;
    detail: string;
}

function value(rule: AuditedRule, character: Character): number | undefined {
    if (typeof rule.value === 'number') return rule.value;
    if (typeof rule.value !== 'string' || /@actor\.system|\{/.test(rule.value)) return undefined;
    const evaluated = Number(evaluateFormulaWithCharacter(rule.value, character));
    return Number.isFinite(evaluated) && evaluated > 0 ? evaluated : undefined;
}

function rankOnSheet(path: string, character: Character): number | undefined {
    let m = /^system\.skills\.([a-z-]+)\.rank$/.exec(path);
    if (m) {
        const skill = character.skills.find(s => s.name.toLowerCase().replace(/\s+/g, '-') === m![1]);
        return skill ? RANK[skill.proficiency] : undefined;
    }
    m = /^system\.proficiencies\.attacks\.([a-z]+)\.rank$/.exec(path);
    if (m) {
        const row = character.weaponProficiencies?.find(p => p.category === m![1]);
        return row ? RANK[row.proficiency] : undefined;
    }
    m = /^system\.proficiencies\.defenses\.([a-z]+)\.rank$/.exec(path);
    if (m) {
        const row = character.armorProficiencies?.find(p => p.category === m![1]);
        return row ? RANK[row.proficiency] : undefined;
    }
    if (path === 'system.proficiencies.spellcasting.rank') return character.spellcasting ? RANK[character.spellcasting.proficiency] : 0;
    if (/^system\.proficiencies\.classDCs\.[a-z]+\.rank$/.test(path)) return character.classDCProficiency ? RANK[character.classDCProficiency] : 0;
    return undefined;
}

/** I due limiti di Ingombro che la scheda dell'equipaggiamento somma (getBulkLimitAddends, usata da GearPanel) */
const BULK_ADDENDS: Record<string, 'encumberedAfter' | 'max'> = {
    'inventory.bulk.encumberedAfterAddend': 'encumberedAfter',
    'inventory.bulk.maxAddend': 'max',
};

const UUID = /^Compendium\.pf2e\.(feats-srd|actionspf2e)\.Item\.([^{}]+)$/;

/** In cache per OGGETTO: due personaggi diversi con classe, livello e numero di talenti uguali (due ikon, due talenti) hanno azioni diverse */
const actionNames = new WeakMap<Character, Set<string>>();
function actionsOf(character: Character): Set<string> {
    let names = actionNames.get(character);
    if (!names) {
        names = new Set(getCharacterActions(character, 'en').map(a => foundrySlug(a.name)));
        actionNames.set(character, names);
    }
    return names;
}

/**
 * Cosa la regola dice che deve esserci sulla scheda ricalcolata. Una regola con predicato dipende da una scelta o da una situazione: non si pretende
 * (resta all'ablazione)
 */
export function expectation(rule: AuditedRule, character: Character): Expectation | undefined {
    if (rule.predicate !== undefined) return undefined;
    if (['Resistance', 'Weakness', 'Immunity'].includes(String(rule.key))) {
        const types = [rule.type].flat();
        if (types.length !== 1 || typeof types[0] !== 'string' || types[0].includes('{')) return undefined;
        const type = types[0];
        const rows: unknown[] = rule.key === 'Resistance' ? character.resistances ?? [] : rule.key === 'Weakness'
            ? (character as { weaknesses?: unknown[] }).weaknesses ?? [] : (character as { immunities?: unknown[] }).immunities ?? [];
        const has = rows.some(row => foundrySlug(String((row as { type?: string }).type ?? row)) === foundrySlug(type));
        return { present: has, detail: `${String(rule.key)} ${type} ${has ? 'sulla scheda' : 'assente dalla scheda'}` };
    }
    if (rule.key === 'ActiveEffectLike' && typeof rule.path === 'string' && (rule.mode === 'upgrade' || rule.mode === 'override')) {
        const wanted = value(rule, character);
        if (wanted === undefined) return undefined;
        if (rule.path === 'system.resources.focus.max') {
            const max = character.spellcasting?.focusPool?.max ?? 0;
            return { present: max >= wanted, detail: `Punti Focalizzazione ${max}, il dato chiede ${wanted}` };
        }
        const rank = rankOnSheet(rule.path, character);
        return rank === undefined ? undefined : { present: rank >= wanted, detail: `${rule.path}: sulla scheda ${rank}, il dato chiede ${wanted}` };
    }
    const bulk = rule.key === 'ActiveEffectLike' && rule.mode === 'add' ? BULK_ADDENDS[String(rule.path)] : undefined;
    if (bulk && typeof rule.value === 'number' && rule.value > 0) {
        const added = getBulkLimitAddends(character)[bulk];
        return { present: added >= rule.value, detail: `limite di Ingombro (${bulk}): la scheda aggiunge ${added}, il dato chiede ${rule.value}` };
    }
    // Le concessioni di altri privilegi (classfeatures) non si pretendono: la scheda non tiene un elenco dei privilegi annidati
    if (rule.key === 'GrantItem' && typeof rule.uuid === 'string') {
        const m = UUID.exec(rule.uuid);
        if (!m) return undefined;
        const slug = foundrySlug(m[2]);
        if (m[1] === 'feats-srd') {
            const feat = getFeats().find(f => foundrySlug(f.name) === slug);
            if (!feat) return undefined;
            const has = getActiveFeats(character).some(f => f.featId === feat.id || f.featId === feat.rawId);
            return { present: has, detail: `talento ${feat.name} ${has ? 'presente' : 'assente'}` };
        }
        // Player Core p. 195: la tesi sostituisce l'azione di Arcane Bond.
        const action = slug === 'drain-bonded-item' && character.wizardArcaneThesis === 'improved-familiar-attunement'
            ? 'Drain Familiar' : m[2];
        const has = actionsOf(character).has(foundrySlug(action));
        return { present: has, detail: `azione ${action} ${has ? 'tra le azioni' : 'assente dalle azioni'}` };
    }
    return undefined;
}
