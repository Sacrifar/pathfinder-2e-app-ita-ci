/**
 * Rituals loaded from the real spell data (spells flagged as rituals by the loader).
 */
import { getSpells, type LoadedSpell } from '../data/pf2e-loader';
import { searchWithFormerNames, type FormerNameFinder } from '../data/formerItalianNames';
import { skills } from '../data/skills';
import { loreSubtypeTranslations } from '../data/translations';
import { RITUAL_CHECK_IT, RITUAL_COST_IT } from '../data/ritualTextsIt';

export interface RitualData {
    id: string;
    name: string;
    nameIt?: string;
    level: number;
    castTime: string;
    /** Primary check as written in the data, e.g. "Arcana (expert)" */
    primaryCheck: { skill: string; dc?: number };
    secondaryCheck?: { skill: string; dc?: number; casters: number };
    cost?: string;
    description: string;
    descriptionIt?: string;
    traits?: string[];
}

export function spellToRitual(spell: LoadedSpell): RitualData | null {
    if (!spell.isRitual) return null;
    const info = spell.ritualInfo;
    return {
        id: spell.id,
        name: spell.name,
        nameIt: spell.nameIt,
        level: spell.rank,
        castTime: spell.castTime,
        primaryCheck: { skill: info?.primaryCheck || '' },
        secondaryCheck: info && info.secondaryCasters > 0
            ? { skill: info.secondaryCheck, casters: info.secondaryCasters }
            : undefined,
        cost: info?.cost || undefined,
        description: spell.description,
        descriptionIt: spell.descriptionIt,
        traits: spell.traits,
    };
}

const RANK_IT: Record<string, string> = {
    trained: 'addestrato', expert: 'esperto', master: 'maestro', legendary: 'leggendario', mythic: 'mitico',
};
const REQUIREMENT_IT: Record<string, string> = { 'you must be an angel': 'devi essere un angelo' };

/** One alternative of a check, "Fungus Lore (trained)"; null when any part has no known Italian */
function localizeCheckItem(item: string): string | null {
    const match = /^([^()]+?)(?:\s*\(([^()]+)\))?$/.exec(item.trim());
    if (!match) return null;
    const [, name, qualifier] = match;
    const lore = /^(.+) Lore$/.exec(name);
    const loreIt = lore ? loreSubtypeTranslations[lore[1]] : undefined;
    const nameIt = name === 'Perception' ? 'Percezione'
        : lore ? loreIt && `Sapienza (${loreIt})`
        : skills.find(s => s.id !== 'lore' && s.name === name)?.nameIt;
    if (!nameIt) return null;
    if (!qualifier) return nameIt;
    const [rank, requirement, ...rest] = qualifier.split(';').map(p => p.trim());
    const rankIt = RANK_IT[rank.toLowerCase()];
    const requirementIt = requirement ? REQUIREMENT_IT[requirement] : undefined;
    if (!rankIt || rest.length > 0 || (requirement && !requirementIt)) return null;
    return `${nameIt} (${requirementIt ? `${rankIt}; ${requirementIt}` : rankIt})`;
}

/** Ritual checks in Italian: "Arcana or Occultism (expert)" -> "Arcano o Occultismo (esperto)". Free text stays whole in English, never a mix. */
export function localizeRitualCheck(check: string, language: string): string {
    if (language !== 'it') return check;
    // Odd positions are the separators ("," / "or" / ", or")
    const parts = check.split(/(,\s*or\s+|,\s*|\s+or\s+)/);
    const out = parts.map((part, i) => i % 2 === 1 ? (part.includes('or') ? ' o ' : ', ') : localizeCheckItem(part));
    return out.every(p => p !== null) ? out.join('') : RITUAL_CHECK_IT[check] ?? check;
}

/** Costs are free text: translated whole, keyed by the exact English text (`ritualTextsIt.ts`); one that is missing stays in English */
export function localizeRitualCost(cost: string, language: string): string {
    return language === 'it' ? RITUAL_COST_IT[cost] ?? cost : cost;
}

export interface RitualFact {
    key: 'primary' | 'secondary' | 'cost';
    label: string;
    value: string;
}

/**
 * Prova primaria, prova secondaria (con il numero di incantatori) e costo di un rito, già nella lingua dell'interfaccia: lo stesso
 * testo del pannello dei riti (`RitualsPanel`) sulla riga e nel browser del pannello Incantesimi (FL-2). Le voci senza dato mancano
 * (niente «—»); per un incantesimo che non è un rito la lista è vuota.
 */
export function ritualFacts(spell: LoadedSpell, language: string, t: (key: string) => string): RitualFact[] {
    const ritual = spellToRitual(spell);
    if (!ritual) return [];
    const facts: RitualFact[] = [];
    if (ritual.primaryCheck.skill) facts.push({ key: 'primary', label: t('rituals.primary'), value: localizeRitualCheck(ritual.primaryCheck.skill, language) });
    if (ritual.secondaryCheck?.skill) facts.push({ key: 'secondary', label: t('rituals.secondary'), value: `${localizeRitualCheck(ritual.secondaryCheck.skill, language)} ×${ritual.secondaryCheck.casters}` });
    if (ritual.cost) facts.push({ key: 'cost', label: t('rituals.cost'), value: localizeRitualCost(ritual.cost, language) });
    return facts;
}

let cached: RitualData[] | null = null;

export function getRituals(): RitualData[] {
    if (cached) return cached;
    cached = getSpells().map(spellToRitual).filter((r): r is RitualData => r !== null);
    return cached;
}

export function searchRituals(rituals: RitualData[], query: string, level: number | 'all', findFormer?: FormerNameFinder): RitualData[] {
    const q = query.trim().toLowerCase();
    return searchWithFormerNames(rituals.filter(r => level === 'all' || r.level === level), q, r => !q
        || r.name.toLowerCase().includes(q)
        || (r.nameIt?.toLowerCase().includes(q) ?? false)
        || (r.traits?.some(t => t.toLowerCase().includes(q)) ?? false), 'spells', findFormer);
}
