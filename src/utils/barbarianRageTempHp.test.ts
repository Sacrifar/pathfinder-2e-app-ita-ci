/**
 * Fine della Furia e PF temporanei (Player Core 2 p. 72): «When you stop raging, you lose any remaining temporary Hit Points from Rage».
 * Si perde quello che RESTA dei PF della Furia, anche dopo i danni; i PF temporanei di un'altra fonte restano.
 * Ogni passo passa da `recalculateCharacter`, come `handleCharacterUpdate` della scheda.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types/character';
import { getClassIdByName } from '../data/classSpecializations';
import { getBattleFormsByFamily } from '../data/battleForms';
import { recalculateCharacter } from './characterRecalculator';
import { startRaging, stopRaging } from './barbarianRage';
import { applyFuriousFinish, applyRenewedVigor, getRenewedVigorTempHp } from './barbarianFeatEffects';
import { activateBattleForm } from './battleFormState';
import { endBattleFormAndWildShape } from './druidWildShapeBattleForm';
import { applyHPDelta } from './hpAdjust';
import { applyHpChange } from './sheetCharacterActions';
import { applyTurnStartEffects } from './turnEffects';

const barbarian = (extra: Partial<Character> = {}): Character => recalculateCharacter({
    ...createEmptyCharacter(), level: 16, classId: getClassIdByName('Barbarian')!, classSpecializationId: 'instinct_dragon',
    barbarianInstinctChoice: { dragonType: 'diabolic' } as Character['barbarianInstinctChoice'],
    feats: [{ featId: 'dragon-transformation', level: 16, source: 'class' }],
    ...extra,
});

const temp = (c: Character) => c.hitPoints.temporary ?? 0;
const rage = (c: Character) => recalculateCharacter(startRaging(c));
const end = (c: Character) => recalculateCharacter(stopRaging(c));
/** I danni dei pulsanti della finestra dei PF: prima i PF temporanei */
const damage = (c: Character, n: number) => recalculateCharacter(applyHpChange(c, applyHPDelta({ ...c.hitPoints, temporary: temp(c) }, -n), 'damage'));
/** Come concede PF temporanei ogni altra fonte (effetti degli alleati, privilegi): non si sommano, resta il più alto */
const gain = (c: Character, n: number) => recalculateCharacter({ ...c, hitPoints: { ...c.hitPoints, temporary: Math.max(temp(c), n) } });
const dragonOn = (c: Character) => recalculateCharacter(activateBattleForm(c, {
    formId: getBattleFormsByFamily('Dragon Form')[0].id, rank: 6, source: 'feat', grantedBy: 'Dragon Transformation', choices: { dragonForm: 'diabolic' },
}));

/** I PF temporanei che la Furia dà a questo personaggio */
const RAGE = temp(rage(barbarian()));

describe('fine della Furia: si perdono i PF temporanei rimasti della Furia', () => {
    it('la Furia dà PF temporanei (livello + Costituzione)', () => {
        expect(RAGE).toBeGreaterThanOrEqual(16);
    });

    it('fine a mano dopo i danni: il resto va via', () => {
        const hurt = damage(rage(barbarian()), 4);
        expect(temp(hurt)).toBe(RAGE - 4);
        expect(temp(end(hurt))).toBe(0);
    });

    it('fine a mano senza danni', () => {
        expect(temp(end(rage(barbarian())))).toBe(0);
    });

    it('fine dei 10 round (tickRage) dopo i danni: il resto va via', () => {
        const hurt = damage(rage(barbarian()), 4);
        const last = { ...hurt, activeRage: { ...hurt.activeRage!, roundsRemaining: 1 } } as Character;
        const after = recalculateCharacter(applyTurnStartEffects(last));
        expect(after.activeRage).toBeUndefined();
        expect(temp(after)).toBe(0);
    });

    it('Furious Finish dopo i danni: il resto va via', () => {
        expect(temp(recalculateCharacter(applyFuriousFinish(damage(rage(barbarian()), 4))))).toBe(0);
    });

    it('Renewed Vigor: i suoi PF durano fino a fine Furia, anche intaccati', () => {
        const spent = damage(rage(barbarian()), RAGE);
        const vigor = recalculateCharacter(applyRenewedVigor(spent, true));
        expect(temp(vigor)).toBe(getRenewedVigorTempHp(spent, true));
        expect(temp(end(damage(vigor, 3)))).toBe(0);
    });
});

describe('fine della Furia: i PF temporanei di altre fonti restano', () => {
    it('fonte più alta già presente: la Furia non ha messo nulla, i suoi PF restano anche sotto il valore della Furia', () => {
        const other = gain(barbarian(), RAGE + 10);
        const raging = rage(other);
        expect(temp(raging)).toBe(RAGE + 10);
        expect(temp(end(damage(raging, 15)))).toBe(RAGE - 5);
    });

    it('stesso valore già presente: resta l\'altra fonte', () => {
        expect(temp(end(rage(gain(barbarian(), RAGE))))).toBe(RAGE);
    });

    it('fonte più alta arrivata durante la Furia, poi intaccata sotto il valore della Furia: resta', () => {
        const raging = gain(rage(barbarian()), RAGE + 10);
        expect(temp(end(damage(raging, 15)))).toBe(RAGE - 5);
    });

    it('PF della Furia finiti, poi un\'altra fonte più piccola: resta', () => {
        const spent = damage(rage(barbarian()), RAGE);
        expect(temp(end(gain(spent, 6)))).toBe(6);
    });

    it('PF della Furia intaccati, poi un\'altra fonte che li supera di poco: resta', () => {
        const hurt = damage(rage(barbarian()), 10);
        expect(temp(end(gain(hurt, RAGE - 2)))).toBe(RAGE - 2);
    });

    // La Furia ha PF più alti e sostituisce quelli della forma: chiudere la forma non deve portarsi via quelli della Furia
    it('una forma con PF propri, più bassi, accesa prima della Furia: terminarla non tocca i PF della Furia', () => {
        const inForm = recalculateCharacter(activateBattleForm(barbarian(), {
            formId: getBattleFormsByFamily('Dragon Form')[0].id, rank: 6, source: 'spell', tempHp: RAGE - 2,
        }));
        expect(temp(inForm)).toBe(RAGE - 2);
        const hurt = damage(rage(inForm), 5);
        const formOff = recalculateCharacter(endBattleFormAndWildShape(hurt));
        expect(temp(formOff)).toBe(RAGE - 5);
        expect(temp(end(formOff))).toBe(0);
    });

    it('Furia salvata prima di questo campo: attuali non superiori ai PF della Furia → via', () => {
        const raging = rage(barbarian());
        const { tempHpLeft: _new, ...old } = raging.activeRage!;
        const legacy = { ...raging, activeRage: old, hitPoints: { ...raging.hitPoints, temporary: RAGE - 4 } } as Character;
        expect(temp(end(legacy))).toBe(0);
        const higher = { ...legacy, hitPoints: { ...legacy.hitPoints, temporary: RAGE + 4 } } as Character;
        expect(temp(end(higher))).toBe(RAGE + 4);
    });
});

describe('fine della Furia con Dragon Transformation: PF sommati', () => {
    it('forma e Furia intaccate, fine della Furia: vanno via entrambi', () => {
        const hurt = damage(dragonOn(rage(barbarian())), 6);
        expect(temp(hurt)).toBe(RAGE + 4);
        const after = end(hurt);
        expect(after.battleForm).toBeUndefined();
        expect(temp(after)).toBe(0);
    });

    it('la forma finisce prima (restano i PF della Furia intaccati), poi la Furia', () => {
        const hurt = damage(dragonOn(rage(barbarian())), 6);
        const formOff = recalculateCharacter(endBattleFormAndWildShape(hurt));
        expect(temp(formOff)).toBe(RAGE - 6);
        expect(temp(end(formOff))).toBe(0);
    });

    it('sommati sopra un\'altra riserva: a fine Furia resta l\'altra', () => {
        const other = rage(gain(barbarian(), RAGE + 10));
        const on = damage(dragonOn(other), 3);
        expect(temp(on)).toBe(RAGE + 17);
        expect(temp(end(on))).toBe(RAGE + 7);
    });

    it('un\'altra fonte sostituisce la riserva sommata: la forma e la Furia non la toccano', () => {
        const replaced = gain(dragonOn(rage(barbarian())), 60);
        expect(temp(end(replaced))).toBe(60);
    });
});
