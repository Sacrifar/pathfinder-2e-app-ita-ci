import { describe, expect, it } from 'vitest';
import { classe, incantesimo, personaggio, talento } from '../pages/personaggioTestUtils';
import { createEmptyCharacter } from '../types/character';
import { getSpellPrintData } from './printSpells';
import { applySecondaryClassViewUpdate, secondaryClassView } from './secondaryClassView';
import { hasSummonSpell } from './sheetTabs';
import { getRestrictedSlotSpells } from './restrictedSlotSpells';
import { getSpellByStoredId } from './spellSlug';
import { getEldritchShotOptions } from './eldritchShotStrike';
import { prepareCharacterUpdate } from './characterUpdate';
import { applyClassSpecializationSelection } from './characterSelections';
import { addSpellToEsotericPolymathBook, getEsotericPolymathAvailableSpells, removeSpellFromEsotericPolymathBook, setEsotericPolymathDailyPreparation } from './esotericPolymath';
import { getSpellsKnownLimits } from './spellListData';
import { getSpells } from '../data';
import { isSignatureSpell, getSpontaneousHeightenedSpells } from './spellHeightening';
import { getSummonSpellSources } from './summonSources';
import { getFeaturePlanChoices } from './featurePlanChoices';
import { makePrintTranslator } from './printSheet';
import { getBattleFormFamilyOptions, getBattleFormRankOptions } from './battleFormTab';
import { checkPrerequisites } from './prereqValidator';
import { ownedSpellNames } from './effectSuggestions';

const dedication = () => [talento('Bard Dedication', 2), talento('Basic Bard Spellcasting', 4), talento('Esoteric Polymath', 6)];

describe('Libro e fonti del repertorio', () => {
    it('R1 Forma, prerequisiti ed effetti leggono le fonti attive del Bardo', () => {
        const c = personaggio('Bard', { level: 9, classSpecializationId: 'muse_zoophonia', feats: [talento('Esoteric Polymath', 2)] });
        const id = incantesimo('Ooze Form');
        const book = addSpellToEsotericPolymathBook(c, id);
        const pg = setEsotericPolymathDailyPreparation(book, id);
        const meets = (ch: typeof c) => checkPrerequisites({ level: 1, prerequisites: ['ability to cast ooze form'] }, ch).met;
        expect.soft(meets(book)).toBe(false);
        expect.soft(meets(pg)).toBe(true);
        expect.soft(ownedSpellNames(pg)).toContain('summon animal');
        const form = getBattleFormFamilyOptions(pg).families.find(f => f.family === 'Ooze Form')!.forms[0];
        expect(getBattleFormRankOptions(pg, form, 'spell')).toEqual([3]);
    });

    it('R1 Zoofonia offre Evoca Animale fra le fonti e apre Compagni', () => {
        const c = personaggio('Bard', { level: 9, classSpecializationId: 'muse_zoophonia' });
        expect.soft(hasSummonSpell(c)).toBe(true);
        expect(getSummonSpellSources(c).find(s => s.slug === 'summon-animal')?.ranks).toEqual([1]);
    });

    it('R2 cambiare Profonda Sapienza dal piano lascia intatti Lenire e i suoi gradi della prima classe', () => {
        const id = incantesimo('Soothe');
        const fear = incantesimo('Fear');
        const versions = [{ spellId: id, heightenedLevel: 3 }];
        const c = personaggio('Sorcerer', {
            level: 18, secondaryClassId: classe('Bard'), variantRules: { ...createEmptyCharacter().variantRules, dualClass: true },
            feats: [talento('Deep Lore', 18), talento('Esoteric Polymath', 2)], spellbook: { deepLore: { extraSpells: { 1: id } } },
        }, pg => ({ ...pg, spellcasting: { ...pg.spellcasting!, knownSpells: [id], heightenedSpells: versions },
            secondarySpellcasting: { ...pg.secondarySpellcasting!, heightenedSpells: versions } }));
        const slot = getFeaturePlanChoices(c, { t: makePrintTranslator('it'), language: 'it', getName: e => e.name }).find(s => s.id === 'deep-lore-1')!;
        const changed = prepareCharacterUpdate(slot.select(c, fear));
        expect.soft(changed.spellcasting?.knownSpells).toContain(id);
        expect.soft(changed.spellcasting?.heightenedSpells).toEqual(versions);
        expect.soft(changed.secondarySpellcasting?.heightenedSpells).toEqual([]);
        expect(getEsotericPolymathAvailableSpells(secondaryClassView(changed)!).map(s => s.spell.id)).toEqual([fear]);
    });

    it('R3 una seconda classe spenta non intercetta il prestito della Dedizione', () => {
        const id = incantesimo('Soothe');
        const c = personaggio('Fighter', { level: 8, secondaryClassId: classe('Bard'), feats: dedication() });
        const pg = prepareCharacterUpdate(setEsotericPolymathDailyPreparation(addSpellToEsotericPolymathBook(c, id), id));
        expect(getSpellPrintData(pg).entries[0].ranks.flatMap(r => r.spells.map(s => s.spell.id))).toContain(id);
    });

    const stone = { id: '47FmnpSOE96SJ8H4', name: 'Aeon Stone (Agate Ellipsoid)', worn: true, invested: true, bulk: 0 };
    it('R4 Augurio da Profonda Sapienza torna preparato al 18° anche con la pietra indossata', () => {
        const id = incantesimo('Augury');
        const c = personaggio('Bard', { level: 18, feats: [talento('Deep Lore', 18), talento('Esoteric Polymath', 2)],
            spellbook: { deepLore: { extraSpells: { 2: id } } } });
        const worn = prepareCharacterUpdate({ ...setEsotericPolymathDailyPreparation(c, id), equipment: [stone] });
        const lower = prepareCharacterUpdate({ ...worn, level: 17 });
        expect(getEsotericPolymathAvailableSpells(lower)).toEqual([]);
        const back = prepareCharacterUpdate({ ...lower, level: 18 });
        expect(back.spellcasting?.itemGrantedSpells).toContain(id);
        expect(getEsotericPolymathAvailableSpells(back).find(s => s.isDailyPreparation)?.spell.id).toBe(id);
        expect(isSignatureSpell(prepareCharacterUpdate({ ...back, equipment: [] }), id)).toBe(true);
    });

    it('R4 una scelta di livello già nota resta preparata mettendo e togliendo la pietra', () => {
        const id = incantesimo('Augury');
        const c = personaggio('Bard', { level: 18, feats: [talento('Esoteric Polymath', 2)] },
            pg => ({ ...pg, spellcasting: { ...pg.spellcasting!, knownSpells: [id] } }));
        const worn = prepareCharacterUpdate({ ...setEsotericPolymathDailyPreparation(c, id), equipment: [stone] });
        const lower = prepareCharacterUpdate({ ...worn, level: 17 });
        const back = prepareCharacterUpdate({ ...lower, level: 18, equipment: [] });
        for (const pg of [worn, lower, back]) expect(isSignatureSpell(pg, id)).toBe(true);
    });

    it('R5 sul Guerriero il prestito dà un posto in più al suo grado', () => {
        const id = incantesimo('Soothe');
        const c = personaggio('Fighter', { level: 8, feats: dedication() });
        const pg = setEsotericPolymathDailyPreparation(addSpellToEsotericPolymathBook(c, id), id);
        expect(getSpellsKnownLimits(pg, getSpells())).toEqual({ ...getSpellsKnownLimits(c, getSpells()), 1: 2 });
    });

    it('R5 il distintivo della Dedizione si stampa e torna dopo un calo di livello', () => {
        const id = incantesimo('Invisibility');
        const c = personaggio('Wizard', { level: 8, feats: dedication() }, pg => ({ ...pg,
            spellcasting: { ...pg.spellcasting!, archetypeEntry: { ...pg.spellcasting!.archetypeEntry!, knownSpells: [id] } } }));
        const prepared = setEsotericPolymathDailyPreparation(c, id);
        const lower = prepareCharacterUpdate({ ...prepared, level: 1 });
        const back = prepareCharacterUpdate({ ...lower, level: 8 });
        for (const pg of [prepared, back]) {
            const rows = getSpellPrintData(pg).entries.find(e => e.id === 'bard')!.ranks.flatMap(r => r.spells);
            expect.soft(rows.map(s => [s.rank, s.signature])).toEqual([[2, true], [3, true]]);
        }
    });

    it('R5 tolta la Dedizione, il prestito non passa allo Stregone', () => {
        const id = incantesimo('Summon Fey');
        const c = personaggio('Sorcerer', { level: 8, feats: dedication() });
        const prepared = setEsotericPolymathDailyPreparation(addSpellToEsotericPolymathBook(c, id), id);
        const removed = prepareCharacterUpdate({ ...prepared, feats: [talento('Esoteric Polymath', 6)] });
        expect(getSummonSpellSources(removed).some(s => s.slug === 'summon-fey')).toBe(false);
    });

    it('R1 e D1 Zoofonia da Bardo secondo non rende distintivo il repertorio dello Stregone', () => {
        const c = personaggio('Sorcerer', {
            level: 20, secondaryClassId: classe('Bard'), variantRules: { ...createEmptyCharacter().variantRules, dualClass: true },
            secondaryClassSpecializationId: 'muse_zoophonia', feats: [talento('Ultimate Polymath', 20)],
        }, pg => ({ ...pg, spellcasting: { ...pg.spellcasting!, knownSpells: [incantesimo('Fireball')] } }));
        expect.soft(isSignatureSpell(c, incantesimo('Fireball'))).toBe(false);
        expect.soft(hasSummonSpell(c)).toBe(true);
        expect(getSummonSpellSources(c).find(s => s.slug === 'summon-animal')?.ranks).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    });

    it('R5 sullo Stregone la seconda Dedizione tiene separati libro, prestito, stampa ed evocazione', () => {
        const id = incantesimo('Summon Fey');
        const c = personaggio('Sorcerer', { level: 10, feats: [talento('Cleric Dedication', 2), ...dedication().map(f => ({ ...f, level: f.level + 2 }))] },
            pg => ({ ...pg, spellcasting: { ...pg.spellcasting!, knownSpells: [incantesimo('Fireball')],
                archetypeEntries: pg.spellcasting!.archetypeEntries?.map(e => ({ ...e, knownSpells: [incantesimo('Fear')] })) } }));
        expect(c.spellcasting?.archetypeEntries?.[0]?.archetypeSlug).toBe('bard');
        expect.soft(getEsotericPolymathAvailableSpells(c).map(s => s.spell.name)).toEqual(['Fear']);
        const pg = prepareCharacterUpdate(setEsotericPolymathDailyPreparation(addSpellToEsotericPolymathBook(c, id), id));
        expect.soft(getSummonSpellSources(pg).filter(s => s.slug === 'summon-fey')).toMatchObject([{ origin: 'archetype', ranks: [1] }]);
        expect.soft(hasSummonSpell(pg)).toBe(true);
        expect(getSpellPrintData(pg).entries.filter(e => e.ranks.some(r => r.spells.some(s => s.spell.id === id))).map(e => e.id)).toEqual(['bard']);
    });

    it('D1 Evoca in prestito segue Supremo Eclettismo anche in stampa', () => {
        const id = incantesimo('Summon Fey');
        const c = personaggio('Bard', { level: 20, feats: [talento('Esoteric Polymath', 2), { ...talento('Ultimate Polymath', 20), featId: 'ultimate-polymath' }] });
        const pg = setEsotericPolymathDailyPreparation(addSpellToEsotericPolymathBook(c, id), id);
        const ranks = Object.keys(pg.spellcasting!.spellSlots).map(Number);
        expect.soft(getSummonSpellSources(pg).find(s => s.slug === 'summon-fey')?.ranks).toEqual(ranks);
        expect(getSpellPrintData(pg).entries[0].ranks.flatMap(r => r.spells.filter(s => s.spell.id === id).map(s => s.rank))).toEqual(ranks);
    });
});

describe('Cultore dell’Esoterismo', () => {
    it('il libro del Bardo come seconda classe non presta incantesimi alla prima e conserva la preparazione', () => {
        const id = incantesimo('Soothe');
        const first = personaggio('Sorcerer', { level: 5, feats: [talento('Esoteric Polymath', 2)] });
        const dual = prepareCharacterUpdate({ ...first, secondaryClassId: classe('Bard'), variantRules: { ...first.variantRules, dualClass: true } });
        const view = secondaryClassView(dual)!;
        const prepared = setEsotericPolymathDailyPreparation(addSpellToEsotericPolymathBook(view, id), id);
        const printed = (c: typeof dual) => getSpellPrintData(c).entries.slice(0, 2).map(e =>
            e.ranks.flatMap(r => r.spells.filter(s => s.spell.id === id).map(s => s.rank)));
        expect.soft(printed(prepareCharacterUpdate(applySecondaryClassViewUpdate(dual, prepared)))).toEqual([[], [1]]);
        const learned = setEsotericPolymathDailyPreparation({ ...view, spellcasting: { ...view.spellcasting!, knownSpells: [id] } }, id);
        expect(printed(prepareCharacterUpdate(applySecondaryClassViewUpdate(dual, learned)))).toEqual([[], [1, 2, 3]]);
    });

    it('B7 con il Bardo secondo, il libro segue la sua musa e Deep Lore anche dopo il ricalcolo', () => {
        const id = incantesimo('Soothe');
        const c = personaggio('Sorcerer', {
            level: 18, secondaryClassId: classe('Bard'), secondaryClassSpecializationId: 'muse_polymath',
            variantRules: { ...createEmptyCharacter().variantRules, dualClass: true }, feats: [talento('Esoteric Polymath', 2), talento('Deep Lore', 18)],
            spellbook: { deepLore: { extraSpells: { 1: id } } },
        });
        const bard = secondaryClassView(c)!;
        const names = (pg: typeof c) => getEsotericPolymathAvailableSpells(pg).map(s => s.spell.name).sort();
        expect.soft(names(bard)).toEqual(['Phantasmal Minion', 'Soothe']);
        expect.soft(c.spellcasting?.knownSpells).not.toContain(id);
        const prepared = setEsotericPolymathDailyPreparation(bard, incantesimo('Phantasmal Minion'));
        const saved = prepareCharacterUpdate(applySecondaryClassViewUpdate(c, prepared));
        expect(isSignatureSpell(secondaryClassView(saved)!, incantesimo('Phantasmal Minion'))).toBe(true);
    });

    it('un distintivo salvato e poi dimenticato non potenzia il prestito', () => {
        const id = incantesimo('Soothe');
        const c = personaggio('Bard', { level: 5, feats: [talento('Esoteric Polymath', 2)] });
        const book = addSpellToEsotericPolymathBook(c, id);
        const prepared = setEsotericPolymathDailyPreparation({ ...book, spellcasting: { ...book.spellcasting!, signatureSpells: [id] } }, id);
        expect(getSpellPrintData(prepared).entries[0].ranks.flatMap(r => r.spells.map(s => s.rank))).toEqual([1]);
    });

    it('il prestito compare anche nella linguetta e nello slot di evocazione del suo grado', () => {
        const id = incantesimo('Summon Fey');
        const c = personaggio('Bard', { level: 5, feats: [talento('Esoteric Polymath', 2)] });
        const prepared = setEsotericPolymathDailyPreparation(addSpellToEsotericPolymathBook(c, id), id);
        expect.soft(hasSummonSpell(prepared)).toBe(true);
        const rows = (rank: number) => getRestrictedSlotSpells(prepared, { source: 'master-summoner', rank, max: 1, used: 0, allowed: [id] }, getSpellByStoredId);
        expect(rows(1)).toHaveLength(1);
        expect(rows(2)).toHaveLength(0);
    });

    it('anche il Colpo dell’Arciere Mistico legge i gradi del giorno', () => {
        const id = incantesimo('Spiritual Armament');
        const c = personaggio('Bard', { level: 6, feats: [talento('Esoteric Polymath', 2), talento('Eldritch Archer Dedication', 6)] });
        const prepared = setEsotericPolymathDailyPreparation(addSpellToEsotericPolymathBook(c, id), id);
        const ranks = (pg: typeof c) => getEldritchShotOptions(pg).filter(o => o.spellId === id).map(o => o.rank);
        expect.soft(ranks(prepared)).toEqual([2]);
        expect(ranks({ ...prepared, spellcasting: { ...prepared.spellcasting!, knownSpells: [id] } })).toEqual([2, 3]);
    });

    it('B7 il cambio di musa sostituisce la voce e chiude la preparazione precedente', () => {
        const c = personaggio('Bard', { level: 5, classSpecializationId: 'muse_polymath', feats: [talento('Esoteric Polymath', 2)] });
        const id = incantesimo('Phantasmal Minion');
        const prepared = setEsotericPolymathDailyPreparation(c, id);
        expect.soft(isSignatureSpell(prepared, id)).toBe(true);
        expect(getSpellsKnownLimits(prepared, getSpells())).toEqual(getSpellsKnownLimits(c, getSpells()));
        const changed = prepareCharacterUpdate(applyClassSpecializationSelection(prepared, 'muse_maestro'));
        expect(getEsotericPolymathAvailableSpells(changed).map(s => s.spell.name)).toEqual(['Soothe']);
        expect(changed.spellbook?.esotericPolymath?.dailyPreparation).toBeNull();
        const restored = prepareCharacterUpdate(applyClassSpecializationSelection(changed, 'muse_polymath'));
        expect(isSignatureSpell(restored, id)).toBe(false);
    });

    it('B7 il libro segue Faceless Trickster anche scendendo di livello e togliendo il talento', () => {
        const feat = talento('Faceless Trickster', 8);
        const c = personaggio('Bard', { level: 8, feats: [talento('Esoteric Polymath', 2)] });
        const added = prepareCharacterUpdate({ ...c, feats: [...c.feats, feat] });
        const id = incantesimo('Animal Form');
        expect(getEsotericPolymathAvailableSpells(added).map(s => s.spell.name)).toEqual(['Pest Form', 'Animal Form']);
        expect(addSpellToEsotericPolymathBook(added, id, true)).toBe(added);
        const prepared = setEsotericPolymathDailyPreparation(added, id);
        const lower = prepareCharacterUpdate({ ...prepared, level: 7 });
        expect(getEsotericPolymathAvailableSpells(lower)).toEqual([]);
        const back = prepareCharacterUpdate({ ...lower, level: 8 });
        expect(getEsotericPolymathAvailableSpells(back).find(s => s.isDailyPreparation)?.spell.id).toBe(id);
        const removed = prepareCharacterUpdate({ ...back, feats: c.feats });
        expect(getEsotericPolymathAvailableSpells(removed)).toEqual([]);
        expect(removed.spellbook?.esotericPolymath?.dailyPreparation).toBeNull();
    });

    it('B7 include solo le scelte di Sacred Spells e Deep Lore e lascia fuori gli oggetti', () => {
        const c = personaggio('Bard', {
            level: 18, feats: [
                talento('Esoteric Polymath', 2), talento('Faceless Trickster', 8), talento('Deep Lore', 18),
                { ...talento('Sacred Spells', 4), customSlot: true, choiceMap: { sacredSpell0: incantesimo('Infuse Vitality') } },
            ],
            spellbook: { deepLore: { extraSpells: { 1: incantesimo('Soothe') } } },
        });
        const pg = { ...c, spellcasting: { ...c.spellcasting!,
            knownSpells: [...c.spellcasting!.knownSpells, ...['Fear', 'Daze'].map(incantesimo)],
            itemGrantedSpells: [incantesimo('Fear')] } };
        const book = getEsotericPolymathAvailableSpells(pg);
        expect(book.map(s => s.spell.name).sort()).toEqual(['Animal Form', 'Daze', 'Infuse Vitality', 'Pest Form', 'Soothe']);
        expect(book.every(s => s.isInRepertoire && !s.removable)).toBe(true);
        const manual = addSpellToEsotericPolymathBook(pg, incantesimo('Fear'));
        expect(isSignatureSpell(setEsotericPolymathDailyPreparation(manual, incantesimo('Fear')), incantesimo('Fear'))).toBe(false);
        const choice = setEsotericPolymathDailyPreparation(c, incantesimo('Animal Form'));
        expect(getSpellsKnownLimits(choice, getSpells())).toEqual(getSpellsKnownLimits(c, getSpells()));
    });

    it('togliere il talento chiude la preparazione, rimetterlo ritrova il libro', () => {
        const feat = talento('Esoteric Polymath', 2);
        const c = personaggio('Bard', { level: 5, feats: [feat],
            spellbook: { esotericPolymath: { occultSpells: [incantesimo('Soothe')], dailyPreparation: null } } },
            pg => ({ ...pg, spellcasting: { ...pg.spellcasting!, knownSpells: [incantesimo('Soothe')] } }));
        const book = addSpellToEsotericPolymathBook(c, incantesimo('Slow'), true);
        const prepared = setEsotericPolymathDailyPreparation(book, incantesimo('Soothe'));
        expect(isSignatureSpell(prepared, incantesimo('Soothe'))).toBe(true);
        const removed = prepareCharacterUpdate({ ...prepared, feats: c.feats.filter(f => f.featId !== feat.featId) });
        expect(getEsotericPolymathAvailableSpells(removed)).toEqual([]);
        const restored = prepareCharacterUpdate({ ...removed, feats: [...removed.feats, { ...feat, featId: 'esoteric-polymath' }] });
        expect(isSignatureSpell(restored, incantesimo('Soothe'))).toBe(false);
        expect(getEsotericPolymathAvailableSpells(restored).map(s => s.spell.name)).toContain('Slow');
        expect(removeSpellFromEsotericPolymathBook(restored, incantesimo('Soothe'))).toBe(restored);
    });

    it('B3 anche la lettura diretta ignora le vecchie versioni automatiche', () => {
        const c = personaggio('Bard', { level: 5 });
        const spell = getSpells().find(s => s.name === 'Soothe')!;
        const old = { ...c, spellcasting: { ...c.spellcasting!, knownSpells: [spell.id],
            heightenedSpells: [{ spellId: spell.id, heightenedLevel: 2, _esotericPolymath: true }] } };
        expect(getSpontaneousHeightenedSpells(old, [spell], 2)).toEqual([]);
    });

    it('Evoca segue la preparazione sia in prestito sia come distintivo', () => {
        const id = incantesimo('Summon Fey');
        const c = personaggio('Bard', { level: 5, feats: [talento('Esoteric Polymath', 2)], spellbook: {} });
        const book = addSpellToEsotericPolymathBook(c, id, true);
        const prepared = setEsotericPolymathDailyPreparation(book, id);
        const ranks = (pg: typeof c) => getSummonSpellSources(pg).find(s => s.slug === 'summon-fey')?.ranks;
        expect(ranks(prepared)).toEqual([1]);
        expect(ranks({ ...prepared, spellcasting: { ...prepared.spellcasting!, knownSpells: [id] } })).toEqual([1, 2, 3]);
    });
});
