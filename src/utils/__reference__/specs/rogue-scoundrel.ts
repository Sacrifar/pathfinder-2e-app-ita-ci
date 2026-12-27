/**
 * PG di riferimento: Ladro (Rogue), imbroglio Scoundrel, umano, Des chiave, spada corta + armatura leggera.
 * Parte dal Ladro Thief (`./rogue`): stesse caratteristiche, gradi, equipaggiamento e CA; cambiano abilità addestrate e danni.
 *
 * Fonte: Player Core, cap. 3 "Rogue", racket Scoundrel (`PF 2e - Player Core.txt` ~12955-12963): "You're trained in Deception and Diplomacy.
 * You can choose Charisma as your key attribute." Niente Des ai danni (è solo del Thief): la For (+0) ai danni.
 * Non coperti: caratteristica chiave Car; gli effetti di Feint (situazionali).
 */
import type { ReferenceSpec } from '../referenceSpec';
import thief from './rogue';

const spec: ReferenceSpec = {
    ...thief,
    id: 'rogue-scoundrel',
    source: 'Player Core, Rogue (ROGUE ADVANCEMENT), racket Scoundrel',
    classChoices: { classSpecializationId: 'racket_scoundrel' },
    thiefDexDamage: false,
    skills: {
        // "Trained in Stealth; Deception and Diplomacy (Scoundrel); 7 plus your Intelligence modifier" (Int +0): le 7 libere sono Furto compreso
        trained: ['Stealth', 'Deception', 'Diplomacy', 'Acrobatics', 'Athletics', 'Thievery', 'Society', 'Intimidation', 'Crafting', 'Survival'],
        manualTraining: ['Acrobatics', 'Athletics', 'Thievery', 'Society', 'Intimidation', 'Crafting', 'Survival'],
        increases: {
            2: 'Stealth', 3: 'Deception', 4: 'Acrobatics', 5: 'Athletics', 6: 'Diplomacy', 7: 'Stealth', 8: 'Deception', 9: 'Acrobatics', 10: 'Society',
            11: 'Thievery', 12: 'Intimidation', 13: 'Crafting', 14: 'Diplomacy', 15: 'Stealth', 16: 'Deception', 17: 'Acrobatics', 18: 'Athletics',
            19: 'Society', 20: 'Thievery',
        },
    },
    // CA, PF, tiri salvezza, Percezione, CD e colpire: come il Thief (stesse caratteristiche e armatura); cambiano solo i danni (For +0).
    anchors: {
        1: { ...thief.anchors[1], damage: '1d6' },
        5: { ...thief.anchors[5], damage: '2d6' },
        10: { ...thief.anchors[10], damage: '2d6+2' }, // striking, For +0, specializzazione esperto +2
        20: { ...thief.anchors[20], damage: '4d6+6' }, // major striking, For +0, specializzazione maggiore maestro 6
    },
    // Penalità armatura alle prove (For +0): cuoio (For +0) nessuna; cuoio borchiato (For +1) -1 a For/Des.
    skillAnchors: {
        1: { stealth: 3 + (1 + 2), deception: 1 + (1 + 2), diplomacy: 1 + (1 + 2), acrobatics: 3 + (1 + 2), athletics: 0 + (1 + 2), thievery: 3 + (1 + 2), society: 0 + (1 + 2), intimidation: 1 + (1 + 2), crafting: 0 + (1 + 2), survival: 1 + (1 + 2) },
        5: { stealth: 4 + (5 + 4), deception: 2 + (5 + 4), diplomacy: 2 + (5 + 2), acrobatics: 4 + (5 + 4), athletics: 0 + (5 + 4), thievery: 4 + (5 + 2), society: 0 + (5 + 2), intimidation: 2 + (5 + 2), crafting: 0 + (5 + 2), survival: 2 + (5 + 2) },
        10: { stealth: 4 + (10 + 6) - 1, deception: 3 + (10 + 6), diplomacy: 3 + (10 + 4), acrobatics: 4 + (10 + 6) - 1, athletics: 0 + (10 + 4) - 1, thievery: 4 + (10 + 2) - 1, society: 0 + (10 + 4), intimidation: 3 + (10 + 2), crafting: 0 + (10 + 2), survival: 3 + (10 + 2) },
        20: { stealth: 5 + (20 + 8) - 1, deception: 4 + (20 + 8), diplomacy: 4 + (20 + 6), acrobatics: 5 + (20 + 8) - 1, athletics: 0 + (20 + 6) - 1, thievery: 5 + (20 + 6) - 1, society: 0 + (20 + 6), intimidation: 4 + (20 + 4), crafting: 0 + (20 + 4), survival: 4 + (20 + 2) },
    },
};

export default spec;
