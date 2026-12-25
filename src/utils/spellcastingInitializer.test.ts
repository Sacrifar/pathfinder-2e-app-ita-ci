import { describe, it, expect } from 'vitest';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getSpells } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { getWizardArcaneSchools } from './wizardArcaneSchool';
import { initializeSpellcastingForClass } from './spellcastingInitializer';
import { incantesimo, personaggio, talento } from '../pages/personaggioTestUtils';
import { applyClassSelection, applyClassSelectionWithBonusSkill } from './characterSelections';
import { prepareCharacterUpdate } from './characterUpdate';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { getGear } from '../data';

const idOf = (n: string) => getSpells().find(s => s.name === n)!.id;
const cid = (n: string) => getClassIdByName(n) ?? '';

describe('Dedizioni fra cambi di classe e di livello', () => {
    const riapri = (pg: Character) => prepareStoredCharacter(JSON.parse(JSON.stringify(pg)));
    const livello = (pg: Character, level: number) => prepareCharacterUpdate({ ...pg, level });
    const cambia = (pg: Character, nome: string) => prepareCharacterUpdate(applyClassSelection(pg, cid(nome)));

    it('due Dedizioni preparate ritrovano ciascuna la sua spesa anche sotto il livello della fonte', () => {
        const preparazione = (nome: string, rango: number) => ({
            knownSpells: [incantesimo(nome)],
            preparedSlots: { [rango]: [{ spellId: incantesimo(nome), expended: true }] },
            spellSlots: { [rango]: { max: 1, used: 1 } },
        });
        const chierico = preparazione('Bless', 1);
        const druido = preparazione('Entangling Flora', 2);
        const pg = personaggio('Wizard', { level: 8, feats: [
            talento('Cleric Dedication', 2), talento('Basic Cleric Spellcasting', 4),
            talento('Druid Dedication', 6), talento('Basic Druid Spellcasting', 8),
        ] }, c => ({ ...c, spellcasting: {
            ...c.spellcasting!,
            archetypeEntry: { ...c.spellcasting!.archetypeEntry!, ...chierico },
            archetypeEntries: [{ ...c.spellcasting!.archetypeEntries![0], ...druido }],
        } }));
        const basso = livello(pg, 3);
        expect(basso.spellcasting!.archetypeEntry?.spellSlots).toEqual({});
        expect(basso.spellcasting!.archetypeEntries).toBeUndefined();
        for (const n of [1, 3, 8]) {
            const guerriero = livello(riapri(cambia(livello(pg, n), 'Fighter')), 8);
            expect.soft(guerriero.spellcasting, String(n)).toMatchObject(chierico);
            expect.soft(guerriero.spellcasting!.archetypeEntries).toMatchObject([druido]);
            expect(guerriero.spellcasting!.archetypeEntry).toBeUndefined();
            const mago = riapri(cambia(guerriero, 'Wizard'));
            expect.soft(mago.spellcasting!.archetypeEntry).toMatchObject(chierico);
            expect.soft(mago.spellcasting!.archetypeEntries).toMatchObject([druido]);
            expect(mago.spellcasting!.dormantArchetypeEntries).toBeUndefined();
        }
        // Il primo libro non va assegnato al druido quando la classe nasconde il chierico.
        const chiericoDiClasse = riapri(cambia(cambia(pg, 'Fighter'), 'Cleric'));
        expect(chiericoDiClasse.spellcasting!.archetypeEntry).toMatchObject(druido);
        expect(chiericoDiClasse.spellcasting!.dormantArchetypeEntries).toMatchObject([chierico]);
        const diNuovo = cambia(chiericoDiClasse, 'Fighter');
        expect(diNuovo.spellcasting).toMatchObject(chierico);
        expect(diNuovo.spellcasting!.archetypeEntries).toMatchObject([druido]);
    });

    it('riapre il guerriero anche quando della Dedizione resta solo la preparazione', () => {
        const preparedSlots = { 1: [{ spellId: incantesimo('Bless') }] };
        const pg = personaggio('Wizard', { level: 4, feats: [
            talento('Cleric Dedication', 2), talento('Basic Cleric Spellcasting', 4),
        ] }, c => ({ ...c, spellcasting: { ...c.spellcasting!,
            archetypeEntry: { ...c.spellcasting!.archetypeEntry!, preparedSlots },
        } }));
        const basso = cambia(livello(pg, 3), 'Fighter');
        expect(basso.spellcasting!.preparedSlots).toEqual(preparedSlots);
        const alto = livello(riapri(basso), 4);
        expect(alto.spellcasting!.preparedSlots).toEqual(preparedSlots);
    });

    it('riapre la vecchia scheda del mago senza marcatore tenendo separati libro e Dedizione', () => {
        const pg = personaggio('Wizard', { level: 4, feats: [talento('Cleric Dedication', 2)] });
        const sc = pg.spellcasting!;
        const spellId = incantesimo('Force Barrage');
        const legacy = { ...sc, builtForClassId: undefined, knownSpells: [spellId],
            preparedSlots: { 1: [{ spellId, expended: true }] },
            archetypeEntry: { ...sc.archetypeEntry!, knownSpells: [incantesimo('Guidance')] } };
        const riaperto = riapri({ ...pg, spellcasting: legacy });
        expect(riaperto.spellcasting).toMatchObject({
            builtForClassId: cid('Wizard'), knownSpells: [spellId], preparedSlots: legacy.preparedSlots,
            archetypeEntry: { knownSpells: [incantesimo('Guidance')] },
        });
    });

    it('la scelta con abilità bonus separa il libro del chierico dalle concessioni dell’anello', () => {
        const anello = getGear().find(i => i.name === 'Ring of Minor Arcana')!;
        const libro = [incantesimo('Guidance')];
        const pg = personaggio('Fighter', {
            level: 4, feats: [talento('Cleric Dedication', 2)],
            equipment: [{ id: anello.id, name: anello.name, bulk: 0, invested: true }],
        }, c => ({ ...c, spellcasting: { ...c.spellcasting!, knownSpells: libro } }));
        const concessi = pg.spellcasting!.itemGrantedSpells!;
        expect(concessi).toHaveLength(3);
        const mago = riapri(applyClassSelectionWithBonusSkill(pg, cid('Wizard')));
        expect(mago.spellcasting!.archetypeEntry?.knownSpells).toEqual(libro);
        expect(mago.spellcasting!.knownSpells).toEqual(concessi);
        expect(cambia({ ...mago, equipment: [] }, 'Fighter').spellcasting!.knownSpells).toEqual(libro);
    });
});

/** Same pipeline the sheet runs when the class is changed */
const changeClass = (c: Character, name: string) =>
    recalculateCharacter(initializeSpellcastingForClass({ ...c, classId: cid(name), classSpecializationId: undefined } as Character));

function base(name: string): Character {
    const c = {
        classId: cid(name), level: 3, feats: [],
        abilityScores: { str: 10, dex: 10, con: 10, int: 16, wis: 16, cha: 16 },
    } as unknown as Character;
    return recalculateCharacter(initializeSpellcastingForClass(recalculateCharacter(c)));
}

describe('class change leftovers', () => {
    const wizard = () => ({
        ...recalculateCharacter({ ...base('Wizard'), wizardArcaneSchool: Object.values(getWizardArcaneSchools()).find(x => x.schoolSpells.initial)!.id } as Character),
        wizardSpellbook: { spells: [{ spellId: idOf('Fireball'), rank: 3, source: 'learned' as const }] },
    } as Character);

    it('Wizard -> Fighter drops the class block, focus spells and wizard data', () => {
        const w = wizard();
        expect(w.spellcasting?.focusSpells?.length).toBeGreaterThan(0);
        expect(w.wizardArcaneSchool).toBeDefined();
        const f = changeClass(w, 'Fighter');
        expect(f.spellcasting?.focusSpells ?? []).toEqual([]);
        expect(f.spellcasting?.tradition === 'arcane' && f.spellcasting?.keyAbility === 'int').toBe(false);
        expect(f.wizardSpellbook).toBeUndefined();
        expect(f.wizardArcaneSchool).toBeUndefined();
    });

    it('Wizard -> Cleric clears stale focus spells and wizard data', () => {
        const c = changeClass(wizard(), 'Cleric');
        expect(c.spellcasting?.tradition).toBe('divine');
        for (const id of wizard().spellcasting!.focusSpells!) expect(c.spellcasting?.focusSpells ?? []).not.toContain(id);
        expect(c.wizardSpellbook).toBeUndefined();
    });

    it('Wizard -> Fighter -> Cleric ends up divine', () => {
        const f = changeClass(wizard(), 'Fighter');
        const c = changeClass(f, 'Cleric');
        expect(c.spellcasting?.tradition).toBe('divine');
    });

    it('Sorcerer -> Cleric drops the bloodline focus spell', () => {
        const s = initializeSpellcastingForClass(recalculateCharacter({ ...base('Sorcerer'), classSpecializationId: 'bloodline_fey' } as Character));
        const faerie = idOf('Faerie Dust');
        expect(s.spellcasting?.focusSpells).toContain(faerie);
        const c = changeClass(s, 'Cleric');
        expect(c.spellcasting?.focusSpells ?? []).not.toContain(faerie);
        expect(c.spellcasting?.tradition).toBe('divine');
    });
});

describe('round 4 safety', () => {
    it('normalises bloodline ids (prefix variants, bare slug, array) for the tradition', () => {
        for (const v of ['bloodline_draconic', 'bloodline-draconic', 'draconic', ['bloodline_draconic']]) {
            const c = initializeSpellcastingForClass({
                classId: cid('Sorcerer'), level: 1, feats: [], classSpecializationId: v, sorcererExemplar: 'primal',
                abilityScores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 16 },
            } as unknown as Character);
            expect(c.spellcasting?.tradition).toBe('primal');
        }
    });

    it('legacy marker-less Wizard save with empty spellSlots keeps its spellbook', () => {
        const spellbook = { spells: [{ spellId: idOf('Fireball'), rank: 3, source: 'learned' as const }] };
        const legacy = {
            classId: cid('Wizard'), level: 3, feats: [], wizardSpellbook: spellbook, wizardArcaneSchool: 'x',
            abilityScores: { str: 10, dex: 10, con: 10, int: 16, wis: 10, cha: 10 },
            spellcasting: { tradition: 'arcane', spellcastingType: 'prepared', keyAbility: 'int', proficiency: 'trained', spellSlots: {}, knownSpells: [] },
        } as unknown as Character;
        const c = recalculateCharacter(initializeSpellcastingForClass(legacy));
        expect(c.wizardSpellbook).toEqual(spellbook);
        expect(c.wizardArcaneSchool).toBe('x');
        expect(c.spellcasting?.builtForClassId).toBe(cid('Wizard'));
    });
});

describe('preparedSlots across initialization', () => {
    it('keeps preparedSlots for the same class and drops them on class change', () => {
        const w = base('Wizard');
        const withSlots = { ...w, spellcasting: { ...w.spellcasting!, preparedSlots: { 1: [{ spellId: idOf('Force Barrage') }] } } } as Character;
        expect(initializeSpellcastingForClass(withSlots).spellcasting?.preparedSlots?.[1]?.[0]?.spellId).toBe(idOf('Force Barrage'));
        expect(changeClass(withSlots, 'Cleric').spellcasting?.preparedSlots?.[1]?.[0]?.spellId).toBeUndefined();
    });
});

describe('spent slots across initialization', () => {
    it('keeps used slots for the same class (capped at the max) and refills them on class change', () => {
        const w = base('Wizard');
        const slots = w.spellcasting!.spellSlots;
        const spent = { ...w, spellcasting: { ...w.spellcasting!, spellSlots: { ...slots, 1: { ...slots[1], used: 2 }, 2: { ...slots[2], used: 99 } } } } as Character;
        const again = initializeSpellcastingForClass(spent).spellcasting!.spellSlots;
        expect(again[1].used).toBe(2);
        expect(again[2].used).toBe(Math.max(slots[2].max, 0));
        expect(Object.values(changeClass(spent, 'Cleric').spellcasting!.spellSlots).every(s => s.used === 0)).toBe(true);
    });
});
