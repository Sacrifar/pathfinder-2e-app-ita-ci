import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { getClassIdByName } from '../data/classMetadata';
import { getFeatById, getSpells } from '../data/pf2e-loader';
import { it as italian } from '../i18n/it';
import { recalculateCharacter } from './characterRecalculator';
import { getFeaturePlanChoices } from './featurePlanChoices';
import { getAllArcaneSchools, parseSchoolDescription } from './wizardArcaneSchool';
import { getBookSpellEntries, getSpellbookStats, resolveSpell } from './wizardSpellbook';
import { addBrowserSpellTo } from './spellsPanelState';
import { secondaryClassView } from './secondaryClassView';
import { getDrainBondedItemUses } from './wizardBond';
import { initializeSpellcastingForClass, resetSpellSlotUsage } from './spellcastingInitializer';
import { getSpellPrintData } from './printSpells';
import { getVisiblePreparedSlots } from './preparedSlots';
import { getEldritchShotOptions } from './eldritchShotStrike';
import { bookCantrips, setBookCantrip } from './spellListData';

const plan = (c: Character) => getFeaturePlanChoices(c, {
    t: key => italian[key] || key, language: 'it', getName: e => e.nameIt || e.name,
});
const school = (name: string) => getAllArcaneSchools().find(s => s.name.endsWith(name))!.id;
const spell = (name: string) => getSpells().find(s => s.name === name)!.id;
const wizard = (name = 'Battle Magic', level = 1) => recalculateCharacter(initializeSpellcastingForClass({
    ...createEmptyCharacter(), classId: getClassIdByName('Wizard')!, level, classSpecializationId: school(name),
}));
const choose = (c: Character, id: string, value: string) => {
    const row = plan(c).find(s => s.id === id)!;
    expect(row?.options.map(o => o.value), id).toContain(value);
    return row.select(c, value);
};
const reopen = (c: Character) => prepareStoredCharacter(JSON.parse(JSON.stringify(c)));
const book = (c: Character) => getBookSpellEntries(c).map(s => resolveSpell(s.spellId)?.name);
const learn = (c: Character, name: string) => reopen(addBrowserSpellTo(c, resolveSpell(spell(name))!, {
    activeSubTab: 'class', browserTarget: 'class', browserArchetypeSlug: null, slotMode: false,
    browserMiraculous: false, browserSlotRank: null, browserSlotIndex: null, browserSlotAlt: false, altMode: null,
}));
const printed = (c: Character) => getSpellPrintData(c).entries[0].cantrips.spells.map(s => s.spell.name);
const ray = 'Telekinetic Projectile';
const curriculum = 'wizard-curriculum-0-0';

describe('Libro del Mago', () => {
    it('imparare Scudo non toglie il sesto pronto né il tiro dell’Arciere e i posti liberi si riempiono', () => {
        const c = choose(wizard('Battle Magic', 7), curriculum, spell(ray));
        const names = ['Protect Companion', 'Daze', 'Detect Magic', 'Figment', 'Read Aura'];
        const initial = reopen({ ...c, feats: [{ featId: 'eldritch-archer-dedication', source: 'class', level: 6 }],
            spellcasting: { ...c.spellcasting!, knownSpells: names.slice(0, 4).map(spell), preparedSlots: {} } });
        const full = learn(initial, 'Read Aura');
        expect(printed(full)).toEqual([...names, ray]);
        expect(reopen(full).spellcasting!.preparedSlots?.[0]).toBeUndefined();
        const next = learn(full, 'Shield');
        expect(book(next)).toHaveLength(7);
        expect.soft(printed(next)).toEqual(printed(full));
        expect.soft(getEldritchShotOptions(next).map(o => o.spellId)).toContain(spell(ray));
        expect(next.spellcasting!.preparedSlots?.[0]?.map(s => s.spellId)).toEqual([...names, ray].map(spell));
        expect(printed(learn(setBookCantrip(next, 0, null), 'Light'))).toEqual([...names.slice(1), ray]);
    });

    it.each([false, true])('cambio del trucchetto del curriculum, preparazione esplicita %s, vale solo fino al riposo', explicit => {
        const initial = choose(wizard('Battle Magic', 5), curriculum, spell(ray));
        const pg = explicit ? setBookCantrip(initial, 0, spell(ray)) : initial;
        const today = reopen(choose(pg, curriculum, spell('Shield')));
        // Only the implicit preparation can still fill a free slot with Shield.
        expect.soft(printed(today)).toEqual(explicit ? [ray] : [ray, 'Shield']);
        expect(bookCantrips(today)!.known.map(s => s.name)).toEqual(['Shield']);
        const tomorrow = reopen(resetSpellSlotUsage(today));
        expect.soft(tomorrow.spellcasting!.preparedSlots?.[0]?.[0].spellId).toBeNull();
        expect.soft(printed(learn(tomorrow, ray))).not.toContain(ray);
        expect(printed(reopen(resetSpellSlotUsage(learn(today, ray))))).toContain(ray);
    });

    it('Fusione non usa il 10° neppure con scambi salvati, resta il secondo slot del talento', () => {
        const c = wizard('Unified Magical Theory', 19);
        const blended = reopen({ ...c, wizardArcaneThesis: 'spell-blending', wizardSpellBlending: { trades: [{ from: 8, to: 10 }] } });
        expect.soft(blended.spellcasting!.spellSlots[8]).toEqual(c.spellcasting!.spellSlots[8]);
        expect.soft(blended.spellcasting!.spellSlots[10].max).toBe(1);
        const swapped = reopen({ ...blended, wizardSpellBlending: { trades: [], cantripTradeRank: 10 } });
        expect.soft(swapped.spellcasting!.spellSlots[10].max).toBe(1);
        expect.soft(getSpellPrintData(swapped).entries[0].cantrips.limit).toBe(5);
        for (const featId of ["archwizard's-might", 'tP26mgaFPpr6df1i']) {
            const up = reopen({ ...blended, level: 20, feats: [{ featId, level: 20, source: 'class' }] });
            expect.soft(up.spellcasting!.spellSlots[10].max).toBe(2);
        }
    });

    it('al riposo perde solo la preparazione uscita dal curriculum, anche dopo riapertura', () => {
        const c = choose(wizard('Battle Magic', 5), 'wizard-curriculum-3-0', spell('Fireball'));
        const prepared = addBrowserSpellTo(c, resolveSpell(spell('Fireball'))!, {
            activeSubTab: 'class', browserTarget: 'class', browserArchetypeSlug: null, slotMode: true,
            browserMiraculous: false, browserSlotRank: 3, browserSlotIndex: 0, browserSlotAlt: false, altMode: null,
        });
        const rest = (pg: Character) => reopen(resetSpellSlotUsage(reopen(pg)));
        const first = (pg: Character) => getVisiblePreparedSlots(pg, 3)[0].spellId;
        expect(first(prepared)).toBe(spell('Fireball'));
        const down = rest({ ...prepared, level: 2 });
        expect(first(reopen({ ...down, level: 5 }))).toBe(spell('Fireball'));
        const changed = choose(prepared, 'wizard-curriculum-3-0', spell('Earthbind'));
        expect(first(changed)).toBe(spell('Fireball'));
        const next = rest(changed);
        expect(book(next)).toEqual(['Earthbind']);
        expect.soft(first(next)).toBeNull();
        expect.soft(getSpellPrintData(next).entries[0].ranks.find(r => r.rank === 3)?.preparedSlots?.[0].spell).toBeUndefined();
        const learned = rest({ ...changed, spellcasting: { ...changed.spellcasting!, knownSpells: ['fireball'] } });
        expect(first(learned)).toBe(spell('Fireball'));
        const regained = choose(changed, 'wizard-curriculum-3-0', spell('Fireball'));
        expect(first(rest(regained))).toBe(spell('Fireball'));
        const other = choose(down, 'wizard-school', school('Mentalism'));
        expect(first(reopen({ ...rest(other), level: 5 }))).toBeNull();
    });

    it('il beneficio di Teoria Unificata non cancella una copia già appresa', () => {
        const entry = { spellId: spell('Breathe Fire'), rank: 1, source: 'learned' as const };
        const c = { ...wizard('Unified Magical Theory'), wizardSpellbook: { spells: [entry] } };
        const picked = choose(c, 'wizard-umt-spell', entry.spellId);
        expect(reopen(choose(picked, 'wizard-school', school('Battle Magic'))).wizardSpellbook?.spells).toContainEqual(entry);
    });

    it('Teoria Magica Unificata concede entrambi i focalizzati senza curriculum', () => {
        const c = wizard('Unified Magical Theory', 8);
        const advanced = recalculateCharacter({ ...c, feats: [{ featId: 'advanced-school-spell', level: 8, source: 'class' }] });
        expect.soft(c.spellcasting!.focusSpells).toContain(spell('Hand of the Apprentice'));
        expect(advanced.spellcasting!.focusSpells).toContain(spell('Interdisciplinary Incantation'));
        expect(book(advanced)).toEqual([]);
    });

    it.each(['advanced-school-spell', '5hUj7glY8YnO5sBI'])('riserva 2 con %s e 1 sotto il livello', featId => {
        const c = recalculateCharacter({ ...wizard('Battle Magic', 8), feats: [{ featId, level: 8, source: 'class' }] });
        expect(c.spellcasting!.focusSpells).toContain(spell('Energy Absorption'));
        expect(c.spellcasting!.focusPool?.max).toBe(2);
        const down = reopen({ ...c, level: 7 });
        expect(down.spellcasting!.focusPool?.max).toBe(1);
        expect(down.spellcasting!.focusSpells).not.toContain(spell('Energy Absorption'));
        expect(reopen({ ...down, level: 8 }).spellcasting!.focusPool?.max).toBe(2);
    });

    it.each(['Elemental School', 'Thassilonian Rune Magic'])('esclude %s senza archetipo, preserva la scelta salvata', name => {
        const id = school(name);
        const c = wizard('Battle Magic', 8);
        const row = plan(c).find(s => s.id === 'wizard-school')!;
        expect(row.options.map(o => o.value)).not.toContain(id);
        expect(row.select(c, id).classSpecializationId).toBe(c.classSpecializationId);
        expect(plan(reopen(wizard(name))).find(s => s.id === row.id)?.value).toBe(id);
        const slug = name === 'Elemental School' ? 'elementalist-dedication' : 'runelord-dedication';
        for (const featId of [slug, getFeatById(slug)!.rawId!]) {
            const allowed: Character = { ...c, feats: [{ featId, level: 2, source: 'class' }] };
            expect(choose(allowed, row.id, id).classSpecializationId).toBe(id);
        }
    });

    it('legge nomi senza UUID e senza titolo, ma non offre Aquatic Arsenal senza dati', () => {
        const html = '<p><strong>3rd:</strong> aquatic arsenal, @UUID[Compendium.pf2e.spells-srd.Item.Crashing Wave]</p>';
        expect(parseSchoolDescription(html).curriculum.rank3).toEqual(['aquatic arsenal', 'Crashing Wave']);
        const third = plan(wizard('Corentyn Armada', 5)).find(row => row.id === 'wizard-curriculum-3-0')!;
        expect(third.options.map(o => o.value)).toEqual([spell('Crashing Wave')]);
    });

    it.each([['Magical Technologies', 20], ['Shadow Veils', 19]] as const)('curriculum %s nel piano', (name, count) => {
        const c = wizard(name, 17);
        const choices = plan(c).filter(s => s.id.startsWith('wizard-curriculum-'));
        const ids = new Set(choices.flatMap(s => s.options.map(o => o.value)));
        expect(ids.size).toBe(count);
        if (name === 'Magical Technologies') expect(choices[1].options.map(o => o.value).sort()).toEqual(['Mending', 'Runic Weapon', 'Summon Construct'].map(spell).sort());
        if (name === 'Shadow Veils') expect(ids.has(spell('Slither'))).toBe(true);
    });

    it('Vincolo non richiama il grado 10', () => {
        const c = wizard('Unified Magical Theory', 19);
        expect(c.spellcasting!.spellSlots[10].max).toBe(1);
        expect(getDrainBondedItemUses(c)).toBe(9);
    });

    it('al cambio scuola anche la lista dei focalizzati segue la scuola', () => {
        const c = choose(wizard(), 'wizard-school', school('Unified Magical Theory'));
        expect(reopen(c).spellcasting!.focusSpells).toEqual([spell('Hand of the Apprentice')]);
    });

    it('dieci più cinque dal selettore e tre di scuola danno 11 e 7 anche nel riepilogo', () => {
        let c = wizard();
        const curriculum = getAllArcaneSchools().find(s => s.id === school('Battle Magic'))!.curriculumSpells;
        for (const rank of [0, 1]) {
            const list = getSpells().filter(s => s.rank === rank && !s.isRitual && !s.traits.includes('focus') && s.traditions.includes('arcane')
                && ![...curriculum.cantrips, ...curriculum.rank1].includes(s.id)).slice(0, rank ? 5 : 10);
            for (const s of list) c = addBrowserSpellTo(c, s, {
                activeSubTab: 'class', browserTarget: 'class', browserArchetypeSlug: null, slotMode: false,
                browserMiraculous: false, browserSlotRank: null, browserSlotIndex: null, browserSlotAlt: false, altMode: null,
            });
        }
        for (const row of plan(c).filter(r => r.id.startsWith('wizard-curriculum-'))) {
            const current = plan(c).find(r => r.id === row.id)!;
            c = current.select(c, current.options[0].value);
        }
        c = reopen(c);
        expect(book(c)).toHaveLength(18);
        expect(getSpellbookStats(c)).toMatchObject({ totalSpells: 18, byRank: { 0: 11, 1: 7 }, bySource: { learned: 15, curriculum: 3 } });
        expect(book(reopen(choose(c, 'wizard-school', school('Mentalism'))))).toHaveLength(15);
    });

    it('il libro del Mago seconda classe conserva le risposte nella propria vista', () => {
        const empty = createEmptyCharacter();
        const dual = reopen({ ...empty, classId: getClassIdByName('Fighter')!, variantRules: { ...empty.variantRules, dualClass: true },
            secondaryClassId: getClassIdByName('Wizard')!, secondaryClassSpecializationId: school('Battle Magic') });
        const picked = reopen(choose(dual, 'second-wizard-curriculum-0-0', spell('Shield')));
        expect(book(secondaryClassView(picked)!)).toEqual(['Shield']);
        expect(book(picked)).toEqual([]);
        const changed = reopen(choose(picked, 'second-wizard-curriculum-0-0', spell(ray)));
        expect(printed(secondaryClassView(changed)!)).toEqual(['Shield', ray]);
        expect(changed.spellcasting?.preparedSlots?.[0]).toBeUndefined();
        expect(printed(secondaryClassView(reopen(resetSpellSlotUsage(changed)))!)).toEqual([ray]);
    });

    it('Magia Bellica e Mentalismo non riversano nel libro le liste intere', () => {
        const c = wizard();
        expect.soft(book(c)).toEqual([]);
        expect(book(choose(c, 'wizard-school', school('Mentalism')))).toEqual([]);
    });

    it('tre scelte distinte, un nuovo grado alla volta, riapertura, discesa, risalita e cambio scuola', () => {
        let c = wizard();
        const choices = () => plan(c).filter(s => s.id.startsWith('wizard-curriculum-'));
        expect(choices()).toHaveLength(3);
        c = choose(c, 'wizard-curriculum-0-0', spell('Shield'));
        c = choose(c, 'wizard-curriculum-1-0', spell('Breathe Fire'));
        expect(choices()[2].options).toHaveLength(2);
        c = choose(c, 'wizard-curriculum-1-1', spell('Mystic Armor'));
        expect(getBookSpellEntries(c).map(s => s.rank)).toEqual([0, 1, 1]);
        c = recalculateCharacter({ ...c, level: 5 });
        expect(choices()).toHaveLength(5);
        c = choose(c, 'wizard-curriculum-3-0', spell('Fireball'));
        c = reopen({ ...c, level: 2 });
        expect(book(c)).not.toContain('Fireball');
        c = reopen({ ...c, level: 5 });
        expect(book(c)).toEqual(['Shield', 'Breathe Fire', 'Mystic Armor', 'Fireball']);
        expect(c.wizardSpellbook!.spells[3]?.rank).toBe(3);
        const old = choices()[0];
        c = choose(c, 'wizard-school', school('Mentalism'));
        expect(book(reopen(old.select(c, spell('Shield'))))).toEqual([]);
    });

    it('conserva voci ambigue, date, manuali e sconosciute correggendo il grado', () => {
        const c = wizard();
        const spells = [
            { spellId: spell('Fireball'), rank: 1, source: 'curriculum' as const, dateAdded: '2025-01-01' },
            { spellId: 'falling-stars', rank: 1, source: 'curriculum' as const },
            { spellId: spell('Shield'), rank: 1, source: 'learned' as const },
            { spellId: 'missing', rank: 1, source: 'curriculum' as const },
        ];
        const saved = reopen({ ...c, wizardSpellbook: { spells } });
        const next = reopen(choose(saved, 'wizard-school', school('Mentalism')));
        expect(next.wizardSpellbook!.spells).toEqual(spells.map((s, i) => ({ ...s, rank: [3, 9, 0, 1][i] })));
    });
});
