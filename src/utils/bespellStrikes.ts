import type { Character } from '../types/character';
import type { OptionalRollModifier } from './situationalEffects';
import { getClassNameById } from '../data/classMetadata';
import { getSorcererTraditionForBloodline } from '../data/spellSlotProgression';
import { hasFeatNamed } from './grantedUnarmedStrikes';
import { getEffectiveFeats } from './featSlotUsage';
import { getFeatById } from '../data/pf2e-loader';
import { getClassExemplarTradition, getDedicationExemplarTradition } from './bloodlineSkills';

/**
 * Bespell Strikes (shared class feat 4, Oracle / Sorcerer / Wizard and their dedications) and Secrets of Steel (War Mage, 10) — lotto R5.
 *
 * Bespell Strikes: free action, «Frequency once per turn. Requirements: Your most recent action was to cast a non-cantrip spell. You siphon spell energy into one weapon you're wielding, or into
 * one of your unarmed attacks … Until the end of your turn, the weapon or unarmed attack deals an extra 1d6 force damage and gains the [divine / bloodline's tradition / arcane] trait if it
 * didn't have it already. If the spell dealt a different type of damage, the Strike deals this type of damage instead (or one type of your choice if the spell could deal multiple types)».
 * Arcana of Iron (War Mage): «The extra damage you deal with Bespell Strikes increases to 1d8».
 * Secrets of Steel: «you gain access to the critical specialization effect of the chosen weapon … If you critically hit with an attack modified by Bespell Strikes, you deal an additional 1d8
 * damage of the same type as the extra damage from Bespell Strikes; this damage is added after all other calculations and is not multiplied as part of the critical hit».
 *
 * The ticks follow the sheet's usual shape for extra DICE (`diceType`, as Red Mantis): the type is named on the tick and in the label, the dice join the Strike's roll (weaknesses and resistances
 * per type are the table's); an armed tick is spent by the damage roll, so a second Strike of the same turn arms it again.
 * At the table the sheet never knows that the last action was a spell: the player declares it by arming the tick of the Strike (never always on). The type is the one the player keeps on the
 * sheet (`bespellStrikesType`, force by default: the type of the spell cast, picked next to the Strikes).
 */
export const BESPELL_DAMAGE_TYPES = ['force', 'acid', 'cold', 'electricity', 'fire', 'sonic', 'vitality', 'void', 'mental', 'spirit', 'poison', 'bludgeoning', 'piercing', 'slashing'] as const;

export const hasBespellStrikes = (c: Pick<Character, 'feats' | 'level' | 'variantRules'>): boolean => hasFeatNamed(c, 'Bespell Strikes');
export const hasSecretsOfSteel = (c: Pick<Character, 'feats' | 'level' | 'variantRules'>): boolean => hasFeatNamed(c, 'Secrets of Steel');
export const hasArcanaOfIron = (c: Pick<Character, 'feats' | 'level' | 'variantRules'>): boolean => hasFeatNamed(c, 'Arcana of Iron');

/** The damage type of the extra damage: the one kept on the sheet (the spell's), force by default */
export function getBespellDamageType(c: Pick<Character, 'bespellStrikesType'>): string {
    const t = c.bespellStrikesType;
    return t && (BESPELL_DAMAGE_TYPES as readonly string[]).includes(t) ? t : 'force';
}

/** The tradition trait the Strike gains: Wizard arcane, Oracle divine, Sorcerer the bloodline's (class or dedication); undefined when it cannot be told */
export function getBespellTradition(c: Character): string | undefined {
    const cls = getClassNameById(c.classId);
    if (cls === 'Wizard' || hasFeatNamed(c, 'Wizard Dedication')) return 'arcane';
    if (cls === 'Oracle' || hasFeatNamed(c, 'Oracle Dedication')) return 'divine';
    if (cls === 'Sorcerer') return getSorcererTraditionForBloodline(c.classSpecializationId, getClassExemplarTradition(c));
    if (hasFeatNamed(c, 'Sorcerer Dedication')) {
        const owned = getEffectiveFeats(c).find(f => getFeatById(f.featId)?.name === 'Sorcerer Dedication');
        // The Dedication's own exemplar, saved on the feat: the class field means nothing for who is not a Sorcerer.
        // (A bloodline kept only under a prefixed `choiceMap` key is in `choices[0]` after any recalculation: migrateFeatPlanChoices)
        return getSorcererTraditionForBloodline(owned?.choiceMap?.bloodline ?? owned?.choices?.[0], owned && getDedicationExemplarTradition(c, owned));
    }
    return undefined;
}

const TRADITION_IT: Record<string, string> = { arcane: 'arcano', divine: 'divino', occult: 'occulto', primal: 'primordiale' };

/** Ticks of the Strike (any weapon or unarmed attack): Bespell Strikes' extra damage and, with Secrets of Steel, the extra critical die */
export function getBespellStrikesModifiers(character: Character): OptionalRollModifier[] {
    if (!hasBespellStrikes(character)) return [];
    const type = getBespellDamageType(character);
    const die = hasArcanaOfIron(character) ? '1d8' : '1d6';
    const tradition = getBespellTradition(character);
    const traitEn = tradition ? `; the Strike gains the ${tradition} trait if it didn't have it` : '';
    const traitIt = tradition ? `; il Colpo ottiene il tratto ${TRADITION_IT[tradition] ?? tradition} se non lo aveva` : '';
    const out: OptionalRollModifier[] = [{
        id: 'bespell-strikes', name: 'Bespell Strikes', nameIt: 'Colpi Incantati', bonus: 0, dice: die, bonusType: 'untyped', selectors: ['damage'], conditions: [],
        source: 'Bespell Strikes', sourceIt: 'Colpi Incantati', diceType: type,
        reminderText: `Free action, once per turn: your most recent action was to cast a non-cantrip spell; lasts until the end of your turn on this weapon or unarmed attack${traitEn}`,
        reminderTextIt: `Azione gratuita, una volta per turno: la tua ultima azione è stata lanciare un incantesimo non trucchetto; dura fino a fine turno su quest'arma o attacco senz'armi${traitIt}`,
    }];
    if (hasSecretsOfSteel(character)) {
        out.push({
            id: 'bespell-strikes:secrets-of-steel', name: 'Secrets of Steel', nameIt: "Segreti dell'Acciaio", bonus: 0, dice: '1d8', bonusType: 'untyped',
            selectors: ['damage'], conditions: ['self:effect:bespell-strikes'], source: 'Secrets of Steel', sourceIt: "Segreti dell'Acciaio", diceType: type,
            critical: true,
            reminderText: 'On a critical hit with a Strike modified by Bespell Strikes: +1d8 of the same type, added after the critical doubling and not multiplied; you also gain the weapon\'s critical specialization effect (turn on the «Critical specialization» option in the weapon\'s customization, and turn it off at the end of the turn)',
            reminderTextIt: "Su un colpo critico con un Colpo modificato da Colpi Incantati: +1d8 dello stesso tipo, aggiunto dopo il raddoppio del critico e non moltiplicato; ottieni anche la specializzazione critica dell'arma (attiva l'opzione «Specializzazione critica» nella personalizzazione dell'arma e toglila a fine turno)",
        });
    }
    return out;
}
