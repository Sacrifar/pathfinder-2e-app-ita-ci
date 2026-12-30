/**
 * Guardian Simple Feats Detection
 *
 * Provides helper functions to detect Guardian class feats.
 * Based on feat data from src/data/pf2e/feats/class/guardian/
 */

import type { Character } from '../types/character';
import { getEffectiveFeats } from './featSlotUsage';
import { getFeats } from '../data';
import { foundrySlug } from './foundrySlug';

// ============================================
// HELPER FUNCTIONS
// ============================================

/**
 * Check if character has a feat by slug or Foundry ID
 */
function hasFeatBySlugOrId(character: Character, slug: string, id: string): boolean {
    return getEffectiveFeats(character).some(f =>
        f.featId === slug ||
        f.featId === id
    );
}

// ============================================
// LEVEL 1 FEATS (6 feats)
// ============================================

/**
 * Bodyguard
 * Choose one ally as your charge during daily preparations. When you Taunt, the penalty your taunted enemy takes increases to -2 against your charge.
 */
export function hasBodyguard(character: Character): boolean {
    return hasFeatBySlugOrId(character, 'bodyguard', 'hLchognQOno3KWr1');
}

/**
 * Larger Than Life (Guardian)
 * Treated as one size larger for affecting creatures with Disarm, Grapple, Reposition, Shove, Trip, and being affected by those actions and Swallow Whole while wearing heavy armor.
 */
export function hasLargerThanLife(character: Character): boolean {
    return hasFeatBySlugOrId(character, 'larger-than-life-guardian', 'BrBDJxzIUFpmCG1V');
}

/**
 * Long-Distance Taunt
 * When you use Taunt, you can choose a target within 120 feet.
 */
export function hasLongDistanceTaunt(character: Character): boolean {
    return hasFeatBySlugOrId(character, 'long-distance-taunt', 'BcrBeAtl1sVyGmy1');
}

/**
 * Punishing Shove
 * When you successfully Shove a creature, that creature takes bludgeoning damage equal to your Strength modifier (double on a critical success) plus bonus based on Athletics rank.
 */
export function hasPunishingShove(character: Character): boolean {
    return hasFeatBySlugOrId(character, 'punishing-shove', '3cE56QOhylFdM8UD');
}

/**
 * Shield Warfare
 * Increase the weapon damage die of any shield bash, shield boss, or shield spikes you wield by one step.
 */
export function hasShieldWarfare(character: Character): boolean {
    return hasFeatBySlugOrId(character, 'shield-warfare', 'ixB3oIqCxKwW0VzG');
}

/**
 * Shoulder Check
 * Make a fist Strike (or gauntlet/spiked gauntlet Strike). On critical success, target is off-guard against your melee attacks until end of next turn.
 */
export function hasShoulderCheck(character: Character): boolean {
    return hasFeatBySlugOrId(character, 'shoulder-check', 'HtLFPJeL0QTDLEfq');
}

// ============================================
// LEVEL 2 FEATS (7 feats)
// ============================================

/**
 * Covering Stance
 * At the end of each of your turns while in this stance, choose one adjacent ally to gain lesser cover until start of your next turn.
 */
export function hasCoveringStance(character: Character): boolean {
    return hasFeatBySlugOrId(character, 'covering-stance', 'sMKUJQ29CYYoB7b0');
}

/**
 * Hampering Stance
 * While in this stance, squares in a 5-foot emanation are difficult terrain for your enemies.
 */
export function hasHamperingStance(character: Character): boolean {
    return hasFeatBySlugOrId(character, 'hampering-stance', 'UKXaMhb9qlPYw1HD');
}

/**
 * Phalanx Formation
 * You don't provide lesser cover to enemies against your allies' attacks.
 */
export function hasPhalanxFormation(character: Character): boolean {
    return hasFeatBySlugOrId(character, 'phalanx-formation', '4jaCuX2JSjTSJ3wp');
}

/**
 * Raise Haft
 * Two-handed weapons you wield gain the parry trait. If weapon already has parry, increase bonus to +2.
 */
export function hasRaiseHaft(character: Character): boolean {
    return hasFeatBySlugOrId(character, 'raise-haft', 'MpydlJhlBYYXq50r');
}

/**
 * Shield Your Eyes
 * While shield is raised, gain +2 circumstance bonus to defenses against effects with light or visual trait. Critical failure becomes failure, critical success becomes success.
 */
export function hasShieldYourEyes(character: Character): boolean {
    return hasFeatBySlugOrId(character, 'shield-your-eyes', '3SiZ4hrNi8aWjP8J');
}

/**
 * Shielding Taunt
 * Raise a Shield, then Taunt a creature. Your Taunt gains the auditory trait.
 */
export function hasShieldingTaunt(character: Character): boolean {
    return hasFeatBySlugOrId(character, 'shielding-taunt', 'qD5At83TIxznCwPg');
}

/**
 * Taunting Strike
 * Make a Strike. Regardless of whether it hits, Taunt the target. Your Taunt gains the visual trait.
 */
export function hasTauntingStrike(character: Character): boolean {
    return hasFeatBySlugOrId(character, 'taunting-strike', 'Um5owecqPW17dtl2');
}

// ============================================
// LEVEL 4 FEATS (7 feats)
// ============================================

/**
 * Area Armor
 * While wearing medium or heavy armor, allies adjacent to you gain +1 circumstance bonus to Reflex saves against area effects (+2 if master in armor).
 */
export function hasAreaArmor(character: Character): boolean {
    return hasFeatBySlugOrId(character, 'area-armor', 'hzJl9iJzKvPcvZcI');
}

/**
 * Armored Courage
 * Frequency once per hour. Gain temporary HP equal to your level for 1 minute, reduce Frightened condition by 1.
 */
export function hasArmoredCourage(character: Character): boolean {
    return hasFeatBySlugOrId(character, 'armored-courage', 'eje2BkIpxCrf39E9');
}

/**
 * Energy Interceptor
 * You can use Intercept Attack when ally would take acid, cold, electricity, fire, or sonic damage, not just physical.
 */
export function hasEnergyInterceptor(character: Character): boolean {
    return hasFeatBySlugOrId(character, 'energy-interceptor', 'YezCCZgVOmgQPHhW');
}

/**
 * Flying Tackle
 * Stride then Leap (or High Jump/Long Jump). If you end movement adjacent to a foe, attempt to Trip. Success becomes critical success on the Athletics check.
 */
export function hasFlyingTackle(character: Character): boolean {
    return hasFeatBySlugOrId(character, 'flying-tackle', 'zEvU1ZlqSsXNPghw');
}

/**
 * Not So Fast!
 * Reaction when creature in your reach leaves a square during a move action while in Hampering Stance. Make melee Strike, apply Speed penalty on success/failure.
 */
export function hasNotSoFast(character: Character): boolean {
    return hasFeatBySlugOrId(character, 'not-so-fast!','46mkvetP7cdi7LO0');
}

/**
 * Proud Nail
 * Make melee Strike against taunted enemy when they're off-guard from ignoring you. Deal extra weapon damage dice (1 at level 4+, 2 at 10+, 3 at 18+).
 */
export function hasProudNail(character: Character): boolean {
    return hasFeatBySlugOrId(character, 'proud-nail', 'YHeKwgJq1zkdcV0p');
}

/**
 * Shielded Attrition
 * Raise a Shield, then optionally Stride up to half your Speed. Enemies who could react to your movement can't react to allies' movement until start of your next turn.
 */
export function hasShieldedAttrition(character: Character): boolean {
    return hasFeatBySlugOrId(character, 'shielded-attrition', 'IQGx2nSNsyPGtzYt');
}

/**
 * Guarded Advance
 * Raise a Shield and Step twice, in any order.
 */
export function hasGuardedAdvance(character: Character): boolean {
    return hasFeatBySlugOrId(character, 'guarded-advance', 'etaixAdHNlHnLH0i');
}

/**
 * Lock Down
 * While in Hampering Stance. Strike an enemy in your reach. If you hit and deal damage, target can't use move actions to move beyond your reach until start of your next turn.
 */
export function hasLockDown(character: Character): boolean {
    return hasFeatBySlugOrId(character, 'lock-down', 'SiGvSOPQmZ0nyXVO');
}

/**
 * Ring Their Bell
 * Make fist Strike against taunted enemy when they're off-guard from ignoring you. Fortitude save against your class DC (incapacitation). Stunned 1/2/3 on success/failure/critical failure.
 */
export function hasRingTheirBell(character: Character): boolean {
    return hasFeatBySlugOrId(character, 'ring-their-bell', 'NMRBes7gGfGldOrn');
}

/**
 * Stomp Ground
 * Two actions. Each creature in a 5-foot emanation attempts Reflex save against your class DC. Off-guard on success, prone on failure, prone + 1d6 damage on critical failure.
 */
export function hasStompGround(character: Character): boolean {
    return hasFeatBySlugOrId(character, 'stomp-ground', 'eSq9I2OPDfzhybkr');
}

// ============================================
// LEVEL 8 FEATS (6 feats)
// ============================================

/**
 * Group Taunt
 * When you use Taunt, choose up to three targets within range. Can have up to three taunted enemies at a time.
 */
export function hasGroupTaunt(character: Character): boolean {
    return hasFeatBySlugOrId(character, 'group-taunt', 'i991vEx2T7y5L6Ke');
}

/**
 * Juggernaut Charge
 * Stride. If you end movement within melee reach of at least one enemy, make melee Strike, then Stride again. If Strike hit and dealt damage, enemy is pulled with you.
 */
export function hasJuggernautCharge(character: Character): boolean {
    return hasFeatBySlugOrId(character, 'juggernaut-charge', 'GCUXprGmuEl7JUdF');
}

/**
 * Mighty Bulwark
 * Bulwark armor trait bonus increases from +3 to +4, applies on all Reflex saves, not just damaging.
 */
export function hasMightyBulwark(character: Character): boolean {
    return hasFeatBySlugOrId(character, 'mighty-bulwark', '5TPKikTyN7lrCvzY');
}

/**
 * Shield from Arrows
 * Reaction trigger when adjacent ally is target of physical ranged Strike. Ally gains +4 circumstance bonus to AC against triggering attack.
 */
export function hasShieldFromArrows(character: Character): boolean {
    return hasFeatBySlugOrId(character, 'shield-from-arrows', 'wzJnJI6d2PaoTZIZ');
}

/**
 * Shield Wallop
 * Make shield bash/shield boss/shield spikes Strike. If you hit and deal damage, target is Stupefied 1 (2 with critical hit, or 2/3 with tower shield).
 */
export function hasShieldWallop(character: Character): boolean {
    return hasFeatBySlugOrId(character, 'shield-wallop', 'Xik9lMAA4e5xFegM');
}

// ============================================
// LEVEL 10 FEATS (6 feats)
// ============================================

/**
 * Belly Flop
 * Drop prone and make fist Strike against prone enemy. Don't take prone penalty to attack roll. If you hit, immobilize the target, can add armor's item bonus to Escape DC.
 */
export function hasBellyFlop(character: Character): boolean {
    return hasFeatBySlugOrId(character, 'belly-flop', 'Wk1qjeuofFyLFdTQ');
}

/**
 * Get Behind Me!
 * When you use Intercept Attack to protect an ally, you can move that ally up to 10 feet if willing.
 */
export function hasGetBehindMe(character: Character): boolean {
    return hasFeatBySlugOrId(character, 'get-behind-me!','ia3eTMsQfVyaAXlX');
}

/**
 * Momentum Strike
 * Make melee Strike against enemy of your size or smaller. If you hit and deal damage, move enemy up to 5 feet (10 on critical hit) in direction of your choice. Can move into another creature's space.
 */
export function hasMomentumStrike(character: Character): boolean {
    return hasFeatBySlugOrId(character, 'momentum-strike', 'k4TsVHoGtBJNJw8a');
}

/**
 * Shield Salvation
 * If your shield would be destroyed due to damage from Shield Block, it remains at 1 HP instead. Can't save same shield again until daily preparations.
 */
export function hasShieldSalvation(character: Character): boolean {
    return hasFeatBySlugOrId(character, 'shield-salvation', '4bB3N36DmqllGJNx');
}

/**
 * Sure-Footed
 * Don't take penalty to AC from clumsy condition if wearing medium or heavy armor.
 */
export function hasSureFooted(character: Character): boolean {
    return hasFeatBySlugOrId(character, 'sure-footed', 'qzXaFoY4411FMN57');
}

/**
 * Tough Cookie
 * Frequency once per day when HP at half max or less. Gain temporary HP equal to half your max HP for 1 minute.
 */
export function hasToughCookie(character: Character): boolean {
    return hasFeatBySlugOrId(character, 'tough-cookie', 'RNBr91uB7lX9DldN');
}

// ============================================
// LEVEL 12 FEATS (6 feats)
// ============================================

/**
 * Armor Break
 * Two actions when HP at half max or lower. Each enemy in 10-foot emanation takes piercing damage (11d6+ at level 14+), Reflex save. Push on failure/critical failure. Your armor gains broken condition.
 */
export function hasArmorBreak(character: Character): boolean {
    return hasFeatBySlugOrId(character, 'armor-break', 'SqITElkyOMAvYVhh');
}

/**
 * Armored Counterattack
 * Free action trigger when you Intercept Attack against melee Strike and are adjacent to creature. After Intercepting, make your own Strike, then Taunt the target.
 */
export function hasArmoredCounterattack(character: Character): boolean {
    return hasFeatBySlugOrId(character, 'armored-counterattack', 'Vj7L46PhxciFNMpZ');
}

/**
 * Devastating Shield Wallop
 * When you use Shield Wallop, target attempts Fortitude save against your class DC. Off-guard on success, prone on failure, prone + Stunned 1 on critical failure.
 */
export function hasDevastatingShieldWallop(character: Character): boolean {
    return hasFeatBySlugOrId(character, 'devastating-shield-wallop', 'oNUIacH67QDxT5ki');
}

/**
 * Right Where You Want Them
 * Master in Athletics prerequisite. Increase maximum distance you can Reposition or Shove opponent to 10 feet on success or 15 on critical success.
 */
export function hasRightWhereYouWantThem(character: Character): boolean {
    return hasFeatBySlugOrId(character, 'right-where-you-want-them', '87OyWx4AktAysKXc');
}

/**
 * Scattering Charge
 * Three actions while wearing medium or heavy armor. Stride up to your Speed, then Shove up to three creatures in your reach.
 */
export function hasScatteringCharge(character: Character): boolean {
    return hasFeatBySlugOrId(character, 'scattering-charge', 'ylDAxUpT0rXxilro');
}

/**
 * Weakening Assault
 * Two actions. Strike taunted enemy twice. If either hits, Enfeebled 1. If both hit, Enfeebled 3.
 */
export function hasWeakeningAssault(character: Character): boolean {
    return hasFeatBySlugOrId(character, 'weakening-assault', '41zc9MdLoTy02kim');
}

// ============================================
// LEVEL 14 FEATS (3 feats)
// ============================================

/**
 * Blanket Defense
 * Three actions while wielding a shield. Raise a Shield. Until start of your next turn, each ally that ends turn adjacent to you gains benefits of your raised shield.
 */
export function hasBlanketDefense(character: Character): boolean {
    return hasFeatBySlugOrId(character, 'blanket-defense', 'wbKzD4D3VHbD6OiL');
}

/**
 * Bloody Denial
 * Two actions. Make a Strike. Target attempts Fortitude save against your class DC. Can't use reactions against chosen ally (success) or any ally (failure), Stunned 1 on critical failure.
 */
export function hasBloodyDenial(character: Character): boolean {
    return hasFeatBySlugOrId(character, 'bloody-denial', '8okUez3GQOdrE4Ov');
}

/**
 * Keep Up the Good Fight
 * Reaction frequency once per hour. Trigger when enemy reduces you to 0 HP but doesn't kill you. At 1 HP, increase Wounded by 1, gain temporary HP equal to level for 1 round.
 */
export function hasKeepUpTheGoodFight(character: Character): boolean {
    return hasFeatBySlugOrId(character, 'keep-up-the-good-fight', 'DYayudEG8sZRB3Ot');
}

// ============================================
// LEVEL 16 FEATS (3 feats)
// ============================================

/**
 * Clang!
 * Reaction trigger when enemy critically misses Strike or spell attack roll against your AC. Strike the enemy or Stride toward them.
 */
export function hasClang(character: Character): boolean {
    return hasFeatBySlugOrId(character, 'clang!','xaYEUVetHiRgmVhd');
}

/**
 * Clobber
 * Two actions while wearing medium or heavy armor. Strike a foe for extra weapon damage die, automatically Shove, target falls prone.
 */
export function hasClobber(character: Character): boolean {
    return hasFeatBySlugOrId(character, 'clobber', 'nV9ykcwI4lSmD2PV');
}

// ============================================
// LEVEL 18 FEATS (4 feats)
// ============================================

/**
 * Demolish Defenses
 * Two actions. Make melee Strike for extra weapon damage die (2 extra if target is taunted). If hit, Fortitude save: off-guard on success, clumsy 2 on failure, clumsy 3 on critical failure.
 */
export function hasDemolishDefenses(character: Character): boolean {
    return hasFeatBySlugOrId(character, 'demolish-defenses', 'ogsVovr4LxFVi42V');
}

/**
 * Perfect Protection
 * Each time you're critically hit while wearing medium or heavy armor, attempt DC 14 flat check. On success, becomes normal hit.
 */
export function hasPerfectProtection(character: Character): boolean {
    return hasFeatBySlugOrId(character, 'perfect-protection', 'oYzkopbXguiwfNTx');
}

/**
 * Quick Vengeance
 * When you use Intercept Attack or Shield Block, you are Quickened on your next turn. Extra action only to Stride closer to enemy or Strike them.
 */
export function hasQuickVengeance(character: Character): boolean {
    return hasFeatBySlugOrId(character, 'quick-vengeance', 'VeejX9bGhI9di1eL');
}

/**
 * Shield from Spells
 * Can use Shield from Arrows against ranged spell attacks and other ranged attacks, not just physical ranged Strikes.
 */
export function hasShieldFromSpells(character: Character): boolean {
    return hasFeatBySlugOrId(character, 'shield-from-spells', 'ueQoFDPHUe3dqmS1');
}

// ============================================
// LEVEL 20 FEATS (2 feats)
// ============================================

/**
 * Great Shield Mastery
 * Continually benefit from Take Cover without spending an action, as long as you have a tower shield or fortress shield raised.
 */
export function hasGreatShieldMastery(character: Character): boolean {
    return hasFeatBySlugOrId(character, 'great-shield-mastery', 'hIUiDCXN82QbSIvI');
}

// ============================================
// STANCE FEATS
// ============================================

/**
 * Get all available stances for Guardian
 */
export function getGuardianStances(): Array<{
    id: string;
    name: string;
    nameIt: string;
    level: number;
}> {
    return [
        {
            id: 'covering-stance',
            name: 'Covering Stance',
            nameIt: 'Posizione Protettiva',
            level: 2,
        },
        {
            id: 'hampering-stance',
            name: 'Hampering Stance',
            nameIt: 'Posizione Intralciante',
            level: 2,
        },
    ];
}

/**
 * Get all Guardian feat IDs organized by level
 */
export function getGuardianFeatsByLevel(): Record<number, Array<{ id: string; name: string; nameIt: string }>> {
    const levels: ReturnType<typeof getGuardianFeatsByLevel> = {
        1: [
            { id: 'bodyguard', name: 'Bodyguard', nameIt: 'Guardia del Corpo' },
            { id: 'larger-than-life-guardian', name: 'Larger Than Life', nameIt: 'Più Grande della Vita' },
            { id: 'long-distance-taunt', name: 'Long-Distance Taunt', nameIt: 'Provocazione a Distanza' },
            { id: 'punishing-shove', name: 'Punishing Shove', nameIt: 'Spinta Punitiva' },
            { id: 'shield-warfare', name: 'Shield Warfare', nameIt: 'Guerra di Scudi' },
            { id: 'shoulder-check', name: 'Shoulder Check', nameIt: 'Controllo della Spalla' },
        ],
        2: [
            { id: 'covering-stance', name: 'Covering Stance', nameIt: 'Posizione Protettiva' },
            { id: 'hampering-stance', name: 'Hampering Stance', nameIt: 'Posizione Intralciante' },
            { id: 'phalanx-formation', name: 'Phalanx Formation', nameIt: 'Formazione a Falange' },
            { id: 'raise-haft', name: 'Raise Haft', nameIt: 'Alzare l\'Impugnatura' },
            { id: 'shield-your-eyes', name: 'Shield Your Eyes', nameIt: 'Proteggi i Tuoi Occhi' },
            { id: 'shielding-taunt', name: 'Shielding Taunt', nameIt: 'Provocazione Schermante' },
            { id: 'taunting-strike', name: 'Taunting Strike', nameIt: 'Colpo Provocatorio' },
        ],
        4: [
            { id: 'area-armor', name: 'Area Armor', nameIt: 'Armatura d\'Area' },
            { id: 'armored-courage', name: 'Armored Courage', nameIt: 'Coraggio Corazzato' },
            { id: 'energy-interceptor', name: 'Energy Interceptor', nameIt: 'Intercettatore Energetico' },
            { id: 'flying-tackle', name: 'Flying Tackle', nameIt: 'Placcaggio Volante' },
            { id: 'not-so-fast', name: 'Not So Fast!', nameIt: 'Non Così In Fretta!' },
            { id: 'proud-nail', name: 'Proud Nail', nameIt: 'Chiodo Orgoglioso' },
            { id: 'shielded-attrition', name: 'Shielded Attrition', nameIt: 'Logoramento Schermato' },
        ],
        6: [
            { id: 'disarming-intercept', name: 'Disarming Intercept', nameIt: 'Intercettazione Disarmante' },
            { id: 'guarded-advance', name: 'Guarded Advance', nameIt: 'Avanzata Guardinga' },
            { id: 'lock-down', name: 'Lock Down', nameIt: 'Bloccare' },
            { id: 'retaliating-rescue', name: 'Retaliating Rescue', nameIt: 'Soccorso di Rappresaglia' },
            { id: 'ring-their-bell', name: 'Ring Their Bell', nameIt: 'Far Suonare la Campana' },
            { id: 'stomp-ground', name: 'Stomp Ground', nameIt: 'Pestare il Suolo' },
        ],
        8: [
            { id: 'group-taunt', name: 'Group Taunt', nameIt: 'Provocazione di Gruppo' },
            { id: 'juggernaut-charge', name: 'Juggernaut Charge', nameIt: 'Carica del Juggernaut' },
            { id: 'mighty-bulwark', name: 'Mighty Bulwark', nameIt: 'Baluardo Possente' },
            { id: 'repositioning-block', name: 'Repositioning Block', nameIt: 'Blocco di Riposizionamento' },
            { id: 'shield-from-arrows', name: 'Shield from Arrows', nameIt: 'Scudo dalle Frecce' },
            { id: 'shield-wallop', name: 'Shield Wallop', nameIt: 'Scudata' },
        ],
        10: [
            { id: 'belly-flop', name: 'Belly Flop', nameIt: 'Tuffo a Pancia' },
            { id: 'get-behind-me', name: 'Get Behind Me!', nameIt: 'Dietro di Me!' },
            { id: 'momentum-strike', name: 'Momentum Strike', nameIt: 'Colpo d\'Inerzia' },
            { id: 'shield-salvation', name: 'Shield Salvation', nameIt: 'Salvezza dello Scudo' },
            { id: 'sure-footed', name: 'Sure-Footed', nameIt: 'Passo Sicuro' },
            { id: 'tough-cookie', name: 'Tough Cookie', nameIt: 'Osso Duro' },
        ],
        12: [
            { id: 'armor-break', name: 'Armor Break', nameIt: 'Spezzare l\'Armatura' },
            { id: 'armored-counterattack', name: 'Armored Counterattack', nameIt: 'Contrattacco Corazzato' },
            { id: 'devastating-shield-wallop', name: 'Devastating Shield Wallop', nameIt: 'Colpo Devastante con lo Scudo' },
            { id: 'right-where-you-want-them', name: 'Right Where You Want Them', nameIt: 'Esattamente Dove Li Volete' },
            { id: 'scattering-charge', name: 'Scattering Charge', nameIt: 'Carica Dispersiva' },
            { id: 'weakening-assault', name: 'Weakening Assault', nameIt: 'Assalto Indebolente' },
        ],
        14: [
            { id: 'blanket-defense', name: 'Blanket Defense', nameIt: 'Difesa a Tappeto' },
            { id: 'bloody-denial', name: 'Bloody Denial', nameIt: 'Diniego Sanguinoso' },
            { id: 'keep-up-the-good-fight', name: 'Keep Up the Good Fight', nameIt: 'Continuare la Buona Battaglia' },
        ],
        16: [
            { id: 'clang', name: 'Clang!', nameIt: 'Clang!' },
            { id: 'clobber', name: 'Clobber', nameIt: 'Randellata' },
            { id: 'never', name: 'Never!', nameIt: 'Mai!' },
        ],
        18: [
            { id: 'demolish-defenses', name: 'Demolish Defenses', nameIt: 'Abbattere le Difese' },
            { id: 'perfect-protection', name: 'Perfect Protection', nameIt: 'Protezione Perfetta' },
            { id: 'quick-vengeance', name: 'Quick Vengeance', nameIt: 'Vendetta Rapida' },
            { id: 'shield-from-spells', name: 'Shield from Spells', nameIt: 'Scudo dagli Incantesimi' },
        ],
        20: [
            { id: 'great-shield-mastery', name: 'Great Shield Mastery', nameIt: 'Padronanza del Grande Scudo' },
            { id: 'unyielding-force', name: 'Unyielding Force', nameIt: 'Forza Inflessibile' },
        ],
    };
    // Shared class feats live outside the Guardian pack. Use the same slug as GuardianModal.
    const listed = new Set(Object.values(levels).flat().map(f => f.id));
    for (const feat of getFeats()) {
        if (feat.category !== 'class' || !feat.traits.includes('guardian')) continue;
        const id = foundrySlug(feat.name);
        if (listed.has(id)) continue;
        listed.add(id);
        (levels[feat.level] ??= []).push({ id, name: feat.name, nameIt: feat.nameIt || feat.name });
    }
    return levels;
}
