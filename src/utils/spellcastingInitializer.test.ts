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
import { getSpellPrintData } from './printSpells';
import { getSummonSpellSources } from './summonSources';
import { getEldritchShotOptions } from './eldritchShotStrike';
import { hasSummonSpell } from './sheetTabs';
import { removeArchetypeSpellOf } from './spellsPanelState';

const idOf = (n: string) => getSpells().find(s => s.name === n)!.id;
const cid = (n: string) => getClassIdByName(n) ?? '';

describe('Dedizioni fra cambi di classe e di livello', () => {
    const riapri = (pg: Character) => prepareStoredCharacter(JSON.parse(JSON.stringify(pg)));
    const livello = (pg: Character, level: number) => prepareCharacterUpdate({ ...pg, level });
    const cambia = (pg: Character, nome: string) => prepareCharacterUpdate(applyClassSelection(pg, cid(nome)));

    it('il grado scelto vale anche per stampa, evocazioni e Colpo Mistico, senza lancio sotto soglia', () => {
        const animal = incantesimo('Summon Animal');
        const arrow = incantesimo('Acid Arrow');
        const spellRanks = { [animal]: 2, [arrow]: 3 };
        const pg = personaggio('Wizard', { level: 8, feats: [
            talento('Bard Dedication', 2), talento('Basic Bard Spellcasting', 4), talento('Eldritch Archer Dedication', 6),
        ] }, c => ({ ...c, spellcasting: { ...c.spellcasting!,
            archetypeEntry: { ...c.spellcasting!.archetypeEntry!, knownSpells: [animal, arrow], spellRanks },
        } }));
        const fighter = riapri(cambia(pg, 'Fighter'));
        const gradi = (c: Character) => getSpellPrintData(c).entries[0].ranks.flatMap(r => r.spells.map(s => [s.spell.id, s.rank]));
        expect.soft(gradi(fighter)).toEqual([[animal, 2], [arrow, 3]]);
        expect.soft(getSummonSpellSources(fighter).map(s => s.ranks)).toEqual([[2]]);
        expect.soft(getEldritchShotOptions(fighter).map(s => s.rank)).toEqual([3]);
        const basso = riapri(livello(fighter, 4));
        expect.soft(gradi(basso)).toEqual([]);
        expect.soft(getSummonSpellSources(basso)).toEqual([]);
        expect.soft(hasSummonSpell(basso)).toBe(false);
        expect.soft(gradi(riapri(livello(basso, 8)))).toEqual([[animal, 2], [arrow, 3]]);
    });

    it('due Dedizioni spontanee mantengono scelte distinte anche togliendo e rimettendo la prima', () => {
        const scelte = (nome: string, grado: number) => ({
            knownSpells: [incantesimo(nome)], signatureSpells: [incantesimo(nome)],
            heightenedSpells: [{ spellId: incantesimo(nome), heightenedLevel: grado }],
        });
        const bardo = scelte('Soothe', 2);
        const stregone = scelte('Fear', 3);
        const classe = scelte('Force Barrage', 4);
        const pg = personaggio('Wizard', { level: 8, feats: [
            talento('Sorcerer Dedication', 2), talento('Basic Sorcerer Spellcasting', 4),
            talento('Bard Dedication', 6), talento('Basic Bard Spellcasting', 8),
        ] }, c => ({ ...c, spellcasting: { ...c.spellcasting!, ...classe,
            archetypeEntry: { ...c.spellcasting!.archetypeEntry!, ...stregone },
            archetypeEntries: [{ ...c.spellcasting!.archetypeEntries![0], ...bardo }],
        } }));
        const fighter = riapri(cambia(pg, 'Fighter'));
        expect.soft(fighter.spellcasting).toMatchObject({ ...stregone, archetypeEntries: [bardo] });
        const basso = riapri(livello(fighter, 1));
        expect.soft(basso.spellcasting?.signatureSpells ?? []).toEqual([]);
        expect.soft(basso.spellcasting?.heightenedSpells ?? []).toEqual([]);
        const alto = riapri(livello(basso, 8));
        expect.soft(alto.spellcasting).toMatchObject({ ...stregone, archetypeEntries: [bardo] });
        const senza = riapri(prepareCharacterUpdate({ ...alto, feats: alto.feats.filter(f => f.level !== 2) }));
        expect.soft(senza.spellcasting).toMatchObject({ ...bardo, dormantArchetypeEntries: [stregone] });
        const ancora = riapri(prepareCharacterUpdate({ ...senza, feats: alto.feats }));
        expect.soft(ancora.spellcasting).toMatchObject({ ...stregone, archetypeEntries: [bardo] });
        const wizard = riapri(cambia(ancora, 'Wizard'));
        expect.soft(wizard.spellcasting).toMatchObject({ archetypeEntry: stregone, archetypeEntries: [bardo] });
        expect(wizard.spellcasting?.signatureSpells ?? []).toEqual([]);
        expect(wizard.spellcasting?.heightenedSpells ?? []).toEqual([]);
        expect(riapri(wizard).spellcasting).toEqual(wizard.spellcasting);
    });

    it('C1 conserva il blocco misto finché non cambia classe, poi unisce solo la voce indicata', () => {
        const pg = personaggio('Wizard', { level: 8, feats: [
            talento('Cleric Dedication', 2), talento('Basic Cleric Spellcasting', 4),
        ] });
        const sc = pg.spellcasting!;
        const [guida, benedizione, cura, forza] = ['Guidance', 'Bless', 'Heal', 'Force Barrage'].map(incantesimo);
        const vecchia = { spellId: benedizione, slotLevel: 1, uses: 0, maxUses: 1 };
        const blocco = {
            ...sc, archetypeCasting: 'Cleric Archetype', tradition: 'divine' as const,
            knownSpells: [guida, benedizione, forza], preparedSpells: [vecchia],
            preparedSlots: { 1: [{ spellId: benedizione, expended: true }, { spellId: forza }] },
            lastPreparedSlots: { 1: [{ spellId: benedizione }] },
            signatureSpells: [benedizione], heightenedSpells: [{ spellId: forza, heightenedLevel: 3 }],
            archetypeEntry: { ...sc.archetypeEntry!, knownSpells: [guida, cura],
                preparedSlots: { 1: [{ spellId: benedizione }, { spellId: cura }] } },
        };
        const aperto = riapri({ ...pg, spellcasting: blocco });
        expect(aperto.spellcasting).toMatchObject(blocco);
        expect(riapri(aperto).spellcasting).toEqual(aperto.spellcasting);
        for (const nome of ['Sorcerer', 'Fighter', 'Cleric']) {
            const dopo = riapri(cambia(aperto, nome)).spellcasting!;
            const voce = nome === 'Fighter' ? dopo : dopo.archetypeEntry ?? dopo.dormantArchetypeEntries?.[0];
            expect.soft(voce, nome).toMatchObject({
                knownSpells: [guida, cura, benedizione, forza], preparedSpells: [vecchia],
                preparedSlots: { 1: [{ spellId: benedizione, expended: true }, { spellId: cura }, { spellId: forza }] },
                lastPreparedSlots: blocco.lastPreparedSlots, signatureSpells: blocco.signatureSpells, heightenedSpells: blocco.heightenedSpells,
            });
            if (nome !== 'Fighter') expect(dopo.knownSpells).not.toContain(forza);
        }
    });

    it('C1 ritrova il libro occulto in sosta con le versioni distinte per grado e la spesa maggiore', () => {
        const pg = personaggio('Wizard', { level: 8, feats: [
            talento('Bard Dedication', 2), talento('Basic Bard Spellcasting', 4),
        ] });
        const sc = pg.spellcasting!;
        const spellId = incantesimo('Soothe');
        const versione = (heightenedLevel: number) => ({ spellId, heightenedLevel });
        const misto = riapri({ ...pg, spellcasting: { ...sc, archetypeCasting: 'Bard Archetype',
            spellSlots: { ...sc.spellSlots, 2: { max: 3, used: 1 } },
            knownSpells: ['soothe'], signatureSpells: [spellId], heightenedSpells: [versione(2), versione(3)],
            archetypeEntry: { ...sc.archetypeEntry!, knownSpells: [spellId], signatureSpells: [spellId],
                spellRanks: { [spellId]: 2 }, heightenedSpells: [versione(2)] },
        } });
        const basso = riapri(livello(misto, 1));
        const fighter = riapri(livello(riapri(cambia(basso, 'Fighter')), 8));
        expect(fighter.spellcasting).toMatchObject({
            knownSpells: [spellId], signatureSpells: [spellId], heightenedSpells: [versione(2), versione(3)],
            spellRanks: { [spellId]: 2 }, spellSlots: { 2: { max: 1, used: 1 } },
        });
        // Lenire, distintivo appreso al 2°, si lancia anche al 1° senza occuparne il posto (Signature Spells)
        const gradi = getSpellPrintData(fighter).entries[0].ranks;
        expect(gradi.map(r => r.spells.map(s => [s.spell.id, s.signature]))).toEqual([1, 2, 3].map(() => [[spellId, true]]));
        expect(gradi[0].knownCount).toBe(0);
    });

    it('una scelta rimasta da sola nella Dedizione si conserva anche al 1° e dopo una ricarica', () => {
        const pg = personaggio('Fighter', { level: 2, feats: [talento('Bard Dedication', 2)] });
        const spellId = incantesimo('Soothe');
        for (const scelta of [{ signatureSpells: [spellId] }, { heightenedSpells: [{ spellId, heightenedLevel: 3 }] },
            { spellRanks: { [spellId]: 2 } }, { lastPreparedSlots: { 1: [{ spellId }] } },
            { preparedSpells: [{ spellId, slotLevel: 1, uses: 0, maxUses: 1 }] }]) {
            const basso = riapri(livello(riapri({ ...pg, spellcasting: { ...pg.spellcasting!, ...scelta } }), 1));
            expect.soft(basso.spellcasting?.dormantArchetypeEntries).toMatchObject([scelta]);
            expect.soft(riapri(livello(basso, 2)).spellcasting).toMatchObject(scelta);
        }
    });

    it('togliere un incantesimo dalla voce separata non lascia evocazioni al ritorno nel blocco principale', () => {
        const spellId = incantesimo('Summon Animal');
        const pg = personaggio('Fighter', { level: 8, feats: [
            talento('Bard Dedication', 2), talento('Basic Bard Spellcasting', 4),
        ] }, c => ({ ...c, spellcasting: { ...c.spellcasting!, knownSpells: [spellId], signatureSpells: [spellId],
            heightenedSpells: [{ spellId, heightenedLevel: 2 }] } }));
        const mago = riapri(cambia(pg, 'Wizard'));
        const senza = prepareCharacterUpdate(removeArchetypeSpellOf(mago, mago.spellcasting!.archetypeEntry!, spellId));
        const dopo = riapri(cambia(senza, 'Fighter'));
        expect(getSummonSpellSources(dopo)).toEqual([]);
    });

    it('il rituale concesso resta legato al talento dopo il cambio di classe', () => {
        const pg = personaggio('Wizard', { level: 8, feats: [
            talento('Reanimator Dedication', 2), talento('Macabre Virtuoso', 6),
        ] });
        const rituale = incantesimo('Create Undead');
        expect(pg.spellcasting?.reanimatorRitual).toBe(true);
        const fighter = riapri(cambia(pg, 'Fighter'));
        expect(fighter.spellcasting?.rituals).toContain(rituale);
        expect(livello(fighter, 4).spellcasting?.rituals ?? []).not.toContain(rituale);
    });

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
        const initialized = initializeSpellcastingForClass(spent).spellcasting!;
        const again = initialized.spellSlots;
        expect(again[1].used).toBe(2);
        expect(again[2].used).toBe(Math.max(slots[2].max, 0));
        expect(initialized.dormantSlotsUsed?.[2]).toBeUndefined();
        expect(Object.values(changeClass(spent, 'Cleric').spellcasting!.spellSlots).every(s => s.used === 0)).toBe(true);
    });
});
