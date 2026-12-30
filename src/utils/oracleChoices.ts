/**
 * Oracolo: scelte di Divine Access (classe, liv 11), Diverse Mystery (talento 16) e Paradoxical Mystery (talento 20).
 * Salvate in Character.oracleChoices; incantesimi e rivelazioni sono ricostruiti da zero a ogni ricalcolo
 * (classSpellExtras), quindi cambiare scelta o togliere il talento li rimuove.
 */
import type { Character } from '@/types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getDeities, getDeityById } from '../data/deities';
import { getSpellIdByName } from './magusSpellcasting';
import { getEffectiveFeats } from './featSlotUsage';
import { featIdMatches } from './featIdMatch';
import { planSpell } from './classFeatSpell';
import { getSpellByStoredId, spellNameSlug } from './spellSlug';
import { getAutoHeightenRank } from './spellRanks';
import { getAllMysteries, getMysteryById, findMysterySpell } from './oracleMystery';

const DIVERSE_IDS = ['diverse-mystery'];
const PARADOXICAL_IDS = ['paradoxical-mystery'];

function isOracleClass(character: Character): boolean {
    const id = getClassIdByName('Oracle');
    return !!id && character.classId === id;
}
function hasFeat(character: Character, ids: string[]): boolean {
    const level = character.level || 1;
    return getEffectiveFeats(character).some(f => ids.some(id => featIdMatches(f.featId, id)) && (f.level ?? 1) <= level);
}
function ownMystery(character: Character) {
    const id = Array.isArray(character.classSpecializationId) ? character.classSpecializationId[0] : character.classSpecializationId;
    return typeof id === 'string' ? getMysteryById(id) : null;
}

export const DIVINE_ACCESS_MAX_SPELLS = 3;
export const hasDivineAccess = (c: Character) => isOracleClass(c) && (c.level || 1) >= 11;
export const hasDiverseMystery = (c: Character) => isOracleClass(c) && hasFeat(c, DIVERSE_IDS);
export const hasParadoxicalMystery = (c: Character) => isOracleClass(c) && (c.level || 1) >= 20 && hasFeat(c, PARADOXICAL_IDS);

/** Divinità che concedono uno dei domini correlati al mistero. */
export function getDivineAccessDeities(character: Character) {
    const domains = (ownMystery(character)?.relatedDomains || []).map(d => d.toLowerCase());
    return getDeities().filter(d => (d.domains || []).some(x => domains.includes(x.toLowerCase())) && (d.spells?.length ?? 0) > 0);
}

/** Nome della divinità nell'elenco Accesso Divino: italiano se esiste una traduzione (i nomi propri senza traduzione restano originali, vedi GLOSSARIO-IT). */
export function getDivineAccessDeityLabel(deity: { name: string; nameIt?: string }, language: string): string {
    return language === 'it' && deity.nameIt ? deity.nameIt : deity.name;
}

/** Incantesimi da chierico della divinità scelta (con rango). */
export function getDivineAccessOptions(deityId: string | undefined): Array<{ rank: number; name: string; spellId: string }> {
    const deity = deityId ? getDeityById(deityId) : undefined;
    return (deity?.spells || []).flatMap(s => {
        const spellId = getSpellIdByName(s.name);
        return spellId ? [{ rank: s.rank, name: s.name, spellId }] : [];
    });
}

/** Incantesimi di Divine Access nel repertorio: scelti (max 3), solo dei ranghi che il personaggio sa già lanciare. */
export function getDivineAccessSpellIds(character: Character): string[] {
    if (!hasDivineAccess(character)) return [];
    const choices = character.oracleChoices;
    if (!choices?.divineAccessDeityId) return [];
    const maxRank = getAutoHeightenRank(character.level);
    const allowed = new Map(getDivineAccessOptions(choices.divineAccessDeityId).map(o => [o.spellId, o.rank]));
    return (choices.divineAccessSpells || []).slice(0, DIVINE_ACCESS_MAX_SPELLS)
        .filter(id => allowed.has(id) && (allowed.get(id) ?? 99) <= maxRank);
}

/** Rivelazioni iniziali e avanzate degli altri misteri (Diverse / Paradoxical Mystery). */
export function getOtherMysteryRevelationOptions(character: Character, includeGreater = false): Array<{ spellId: string; mysteryId: string; kind: 'initial' | 'advanced' | 'greater' }> {
    const own = ownMystery(character)?.id;
    const out: Array<{ spellId: string; mysteryId: string; kind: 'initial' | 'advanced' | 'greater' }> = [];
    for (const m of getAllMysteries()) {
        if (m.id === own) continue;
        const kinds: Array<'initial' | 'advanced' | 'greater'> = includeGreater ? ['initial', 'advanced', 'greater'] : ['initial', 'advanced'];
        for (const kind of kinds) {
            const spell = findMysterySpell(m.revelationSpells[kind]);
            if (spell && !out.some(o => o.spellId === spell.id)) out.push({ spellId: spell.id, mysteryId: m.id, kind });
        }
    }
    return out;
}

export function diverseMysterySpellId(character: Character) {
    const stored = character.oracleChoices?.diverseMysterySpell;
    return stored === undefined ? planSpell(character, 'diverse-mystery')?.id : getSpellByStoredId(stored)?.id;
}

/** Rivelazioni scelte (Diverse Mystery, Paradoxical Mystery) valide: vanno nel pool dei focus spell. */
export function getOracleChosenRevelationSpellIds(character: Character): string[] {
    const choices = character.oracleChoices ?? {};
    const diverse = hasDiverseMystery(character) && diverseMysterySpellId(character);
    if (!diverse && !choices.paradoxicalSpell) return [];
    const options = new Set(getOtherMysteryRevelationOptions(character).map(o => o.spellId));
    const out: string[] = [];
    if (diverse && options.has(diverse)) out.push(diverse);
    if (hasParadoxicalMystery(character) && choices.paradoxicalSpell && options.has(choices.paradoxicalSpell) && !out.includes(choices.paradoxicalSpell)) out.push(choices.paradoxicalSpell);
    return out;
}

/**
 * Diverse Mystery (ChoiceSet `diverse-mystery`): Foundry writes one rule per revelation spell, predicated on `diverse-mystery:<spell>`.
 * True when the predicate names a spell other than the chosen one (or no spell is chosen), so the rule must be ignored.
 */
export function isRuleOfUnchosenOracleSpell(character: Character, predicate: unknown): boolean {
    const atoms: string[] = [];
    const walk = (p: unknown): void => {
        if (typeof p === 'string') { if (p.startsWith('diverse-mystery:')) atoms.push(p.slice('diverse-mystery:'.length)); }
        else if (Array.isArray(p)) p.forEach(walk);
        else if (p && typeof p === 'object') Object.values(p as Record<string, unknown>).forEach(walk);
    };
    walk(predicate);
    if (atoms.length === 0) return false;
    const chosen = hasDiverseMystery(character) && getSpellByStoredId(diverseMysterySpellId(character));
    return !chosen || !atoms.includes(spellNameSlug(chosen.name)) || !getOtherMysteryRevelationOptions(character).some(o => o.spellId === chosen.id);
}
