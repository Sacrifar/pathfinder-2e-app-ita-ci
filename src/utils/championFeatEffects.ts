/**
 * Champion: effetti dei talenti che non passano dalle regole Foundry generiche.
 * Il rilevamento accetta sia lo slug sia l'_id Foundry salvato in `character.feats[].featId`.
 */
import type { Character } from '../types/character';
import { getEquippedArmorEntry } from './equippedDefense';
import { getFeats, getArmor } from '../data/pf2e-loader';
import { ARMOR_FUNDAMENTAL_RUNES, ARMOR_PROPERTY_RUNES } from '../data/armorRunes';
import type { OptionalRollModifier } from './situationalEffects';
import { getDeityById } from '../data/deities';
import { getChampionSanctificationTrait } from './championSanctification';
import { getActiveFeats } from './featSlotUsage';
import { featIdMatches } from './featIdMatch';

const rawIdBySlug = new Map<string, string>();

/**
 * True se il personaggio ha il talento con questo slug (anche salvato come _id Foundry) ed e' ATTIVO: una voce in slot 'archetype'
 * con Archetipo Gratuito spento (o un figlio concesso solo da lei) non conta. Un oggetto senza `variantRules` vale tutte le voci.
 */
export function hasChampionFeatSlug(character: Pick<Character, 'feats' | 'level'> & Partial<Pick<Character, 'variantRules'>>, slug: string): boolean {
    if (!character.feats?.length) return false;
    if (!rawIdBySlug.has(slug)) {
        const f = getFeats().find(x => x.id === slug);
        rawIdBySlug.set(slug, f?.rawId ?? '');
    }
    const raw = rawIdBySlug.get(slug);
    const owned = character.variantRules ? getActiveFeats({ variantRules: character.variantRules, feats: character.feats }) : character.feats;
    // Livello: una voce presa sopra il livello attuale resta in `feats` ma non dà l'effetto (invariante del builder); i chiamanti con un
    // `level >= N` proprio non bastano: il talento può stare in uno slot più alto di N
    const characterLevel = character.level || 1;
    return owned.some(f => (f.level ?? 1) <= characterLevel && (f.featId === slug || (!!raw && f.featId === raw)));
}

/** Divine Health (liv. 2): successo -> critico contro malattie e veleni; con Sacred Body anche critico-fallimento -> fallimento. */
export function getDivineHealthSaveUpgrade(character: Character): { successToCrit: boolean; critFailToFail: boolean } | null {
    if (!hasChampionFeatSlug(character, 'divine-health')) return null;
    const hasSacredBody = (character.level || 1) >= 9;
    return { successToCrit: true, critFailToFail: hasSacredBody };
}

/** Bonus del Oath of the Slayer per livello (1 / 2 dal 7 / 3 dal 14): danno spirito extra. */
export function getOathOfTheSlayerDamage(level: number): number {
    return level >= 14 ? 3 : level >= 7 ? 2 : 1;
}

/** Resistenza degli alleati nell'aura dal Oath of the Defender (2 / 3 dal 7 / 4 dal 12 / 5 dal 17). */
export function getOathOfTheDefenderResistance(level: number): number {
    return level >= 17 ? 5 : level >= 12 ? 4 : level >= 7 ? 3 : 2;
}

/** Danni dell'Armatura sacrificata: il doppio del livello dell'armatura. */
export function getSacrificeArmorReduction(armorLevel: number): number {
    return Math.max(0, armorLevel) * 2;
}

/** Tratti di servitore tra cui scegliere con Celestial Form / Fiendish Form. */
export const CELESTIAL_SERVITOR_TRAITS = ['archon', 'angel', 'azata'] as const;
export const FIENDISH_SERVITOR_TRAITS = ['daemon', 'demon', 'devil'] as const;

/**
 * Tratti dell'attore del campione (ActorTraits di Foundry): santificazione (Deity), celestial/fiend
 * e tratto di servitore scelto con Celestial Form / Fiendish Form (liv. 18).
 */
export function getChampionActorTraits(character: Character): string[] {
    const traits: string[] = [];
    const sanct = getChampionSanctificationTrait(character);
    if (sanct) traits.push(sanct);
    if ((character.level || 1) >= 18) {
        const servitor = character.championData?.servitorTrait;
        if (hasChampionFeatSlug(character, 'celestial-form')) {
            traits.push('celestial');
            if (servitor && (CELESTIAL_SERVITOR_TRAITS as readonly string[]).includes(servitor)) traits.push(servitor);
        }
        if (hasChampionFeatSlug(character, 'fiendish-form')) {
            traits.push('fiend');
            if (servitor && (FIENDISH_SERVITOR_TRAITS as readonly string[]).includes(servitor)) traits.push(servitor);
        }
    }
    return traits;
}

/** Il campione e' trained nella abilita' divina del dio (se gia' trained altrove: scelta libera a tavolo). */
export function applyChampionDivineSkill(character: Character): Character['skills'] {
    const skills = character.skills || [];
    if (!character.deityId) return skills;
    const deity = getDeityById(character.deityId);
    const names = new Set((deity?.skills ?? []).map(s => s.name.toLowerCase()));
    if (names.size === 0) return skills;
    return skills.map(s => names.has(s.name.toLowerCase()) && s.proficiency === 'untrained'
        ? { ...s, proficiency: 'trained' as const }
        : s);
}

/**
 * Instrument of Zeal / Instrument of Slaughter (Foundry: DamageDice con `critical: true` sul dado dell'arma).
 * Zeal: 1 dado extra dell'arma (+ Slowed 1 a fine del suo prossimo turno), spunta del tiro di danno usata solo se il Colpo e' critico.
 * Slaughter: sanguinamento persistente pari a 2 dadi dell'arma, un tiro a parte (pulsante del persistente), non raddoppiato.
 */
export function getChampionCriticalDiceModifiers(character: Character, weaponDamage: string): OptionalRollModifier[] {
    const die = String(weaponDamage).match(/d\d+/)?.[0];
    if (!die) return [];
    const reached = (slug: string) => hasChampionFeatSlug(character, slug)
        && getActiveFeats(character).some(f => (f.featId === slug || f.featId === rawIdOf(slug)) && (f.level ?? 0) <= (character.level || 1));
    const out: OptionalRollModifier[] = [];
    if (reached('instrument-of-zeal')) {
        out.push({
            id: 'champion:instrument-of-zeal', name: 'Instrument of Zeal (+ Slowed 1)', sourceIt: 'Strumento di Zelo (+ Rallentato 1)',
            bonus: 0, dice: `1${die}`, bonusType: 'untyped', selectors: ['damage'], critical: true,
            conditions: ['Blessed Counterstrike / Retributive Strike'], source: 'Instrument of Zeal (+ Slowed 1)',
        });
    }
    if (reached('instrument-of-slaughter')) {
        // Persistent: a roll of its own (the Strike's «Persistent damage» button), never dice of the weapon's damage. The source says it needs
        // the champion's reaction: the condition is only in the button's title, which does not open on touch
        out.push({
            id: 'champion:instrument-of-slaughter', name: 'Instrument of Slaughter (bleed)', bonus: 0, bonusType: 'untyped', selectors: ['damage'],
            conditions: ["Strike with the champion's reaction extra damage"],
            source: "Instrument of Slaughter (champion's reaction)", sourceIt: 'Strumento di Strage (reazione del campione)',
            persistentRoll: { base: `2${die}`, multiplies: false, damageType: 'bleed', criticalOnly: true, nonCriticalOnly: false },
        });
    }
    return out;
}

function rawIdOf(slug: string): string {
    return getFeats().find(x => x.id === slug)?.rawId ?? '';
}

/**
 * Livello dell'armatura indossata: il piu' alto tra l'armatura base e le rune incise
 * (regola Player Core: un oggetto con rune ha il livello della runa di livello piu' alto).
 */
export function getEquippedArmorLevel(character: Character): number | undefined {
    if (!character.equippedArmor) return undefined;
    const armor = getArmor().find(a => a.id === character.equippedArmor);
    if (!armor) return undefined;
    const item = getEquippedArmorEntry(character);
    const runes = (item?.runes ?? {}) as { potencyRune?: number; resilientRune?: number; propertyRunes?: string[] };
    const levels = [armor.level ?? 0];
    const fundamental = (list: Array<{ value: number; level: number }>, value?: number) => {
        const r = value ? list.find(x => x.value === value) : undefined;
        if (r) levels.push(r.level);
    };
    fundamental(ARMOR_FUNDAMENTAL_RUNES.potency, runes.potencyRune);
    fundamental(ARMOR_FUNDAMENTAL_RUNES.resilient, runes.resilientRune);
    for (const id of runes.propertyRunes ?? []) levels.push(ARMOR_PROPERTY_RUNES[id]?.level ?? 0);
    return Math.max(...levels);
}

/** Sacrifice Armor (liv. 8): riduzione del danno fisico per l'armatura indossata, o undefined senza talento/armatura. */
export function getSacrificeArmorInfo(character: Character): { armorLevel: number; reduction: number; broken: boolean } | undefined {
    const reached = hasChampionFeatSlug(character, 'sacrifice-armor')
        && getActiveFeats(character).some(f => featIdMatches(f.featId, 'sacrifice-armor') && (f.level ?? 0) <= (character.level || 1));
    const armorLevel = getEquippedArmorLevel(character);
    if (!reached || armorLevel === undefined) return undefined;
    return { armorLevel, reduction: getSacrificeArmorReduction(armorLevel), broken: character.championData?.sacrificedArmorId === character.equippedArmor };
}
