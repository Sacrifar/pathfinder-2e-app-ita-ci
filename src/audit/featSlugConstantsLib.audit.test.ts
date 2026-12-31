/**
 * Prova fissa dello scanner featSlugConstants: sorgenti finti, positivi (un letterale che non esiste nei dati in una costante di talenti diventa un
 * caso = audit rosso) e negativi (le classi di falsi positivi viste sul codice vero: traduzioni, chiavi di archetipo, coppie nome + tratto,
 * `id:` di risorsa, `step: 'mature'`, record piatti di `*_FEATS`).
 */
import { describe, it, expect } from 'vitest';
import { buildSuggester } from './featSlugUnknownLib';
import { classFeatureUses, closingIndex, scanConstantFeatValues, type ClassFeatureRef } from './featSlugConstantsLib';

// Talenti finti: slug «known-feat», «patron's-breadth», «double-slice» e due _id da 16 caratteri («KnownId012345678», «OtherId012345678»);
// «ZzzzId0123456789» (16 caratteri) e' un _id che nei dati non esiste
const KNOWN = new Set(['known-feat', 'patron\'s-breadth', 'double-slice', 'KnownId012345678', 'OtherId012345678']);
const isKnown = (lit: string) => KNOWN.has(lit);
const suggest = buildSuggester(['known-feat', 'patron\'s-breadth', 'double-slice']);
const scan = (src: string) => scanConstantFeatValues('fake.ts', src, isKnown, suggest);
const keys = (src: string) => scan(src).map(f => f.key);

describe('featSlugConstants: positivi', () => {
    it('la forma esatta del vecchio GHOST_FEAT_IDS: un valore inesistente in un oggetto di id', () => {
        const f = scan([
            '/** Ghost archetype feat IDs */',
            'export const GHOST_FEAT_IDS = {',
            "    DEDICATION: 'known-feat',",
            "    GHOSTLY_INFLUENCE: 'ghostly-influence',",
            '} as const;',
        ].join('\n'));
        expect(f).toHaveLength(1);
        expect(f[0]).toMatchObject({ key: 'fake.ts::GHOST_FEAT_IDS::ghostly-influence', via: ['const-object-value'], reason: ['name'], kind: 'none', line: 2, count: 1 });
    });
    it('segnaposto ripetuto (ANIMIST_FEAT_IDS): una chiave sola, conteggio esatto', () => {
        const f = scan("const ANIMIST_FEAT_IDS = {\n    A: 'KnownId012345678',\n    B: 'unknown', // Need to find actual ID\n    C: 'unknown',\n    D: 'unknown',\n};");
        expect(f).toHaveLength(1);
        expect(f[0]).toMatchObject({ literal: 'unknown', count: 3 });
    });
    it('array e Set con nome *_FEATS / *_FEAT_IDS, anche annidati in coppie [slug, _id]', () => {
        expect(keys("export const MAGUS_FEATS = ['known-feat', 'nope-one'];")).toEqual(['fake.ts::MAGUS_FEATS::nope-one']);
        expect(keys("const FEAT_IDS = new Set(['known-feat', 'nope-two']);")).toEqual(['fake.ts::FEAT_IDS::nope-two']);
        expect(keys("const IDS_FEATS = [['known-feat', 'KnownId012345678'], ['nope-three', 'ZzzzId0123456789']];")).toEqual(['fake.ts::IDS_FEATS::nope-three', 'fake.ts::IDS_FEATS::ZzzzId0123456789']);
    });
    it('oggetto *_FEAT_IDS con valori array (slug + _id) e record piatto di soli letterali', () => {
        expect(keys("const IDS_FEAT_IDS = { giftedPower: ['known-feat', 'KnownId012345678'], other: ['nope-slug', 'OtherId012345678'] };")).toEqual(['fake.ts::IDS_FEAT_IDS::nope-slug']);
        expect(keys("const COMPANION_FEAT_IDS = { druid: { companion: 'nope-c', mature: 'known-feat' } };")).toEqual(['fake.ts::COMPANION_FEAT_IDS::nope-c']);
    });
    it('una costante qualunque e\' di talenti se e\' usata con includes/has su featId', () => {
        expect(keys("const GUARDS = ['known-feat', 'nope-guard'];\nexport const has = (c) => c.feats.some(f => GUARDS.includes(f.featId));")).toEqual(['fake.ts::GUARDS::nope-guard']);
        expect(keys("const SET = new Set(['nope-set']);\nexport const has = (c) => c.feats.some(f => SET.has(f.featId));")).toEqual(['fake.ts::SET::nope-set']);
        // con un indice e un cast: (EVOLUTION_IDS[kind] as readonly string[]).includes(f.featId)
        expect(keys("const EV = { arcane: ['nope-ev', 'KnownId012345678'] } as const;\nexport const f = (c, kind) => c.feats.find(f => (EV[kind] as readonly string[]).includes(f.featId));")).toEqual(['fake.ts::EV::nope-ev']);
    });
    it('passata a un helper di talenti, anche con lo spread, o a una funzione con «Feat» nel nome', () => {
        expect(keys("const A = ['nope-a'];\nexport const x = (c) => hasEffectiveFeat(c, ...A);")).toEqual(['fake.ts::A::nope-a']);
        expect(keys("const B = ['nope-b'];\nexport const x = (c) => characterHasEffectiveFeatId(c, B);")).toEqual(['fake.ts::B::nope-b']);
        expect(keys("const C = ['nope-c'];\nexport const x = (c) => countFeat(c, C, 3);")).toEqual(['fake.ts::C::nope-c']);
    });
    it('helper locale breve che legge featId (hasAny) e iterazione con un helper nel corpo', () => {
        expect(keys("const D = ['nope-d'];\nconst hasAny = (c, ids) => c.feats.some(f => ids.includes(f.featId));\nexport const x = (c) => hasAny(c, D);")).toEqual(['fake.ts::D::nope-d']);
        expect(keys("const E = ['nope-e'];\nexport const x = (c) => E.some(id => hasFeat(c, id));")).toEqual(['fake.ts::E::nope-e']);
        expect(keys("const F = ['nope-f'];\nexport function x(c) {\n    for (const id of F) { if (hasFeat(c, id)) return true; }\n    return false;\n}")).toEqual(['fake.ts::F::nope-f']);
    });
    it('confronto con un membro della costante: f.featId === OBJ.slug / OBJ.id === f.featId', () => {
        expect(keys("const TRICK = { slug: 'nope-trick', id: 'ZzzzId0123456789' };\nexport const x = (c) => c.feats.some(f => f.featId === TRICK.slug || TRICK.id === f.featId);")).toEqual(['fake.ts::TRICK::nope-trick', 'fake.ts::TRICK::ZzzzId0123456789']);
    });
    it('tabella con righe { slug, rawId }: la coppia e\' la firma di una tabella di talenti, anche con un nome qualunque', () => {
        expect(keys("const GRANTED = [{ slug: 'nope-g', rawId: 'ZzzzId0123456789', level: 8 }, { slug: 'known-feat', rawId: 'KnownId012345678', level: 1 }];"))
            .toEqual(['fake.ts::GRANTED::nope-g', 'fake.ts::GRANTED::ZzzzId0123456789']);
    });
    it('oggetto annidato in una riga di tabella: `feat: { slug, rawId }` (ROGUE_DEBILITATIONS)', () => {
        expect(keys("const DEBILITATIONS = [\n    { id: 'stupefied', en: 'Stupefied 1', feat: { slug: 'nope-debil', rawId: 'KnownId012345678' } },\n    { id: 'clumsy', en: 'Clumsy', feat: { slug: 'known-feat', rawId: 'ZzzzId0123456789' } },\n];"))
            .toEqual(['fake.ts::DEBILITATIONS::nope-debil', 'fake.ts::DEBILITATIONS::ZzzzId0123456789']);
    });
    it('proprieta\' `featSlug:` (tabella con altre proprieta\') e costante data a `ids:` / `featIds:` di una riga', () => {
        expect(keys("const AMPS = [{ id: 'mental-balm', featSlug: 'nope-amp', featName: 'Mental Balm' }, { id: 'x', featSlug: 'known-feat' }];")).toEqual(['fake.ts::AMPS::nope-amp']);
        expect(keys("const OCC = ['nope-occ', 'KnownId012345678'] as const;\nconst RES = [{ id: 'sorcerer-occult', ids: OCC, name: 'Occult' }];")).toEqual(['fake.ts::OCC::nope-occ']);
    });
    it('chiave calcolata nei valori di *_FEAT_SLUGS', () => {
        expect(keys("const NECRO_FEAT_SLUGS: Record<string, string> = {\n    [IDS.A]: 'known-feat',\n    [IDS.B]: 'nope-computed',\n};")).toEqual(['fake.ts::NECRO_FEAT_SLUGS::nope-computed']);
    });
    it('le CHIAVI sono id solo se la mappa e\' indicizzata per featId (oggetto e Map)', () => {
        expect(keys("const BONUS: Record<string, number> = { 'nope-key': 1, 'known-feat': 2 };\nexport const x = (f) => BONUS[f.featId] ?? 0;")).toEqual(['fake.ts::BONUS::nope-key']);
        expect(keys("const M = new Map([['nope-map', 1], ['known-feat', 2]]);\nexport const x = (f) => M.get(f.featId);")).toEqual(['fake.ts::M::nope-map']);
        expect(keys("const R = { 'nope-in': 1 };\nexport const x = (f) => f.featId in R;")).toEqual(['fake.ts::R::nope-in']);
    });
    it('suggerimento: apostrofo e _id sconosciuto di 16 caratteri', () => {
        const f = scan("const WITCH_FEATS = ['patrons-breadth', 'ZzzzId0123456789'];");
        expect(f.find(x => x.literal === 'patrons-breadth')).toMatchObject({ kind: 'apostrophe', suggestion: 'patron\'s-breadth' });
        expect(f.find(x => x.literal === 'ZzzzId0123456789')).toMatchObject({ kind: 'none' });
    });
    it('un letterale ripetuto in due costanti e\' un caso per costante', () => {
        expect(keys("const A_FEATS = ['nope-x'];\nconst B_FEATS = ['nope-x'];")).toEqual(['fake.ts::A_FEATS::nope-x', 'fake.ts::B_FEATS::nope-x']);
    });
});

describe('featSlugConstants: negativi (le classi di falsi positivi viste sul codice vero)', () => {
    it('tabelle di traduzione: chiavi e valori con la maiuscola, nome senza FEAT in fondo', () => {
        expect(scan("export const featTranslations: Record<string, string> = { Accompany: 'Accompagnare', 'Adhyabhau': 'Adhyabhau' };")).toEqual([]);
        expect(scan("const WARDEN_SPELL_FEATS = ['Vindication'];")).toEqual([]);
    });
    it('*_FEATS con chiavi-archetipo: le chiavi non sono id (nessun uso per featId)', () => {
        expect(scan("const ARCHETYPE_ADDITIONAL_FEATS: Record<string, string[]> = { archer: ['known-feat'], 'venture-gossip': ['double-slice'] };")).toEqual([]);
    });
    it('coppie nome + tratto: [\'Advanced Concoction\', \'alchemist\'] non e\' una coppia di id', () => {
        expect(scan("const ADVANCED_MULTICLASS_FEATS = [['Advanced Concoction', 'alchemist'], [\"Animist's Power\", 'animist']];")).toEqual([]);
    });
    it('record piatto in una costante *_FEATS (non *_FEAT_IDS): i valori sono altro (skill, categorie)', () => {
        expect(scan("const ALTERNATIVE_CRAFTING_FEATS = { 'herbalist dedication': { skill: 'nature' }, 'monster crafting': { skill: 'survival' } };")).toEqual([]);
    });
    it('oggetti con altre proprieta\': solo slug/rawId contano; `step`, `kind`, `flag` no; `id` solo se e\' un _id di 16 caratteri', () => {
        expect(scan("const COMPANION_STAGE_FEATS = [{ slug: 'known-feat', id: 'KnownId012345678', step: 'mature' }, { slug: 'double-slice', id: 'OtherId012345678', step: 'incredible' }];")).toEqual([]);
        expect(scan("const ARCHETYPE_DOMAIN_FEATS = [{ feat: 'Blessing', flag: 'sunGodsDomain', kind: 'advanced', domains: ['ambition', 'cities'] }];")).toEqual([]);
        expect(scan("const RES_FEATS = [{ id: 'sorcerer-greater-vital-evolution', ids: IDS.greater, name: 'Greater', max: 2 }];\nexport const x = (c) => RES_FEATS.filter(r => hasFeatAtLevel(c, r.ids));")).toEqual([]);
    });
    it('oggetti annidati senza proprieta\' di id (`kind`, `en`, `label`): niente, anche dentro una tabella di talenti', () => {
        expect(scan("const DEBILITATIONS = [{ id: 'stupefied', en: 'Stupefied 1', meta: { kind: 'nope-kind', label: 'nope-label' }, feat: { slug: 'known-feat', rawId: 'KnownId012345678' } }];")).toEqual([]);
    });
    it('Feature non e\' Feat: un elenco passato a una funzione sui privilegi non e\' un elenco di talenti', () => {
        expect(scan("const LIST = ['nope-feature'];\nexport const x = (c) => countFeature(c, LIST, 3);")).toEqual([]);
    });
    it('una costante qualunque che nessuno usa come id di talento: niente', () => {
        expect(scan("const SKILLS = ['nope-skill', 'nope-two'];\nexport const x = (s) => SKILLS.includes(s);")).toEqual([]);
        expect(scan("const KINDS = { 'secondary-detonation': ['secondary-detonation-array', 'KnownId012345678'] };")).toEqual([]);
    });
    it('chiavi di una costante *_FEAT_IDS senza indice per featId: le chiavi sono tipi, non talenti', () => {
        expect(scan("const FEAT_IDS: Record<Kind, string[]> = { 'secondary-detonation': ['known-feat', 'KnownId012345678'] };")).toEqual([]);
    });
    it('letterali noti e costanti non al livello piu\' esterno (indentate) non contano', () => {
        expect(scan("const OK_FEATS = ['known-feat', 'KnownId012345678', \"patron's-breadth\"];")).toEqual([]);
        expect(scan("export function f() {\n    const INNER_FEATS = ['nope-inner'];\n    return INNER_FEATS;\n}")).toEqual([]);
    });
    it('nomi *_NAMES e *_FEAT_NAMES (nomi, non id) non sono costanti di talenti', () => {
        expect(scan("const FOCUS_FEAT_NAMES = ['nope-name'];")).toEqual([]);
    });
});

describe('closingIndex', () => {
    it('parentesi bilanciate, ignorando quelle nelle stringhe', () => {
        const t = "x = [ 'a]', ['b'], { c: ']' } ]; y";
        expect(t[closingIndex(t, t.indexOf('['))]).toBe(']');
        expect(closingIndex(t, t.indexOf('['))).toBe(t.indexOf('];'));
        expect(closingIndex('[ unclosed', 0)).toBe(-1);
    });
});

describe('classFeatureUses: _id (e slug) di privilegi usati come id di talento', () => {
    const SURPRISE: ClassFeatureRef = { id: 'w6rMqmGzhUahdnA7', slug: 'surprise-attack', name: 'Surprise Attack', classes: ['rogue'] };
    const PATH: ClassFeatureRef = { id: 'PathToPerfect0001', slug: 'path-to-perfection', name: 'Path to Perfection', classes: ['monk'] };
    const byId = new Map([[SURPRISE.id, SURPRISE], [PATH.id, PATH]]);
    const bySlug = new Map([[SURPRISE.slug, SURPRISE], [PATH.slug, PATH]]);
    const FEATS = new Set(['surprise-attack', 'io6eJGrw701WbmYe']); // il talento dell'Assassino ha lo stesso slug del privilegio
    const isFeat = (l: string) => FEATS.has(l);
    const use = (literal: string) => [{ scope: 'getInitiativeSkills', literal, via: ['helper-arg'], lines: [61] }];

    it('l\'_id Foundry di un privilegio in un contesto di talenti e\' un caso (inequivocabile)', () => {
        const r = classFeatureUses('fake.ts', use('w6rMqmGzhUahdnA7'), byId, bySlug, isFeat);
        expect(r).toHaveLength(1);
        expect(r[0]).toMatchObject({ key: 'fake.ts::getInitiativeSkills::w6rMqmGzhUahdnA7', match: 'id', feature: 'Surprise Attack', classes: ['rogue'] });
    });
    it('lo slug di un privilegio che NON e\' anche un talento e\' un caso (match slug)', () => {
        const r = classFeatureUses('fake.ts', use('path-to-perfection'), byId, bySlug, isFeat);
        expect(r.map(x => [x.literal, x.match])).toEqual([['path-to-perfection', 'slug']]);
    });
    it('lo slug che e\' anche un talento (Surprise Attack dell\'Assassino) e un _id di talento non si giudicano', () => {
        expect(classFeatureUses('fake.ts', use('surprise-attack'), byId, bySlug, isFeat)).toEqual([]);
        expect(classFeatureUses('fake.ts', use('io6eJGrw701WbmYe'), byId, bySlug, isFeat)).toEqual([]);
    });
    it('un letterale che non e\' un privilegio non e\' un caso; la stessa chiave si fonde (via e righe)', () => {
        expect(classFeatureUses('fake.ts', use('nope'), byId, bySlug, isFeat)).toEqual([]);
        const r = classFeatureUses('fake.ts', [
            { scope: 'f', literal: 'w6rMqmGzhUahdnA7', via: ['helper-arg'], lines: [3] },
            { scope: 'f', literal: 'w6rMqmGzhUahdnA7', via: ['id-list'], lines: [9] },
        ], byId, bySlug, isFeat);
        expect(r).toHaveLength(1);
        expect(r[0]).toMatchObject({ via: ['helper-arg', 'id-list'], lines: [3, 9] });
    });
});
