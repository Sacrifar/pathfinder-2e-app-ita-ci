/**
 * Costruisce il Character di riferimento di una spec a un livello, seguendo il percorso della UI:
 * `createEmptyCharacter` + scelte (classe, ascendenza, aumenti, abilità) + equipaggiamento con `equipArmorFromInventory`
 * (acBonus/dexCap li imposta la funzione che usa anche la UI, non si scrivono a mano) + un solo `recalculateCharacter`.
 * Nessuno stato di modulo: ogni chiamata restituisce un oggetto nuovo (vitest gira con isolate: false).
 */
import { createEmptyCharacter } from '../../types';
import type { Character, EquippedItem } from '../../types';
import { ancestries } from '../../data';
import { getClassIdByName } from '../../data/classMetadata';
import { getArmor, getWeapons } from '../../data/pf2e-loader';
import { equipArmorFromInventory } from '../defenseEquip';
import { recalculateCharacter } from '../characterRecalculator';
import { gearAt } from './oracle';
import type { ArmorGear, ReferenceSpec, WeaponGear } from './referenceSpec';

const STRIKING_RUNE = ['', 'striking', 'greaterStriking', 'majorStriking'] as const;

export function findArmorData(gear: ArmorGear) {
    const armor = getArmor().find(a => a.name === gear.name);
    if (!armor) throw new Error(`Armatura "${gear.name}" non trovata nei dati`);
    return armor;
}

export function findWeaponData(gear: WeaponGear) {
    const weapon = getWeapons().find(w => w.name === gear.name);
    if (!weapon) throw new Error(`Arma "${gear.name}" non trovata nei dati`);
    return weapon;
}

/** La voce di inventario dell'arma con le rune del PG-tipo (la stessa forma che la UI salva in `character.equipment`). */
export function weaponEntry(gear: WeaponGear, instanceId = `ref-weapon-${gear.name}`): EquippedItem {
    const data = findWeaponData(gear);
    const runes: NonNullable<EquippedItem['runes']> = {};
    if (gear.potency) (runes as { potencyRune?: number }).potencyRune = gear.potency;
    if (gear.striking) (runes as { strikingRune?: string }).strikingRune = STRIKING_RUNE[gear.striking];
    return { id: data.id, instanceId, name: data.name, bulk: data.bulk, wielded: { hands: 1 }, runes };
}

export function buildReference(spec: ReferenceSpec, level: number): Character {
    const ancestry = ancestries.find(a => a.name === spec.ancestry);
    if (!ancestry) throw new Error(`Ascendenza "${spec.ancestry}" non trovata`);
    const classId = getClassIdByName(spec.className);
    if (!classId) throw new Error(`Classe "${spec.className}" non trovata`);

    const skillIncreases: Record<number, string> = {};
    for (const [lvl, skill] of Object.entries(spec.skills.increases)) skillIncreases[Number(lvl)] = skill;

    let character: Character = {
        ...createEmptyCharacter(),
        classId,
        ancestryId: ancestry.id,
        level,
        abilityBoosts: {
            ancestry: [...spec.boosts.ancestry],
            background: [...spec.boosts.background],
            class: spec.boosts.class,
            free: [...spec.boosts.free],
            levelUp: Object.fromEntries(Object.entries(spec.boosts.levelUp).map(([l, b]) => [Number(l), [...(b ?? [])]])),
        },
        skillIncreases,
        manualSkillTraining: [...spec.skills.manualTraining],
        intBonusSkills: Object.fromEntries(Object.entries(spec.skills.intBonus ?? {}).map(([l, s]) => [Number(l), [...s]])),
        classSkillChoice: spec.skills.classChoice,
        ...(spec.classChoices as Partial<Character> | undefined),
    };

    const gear = gearAt(spec, level);
    const equipment: EquippedItem[] = [];
    if (gear.armor) {
        const data = findArmorData(gear.armor);
        const runes: NonNullable<EquippedItem['runes']> = {};
        if (gear.armor.potency) (runes as { potencyRune?: number }).potencyRune = gear.armor.potency;
        if (gear.armor.resilient) (runes as { resilientRune?: number }).resilientRune = gear.armor.resilient;
        equipment.push({ id: data.id, instanceId: `ref-armor-${data.name}`, name: data.name, bulk: data.bulk, worn: true, runes });
    }
    if (gear.weapon) equipment.push(weaponEntry(gear.weapon));
    character = { ...character, equipment };
    // L'armatura si equipaggia dall'inventario come fa la UI (imposta acBonus e dexCap)
    if (gear.armor) character = equipArmorFromInventory(character, findArmorData(gear.armor));

    if (spec.prepare) character = spec.prepare(character, level);
    return recalculateCharacter(character);
}
