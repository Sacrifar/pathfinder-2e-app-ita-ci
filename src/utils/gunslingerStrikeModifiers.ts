import type { Character } from '../types';
import { getWeapons, type LoadedWeapon } from '../data/pf2e-loader';
import { getProgressionValue } from '../data/classAbilityProgressions';
import { hasAdvancedDeed, hasFakeOut, hasPairedShots, getGunslingerWay } from './gunslingerWay';
import { hasCoverFire, hasFleshWound, hasPistolerosChallenge } from './gunslingerSimpleFeats';
import { getOneShotOneKillDice } from './gunslingerDeeds';
import { getSlingerPrecision } from './gunslingerPrecision';
import { characterHasEffectiveFeatId } from './featIdMatch';
import { getWeaponSpecializationDamage } from './weaponSpecialization';
import { wieldedWeapons } from './wieldedWeapons';
import { activeEquipment } from './grantedItemsActive';
import type { OptionalRollModifier } from './situationalEffects';

const gunOrCrossbow = (w: LoadedWeapon) => w.group === 'firearm' || w.group === 'crossbow';

function tick(id: string, source: string, sourceIt: string, effect: Partial<OptionalRollModifier>): OptionalRollModifier {
    return { id: 'gunslinger:' + id, name: source, source, sourceIt, conditions: [], selectors: ['damage'],
        bonus: 0, bonusType: 'untyped', ...effect };
}

/** The player supplies the facts about the target, previous hit, loaded weapon and timing. */
export function gunslingerStrikeModifiers(c: Character, weapon: LoadedWeapon, rank: number): OptionalRollModifier[] {
    const out: OptionalRollModifier[] = [];
    if (hasPistolerosChallenge(c)) {
        for (const [skill, it] of [['Deception', 'Inganno'], ['Intimidation', 'Intimidazione']]) {
            const proficiency = c.skills.find(s => s.name.toLowerCase() === skill.toLowerCase())?.proficiency;
            const bonus = proficiency === 'legendary' ? 4 : proficiency === 'master' ? 3 : 2;
            if (out.some(m => m.bonus === bonus)) continue;
            out.push(tick('challenge:' + skill, `Pistolero's Challenge (${skill})`, `Sfida del Pistolero (${it})`, {
                bonus, bonusType: 'status', exclusiveGroup: 'gunslinger:challenge',
                reminderText: 'On success, only against your current challenger.',
                reminderTextIt: 'In caso di successo, solo contro l’avversario della sfida in corso.',
            }));
        }
        if (out.length === 1) {
            out[0].name = out[0].source = "Pistolero's Challenge";
            out[0].nameIt = 'Sfida del Pistolero';
            out[0].sourceIt = 'Sfida del Pistolero';
        }
    }
    if (!weapon.range) return out;
    const die = /^\d+(d\d+)/.exec(weapon.damage)?.[1];
    if (die && hasFleshWound(c)) {
        const spec = getWeaponSpecializationDamage(c, rank);
        out.push(tick('flesh-wound', 'Flesh Wound (failure only)', 'Ferita Superficiale (solo fallimento)', {
            dice: '1' + die + (spec ? '+' + spec : ''), fullOnMiss: true, onFailureOnly: true,
            name: 'Flesh Wound', nameIt: 'Ferita Superficiale',
        }));
    }
    if (die && hasAdvancedDeed(c) && getGunslingerWay(c)?.id === 'sniper') {
        out.push(tick('vital-shot', 'Vital Shot (off-guard)', 'Colpo Vitale (Impreparato)', { dice: '1' + die, weaponDie: true }));
        out.push(tick('vital-shot:bleed', 'Vital Shot', 'Colpo Vitale', {
            persistent: true, persistentDice: getOneShotOneKillDice(c.level), damageType: 'bleed',
        }));
    }
    if (!gunOrCrossbow(weapon)) return out;
    if (hasCoverFire(c)) out.push(tick('cover-fire', 'Cover Fire (target does not duck)', 'Fuoco di Copertura (il bersaglio non si abbassa)',
        { selectors: ['ranged-attack'], bonus: 1, bonusType: 'circumstance' }));
    if (hasFakeOut(c)) out.push(tick('fake-out', 'Fake Out (Aid)', 'Finta Ingannevole (Aiutare)', {
        selectors: ['ranged-attack'], bonus: 1, bonusType: 'circumstance',
        reminderText: 'Only if this weapon damaged the target since the start of your last turn.',
        reminderTextIt: 'Solo se hai danneggiato il bersaglio con quest’arma dall’inizio del tuo ultimo turno.',
    }));
    if (characterHasEffectiveFeatId(c, 'alchemical-shot')) {
        const ready = activeEquipment(c.equipment).filter(item =>
            (item.worn || item.wielded?.hands === 1) && (item.quantity ?? 1) > 0);
        const daily = c.crafting?.dailyItems?.filter(i => i.quantity > 0) ?? [];
        const ids = new Set([...ready, ...daily].map(i => i.id));
        for (const bomb of getWeapons()) {
            if (!ids.has(bomb.id) || bomb.group !== 'bomb' || !bomb.traits.includes('alchemical') || !bomb.damageType) continue;
            const dice = getProgressionValue<number>('alchemical-shot-bomb', Math.max(1, bomb.level)) + 'd6';
            const id = 'alchemical-shot:' + bomb.id;
            const en = `Alchemical Shot (${bomb.name})`;
            const it = `Colpo Alchemico (${bomb.nameIt || bomb.name})`;
            out.push(tick(id, en, it, {
                selectors: ['ranged-attack', 'damage'], sharedAcross: ['ranged-attack', 'damage'],
                setsDamageType: bomb.damageType, exclusiveGroup: 'gunslinger:alchemical-shot',
                reminderText: 'Consume one worn or held bomb. On a hit, roll the matching persistent damage. On failure you take 1d6 of that type and the weapon misfires.',
                reminderTextIt: 'Consuma una bomba indossata o in mano. Se colpisci, tira i danni persistenti della bomba scelta. Se fallisci, subisci 1d6 danni dello stesso tipo e l’arma si inceppa.',
            }));
            out.push(tick(id + ':persistent', en, it, { persistent: true, persistentDice: dice, damageType: bomb.damageType }));
        }
    }
    if (characterHasEffectiveFeatId(c, 'fulminating-shot')) {
        const n = getProgressionValue<number>('fulminating-shot', c.level);
        if (n) for (const diceType of ['acid', 'cold', 'electricity', 'fire']) {
            out.push(tick('fulminating-shot:' + diceType, 'Fulminating Shot', 'Colpo Fulminante', {
                diceType, dice: n + 'd6', exclusiveGroup: 'fulminating-shot',
                singleStrike: 'next-eligible', expiresAtTurnEnd: true, sharedAcross: ['attack', 'damage'],
                reminderText: 'Once per round, on the next attack before the end of your turn.',
                reminderTextIt: 'Una volta per round, al prossimo attacco prima della fine del turno.',
            }));
        }
    }
    if (hasPairedShots(c) && weapon.hands === 1) {
        const precision = getSlingerPrecision(c, weapon);
        const pair = wieldedWeapons(c, getWeapons()).filter(({ item, def }) =>
            item.wielded?.hands === 1 && def?.hands === 1 && gunOrCrossbow(def));
        if (precision && pair.length >= 2) out.push(tick('paired-shots', 'Paired Shots (precision on the other hit)', 'Colpi Abbinati (precisione sull’altro Colpo)', {
            ...(precision.dice ? { replacesDice: { dice: precision.dice, damageType: 'precision' } } : { bonus: -(precision.flat ?? 0) }),
            exclusiveGroup: 'paired-shots:omit-precision',
            reminderText: 'If both hit, combine both rolls before applying weaknesses and resistances once.',
            reminderTextIt: 'Se entrambi vanno a segno, somma i due tiri prima di applicare debolezze e resistenze una volta sola.',
        }));
    }
    return out;
}
