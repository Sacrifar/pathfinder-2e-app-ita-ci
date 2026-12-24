/**
 * Note con esito, fase 1: Confident Finisher (il fallimento infligge META' della Precisione dei finalizzatori: dado e regola), Precise Finisher (la stessa
 * cosa ma INTERA: sostituisce la metà, mai le due insieme: nei dati la nota di Confident ha `not feat:precise-finisher`) e Retreating Finisher (un Passo
 * gratuito sul fallimento: una nota per esito sul tiro). Player Core 2: Confident Finisher (azione, Strike con effetto sul fallimento), Precise Finisher e Retreating
 * Finisher (talenti); Flying Blade li estende al Colpo lanciato entro il 1° incremento (arma agile o finesse). Il Colpo di un finalizzatore richiede il panache.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat, type EquippedItem } from '../types';
import { getFeats, getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { setSituationToggle } from './situationalToggles';
import { buildWeaponStrikeViews } from './weaponStrikeView';
import { resolveWeaponStrike } from './thrownStrike';
import { buildCheckRollDegree } from './checkRollDegree';
import { applyArmedModifiers, clearArmedModifiers, getArmedModifiers, previewArmedToFormula, setArmedModifier, takeHalfOnMissModifier } from './optionalRollStore';
import { getPreciseStrikeFinisherDice } from './swashbucklerPanache';
import { localizeSourceName } from './sourceNameLabel';
import type { OptionalRollModifier } from './situationalEffects';
import type { WeaponRollData } from '../types/dice';
import { afterEach } from 'vitest';

afterEach(() => clearArmedModifiers());

type Form = 'slug' | 'id';
const featEntry = (name: string, form: Form = 'slug'): CharacterFeat => {
    const f = getFeats().find(x => x.name === name);
    if (!f) throw new Error(`feat ${name} not found`);
    return { featId: form === 'slug' ? f.id : (f.rawId || f.id), level: Number(f.level) || 1, source: 'class', slotType: 'class' };
};
const weaponOf = (name: string) => getWeapons().find(w => w.name === name)!;
const swash = (level: number, names: string[], opts: { panache?: boolean; form?: Form } = {}): Character => {
    const base = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Swashbuckler')!, level, feats: names.map(n => featEntry(n, opts.form ?? 'slug')) } as Character);
    return opts.panache === false ? base : recalculateCharacter(setSituationToggle(base, 'self:effect:panache', true));
};
const dataOf = (c: Character, name: string): WeaponRollData => {
    const w = weaponOf(name);
    const item = { id: w.id, instanceId: `${w.id}-1`, quantity: 1, wielded: true } as unknown as EquippedItem;
    const v = buildWeaponStrikeViews(c, w, item, false, () => '');
    return { weaponId: w.id, scopeKey: 'k', weaponName: name, damageType: w.damageType, isTwoHanded: false, isAgile: true, ...v.view, range: v.range, ...(v.thrown ? { thrown: v.thrown } : {}) } as unknown as WeaponRollData;
};
const at = (d: WeaponRollData, n: number, source: string): OptionalRollModifier[] => (resolveWeaponStrike(d, n).optionalModifiers ?? []).filter(m => m.source === source);
const confident = (d: WeaponRollData, n: number) => at(d, n, 'Confident Finisher');
const retreating = (d: WeaponRollData, n: number) => at(d, n, 'Retreating Finisher');

describe('Confident Finisher: sul fallimento META\' degli Nd6 della Precisione dei finalizzatori', () => {
    it('Spadaccino 14° con lo stocco (finesse): un solo tick sul danno, dado Nd6 con N dalla Precisione, meta\' sul fallimento, tipo di precisione; con le condizioni del finalizzatore', () => {
        const c = swash(14, []);
        const n = getPreciseStrikeFinisherDice(c);
        expect(n).toBe(5);
        const [m, ...rest] = confident(dataOf(c, 'Rapier'), 0);
        expect(rest).toHaveLength(0);
        expect(m).toMatchObject({ selectors: ['damage'], dice: '5d6', bonus: 0, bonusType: 'precision', halfOnMiss: true, sourceIt: 'Finalizzatore Sicuro' });
        expect(m.fullOnMiss).toBeUndefined();
        expect(m.conditions).toEqual(['finisher', 'attack-failure']);
    });

    it('con Precise Finisher lo stesso tick e\' INTERO sul fallimento (mai la metà insieme: un solo tick, non due)', () => {
        const c = swash(14, ['Precise Finisher']);
        const ticks = confident(dataOf(c, 'Rapier'), 0);
        expect(ticks).toHaveLength(1);
        expect(ticks[0]).toMatchObject({ dice: '5d6', fullOnMiss: true });
        expect(ticks[0].halfOnMiss).toBeUndefined();
        expect(ticks[0].sourceIt).toBe('Finalizzatore Preciso');
    });

    it('lanciato con Flying Blade: pugnale al 1° incremento si (condizione tolta), dal 2° no; senza Flying Blade no', () => {
        const d = dataOf(swash(14, ['Flying Blade']), 'Dagger');
        expect(confident(d, 0)).toHaveLength(1);
        expect(confident(d, 1)).toHaveLength(1);
        expect(confident(d, 1)[0].conditions).toEqual(['finisher', 'attack-failure']);
        for (const n of [2, 3, 6]) expect(confident(d, n), `incremento ${n}`).toHaveLength(0);
        const noBlade = dataOf(swash(14, []), 'Dagger');
        expect(confident(noBlade, 0)).toHaveLength(1);
        expect(confident(noBlade, 1)).toHaveLength(0);
    });

    it('mai per un\'arma ne\' agile ne\' finesse (Spada Lunga), mai per l\'arco, mai senza panache, mai per chi non e\' uno Spadaccino', () => {
        const c = swash(14, ['Flying Blade']);
        for (const name of ['Longsword', 'Shortbow', 'Javelin']) for (const n of [0, 1]) expect(confident(dataOf(c, name), n), `${name} ${n}`).toHaveLength(0);
        expect(confident(dataOf(swash(14, [], { panache: false }), 'Rapier'), 0)).toHaveLength(0);
        const fighter = recalculateCharacter(setSituationToggle(recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 14 } as Character), 'self:effect:panache', true));
        expect(confident(dataOf(fighter, 'Rapier'), 0)).toHaveLength(0);
    });

    it('i talenti salvati per _id valgono come per slug', () => {
        const c = swash(14, ['Precise Finisher', 'Flying Blade'], { form: 'id' });
        expect(confident(dataOf(c, 'Rapier'), 0)[0]).toMatchObject({ fullOnMiss: true });
        expect(confident(dataOf(c, 'Dagger'), 1)).toHaveLength(1);
    });
});

describe('Retreating Finisher: nota sul fallimento (Passo gratuito), un tick sul tiro con una nota per esito', () => {
    it('con il talento, il panache e un\'arma agile o finesse: un tick a zero sul tiro con la nota del fallimento (EN e IT)', () => {
        const [m, ...rest] = retreating(dataOf(swash(14, ['Retreating Finisher']), 'Rapier'), 0);
        expect(rest).toHaveLength(0);
        expect(m).toMatchObject({ bonus: 0, selectors: ['attack'], sourceIt: 'Finalizzatore in Ritirata', conditions: ['finisher'] });
        expect(m.outcomeNotes).toEqual([{ outcomes: ['failure'], insteadOn: ['success', 'criticalSuccess'], text: expect.stringMatching(/Step/), textIt: expect.stringMatching(/Passo/) }]);
        expect(m.dice).toBeUndefined();
    });

    it('lanciato: 1° incremento si, 2° no; senza il talento, senza panache, Spada Lunga: no', () => {
        const d = dataOf(swash(14, ['Flying Blade', 'Retreating Finisher']), 'Dagger');
        expect(retreating(d, 1)).toHaveLength(1);
        expect(retreating(d, 2)).toHaveLength(0);
        expect(retreating(dataOf(swash(14, []), 'Rapier'), 0)).toHaveLength(0);
        expect(retreating(dataOf(swash(14, ['Retreating Finisher'], { panache: false }), 'Rapier'), 0)).toHaveLength(0);
        expect(retreating(dataOf(swash(14, ['Retreating Finisher']), 'Longsword'), 0)).toHaveLength(0);
    });
});

describe('Finalizzatore in Ritirata e Finalizzatore Sicuro sono due azioni: mai armati insieme', () => {
    it('armare l\'uno spegne l\'altro (e viceversa), anche con gli id col prefisso dell\'arma', () => {
        const d = dataOf(swash(14, ['Retreating Finisher']), 'Rapier');
        const [conf] = confident(d, 0);
        const [retr] = retreating(d, 0);
        setArmedModifier(conf, true);
        setArmedModifier(retr, true);
        expect(getArmedModifiers().map(m => m.id)).toEqual([retr.id]);
        setArmedModifier(conf, true);
        expect(getArmedModifiers().map(m => m.id)).toEqual([conf.id]);
    });

    it('senza Finalizzatore in Ritirata il tick di Sicuro non ha esclusioni; con Precise Finisher il nome del tick e\' quello del talento che lo rende intero', () => {
        const [plain] = confident(dataOf(swash(14, []), 'Rapier'), 0);
        expect(plain.exclusiveWith).toBeUndefined();
        const [full] = confident(dataOf(swash(14, ['Precise Finisher']), 'Rapier'), 0);
        expect(full).toMatchObject({ name: 'Precise Finisher', fullOnMiss: true });
        expect(plain.name).toBe('Confident Finisher');
    });
});

describe('Fiducia Eterna (privilegio di classe, 19°): da li\' ogni finalizzatore ha anche l\'effetto sul fallimento di Sicuro', () => {
    it('al 19° i due tick si armano insieme (Ritirata + l\'effetto di Sicuro); sotto il 19° restano alternativi', () => {
        const arm = (level: number) => {
            const d = dataOf(swash(level, ['Retreating Finisher']), 'Rapier');
            const conf = confident(d, 0)[0], retr = retreating(d, 0)[0];
            clearArmedModifiers();
            setArmedModifier(conf, true); setArmedModifier(retr, true);
            return getArmedModifiers().map(m => m.id);
        };
        expect(arm(18)).toHaveLength(1);
        expect(arm(19)).toHaveLength(2);
        expect(arm(20)).toHaveLength(2);
    });

    it('al 19° i tick non dichiarano esclusioni', () => {
        const d = dataOf(swash(19, ['Retreating Finisher']), 'Rapier');
        expect(confident(d, 0)[0].exclusiveWith).toBeUndefined();
        expect(retreating(d, 0)[0].exclusiveWith ?? []).toEqual([]);
    });
});

describe('se il finalizzatore riesce si puo\' scegliere invece l\'effetto del fallimento (PC2: «you can still choose to apply the failure effect instead»)', () => {
    it('la nota del Passo vale sul fallimento e, come scelta, su successo e successo critico; mai sul fallimento critico', () => {
        const [m] = retreating(dataOf(swash(14, ['Retreating Finisher']), 'Rapier'), 0);
        expect(m.outcomeNotes![0].outcomes).toEqual(['failure']);
        expect(m.outcomeNotes![0].insteadOn).toEqual(['success', 'criticalSuccess']);
    });
});

describe('Stratagemma Certo: il tick si chiama come il talento (l\'etichetta del tiro lo traduce e dice cosa si tira)', () => {
    it('nome «Certain Stratagem» (non «Certain Stratagem (miss)») e tradotto da localizeSourceName', () => {
        const c = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Investigator')!, level: 5, feats: [featEntry('Certain Stratagem')] } as Character);
        const m = (dataOf(c, 'Rapier').optionalModifiers ?? []).find(t => t.source === 'Certain Stratagem' && t.halfOnMiss);
        expect(m?.name).toBe('Certain Stratagem');
        expect(localizeSourceName(m!.name, 'it')).not.toBe('Certain Stratagem');
    });
});

describe('termine: Finisher = «Finalizzatore» (anche nei finalizzatori che non sono questi)', () => {
    it('Finalizzatore Sanguinante e Finalizzatore Doppio, mai «Finale …»', () => {
        const c = swash(14, ['Bleeding Finisher', 'Dual Finisher']);
        const bleed = (dataOf(c, 'Rapier').optionalModifiers ?? []).find(t => t.id.endsWith('swashbuckler:bleeding-finisher'));
        expect(bleed?.sourceIt).toMatch(/^Finalizzatore Sanguinante/);
        const dual = (dataOf(c, 'Longsword').optionalModifiers ?? []).find(t => t.id.endsWith('swashbuckler:dual-finisher-second'));
        expect(dual?.sourceIt).toMatch(/^Finalizzatore Doppio/);
    });
});

describe('etichetta del tiro con un tick a zero', () => {
    it('il tick di Finalizzatore in Ritirata si scrive col solo nome: niente «+0»', () => {
        const [m] = retreating(dataOf(swash(14, ['Retreating Finisher']), 'Rapier'), 0);
        setArmedModifier({ ...m, id: 'weapon:k|retreating' }, true);
        const { labelSuffix } = applyArmedModifiers('attack', 10, [], 'k');
        expect(labelSuffix).toContain('Retreating Finisher');
        expect(labelSuffix).not.toContain('+0');
    });
});

describe('buildCheckRollDegree raccoglie le note per esito dei ticks usati dal tiro', () => {
    it('le note dei ticks usati (con la fonte, EN e IT), nessuna chiave se nessun tick le ha', () => {
        const [retreatingTick] = retreating(dataOf(swash(14, ['Retreating Finisher']), 'Rapier'), 0);
        const roll = buildCheckRollDegree([retreatingTick], 'ac');
        expect(roll.notes).toEqual([{ outcomes: ['failure'], insteadOn: ['success', 'criticalSuccess'], text: expect.stringMatching(/Step/), textIt: expect.stringMatching(/Passo/), source: 'Retreating Finisher', sourceIt: 'Finalizzatore in Ritirata' }]);
        expect(buildCheckRollDegree([], 'ac')).not.toHaveProperty('notes');
    });
});

describe('fullOnMiss: come halfOnMiss ma i dadi interi (Precise Finisher), mai nel danno normale', () => {
    const tick = (over: Partial<OptionalRollModifier>): OptionalRollModifier => ({ id: 'weapon:k|t', name: 'Tick', bonus: 0, dice: '5d6', bonusType: 'precision', selectors: ['damage'], conditions: [], source: 'Tick', ...over });

    it('un tick fullOnMiss non entra mai nella formula normale ne\' nell\'anteprima; viene preso (e consumato) come quello a meta\'', () => {
        const full = tick({ fullOnMiss: true });
        setArmedModifier(full, true);
        expect(previewArmedToFormula('damage', '1d6+4', [], 'k').formula).toBe('1d6+4');
        const taken = takeHalfOnMissModifier('damage', 'k');
        expect(taken).toBe(full);
        expect(takeHalfOnMissModifier('damage', 'k')).toBeUndefined();
    });

    it('Certain Stratagem (halfOnMiss) invariato: preso e non nella formula', () => {
        const half = tick({ halfOnMiss: true, id: 'weapon:k|h' });
        setArmedModifier(half, true);
        expect(previewArmedToFormula('damage', '1d6+4', [], 'k').formula).toBe('1d6+4');
        expect(takeHalfOnMissModifier('damage', 'k')).toBe(half);
    });
});
