import { describe, expect, it } from 'vitest';
import { loadCreature } from '../data/creatureIndex';
import { createGMMonster, type GMMonster } from '../data/gmMonsters';
import { foundryCreatureToGMMonster } from './foundryCreatureToGMMonster';
import {
    adjustActionText, adjustAttackDamage, adjustedLevel, adjustmentRefusal, applyAdjustment, hpAdjustment, isAdjusted,
} from './monsterAdjustments';

async function archived(id: string): Promise<GMMonster> {
    const creature = await loadCreature(id);
    if (!creature) throw new Error(`creatura mancante: ${id}`);
    return foundryCreatureToGMMonster(creature, { id: `db:${id}` });
}

function okResult(monster: GMMonster, kind: 'elite' | 'weak') {
    const result = applyAdjustment(monster, kind);
    if (!result.ok) throw new Error(`rifiutato: ${result.reason}`);
    return result;
}

describe('monsterAdjustments - tabelle del manuale (Monster Core pp. 6-7)', () => {
    it('livello: elite +1 (+2 se -1 o 0); weak -1 (-2 se 1)', () => {
        expect([-1, 0, 1, 5].map(level => adjustedLevel(level, 'elite'))).toEqual([1, 2, 2, 6]);
        expect([0, 1, 2, 5].map(level => adjustedLevel(level, 'weak'))).toEqual([-1, -1, 1, 4]);
    });

    it('PF elite per fascia del livello iniziale: 1 o meno +10, 2-4 +15, 5-19 +20, 20+ +30', () => {
        expect([-1, 0, 1, 2, 4, 5, 19, 20, 25].map(level => hpAdjustment(level, 'elite'))).toEqual([10, 10, 10, 15, 15, 20, 20, 30, 30]);
    });

    it('PF weak per fascia: 1-2 -10, 3-5 -15, 6-20 -20, 21+ -30 (livello 0 senza riga: -10)', () => {
        expect([0, 1, 2, 3, 5, 6, 20, 21].map(level => hpAdjustment(level, 'weak'))).toEqual([-10, -10, -10, -15, -15, -20, -20, -30]);
    });
});

describe('monsterAdjustments - applyAdjustment', () => {
    it('goblin (livello -1) elite: livello 1, PF +10, CA/TS/Percezione/abilita +2, attacco +2 e danno +2, nome una volta', async () => {
        const goblin = await archived('goblin-warrior');
        const { monster } = okResult(goblin, 'elite');
        expect(monster.level).toBe(1);
        expect(monster.hp).toBe(goblin.hp + 10);
        expect(monster.ac).toBe(goblin.ac + 2);
        expect(monster.fortitude).toBe(goblin.fortitude + 2);
        expect(monster.reflex).toBe(goblin.reflex + 2);
        expect(monster.will).toBe(goblin.will + 2);
        expect(monster.perception).toBe(goblin.perception + 2);
        expect(monster.skills).toBe('Acrobatics +7, Athletics +4, Nature +3, Stealth +7');
        expect(monster.attacks[0]).toMatchObject({ name: 'Dogslicer', bonus: goblin.attacks[0].bonus + 2, damage: '1d6+2 slashing' });
        expect(monster.name).toBe('Goblin Warrior (Elite)');
        // QA n243b FL2: una copia dell'archivio parte dal nome tradotto delle tabelle (prima «Goblin Warrior (Élite)»)
        expect(monster.nameIt).toBe('Guerriero Goblin (Élite)');
        expect(monster.adjustment).toBe('elite');
        expect(monster.name.match(/Elite/g)).toHaveLength(1);
    });

    it('non modifica l\'originale', async () => {
        const goblin = await archived('goblin-warrior');
        const before = JSON.stringify(goblin);
        applyAdjustment(goblin, 'elite');
        expect(JSON.stringify(goblin)).toBe(before);
    });

    it('doppio elite e rifiutato; debole su elite e rifiutato; il nome non si ripete', async () => {
        const goblin = await archived('goblin-warrior');
        const elite = okResult(goblin, 'elite').monster;
        expect(applyAdjustment(elite, 'elite')).toEqual({ ok: false, reason: 'already-adjusted' });
        expect(applyAdjustment(elite, 'weak')).toEqual({ ok: false, reason: 'already-adjusted' });
        expect(isAdjusted(goblin)).toBe(false);
    });

    it('una creatura che si chiama gia "Elite ..." nell\'archivio non si rende elite di nuovo', async () => {
        const named: GMMonster = { ...createGMMonster(), name: 'Elite Animated Flame', level: 3 };
        expect(adjustmentRefusal(named, 'elite')).toBe('already-adjusted');
        expect(adjustmentRefusal({ ...createGMMonster(), name: 'Orc', nameIt: 'Orco (Debole)' }, 'weak')).toBe('already-adjusted');
        expect(adjustmentRefusal({ ...createGMMonster(), name: 'Elitist Guard' }, 'elite')).toBeNull();
    });

    it('weak sotto il livello minimo e rifiutato (livello -1)', async () => {
        const goblin = await archived('goblin-warrior');
        expect(applyAdjustment(goblin, 'weak')).toEqual({ ok: false, reason: 'min-level' });
    });

    it('aapoph (livello 6, PF 120, CA 24): elite -> livello 7, PF 140, CA 26, nota CA, abilita, Colpi', async () => {
        const aapoph = await archived('aapoph-granitescale');
        const { monster, changes } = okResult(aapoph, 'elite');
        expect(monster).toMatchObject({ level: 7, hp: 140, ac: 26, perception: 15, fortitude: 18, reflex: 16, will: 13 });
        expect(monster.acNote).toBe('(24 with shed scales)');
        expect(monster.skills).toBe('Acrobatics +16, Athletics +17, Intimidation +17');
        expect(monster.attacks.map(attack => attack.bonus)).toEqual([19, 19, 18]);
        expect(monster.attacks[0].damage).toBe('1d8+13 piercing');
        expect(monster.attacks[1].damage).toBe('1d8+13 piercing plus serpentfolk venom');
        expect(changes.find(change => change.kind === 'hp')).toEqual({ kind: 'hp', from: 120, to: 140 });
    });

    it('aapoph weak: livello 5, PF -20 (livello iniziale 6), CA 22, danno -2', async () => {
        const aapoph = await archived('aapoph-granitescale');
        const { monster } = okResult(aapoph, 'weak');
        expect(monster).toMatchObject({ level: 5, hp: 100, ac: 22, adjustment: 'weak' });
        expect(monster.attacks[0].damage).toBe('1d8+9 piercing');
        expect(monster.name).toBe('Aapoph Granitescale (Weak)');
        expect(monster.nameIt).toBe('Aapoph Squamagranito (Debole)');
    });

    it('la CD nel testo di un\'afflizione sale di 2, ma il suo danno a stadi non cambia', async () => {
        const aapoph = await archived('aapoph-granitescale');
        const { monster } = okResult(aapoph, 'elite');
        const venom = monster.actions.find(action => action.name === 'Serpentfolk Venom');
        expect(venom?.text).toContain('DC 24');
        expect(venom?.text).toContain('Stage 1 1d4 poison damage');
        expect(monster.actions.find(action => action.name === 'Chipping Scales')?.text).toBe(aapoph.actions.find(action => action.name === 'Chipping Scales')?.text);
    });

    it('incantatore (Dark Naga): CD e attacco degli incantesimi +2 e la nota che il danno degli incantesimi e a mano', async () => {
        const naga = await archived('dark-naga');
        const { monster, notes } = okResult(naga, 'elite');
        expect(monster.spellcasting?.[0].dc).toBe((naga.spellcasting?.[0].dc ?? 0) + 2);
        expect(monster.spellcasting?.[0].attack).toBe((naga.spellcasting?.[0].attack ?? 0) + 2);
        expect(notes.map(note => note.key)).toContain('spells');
    });

    it('debole: le CD e le abilita scendono, e un modificatore -1 diventa -3', () => {
        const monster: GMMonster = { ...createGMMonster(), name: 'Test', level: 4, hp: 60, skills: 'Stealth +10, Society -1', attacks: [{ name: 'Claw', bonus: 10, damage: '1d6 slashing', traits: '' }] };
        const { monster: weak } = okResult(monster, 'weak');
        expect(weak.skills).toBe('Stealth +8, Society -3');
        expect(weak.attacks[0].damage).toBe('1d6-2 slashing');
        expect(weak.hp).toBe(45);
    });

    it('i PF non scendono sotto 1', () => {
        const monster: GMMonster = { ...createGMMonster(), name: 'Rat', level: 2, hp: 5 };
        expect(okResult(monster, 'weak').monster.hp).toBe(1);
    });
});

describe('monsterAdjustments - testi di danno', () => {
    it('Colpo: la variazione va sul primo pezzo con dadi, mai sul persistente o sullo splash', () => {
        expect(adjustAttackDamage('2d8+5 piercing plus dark naga venom', 2)).toBe('2d8+7 piercing plus dark naga venom');
        expect(adjustAttackDamage('4d6 fire plus 2d6 persistent fire', 2)).toBe('4d6+2 fire plus 2d6 persistent fire');
        expect(adjustAttackDamage('2d6 persistent fire plus 1d6 fire', 2)).toBe('2d6 persistent fire plus 1d6+2 fire');
        expect(adjustAttackDamage('1d6+2 bludgeoning', -2)).toBe('1d6 bludgeoning');
        expect(adjustAttackDamage('frightful presence', 2)).toBe('frightful presence');
    });

    it('azione: danno +2, +4 a uso limitato; persistente e splash invariati; CD +2', () => {
        const plain = adjustActionText('The dragon spews 3d6 fire damage. DC 25 basic Reflex.', 2, false);
        expect(plain.text).toBe('The dragon spews 3d6+2 fire damage. DC 27 basic Reflex.');
        const limited = adjustActionText('Frequency once per day Effect 8d6 fire damage, DC 30', 2, true);
        expect(limited.text).toBe('Frequency once per day Effect 8d6+4 fire damage, DC 32');
        expect(adjustActionText('takes 2d6 persistent fire damage', 2, false).text).toBe('takes 2d6 persistent fire damage');
    });

    it('le prove semplici («Flat DC 5») non cambiano; le CD normali si', () => {
        const flat = adjustActionText('Flat DC 5 or the target is blinded. Fortitude DC 20.', 2, false);
        expect(flat.text).toBe('Flat DC 5 or the target is blinded. Fortitude DC 22.');
        expect(flat.fragments).toEqual([{ from: 'DC 20', to: 'DC 22' }]);
    });

    it('il danno aggiuntivo di un Colpo non prende un secondo ±2 (il Colpo ha gia il suo su attack.damage)', () => {
        expect(adjustActionText('This Strike deals an additional 1d6 fire damage and 1d6 precision damage.', 2, false).text)
            .toBe('This Strike deals an additional 1d6 fire damage and 1d6 precision damage.');
        expect(adjustActionText('extra 2d4 acid damage', -2, false).text).toBe('extra 2d4 acid damage');
    });

    it('il nome: Weak/Elite come parola ovunque, ma non dopo un articolo (nome proprio)', () => {
        const named = (name: string) => ({ ...createGMMonster(), name });
        expect(isAdjusted(named('Injured Weak Otyugh'))).toBe(true);
        expect(isAdjusted(named('Elite Cave Bear (PFS 4-07)'))).toBe(true);
        expect(isAdjusted(named('The Elite Appraiser'))).toBe(false);
        expect(isAdjusted(named('Weakling'))).toBe(false);
        expect(isAdjusted({ ...createGMMonster(), name: 'Orc', nameIt: 'Orco (Élite)' })).toBe(true);
    });

    it('sensi con bonus assoluti: nota nell\'anteprima, valore invariato', () => {
        const monster: GMMonster = { ...createGMMonster(), name: 'Seer', level: 3, hp: 40, senses: 'darkvision; +20 to detect lies' };
        const result = okResult(monster, 'elite');
        expect(result.monster.senses).toBe('darkvision; +20 to detect lies');
        expect(result.notes).toContainEqual({ key: 'sensesNote', detail: 'darkvision; +20 to detect lies' });
        expect(okResult({ ...monster, senses: 'darkvision 60 ft' }, 'elite').notes.map(note => note.key)).not.toContain('sensesNote');
    });

    it('CD e attacco degli incantesimi portano tradizione e tipo della voce', async () => {
        const naga = await archived('dark-naga');
        const dc = okResult(naga, 'elite').changes.filter(change => change.kind === 'spellDc');
        expect(dc.length).toBeGreaterThan(0);
        expect(dc[0]).toMatchObject({ tradition: naga.spellcasting![0].tradition, castingKind: naga.spellcasting![0].kind });
        expect(adjustActionText('Effect 8d6 fire damage', -2, true).text).toBe('Effect 8d6-4 fire damage');
    });
});
