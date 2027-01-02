/**
 * Animal Instinct (Bestial Rage): while raging the barbarian gains the unarmed attacks of the chosen animal
 * (brawling group, table in the class feature text) and cannot use weapons. Specialization (7th): the die of those
 * attacks steps up and Rage damage on them rises from 2 to 5 (12 with Greater Weapon Specialization, 15th).
 * The spider's web has a range increment and a hit effect instead of damage.
 * Italian names are unofficial.
 */
import type { Character } from '../types/character';
import type { LoadedWeapon } from '../data/pf2e-loader';
import { getRageDamageBonus, getRageInstinct, getRageTempHP, hasBestialRage, isRaging } from './barbarianRage';
import { characterHasEffectiveFeatId } from './featIdMatch';
import { increaseWeaponDie } from './weaponDie';
import { calculateClassDCWithConditions } from './classProficiency';
import { viewForClass } from './classFeatureOf';
import { en, it } from '../i18n/barbarianLabels';

interface AnimalAttackDef { name: string; nameIt: string; die: number; type: string; traits: string[] }

const A = (name: string, nameIt: string, die: number, type: string, ...traits: string[]): AnimalAttackDef =>
    ({ name, nameIt, die, type, traits: [...traits, 'unarmed'] });

export const ANIMAL_INSTINCT_ATTACKS: Record<string, AnimalAttackDef[]> = {
    ankylosaurus: [A('Tail', 'Coda', 10, 'bludgeoning', 'razing')],
    ant: [A('Mandibles', 'Mandibole', 10, 'piercing', 'grapple')],
    ape: [A('Fist', 'Pugno', 10, 'bludgeoning', 'grapple')],
    bat: [A('Fangs', 'Zanne', 10, 'piercing'), A('Wings', 'Ali', 4, 'piercing', 'parry')],
    bear: [A('Jaws', 'Fauci', 10, 'piercing'), A('Claw', 'Artiglio', 6, 'slashing', 'agile')],
    bird: [A('Beak', 'Becco', 10, 'piercing'), A('Talon', 'Sperone', 6, 'slashing', 'agile')],
    brontosaurus: [A('Tail', 'Coda', 10, 'bludgeoning', 'trip')],
    bull: [A('Horn', 'Corno', 10, 'piercing', 'shove')],
    cat: [A('Jaws', 'Fauci', 10, 'piercing'), A('Claw', 'Artiglio', 6, 'slashing', 'agile')],
    crab: [A('Claw', 'Chela', 10, 'bludgeoning', 'razing'), A('Small Claw', 'Chela piccola', 4, 'slashing', 'parry')],
    crocodile: [A('Jaws', 'Fauci', 10, 'piercing'), A('Tail', 'Coda', 6, 'bludgeoning', 'agile')],
    deer: [A('Antler', 'Palco', 10, 'piercing', 'grapple')],
    frog: [A('Jaws', 'Fauci', 10, 'bludgeoning'), A('Tongue', 'Lingua', 6, 'bludgeoning', 'agile')],
    orca: [A('Jaws', 'Fauci', 8, 'piercing', 'forceful')],
    scorpion: [A('Stinger', 'Pungiglione', 6, 'piercing', 'reach', 'venomous'), A('Pincer', 'Chela', 4, 'slashing', 'parry')],
    seal: [A('Jaws', 'Fauci', 10, 'piercing', 'grapple')],
    shark: [A('Jaws', 'Fauci', 10, 'piercing', 'grapple')],
    snake: [A('Fangs', 'Zanne', 10, 'piercing', 'grapple')],
    spider: [A('Fangs', 'Zanne', 8, 'piercing', 'grapple', 'venomous')],
    tyrannosaurus: [A('Jaws', 'Fauci', 8, 'piercing', 'deadly-d12'), A('Tail', 'Coda', 6, 'bludgeoning', 'agile')],
    wasp: [A('Stinger', 'Pungiglione', 4, 'piercing', 'backstabber', 'deadly-d8', 'venomous')],
    wolf: [A('Jaws', 'Fauci', 10, 'piercing', 'trip')],
};

export const ANIMAL_INSTINCT_IDS = Object.keys(ANIMAL_INSTINCT_ATTACKS);
export const ANIMAL_STRIKE_PREFIX = 'animal-instinct-';
export const SPIDER_WEB_ID = ANIMAL_STRIKE_PREFIX + 'spider-web';

export function getAnimalChoice(character: Character): string | undefined {
    const a = character.barbarianInstinctChoice?.animal;
    return a && ANIMAL_INSTINCT_ATTACKS[a] ? a : undefined;
}

/** Bestial Rage rules out weapons, but not other unarmed attacks. */
export function isBestialRageActive(character: Character): boolean {
    return isRaging(character) && hasBestialRage(character) && !!getAnimalChoice(character);
}

export const BRUTALITY_TRAITS = ['backswing', 'forceful', 'parry', 'razing', 'sweep'] as const;

/** Undefined outside Bestial Rage or without the feat, empty until its action is used. */
export function animalisticBrutality(character: Character): string | undefined {
    if (!isBestialRageActive(character) || !characterHasEffectiveFeatId(character, 'animalistic-brutality')) return undefined;
    return BRUTALITY_TRAITS.find(t => t === character.activeRage?.animalisticBrutality) ?? '';
}

export function chooseAnimalisticBrutality(character: Character, trait: string): Character {
    if (animalisticBrutality(character) !== '' || !BRUTALITY_TRAITS.some(t => t === trait)) return character;
    // A legacy 'rage' condition has no timer. Don't start another Rage or grant HP again.
    const rage = character.activeRage ?? { damageBonus: getRageDamageBonus(character), tempHP: getRageTempHP(character), acPenalty: 0 };
    return { ...character, activeRage: { ...rage, animalisticBrutality: trait } };
}

/** The animal's unarmed Strikes (only while raging, with the animal chosen); the damage die steps up from 7th level. */
export function getAnimalInstinctStrikes(character: Character): LoadedWeapon[] {
    const animal = getAnimalChoice(character);
    if (!animal || !isBestialRageActive(character)) return [];
    const spec = character.level >= 7 && getRageInstinct(character, 'class') === 'animal';
    const attacks = ANIMAL_INSTINCT_ATTACKS[animal].map(a => {
        const strike = {
            id: `${ANIMAL_STRIKE_PREFIX}${animal}-${a.name.toLowerCase().replace(/[^a-z]+/g, '-')}`,
            name: a.name, nameIt: a.nameIt, category: 'unarmed', group: 'brawling',
            damage: `1d${a.die}`, damageType: a.type, traits: a.traits,
            rarity: 'common', hands: 0, bulk: 0, priceGp: 0, range: null, reload: '', level: 0, description: '',
        } as LoadedWeapon;
        return spec ? increaseWeaponDie(strike) : strike;
    });
    if (animal === 'spider') {
        const dc = calculateClassDCWithConditions(viewForClass(character, 'Barbarian'), ['str'])?.value;
        const text = (dict: Record<string, string>) => dict['barbarian.webHit'].replace('{dc}', dc ? ' ' + dc : '');
        attacks.push({
            id: SPIDER_WEB_ID, name: en['barbarian.web'], nameIt: it['barbarian.web'],
            category: 'unarmed', group: 'brawling', traits: ['unarmed'], range: 15,
            damage: '0', damageType: '', hands: 0, bulk: 0, priceGp: 0, rarity: 'common', reload: '', level: 0,
            description: text(en), descriptionIt: text(it),
            effectNotes: [{ source: en['barbarian.web'], sourceIt: it['barbarian.web'],
                outcomes: ['success', 'criticalSuccess'], text: text(en), textIt: text(it) }],
        });
    }
    const trait = animalisticBrutality(character);
    return trait ? attacks.map(w => w.traits.includes(trait) ? w : { ...w, traits: [...w.traits, trait] }) : attacks;
}

export function isAnimalInstinctStrike(weaponId: string | undefined): boolean {
    return !!weaponId && weaponId.startsWith(ANIMAL_STRIKE_PREFIX);
}
