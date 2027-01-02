/**
 * Un incantesimo distintivo per rango («For each spell rank you have access to, choose one spell of that rank»).
 * Il rango occupato è quello a cui l'incantesimo è nel repertorio: quello base o uno a cui è imparato potenziato.
 * Signature Spell Expansion: 2 in più, di rango base 3 o meno. Blocco di una dedica: «one spell from your repertoire»
 * per beneficio (Player Core 2, Spellcasting Archetypes), nessun vincolo di rango.
 * Le scelte salvate non si cancellano mai da sole.
 */
import { describe, expect, it } from 'vitest';
import { ancestries, classes, getGear } from '../data';
import { incantesimo, personaggio } from '../pages/personaggioTestUtils';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { getFeats, getSpells } from '../data/pf2e-loader';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { recalculateCharacter } from './characterRecalculator';
import { updateSpellSlotsForLevel } from './spellcastingInitializer';
import { isSignatureSpell } from './spellHeightening';
import { addBrowserSpellTo, toggleSignatureSpellOf } from './spellsPanelState';
import { getSignatureRefusal, getSignatureSpellBreakdown, getSignatureSpellState } from './signatureSpellRules';
import { DEDICATION_SPELLCASTING, tierFeats } from './dedicationSpellcastingConfig';
import { processDedicationSpellcasting } from './recalcSpells';
import { mainSpellRepertoire } from './mainSpellRepertoire';
import { getSpellByStoredId } from './spellSlug';
import { addSpellToEsotericPolymathBook, getEffectiveRepertoire, setEsotericPolymathDailyPreparation } from './esotericPolymath';
import { applySorcererEvolutionSpells } from './sorcererEvolutions';

/** L'i-esimo incantesimo (non focus, non rituale, non trucchetto) di un rango */
const ofRank = (rank: number, i = 0) => getSpells()
    .filter(s => s.rank === rank && !s.traits.includes('cantrip') && !s.traits.includes('focus') && !s.traits.includes('composition') && !s.isRitual)[i].id;
const cantrip = () => getSpells().find(s => s.rank === 0)!.id;

const feat = (name: string, level: number): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'class' };
};

const recalc = (c: Character) => updateSpellSlotsForLevel(recalculateCharacter(c));
const build = (cls: string, level: number, feats: CharacterFeat[] = []): Character => recalc({
    ...createEmptyCharacter(), classId: classes.find(c => c.name === cls)!.id, level,
    ancestryId: ancestries.find(a => a.name === 'Human')!.id, feats,
} as Character);

type Heightened = { spellId: string; heightenedLevel: number }[];
const withSpells = (c: Character, signatures: string[], known: string[], heightened: Heightened = []): Character => ({
    ...c, spellcasting: { ...c.spellcasting!, knownSpells: known, signatureSpells: signatures, heightenedSpells: heightened },
});

it.each(['Esoteric Polymath', 'Arcane Evolution', 'Occult Evolution'])('%s non riattiva la vecchia firma di Fear in prestito', name => {
    const bard = name === 'Esoteric Polymath';
    const arcane = name === 'Arcane Evolution';
    const fear = incantesimo('Fear');
    const chosen = incantesimo(arcane ? 'Force Barrage' : 'Soothe');
    const c = withSpells(build(bard ? 'Bard' : 'Sorcerer', 6, [feat(name, bard ? 2 : 4)]), [fear, chosen], [chosen]);
    const loan = bard ? setEsotericPolymathDailyPreparation(addSpellToEsotericPolymathBook(c, fear), fear)
        : applySorcererEvolutionSpells({ ...c, classSpecializationId: arcane ? 'bloodline_imperial' : 'bloodline_aberrant',
            feats: [{ ...c.feats[0], choiceMap: { dailySpell: fear, dailyRank: '1' } }] });
    const saved: Character = JSON.parse(JSON.stringify(loan));
    expect.soft(getSignatureSpellState(saved)).toMatchObject({ active: [chosen], conflicts: [] });
    const rows = mainSpellRepertoire(saved, getEffectiveRepertoire(saved), getSpellByStoredId);
    expect(rows.entries.get(fear)?.placed).toBe(1);
    for (const rank of [2, 3]) expect.soft(rows.extraAtRank(rank).map(s => s.id)).toEqual([chosen]);
    expect(saved.spellcasting!.signatureSpells).toEqual([fear, chosen]);
});

describe.each(['Oracle', 'Psychic', 'Sorcerer', 'Bard', 'Summoner'])('un distintivo per rango: %s di 5°', cls => {
    const known = () => [ofRank(1), ofRank(1, 1), ofRank(2), ofRank(3)];

    it('mantiene tutti i posti distinti anche quando due scelte hanno lo stesso grado base', () => {
        const [a, b, c] = known();
        const saved = withSpells(build(cls, 5), [a, b, c], known(), [{ spellId: a, heightenedLevel: 3 }]);
        expect(getSignatureSpellState(saved).active).toEqual([a, b, c]);
        expect([a, b, c].every(id => isSignatureSpell(saved, id))).toBe(true);
        const lower = recalc({ ...saved, level: 3 });
        expect.soft(getSignatureSpellState(lower).active).toEqual([a, c]);
        expect.soft(isSignatureSpell(lower, b)).toBe(false);
        expect(isSignatureSpell(lower, c)).toBe(true);
        expect(lower.spellcasting!.signatureSpells).toEqual([a, b, c]);
    });

    it('il secondo dello stesso rango è rifiutato, un altro rango no', () => {
        const [a, b, c] = known();
        const one = withSpells(build(cls, 5), [a], known());
        expect(getSignatureRefusal(one, b)).toBe('rank');
        expect(toggleSignatureSpellOf(one, b)).toBeUndefined();
        expect(getSignatureRefusal(one, c)).toBeNull();
        expect(toggleSignatureSpellOf(one, c)?.spellcasting?.signatureSpells).toEqual([a, c]);
    });

    it('salvato con due dello stesso rango: avviso, elenco intatto, tolto uno l\'avviso sparisce', () => {
        const [a, b, c] = known();
        const saved = recalc(withSpells(build(cls, 5), [a, b], known()));
        expect(saved.spellcasting?.signatureSpells).toEqual([a, b]);
        expect(getSignatureSpellState(saved).conflicts).toEqual([{ ranks: [1], spellIds: [a, b], keep: 1 }]);
        // il conflitto non blocca gli altri ranghi
        expect(getSignatureRefusal(saved, c)).toBeNull();
        const fixed = toggleSignatureSpellOf(saved, a)!;
        expect(fixed.spellcasting?.signatureSpells).toEqual([b]);
        expect(getSignatureSpellState(fixed).conflicts).toEqual([]);
    });
});

describe('rango occupato: anche quello a cui l\'incantesimo è imparato potenziato', () => {
    it('due di 1° rango sono legali se uno è imparato anche al 3°', () => {
        const a = ofRank(1), b = ofRank(1, 1);
        const base = withSpells(build('Oracle', 5), [a], [a, b], [{ spellId: a, heightenedLevel: 3 }]);
        expect(getSignatureRefusal(base, b)).toBeNull();
        expect(getSignatureSpellState(toggleSignatureSpellOf(base, b)!).conflicts).toEqual([]);
    });
});

it.each(['Sorcerer', 'Bard'])('%s: Snowball del solo Attenuatore non blocca Fear e torna distintivo se imparato', cls => {
    const item = getGear().find(i => i.name === 'Gate Attenuator')!;
    const snow = getSpells().find(s => s.name === 'Snowball')!;
    const fear = incantesimo('Fear');
    const base = personaggio(cls, { level: 8, equipment: [
        { id: item.id, name: item.name, bulk: 0, invested: true, spellGrant: { selectedChoice: 'water' } },
    ] });
    const saved = prepareStoredCharacter(withSpells(base, [snow.id], [snow.id, fear]));
    expect(saved.spellcasting?.signatureSpells).toEqual([snow.id]);
    expect.soft(getSignatureSpellState(saved)).toMatchObject({ active: [], conflicts: [] });
    expect.soft(getSignatureRefusal(saved, fear)).toBeNull();
    const picked = toggleSignatureSpellOf(saved, fear);
    expect.soft(picked?.spellcasting?.signatureSpells).toEqual([snow.id, fear]);
    if (picked) expect(getSignatureSpellState(picked)).toMatchObject({ active: [fear], conflicts: [] });
    const learned = recalc(addBrowserSpellTo(saved, snow, {
        activeSubTab: 'class', browserTarget: 'class', browserArchetypeSlug: null, slotMode: false,
        browserMiraculous: false, browserSlotRank: null, browserSlotIndex: null, browserSlotAlt: false, altMode: null,
    }));
    expect(getSignatureSpellState(learned).active).toEqual([snow.id]);
    expect(getSignatureRefusal(learned, fear)).toBe('rank');
    expect(toggleSignatureSpellOf(learned, snow.id)?.spellcasting?.signatureSpells).toEqual([]);
});

describe('livello e repertorio', () => {
    const known = () => [ofRank(1), ofRank(2), ofRank(3)];

    it('5° → 3° → 2° → 5°: elenco identico, nessun avviso, il rango perso non conta', () => {
        const five = withSpells(build('Oracle', 5), known(), known());
        const three = recalc({ ...five, level: 3 });
        expect(getSignatureSpellState(three)).toMatchObject({ active: known().slice(0, 2), conflicts: [] });
        const two = recalc({ ...three, level: 2 });
        expect(getSignatureSpellState(two)).toMatchObject({ active: [], conflicts: [] });
        const again = recalc({ ...two, level: 5 });
        expect(again.spellcasting?.signatureSpells).toEqual(known());
        expect(getSignatureSpellState(again)).toMatchObject({ active: known(), conflicts: [] });
    });

    it('un distintivo tolto dal repertorio non occupa il rango; anche trucchetti e id sconosciuti no', () => {
        const a = ofRank(1), b = ofRank(1, 1);
        const c = withSpells(build('Sorcerer', 5), [a, cantrip(), 'non-esiste'], [b, cantrip()]);
        expect(getSignatureSpellState(c)).toMatchObject({ active: [], conflicts: [] });
        expect(getSignatureRefusal(c, b)).toBeNull();
    });
});

describe.each([
    ['Sorcerer', 'Signature Spell Expansion'],
    ['Psychic', 'Signature Spell Expansion (Psychic)'],
] as const)('%s con %s: 2 in più di rango base 3 o meno', (cls, name) => {
    const perRank = () => [1, 2, 3, 4, 5].map(r => ofRank(r));
    const known = () => [...perRank(), ofRank(1, 1), ofRank(3, 1), ofRank(4, 1), ofRank(2, 1)];
    const hero = (signatures: string[]) => withSpells(build(cls, 10, [feat(name, 10)]), signatures, known());

    it('due doppioni bassi sì, un doppione di 4° no, oltre il totale no', () => {
        const c = hero(perRank());
        expect(getSignatureRefusal(c, ofRank(4, 1))).toBe('extra');
        expect(getSignatureRefusal(c, ofRank(1, 1))).toBeNull();
        const full = hero([...perRank(), ofRank(1, 1), ofRank(3, 1)]);
        expect(getSignatureSpellState(full).conflicts).toEqual([]);
        expect(getSignatureRefusal(full, ofRank(2, 1))).toBe('total');
    });

    it('un doppione di 4° salvato è segnalato', () => {
        const c = hero([ofRank(4), ofRank(4, 1)]);
        expect(getSignatureSpellState(c).conflicts).toEqual([{ ranks: [4], spellIds: [ofRank(4), ofRank(4, 1)], keep: 1 }]);
    });
});

describe('blocco di una dedica: conta solo il totale', () => {
    it.each(['sorcerer', 'psychic'])('%s con Expansion nel blocco principale ha tre posti liberi e due vincolati', slug => {
        const psychic = slug === 'psychic';
        const benefit = psychic ? 'thoughtform' : 'blood-potency';
        const expansion = psychic ? 'C6BIHPqYiWM0wlvv' : 'signature-spell-expansion';
        const names = [slug + '-dedication', 'basic-' + slug + '-spellcasting', 'basic-' + benefit,
            'expert-' + slug + '-spellcasting', 'master-' + slug + '-spellcasting', 'advanced-' + benefit, expansion];
        const feats = names.map((featId, i) => ({ featId, level: [2, 4, 8, 12, 18, 20, 20][i], source: 'class' as const }));
        const ids = [5, 4, 3, 2, 1].map(r => ofRank(r));
        const c = withSpells(build('Fighter', 20, feats), ids, ids);
        expect.soft(getSignatureSpellBreakdown(c)).toEqual({ base: 3, extra: 2, total: 5 });
        expect.soft(getSignatureSpellState(c)).toMatchObject({ active: ids, conflicts: [] });
        expect.soft(mainSpellRepertoire(c, ids, getSpellByStoredId).extraAtRank(8).map(s => s.id)).toEqual(ids);
        const high = [4, 5, 6, 7].map(r => ofRank(r));
        expect.soft(getSignatureRefusal(withSpells(c, high.slice(0, 3), high), high[3])).toBe('extra');
        const lower = recalc({ ...c, level: 19 });
        expect.soft(getSignatureSpellState(lower)).toMatchObject({ active: ids.slice(0, 3), conflicts: [] });
        expect.soft(getSignatureSpellState(recalc({ ...lower, level: 20 })).active).toEqual(ids);
    });

    it.each(Object.entries(DEDICATION_SPELLCASTING).filter(([, cfg]) => cfg.type === 'spontaneous'))(
        '%s conserva tre scelte ma intensifica solo quelle attive', (slug, cfg) => {
            const names = cfg.feats ?? tierFeats(slug + '-dedication', slug + '-spellcasting');
            const ids = ['fear', 'dispel-magic', 'blindness'].map(s => getSpellByStoredId(s)!.id);
            for (const skill of slug === 'bloodrager' ? ['arcana', 'religion'] : ['arcana']) {
                const feats = [names.dedication, names.basic, names.expert, names.master].map((featId, i) =>
                    ({ featId, level: [2, 4, 12, 18][i], source: 'class' as const, choices: [skill] }));
                const base = { ...createEmptyCharacter(), level: 20, feats,
                    classId: classes.find(c => c.name === (slug === 'bloodrager' ? 'Barbarian' : 'Fighter'))!.id };
                let c = withSpells(processDedicationSpellcasting(base), ids, ids);
                for (const [level, count, rank] of [[20, 3, 8], [17, 2, 6], [11, 1, 3], [20, 3, 8]]) {
                    c = processDedicationSpellcasting({ ...c, level });
                    expect.soft(getSignatureSpellState(c)).toMatchObject({ active: ids.slice(0, count), conflicts: [] });
                    const rows = mainSpellRepertoire(c, ids, getSpellByStoredId);
                    expect.soft(rows.extraAtRank(rank).map(s => s.id)).toEqual(ids.slice(0, count));
                    expect(c.spellcasting!.signatureSpells).toEqual(ids);
                }
            }
        });
    it('Guerriero 12° con Bard Dedication: due di 1° rango sono legali, il terzo supera il totale', () => {
        const feats = [feat('Bard Dedication', 2), feat('Basic Bard Spellcasting', 4), feat('Expert Bard Spellcasting', 12)];
        const known = [ofRank(1), ofRank(1, 1), ofRank(2)];
        const c = withSpells(build('Fighter', 12, feats), known.slice(0, 2), known);
        expect(getSignatureSpellState(c).conflicts).toEqual([]);
        expect(getSignatureRefusal(c, ofRank(2))).toBe('total');
    });
});

describe('repertorio salvato con lo slug del nome', () => {
    const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const heal = () => getSpells().find(s => s.name === 'Heal')!;
    const bless = () => getSpells().find(s => s.name === 'Bless')!;

    it('si spunta, occupa il rango, il doppione è rifiutato', () => {
        const c = withSpells(build('Oracle', 5), [], [slug('Heal'), slug('Bless')]);
        expect(getSignatureRefusal(c, heal().id)).toBeNull();
        const one = toggleSignatureSpellOf(c, heal().id)!;
        expect(getSignatureSpellState(one).active).toEqual([heal().id]);
        expect(getSignatureRefusal(one, bless().id)).toBe('rank');
    });

    it('Ultimate Polymath: anche l\'incantesimo salvato con lo slug è distintivo', () => {
        const c = withSpells(build('Bard', 20, [feat('Ultimate Polymath', 20)]), [], [slug('Heal')]);
        expect(isSignatureSpell(c, heal().id)).toBe(true);
    });
});

describe('scendere di livello non fa comparire avvisi (risalendo le scelte tornano valide)', () => {
    it.each([
        ['Sorcerer', 'Signature Spell Expansion'],
        ['Psychic', 'Signature Spell Expansion (Psychic)'],
    ] as const)('%s dal 10° al 9° con l\'espansione', (cls, name) => {
        const chosen = [...[1, 2, 3, 4, 5].map(r => ofRank(r)), ofRank(1, 1), ofRank(3, 1)];
        const ten = withSpells(build(cls, 10, [feat(name, 10)]), chosen, chosen);
        expect(getSignatureSpellState(ten).conflicts).toEqual([]);
        const nine = recalc({ ...ten, level: 9 });
        expect.soft(getSignatureSpellState(nine).active).toEqual(chosen.slice(0, 5));
        expect.soft(isSignatureSpell(nine, chosen[5])).toBe(false);
        expect.soft(getSignatureSpellState(recalc({ ...nine, level: 10 })).active).toEqual(chosen);
        expect(getSignatureSpellState(nine).conflicts).toEqual([]);
        expect(getSignatureRefusal(nine, ofRank(2, 1))).toBe('total');
    });

    it('Guerriero con dedica dal 12° all\'11° (da due posti a uno)', () => {
        const feats = [feat('Bard Dedication', 2), feat('Basic Bard Spellcasting', 4), feat('Expert Bard Spellcasting', 12)];
        const chosen = [ofRank(1), ofRank(2)];
        const eleven = recalc({ ...withSpells(build('Fighter', 12, feats), chosen, chosen), level: 11 });
        expect(eleven.spellcasting?.signatureSpells).toEqual(chosen);
        expect(getSignatureSpellState(eleven).conflicts).toEqual([]);
    });

    it('rango imparato potenziato perso: Oracolo dal 5° al 3°', () => {
        const a = ofRank(1), b = ofRank(1, 1);
        const five = withSpells(build('Oracle', 5), [a, b], [a, b], [{ spellId: a, heightenedLevel: 3 }]);
        expect(getSignatureSpellState(recalc({ ...five, level: 3 })).conflicts).toEqual([]);
    });
});

describe('distintivi concessi: non occupano ranghi', () => {
    it('Faceless Trickster (Pest Form 1°, Animal Form 2°)', () => {
        const a = ofRank(1), b = ofRank(2);
        const c = withSpells(build('Bard', 8, [feat('Faceless Trickster', 8)]), [], [a, b]);
        expect(getSignatureSpellState(c).active).toEqual([]);
        expect(getSignatureRefusal(c, a)).toBeNull();
        expect(getSignatureRefusal(c, b)).toBeNull();
    });
});

describe('Ultimate Polymath: tutto il repertorio è distintivo senza riscrivere le scelte', () => {
    const known = () => [ofRank(1), ofRank(1, 1), ofRank(2)];
    const bard = (level: number) => recalc(withSpells(build('Bard', level, [feat('Ultimate Polymath', 20)]), [ofRank(2)], known()));

    it('al 20°: elenco salvato intatto, ogni incantesimo è distintivo, nessun avviso', () => {
        const c = bard(20);
        expect(c.spellcasting?.signatureSpells).toEqual([ofRank(2)]);
        for (const id of known()) expect(isSignatureSpell(c, id)).toBe(true);
        expect(getSignatureSpellState(c)).toMatchObject({ all: true, conflicts: [] });
    });

    it('sceso al 19°: restano distintivi solo quelli scelti', () => {
        const c = recalc({ ...bard(20), level: 19 });
        expect(c.spellcasting?.signatureSpells).toEqual([ofRank(2)]);
        expect(isSignatureSpell(c, ofRank(1))).toBe(false);
        expect(getSignatureSpellState(c).all).toBe(false);
    });
});
