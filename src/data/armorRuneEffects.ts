/**
 * Numbers that the armor property runes give without being activated, from the text of ARMOR_PROPERTY_RUNES (GM Core). One table for the
 * character (activeRules.ts, recalcDefenses.ts, armorAlterations.ts, encumbrance.ts, equipmentRules.ts) and for the Inventor's construct
 * (inventorConstruct.ts). Resistances of a fixed type are in the rune data (`resistances`); activations stay text.
 */

/** When a conditional armor rune bonus holds */
export type RuneSituation = 'escape' | 'magic' | 'diplomacy' | 'forcedMove' | 'sealed';

/** Item bonus on `skill` (or Perception) or, without it, the number of the situation; without `situation` the bonus always applies */
export const ARMOR_RUNE_EFFECTS: Record<string, { value: number; skill?: string; situation?: RuneSituation }> = {
    shadow: { value: 1, skill: 'Stealth' }, greaterShadow: { value: 2, skill: 'Stealth' }, majorShadow: { value: 3, skill: 'Stealth' },
    sinisterKnight: { value: 1, skill: 'Deception' },
    sunweave: { value: 1, skill: 'Perception' }, sunweaveGreater: { value: 2, skill: 'Perception' }, sunweaveMajor: { value: 3, skill: 'Perception' },
    slick: { value: 1, skill: 'Acrobatics', situation: 'escape' }, greaterSlick: { value: 2, skill: 'Acrobatics', situation: 'escape' },
    majorSlick: { value: 3, skill: 'Acrobatics', situation: 'escape' },
    convincing: { value: 1, skill: 'Diplomacy', situation: 'diplomacy' }, convincingGreater: { value: 2, skill: 'Diplomacy', situation: 'diplomacy' },
    convincingMajor: { value: 3, skill: 'Diplomacy', situation: 'diplomacy' },
    antimagic: { value: 1, situation: 'magic' },
    rockBraced: { value: 4, situation: 'forcedMove' },
    selfSealing: { value: 10, situation: 'sealed' },
};

/** Energy-Resistant and Energy-Absorbing: the resistance, of a type chosen when the rune is made */
export const ENERGY_RUNES: Record<string, number> = { energyResistant: 5, energyResistantGreater: 10, energyAbsorbing: 5, energyAbsorbingGreater: 10 };
export const RUNE_ENERGY_TYPES = ['acid', 'cold', 'electricity', 'fire'];

/** Soaring: item bonus in feet to a fly Speed the wearer already has */
export const SOARING_FLY_BONUS = 10;

/** Assisting: encumbered after 6 + Str and a maximum of 11 + Str Bulk, one more than usual each */
export const ASSISTING_BULK_BONUS = 1;

/** Fortification: the armor's Bulk and the Strength needed to reduce its penalties each increase by 1 */
export const isFortified = (runes: readonly string[] | undefined): boolean =>
    !!runes?.some(r => r === 'fortification' || r === 'greaterFortification');

/** Quenching and stanching: the DC of the flat check that ends those persistent damage types (15 without a rune) */
export const PERSISTENT_RUNES: Record<string, { dc: number; types: string[] }> = {
    quenching: { dc: 12, types: ['acid', 'fire'] }, greaterQuenching: { dc: 10, types: ['acid', 'fire'] },
    majorQuenching: { dc: 8, types: ['acid', 'fire'] }, quenchingTrue: { dc: 5, types: ['acid', 'fire'] },
    stanching: { dc: 12, types: ['bleed'] }, greaterStanching: { dc: 10, types: ['bleed'] },
    stanchingMajor: { dc: 8, types: ['bleed'] }, stanchingTrue: { dc: 5, types: ['bleed'] },
};

/** The roll or DC a situation is about, as Foundry predicate atoms (more than one: any of them) */
const SITUATION_ATOMS: Record<Exclude<RuneSituation, 'sealed'>, string[]> = {
    escape: ['action:escape', 'action:squeeze'],
    diplomacy: ['action:make-an-impression', 'action:request'],
    magic: ['item:magical'],
    forcedMove: ['forced-movement'],
};

/**
 * The rune of a worn armor as Foundry rule elements: conditional ones carry a predicate, so they become a tick on the roll (or, for the
 * Fortitude DC, a note for the GM). Resistances (energy type, Self-Sealing) and Bulk/Strength are not rules: see the readers above.
 */
export function armorRuneRules(runeId: string): Array<Record<string, unknown>> {
    const persistent = PERSISTENT_RUNES[runeId];
    if (persistent) {
        return [{
            key: 'ItemAlteration', itemType: 'condition', property: 'pd-recovery-dc', mode: 'downgrade', value: persistent.dc,
            predicate: [{ or: persistent.types.map(type => `item:damage:type:${type}`) }],
        }];
    }
    if (runeId === 'soaring') return [{ key: 'FlatModifier', selector: 'fly-speed', type: 'item', value: SOARING_FLY_BONUS }];
    const effect = ARMOR_RUNE_EFFECTS[runeId];
    if (!effect || effect.situation === 'sealed') return [];
    const atoms = effect.situation ? SITUATION_ATOMS[effect.situation] : [];
    const predicate = atoms.length > 1 ? [{ or: atoms }] : atoms.length ? atoms : undefined;
    const selector = effect.skill?.toLowerCase() ?? (effect.situation === 'magic' ? 'saving-throw' : 'fortitude-dc');
    return [{
        key: 'FlatModifier', selector, type: effect.situation === 'magic' ? 'status' : 'item', value: effect.value,
        ...(predicate ? { predicate } : {}),
    }];
}
