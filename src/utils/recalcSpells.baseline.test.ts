import { afterEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getFeatById, getGear, getSpells } from '../data';
import { getDeities } from '../data/deities';
import { DEVOTION_SPELL_SOURCES } from '../data/devotionSpellSources';
import { recalculateCharacter } from './characterRecalculator';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { getInnateSpellProficiency } from './innateSpellStats';
import { emptyCustomPack, resetCustomPackCache, setCustomPack } from './customPack';
import { createCustomEquippedItem, emptyCustomItemForm } from './customItems';

function rogue(extra: Partial<Character> = {}) {
    return recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Rogue')!, level: 20, ...extra });
}

function sources(raw: boolean) {
    const id = (slug: string) => raw ? getFeatById(slug)!.rawId! : slug;
    const spell = (name: string) => getSpells().find(s => s.name === name)!.id;
    const magic: CharacterFeat = {
        featId: id('minor-magic'), level: 2, source: 'class', slotType: 'class',
        choiceMap: { tradition: 'divine', cantrip1: spell('Guidance'), cantrip2: spell('Light') },
    };
    const sense: CharacterFeat = { featId: id('arcane-sense'), level: 11, source: 'skill', slotType: 'skill' };
    const ded: CharacterFeat = { featId: id('druid-dedication'), level: 12, source: 'class', slotType: 'class' };
    return { magic, sense, ded };
}

const base = (c: Character) => c.spellcasting?.archetypeBaseline;
const reopen = (c: Character) => prepareStoredCharacter(JSON.parse(JSON.stringify(c)));
const at = (c: Character, level: number) => recalculateCharacter({ ...c, level });
const pick = (c: Character, ...feats: CharacterFeat[]) => recalculateCharacter({ ...c, feats });
const expected = (tradition: string, proficiency = 'trained') => ({
    tradition, proficiency, keyAbility: 'cha', spellcastingType: 'spontaneous',
});

function fields(c: Character) {
    const { tradition, spellcastingType, keyAbility, proficiency } = c.spellcasting!;
    return { tradition, spellcastingType, keyAbility, proficiency };
}

// Remove only the caster dedications used here, including the choice that would
// regenerate the Trickster's grant. Keep Blessed One and all independent sources.
function reference(c: Character) {
    const feats = c.feats.filter(f => !['druid-dedication', 'bard-dedication', 'cleric-dedication'].includes(getFeatById(f.featId)?.id ?? f.featId));
    const clean = recalculateCharacter({ ...c, feats, spellcasting: undefined, archetypeDedications: undefined,
        eldritchTricksterArchetype: undefined });
    expect(clean.spellcasting?.archetypeCasting).toBeUndefined();
    return fields(clean);
}

const deity = () => getDeities().find(d => d.font === 'heal')!.id;
const dual = (c: Character, dualClass: boolean) =>
    recalculateCharacter({ ...c, variantRules: { ...c.variantRules, dualClass } });

it('tolta o sospesa la Dedizione, il blocco di classe torna alla base con ogni fonte di devozione', () => {
    const devotions = Object.keys(DEVOTION_SPELL_SOURCES);
    for (const [i, slug] of devotions.entries()) {
        for (const name of ['Monk', 'Ranger', 'Champion']) for (const second of [false, true]) {
            const id = (s: string) => second ? getFeatById(s)!.rawId! : s;
            const feats: CharacterFeat[] = [{ featId: id(slug), level: 2, source: 'class' }];
            if (name !== 'Champion') feats.push({
                featId: id(name === 'Monk' ? 'qi-spells' : 'initiate-warden'), level: 1, source: 'class',
                slotType: second ? 'secondClass' : 'class',
                choiceMap: name === 'Monk' ? { qiSpell: 'Inner Upheaval' } : { wardenSpell: 'Gravity Weapon' },
            });
            const caster = ['bard', 'druid', 'cleric'][i % 3];
            const high = rogue({
                classId: getClassIdByName(second ? 'Fighter' : name)!,
                ...(second && { secondaryClassId: getClassIdByName(name)!, variantRules: { ...createEmptyCharacter().variantRules, dualClass: true } }),
                deityId: i % 2 ? deity() : undefined, monkQiTradition: 'occult',
                feats: [...feats, { featId: id(caster + '-dedication'), level: 6, source: 'class' }],
            });
            const label = [slug, name, second, caster].join(' ');
            expect(high.spellcasting?.archetypeCasting, label).toBeDefined();
            expect(base(high), label).toEqual(reference(high));
            const removed = pick(high, ...feats);
            const dirty: Character = { ...removed, spellcasting: { ...removed.spellcasting!, tradition: 'arcane', keyAbility: 'cha' } };
            expect(fields(removed), label).toMatchObject({
                tradition: name === 'Monk' ? 'occult' : name === 'Ranger' ? 'primal' : 'divine',
                keyAbility: name === 'Champion' ? 'cha' : 'wis', spellcastingType: 'spontaneous',
            });
            for (const c of [removed, at(high, 5), recalculateCharacter(dirty), reopen(dirty)]) {
                expect(c.spellcasting?.archetypeCasting, label).toBeUndefined();
                expect(fields(c), label).toEqual(reference(c));
            }
        }
    }
}, 60000);

it('Druido al 12° e Chierico all’8°, all’11° scarta anche le vecchie voci vuote e conserva la preparazione', () => {
    const { ded } = sources(false);
    const high = rogue({ classId: getClassIdByName('Fighter')!, level: 12, feats: [
        ded, { featId: 'cleric-dedication', level: 8, source: 'class' },
    ] });
    const druid = high.spellcasting!.archetypeEntries!.find(e => e.archetypeSlug === 'druid')!;
    const low = at(high, 11);
    expect.soft(low.spellcasting?.dormantArchetypeEntries).toBeUndefined();
    const saved = (entry: typeof druid) => reopen({ ...low, spellcasting: { ...low.spellcasting!, dormantArchetypeEntries: [entry] } });
    expect.soft(saved({ ...druid, baseline: base(high) }).spellcasting?.dormantArchetypeEntries).toBeUndefined();
    expect(saved({ ...druid, preparedSlots: { 0: [{ spellId: null }] }, dormantSlotsUsed: { 1: 0 } })
        .spellcasting?.dormantArchetypeEntries).toBeUndefined();
    for (const data of [{ dormantSlotsUsed: { 1: 1 } }, { spellSlots: { 1: { max: 1, used: 1 } } }, { spellRanks: { heal: 2 } }]) {
        expect(saved({ ...druid, ...data }).spellcasting?.dormantArchetypeEntries?.[0]).toMatchObject(data);
    }
    const preparedSlots = { 0: [{ spellId: getSpells().find(s => s.name === 'Guidance')!.id }] };
    const prepared = saved({ ...druid, preparedSlots });
    expect(prepared.spellcasting?.dormantArchetypeEntries?.[0]?.preparedSlots).toEqual(preparedSlots);
    expect(at(prepared, 12).spellcasting?.archetypeEntries?.[0]?.preparedSlots).toEqual(preparedSlots);
    const solo = pick(prepared, ded);
    expect(at(reopen(solo), 12).spellcasting?.preparedSlots).toEqual(preparedSlots);
});

it('Campione, la base torna divina riaccendendo Classe Doppia o rimettendo la divinità', () => {
    const ded = { ...sources(false).ded, level: 4 };
    const champion = getClassIdByName('Champion')!;
    const fighter = dual(rogue({ classId: getClassIdByName('Fighter')!, secondaryClassId: champion, deityId: deity() }), true);
    const both = pick(fighter, ded);
    expect(base(both)?.tradition).toBe('divine');
    const off = dual(both, false);
    expect(base(off)).toEqual(reference(off));
    const on = dual(off, true);
    expect.soft(base(on)).toEqual(reference(on));
    const first = rogue({ classId: champion, deityId: deity() });
    const without = pick(recalculateCharacter({ ...first, deityId: undefined }), ded);
    const back = recalculateCharacter({ ...without, deityId: deity() });
    expect.soft(base(back)).toEqual(reference(back));
});

it('Blessed One, Minor Magic aggiunta prima o dopo la Dedizione e poi rimossa', () => {
    const { magic, ded } = sources(false);
    const minor = { ...magic, choiceMap: { ...magic.choiceMap, tradition: 'primal' } };
    const blessed: CharacterFeat = { featId: 'blessed-one-dedication', level: 6, source: 'class' };
    const last = pick(rogue({ feats: [ded, blessed] }), ded, blessed, minor);
    const first = pick(rogue({ feats: [minor, ded] }), minor, ded, blessed);
    expect(last.spellcasting?.innateSpells?.[0]?.tradition).toBe('primal');
    expect(last.spellcasting?.focusSpells?.length).toBeGreaterThan(0);
    for (const c of [last, first]) {
        expect.soft(base(c)).toEqual(reference(c));
        const removed = pick(c, ded, blessed);
        expect.soft(base(removed)).toEqual(reference(removed));
    }
});

it('il grado di Campione, Monaco e Ranger segue il livello corrente anche con Dedizione presa al 4°', () => {
    const ded = { ...sources(false).ded, level: 4 };
    for (const name of ['Champion', 'Monk', 'Ranger']) {
        const feats: CharacterFeat[] = name === 'Champion' ? [] : [name === 'Monk'
            ? { featId: 'qi-spells', level: 6, source: 'class', choiceMap: { qiSpell: 'Inner Upheaval' } }
            : { featId: 'initiate-warden', level: 6, source: 'class', choiceMap: { wardenSpell: 'Gravity Weapon' } }];
        const start = rogue({ classId: getClassIdByName(name)!, deityId: deity(), monkQiTradition: 'occult', level: 4, feats });
        const early = at(pick(start, ded, ...feats), 20);
        const late = pick(at(start, 20), ded, ...feats);
        for (const c of [early, late, at(early, 10), at(late, 4)]) {
            expect.soft(base(c), name + ' ' + c.level).toEqual(reference(c));
        }
    }
});

it('una vecchia base copiata dalla Dedizione non lascia il Ladro preparato alla rimozione', () => {
    const { ded, magic } = sources(true);
    const c = rogue({ feats: [ded, magic] });
    const stale = { ...c, spellcasting: { ...c.spellcasting!, archetypeBaseline: fields(c) } };
    expect(fields(stale).spellcastingType).toBe('prepared');
    for (const saved of [stale, reopen(stale)]) {
        expect.soft(base(recalculateCharacter(saved))).toEqual(reference(c));
        const removed = pick(saved, magic);
        expect.soft(fields(removed)).toEqual(reference(removed));
        expect.soft(fields(reopen(removed))).toEqual(reference(removed));
    }
});

it('il focus condiviso del Bardo come seconda classe conta solo a variante accesa', () => {
    const { magic, ded } = sources(true);
    const c = rogue({ secondaryClassId: getClassIdByName('Bard')!, feats: [magic, ded] });
    const on = dual(c, true);
    expect(on.secondarySpellcasting?.classFocusSpells?.length).toBeGreaterThan(0);
    expect(base(on)).toEqual(reference(on));
    expect(base(dual(on, false))).toEqual(reference(c));
});

it('anche in sosta la base ignora il salvataggio e segue gli innati e gli oggetti attivi', () => {
    const { ded, magic } = sources(false);
    const ring = getGear().find(i => i.name === 'Ring of Minor Arcana')!;
    const high = rogue({ feats: [ded, magic], equipment: [{ id: ring.id, name: ring.name, bulk: 0, invested: true }] });
    expect(high.spellcasting?.itemGrantedSpells).toHaveLength(3);
    expect.soft(base(high)).toEqual(reference(high));
    const low = at(high, 3);
    const parked = low.spellcasting!.dormantArchetypeEntries![0];
    const opened = reopen({ ...low, spellcasting: { ...low.spellcasting!,
        dormantArchetypeEntries: [{ ...parked, baseline: fields(high) }] } });
    for (const c of [low, opened, at(opened, 1)]) {
        expect.soft(c.spellcasting?.dormantArchetypeEntries?.[0]?.baseline).toEqual(reference(c));
        expect.soft(base(at(c, 20))).toEqual(reference(high));
    }
});

describe('percorsi riproducibili con due Dedizioni', () => {
    afterEach(() => { vi.unstubAllGlobals(); resetCustomPackCache(); });

    function installPack() {
        vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} });
        resetCustomPackCache();
        const spellId = getSpells().find(s => s.name === 'Heal')!.id;
        const custom = 'custom:baseline';
        setCustomPack({ ...emptyCustomPack(), feats: [{
            id: custom, name: 'Baseline', description: '', traits: ['general'], actionType: 'passive',
            level: 5, timesTakable: 1, requirements: [], effects: [
                { kind: 'innate-spell', spellId, tradition: 'occult', uses: 2 },
                { kind: 'set-proficiency', category: 'spell-dc', rank: 'master' },
            ],
        }] });
        return { custom, spellId };
    }

    it('il talento del pacchetto concede un innato occulto ma non decide la tradizione iniziale con Bardo in seconda classe', () => {
        const { custom } = installPack();
        const talent: CharacterFeat = { featId: custom, level: 5, source: 'general' };
        const c = dual(rogue({ classId: getClassIdByName('Fighter')!, secondaryClassId: getClassIdByName('Bard')!,
            feats: [sources(false).ded, talent] }), true);
        expect(c.spellcasting?.innateSpells?.[0]?.tradition).toBe('occult');
        expect(reference(c).tradition).toBe('arcane');
        expect(base(c)).toEqual(reference(c));
        expect(fields(pick(c, talent))).toEqual(reference(c));
    });

    it('senza Dedizioni, tolto l’oggetto con il Bardo in seconda classe il blocco torna arcano', () => {
        const spellId = getSpells().find(s => s.name === 'Heal')!.id;
        const item = createCustomEquippedItem({ ...emptyCustomItemForm(), name: 'Anello', investable: true,
            grantedSpells: [{ spellId, rank: 3, frequency: 'twice-per-day', tradition: 'divine' }] });
        const high = rogue({ classId: getClassIdByName('Fighter')!, secondaryClassId: getClassIdByName('Bard')!,
            variantRules: { ...createEmptyCharacter().variantRules, dualClass: true }, equipment: [{ ...item, worn: true, invested: true }] });
        expect(fields(high).tradition).toBe('divine');
        const removed = recalculateCharacter({ ...high, equipment: [] });
        expect(fields(removed)).toEqual(reference(removed));
    });

    it.each([
        ...['Fighter', 'Rogue', 'Champion', 'Monk', 'Ranger', 'Eldritch Trickster'].map(name =>
            ({ name, second: '', devotion: 'blessed-one' })),
        { name: 'Fighter', second: 'Monk', devotion: 'cultivator' },
        { name: 'Fighter', second: 'Ranger', devotion: 'rivethun-emissary' },
        { name: 'Fighter', second: 'Champion', devotion: 'shadowcaster' },
    ])('$name $second $devotion', ({ name, second, devotion }) => {
        const { custom, spellId } = installPack();
        const item = createCustomEquippedItem({ ...emptyCustomItemForm(), name: 'Anello', investable: true,
            grantedSpells: [{ spellId, rank: 3, frequency: 'twice-per-day', tradition: 'divine' }] });
        const trick = name === 'Eldritch Trickster';
        let seed = 0x4c7 + name.charCodeAt(0) + name.length + second.length;
        const choose = <T,>(values: T[]) => {
            seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
            return values[Math.floor(seed / 2 ** 32 * values.length)];
        };
        for (const raw of [false, true]) {
            const id = (slug: string) => raw ? getFeatById(slug)!.rawId! : slug;
            const { magic, ded } = sources(raw);
            const options: CharacterFeat[] = [
                { ...ded, level: 4 }, { featId: id('bard-dedication'), level: 8, source: 'class' },
                magic, { featId: id(devotion + '-dedication'), level: second ? 2 : 10, source: 'class' },
                { featId: id('qi-spells'), level: second === 'Monk' ? 1 : 6, source: 'class', choiceMap: { qiSpell: 'Inner Upheaval' } },
                { featId: id('initiate-warden'), level: 1, source: 'class', choiceMap: { wardenSpell: 'Gravity Weapon' } },
                { featId: custom, level: 5, source: 'general' },
            ];
            if (trick) options.splice(1, 1);
            const picks = new Set(options);
            let c = rogue({ classId: getClassIdByName(trick ? 'Rogue' : name)!, feats: [...picks],
                ...(second && { secondaryClassId: getClassIdByName(second)!, variantRules: { ...createEmptyCharacter().variantRules, dualClass: true } }),
                ...(trick && { classSpecializationId: 'racket_eldritch_trickster', eldritchTricksterArchetype: 'bard' }) });
            expect(c.spellcasting?.archetypeEntries).toHaveLength(1);
            expect(c.spellcasting?.innateSpells?.some(s => s.spellId === spellId)).toBe(true);
            for (let step = 0; step < 32; step++) {
                const action = second && !step ? 'level' : choose(['feat', 'feat', 'level', 'dual', 'second', 'deity', 'item', 'open', 'qi']);
                if (action === 'feat') {
                    const f = choose(options);
                    if (!picks.delete(f)) picks.add(f);
                    c = pick(c, ...picks);
                } else if (action === 'level') c = at(c, second && !step ? 3 : choose([1, 3, 4, 8, 12, 17, 20]));
                else if (action === 'dual') c = dual(c, !c.variantRules.dualClass);
                else if (action === 'open') c = reopen(c);
                else if (action === 'second') c = recalculateCharacter({ ...c,
                    secondaryClassId: getClassIdByName(choose(['Champion', 'Ranger', 'Monk', 'Fighter'])) });
                else if (action === 'deity') c = recalculateCharacter({ ...c, deityId: c.deityId ? undefined : deity() });
                else if (action === 'qi') c = recalculateCharacter({ ...c, monkQiTradition: c.monkQiTradition === 'occult' ? 'divine' : 'occult' });
                else c = recalculateCharacter({ ...c, equipment: c.equipment.length ? [] : [{ ...item, worn: true, invested: true }] });
                const label = [name, raw, step, action, c.level].join(' ');
                const wanted = reference(c);
                const check = (pg: Character) => {
                    expect(base(pg), label).toEqual(c.spellcasting?.archetypeCasting ? wanted : undefined);
                    if (!c.spellcasting?.archetypeCasting) expect(fields(pg), label).toEqual(wanted);
                    for (const entry of pg.spellcasting?.dormantArchetypeEntries ?? []) expect(entry.baseline, label).toEqual(wanted);
                };
                check(c);
                check(recalculateCharacter(c));
                check(reopen(c));
            }
        }
    }, 60000);
});

describe.each([false, true])('base della Dedizione con id Foundry = %s', raw => {
    it('Truffatore Mistico con Dedizione del Bardo, Minor Magic e Arcane Sense come rogue-09', () => {
        const { magic, sense } = sources(raw);
        const start = rogue({ level: 1, classSpecializationId: 'racket_eldritch_trickster', eldritchTricksterArchetype: 'bard' });
        const early = pick(at(start, 2), magic);
        const high = pick(at(early, 20), magic, sense);
        expect(high.spellcasting?.archetypeCasting).toBe('Bard Archetype');
        expect(high.spellcasting?.innateSpells?.map(s => s.tradition)).toEqual(['divine', 'divine', 'arcane']);
        expect(base(high)).toEqual(expected('divine', 'expert'));
        const removed = pick(high, sense);
        expect(base(removed)).toEqual(expected('arcane', 'expert'));
        expect.soft(base(pick(removed, sense, magic))).toEqual(base(high));
        for (let level = 1; level <= 20; level++) {
            const low = at(high, level);
            expect(base(low), String(level)).toEqual(expected(level === 1 ? 'arcane' : 'divine', level < 12 ? 'trained' : 'expert'));
            const opened = reopen(low);
            expect(base(opened)).toEqual(base(low));
            expect.soft(base(at(low, 20))).toEqual(base(high));
            expect.soft(base(at(opened, 20))).toEqual(base(high));
        }
    }, 30000);

    it('Dedizione al 12° prima o dopo gli innati, in entrambi gli ordini e dopo ogni rimozione', () => {
        const { magic, sense, ded } = sources(raw);
        for (const [first, second] of [[magic, sense], [sense, magic]]) {
            const before = pick(pick(rogue({ feats: [ded] }), ded, first), ded, first, second);
            const after = pick(rogue({ feats: [first, second] }), first, second, ded);
            for (const both of [before, after]) {
                expect(base(both)).toEqual(expected('divine', 'expert'));
                expect(base(reopen(both))).toEqual(base(both));
                expect(base(recalculateCharacter(both))).toEqual(base(both));
                expect(base(pick(both, ded, sense))).toEqual(expected('arcane', 'expert'));
                expect(base(pick(both, ded, magic))).toEqual(expected('divine', 'expert'));
                const empty = pick(both, ded);
                expect(base(empty)).toEqual(expected('arcane'));
                expect(base(pick(empty, ded, second, first))).toEqual(base(both));
                for (const level of [1, 2, 10, 11, 12]) {
                    const low = reopen(at(both, level));
                    if (level < ded.level) expect(base(low)).toBeUndefined();
                    expect(base(at(low, 20))).toEqual(base(both));
                }
            }
        }
    }, 30000);

    it('una base obsoleta o assente si ricava di nuovo al livello corrente', () => {
        const { magic, sense, ded } = sources(raw);
        const high = rogue({ feats: [magic, sense, { ...ded, level: 4 }] });
        const stale = { ...base(high)!, tradition: 'arcane' as const, proficiency: 'trained' as const };
        for (const archetypeBaseline of [undefined, stale]) {
            const opened = reopen({ ...high, spellcasting: { ...high.spellcasting!, archetypeBaseline } });
            expect.soft(base(opened)).toEqual(expected('divine', 'expert'));
            expect(getInnateSpellProficiency(opened)).toBe('expert');
            expect(base(at(opened, 1))).toBeUndefined();
            expect(base(at(reopen(at(opened, 1)), 20))).toEqual(base(opened));
        }
    });
});

it('la base della classe con focalizzazione resta sua anche in seconda classe', () => {
    const { magic, ded } = sources(false);
    for (const name of ['Champion', 'Monk', 'Ranger']) for (const second of [false, true]) {
        const classId = getClassIdByName(name)!;
        const feats: CharacterFeat[] = name === 'Champion' ? [] : [{
            featId: name === 'Monk' ? 'qi-spells' : 'initiate-warden',
            level: 1, source: 'class', slotType: second ? 'secondClass' : 'class',
            choiceMap: name === 'Monk' ? { qiSpell: 'Inner Upheaval' } : { wardenSpell: 'Gravity Weapon' },
        }];
        const owner = rogue({
            ...(second ? { secondaryClassId: classId, variantRules: { ...createEmptyCharacter().variantRules, dualClass: true } } : { classId }),
            deityId: getDeities().find(d => d.font === 'heal')!.id, feats,
        });
        const { tradition, keyAbility, spellcastingType, focusSpells } = owner.spellcasting!;
        expect(focusSpells?.length, name).toBeGreaterThan(0);
        const both = pick(owner, ...feats, magic, ded);
        expect(base(both), name).toEqual(reference(both));
        expect(base(both)).toMatchObject({ tradition, keyAbility, spellcastingType });
        const removed = pick(both, ...feats, ded);
        expect(base(removed)).toEqual(fields(owner));
        expect(base(reopen(removed))).toEqual(fields(owner));
        expect(removed.spellcasting?.focusSpells).toEqual(focusSpells);
        expect(base(at(reopen(at(both, 1)), 20))).toEqual(base(both));
    }
});

it('la base di classe sopravvive se il livello sospende il focus ma non la Dedizione', () => {
    const qi: CharacterFeat = { featId: 'qi-spells', source: 'class', level: 6, choiceMap: { qiSpell: 'Inner Upheaval' } };
    const monk = rogue({ classId: getClassIdByName('Monk')!, monkQiTradition: 'occult', feats: [qi] });
    const high = pick(monk, qi, { ...sources(false).ded, level: 4 });
    expect(base(high)).toMatchObject({ tradition: 'occult', keyAbility: 'wis' });
    const low = at(high, 4);
    expect(low.spellcasting?.focusSpells).toEqual([]);
    expect(base(at(reopen(low), 20))).toEqual(base(high));
});
