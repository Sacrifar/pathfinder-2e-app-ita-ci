/**
 * Ticks on the weapon card for feats whose action IS a Strike with extra damage that depends on the target or on a trigger
 * (the player arms the tick for that Strike; it is never always on). Foundry writes them as a toggleable RollOption + DamageDice, which the
 * situational panel cannot offer (persistent damage is no roll total; the dice count is the weapon's own), so they live here, per weapon.
 *
 *  - Cutthroat Grapple (Rogue 16, reaction): "Make a melee Strike against the triggering creature. On a hit, the creature takes a -4 circumstance
 *    penalty to its Escape attempt and 1d6 bleed damage." Persistent damage is taken at the end of the target's turns, so it is a reminder, not
 *    part of the total.
 *  - Aerial Piledriver (Wrestler, requirement: a grabbed / restrained creature): "Make an unarmed melee Strike against the creature you have
 *    grabbed or restrained. This Strike deals 1d6 additional damage per weapon damage die" (Foundry: DamageDice d6 x `@weapon.system.damage.dice`),
 *    with the outcome effects as reminders (prone on a success, lose the grip on a failure, fall prone on a critical failure).
 */
import type { Character } from '../types';
import type { OptionalRollModifier } from './situationalEffects';
import { grantedStrikeId, hasFeatNamed } from './grantedUnarmedStrikes';
import { strikeTraitTogglesSpentBy } from './strikeTraitToggles';
import { hasSurpriseAttack } from './initiativeSkill';
import { aerialPiledriverNotes, stasianSmashNotes } from './strikeOutcomeNotes';
import { listFeatDailyPicks } from './featDailyPicks';

interface StrikeTickWeapon {
    id?: string;
    name?: string;
    ruleSlug?: string;
    range?: number | null;
    category?: string;
    group?: string | null;
}

type OffGuardMaker = (id: string, name: string, nameIt: string, when: string, whenIt: string) => OptionalRollModifier;

/**
 * The feats whose EphemeralEffect makes the creatures that have not acted yet off-guard in the first round (Surprise Attack, Solo Dancer, Voice of Authority,
 * Eagle Knight Dedication, Callow May): the same tick on a Strike (`offGuard` of getStrikeActionTicks) and on a spell attack roll (getSpellOffGuardTicks).
 */
function getFirstRoundOffGuardTicks(character: Character, offGuard: OffGuardMaker): OptionalRollModifier[] {
    const notActed = (skill: string, skillIt: string) => ({ en: `First round of combat, if you rolled ${skill} for initiative: against a creature that has not acted yet`, it: `Primo round di combattimento, se hai tirato ${skillIt} per l'iniziativa: contro una creatura che non ha ancora agito` });
    const out: OptionalRollModifier[] = [];
    for (const [owns, id, name, nameIt, text] of [
        [hasSurpriseAttack(character), 'surprise-attack', 'Surprise Attack', 'Attacco Improvviso', notActed('Deception or Stealth', 'Inganno o Furtività')],
        // Solo Dancer rolls Performance for initiative (its own feat), the creatures that act after you are the ones off-guard: no skill to confirm
        [hasFeatNamed(character, 'Solo Dancer'), 'solo-dancer', 'Solo Dancer', 'Danzatore Solista', { en: 'First round of combat: against a creature that acts after you in the initiative order', it: 'Primo round di combattimento: contro una creatura che agisce dopo di te nell\'iniziativa' }],
        [hasFeatNamed(character, 'Voice of Authority'), 'voice-of-authority', 'Voice of Authority', 'Voce dell\'Autorità', notActed('Intimidation', 'Intimidazione')],
        [hasFeatNamed(character, 'Eagle Knight Dedication'), 'eagle-knight-dedication', 'Eagle Knight Dedication', 'Dedizione del Cavaliere Aquila', notActed('Diplomacy', 'Diplomazia')],
        [hasFeatNamed(character, 'Callow May'), 'callow-may', 'Callow May', 'Callow May', notActed('Deception', 'Inganno')],
    ] as const) {
        if (owns) out.push(offGuard(id, name, nameIt, text.en, text.it));
    }
    return out;
}

/** Same ids as the Strike ticks, so one tick per feat is armed at a time on a given roll */
const OFF_GUARD_TICK_IDS = ['opportune-opening', 'tumble-behind', 'we-are-one', 'tumble-behind-swashbuckler', 'surprise-attack', 'solo-dancer', 'voice-of-authority', 'eagle-knight-dedication', 'callow-may'].map(k => `strike-off-guard-${k}`);

/**
 * Spell attack rolls (EphemeralEffect Off-Guard with selector `spell-attack-roll`, lotto F3): the first-round feats make the target off-guard against spell attacks
 * too. As on a Strike the tick is the equivalent +2 on the attack roll, untyped, armed by the player when the situation holds; one at a time (`exclusiveWith`).
 */
export function getSpellOffGuardTicks(character: Character): OptionalRollModifier[] {
    const offGuard: OffGuardMaker = (id, name, nameIt, when, whenIt) => ({
        id: `spell-off-guard-${id}`, name, bonus: 2, bonusType: 'untyped', selectors: ['spell-attack'], conditions: [],
        exclusiveWith: OFF_GUARD_TICK_IDS.map(k => k.replace('strike-', 'spell-')).filter(other => other !== `spell-off-guard-${id}`),
        reminderText: `${when}: the target is off-guard (-2 AC) against this spell attack, shown as +2 to your attack roll; it does not stack with other off-guard`,
        reminderTextIt: `${whenIt}: il bersaglio è Impreparato (−2 alla CA) contro questo attacco con incantesimo, mostrato come +2 al tiro per colpire; non si cumula con altri Impreparato`,
        source: name, sourceIt: nameIt,
    });
    return getFirstRoundOffGuardTicks(character, offGuard);
}

export function getStrikeActionTicks(
    character: Character,
    weapon: StrikeTickWeapon,
    ctx: { ranged: boolean; weaponDice: number },
): OptionalRollModifier[] {
    const out: OptionalRollModifier[] = [];

    // Off-guard target against this Strike (Foundry: EphemeralEffect Off-Guard on the attack roll of the feat's own toggle). Off-guard is -2 to the
    // TARGET's AC, which the sheet does not hold: the tick is the equivalent +2 on the attack roll (same hit and critical thresholds), untyped so it
    // never competes with the attacker's own circumstance bonuses. The player arms it only when the situation holds (and not when the target is
    // already off-guard from another source: the condition does not stack).
    // The three are alternatives ("the target is off-guard" is one condition, not three): arming one switches the others off (exclusiveWith), or an
    // untyped +2 from each would add up to +4 or +6.
    const OFF_GUARD_IDS = OFF_GUARD_TICK_IDS;
    const offGuard = (id: string, name: string, nameIt: string, when: string, whenIt: string): OptionalRollModifier => ({
        id: `strike-off-guard-${id}`, name, bonus: 2, bonusType: 'untyped', selectors: ['attack'], conditions: [],
        exclusiveWith: OFF_GUARD_IDS.filter(other => other !== `strike-off-guard-${id}`),
        reminderText: `${when}: the target is off-guard (-2 AC) against this Strike, shown as +2 to your attack roll; it does not stack with other off-guard`,
        reminderTextIt: `${whenIt}: il bersaglio è Impreparato (−2 alla CA) contro questo Colpo, mostrato come +2 al tiro per colpire; non si cumula con altri Impreparato`,
        source: name, sourceIt: nameIt,
    });
    // Reaction: a melee Strike against the creature an ally just critically hit
    if (!ctx.ranged && hasFeatNamed(character, 'Opportune Opening')) {
        out.push(offGuard('opportune-opening', 'Opportune Opening', 'Apertura Opportuna', 'Against the creature your ally just critically hit', 'Contro la creatura che il tuo alleato ha appena colpito con un critico'));
    }
    // The next attack of the turn after a successful Tumble Through (Strike or not, melee or ranged)
    if (hasFeatNamed(character, 'Tumble Behind (Rogue)')) {
        out.push(offGuard('tumble-behind', 'Tumble Behind (Rogue)', 'Capriola alle Spalle (Canaglia)', 'Against the foe whose space you passed through, on your next attack this turn', 'Contro il nemico nel cui spazio sei passato, al prossimo attacco di questo turno'));
    }
    // The first Strike each round made while sharing a space with the united companion
    if (hasFeatNamed(character, 'We Are One')) {
        out.push(offGuard('we-are-one', 'We Are One', 'Siamo Uno', 'On the first Strike each round while you share a space with your united companion', 'Sul primo Colpo di ogni round mentre condividi lo spazio con il tuo compagno unito'));
    }
    // After a successful Tumble Through (Swashbuckler): the same as the Rogue's, the foe tumbled through is off-guard for the next attack of the turn
    if (hasFeatNamed(character, 'Tumble Behind (Swashbuckler)')) {
        out.push(offGuard('tumble-behind-swashbuckler', 'Tumble Behind (Swashbuckler)', 'Capriola alle Spalle (Spadaccino)', 'Against the foe you Tumbled Through, on your next attack this turn', 'Contro il nemico attraverso cui hai fatto la capriola, al prossimo attacco di questo turno'));
    }
    // First round of combat, after rolling initiative with the feat's skill: the creatures that have not acted yet (Callow May: those in the encounter that haven't
    // acted) are off-guard against you. The skill of the initiative is the player's to confirm: the tick is armed only when the situation holds
    // Surprise Attack is also the Rogue's class feature and the Rogue Dedication's (not a feat entry): the same condition the initiative skills use (initiativeSkill.ts)
    out.push(...getFirstRoundOffGuardTicks(character, offGuard));

    // Slay (Avenger 12, requirement: the target is Doomed 2 or more): "Make a Strike against the target. If you hit, the target takes 4d6 extra
    // precision damage with a basic Fortitude save against your class DC. If the target critically fails, they die (incapacitation)". The extra
    // damage is rolled with a save, apart from the Strike, so it is a reminder and never part of the Strike's total.
    if (hasFeatNamed(character, 'slay')) { // (hasFeatNamed slugifies: the slug form is what the slug audit expects)
        out.push({
            id: 'strike-slay', name: 'Slay', bonus: 0, bonusType: 'untyped', selectors: ['damage'], conditions: [],
            degreeNote: 'Target Doomed 2 or more. On a hit: 4d6 extra precision damage with a basic Fortitude save against your class DC (not part of this roll\'s total); on a critical failure the target dies (incapacitation)',
            degreeNoteIt: 'Bersaglio con Condannato 2 o più. Se colpisci: 4d6 danni extra di precisione con un tiro salvezza base su Tempra contro la tua CD di classe (non fanno parte del totale di questo tiro); con un fallimento critico il bersaglio muore (incapacitazione)',
            source: 'Slay', sourceIt: 'Trucidare',
        });
    }
    // Feverish Enzymes (Ghoul 6): "Strike with your claw or jaws. This attack deals void damage instead of its normal type (the toggle: strikeTraitToggles.ts +
    // grantedStrikeAlterations.ts); on a hit, the target halves any healing it receives until the start of your next turn. The target or an adjacent ally can
    // spend two Interact actions to squeeze the enzymes from the wound and remove the effect. If you are satiated, when you hit you can choose to end your
    // satiation and boost your enzymes, increasing the duration to 1 minute." Effects on the target: a reminder, shown only while the toggle is on (the
    // Strike is a claw or jaws); the satiation boost stays the player's choice (nothing ends the satiation by itself).
    if (strikeTraitTogglesSpentBy(character, weapon).includes('feverish-enzymes')) {
        out.push({
            id: 'strike-feverish-enzymes', name: 'Feverish Enzymes', bonus: 0, bonusType: 'untyped', selectors: ['damage'], conditions: [],
            degreeNote: 'On a hit: the target halves any healing it receives until the start of your next turn (the target or an adjacent ally can spend two Interact actions to squeeze the enzymes out and end it). If you are satiated, when you hit you can end your satiation to boost the enzymes: the duration becomes 1 minute',
            degreeNoteIt: 'Se colpisci: il bersaglio dimezza le cure che riceve fino all\'inizio del tuo prossimo turno (il bersaglio o un alleato adiacente può spendere due azioni di Interagire per spremere via gli enzimi e farlo terminare). Se sei sazio, quando colpisci puoi terminare la sazietà per potenziare gli enzimi: la durata diventa 1 minuto',
            source: 'Feverish Enzymes', sourceIt: 'Enzimi Febbrili',
        });
    }
    // Goring Charge (Minotaur 9): "Stride twice, then make a horns Strike. If you moved at least 20 feet from your starting position, your horns
    // Strike also deals 1d6 persistent bleed damage." Only the Minotaur's horns (the Strike its ancestry feature gives), not another source's horns.
    // The distance is the player's declaration, written in the source (the button has no checkbox and its title does not open on touch);
    // persistent damage is taken at the end of the target's turns, so it is a roll of its own, never part of the total.
    if (!ctx.ranged && weapon.id === grantedStrikeId('horns-minotaur', 'horns') && hasFeatNamed(character, 'goring-charge')) {
        out.push({
            id: 'strike-goring-charge', name: 'Goring Charge', bonus: 0, bonusType: 'untyped', selectors: ['damage'], conditions: [],
            source: 'Goring Charge (moved 20+ feet)', sourceIt: 'Incornata in Carica (mosso di almeno 6 m)',
            persistentRoll: { base: '1d6', multiplies: true, damageType: 'bleed', criticalOnly: false, nonCriticalOnly: false },
        });
    }
    // Discerning Strike with Thorough Reports (Pathfinder Agent): "you also deal 1 point of persistent bleed damage" on the Strike that hits
    if (hasFeatNamed(character, 'Discerning Strike') && listFeatDailyPicks(character).some(p => p.flag === 'discerningStrike' && p.value === 'thorough-reports')) {
        out.push({
            id: 'strike-discerning-bleed', name: 'Discerning Strike', bonus: 0, bonusType: 'untyped', selectors: ['damage'], conditions: [],
            source: 'Discerning Strike', sourceIt: 'Colpo Perspicace',
            persistentRoll: { base: '1', multiplies: true, damageType: 'bleed', criticalOnly: false, nonCriticalOnly: false },
        });
    }
    // Stasian Smash (Sterling Dynamo 8; Foundry: toggleable RollOption + DamageDice on `sterling-dynamo-damage`, which the situational panel does not offer as
    // it is tied to one Strike): "Make a dynamo Strike. On a success, the Strike deals an additional 1d12 electricity damage to the target (2d12 at 18th level),
    // as well as 1d4 (2d4) electricity damage to up to two other foes within 10 feet. If you critically fail your dynamo Strike, you take 1d12 electricity damage.
    // This counts as two attacks for the multiple attack penalty. Reduce the operational time of your dynamo by 1 hour." The target's extra dice are real dice on
    // the Strike; the sparks (other foes), the damage to yourself, the two attacks and the operational time are reminders. Only on the dynamo Strike.
    if (!ctx.ranged && weapon.id === grantedStrikeId('sterling-dynamo-dedication', 'sterling-dynamo') && hasFeatNamed(character, 'stasian-smash')) {
        const high = character.level >= 18;
        out.push({
            id: 'strike-stasian-smash', name: 'Stasian Smash', bonus: 0, dice: high ? '2d12' : '1d12', diceType: 'electricity', bonusType: 'untyped', selectors: ['damage'], conditions: [],
            reminderText: `On a success: +${high ? '2d12' : '1d12'} electricity damage to the target and ${high ? '2d4' : '1d4'} electricity damage to up to two other foes within 10 feet (not part of this roll's total). If you critically fail the Strike you take 1d12 electricity damage. This counts as two attacks for your multiple attack penalty; reduce the operational time of your dynamo by 1 hour`,
            reminderTextIt: `Con un successo: +${high ? '2d12' : '1d12'} danni da elettricità al bersaglio e ${high ? '2d4' : '1d4'} danni da elettricità a un massimo di due altri nemici entro 3 m (non fanno parte del totale di questo tiro). Se fallisci il Colpo in modo critico subisci 1d12 danni da elettricità. Conta come due attacchi per la penalità per attacchi multipli; riduci di 1 ora il tempo operativo della dinamo`,
            source: 'Stasian Smash', sourceIt: 'Schianto Stasiano', outcomeNotes: stasianSmashNotes(),
        });
    }
    // Execution (Gray Gardener 14, requirement: you have condemned a foe with Harsh Judgment): "Make a melee Strike against your condemned foe. If
    // you hit, your condemned foe takes 8d6 extra precision damage with a basic Fortitude save against your class DC or spell DC, whichever is
    // higher. If the condemned foe is reduced to 0 Hit Points by the execution and requires a head to live, they die ... temporarily immune to
    // your Execution for 1 day." The sheet has no condemned-foe state (Harsh Judgment is not a library effect or a toggle): the requirement is the
    // player's declaration when arming the tick, and the extra damage has its own save, so it is a reminder, never part of the Strike's total.
    if (!ctx.ranged && hasFeatNamed(character, 'execution')) {
        out.push({
            id: 'strike-execution', name: 'Execution', bonus: 0, bonusType: 'untyped', selectors: ['damage'], conditions: [],
            degreeNote: 'Only against your condemned foe (Harsh Judgment). On a hit: 8d6 extra precision damage with a basic Fortitude save against your class DC or spell DC, whichever is higher (not part of this roll\'s total). If it is reduced to 0 Hit Points by the execution and requires a head to live, it dies (a creature with several heads usually dies only if you sever its last head); it is then temporarily immune to your Execution for 1 day',
            degreeNoteIt: 'Solo contro il tuo bersaglio condannato (Giudizio Severo). Se colpisci: 8d6 danni extra di precisione con un tiro salvezza base su Tempra contro la tua CD di classe o degli incantesimi, la più alta (non fanno parte del totale di questo tiro). Se l\'esecuzione lo porta a 0 Punti Ferita e ha bisogno della testa per vivere, muore (una creatura con più teste di solito muore solo se le recidi l\'ultima); poi è temporaneamente immune alla tua Esecuzione per 1 giorno',
            source: 'Execution', sourceIt: 'Esecuzione',
        });
    }
    // Staggering Fire (Archer 6): "Make a ranged Strike with a weapon in the bow or crossbow weapon group. On a hit, the target takes a -5-foot
    // circumstance penalty to its Speed until the end of its turn, or a -10-foot circumstance penalty on a critical hit." A penalty on the target.
    if (ctx.ranged && /^(bow|crossbow)$/i.test(String(weapon.group ?? '')) && hasFeatNamed(character, 'Staggering Fire')) {
        out.push({
            id: 'strike-staggering-fire', name: 'Staggering Fire', bonus: 0, bonusType: 'untyped', selectors: ['damage'], conditions: [],
            degreeNote: 'On a hit: the target takes a -5-foot circumstance penalty to its Speed until the end of its turn (-10-foot on a critical hit)',
            degreeNoteIt: 'Se colpisci: il bersaglio subisce una penalità di circostanza di -1,5 m alla Velocità fino alla fine del suo turno (-3 m con un colpo critico)',
            source: 'Staggering Fire', sourceIt: 'Fuoco Stordente',
        });
    }

    if (ctx.ranged) return out;

    if (hasFeatNamed(character, 'Cutthroat Grapple')) {
        out.push({
            id: 'strike-cutthroat-grapple', name: 'Cutthroat Grapple', bonus: 0, bonusType: 'untyped', selectors: ['damage'], conditions: [],
            degreeNote: 'On a hit: +1d6 persistent bleed damage (2d6 on a critical hit), taken at the end of the target\'s turns (not part of this roll\'s total), and the creature takes a -4 circumstance penalty to its Escape attempt',
            degreeNoteIt: 'Se colpisci: +1d6 danni persistenti da sanguinamento (2d6 con un colpo critico), subiti a fine turno del bersaglio (non fanno parte del totale di questo tiro), e la creatura subisce una penalità di circostanza di -4 al suo tentativo di Sfuggire',
            source: 'Cutthroat Grapple', sourceIt: 'Lotta alla Gola',
        });
        out.push({
            id: 'strike-cutthroat-grapple-bleed', name: 'Cutthroat Grapple (bleed)', bonus: 0, bonusType: 'untyped', selectors: ['damage'], conditions: [],
            source: 'Cutthroat Grapple', sourceIt: 'Lotta alla Gola',
            persistentRoll: { base: '1d6', multiplies: true, damageType: 'bleed', criticalOnly: false, nonCriticalOnly: false },
        });
    }

    if (weapon.category === 'unarmed' && hasFeatNamed(character, 'Aerial Piledriver') && ctx.weaponDice > 0) {
        out.push({
            id: 'strike-aerial-piledriver', name: 'Aerial Piledriver', bonus: 0, dice: `${ctx.weaponDice}d6`, bonusType: 'untyped', selectors: ['damage'], conditions: [],
            reminderText: 'Only against a creature you have grabbed or restrained: on a success the target lands prone; on a failure you lose your grip; on a critical failure you also fall prone',
            reminderTextIt: 'Solo contro una creatura che hai Afferrato o Trattenuto: con un successo il bersaglio cade Prono; con un fallimento perdi la presa; con un fallimento critico cadi anche tu Prono',
            source: 'Aerial Piledriver', sourceIt: 'Schianto Aereo', outcomeNotes: aerialPiledriverNotes(),
        });
    }
    return out;
}
