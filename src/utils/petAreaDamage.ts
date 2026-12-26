/**
 * Area damage of the companions (breaths, bursts, tramplings): what to roll, the saving throw and the DC, as the buttons of the companion's card
 * (PetAreaDamageRolls.tsx). No attack roll: the targets save, so the card gives the damage on a failure, doubled on a critical failure and halved
 * on a success for a basic save (Player Core p. 404), never the critical hit of an attack.
 * Left out on purpose: effects with a fixed amount and nothing to roll (Constrict, Constricting Hold, Drain Life), effects with no damage
 * (Flowing Engulf, Visions of Sin), effects of the character rather than of the companion (Ostentatious Arrival, the construct's Explode),
 * and the free text of a Custom Pack companion.
 */
import { getAnimalCompanionById } from '../data/pets';
import { getProficiencyBonusForRank } from './proficiencyBonus';
import { getClasses, getFeats } from '../data/pf2e-loader';
import type { AnimalCompanionData, Character, CharacterFeat, EidolonData, Pet, PetAttack } from '../types/character';
import { calculateClassDCWithConditions, normalizeKeyAbilityOptions } from './classProficiency';
import { canBeMount, getApocalypseMountPerks, isNimbleOrSavage } from './companionStage';
import { getFeatChoiceValue } from './featChoiceParsing';
import { getEffectiveFeats } from './featSlotUsage';
import { getMagusSpellstrikeDC } from './magusSpellstrikeStrike';
import type { PetCombatStats } from './petStats';

interface Text { en: string; it: string }

export interface PetAreaDamage {
    id: string;
    name: Text;
    /** Dice and flat damage on a failed save */
    formula: string;
    damageType: string;
    save: 'reflex' | 'will';
    /** Basic save: half on a success, double on a critical failure. Otherwise (Field of Roots) half on a failure, full on a critical failure */
    basic: boolean;
    /** Absent when the sheet cannot compute it (a summoner without spellcasting data) */
    dc?: number;
    /** Area, frequency and riders */
    detail: Text;
    /** Dragon Breath: its damage type and area are the player's choice, saved on the eidolon */
    breath?: boolean;
    /** Dragon Breath with Empower Breath: dice and area double on the player's say */
    canEmpower?: boolean;
}

export interface PetAreaOptions { empowered?: boolean }

/** i18n key of the saving throw, the same on the card and on paper */
export const areaSaveKey = (area: Pick<PetAreaDamage, 'save' | 'basic'>): string =>
    area.save === 'will' ? 'pets.area.basicWill' : area.basic ? 'pets.area.basicReflex' : 'pets.area.reflex';

/** Damage types of the eidolon's Dragon Breath: the last three need the arcane, divine or occult trait */
export const BREATH_DAMAGE_TYPES = ['fire', 'acid', 'cold', 'electricity', 'piercing', 'poison', 'void', 'force', 'spirit', 'mental'] as const;

type FeatRef = { slug: string; id: string };
const EIDOLONS_TRAMPLE: FeatRef = { slug: "eidolon's-trample", id: '7GGxxoYNA4YrtML9' };
const WAR_RIDER_STANCE: FeatRef = { slug: 'war-rider-stance', id: 'ht9ctVLibKCaFQdc' };
const TRAMPLING_CHARGE: FeatRef = { slug: 'trampling-charge', id: 't6sey3cyV8n7a78l' };
const TO_WAR: FeatRef = { slug: 'to-war!', id: '1fH3M3XaUWWOJZFM' };
const CREATURE_OF_MYTH: FeatRef = { slug: 'creature-of-myth', id: 'FQzAifYHaMd9Qf1R' };

const findFeat = (character: Character, ref: FeatRef): CharacterFeat | undefined =>
    getEffectiveFeats(character).find(feat => feat.featId === ref.slug || feat.featId === ref.id);

/** Metres as written in the Italian interface (1,5 m = 5 feet) */
const metres = (feet: number): string => `${String(feet * 0.3).replace(/(\.\d)\d+$/, '$1').replace('.', ',')} m`;

const LEG_STRIKE = /claw|talon|hoof|hooves|foot|feet|paw|leg/i;
const isMelee = (attack: PetAttack): boolean => !(attack.traits ?? []).some(trait => /^(range|thrown)/.test(String(trait)));

/** Average of a damage formula («2d8+5»): which Strike is the most damaging */
const average = (formula: string): number =>
    (formula.match(/[+-]?\s*\d+(d\d+)?/g) ?? []).reduce((total, term) => {
        const clean = term.replace(/\s+/g, '');
        const [count, sides] = clean.split('d');
        return total + (sides ? Number(count) * (Number(sides) + 1) / 2 : Number(count));
    }, 0);

function eidolonAreas(character: Character, data: EidolonData, stats: PetCombatStats, options: PetAreaOptions): PetAreaDamage[] {
    const level = Math.max(1, character.level || 1);
    const dc = getMagusSpellstrikeDC(character);
    const has = (id: string): boolean => stats.abilities.some(ability => ability.id === id);
    const out: PetAreaDamage[] = [];
    const add = (entry: Omit<PetAreaDamage, 'dc'>): void => { out.push({ ...entry, ...(dc !== undefined ? { dc } : {}) }); };

    if (has('eid-dragon-dragon-breath')) {
        const canEmpower = has('eid-dragon-empower-breath');
        const factor = canEmpower && options.empowered ? 2 : 1;
        const line = data.breathShape === 'line';
        const feet = (line ? 60 : 30) * factor;
        add({
            id: 'eid-dragon-dragon-breath', name: { en: 'Dragon Breath', it: 'Soffio del Drago' },
            formula: `${Math.ceil(level / 2) * factor}d6`, damageType: data.breathDamageType ?? 'fire', save: 'reflex', basic: true,
            detail: {
                en: `${feet}-foot ${line ? 'line' : 'cone'}; not again for 1d4 rounds`,
                it: `${line ? 'linea' : 'cono'} di ${metres(feet)}; non si può riusare per 1d4 round`,
            },
            breath: true, ...(canEmpower ? { canEmpower: true } : {}),
        });
    }
    if (has('eid-elemental-burst') && stats.attacks.length) {
        const fire = stats.attacks.some(attack => (attack.traits ?? []).some(trait => String(trait) === 'fire') || attack.damageType === 'fire');
        add({
            id: 'eid-elemental-burst', name: { en: 'Elemental Burst', it: 'Scoppio Elementale' },
            formula: `${Math.max(6, level - 1)}d6`, damageType: fire ? 'fire' : stats.attacks[0].damageType, save: 'reflex', basic: true,
            detail: {
                en: `20-foot burst within 60 feet; once per 10 minutes; the eidolon loses ${level} HP`,
                it: `esplosione di 6 m entro 18 m; una volta ogni 10 minuti; l'eidolon perde ${level} PF`,
            },
        });
    }
    if (has('eid-aberrant-unfathomable-mind')) {
        add({
            id: 'eid-aberrant-unfathomable-mind', name: { en: 'Unfathomable Mind', it: 'Mente Insondabile' },
            formula: `${4 + Math.max(0, Math.ceil((level - 8) / 2))}d6`, damageType: 'mental', save: 'will', basic: true,
            detail: {
                en: 'the creature whose mental effect your eidolon saved against; nonlethal; failure: stupefied 1, critical failure: stupefied 2',
                it: 'la creatura del cui effetto mentale l\'eidolon ha superato il tiro salvezza; non letale; fallimento: Sbigottito 1, fallimento critico: Sbigottito 2',
            },
        });
    }
    if (has('eid-plant-field-of-roots') && stats.attacks.length) {
        const strongest = stats.attacks.reduce((best, attack) => (average(attack.damage) > average(best.damage) ? attack : best));
        add({
            id: 'eid-plant-field-of-roots', name: { en: 'Field of Roots', it: 'Campo di Radici' },
            formula: strongest.damage, damageType: strongest.damageType, save: 'reflex', basic: false,
            detail: {
                en: 'enemies in reach; success: no damage, -10 feet to Speeds; failure: also half again at the end of each of its turns; critical failure: immobilized, full damage each turn. The eidolon is then immobilized',
                it: 'nemici alla portata; successo: nessun danno, -3 m alle Velocità; fallimento: la metà di nuovo alla fine di ogni suo turno; fallimento critico: Immobilizzato, danni pieni ogni turno. Poi l\'eidolon è Immobilizzato',
            },
        });
    }
    const secondary = stats.attacks[1];
    if (secondary && findFeat(character, EIDOLONS_TRAMPLE)) {
        add({
            id: 'eidolons-trample', name: { en: 'Eidolon\'s Trample', it: 'Calpestio dell\'Eidolon' },
            formula: secondary.damage, damageType: 'bludgeoning', save: 'reflex', basic: true,
            detail: {
                en: 'Strides up to double its Speed through creatures at least one size smaller, each one once',
                it: 'Avanza fino al doppio della Velocità attraverso creature più piccole di almeno una taglia, ognuna una volta',
            },
        });
    }
    return out;
}

/** Companion's DC for an Athletics-based area effect */
function athleticsDC(stats: PetCombatStats): number {
    return 10 + (stats.skills?.find(skill => skill.id === 'athletics')?.modifier ?? stats.attributes.str ?? 0);
}

function companionAreas(character: Character, data: AnimalCompanionData, stats: PetCombatStats): PetAreaDamage[] {
    const level = Math.max(1, character.level || 1);
    const has = (id: string): boolean => stats.abilities.some(ability => ability.id === id);
    const drake = getAnimalCompanionById(data.companionType)?.id === 'riding-drake';
    const out: PetAreaDamage[] = [];

    if (has('ac-riding-drake-fire-breath')) {
        // «a trained DC using the drake's Constitution modifier, or an expert DC if the drake is specialized»
        const proficiency = getProficiencyBonusForRank(has('ac-specialized') ? 'expert' : 'trained', level, character.variantRules?.proficiencyWithoutLevel);
        out.push({
            id: 'drake-fire-breath', name: { en: 'Fire Breath', it: 'Soffio di Fuoco' },
            formula: `${Math.floor(level / 2)}d6`, damageType: 'fire', save: 'reflex', basic: true, dc: 10 + (stats.attributes.con ?? 0) + proficiency,
            detail: { en: '30-foot cone; once per hour', it: 'cono di 9 m; una volta all\'ora' },
        });
    }
    if (drake && findFeat(character, WAR_RIDER_STANCE)) {
        out.push({
            id: 'war-rider-stance', name: { en: 'War Rider Stance', it: 'Posizione del Cavaliere da Guerra' },
            // «the damage listed under the dragon's support benefit»: 1d4, 2d4 if nimble or savage
            formula: `${isNimbleOrSavage(stats.stage) ? 2 : 1}d4`, damageType: 'fire', save: 'reflex', basic: true, dc: athleticsDC(stats),
            detail: {
                en: 'while in the stance: each creature that starts its turn within 5 feet (10 feet during Strafing Breath)',
                it: 'nella posizione: ogni creatura che inizia il turno entro 1,5 m (3 m durante Respiro Mitragliante)',
            },
        });
    }

    const perStrike = (id: string, name: Text, detail: Text, attacks: PetAttack[]): void => {
        for (const attack of attacks) {
            out.push({
                id: `${id}:${attack.name}`,
                name: { en: `${name.en} (${attack.name})`, it: `${name.it} (${attack.nameIt || attack.name})` },
                formula: attack.damage, damageType: attack.damageType, save: 'reflex', basic: true, dc: athleticsDC(stats), detail,
            });
        }
    };
    const melee = stats.attacks.filter(isMelee);
    if (findFeat(character, TRAMPLING_CHARGE) && canBeMount(data) && melee.some(attack => LEG_STRIKE.test(attack.name))) {
        perStrike('trampling-charge', { en: 'Trampling Charge', it: 'Carica Calpestante' }, {
            en: 'riding it: it moves through foes up to one size smaller, each one once; roll once; critical failure: also off-guard until the end of your next turn',
            it: 'in sella: attraversa i nemici più piccoli fino a una taglia, ognuno una volta; un solo tiro; fallimento critico: anche Impreparato fino alla fine del tuo prossimo turno',
        }, melee);
    }
    if (findFeat(character, TO_WAR) && getApocalypseMountPerks(character, data).apocalypseMount) {
        perStrike('to-war', { en: 'To War!', it: 'Alla Guerra!' }, {
            en: 'once per 10 minutes, riding it; critical failure: also off-guard until the end of your next turn. Allies who witnessed it gain temporary HP equal to your level and +2 status to damage against the creatures hit',
            it: 'una volta ogni 10 minuti, in sella; fallimento critico: anche Impreparato fino alla fine del tuo prossimo turno. Gli alleati che vi assistono ottengono PF temporanei pari al tuo livello e +2 di status ai danni contro le creature travolte',
        }, melee);
    }

    const myth = has('ac-specialized') ? findFeat(character, CREATURE_OF_MYTH) : undefined;
    const mythFeat = myth && getFeats().find(feat => feat.id === CREATURE_OF_MYTH.slug);
    if (myth && mythFeat && getFeatChoiceValue(myth, mythFeat, 'creatureOfMyth') === 'baleful-body') {
        const keyOptions = normalizeKeyAbilityOptions(getClasses().find(c => c.id === character.classId)?.keyAbility);
        const dcs = [calculateClassDCWithConditions(character, keyOptions)?.value, getMagusSpellstrikeDC(character)].filter((dc): dc is number => dc !== undefined);
        out.push({
            id: 'creature-of-myth', name: { en: 'Creature of Myth: Baleful Body', it: 'Creatura del Mito: Corpo Funesto' },
            formula: '14d6', damageType: getFeatChoiceValue(myth, mythFeat, 'creatureOfMythDamageType') ?? 'fire', save: 'reflex', basic: true,
            ...(dcs.length ? { dc: Math.max(...dcs) } : {}),
            detail: {
                en: 'spend a Mythic Point when you Command it: 2 actions, 15-foot cone or 30-foot line',
                it: 'spendi 1 Punto Mitico quando lo Comandi: 2 azioni, cono di 4,5 m o linea di 9 m',
            },
        });
    }
    return out;
}

/** The area damage of one companion card, from its computed statistics */
export function getPetAreaDamage(character: Character, pet: Pet, stats: PetCombatStats, options: PetAreaOptions = {}): PetAreaDamage[] {
    if (pet.type === 'eidolon') return eidolonAreas(character, pet.data as EidolonData, stats, options);
    if (pet.type === 'animal-companion') return companionAreas(character, pet.data as AnimalCompanionData, stats);
    return [];
}
