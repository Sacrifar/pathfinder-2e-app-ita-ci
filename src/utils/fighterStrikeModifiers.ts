/**
 * Modificatori opzionali sui danni del Colpo per i talenti del Guerriero che dipendono da situazione al tavolo:
 * Advantageous Assault (bersaglio Afferrato/Prono/Trattenuto), Fearsome Brute (bersaglio Spaventato),
 * Dual-Handed Assault (arma con tratto two-hand). La scheda non traccia bersagli: il giocatore spunta il
 * modificatore quando la situazione vale (come per gli altri effetti situazionali).
 */

import type { Character } from '../types/character';
import type { WeaponRunes } from '../types';
import type { LoadedWeapon } from '../data/pf2e-loader';
import type { OptionalRollModifier } from './situationalEffects';
import { getFeats } from '../data';
import { getStrikingDice, isRangedWeapon } from './pf2e-math';
import { countStrikeRuleDice } from './strikeRuleDice';
import { isStanceActive } from './fighterStanceSystem';
import { calculateClassDCWithConditions } from './classProficiency';
import { viewForClass } from './classFeatureOf';
import { formatDistance } from './formatDistance';
import { getStrikeReach } from './strikeReach';
import { getEffectiveFeats } from './featSlotUsage';
import { brutalFinishNotes } from './strikeOutcomeNotes';

function hasFeatSlug(character: Character, slug: string): boolean {
    const raw = getFeats().find(f => f.id === slug)?.rawId;
    return getEffectiveFeats(character).some(f => f.featId === slug || (!!raw && f.featId === raw));
}

/** Numero di dadi di danno dell'arma (base + rune di Striking / bonus ABP). */
export function getWeaponDamageDiceCount(character: Character, weapon: Pick<LoadedWeapon, 'damage'> & { id?: string }, runes?: WeaponRunes): number {
    return countStrikeRuleDice(weapon, getStrikingDice(character, weapon, runes?.strikingRune));
}

function isMaster(character: Character, skill: string): boolean {
    const p = character.skills?.find(s => s.name?.toLowerCase() === skill)?.proficiency;
    return p === 'master' || p === 'legendary';
}

/** Non-Strike optional modifiers: Disarming Stance gives +1 circumstance to Athletics checks to Disarm (the player ticks it on the roll). */
export function getFighterRollModifiers(character: Character): OptionalRollModifier[] {
    if (!isStanceActive(character, 'disarming-stance')) return [];
    return [{
        id: 'fighter:disarming-stance', name: 'Disarming Stance', bonus: 1, bonusType: 'circumstance',
        selectors: ['skill-athletics'], conditions: ['action:disarm'], source: 'Disarming Stance',
    }];
}

/**
 * `weapon.damage` is the weapon's damage with the die it rolls in the Strike's grip: the extra weapon damage dice (Vicious Swing, Brutal Finish) are
 * dice of THAT die. The caller gives the weapon already so (`getGripWeaponDamage`, weaponOptionalModifiers.ts); a weapon with the raw catalogue die
 * gets the raw die.
 */
export function getFighterStrikeModifiers(
    character: Character, weapon: Pick<LoadedWeapon, 'damage' | 'traits' | 'range'> & { category?: string }, runes?: WeaponRunes,
    /** `hands`: the grip of this Strike (Dual-Handed Assault is for a weapon held in ONE hand); `catalogDamage`: the weapon's damage as the catalogue gives it, before Deadly Simplicity or an innovation */
    opts: { hands?: 1 | 2; catalogDamage?: string; damageDice?: number } = {},
): OptionalRollModifier[] {
    const out: OptionalRollModifier[] = [];
    const dice = opts.damageDice ?? getWeaponDamageDiceCount(character, weapon, runes);

    if (hasFeatSlug(character, 'advantageous-assault') && dice > 0) {
        for (const hands of [1, 2]) {
            out.push({
                id: `fighter:advantageous-assault:${hands}`,
                name: `Advantageous Assault (${hands}H)`,
                bonus: dice + (hands === 2 ? 2 : 0),
                bonusType: 'circumstance',
                selectors: ['damage'],
                conditions: [],
                source: 'Advantageous Assault',
            });
        }
    }

    if (hasFeatSlug(character, 'fearsome-brute')) {
        const mult = isMaster(character, 'intimidation') ? 3 : 2;
        for (const value of [1, 2, 3, 4]) {
            out.push({
                id: `fighter:fearsome-brute:${value}`,
                name: `Fearsome Brute (${value})`,
                bonus: mult * value,
                bonusType: 'circumstance',
                selectors: ['damage'],
                conditions: ['target:condition:frightened'],
                source: 'Fearsome Brute',
            });
        }
    }

    // Triple Shot e Multishot Stance correggono la penalita' di Double Shot (-2 base, applicata dal suo toggle):
    // sono differenze da spuntare insieme a Double Shot (tre Colpi: -4 in totale; Multishot Stance: -1, con tre Colpi -2).
    if (isRangedWeapon(weapon)) {
        const triple = hasFeatSlug(character, 'triple-shot');
        const multishot = isStanceActive(character, 'multishot-stance');
        const base = { bonusType: 'untyped', selectors: ['ranged-attack'], conditions: [] as string[] };
        if (triple) out.push({ ...base, id: 'fighter:triple-shot', name: 'Triple Shot (3 Strikes)', bonus: -2, source: 'Triple Shot' });
        if (multishot) {
            out.push({ ...base, id: 'fighter:multishot-stance:2', name: 'Multishot Stance (2 Strikes)', bonus: 1, source: 'Multishot Stance' });
            if (triple) out.push({ ...base, id: 'fighter:multishot-stance:3', name: 'Multishot Stance (3 Strikes)', bonus: 2, source: 'Multishot Stance' });
        }
    }

    // Point Blank Stance: +2 circostanziale ai danni con armi a distanza senza volley, entro il primo incremento di gittata
    const isVolley = (weapon.traits || []).some(t => /^volley/i.test(String(t)));
    if (isStanceActive(character, 'point-blank-stance') && isRangedWeapon(weapon) && !isVolley) {
        out.push({
            id: 'fighter:point-blank-stance',
            name: 'Point Blank Stance',
            bonus: 2,
            bonusType: 'circumstance',
            selectors: ['damage'],
            // «on attacks against targets within the weapon's first range increment»: the window reads it from the range increment the player chose
            conditions: ['target:range-increment:1'],
            source: 'Point Blank Stance',
        });
    }

    const melee = !isRangedWeapon(weapon);
    // Vicious Swing and Brutal Finish: dice of the die in the grip of the Strike (the sheet's grip is the player's declaration: Brutal Finish
    // requires two hands, which the player sets, so the extra die matches the base damage die shown)
    const dieMatch = String(weapon.damage || '').match(/^\d+(d\d+)/);
    const level = character.level || 1;

    // Vicious Swing: melee Strike, counts as two attacks for the MAP; extra weapon dice on a hit (1 / 2 from 10 / 3 from 18)
    if (hasFeatSlug(character, 'vicious-swing') && melee && dieMatch) {
        const n = level >= 18 ? 3 : level >= 10 ? 2 : 1;
        out.push({
            id: 'fighter:vicious-swing', name: 'Vicious Swing (counts as 2 attacks for MAP)', bonus: 0, dice: `${n}${dieMatch[1]}`, weaponDie: true,
            bonusType: 'untyped', selectors: ['damage'], conditions: [], source: 'Vicious Swing',
        });
    }
    // Brutal Finish: melee weapon in two hands, the turn ends; extra weapon dice (2 from 18); on a failure one die (two from 18) of damage
    if (hasFeatSlug(character, 'brutal-finish') && melee && dieMatch) {
        const n = level >= 18 ? 2 : 1;
        out.push({
            id: 'fighter:brutal-finish', name: `Brutal Finish (two hands, ends your turn; on a failure ${n}${dieMatch[1]} damage)`,
            nameIt: `Assalto Brutale (a due mani, termina il tuo turno; con un fallimento ${n}${dieMatch[1]} danni)`, bonus: 0, dice: `${n}${dieMatch[1]}`, weaponDie: true,
            bonusType: 'untyped', selectors: ['damage'], conditions: [], source: 'Brutal Finish', sourceIt: 'Assalto Brutale',
            // The failure effect is read under the outcome of the attack roll (the tick is armed for this Strike: its notes ride with it)
            outcomeNotes: brutalFinishNotes(`${n}${dieMatch[1]}`), failureDice: true,
        });
    }
    // Savage Critical (natural 19 with a legendary weapon: success -> critical success) is no longer a note here: its Foundry rule is a static rule
    // of the weapon (`when.natural = 19`, legendary weapons only: situationalEffects.ts `weaponDegree`, weaponOptionalModifiers.ts `getWeaponDegreeStatics`),
    // with no tick: the outcome against the typed AC and the critical flag on the die both read it
    // Agile Grace (-3/-6 MAP with agile weapons) is not a tick: it always applies, see strikeMap.getPassiveMapStep

    // Disarming Twist while in Disarming Stance: +1 circumstance to the attack roll (one-handed melee Strike)
    if (hasFeatSlug(character, 'disarming-twist') && melee && isStanceActive(character, 'disarming-stance')) {
        out.push({
            id: 'fighter:disarming-twist', name: 'Disarming Twist (Disarming Stance)', bonus: 1, bonusType: 'circumstance',
            selectors: ['attack'], conditions: [], source: 'Disarming Twist',
        });
    }

    const traits = (weapon.traits || []).map(t => String(t).toLowerCase());
    // Lunge changes only this Strike, starting from the same reach the weapon card shows.
    if (hasFeatSlug(character, 'lunge') && melee) {
        const reach = (getStrikeReach(character, weapon, traits) ?? 0) + 5;
        out.push({
            id: 'fighter:lunge', name: 'Lunge', bonus: 0, bonusType: 'untyped', selectors: ['attack'], conditions: [], source: 'Lunge',
            degreeNote: `reach ${reach} ft for this Strike`, degreeNoteIt: `portata ${formatDistance(reach, 'it')} per questo Colpo`,
        });
    }
    // Dazing Blow: melee Strike against a creature you have grabbed; bludgeoning damage, Fortitude save against the class DC on a hit (incapacitation)
    if (hasFeatSlug(character, 'dazing-blow') && melee) {
        // the Fighter's class DC, also when the Fighter is the Dual Class second class (classFeatureOf.ts)
        const dc = calculateClassDCWithConditions(viewForClass(character, 'Fighter'), ['str', 'dex'])?.value;
        const dcText = dc !== undefined ? `DC ${dc}` : 'class DC';
        const dcTextIt = dc !== undefined ? `CD ${dc}` : 'CD di classe';
        out.push({
            // armed from the attack roll through the damage roll (it is the same Strike), which takes its damage type from it: «bludgeoning damage» (setsDamageType)
            id: 'fighter:dazing-blow', name: 'Dazing Blow', bonus: 0, bonusType: 'untyped', selectors: ['attack', 'damage'], sharedAcross: ['attack', 'damage'], setsDamageType: 'bludgeoning', conditions: [], source: 'Dazing Blow',
            degreeNote: `grabbed target, bludgeoning damage; on a hit Fortitude ${dcText} (incapacitation): crit success unaffected, success Stunned 1, failure Stunned 2, crit failure Stunned 3`,
            degreeNoteIt: `bersaglio Afferrato, danni contundenti; se colpisci Tempra ${dcTextIt} (incapacitazione): successo critico nessun effetto, successo Stordito 1, fallimento Stordito 2, fallimento critico Stordito 3`,
        });
    }
    // Overwhelming Blow: melee Strike that counts as three attacks for the MAP; a hit is a critical hit and the weapon gains deadly d12
    if (hasFeatSlug(character, 'overwhelming-blow') && melee) {
        out.push({
            id: 'fighter:overwhelming-blow', name: 'Overwhelming Blow', bonus: 0, bonusType: 'untyped', selectors: ['attack'], conditions: [], source: 'Overwhelming Blow',
            degreeNote: 'counts as 3 attacks for MAP; a hit is a critical hit; then Stunned 1 and off-guard until your next turn',
            degreeNoteIt: 'conta come 3 attacchi per la PAM; se colpisci è un colpo critico; poi Stordito 1 e Impreparato fino al tuo prossimo turno',
        });
        const deadly = traits.find(t => /^deadly-d\d+$/.test(t));
        const n = dice >= 4 ? 3 : dice >= 3 ? 2 : 1;
        out.push({
            id: 'fighter:overwhelming-blow-deadly', name: `Overwhelming Blow (deadly d12 on a critical${deadly ? `, replaces ${deadly.replace('deadly-', '')}: do not tick the weapon's own deadly` : ''})`,
            bonus: 0, dice: `${n}d12`, critical: true, bonusType: 'untyped', selectors: ['damage'], conditions: [], source: 'Overwhelming Blow',
        });
    }

    // Dual-Handed Assault: ONE tick of the Strike, for this attack only (consumed by the damage roll). «Make a Strike with the required weapon [a one-handed MELEE weapon in one hand]. If the
    // weapon doesn't normally have the two-hand trait, increase its weapon damage die by one step for this attack. If the weapon has the two-hand trait, you gain the benefit of that trait
    // and a circumstance bonus to damage equal to the weapon's number of damage dice.» The die change is read by the damage roll (`dieChange`, optionalRollStore.ts); an increase never
    // comes on top of one the weapon already has (Deadly Simplicity, an innovation: «You can't increase your weapon damage die size more than once», Player Core).
    const twoHandTrait = (weapon.traits || []).map(t => /^two-hand-(d\d+)$/i.exec(String(t))?.[1]?.toLowerCase()).find((d): d is string => !!d);
    // «a one-handed melee WEAPON»: the Fist and the other unarmed Strikes are no weapon held in a hand (`item:hands-held:1`)
    const unarmed = String((weapon as { category?: string }).category ?? '').toLowerCase() === 'unarmed' || (weapon.traits || []).some(t => String(t).toLowerCase() === 'unarmed');
    if (hasFeatSlug(character, 'dual-handed-assault') && melee && !unarmed && (opts.hands ?? 1) === 1) {
        const dieIndex = (damage: string | undefined): number => ['d4', 'd6', 'd8', 'd10', 'd12'].indexOf(/^\d+(d\d+)/.exec(damage ?? '')?.[1] ?? '');
        const alreadyIncreased = opts.catalogDamage !== undefined && dieIndex(weapon.damage) > dieIndex(opts.catalogDamage);
        const tick: OptionalRollModifier = {
            id: 'fighter:dual-handed-assault', name: 'Dual-Handed Assault', bonus: 0, bonusType: 'untyped', selectors: ['damage'], conditions: [], source: 'Dual-Handed Assault',
            sourceIt: 'Assalto a Due Mani',
        };
        if (twoHandTrait) out.push({ ...tick, ...(dice > 0 ? { bonus: dice, bonusType: 'circumstance' } : {}), dieChange: { size: twoHandTrait } });
        else if (!alreadyIncreased) out.push({ ...tick, dieChange: { step: 1 } });
    }
    return out;
}
