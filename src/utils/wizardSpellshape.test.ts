import { describe, it, expect } from 'vitest';
import type { Character } from '../types/character';
import {
    armWizardSpellshape, applyWizardSpellshapeOnCast, endWizardSpellshape, setEnergyAblationType,
    getAvailableWizardSpellshapes, getWizardSpellshapeResistances, hasIrresistibleMagic, clearWizardSpellshapeReminder,
    getExplosiveArrivalType, setExplosiveArrivalType,
} from './wizardSpellshape';

const WIZARD = 'RwjIZzIxzPpUglnK';
const feat = (featId: string, level = 2) => ({ featId, level, slotType: 'class' });

const wiz = (feats: ReturnType<typeof feat>[], over: Record<string, unknown> = {}) =>
    ({ classId: WIZARD, level: 10, feats, resistances: [], ...over }) as unknown as Character;

describe('Elemental Defense / Energy Ablation: resistenza calcolata sull incantesimo lanciato', () => {
    it('disponibili solo per il Mago con il talento attivo al livello attuale', () => {
        expect(getAvailableWizardSpellshapes(wiz([]))).toEqual([]);
        expect(getAvailableWizardSpellshapes(wiz([feat('elemental-defense'), feat('energy-ablation')]))).toEqual(['elemental-defense', 'energy-ablation']);
        expect(getAvailableWizardSpellshapes(wiz([feat('elemental-defense', 12)]))).toEqual([]);
        expect(getAvailableWizardSpellshapes({ ...wiz([feat('elemental-defense')]), classId: 'altra' } as Character)).toEqual([]);
        // senza talento non si puo armare
        expect(armWizardSpellshape(wiz([]), 'energy-ablation').wizardArmedSpellshape).toBeUndefined();
    });

    it('Elemental Defense: 2 x rango contro gli elementi dell incantesimo, poi disarmato', () => {
        const armed = armWizardSpellshape(wiz([feat('elemental-defense')]), 'elemental-defense');
        expect(armed.wizardArmedSpellshape).toBe('elemental-defense');
        const out = applyWizardSpellshapeOnCast(armed, { traits: ['Fire', 'Water', 'Attack'] }, 3);
        expect(out.wizardArmedSpellshape).toBeUndefined();
        expect(getWizardSpellshapeResistances(out).map(r => [r.type, r.value, r.origin]).sort()).toEqual([['fire', 6, 'manual'], ['water', 6, 'manual']]);
    });

    it('Elemental Defense: senza tratto elementale non da nulla ma consuma l azione', () => {
        const armed = armWizardSpellshape(wiz([feat('elemental-defense')]), 'elemental-defense');
        const out = applyWizardSpellshapeOnCast(armed, { traits: ['Mental'] }, 3);
        expect(out.wizardArmedSpellshape).toBeUndefined();
        expect(out.resistances).toEqual([]);
    });

    it('Energy Ablation: resistenza pari al rango a un tipo di energia, cambiabile; cantrip al rango automatico', () => {
        const armed = armWizardSpellshape(wiz([feat('energy-ablation')]), 'energy-ablation');
        let out = applyWizardSpellshapeOnCast(armed, { traits: ['Cold', 'Fire'] }, 4);
        expect(getWizardSpellshapeResistances(out)).toMatchObject([{ type: 'cold', value: 4 }]);
        out = setEnergyAblationType(out, 'fire');
        expect(getWizardSpellshapeResistances(out)).toMatchObject([{ type: 'fire', value: 4 }]);
        expect(setEnergyAblationType(out, 'poison')).toBe(out);
        // un secondo lancio sostituisce la resistenza precedente
        const again = applyWizardSpellshapeOnCast(armWizardSpellshape(out, 'energy-ablation'), { traits: ['Acid'] }, 2);
        expect(getWizardSpellshapeResistances(again)).toMatchObject([{ type: 'acid', value: 2 }]);
    });

    it('conserva le resistenze manuali altrui e non fa nulla se non armato; endWizardSpellshape toglie solo le sue', () => {
        const manual = { id: 'm1', type: 'poison', value: 5, origin: 'manual' as const };
        const base = wiz([feat('energy-ablation')], { resistances: [manual] });
        expect(applyWizardSpellshapeOnCast(base, { traits: ['Fire'] }, 3)).toBe(base);
        const out = applyWizardSpellshapeOnCast(armWizardSpellshape(base, 'energy-ablation'), { traits: ['Fire'] }, 3);
        expect(out.resistances).toHaveLength(2);
        expect(endWizardSpellshape(out).resistances).toEqual([manual]);
    });
});

describe('Plasmaggi con promemoria al lancio', () => {
    const armedWith = (featId: string, kind: Parameters<typeof armWizardSpellshape>[1], level = 14) =>
        armWizardSpellshape(wiz([feat(featId, 8)], { level }), kind);

    it('Forcible Energy: solo con danno energetico del tipo ammesso', () => {
        const ok = applyWizardSpellshapeOnCast(armedWith('forcible-energy', 'forcible-energy'), { traits: ['fire'], damage: '6d6 fire' }, 3);
        expect(ok.wizardArmedSpellshape).toBeUndefined();
        expect(ok.wizardSpellshapeReminder?.en).toContain('weakness 5 to fire');
        const no = applyWizardSpellshapeOnCast(armedWith('forcible-energy', 'forcible-energy'), { traits: ['mental'], damage: '2d6 mental' }, 3);
        expect(no.wizardSpellshapeReminder).toBeUndefined();
    });

    it('Dizzying Spell: TS Volonta a bersaglio singolo, non ad area', () => {
        expect(applyWizardSpellshapeOnCast(armedWith('dizzying-spell', 'dizzying-spell'), { save: 'will', area: null }, 4).wizardSpellshapeReminder?.en).toContain('Stupefied 2');
        expect(applyWizardSpellshapeOnCast(armedWith('dizzying-spell', 'dizzying-spell'), { save: 'will', area: '30-foot burst' }, 4).wizardSpellshapeReminder).toBeUndefined();
        expect(applyWizardSpellshapeOnCast(armedWith('dizzying-spell', 'dizzying-spell'), { save: 'reflex' }, 4).wizardSpellshapeReminder).toBeUndefined();
    });

    it('Secondary Detonation Array: rango d6, tipo dell incantesimo (force se manca), richiede area, danno, nessuna durata', () => {
        const a = applyWizardSpellshapeOnCast(armedWith('secondary-detonation-array', 'secondary-detonation'), { damage: '8d6 fire', area: '20-foot burst', duration: '' }, 5);
        expect(a.wizardSpellshapeReminder?.en).toContain('5d6 fire');
        const b = applyWizardSpellshapeOnCast(armedWith('secondary-detonation-array', 'secondary-detonation'), { damage: '4d6 bludgeoning', area: '20-foot burst' }, 5);
        expect(b.wizardSpellshapeReminder?.en).toContain('5d6 force');
        expect(applyWizardSpellshapeOnCast(armedWith('secondary-detonation-array', 'secondary-detonation'), { damage: '4d6 fire', area: '20-foot burst', duration: '1 minute' }, 5).wizardSpellshapeReminder).toBeUndefined();
    });

    it('Knockback Spell: area burst/cone/emanation/line, senza durata, TS Riflessi o Tempra', () => {
        expect(applyWizardSpellshapeOnCast(armedWith('knockback-spell', 'knockback-spell'), { area: '30-foot cone', save: 'basic reflex', duration: '' }, 3).wizardSpellshapeReminder?.en).toContain('5 feet');
        expect(applyWizardSpellshapeOnCast(armedWith('knockback-spell', 'knockback-spell'), { area: '30-foot cone', save: 'will' }, 3).wizardSpellshapeReminder).toBeUndefined();
    });

    it('Explosive Arrival: solo con tratto summon', () => {
        expect(applyWizardSpellshapeOnCast(armedWith('explosive-arrival', 'explosive-arrival'), { traits: ['Summon', 'Conjuration'] }, 4).wizardSpellshapeReminder?.it).toContain('4d4');
        expect(applyWizardSpellshapeOnCast(armedWith('explosive-arrival', 'explosive-arrival'), { traits: ['fire'] }, 4).wizardSpellshapeReminder).toBeUndefined();
    });

    it('Explosive Arrival: il tipo di danno è una scelta del momento (fuoco predefinito), nel promemoria, e si perde al lancio, al disarmo e armando altro', () => {
        const base = armedWith('explosive-arrival', 'explosive-arrival');
        expect(getExplosiveArrivalType(base)).toBe('fire');
        expect(applyWizardSpellshapeOnCast(base, { traits: ['summon'] }, 4).wizardSpellshapeReminder?.en).toContain('4d4 fire');
        expect(setExplosiveArrivalType(base, 'force'), 'force non è tra i tipi della descrizione').toBe(base);
        expect(setExplosiveArrivalType(wiz([]), 'acid').armedSpellshapeDamage, 'non armato: nessun effetto').toBeUndefined();
        const spirit = setExplosiveArrivalType(base, 'spirit');
        expect(getExplosiveArrivalType(spirit)).toBe('spirit');
        const cast = applyWizardSpellshapeOnCast(spirit, { traits: ['summon'] }, 4);
        expect(cast.wizardSpellshapeReminder?.it).toContain('4d4 spirituale');
        expect(cast.wizardSpellshapeReminder?.en).toContain('4d4 spirit');
        expect(cast.armedSpellshapeDamage).toBeUndefined();
        expect(applyWizardSpellshapeOnCast(spirit, { traits: ['fire'] }, 4).armedSpellshapeDamage, 'un altro incantesimo: il beneficio è perso').toBeUndefined();
        expect(armWizardSpellshape(spirit, undefined).armedSpellshapeDamage).toBeUndefined();
        expect(armWizardSpellshape(spirit, 'explosive-arrival').armedSpellshapeDamage, 'riarmare riparte dal predefinito').toBeUndefined();
    });

    it('Irresistible Magic passivo; il promemoria si ripulisce', () => {
        expect(hasIrresistibleMagic(wiz([feat('irresistible-magic', 6)]))).toBe(true);
        expect(hasIrresistibleMagic(wiz([]))).toBe(false);
        const c = applyWizardSpellshapeOnCast(armedWith('explosive-arrival', 'explosive-arrival'), { traits: ['summon'] }, 2);
        expect(clearWizardSpellshapeReminder(c).wizardSpellshapeReminder).toBeUndefined();
    });
});
