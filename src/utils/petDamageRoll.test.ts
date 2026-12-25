/**
 * Tiro dei danni dei Colpi di compagno animale, eidolon e costrutto (PetAttackRolls): la formula è quella già calcolata e scritta sulla carta
 * (`attack.damage`: dadi, specializzazione, dado più grande di Apocalypse Rider), tirata come il Colpo del personaggio.
 * Player Core, «Doubling and Halving Damage» / «Critical Hits»: il critico raddoppia tutto il danno (anche quello di precisione e dei dadi di
 * un altro tipo); letale e fatale aggiungono il dado DOPO la moltiplicazione (Player Core p. 282).
 */
import { describe, expect, it } from 'vitest';
import { computeAnimalCompanionCombat, computeEidolonCombat, getAnimalCompanionTemplates, getEidolonTemplates } from '../data/pets';
import { parsePetDamage, planPetDamageRoll } from './petDamageRoll';
import { multipliedTotal } from './diceFormula';

const ROLLABLE = /^\d+d\d+([+-]\d+)?(\+\d+d\d+)*$/;

describe('parsePetDamage', () => {
    it('dadi e modificatore, senza spazi', () => {
        expect(parsePetDamage('2d8+4')).toEqual({ base: '2d8+4', extras: [] });
        expect(parsePetDamage('1d6')).toEqual({ base: '1d6', extras: [] });
        expect(parsePetDamage('1d4-1')).toEqual({ base: '1d4-1', extras: [] });
    });

    it('dadi di un altro tipo (pungiglione dello scorpione): a parte, con il loro tipo', () => {
        expect(parsePetDamage('2d6+3 + 1d4 poison')).toEqual({ base: '2d6+3', extras: [{ dice: '1d4', damageType: 'poison' }] });
    });

    it('senza dadi (dati vecchi o vuoti): niente tiro', () => {
        expect(parsePetDamage('')).toBeUndefined();
        expect(parsePetDamage('—')).toBeUndefined();
        expect(parsePetDamage('4')).toBeUndefined();
    });
});

describe('planPetDamageRoll', () => {
    it('danno normale: la formula della carta, nessuna moltiplicazione', () => {
        expect(planPetDamageRoll('2d8+4', [], 'normal')).toMatchObject({ formula: '2d8+4' });
        expect(planPetDamageRoll('2d8+4', [], 'normal')?.multiply).toBeUndefined();
    });

    it('critico: si tira la stessa formula e il totale va ×2 (niente coda non moltiplicata)', () => {
        const plan = planPetDamageRoll('2d8+4', [], 'crit')!;
        expect(plan.formula).toBe('2d8+4');
        expect(plan.multiply).toEqual({ factor: 2, undoubledDice: 0, undoubledFlat: 0, undoubledText: '' });
        expect(plan.title).toBe('(2d8+4) ×2');
    });

    it('triplo: ×3', () => {
        const plan = planPetDamageRoll('2d8+4', [], 'triple')!;
        expect(plan.multiply?.factor).toBe(3);
        expect(plan.title).toBe('(2d8+4) ×3');
    });

    it('i dadi di un altro tipo si tirano insieme e raddoppiano anch\'essi sul critico', () => {
        const normal = planPetDamageRoll('2d6+3 + 1d4 poison', [], 'normal')!;
        expect(normal.formula).toBe('2d6+3+1d4');
        expect(normal.extras).toEqual([{ dice: '1d4', damageType: 'poison' }]);
        const crit = planPetDamageRoll('2d6+3 + 1d4 poison', [], 'crit')!;
        expect(crit.formula).toBe('2d6+3+1d4');
        expect(crit.multiply?.undoubledDice).toBe(0);
    });

    it('precisione contro la preda: si somma e raddoppia sul critico', () => {
        expect(planPetDamageRoll('2d8+4', [], 'normal', '1d8')?.formula).toBe('2d8+4+1d8');
        const crit = planPetDamageRoll('2d8+4', [], 'crit', '2d8')!;
        expect(crit.formula).toBe('2d8+4+2d8');
        expect(crit.multiply?.undoubledDice).toBe(0);
    });

    it('letale: il dado del tratto si aggiunge dopo la moltiplicazione (mai raddoppiato), solo sul critico', () => {
        expect(planPetDamageRoll('1d8+3', ['deadly-d10'], 'normal')?.formula).toBe('1d8+3');
        const crit = planPetDamageRoll('1d8+3', ['deadly-d10'], 'crit')!;
        expect(crit.formula).toBe('1d8+3+1d10');
        expect(crit.multiply).toEqual({ factor: 2, undoubledDice: 1, undoubledFlat: 0, undoubledText: '+1d10' });
        expect(crit.title).toBe('(1d8+3) ×2 + 1d10');
        // il totale: (dadi + 3) ×2 + il d10
        expect(multipliedTotal(5 + 3 + 7, 7, 2)).toBe(23);
    });

    it('fatale: sul critico i dadi del Colpo diventano del tratto, più un dado dopo la moltiplicazione', () => {
        const crit = planPetDamageRoll('2d6+4', ['fatal-d12'], 'triple')!;
        expect(crit.formula).toBe('2d12+4+1d12');
        expect(crit.multiply).toMatchObject({ factor: 3, undoubledDice: 1, undoubledText: '+1d12' });
        expect(planPetDamageRoll('2d6+4', ['fatal-d12'], 'normal')?.formula).toBe('2d6+4');
    });

    it('senza dadi: nessun tiro', () => {
        expect(planPetDamageRoll('', [], 'normal')).toBeUndefined();
    });
});

// Ogni formula che la scheda scrive per un compagno deve essere tirabile: tutti i tipi, tutti gli stadi, con e senza specializzazione
describe('tutte le formule dei compagni si tirano', () => {
    const stages = ['young', 'mature', 'nimble', 'savage'] as const;

    it('compagni animali: ogni tipo, ogni stadio, specializzato o no', () => {
        for (const template of getAnimalCompanionTemplates()) {
            for (const stage of stages) {
                for (const specializations of [[], ['bully']] as const) {
                    const combat = computeAnimalCompanionCombat(template, 16, stage, undefined, { specializations: [...specializations] });
                    for (const attack of combat.attacks) {
                        for (const mode of ['normal', 'crit', 'triple'] as const) {
                            const plan = planPetDamageRoll(attack.damage, attack.traits, mode);
                            expect(plan?.formula, `${template.id} ${stage} ${attack.name} ${attack.damage}`).toMatch(ROLLABLE);
                        }
                    }
                }
            }
        }
    });

    it('specializzazione: i dadi salgono a 3 e il tiro li porta (lupo selvaggio specializzato, 3d8)', () => {
        const wolf = getAnimalCompanionTemplates().find(t => t.id === 'wolf')!;
        const mature = computeAnimalCompanionCombat(wolf, 16, 'savage', undefined, {});
        const specialized = computeAnimalCompanionCombat(wolf, 16, 'savage', undefined, { specializations: ['bully'] });
        expect(planPetDamageRoll(mature.attacks[0].damage, mature.attacks[0].traits, 'normal')?.formula).toMatch(/^2d8\+/);
        expect(planPetDamageRoll(specialized.attacks[0].damage, specialized.attacks[0].traits, 'normal')?.formula).toMatch(/^3d8\+/);
    });

    it('eidolon: ogni tipo, anche con l\'attacco a distanza di Ranged Combatant e il bonus per dado', () => {
        for (const template of getEidolonTemplates()) {
            for (const effects of [{}, { rangedAttackType: 'fire', damagePerDie: 2 }]) {
                const combat = computeEidolonCombat(template, 12, {}, { effects });
                for (const attack of combat.attacks) {
                    expect(planPetDamageRoll(attack.damage, attack.traits, 'crit')?.formula, `${template.id} ${attack.name} ${attack.damage}`).toMatch(ROLLABLE);
                }
            }
        }
    });
});
