/**
 * PG di riferimento: Ladro (Rogue), imbroglio Ruffian, umano, Des chiave, spada corta + armatura Hide (media).
 * Parte dal Ladro Thief (`./rogue`): stesse caratteristiche, gradi e arma; cambiano i dati dell'imbroglio.
 *
 * Fonte: Player Core, cap. 3 "Rogue", racket Ruffian (`PF 2e - Player Core.txt` ~12935-12945): "trained in Intimidation and medium armor ...
 * when you gain light armor expertise, you also gain expert proficiency in medium armor, and when you gain light armor mastery, you also
 * gain master proficiency in medium armor". Niente Des ai danni (è solo del Thief): la For (+0) ai danni.
 * Armatura Hide (media, For +2 richiesta, Player Core ~21013): con For +0 penalità -2 alle prove di For/Des.
 * Non coperti: caratteristica chiave Str e capacità di colpo furtivo con qualsiasi arma (la compatibilità con l'arma non è numerica).
 */
import type { ReferenceSpec } from '../referenceSpec';
import thief from './rogue';

// Hide (~21013): +3 / tetto +2 / penalità -2 / Forza +2 (media)
const hide = { name: 'Hide Armor', category: 'medium', acBonus: 3, dexCap: 2, checkPenalty: -2, strengthMod: 2 } as const;
const shortsword = thief.gear[1].weapon!;

const spec: ReferenceSpec = {
    ...thief,
    id: 'rogue-ruffian',
    source: 'Player Core, Rogue (ROGUE ADVANCEMENT), racket Ruffian',
    classChoices: { classSpecializationId: 'racket_ruffian' },
    ranks: { ...thief.ranks, armor: { ...thief.ranks.armor, medium: [[1, 'T'], [13, 'E'], [19, 'M']] } },
    thiefDexDamage: false,
    skills: {
        // "Trained in Intimidation and medium armor" al posto di Furto (Thief); gli altri 7 a scelta (Int +0)
        trained: ['Stealth', 'Intimidation', 'Acrobatics', 'Athletics', 'Deception', 'Diplomacy', 'Society', 'Crafting', 'Survival'],
        manualTraining: ['Acrobatics', 'Athletics', 'Deception', 'Diplomacy', 'Society', 'Crafting', 'Survival'],
        increases: {
            2: 'Stealth', 3: 'Intimidation', 4: 'Acrobatics', 5: 'Athletics', 6: 'Deception', 7: 'Stealth', 8: 'Intimidation', 9: 'Acrobatics', 10: 'Society',
            11: 'Diplomacy', 12: 'Survival', 13: 'Crafting', 14: 'Deception', 15: 'Stealth', 16: 'Intimidation', 17: 'Acrobatics', 18: 'Athletics',
            19: 'Society', 20: 'Diplomacy',
        },
    },
    gear: {
        1: { armor: { ...hide, potency: 0, resilient: 0 }, weapon: { ...shortsword, potency: 0, striking: 0 } },
        5: { armor: { ...hide, potency: 1, resilient: 0 }, weapon: { ...shortsword, potency: 1, striking: 1 } },
        10: { armor: { ...hide, potency: 1, resilient: 1 }, weapon: { ...shortsword, potency: 2, striking: 1 } },
        20: { armor: { ...hide, potency: 3, resilient: 3 }, weapon: { ...shortsword, potency: 3, striking: 3 } },
    },
    // Modificatori come il Thief (L1 Des+3 Cos+2 Sag+1 Car+1; L5 +4/+3/+2/+2; L10 +4/+4/+3/+3; L20 +5/+5/+4/+4; For e Int +0).
    // Hide: +3, tetto +2 (Des +3/+4/+4/+5 sempre oltre il tetto), armatura media addestrata (esperta dal 13, maestra dal 19)
    anchors: {
        1: {
            ac: 10 + 2 + 3 + (1 + 2) + 0,
            hp: 8 + (8 + 2) * 1,
            fortitude: 2 + (1 + 2),
            reflex: 3 + (1 + 4),
            will: 1 + (1 + 4),
            perception: 1 + (1 + 4),
            classDC: 10 + 3 + (1 + 2),
            attack: 3 + (1 + 2) + 0, // Finezza: Des +3 > For +0
            damage: '1d6', // non Thief: For +0 ai danni
            precisionDice: 1,
        },
        5: {
            ac: 10 + 2 + 3 + (5 + 2) + 1,
            hp: 8 + (8 + 3) * 5,
            fortitude: 3 + (5 + 2),
            reflex: 4 + (5 + 4),
            will: 2 + (5 + 4),
            perception: 2 + (5 + 4),
            classDC: 10 + 4 + (5 + 2),
            attack: 4 + (5 + 4) + 1,
            damage: '2d6',
            precisionDice: 2,
        },
        10: {
            ac: 10 + 2 + 3 + (10 + 2) + 1, // armatura media ancora addestrata (esperta dal 13)
            hp: 8 + (8 + 4) * 10,
            fortitude: 4 + (10 + 4) + 1,
            reflex: 4 + (10 + 6) + 1,
            will: 3 + (10 + 4) + 1,
            perception: 3 + (10 + 6),
            classDC: 10 + 4 + (10 + 2),
            attack: 4 + (10 + 4) + 2,
            damage: '2d6+2', // striking, For +0, specializzazione esperto +2
            precisionDice: 2,
        },
        20: {
            ac: 10 + 2 + 3 + (20 + 6) + 3, // armatura media maestra dal 19, potenza +3
            hp: 8 + (8 + 5) * 20,
            fortitude: 5 + (20 + 4) + 3,
            reflex: 5 + (20 + 8) + 3,
            will: 4 + (20 + 6) + 3,
            perception: 4 + (20 + 8),
            classDC: 10 + 5 + (20 + 6),
            attack: 5 + (20 + 6) + 3,
            damage: '4d6+6', // major striking, For +0, specializzazione maggiore maestro 6
            precisionDice: 4,
        },
    },
    // Penalità armatura (Hide: For +2 richiesta, For +0): -2 a tutte le prove di For/Des
    skillAnchors: {
        1: { stealth: 3 + (1 + 2) - 2, intimidation: 1 + (1 + 2), acrobatics: 3 + (1 + 2) - 2, athletics: 0 + (1 + 2) - 2, deception: 1 + (1 + 2), diplomacy: 1 + (1 + 2), society: 0 + (1 + 2), crafting: 0 + (1 + 2), survival: 1 + (1 + 2) },
        5: { stealth: 4 + (5 + 4) - 2, intimidation: 2 + (5 + 4), acrobatics: 4 + (5 + 4) - 2, athletics: 0 + (5 + 4) - 2, deception: 2 + (5 + 2), diplomacy: 2 + (5 + 2), society: 0 + (5 + 2), crafting: 0 + (5 + 2), survival: 2 + (5 + 2) },
        10: { stealth: 4 + (10 + 6) - 2, intimidation: 3 + (10 + 6), acrobatics: 4 + (10 + 6) - 2, athletics: 0 + (10 + 4) - 2, deception: 3 + (10 + 4), diplomacy: 3 + (10 + 2), society: 0 + (10 + 4), crafting: 0 + (10 + 2), survival: 3 + (10 + 2) },
        20: { stealth: 5 + (20 + 8) - 2, intimidation: 4 + (20 + 8), acrobatics: 5 + (20 + 8) - 2, athletics: 0 + (20 + 6) - 2, deception: 4 + (20 + 6), diplomacy: 4 + (20 + 6), society: 0 + (20 + 6), crafting: 0 + (20 + 4), survival: 4 + (20 + 4) },
    },
};

export default spec;
