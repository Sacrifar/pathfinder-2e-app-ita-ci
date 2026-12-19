import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, migrateCharacter, sanitizeBattleFormState } from '../types/character';
import type { Character } from '../types';
import { classes } from '../data';
import { getArmor } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { getEffectiveArmorPenalties, isInBattleForm, showManualBattleFormToggle } from './inventorArmor';
import { applyTurnStartEffects, tickTurnEffects } from './turnEffects';
import {
    activateBattleForm, battleFormDurationRounds, battleFormTempHp, deactivateBattleForm, getActiveBattleForm, maxBattleFormRank, tickBattleForm,
} from './battleFormState';
import { getBattleFormById } from '../data/battleForms';

const ANIMAL_BEAR = 'gQnDKDeBTtjwOWAk'; // Animal Form (Bear), rank 2, 1 minute, 5 temp HP
const PEST_FORM = 'ydsLEGjY89Akc4oZ'; // rank 1, 10 minutes
const BOAR_FORM = 'LJOZk2O6KS3iulXy'; // unlimited duration
const RAMPAGING_FORM = 'DWrsDJte9sez0Ppi'; // feat form (effect-rampaging-form)
const DRAGON_FORM ='1pC1qjvCuAKzjYo8'; // rank 6 and 8, ChoiceSet of the dragon type

const fullPlate = getArmor().find(a => a.name === 'Full Plate')!;
const ANIMAL_FORM_SPELL = 'wp09USMB3GIW1qbp';

/** Mago in Armatura Completa con Forza bassa: penalità di prova -3 e Velocità -10 finché non è in forma */
function wizard(extra: Partial<Character> = {}): Character {
    return {
        ...createEmptyCharacter(),
        level: 5,
        classId: classes.find(k => k.name === 'Wizard')!.id,
        abilityScores: { ...createEmptyCharacter().abilityScores, str: 8 },
        equippedArmor: fullPlate.id,
        equipment: [{ id: fullPlate.id, name: fullPlate.name, bulk: fullPlate.bulk, worn: true }],
        hitPoints: { current: 30, max: 30, temporary: 0 },
        ...extra,
    };
}

describe('activateBattleForm', () => {
    it('Mago in Armatura Completa attiva Animal Form (Orso) rango 2: stato con rango, 5 PF temporanei, durata 10 round, penalità armatura 0/0', () => {
        const before = wizard();
        const pen = getEffectiveArmorPenalties(before, fullPlate);
        expect(pen.checkPenalty).toBeLessThan(0);
        expect(pen.speedPenalty).toBe(-10);

        const on = activateBattleForm(before, { formId: ANIMAL_BEAR, rank: 2, source: 'spell' });
        expect(on.battleForm).toEqual({ formId: ANIMAL_BEAR, rank: 2, source: 'spell', roundsRemaining: 10, tempHpGranted: 5 });
        expect(on.hitPoints.temporary).toBe(5);
        expect(isInBattleForm(on)).toBe(true);
        const r = getEffectiveArmorPenalties(on, fullPlate);
        expect([r.checkPenalty, r.speedPenalty, r.noisy]).toEqual([0, 0, false]);
        // il personaggio originale non è toccato (immutabile) e le sue statistiche non sono sovrascritte
        expect(before.battleForm).toBeUndefined();
        expect(before.hitPoints.temporary).toBe(0);
        expect(on.abilityScores).toEqual(before.abilityScores);
        expect(on.hitPoints.max).toBe(30);
    });

    it('i PF temporanei non si sommano: con 8 già presenti restano 8; con 2 salgono a 5', () => {
        const rich = activateBattleForm(wizard({ hitPoints: { current: 30, max: 30, temporary: 8 } }), { formId: ANIMAL_BEAR, rank: 2 });
        expect(rich.hitPoints.temporary).toBe(8);
        const poor = activateBattleForm(wizard({ hitPoints: { current: 30, max: 30, temporary: 2 } }), { formId: ANIMAL_BEAR, rank: 2 });
        expect(poor.hitPoints.temporary).toBe(5);
    });

    it('il rango cambia i PF temporanei (rango 4 = 15); sotto il rango dell\'effetto (rango 1 su una forma di rango 2) il personaggio resta invariato', () => {
        expect(activateBattleForm(wizard({ level: 7 }), { formId: ANIMAL_BEAR, rank: 4 }).hitPoints.temporary).toBe(15);
        const c = wizard();
        expect(activateBattleForm(c, { formId: ANIMAL_BEAR, rank: 1 })).toBe(c);
        expect(activateBattleForm(c, { formId: ANIMAL_BEAR }).battleForm?.rank).toBe(2);
    });

    it('il rango non supera ceil(livello/2): PG di livello 3 (massimo 2) con Animal Form: rango 2 ok, rango 3 rifiutato e personaggio invariato', () => {
        expect(maxBattleFormRank(wizard({ level: 3 }))).toBe(2);
        const c = wizard({ level: 3 });
        expect(activateBattleForm(c, { formId: ANIMAL_BEAR, rank: 2, source: 'spell' }).battleForm?.rank).toBe(2);
        const refused = activateBattleForm(c, { formId: ANIMAL_BEAR, rank: 3, source: 'spell' });
        expect(refused).toBe(c);
        expect(refused.battleForm).toBeUndefined();
        expect(refused.hitPoints.temporary).toBe(0);
    });

    it('l\'esenzione dal tetto dipende dall\'origine della forma (def.source), non dal source passato: Animal Form con source «feat» a livello 1 rango 2 è rifiutata', () => {
        const c = wizard({ level: 1 });
        expect(getBattleFormById(ANIMAL_BEAR)!.source).toBe('spell');
        expect(activateBattleForm(c, { formId: ANIMAL_BEAR, rank: 2, source: 'feat' })).toBe(c);
        expect(activateBattleForm(c, { formId: ANIMAL_BEAR, rank: 2 })).toBe(c); // anche senza source esplicito
    });

    it('una forma da talento si prende solo al rango della forma: a livello 1 (tetto 1) il rango proprio è accettato, un rango diverso è rifiutato', () => {
        const def = getBattleFormById(RAMPAGING_FORM)!;
        expect(def.source).toBe('feat');
        const c = wizard({ level: 1 });
        expect(maxBattleFormRank(c)).toBeLessThan(def.rank); // il tetto non si applica alle forme da talento
        expect(activateBattleForm(c, { formId: RAMPAGING_FORM }).battleForm?.rank).toBe(def.rank);
        expect(activateBattleForm(c, { formId: RAMPAGING_FORM, rank: def.rank, source: 'feat' }).battleForm?.rank).toBe(def.rank);
        expect(activateBattleForm(c, { formId: RAMPAGING_FORM, rank: def.rank + 1 })).toBe(c);
        expect(activateBattleForm(c, { formId: RAMPAGING_FORM, rank: def.rank - 1 })).toBe(c);
    });

    it('durata: 1 minuto = 10 round, Pest Form 10 minuti = 100, illimitata = nessun timer; `rounds` del chiamante vale più della forma, null = nessuna scadenza', () => {
        expect(battleFormDurationRounds(getBattleFormById(ANIMAL_BEAR)!)).toBe(10);
        expect(battleFormDurationRounds(getBattleFormById(PEST_FORM)!)).toBe(100);
        expect(battleFormDurationRounds(getBattleFormById(BOAR_FORM)!)).toBeUndefined();
        expect(activateBattleForm(wizard(), { formId: PEST_FORM }).battleForm?.roundsRemaining).toBe(100);
        expect(activateBattleForm(wizard(), { formId: BOAR_FORM }).battleForm).not.toHaveProperty('roundsRemaining');
        expect(activateBattleForm(wizard(), { formId: ANIMAL_BEAR, rounds: 100 }).battleForm?.roundsRemaining).toBe(100);
        expect(activateBattleForm(wizard(), { formId: ANIMAL_BEAR, rounds: null }).battleForm).not.toHaveProperty('roundsRemaining');
    });

    it('le scelte restano nello stato e servono ai PF temporanei (Dragon Form rango 6 = 10, rango 8 = 15)', () => {
        const dragon = activateBattleForm(wizard({ level: 11 }), { formId: DRAGON_FORM, rank: 6, choices: { dragonType: 'cinder' } });
        expect(dragon.battleForm?.choices).toEqual({ dragonType: 'cinder' });
        expect(dragon.hitPoints.temporary).toBe(10);
        expect(battleFormTempHp({ formId: DRAGON_FORM, rank: 8, choices: { dragonType: 'cinder' } })).toBe(15);
    });

    it('una seconda forma sostituisce la prima (un solo polimorfismo) e un id sconosciuto non cambia nulla', () => {
        const a = activateBattleForm(wizard(), { formId: ANIMAL_BEAR, rank: 2 });
        const b = activateBattleForm(a, { formId: PEST_FORM });
        expect(b.battleForm?.formId).toBe(PEST_FORM);
        const c = wizard();
        expect(activateBattleForm(c, { formId: 'non-esiste' })).toBe(c);
    });

    it('getActiveBattleForm restituisce stato e definizione, undefined senza forma o con id fuori catalogo', () => {
        const on = activateBattleForm(wizard(), { formId: ANIMAL_BEAR, rank: 2 });
        expect(getActiveBattleForm(on)?.def.name).toBe('Animal Form (Bear)');
        expect(getActiveBattleForm(wizard())).toBeUndefined();
        expect(getActiveBattleForm({ ...wizard(), battleForm: { formId: 'x', rank: 2, source: 'spell' } })).toBeUndefined();
    });
});

describe('deactivateBattleForm', () => {
    it('termina: il campo sparisce, le penalità tornano, i PF temporanei dati dalla forma vanno via', () => {
        const on = activateBattleForm(wizard(), { formId: ANIMAL_BEAR, rank: 2 });
        expect(on.battleForm?.tempHpGranted).toBe(5);
        const off = deactivateBattleForm(on);
        expect('battleForm' in off).toBe(false);
        expect(off.hitPoints.temporary).toBe(0);
        expect(isInBattleForm(off)).toBe(false);
        expect(getEffectiveArmorPenalties(off, fullPlate).speedPenalty).toBe(-10);
    });

    it('Orso rango 5 = 20 PF temporanei, a fine forma 0; se un\'altra fonte li ha portati a 25 restano 25; se ne ha spesi 6 (14 rimasti) vanno via anche quelli', () => {
        const on = activateBattleForm(wizard({ level: 9 }), { formId: ANIMAL_BEAR, rank: 5 });
        expect(on.hitPoints.temporary).toBe(20);
        expect(deactivateBattleForm(on).hitPoints.temporary).toBe(0);
        const raised = { ...on, hitPoints: { ...on.hitPoints, temporary: 25 } };
        expect(deactivateBattleForm(raised).hitPoints.temporary).toBe(25);
        const spent = { ...on, hitPoints: { ...on.hitPoints, temporary: 14 } };
        expect(deactivateBattleForm(spent).hitPoints.temporary).toBe(0);
    });

    it('il personaggio torna identico a prima dopo la fine della forma (stesse caratteristiche, PF e armatura)', () => {
        const before = wizard();
        const off = deactivateBattleForm(activateBattleForm(before, { formId: ANIMAL_BEAR, rank: 2 }));
        expect(off).toEqual(before);
        expect(recalculateCharacter(off).hitPoints).toEqual(recalculateCharacter(before).hitPoints);
        expect(getEffectiveArmorPenalties(off, fullPlate)).toEqual(getEffectiveArmorPenalties(before, fullPlate));
    });

    it('una forma che non ha alzato i PF temporanei (8 già presenti, la forma ne dà 5) non li toglie a fine forma', () => {
        const on = activateBattleForm(wizard({ hitPoints: { current: 30, max: 30, temporary: 8 } }), { formId: ANIMAL_BEAR, rank: 2 });
        expect(on.battleForm).not.toHaveProperty('tempHpGranted');
        expect(deactivateBattleForm(on).hitPoints.temporary).toBe(8);
    });

    it('senza forma attiva restituisce lo stesso oggetto', () => {
        const c = wizard();
        expect(deactivateBattleForm(c)).toBe(c);
    });
});

describe('tickBattleForm (inizio turno)', () => {
    it('ogni inizio turno toglie un round; 9 lasciano 1 round (PF temporanei ancora 5), il 10° spegne la forma e azzera i PF temporanei', () => {
        const start = activateBattleForm(wizard(), { formId: ANIMAL_BEAR, rank: 2 });
        let c = start;
        for (let i = 0; i < 9; i++) c = applyTurnStartEffects(c);
        expect(c.battleForm?.roundsRemaining).toBe(1);
        expect(c.hitPoints.temporary).toBe(5);
        c = applyTurnStartEffects(c);
        expect('battleForm' in c).toBe(false);
        expect(c.hitPoints.temporary).toBe(0);
    });

    it('una forma senza timer non scade mai e un personaggio senza forma resta lo stesso oggetto', () => {
        const boar = activateBattleForm(wizard(), { formId: BOAR_FORM });
        expect(tickBattleForm(boar)).toBe(boar);
        const plain = wizard();
        expect(tickBattleForm(plain)).toBe(plain);
        expect(tickTurnEffects(plain)).toBe(plain);
    });
});

describe('invarianti builder e salvataggio', () => {
    it('cambiare il livello (giù e su) non cancella lo stato della forma né i suoi PF temporanei', () => {
        const on = activateBattleForm(wizard(), { formId: ANIMAL_BEAR, rank: 2 });
        const down = recalculateCharacter({ ...on, level: 2 });
        expect(down.battleForm).toEqual(on.battleForm);
        const up = recalculateCharacter({ ...down, level: 12 });
        expect(up.battleForm).toEqual(on.battleForm);
        expect(up.hitPoints.temporary).toBe(5);
    });

    it('la riga manuale del pannello situazionale si nasconde con una forma attiva e ricompare quando termina', () => {
        const withSource = wizard({ spellcasting: { knownSpells: [ANIMAL_FORM_SPELL] } as unknown as Character['spellcasting'] });
        expect(showManualBattleFormToggle(withSource)).toBe(true);
        const on = activateBattleForm(withSource, { formId: ANIMAL_BEAR, rank: 2 });
        expect(showManualBattleFormToggle(on)).toBe(false);
        expect(showManualBattleFormToggle(deactivateBattleForm(on))).toBe(true);
    });

    it('formId fuori catalogo: nessuna forma attiva per le penalità armatura e la riga manuale resta visibile', () => {
        const withSource = wizard({ spellcasting: { knownSpells: [ANIMAL_FORM_SPELL] } as unknown as Character['spellcasting'] });
        const ghost = { ...withSource, battleForm: { formId: 'non-esiste', rank: 2, source: 'spell' as const } };
        expect(isInBattleForm(ghost)).toBe(false);
        expect(getEffectiveArmorPenalties(ghost, fullPlate).speedPenalty).toBe(-10);
        expect(showManualBattleFormToggle(ghost)).toBe(true);
    });

    it('migrateCharacter porta il rango al minimo della forma (Orso rango 1 -> 2) e lascia stare le forme fuori catalogo', () => {
        expect(migrateCharacter({ ...createEmptyCharacter(), battleForm: { formId: ANIMAL_BEAR, rank: 1, source: 'spell' } }).battleForm?.rank).toBe(2);
        expect(migrateCharacter({ ...createEmptyCharacter(), battleForm: { formId: ANIMAL_BEAR, rank: 4, source: 'spell' } }).battleForm?.rank).toBe(4);
        expect(migrateCharacter({ ...createEmptyCharacter(), battleForm: { formId: 'non-esiste', rank: 1, source: 'spell' } }).battleForm?.rank).toBe(1);
    });

    it('migrateCharacter tiene uno stato ben formato e scarta quello rotto', () => {
        const good = migrateCharacter({ ...createEmptyCharacter(), battleForm: { formId: ANIMAL_BEAR, rank: 2, source: 'spell', roundsRemaining: 7, choices: { a: 'b' } } });
        expect(good.battleForm).toEqual({ formId: ANIMAL_BEAR, rank: 2, source: 'spell', roundsRemaining: 7, choices: { a: 'b' } });
        expect(migrateCharacter({ ...createEmptyCharacter(), battleForm: { rank: 2 } }).battleForm).toBeUndefined();
        expect(migrateCharacter({ ...createEmptyCharacter(), battleForm: 'orso' }).battleForm).toBeUndefined();
        expect(migrateCharacter({ ...createEmptyCharacter(), battleForm: { formId: ANIMAL_BEAR, rank: 'due' } }).battleForm).toBeUndefined();
    });

    it('sanitizeBattleFormState: fonte sconosciuta -> spell, timer non positivo -> nessuna scadenza, scelte non stringa scartate, rango frazionario troncato', () => {
        expect(sanitizeBattleFormState({ formId: 'f', rank: 3.9, source: 'altro', roundsRemaining: -1, choices: { a: 1, b: 'x' } }))
            .toEqual({ formId: 'f', rank: 3, source: 'spell', choices: { b: 'x' } });
        expect(sanitizeBattleFormState({ formId: 'f', rank: 3, source: 'spell', tempHpGranted: 9.7 })?.tempHpGranted).toBe(9);
        expect(sanitizeBattleFormState({ formId: 'f', rank: 3, source: 'spell', tempHpGranted: -2 })).not.toHaveProperty('tempHpGranted');
        expect(sanitizeBattleFormState({ formId: 'f', rank: 0, source: 'spell' })).toBeUndefined();
        expect(sanitizeBattleFormState(null)).toBeUndefined();
    });
});
