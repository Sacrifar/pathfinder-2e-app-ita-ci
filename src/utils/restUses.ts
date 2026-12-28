/**
 * Long rest: the uses kept as switches or times (per day, per hour, per 10 minutes, per turn) come back, and what was made for one day only is
 * gone. Choices stay. Each field is touched only when it holds something spent, so a character of another class gets no empty field.
 * Counters with a maximum are `customResources` (RestModal); slots, Focus Points and innate spells have their own steps there.
 */
import type { Character } from '../types/character';
import { clearDailyItems, clearQuickAlchemyItems, countQuickAlchemyItems } from './alchemistQuickAlchemy';
import { clearEpithetUsed } from './exemplarSpark';
import { clearThralls, resetConsumeThrall, resetInevitableReturn } from './necromancerThralls';
import { resetAllInvokedDiacritics } from './runesmithRunes';
import { resolveBondConservation } from './wizardBond';
import { setEsotericPolymathDailyPreparation } from './esotericPolymath';

export function resetUsesOnRest(character: Character): Character {
    let c = setEsotericPolymathDailyPreparation(character, null);
    // Treat Wounds: the immunity lasts 1 hour
    if (c.restCooldowns?.lastTreatWoundsTime) {
        const { lastTreatWoundsTime: _treated, ...cooldowns } = c.restCooldowns;
        c = { ...c, restCooldowns: cooldowns };
    }
    // Necromancer: Consume Thrall is once per day; Inevitable Return is a reaction, back at the start of every turn; a thrall lasts 1 minute
    if (c.necromancerData?.consumeThrallUsed) c = resetConsumeThrall(c);
    if (c.necromancerData?.inevitableReturnUsed) c = resetInevitableReturn(c);
    if (c.necromancerData?.thralls?.length) c = clearThralls(c);
    // Runesmith: the invoked-diacritic lockout ends, Runic Tattoo is charged again and Living Lexicon can swap a rune again
    c = resetAllInvokedDiacritics(c);
    if (c.runesmithData?.tattooInvoked || c.runesmithData?.lexiconSwapUsed) {
        const { tattooInvoked: _tattoo, lexiconSwapUsed: _swap, ...runes } = c.runesmithData;
        c = { ...c, runesmithData: runes };
    }
    // Fighter: the reactions come back at the start of every turn. Monk: Immortal Techniques is once per round
    if (c.fighterReactionsUsed || c.immortalTechniquesUsed) {
        const { fighterReactionsUsed: _reactions, immortalTechniquesUsed: _techniques, ...rested } = c;
        c = rested;
    }
    // Champion: so does the champion's reaction, with the extra one of Divine Reflexes; the choices and the aura stay
    if (c.championData?.reactionUsesThisRound) {
        const { reactionUsesThisRound: _reaction, ...champion } = c.championData;
        c = { ...c, championData: champion };
    }
    // Barbarian: Dragon's Rage Breath is once per 10 minutes
    if (c.barbarianBreathUsed) c = { ...c, barbarianBreathUsed: undefined };
    // Psychic: Strain Mind is once per hour
    if (c.psychicAmpTracking?.strainMindAt) {
        const { strainMindAt: _strain, ...tracking } = c.psychicAmpTracking;
        c = { ...c, psychicAmpTracking: tracking };
    }
    // Exemplar: the targets' 10-minute immunity to an epithet is over
    if (Object.keys(c.exemplarIkons?.epithetUsed ?? {}).length > 0) c = clearEpithetUsed(c);
    // Wizard, Bond Conservation: the extra use is lost at the end of the next turn
    c = resolveBondConservation(c);
    // Wizard, Staff Nexus: the charges left are lost, the staff is prepared again
    if (c.wizardStaffNexus?.charges) c = { ...c, wizardStaffNexus: { ...c.wizardStaffNexus, charges: 0 } };
    // Advanced Alchemy items last until the next daily preparations, Quick Alchemy ones much less (bought items stay, even the same elixir)
    if (c.crafting?.dailyItems?.length) c = clearDailyItems(c);
    if (countQuickAlchemyItems(c) > 0) c = clearQuickAlchemyItems(c);
    return c;
}
