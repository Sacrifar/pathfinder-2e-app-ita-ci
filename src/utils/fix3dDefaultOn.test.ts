// Lotto 3D-fix A e C: spunte e scelte che partono dal valore del testo (Gemma della Fronte, Il Nano d'Ottone, aure continue)
import { describe, expect, it } from 'vitest';
import { getAncestries, getClasses, getFeats, getGear, getWeapons } from '../data/pf2e-loader';
import { applyWeaponOwnDamageType } from './weaponOwnRules';
import { createEmptyCharacter, type Character } from '../types';
import { recalculateCharacter } from './characterRecalculator';
import { collectSituationalEffects } from './situationalEffects';
import { isToggleOn, setSituationToggle } from './situationalToggles';
import { getAllyOffers } from './allyOffers';
import { getItemSelections } from './itemRuleChoices';
import { getTactics } from '../data/tactics';

const sheet = (extra: Record<string, unknown> = {}): Character => recalculateCharacter({ ...createEmptyCharacter(), level: 20, ...extra } as unknown as Character);
const feat = (name: string, level = 1) => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'bonus' };
};
const classId = (name: string) => getClasses().find(c => c.name === name)!.id;
const worn = (name: string, extra: object = {}) => ({ id: getGear().find(g => g.name === name)!.id, instanceId: name, name, bulk: 0, quantity: 1, invested: true, worn: true, ...extra });
const resistance = (c: Character, type: string) => (c.resistances ?? []).find(r => r.type === type) as { value: number; conditional?: boolean } | undefined;
const row = (c: Character, atom: string) => collectSituationalEffects(c).groups.find(g => g.toggle === atom);

describe('D1: Gemma della Fronte addosso (Gioiello Protettore)', () => {
    const build = () => sheet({ feats: [feat('Warding Jewel')], equipment: [worn('Head Gem')] });

    it('le resistenze del talento restano, non condizionali, e la riga è accesa', () => {
        const c = build();
        expect(resistance(c, 'piercing')).toMatchObject({ value: 5 });
        expect(resistance(c, 'piercing')?.conditional).toBeFalsy();
        expect(resistance(c, 'slashing')).toMatchObject({ value: 4 });
        expect(row(c, 'has-sarangay-head-gem')?.on).toBe(true);
    });

    it('si può spegnere (gemma persa) e resta spenta dopo il ricalcolo; riaccesa torna', () => {
        const off = recalculateCharacter(setSituationToggle(build(), 'has-sarangay-head-gem', false));
        expect(off.activeToggles).toContain('off:has-sarangay-head-gem');
        expect(resistance(off, 'piercing')).toBeUndefined();
        const on = recalculateCharacter(setSituationToggle(off, 'has-sarangay-head-gem', true));
        expect(on.activeToggles).not.toContain('off:has-sarangay-head-gem');
        expect(resistance(on, 'piercing')).toMatchObject({ value: 5 });
    });
});

// «While you possess your head gem» (Tian Xia Character Guide): ogni sarangay ha la gemma (privilegio Head Gem), con o senza l'oggetto in inventario
describe('D1: ogni sarangay possiede la sua gemma', () => {
    const sarangay = (extra: Record<string, unknown> = {}) => sheet({ ancestryId: getAncestries().find(a => a.name === 'Sarangay')!.id, feats: [feat('Warding Jewel', 5)], ...extra });

    it.each([
        ['senza oggetto', {}],
        ['con la gemma non indossata', { equipment: [worn('Head Gem', { worn: false, invested: false })] }],
        ['con la gemma addosso', { equipment: [worn('Head Gem')] }],
    ])('%s: resistenze piene, non condizionali, e la riga accesa', (_label, extra) => {
        const c = sarangay(extra as Record<string, unknown>);
        expect(resistance(c, 'piercing')).toMatchObject({ value: 5 });
        expect(resistance(c, 'piercing')?.conditional).toBeFalsy();
        expect(resistance(c, 'slashing')).toMatchObject({ value: 4 });
        expect(resistance(c, 'slashing')?.conditional).toBeFalsy();
        expect(row(c, 'has-sarangay-head-gem')?.on).toBe(true);
    });

    it('gemma tolta o distrutta: sospesa resta sospesa dopo il ricalcolo, ripresa torna', () => {
        const off = recalculateCharacter(setSituationToggle(sarangay(), 'has-sarangay-head-gem', false));
        expect(off.activeToggles).toContain('off:has-sarangay-head-gem');
        expect(resistance(recalculateCharacter(off), 'piercing')).toBeUndefined();
        expect(row(off, 'has-sarangay-head-gem')?.on).toBe(false);
        const on = recalculateCharacter(setSituationToggle(off, 'has-sarangay-head-gem', true));
        expect(on.activeToggles).not.toContain('off:has-sarangay-head-gem');
        expect(resistance(on, 'piercing')).toMatchObject({ value: 5 });
    });

    it('un’altra stirpe non ha la gemma', () => {
        const human = sheet({ ancestryId: getAncestries().find(a => a.name === 'Human')!.id });
        expect(isToggleOn(human, 'has-sarangay-head-gem')).toBe(false);
        expect(row(human, 'has-sarangay-head-gem')).toBeUndefined();
    });
});

describe('D2: il valore di partenza della scelta di un oggetto (RollOption alwaysActive)', () => {
    const brass = (ruleChoices?: Record<string, string>) => sheet({ equipment: [worn("The Brass Dwarf", ruleChoices ? { ruleChoices } : {})] });

    it('senza scelta: resistenza al fuoco pari al livello', () => {
        expect(resistance(brass(), 'fire')).toMatchObject({ value: 20 });
    });

    it('la scelta del giocatore vince', () => {
        const c = brass({ brassDwarfResistance: 'cold' });
        expect(resistance(c, 'cold')).toMatchObject({ value: 20 });
        expect(resistance(c, 'fire')).toBeUndefined();
    });

    it('non investito: niente resistenza', () => {
        expect(resistance(sheet({ equipment: [worn("The Brass Dwarf", { invested: false })] }), 'fire')).toBeUndefined();
    });

    it('senza `alwaysActive` o senza `selection` non si sceglie niente', () => {
        const rule = { key: 'RollOption', option: 'a-b', suboptions: [{ value: 'fire' }], selection: 'fire' };
        expect(getItemSelections([rule], undefined)).toEqual({});
        expect(getItemSelections([{ ...rule, alwaysActive: true }], undefined)).toEqual({ aB: 'fire' });
        expect(getItemSelections([{ ...rule, alwaysActive: true, selection: undefined }], {})).toEqual({});
    });
});

describe('Rowan Rifle: la scelta di partenza (fuoco) è il danno di base', () => {
    it('il Colpo senza scelta resta quello dell’arma', () => {
        const rifle = getWeapons().find(w => w.name === 'Rowan Rifle')!;
        expect(rifle.damageType).toBe('fire');
        expect(applyWeaponOwnDamageType(rifle, undefined)).toBe(rifle);
        expect(applyWeaponOwnDamageType(rifle, {}).damageType).toBe('fire');
    });
});

describe('aure continue: accese di partenza, con interruttore', () => {
    const cases: Array<[string, () => Character, string]> = [
        ["aura del Campione", () => sheet({ classId: classId('Champion'), feats: [feat('Aura of Determination', 8)] }), 'self:effect:champions-aura'],
        ['stendardo del Comandante (classe)', () => sheet({ classId: classId('Commander') }), 'commanders-banner'],
        ['stendardo (Dedizione)', () => sheet({ feats: [feat('Commander Dedication', 2)] }), 'commanders-banner'],
        ['Benedizione eterna', () => sheet({ feats: [feat('Eternal Blessing', 16)] }), 'self:effect:eternal-blessing'],
    ];

    it.each(cases)('%s: accesa senza toccare niente, spenta resta spenta, riaccesa torna', (_label, build, atom) => {
        const c = build();
        expect(isToggleOn(c, atom)).toBe(true);
        const off = recalculateCharacter(setSituationToggle(c, atom, false));
        expect(off.activeToggles).toContain(`off:${atom}`);
        expect(isToggleOn(off, atom)).toBe(false);
        const on = recalculateCharacter(setSituationToggle(off, atom, true));
        expect(on.activeToggles).not.toContain(`off:${atom}`);
        expect(isToggleOn(on, atom)).toBe(true);
    });

    it('l’aura del Campione parte accesa anche con il solo talento d’aura (senza la classe)', () => {
        expect(isToggleOn(sheet({ feats: [feat('Aura of Determination', 8)] }), 'self:effect:champions-aura')).toBe(true);
    });

    it('spenta, si spegne anche l’opzione dei dati', () => {
        const c = sheet({ classId: classId('Champion'), feats: [feat('Aura of Determination', 8)] });
        expect(isToggleOn(c, 'champions-aura')).toBe(true);
        expect(isToggleOn(setSituationToggle(c, 'self:effect:champions-aura', false), 'champions-aura')).toBe(false);
    });

    it('la riga del pannello è accesa', () => {
        expect(row(cases[1][1](), 'commanders-banner')?.on).toBe(true);
        expect(row(cases[3][1](), 'self:effect:eternal-blessing')?.on).toBe(true);
    });

    // Con la sola Dedizione lo stendardo dà l'aura di 9 m per le tattiche e nessun bonus (Battlecry!): la riga è il suo interruttore
    describe('lo stendardo nel pannello situazionale', () => {
        const rows = (c: Character) => collectSituationalEffects(c).groups.filter(g => g.toggle === 'commanders-banner');
        const tacticsOnly = (c: Character) =>rows(c)[0]?.effects.filter(e => e.alterationProperty === 'banner-tactics-aura').length;
        const dedication = () => feat('Commander Dedication', 2);
        // Nel folio una tattica che chiede l'aura: senza, la riga non c'è (l'interruttore non cambierebbe niente)
        const strikeHard = () => getTactics().find(t => t.name === 'Strike Hard!')!.id;
        const fighterDedication = () => sheet({ classId: classId('Fighter'), feats: [dedication()], tactics: { known: [strikeHard()], prepared: [] } });

        // Spegnerlo si vede sulle tattiche che chiedono l'aura (CommanderArchetype.test.tsx): non dà numeri né offerte agli alleati
        it('con la sola Dedizione c’è la riga, accesa, con il raggio e senza bonus; si spegne e si riaccende', () => {
            const c = fighterDedication();
            expect(rows(c)).toHaveLength(1);
            expect(rows(c)[0].on).toBe(true);
            expect(tacticsOnly(c)).toBe(1);
            expect(rows(c)[0].effects.filter(e => e.value !== undefined)).toEqual([]);
            expect(getAllyOffers(c)).toEqual([]);
            const off = recalculateCharacter(setSituationToggle(c, 'commanders-banner', false));
            expect(rows(off)[0].on).toBe(false);
            expect(rows(recalculateCharacter(setSituationToggle(off, 'commanders-banner', true)))[0].on).toBe(true);
        });

        it.each<[string, () => Character]>([
            ['classe Comandante', () => sheet({ classId: classId('Commander') })],
            ['classe Comandante e Dedizione', () => sheet({ classId: classId('Commander'), feats: [dedication()] })],
            ['Comandante come seconda classe', () => sheet({ classId: classId('Fighter'), secondaryClassId: classId('Commander'), variantRules: { dualClass: true } })],
            ['Comandante come seconda classe e Dedizione', () => sheet({ classId: classId('Fighter'), secondaryClassId: classId('Commander'), variantRules: { dualClass: true }, feats: [dedication()] })],
        ])('%s: una sola riga, quella della classe con il bonus contro la paura', (_label, build) => {
            expect(rows(build())).toHaveLength(1);
            expect(rows(build())[0].on).toBe(true);
            expect(tacticsOnly(build())).toBe(0);
            expect(rows(build())[0].effects.some(e => e.value === 1 && e.source.name === "Commander's Banner")).toBe(true);
        });

        it('sotto il livello della Dedizione, o senza, non c’è', () => {
            const low = sheet({ level: 1, classId: classId('Fighter'), feats: [dedication()] });
            expect(isToggleOn(low, 'commanders-banner')).toBe(false);
            expect(rows(low)).toEqual([]);
            expect(rows(sheet({ classId: classId('Fighter') }))).toEqual([]);
        });
    });

    it('sotto il livello del talento non c’è, e salendo torna (nessun dato salvato)', () => {
        const low = sheet({ level: 15, feats: [feat('Eternal Blessing', 16)] });
        expect(isToggleOn(low, 'self:effect:eternal-blessing')).toBe(false);
        expect(isToggleOn(recalculateCharacter({ ...low, level: 16 }), 'self:effect:eternal-blessing')).toBe(true);
    });

    it('l’aura del Campione finisce se si è privi di sensi', () => {
        const c = sheet({ classId: classId('Champion'), conditions: [{ id: 'unconscious' }] });
        expect(isToggleOn(c, 'self:effect:champions-aura')).toBe(false);
    });

    it('una scheda senza queste fonti non cambia', () => {
        const c = sheet({ classId: classId('Fighter') });
        for (const atom of ['champions-aura', 'self:effect:champions-aura', 'commanders-banner', 'self:effect:eternal-blessing']) expect(isToggleOn(c, atom)).toBe(false);
    });
});
