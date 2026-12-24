/**
 * Outcome notes of a Strike (Foundry `Note` rules on the attack roll that name an outcome: a failure effect, a critical failure effect, a hit effect the sheet
 * does not roll). Phase 2 of the outcome notes (phase 1: the three finishers of the Swashbuckler, swashbucklerStrike.ts). Every note is a presentation rule:
 * the text is shown under the outcome of the roll (RollOutcome), with the source named after it, so a text never starts with the feature's name.
 *
 * This file holds only the TEXTS (a leaf module: the places that make the ticks import it). Where the notes are attached:
 *  - on a tick that already exists (Brutal Finish, Stasian Smash, Aerial Piledriver, Twirling Throw, Certain Stratagem, Final Shot): the builders are called
 *    where the tick is made (`attachOutcomeNotes` for Final Shot, which Foundry builds from the feat's own rules);
 *  - on a tick of its own, armed for the Strike, and always-on notes of a Strike: strikeOutcomeTicks.ts.
 */
import type { OptionalRollModifier, OutcomeNote } from './situationalEffects';

/** A note with the source it comes from, as a roll carries it (`CheckRollDegree.notes`, `WeaponRollData.outcomeNotes`) */
export type SourcedOutcomeNote = OutcomeNote & { source: string; sourceIt?: string };

const note = (outcomes: OutcomeNote['outcomes'], text: string, textIt: string): OutcomeNote => ({ outcomes, text, textIt });

// ---------- notes of ticks that already exist ----------

/** Brutal Finish (Fighter 12): on a failure one weapon damage die (two from level 18); `dice` is the tick's own dice (the die of the grip) */
export const brutalFinishNotes = (dice: string): OutcomeNote[] => [note(['failure'],
    `You deal ${dice} damage (only the weapon's damage dice); your turn then ends`,
    `Infliggi ${dice} danni (solo i dadi di danno dell'arma); poi il tuo turno termina`)];

/** Stasian Smash (Sterling Dynamo): the critical failure hurts the user; the Strike counts as two attacks */
export const stasianSmashNotes = (): OutcomeNote[] => [note(['criticalFailure'],
    'You take 1d12 electricity damage. The Strike counts as two attacks for your multiple attack penalty',
    'Subisci 1d12 danni da elettricità. Il Colpo conta come due attacchi per la penalità per attacchi multipli')];

/** Aerial Piledriver (Wrestler): losing the grip */
export const aerialPiledriverNotes = (): OutcomeNote[] => [
    note(['failure'], 'You lose your grip: the target is no longer Grabbed or Restrained by you', 'Perdi la presa: il bersaglio non è più Afferrato né Trattenuto da te'),
    note(['criticalFailure'], 'You lose your grip and your balance: you fall Prone and the target is no longer Grabbed or Restrained by you',
        'Perdi la presa e l\'equilibrio: cadi Prono e il bersaglio non è più Afferrato né Trattenuto da te'),
];

/** Twirling Throw (Swashbuckler 4): the weapon returns on every outcome but a critical failure (the note says only what is easy to forget) */
export const twirlingThrowNotes = (): OutcomeNote[] => [note(['criticalFailure'],
    'The weapon does not return to your hand', 'L\'arma non torna nella tua mano')];

/** Certain Stratagem (Investigator 2): on a miss half the Strategic Strike dice; `dice` is the tick's own dice (Nd6) */
export const certainStratagemNotes = (dice: string): OutcomeNote[] => [{
    ...note(['failure', 'criticalFailure'],
        `You deal half your Strategic Strike damage (${dice} halved), of the weapon's damage type`,
        `Infliggi metà del danno del Colpo Strategico (${dice} dimezzati), del tipo di danno dell'arma`),
    source: 'Certain Stratagem', sourceIt: 'Stratagemma Certo',
}];

/** Final Shot (Gunslinger 18): the firearm misfires on a miss; the Off-Guard and Stunned 1 come whatever the roll (every outcome, as Foundry's notes do) */
export const finalShotNotes = (): OutcomeNote[] => [
    note(['failure', 'criticalFailure'], 'The firearm misfires', 'L\'arma da fuoco si inceppa'),
    note(['criticalSuccess', 'success', 'failure', 'criticalFailure'], 'Whatever the roll, you are Off-Guard until the start of your next turn and Stunned 1',
        'Qualunque sia il tiro, sei Impreparato fino all\'inizio del tuo prossimo turno e Stordito 1'),
];

/** Revitalizing Finisher (Swashbuckler 16): temporary Hit Points of half the level, to the allies too on a hit */
export const revitalizingFinisherNotes = (hp: number): OutcomeNote[] => [
    note(['failure'], `You gain ${hp} temporary Hit Points (half your level)`, `Ottieni ${hp} punti ferita temporanei (metà del tuo livello)`),
    note(['success', 'criticalSuccess'], `You and all allies within 30 feet gain ${hp} temporary Hit Points (half your level)`,
        `Tu e tutti gli alleati entro 9 m ottenete ${hp} punti ferita temporanei (metà del tuo livello)`),
];

// ---------- ticks of their own ----------

export const looseCannonNotes = (): OutcomeNote[] => [
    note(['failure'], 'The firearm misfires, but without the other critical failure effects', 'L\'arma da fuoco si inceppa, ma non causa gli altri effetti di fallimento critico'),
    note(['criticalFailure'], 'The firearm misfires and explodes: it becomes Broken and deals its normal weapon damage (runes included) to all creatures in a 20-foot burst centered on it, basic Reflex save against your class DC',
        'L\'arma da fuoco si inceppa ed esplode: diventa Rotta e infligge il suo normale danno dell\'arma (rune comprese) a tutte le creature in un\'esplosione di 6 m centrata su di essa; tiro salvezza base su Riflessi contro la tua CD di classe'),
];

export const fiveGodsRamNotes = (): OutcomeNote[] => [note(['failure', 'criticalFailure'],
    'If a Strike fails, or you cannot complete all the actions, you become Stunned 1',
    'Se un Colpo fallisce, o non riesci a completare tutte le azioni, diventi Stordito 1')];

export const implementsInterruptionNotes = (): OutcomeNote[] => [note(['failure'],
    'Your Strike misses, but you deal 1 damage of the weapon\'s normal type (the target\'s weakness applies)',
    'Il Colpo fallisce ma infliggi comunque 1 danno del tipo normale dell\'arma (si applica anche la debolezza del bersaglio)')];

/** Energizing Lattice (armor): on a failure that is not a critical one the target still takes half the force damage (6d6 halved) */
export const energizingLatticeNotes = (): OutcomeNote[] => [note(['failure'],
    'The target still takes half the force damage (6d6 halved), because the Strike did not critically fail',
    'Il bersaglio subisce comunque metà del danno da forza (6d6 dimezzati), perché il Colpo non è un fallimento critico')];

/**
 * Blink Charge (spell, rank 5, heightened +2: +1d8): on a failure the Strike deals no damage but the target takes force damage; on a critical failure it is you.
 * The rank the spell is cast at is not known when the Strike is rolled: the text gives the dice at rank 5 and the heightening.
 */
export const blinkChargeNotes = (): OutcomeNote[] => [
    note(['failure'], 'The Strike deals no damage, but the target takes 1d8 force damage (+1d8 per 2 ranks above 5th)',
        'Il Colpo non infligge danni, ma il bersaglio subisce 1d8 danni da forza (+1d8 ogni 2 gradi oltre il 5°)'),
    note(['criticalFailure'], 'The Strike deals no damage, and you take 1d8 force damage (+1d8 per 2 ranks above 5th)',
        'Il Colpo non infligge danni e subisci 1d8 danni da forza (+1d8 ogni 2 gradi oltre il 5°)'),
];

export interface MeteorShotVariant { id: string; name: string; nameIt: string; dice: string; metres: string; feet: number; dc: number }
export const METEOR_SHOTS: MeteorShotVariant[] = [
    { id: '2Rnw5hTlMd0YSozb', name: 'Meteor Shot', nameIt: 'Proiettile Meteorico', dice: '3d6', metres: '1,5', feet: 5, dc: 23 }, // meteor-shot
    { id: 'ENrhapQe2Gw8HdwR', name: 'Meteor Shot (Greater)', nameIt: 'Proiettile Meteorico (Superiore)', dice: '6d6', metres: '3', feet: 10, dc: 29 }, // meteor-shot-greater
    { id: 'mPta1oQq0IWp5uE3', name: 'Meteor Shot (Major)', nameIt: 'Proiettile Meteorico (Maggiore)', dice: '9d6', metres: '6', feet: 20, dc: 37 }, // meteor-shot-major
];

/** Meteor Shot (an activated round): the area damage on every outcome but a critical failure, the misfire on a critical failure */
export const meteorShotNotes = (v: MeteorShotVariant): OutcomeNote[] => [
    note(['criticalSuccess', 'success', 'failure'],
        `The meteors explode: ${v.dice} fire damage in a ${v.feet}-foot emanation around the target, basic Reflex save DC ${v.dc}; the ground in the area becomes difficult terrain`,
        `I meteoriti esplodono: ${v.dice} danni da fuoco in un'emanazione di ${v.metres} m attorno al bersaglio, tiro salvezza base su Riflessi CD ${v.dc}; il terreno nell'area diventa terreno difficile`),
    note(['criticalFailure'], 'The weapon misfires', 'L\'arma si inceppa'),
];

export interface SporeBombVariant { id: string; name: string; nameIt: string; terrain: string; terrainIt: string }
export const SPORE_BOMBS: SporeBombVariant[] = [
    { id: '841G24r5ITFYk5zQ', name: 'Pernicious Spore Bomb (Lesser)', nameIt: 'Bomba di Spore Perniciose (Inferiore)', terrain: 'one square of the target\'s space is coated in vegetation, becoming difficult terrain for 1 round', terrainIt: 'un quadretto dello spazio del bersaglio è ricoperto di vegetazione e diventa terreno difficile per 1 round' }, // lesser
    { id: 'cbgJbCMU330TVmmO', name: 'Pernicious Spore Bomb (Moderate)', nameIt: 'Bomba di Spore Perniciose (Moderata)', terrain: 'the splash area is coated in vegetation, becoming difficult terrain for 1 round', terrainIt: 'l\'area di spargimento è ricoperta di vegetazione e diventa terreno difficile per 1 round' }, // moderate
    { id: 'TvEnLYsYjijBe1Cg', name: 'Pernicious Spore Bomb (Greater)', nameIt: 'Bomba di Spore Perniciose (Superiore)', terrain: 'the splash area is coated in vegetation, becoming difficult terrain for 1 round', terrainIt: 'l\'area di spargimento è ricoperta di vegetazione e diventa terreno difficile per 1 round' }, // greater
    { id: '4Thv3O2smZ8AHNjP', name: 'Pernicious Spore Bomb (Major)', nameIt: 'Bomba di Spore Perniciose (Maggiore)', terrain: 'the splash area is coated in vegetation, becoming difficult terrain for 1 minute', terrainIt: 'l\'area di spargimento è ricoperta di vegetazione e diventa terreno difficile per 1 minuto' }, // major
];

/** Pernicious Spore Bomb: except on a critical failure the splash area becomes difficult terrain (the duration and the area depend on the bomb) */
export const sporeBombNotes = (v: SporeBombVariant): OutcomeNote[] => [note(['criticalSuccess', 'success', 'failure'],
    `Except on a critical failure, ${v.terrain}`, `Tranne con un fallimento critico, ${v.terrainIt}`)];

/** Desperate Swing (Hero Point Deck effect): on a miss the weapon is let go, or the user falls Prone */
export const desperateSwingNotes = (): OutcomeNote[] => [note(['failure', 'criticalFailure'],
    'You release your weapon, or fall Prone if you used an unarmed attack or cannot release the weapon',
    'Lasci cadere l\'arma, oppure cadi Prono se hai usato un attacco senz\'armi o non puoi lasciarla')];

/** The note of Final Shot, which Foundry builds from the feat's own rules (a degree tick: success becomes critical): attached here by its source */
export function attachOutcomeNotes(mods: OptionalRollModifier[]): OptionalRollModifier[] {
    return mods.map(m => {
        if (m.outcomeNotes) return m;
        if (m.source === 'Final Shot' && m.degreeRule) return { ...m, outcomeNotes: finalShotNotes() };
        // Loose Cannon with its own roll option on: Foundry already gives the damage bonus as a tick; the notes join it (no second tick)
        if (m.source === 'Loose Cannon') return { ...m, outcomeNotes: looseCannonNotes() };
        return m;
    });
}
