import { describe, expect, it } from 'vitest';
import { getSpells } from '../data';
import { getAllInnateSpellsForCharacter } from '../data/innateSpellSources';
import { createEmptyCharacter, type Character, type EquippedItem } from '../types/character';
import { createCustomEquippedItem, emptyCustomItemForm } from './customItems';
import { getItemGrantedSpellEntries } from './itemGrantedSpellList';
import { composePickerSpellSources, getSummonSourceElements, getSummonSourceRanks, getSummonSourceSlugs, getSummonSpellSources } from './summonSources';

const spells = getSpells();
const byName = (name: string) => spells.find(s => s.name === name)!;
const animal = () => byName('Summon Animal').id;
const SYLPH_AIR_FEAT = '569SxRBvTCDiHlbW'; // Summon Air Elemental (ancestry, level 13)

function caster(overrides: Partial<Character> = {}, casting: Record<string, unknown> = {}): Character {
    const base = createEmptyCharacter();
    return { ...base, level: 13, ...overrides, spellcasting: { ...base.spellcasting, ...casting } as Character['spellcasting'] };
}

/** Silfo/Cineticista level 13 with Summon Air Elemental: innate rows as the recalculation builds them. */
function silfo(extraCasting: Record<string, unknown> = {}): Character {
    const feats: Character['feats'] = [{ featId: SYLPH_AIR_FEAT, level: 13, source: 'ancestry' }];
    const probe = { ...createEmptyCharacter(), level: 13, feats };
    return caster({ feats }, { innateSpells: getAllInnateSpellsForCharacter(probe), ...extraCasting });
}

describe('composePickerSpellSources: fonti offerte dal punto di apertura', () => {
    const prepared = () => getSummonSpellSources(silfo({
        spellcastingType: 'prepared',
        spellSlots: { 1: { max: 3, used: 0 }, 2: { max: 3, used: 0 }, 3: { max: 2, used: 0 } },
        preparedSlots: { 3: [{ spellId: animal() }] },
    }));
    it('dalla tab Pet (nessuna riga): tutte le fonti del personaggio', () => {
        const sources = prepared();
        expect(composePickerSpellSources(sources)).toEqual(sources);
    });
    it('da una riga innata (lockSpell + lockRank + elemento): solo quella riga, anche se il personaggio ha altro', () => {
        const composed = composePickerSpellSources(prepared(), { slug: 'summon-elemental', rank: 5, lockSpell: true, lockRank: true, element: 'air' });
        expect(composed).toHaveLength(1);
        expect(composed[0]).toMatchObject({ slug: 'summon-elemental', ranks: [5], element: 'air' });
    });
    it('da una riga normale: le fonti del personaggio restano; la riga non ne crea una (incantesimo non lanciabile: nessuna fonte)', () => {
        const sources = prepared();
        expect(composePickerSpellSources(sources, { slug: 'summon-animal', rank: 3 })).toEqual(sources);
        expect(composePickerSpellSources(sources, { slug: 'summon-fey', rank: 2 })).toEqual(sources);
        expect(composePickerSpellSources([], { slug: 'summon-animal', rank: 3 })).toEqual([]);
    });
    it('riga innata senza rango fisso: un rango sotto il minimo dell\'incantesimo si porta al minimo (Summon Dragon: 5)', () => {
        expect(composePickerSpellSources([], { slug: 'summon-dragon', rank: 2, lockSpell: true })[0].ranks).toEqual([5]);
    });
});

describe('getSummonSpellSources: rilievi della revisione', () => {
    const slots = { 1: { max: 3, used: 0 }, 2: { max: 3, used: 0 }, 3: { max: 2, used: 0 } };
    const entry = (over: Record<string, unknown>) => ({
        archetype: 'X Dedication', archetypeSlug: 'x-dedication', tradition: 'primal', spellcastingType: 'spontaneous', keyAbility: 'cha', proficiency: 'trained',
        spellSlots: slots, knownSpells: [animal()], cantrips: 0, ...over,
    });

    it('1. Guerriero con Wizard Dedication (archetypeEntry) e Druid Dedication (archetypeEntries) con Summon Animal nella seconda: c\'e\' la fonte', () => {
        const wizard = entry({ archetypeSlug: 'wizard-dedication', knownSpells: [byName('Fireball').id] });
        const druid = entry({ archetypeSlug: 'druid-dedication', spellcastingType: 'prepared', knownSpells: [animal()] });
        const sources = getSummonSpellSources(caster({}, { archetypeEntry: wizard, archetypeEntries: [druid] }));
        expect(sources.map(s => [s.slug, s.origin, s.ranks])).toEqual([['summon-animal', 'archetype', [1, 2, 3]]]);
    });

    it('2. Mago con Summon Animal solo nel libro (noti, non preparato): nessuna fonte; preparato: una fonte', () => {
        const book = { spellcastingType: 'prepared', spellSlots: slots, knownSpells: [animal()], preparedSlots: { 1: [{ spellId: null }] } };
        expect(getSummonSpellSources(caster({}, book))).toEqual([]);
        expect(getSummonSpellSources(caster({}, { ...book, preparedSlots: { 2: [{ spellId: animal() }] } })).map(s => s.ranks)).toEqual([[2]]);
    });

    it('3. Bardo con un oggetto investito che lancia Summon Animal a rango 3 (e lo aggiunge ai noti): una sola fonte a [3], niente rango 1', () => {
        const wand: EquippedItem = {
            ...createCustomEquippedItem({ ...emptyCustomItemForm(), name: 'Wand', grantedSpells: [{ spellId: animal(), rank: 3, frequency: 'once-per-day' }] }), worn: true,
        };
        const sources = getSummonSpellSources(caster({ equipment: [wand] }, {
            spellcastingType: 'spontaneous', spellSlots: slots, knownSpells: [animal()], itemGrantedSpells: [animal()],
        }));
        expect(sources.map(s => [s.slug, s.origin, s.ranks])).toEqual([['summon-animal', 'item', [3]]]);
    });

    it('4. archetipo spontaneo: rango base (o spellRanks), senza i ranghi superiori; sopra il massimo degli slot: niente', () => {
        const base = getSummonSpellSources(caster({}, { archetypeEntry: entry({}) }));
        expect(base[0].ranks).toEqual([1]);
        expect(getSummonSpellSources(caster({}, { archetypeEntry: entry({ spellRanks: { [animal()]: 2 } }) }))[0].ranks).toEqual([2]);
        expect(getSummonSpellSources(caster({}, { archetypeEntry: entry({ spellRanks: { [animal()]: 4 } }) }))).toEqual([]);
    });

    it('4. archetipo con distintivo (signature): ogni rango con slot da quello dell\'incantesimo in su', () => {
        expect(getSummonSpellSources(caster({}, { archetypeEntry: entry({ signature: true }) }))[0].ranks).toEqual([1, 2, 3]);
    });

    it('4. focus a livelli dispari diversi: 3 -> rango 2, 9 -> 5, 11 -> 6', () => {
        const ranks = (level: number) => getSummonSpellSources(caster({ level }, { focusSpells: [animal()] }))[0].ranks;
        expect([ranks(3), ranks(9), ranks(11)]).toEqual([[2], [5], [6]]);
    });

    it('4. livello sceso: una versione potenziata del repertorio sopra il massimo degli slot sparisce, ritorna risalendo di livello', () => {
        const casting = (top: number) => ({
            spellcastingType: 'spontaneous', knownSpells: [animal()], heightenedSpells: [{ spellId: animal(), heightenedLevel: 6 }],
            spellSlots: Object.fromEntries(Array.from({ length: top }, (_, i) => [i + 1, { max: 2, used: 0 }])),
        });
        expect(getSummonSpellSources(caster({ level: 11 }, casting(6)))[0].ranks).toEqual([1, 6]);
        expect(getSummonSpellSources(caster({ level: 7 }, casting(4)))[0].ranks).toEqual([1]);
    });
});

// SF2-L11 punto 2. Regola (Player Core, «Preparing spells»: «Each prepared spell is expended after a single casting»; uno slot si usa una volta):
// un incantesimo preparato si evoca solo al rango dello slot in cui e' preparato e solo se quello slot non e' speso. Spontanei e innati: invariati.
describe('getSummonSpellSources: slot preparati spesi', () => {
    const slots2 = { 1: { max: 2, used: 0 }, 2: { max: 2, used: 0 } };
    const prepared = (preparedSlots: Record<number, Array<Record<string, unknown>>>, spellSlots = slots2, extra: Record<string, unknown> = {}) =>
        caster({}, { spellcastingType: 'prepared', spellSlots, knownSpells: [animal()], preparedSlots, ...extra });
    const ranksOf = (c: Character) => getSummonSpellSources(c).map(s => [s.origin, s.ranks]);

    it('Summon Animal preparato a rango 1 e 2, slot di rango 2 speso (Guerriero con Wizard Dedication): ranghi offerti [1]', () => {
        const c = prepared({ 1: [{ spellId: animal() }], 2: [{ spellId: animal(), expended: true }] }, { 1: { max: 2, used: 0 }, 2: { max: 2, used: 1 } }, { archetypeCasting: 'Wizard Archetype' });
        expect(ranksOf(c)).toEqual([['prepared', [1]]]);
    });
    it('tutti gli slot in cui e\' preparato sono spesi: nessuna fonte da quel preparatore', () => {
        const c = prepared({ 1: [{ spellId: animal(), expended: true }], 2: [{ spellId: animal(), expended: true }] });
        expect(getSummonSpellSources(c)).toEqual([]);
    });
    it('nessuno slot speso: restano tutti i ranghi in cui e\' preparato', () => {
        expect(ranksOf(prepared({ 1: [{ spellId: animal() }], 2: [{ spellId: animal() }] }))).toEqual([['prepared', [1, 2]]]);
    });
    it('due slot dello stesso rango, uno speso e uno no: il rango resta', () => {
        expect(ranksOf(prepared({ 2: [{ spellId: animal(), expended: true }, { spellId: animal() }] }))).toEqual([['prepared', [2]]]);
    });
    it('secondo incantesimo dello slot del Mago (altSpellId) in uno slot speso: non conta', () => {
        expect(getSummonSpellSources(prepared({ 1: [{ spellId: byName('Fireball').id, altSpellId: animal(), expended: true }] }))).toEqual([]);
    });

    describe('archetipo a incantesimi preparati (archetypeEntry: gli slot hanno solo `used`, la preparazione per slot non e\' tracciata)', () => {
        const entry = (over: Record<string, unknown>) => ({
            archetype: 'Wizard Dedication', archetypeSlug: 'wizard-dedication', tradition: 'arcane', spellcastingType: 'prepared', keyAbility: 'int', proficiency: 'trained',
            spellSlots: { 1: { max: 2, used: 0 }, 2: { max: 2, used: 2 }, 3: { max: 1, used: 0 } }, knownSpells: [animal()], cantrips: 0, ...over,
        });
        it('un rango con tutti gli slot spesi (rango 2) non e\' offerto; i ranghi con slot liberi si', () => {
            expect(ranksOf(caster({}, { archetypeEntry: entry({}) }))).toEqual([['archetype', [1, 3]]]);
        });
        it('tutti gli slot spesi: nessuna fonte', () => {
            const spent = entry({ spellSlots: { 1: { max: 2, used: 2 }, 2: { max: 2, used: 2 } } });
            expect(getSummonSpellSources(caster({}, { archetypeEntry: spent }))).toEqual([]);
        });
        it('seconda dedizione in archetypeEntries: stesso trattamento', () => {
            expect(ranksOf(caster({}, { archetypeEntry: entry({ knownSpells: [] }), archetypeEntries: [entry({ archetypeSlug: 'druid-dedication' })] }))).toEqual([['archetype', [1, 3]]]);
        });
        it('archetipo spontaneo: invariato (il rango del repertorio resta anche con gli slot spesi)', () => {
            const spont = entry({ spellcastingType: 'spontaneous', spellSlots: { 1: { max: 2, used: 2 }, 2: { max: 2, used: 0 } } });
            expect(ranksOf(caster({}, { archetypeEntry: spont }))).toEqual([['archetype', [1]]]);
        });
    });
});

describe('getSummonSpellSources: oggetti che lanciano un summon', () => {
    const wand = (spellName: string, rank: number, extra: Partial<EquippedItem> = {}): EquippedItem => ({
        ...createCustomEquippedItem({ ...emptyCustomItemForm(), name: `Wand of ${spellName}`, grantedSpells: [
            { spellId: byName(spellName).id, rank, frequency: 'once-per-day' },
        ] }), worn: true, ...extra,
    });
    it('oggetto con Summon Animal a rango 3: fonte con ranghi [3] anche senza incantesimi del personaggio', () => {
        const character = { ...createEmptyCharacter(), level: 5, equipment: [wand('Summon Animal', 3)] };
        expect(character.spellcasting?.innateSpells ?? []).toEqual([]);
        const sources = getSummonSpellSources(character);
        expect(sources).toHaveLength(1);
        expect(sources[0]).toMatchObject({ slug: 'summon-animal', ranks: [3], origin: 'item' });
    });
    it('oggetto non attivo (non indossato) o con un incantesimo che non evoca: nessuna fonte', () => {
        expect(getSummonSpellSources({ ...createEmptyCharacter(), equipment: [wand('Summon Animal', 3, { worn: false })] })).toEqual([]);
        expect(getSummonSpellSources({ ...createEmptyCharacter(), equipment: [wand('Fireball', 3)] })).toEqual([]);
    });
    it('unione con le altre fonti: oggetto a rango 5 + Summon Animal preparato a rango 3 = ranghi [3, 5]; Summon Dragon a rango 7: [7]', () => {
        const character: Character = { ...caster({ equipment: [wand('Summon Animal', 5)] }, {
            spellcastingType: 'prepared', spellSlots: { 3: { max: 2, used: 0 } }, preparedSlots: { 3: [{ spellId: animal() }] },
        }) };
        expect(getSummonSourceRanks(getSummonSpellSources(character), 'summon-animal')).toEqual([3, 5]);
        expect(getSummonSpellSources({ ...createEmptyCharacter(), equipment: [wand('Summon Dragon', 7)] })[0]).toMatchObject({ slug: 'summon-dragon', ranks: [7] });
    });
    it('la copia personalizzata che e\' gia\' una riga innata conta una volta sola', () => {
        const item = wand('Summon Animal', 3);
        const [entry] = getItemGrantedSpellEntries({ equipment: [item] });
        const character = caster({ equipment: [item] }, {
            innateSpells: [{ spellId: animal(), uses: 1, maxUses: 1, source: item.name, sourceType: 'item', itemGrantKey: entry.itemGrantKey, heightenedRank: 3 }],
        });
        expect(getSummonSpellSources(character).filter(s => s.slug === 'summon-animal')).toHaveLength(1);
    });
});

describe('getSummonSpellSources: fonti di evocazione del personaggio', () => {
    it('nessun incantesimo summon: nessuna fonte', () => {
        expect(getSummonSpellSources(createEmptyCharacter())).toEqual([]);
        expect(getSummonSpellSources(caster({}, { spellcastingType: 'spontaneous', knownSpells: [byName('Fireball').id], spellSlots: { 3: { max: 2, used: 0 } } }))).toEqual([]);
    });

    it('Cineticista/Silfo L13 con Summon Air Elemental e nessun altro summon: una fonte, Summon Elemental, rango 5, aria', () => {
        const sources = getSummonSpellSources(silfo());
        expect(sources).toHaveLength(1);
        expect(sources[0]).toMatchObject({ slug: 'summon-elemental', ranks: [5], element: 'air', origin: 'innate' });
        expect(getSummonSourceSlugs(sources)).toEqual(['summon-elemental']);
        expect(getSummonSourceRanks(sources, 'summon-elemental')).toEqual([5]);
        expect(getSummonSourceElements(sources, 'summon-elemental', 5)).toEqual(['air']);
    });

    it('Summon Air Elemental + Summon Animal preparato a rango 3: due fonti, Summon Animal con ranghi [3]; rango ed elemento seguono la fonte', () => {
        const sources = getSummonSpellSources(silfo({
            spellcastingType: 'prepared',
            spellSlots: { 1: { max: 3, used: 0 }, 2: { max: 3, used: 0 }, 3: { max: 2, used: 0 } },
            preparedSlots: { 3: [{ spellId: animal() }] },
        }));
        expect(sources.map(s => [s.slug, s.ranks, s.element ?? null, s.origin])).toEqual([
            ['summon-elemental', [5], 'air', 'innate'],
            ['summon-animal', [3], null, 'prepared'],
        ]);
        expect(getSummonSourceSlugs(sources)).toEqual(['summon-animal', 'summon-elemental']);
        expect(getSummonSourceRanks(sources, 'summon-animal')).toEqual([3]);
        expect(getSummonSourceRanks(sources, 'summon-elemental')).toEqual([5]);
        // the air element belongs to the innate source only: at rank 5 it is fixed, Summon Animal has no element choice at all
        expect(getSummonSourceElements(sources, 'summon-elemental', 5)).toEqual(['air']);
        expect(getSummonSourceElements(sources, 'summon-animal', 3)).toBeNull();
    });

    it('preparato: ogni rango in cui e\' preparato (anche in due slot), non quelli in cui non lo e\'; slot oltre il massimo (livello sceso) non contano', () => {
        const slots = { 1: { max: 2, used: 0 }, 2: { max: 2, used: 0 }, 3: { max: 2, used: 0 }, 4: { max: 0, used: 0 } };
        const sources = getSummonSpellSources(caster({}, {
            spellcastingType: 'prepared', spellSlots: slots,
            preparedSlots: { 1: [{ spellId: animal() }], 3: [{ spellId: null }, { spellId: animal() }], 4: [{ spellId: animal() }] },
        }));
        expect(sources).toHaveLength(1);
        expect(sources[0].ranks).toEqual([1, 3]);
    });

    it('Druido con Summon Animal nel repertorio spontaneo e slot fino al 4 senza distintivo: solo il rango del repertorio, non tutti quelli degli slot', () => {
        const slots = { 1: { max: 3, used: 0 }, 2: { max: 3, used: 0 }, 3: { max: 3, used: 0 }, 4: { max: 2, used: 0 } };
        const plain = getSummonSpellSources(caster({}, { spellcastingType: 'spontaneous', spellSlots: slots, knownSpells: [animal()] }));
        expect(plain.map(s => [s.slug, s.ranks, s.origin])).toEqual([['summon-animal', [1], 'repertoire']]);
        // heightened versions in the repertoire add their own rank (and only up to the highest slot rank)
        const heightened = getSummonSpellSources(caster({}, {
            spellcastingType: 'spontaneous', spellSlots: slots, knownSpells: [animal()],
            heightenedSpells: [{ spellId: animal(), heightenedLevel: 3 }, { spellId: animal(), heightenedLevel: 6 }],
        }));
        expect(heightened[0].ranks).toEqual([1, 3]);
    });

    it('spontaneo con incantesimo distintivo: ogni rango con slot da quello dell\'incantesimo in su', () => {
        const slots = { 1: { max: 3, used: 0 }, 2: { max: 3, used: 0 }, 3: { max: 3, used: 0 }, 4: { max: 2, used: 0 } };
        const sources = getSummonSpellSources(caster({}, { spellcastingType: 'spontaneous', spellSlots: slots, knownSpells: [animal()], signatureSpells: [animal()] }));
        expect(sources[0].ranks).toEqual([1, 2, 3, 4]);
    });

    it('un incantesimo del repertorio sopra il massimo degli slot non e\' una fonte; i noti di un preparatore (libro) neppure', () => {
        const slots = { 1: { max: 2, used: 0 } };
        expect(getSummonSpellSources(caster({}, { spellcastingType: 'spontaneous', spellSlots: slots, knownSpells: [byName('Summon Elemental').id] }))).toEqual([]);
        expect(getSummonSpellSources(caster({}, { spellcastingType: 'prepared', spellSlots: slots, knownSpells: [animal()] }))).toEqual([]);
    });

    it('focus: rango automatico pari a meta\' del livello (arrotondata per eccesso)', () => {
        const sources = getSummonSpellSources(caster({ level: 9 }, { focusSpells: [animal()] }));
        expect(sources.map(s => [s.slug, s.ranks, s.origin])).toEqual([['summon-animal', [5], 'focus']]);
    });

    it('stesso incantesimo da piu\' origini: Summon Elemental innato (aria, 5) e nel repertorio (3): al 5 l\'elemento e\' fisso, al 3 e\' a scelta', () => {
        const sources = getSummonSpellSources(silfo({
            spellcastingType: 'spontaneous', spellSlots: { 3: { max: 2, used: 0 } }, knownSpells: [byName('Summon Elemental').id],
        }));
        // Summon Elemental is a rank-2 spell: the repertoire rank is its base rank (2)
        expect(getSummonSourceRanks(sources, 'summon-elemental')).toEqual([2, 5]);
        expect(getSummonSourceElements(sources, 'summon-elemental', 5)).toEqual(['air']);
        expect(getSummonSourceElements(sources, 'summon-elemental', 2)).toBeNull();
    });
});
