import { expect, it } from 'vitest';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getFeatById, getSpells } from '../data/pf2e-loader';
import { getDeities } from '../data/deities';
import { getInnateSpellsFromSource } from '../data/innateSpellSources';
import { checkPrerequisites } from './prereqValidator';
import { recalculateSenses } from './recalcMovementSenses';
import { calculateSpellSlots } from '../data/spellSlotProgression';
import { processClassSpellExtras } from './classSpellExtras';
import { mainSpellRepertoire } from './mainSpellRepertoire';
import { offersRepertoireRank } from './spellHeightening';
import { getCantripsKnownLimit, getSpellsKnownLimits } from './spellListData';
import { getSpellByStoredId } from './spellSlug';
import { addBrowserSpellTo, getEmptySpellCount } from './spellsPanelState';
import { getSignatureRefusal } from './signatureSpellRules';
import { applyAncestralMage, applySorcererEvolutionSpells, applySorcererFreeCasts, getBlessedBloodSpellNames } from './sorcererEvolutions';

function caster(level: number, spec: string, feats: { featId: string; level: number; choiceMap?: Record<string, string> }[] = [], name = 'Sorcerer') {
    const classId = getClassIdByName(name)!;
    return {
        classId, level, classSpecializationId: spec, feats, skills: [],
        spellcasting: { spellcastingType: 'spontaneous', knownSpells: [], focusSpells: [],
            spellSlots: calculateSpellSlots(classId, level) },
    } as unknown as Character;
}
const rows = (c: Character) => mainSpellRepertoire(c, c.spellcasting!.knownSpells, getSpellByStoredId);
const id = (slug: string) => getSpellByStoredId(slug)!.id;

it('Fenice impara Cleanse Affliction solo al quarto, anche riaprendo la scheda', () => {
    const c = processClassSpellExtras(caster(7, 'bloodline_phoenix'));
    const entry = rows(processClassSpellExtras(JSON.parse(JSON.stringify(c)))).entries.get(id('cleanse-affliction'))!;
    expect(entry.placed).toBe(4);
    expect(offersRepertoireRank(entry, 4)).toBe(true);
    expect(offersRepertoireRank(entry, 2)).toBe(false);
    const signature = (slug: string) => getSignatureRefusal({
        ...c, spellcasting: { ...c.spellcasting!, signatureSpells: [id(slug)] },
    }, entry.spell.id);
    expect(signature('see-the-unseen')).toBeNull();
});

it('Greater Crossblooded concede Heal al massimo, senza spostare il trucchetto', () => {
    const c = caster(18, 'bloodline_imperial', [
        { featId: 'crossblooded-evolution', level: 8, choiceMap: { bloodline: 'angelic' } },
        { featId: 'doD3jZylVXZ0oHWO', level: 18, choiceMap: { crossGift0: id('heal'), crossGift1: id('light') } },
    ]);
    const active = processClassSpellExtras(c);
    expect(rows(active).entries.get(id('heal'))?.placed).toBe(9);
    expect(getSignatureRefusal({ ...active, spellcasting: { ...active.spellcasting!, signatureSpells: [id('implosion')] } }, id('heal'))).toBe('rank');
    expect(getSpellsKnownLimits(active, getSpells())).toMatchObject({ 1: 4, 9: 5 });
    expect(getCantripsKnownLimit(active)).toBe(getCantripsKnownLimit({ ...c, feats: [] }) + 1);
    const down = processClassSpellExtras({ ...active, level: 17 });
    expect(rows(down).entries.has(id('heal'))).toBe(false);
    const up = processClassSpellExtras({ ...caster(19, 'bloodline_imperial'), feats: down.feats });
    expect(rows(up).entries.get(id('heal'))?.placed).toBe(10);
    expect(up.feats).toEqual(c.feats);
});

it('un dono non sovrascrive una versione già imparata', () => {
    const c = caster(7, 'bloodline_phoenix');
    const spellId = id('cleanse-affliction');
    const known = { ...c, spellcasting: { ...c.spellcasting!, knownSpells: [spellId], spellRanks: { [spellId]: 3 } } };
    const active = processClassSpellExtras(known);
    expect(rows(active).entries.get(spellId)?.learned).toEqual(new Set([3, 4]));
    expect(rows(processClassSpellExtras({ ...active, level: 6 })).entries.get(spellId)?.placed).toBe(3);
});

it.each(['cleanse-affliction', 'fireball'])('imparare %s prima o dopo il dono conserva il grado base', slug => {
    const spell = getSpellByStoredId(slug)!;
    const phoenix = slug === 'cleanse-affliction';
    const high = phoenix ? caster(7, 'bloodline_phoenix') : caster(19, 'bloodline_imperial', [
        { featId: 'crossblooded-evolution', level: 8, choiceMap: { bloodline: 'elemental', secondaryExemplar: 'fire' } },
        { featId: 'greater-crossblooded-evolution', level: 18, choiceMap: { crossGift0: spell.id } },
    ]);
    const at = (c: Character, level: number) => processClassSpellExtras({ ...c, level, spellcasting: {
        ...c.spellcasting!, spellSlots: calculateSpellSlots(c.classId!, level),
    } });
    const learn = (c: Character) => addBrowserSpellTo(c, spell, {
        activeSubTab: 'class', browserTarget: 'class', browserArchetypeSlug: null, slotMode: false,
        browserMiraculous: false, browserSlotRank: null, browserSlotIndex: null, browserSlotAlt: false, altMode: null,
    });
    const low = phoenix ? 6 : 17;
    const gift = at(high, high.level);
    expect(rows(gift).entries.get(spell.id)?.placed).toBe(phoenix ? 4 : 10);
    for (const c of [learn(at(high, low)), learn(gift)]) {
        const both = at(c, high.level);
        expect.soft(rows(both).entries.get(spell.id)?.learned).toEqual(new Set([spell.rank, phoenix ? 4 : 10]));
        const down = at(JSON.parse(JSON.stringify(both)), low);
        expect.soft(rows(down).entries.get(spell.id)?.learned).toEqual(new Set([spell.rank]));
        expect(at(down, high.level).spellcasting!.knownSpells.filter(s => s === spell.id)).toHaveLength(1);
    }
});

it('Ancestral Mage aggiunge Hydraulic Push al primo grado anche con fonte bilingue', () => {
    const c = caster(10, 'bloodline_elemental', [
        { featId: 'ancestral-blood-magic', level: 1 }, { featId: 'apprentice-sea-witch', level: 5 }, { featId: 'ancestral-mage', level: 10 },
    ]);
    const sea = getInnateSpellsFromSource('ZhXlvowfVIAr8E2x', 'feat').find(s => s.spellId === id('hydraulic-push'))!;
    expect(sea.source).toContain(' (');
    const withRow = (row: typeof sea) => applyAncestralMage({ ...c, spellcasting: { ...c.spellcasting!, innateSpells: [row] } });
    for (const sourceKey of [sea.sourceKey, 'apprentice-sea-witch']) {
        const out = withRow({ ...sea, sourceKey });
        expect.soft(rows(out).entries.get(sea.spellId)?.placed).toBe(1);
        expect(out.spellcasting!.innateSpells?.[0].uses).toBe(1);
    }
    expect(rows(withRow({ ...sea, sourceKey: 'ancestral-mage', source: 'Apprentice Sea Witch' })).entries.size).toBe(0);
    expect(rows(withRow({ ...sea, sourceKey: undefined, source: 'Apprentice Sea Witch' })).entries.size).toBe(1);
});

it('Ancestral Mage aggiunge posti solo per le righe concesse, senza slot giornalieri', () => {
    const sea = getInnateSpellsFromSource('ZhXlvowfVIAr8E2x', 'feat');
    const base = { ...caster(10, 'bloodline_elemental', [
        { featId: 'ancestral-blood-magic', level: 1 }, { featId: 'apprentice-sea-witch', level: 5 }, { featId: 'YNk0BekymS3bBvCT', level: 10 },
    ]), sorcererExemplar: 'fire' };
    const heritage = (slug: string) => ({ ...sea[0], spellId: id(slug), sourceType: 'heritage' as const });
    const c = { ...base, spellcasting: { ...base.spellcasting!, innateSpells: [...sea, heritage('hydraulic-push'),
        heritage('breathe-fire'), heritage('detect-magic')] } };
    const active = applyAncestralMage(processClassSpellExtras(c));
    const limit = getSpellsKnownLimits(active, getSpells())[1];
    expect.soft(limit).toBe(6);
    expect.soft(getEmptySpellCount(active, 1, limit, rows(active).placesAt(1))).toBe(3);
    expect.soft(getCantripsKnownLimit(active)).toBe(getCantripsKnownLimit(base) + 1);
    expect(active.spellcasting!.spellSlots[1].max).toBe(4);
    const down = applyAncestralMage(processClassSpellExtras({ ...active, level: 9 }));
    expect(getSpellsKnownLimits(down, getSpells())[1]).toBe(4);
    const manual = applyAncestralMage(processClassSpellExtras({ ...c, spellcasting: { ...c.spellcasting, knownSpells: [id('heal'), id('fear')] } }));
    expect.soft(getEmptySpellCount(manual, 1, getSpellsKnownLimits(manual, getSpells())[1], rows(manual).placesAt(1))).toBe(1);
});

it('Occult Evolution lascia tre posti liberi oltre al dono e a Fear', () => {
    const c = caster(4, 'bloodline_aberrant', [{ featId: 'occult-evolution', level: 4, choiceMap: { dailySpell: id('fear') } }]);
    const rebuild = (ch: Character) => applySorcererEvolutionSpells(processClassSpellExtras(ch));
    const empty = (ch: Character) => getEmptySpellCount(ch, 1, getSpellsKnownLimits(ch, getSpells())[1], rows(ch).placesAt(1));
    const active = rebuild(c);
    expect(rows(active).placesAt(1)).toBe(2);
    expect(empty(active)).toBe(3);
    expect(empty(rebuild(active))).toBe(3);
    const down = rebuild({ ...active, level: 3 });
    expect(rows(down).entries.has(id('fear'))).toBe(false);
    expect(empty(rebuild({ ...down, level: 4 }))).toBe(3);
    const known = rebuild({ ...c, spellcasting: { ...c.spellcasting!, knownSpells: [id('fear')] } });
    expect(empty(known)).toBe(2);
    const gift = rebuild(caster(4, 'bloodline_aberrant', [{ featId: 'occult-evolution', level: 4, choiceMap: { dailySpell: id('phantom-pain') } }]));
    expect(empty(gift)).toBe(3);
});

it('Occult Evolution non sottrae neppure un trucchetto ordinario', () => {
    const c = caster(4, 'bloodline_aberrant', [{ featId: 'lL2fQJ2oRyBgga8Q', level: 4, choiceMap: { dailySpell: id('message') } }]);
    const active = applySorcererEvolutionSpells(processClassSpellExtras(c));
    expect(getCantripsKnownLimit(active)).toBe(getCantripsKnownLimit(c) + 1);
});

const lines = { imperial: 'arcane', angelic: 'divine', aberrant: 'occult', fey: 'primal' };
it('solo quattro delle sedici coppie linea ed Evoluzione sono valide', () => {
    for (const [line, tradition] of Object.entries(lines)) for (const kind of Object.values(lines)) {
        const feat = getFeatById(kind + '-evolution')!;
        const dailySpell = id(kind === 'arcane' ? 'grease' : 'fear');
        const c = caster(4, 'bloodline_' + line, [{ featId: feat.rawId!, level: 4, choiceMap: { dailySpell } }]);
        const ok = kind === tradition;
        const label = line + ' / ' + kind;
        expect.soft(checkPrerequisites(feat, c).met, label).toBe(ok);
        const active = applySorcererEvolutionSpells(processClassSpellExtras(c));
        if (kind === 'divine' || kind === 'primal') {
            expect.soft(active.spellcasting!.restrictedSlots?.map(s => s.rank) ?? [], label).toEqual(ok ? [2] : []);
        } else {
            expect.soft(active.spellcasting!.knownSpells.includes(dailySpell), label).toBe(ok);
            if (kind === 'occult') expect.soft(applySorcererFreeCasts(c).customResources?.length ?? 0, label).toBe(Number(ok));
        }
    }
});

it('cambiare esemplare sospende e ripristina lo slot senza perdere la scelta', () => {
    const c = caster(4, 'bloodline_draconic', [{ featId: 'divine-evolution', level: 4 }]);
    const yes = processClassSpellExtras({ ...c, sorcererExemplar: 'divine' });
    const no = processClassSpellExtras({ ...yes, sorcererExemplar: 'arcane' });
    expect(no.spellcasting!.restrictedSlots).toBeUndefined();
    expect(no.feats).toEqual(c.feats);
    expect(processClassSpellExtras({ ...no, sorcererExemplar: 'divine' }).spellcasting!.restrictedSlots).toEqual(yes.spellcasting!.restrictedSlots);
});

it('Blessed Blood richiede linea divina anche con divinità e scelta salvate', () => {
    const deity = getDeities().find(d => d.spells?.length)!;
    const spell = deity.spells![0].name;
    const feat = getFeatById('blessed-blood-sorcerer')!;
    const c = { ...caster(1, 'bloodline_imperial', [{ featId: feat.rawId!, level: 1, choiceMap: { blessed0: spell } }]), deityId: deity.id };
    expect.soft(checkPrerequisites(feat, c).met).toBe(false);
    expect.soft(getBlessedBloodSpellNames(c)).toEqual([]);
    const divine = { ...c, classSpecializationId: 'bloodline_angelic' };
    expect(checkPrerequisites(feat, divine).met).toBe(true);
    expect(getBlessedBloodSpellNames(divine)).toEqual([spell]);
});

it('Soulsight concede spiritsense solo con linea divina o occulta', () => {
    const feat = getFeatById('soulsight-sorcerer')!;
    for (const [line, tradition] of Object.entries(lines)) {
        const c = caster(8, 'bloodline_' + line, [{ featId: feat.rawId!, level: 8 }]);
        const ok = ['divine', 'occult'].includes(tradition);
        expect.soft(checkPrerequisites(feat, c).met, line).toBe(ok);
        expect.soft(recalculateSenses(c).senses?.includes('spiritsense'), line).toBe(ok);
    }
});

it('il decimo resta ordinario e non alza gli slot aggiuntivi, salvo la Fonte Divina', () => {
    for (const level of [18, 19, 20]) {
        const cases = [
            caster(level, 'bloodline_angelic', [{ featId: 'divine-evolution', level: 4 }]),
            caster(level, 'bloodline_fey', [{ featId: 'primal-evolution', level: 4 }]),
            caster(level, 'mystery_flames', [{ featId: 'gifted-power', level: 6 }], 'Oracle'),
            caster(level, 'puppeteer', [{ featId: 'conjurer-of-corpses', level: 6 }, { featId: 'unholy-resurrection', level: 14 }], 'Necromancer'),
            caster(level, 'doctrine_warpriest', [], 'Cleric'),
        ];
        for (const c of cases) {
            const sc = processClassSpellExtras(c).spellcasting!;
            const expected = c.classId === getClassIdByName('Necromancer') ? [9, 9]
                : c.classId === getClassIdByName('Cleric') && level > 18 ? [10] : [9];
            expect.soft(sc.restrictedSlots?.map(s => s.rank), String(c.classSpecializationId) + level).toEqual(expected);
            expect.soft(sc.spellSlots[10]?.max ?? 0).toBe(level === 18 ? 0 : 1);
            const saved = { ...sc, restrictedSlots: sc.restrictedSlots?.map(s => ({ ...s, used: 1, rank: 10 })) };
            const reopened = processClassSpellExtras({ ...c, spellcasting: saved });
            expect(reopened.spellcasting!.restrictedSlots?.every(s => s.used === 1)).toBe(true);
        }
    }
});
