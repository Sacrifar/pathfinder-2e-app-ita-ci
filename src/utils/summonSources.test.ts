import { beforeAll, describe, expect, it } from 'vitest';
import { getCreatureIndex, type CreatureIndexEntry } from '../data/creatureIndex';
import { getFeats } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { initializeSpellcastingForClass } from './spellcastingInitializer';
import { createEmptyCharacter, type Character, type EquippedItem, type Pet } from '../types/character';
import {
    consumeSummonSourceItem, fearsomeFamiliarMaxLevel, filterFearsomeFamiliarCandidates, getExtraSummonSources, getFearsomeFamiliarSource,
    getSourceCandidates, getSummonItemSources, getSummonSpellSources, getVisiblePets, isFamiliarHiddenBySummon, FEARSOME_FAMILIAR_ID,
} from './summonSources';
import { getArmor, getGear, getWeapons } from '../data/pf2e-loader';
import { getSpellGrantingItem } from '../data/spellGrantingItems';
import { addSummon, createSummonedPet, removeSummon, type SummonPet } from './summonedCreatures';
import { createGMMonster } from '../data/gmMonsters';
import { summonCharacterFromChoice } from '../components/desktop/summonPickerLogic';

let index: readonly CreatureIndexEntry[];
beforeAll(async () => { index = await getCreatureIndex(); }, 60_000);

const ITEM_IDS = {
    viperArrow: 'ilB279mxqXnlaSFj', ashWand: 'JzGuXGSjsfWDMu7P', sigil: 'JWFR4O5V06UUvx6W', sigilGreater: 'fWgH0JxNCOpI7SVr', sigilMajor: 'ZxOoQ4cHfJXXbP9F',
};

function item(id: string, name: string, extra: Partial<EquippedItem> = {}): EquippedItem {
    return { id, name, bulk: 0, ...extra };
}

function withItems(...items: EquippedItem[]): Character {
    return { ...createEmptyCharacter(), level: 8, equipment: items };
}

/** La Bacchetta del Burattino di Cenere in mano a chi ne ha l'incantesimo nella lista */
const withAshWand = (): Character => recalculateCharacter(initializeSpellcastingForClass({ ...withItems(item(ITEM_IDS.ashWand, 'Wand of the Ash Puppet')), classId: getClassIdByName('Wizard')! }));

const HOSTS = ['Leather Armor', 'Longsword', 'Shortbow'] as const;
/** Il sigillo applicato a un'armatura indossata o a un'arma impugnata, su un incantatore (i cuori incantati lo richiedono) */
function affixed(id: string, name: string, host: typeof HOSTS[number]): Character {
    const found = [...getArmor(), ...getWeapons()].find(i => i.name === host)!;
    const hostItem = item(found.id, host, { instanceId: 'host', ...(host === 'Leather Armor' ? {} : { wielded: { hands: 1 } }) });
    const character = { ...withItems(hostItem, item(id, name, { instanceId: 'sigil', affixedTo: 'host' })), classId: getClassIdByName('Druid')! };
    return host === 'Leather Armor' ? { ...character, equippedArmor: found.id, equippedArmorInstanceId: 'host' } : character;
}

const familiar = (): Pet => ({
    id: 'fam1', name: 'Mimì', type: 'familiar',
    data: { abilities: [], selectedAbilities: [], masterAbilitiesCount: 2, familiarAbilitiesCount: 2 },
});

function withFearsome(level: number, featId: string = FEARSOME_FAMILIAR_ID.slug, featLevel = 6): Character {
    return {
        ...createEmptyCharacter(), level,
        feats: [{ featId, level: featLevel, source: 'class' as const }],
        pets: [familiar()],
    };
}

describe('fonti-oggetto (E5 punto 1)', () => {
    it('Viper Arrow: la fonte offre solo la Viper e non e\' un incantesimo sostenuto', () => {
        const sources = getSummonItemSources(withItems(item(ITEM_IDS.viperArrow, 'Viper Arrow', { quantity: 3 })));
        expect(sources).toHaveLength(1);
        const [source] = sources;
        expect(source.kind).toBe('item');
        expect(source.creatures?.map(c => c.creatureId)).toEqual(['viper']);
        expect(source.requiresSustain).toBe(false);
        expect(source.durationRounds).toBe(10);
        expect(source.castRank).toBe(0);
        expect(getSourceCandidates(source, index).map(e => e.name)).toEqual(['Viper']);
    });

    it('Wand of the Ash Puppet: Sulfur Zombie, minion di 1 minuto senza Sostenere, la bacchetta non si consuma', () => {
        const [source] = getSummonItemSources(withAshWand());
        expect(getSourceCandidates(source, index).map(e => e.name)).toEqual(['Sulfur Zombie']);
        expect(source.requiresSustain).toBe(false);
        expect(source.consumes).toBeUndefined();
    });

    it('Beastmaster\'s Sigil applicato: il solo animale dell\'ospite (armatura/mischia/distanza), con il rango della versione', () => {
        const names = (id: string, name: string) => HOSTS.map(host => {
            const [source] = getSummonItemSources(affixed(id, name, host));
            return [source.castRank, source.requiresSustain, getSourceCandidates(source, index).map(e => e.name)];
        });
        expect(names(ITEM_IDS.sigil, "Beastmaster's Sigil")).toEqual([[2, true, ['Hunting Spider']], [2, true, ['Wolf']], [2, true, ['Vampire Bat Swarm']]]);
        expect(names(ITEM_IDS.sigilGreater, "Beastmaster's Sigil (Greater)")).toEqual([[3, true, ['Giant Monitor Lizard']], [3, true, ['Boar']], [3, true, ['Giant Bat']]]);
        expect(names(ITEM_IDS.sigilMajor, "Beastmaster's Sigil (Major)")).toEqual([[4, true, ['Giant Scorpion']], [4, true, ['Dire Wolf']], [4, true, ['Fen Mosquito Swarm']]]);
    });

    it('un sigillo non applicato, o su un\'arma non impugnata, non evoca niente', () => {
        const loose = withItems(item(ITEM_IDS.sigil, "Beastmaster's Sigil"));
        expect(getSummonItemSources(loose)).toEqual([]);
        const idle = affixed(ITEM_IDS.sigil, "Beastmaster's Sigil", 'Longsword');
        expect(getSummonItemSources({ ...idle, equipment: idle.equipment.map(e => (e.name === 'Longsword' ? { ...e, wielded: undefined } : e)) })).toEqual([]);
    });

    it('i livelli delle creature fisse stanno nel massimo del rango del Summon Animal del sigillo', () => {
        // Sigil rango 2 -> max 1, Greater rango 3 -> 2, Major rango 4 -> 3
        const maxByRank: Record<number, number> = { 2: 1, 3: 2, 4: 3 };
        for (const [id, name] of [[ITEM_IDS.sigil, 'a'], [ITEM_IDS.sigilGreater, 'b'], [ITEM_IDS.sigilMajor, 'c']] as const) {
            for (const host of HOSTS) {
                const [source] = getSummonItemSources(affixed(id, name, host));
                for (const entry of getSourceCandidates(source, index)) expect(entry.level).toBeLessThanOrEqual(maxByRank[source.castRank]);
            }
        }
    });

    it('le creature del sigillo sono quelle che la riga del cuore incantato dichiara', () => {
        for (const [id, name] of [[ITEM_IDS.sigil, 'a'], [ITEM_IDS.sigilGreater, 'b'], [ITEM_IDS.sigilMajor, 'c']] as const) {
            const declared = getSpellGrantingItem(id)!.choices[0].summonByHost!.creatures;
            const offered = HOSTS.map(host => getSourceCandidates(getSummonItemSources(affixed(id, name, host))[0], index)[0].name);
            expect(offered).toEqual([declared.armor, declared.melee, declared.ranged]);
        }
    });

    it('Sacco di Gatti: l\'elenco offre solo il leopardo, e non un Evoca Animale libero', () => {
        const character = withItems(item('kJSB09q2KTAcWZy9', 'Bag of Cats', { instanceId: 'bag' }));
        const [source] = getSummonItemSources(character);
        expect([source.castRank, source.requiresSustain, getSourceCandidates(source, index).map(e => e.name)]).toEqual([3, true, ['Leopard']]);
        expect(getSummonSpellSources(character)).toEqual([]);
    });

    it('The Hollow Star: aberrazioni comuni fino al 3° livello, non animali', () => {
        const character = withItems(item('MPwrN4KBPycME0tl', 'The Hollow Star'));
        const [source] = getSummonItemSources(character);
        const offered = getSourceCandidates(source, index);
        expect(offered.map(e => e.name)).toContain('Choker');
        expect(offered.every(e => e.level <= 3 && e.traits.includes('aberration'))).toBe(true);
        expect(offered.map(e => e.name)).not.toContain('Leopard');
        expect(getSummonSpellSources(character)).toEqual([]);
    });

    it('Artiglio di Wyrm: solo draghi metallici fino al livello del rango, mai un Evoca Drago libero', () => {
        const greater = affixed('lSpoAPC5VeGcSoDG', 'Wyrm Claw (Greater)', 'Longsword');
        const [source] = getSummonItemSources(greater);
        expect([source.castRank, source.requiresSustain, getSourceCandidates(source, index).map(e => [e.id, e.level])]).toEqual([7, true, [
            ['brass-dragon-young', 7], ['brass-dragon-young-spellcaster', 7], ['copper-dragon-young', 8], ['copper-dragon-young-spellcaster', 8],
            ['bronze-dragon-young', 9], ['bronze-dragon-young-spellcaster', 9],
        ]]);
        expect(getSummonSpellSources(greater).filter(s => s.slug === 'summon-dragon')).toEqual([]);
        // rank 5 allows creatures up to level 5, and the lowest metallic dragon is level 7
        const base = affixed('r81OfbBRPTXi0Fwd', 'Wyrm Claw', 'Longsword');
        const [empty] = getSummonItemSources(base);
        expect([empty.castRank, getSourceCandidates(empty, index), empty.noteKeys]).toEqual([5, [], ['summonSource.note.wyrmClawLow']]);
        expect(getSummonSpellSources(base).filter(s => s.slug === 'summon-dragon')).toEqual([]);
    });

    it('Frammenti Elementali di due elementi: l\'elenco chiede l\'uno o l\'altro, non uno qualsiasi', () => {
        const fragment = (element: string) => item(getGear().find(i => i.name === 'Elemental Fragment')!.id, 'Elemental Fragment', { instanceId: element, spellGrant: { selectedChoice: element } as EquippedItem['spellGrant'] });
        // Sono consumabili: fonti a sé, che l'evocazione consuma, mai un incantesimo libero
        const character = withItems(fragment('air'), fragment('fire'));
        expect(getSummonItemSources(character).map(s => [s.spell?.slug, s.spell?.element, s.consumes?.instanceId])).toEqual([['summon-elemental', 'air', 'air'], ['summon-elemental', 'fire', 'fire']]);
        expect(getSummonSpellSources(character)).toEqual([]);
    });

    it('Artifex Telluria: solo elementali di terra', () => {
        const artifex = getGear().find(i => i.name === 'Artifex Telluria (Lesser)')!;
        expect(getSummonSpellSources(withItems(item(artifex.id, artifex.name))).map(s => [s.slug, s.element, s.ranks])).toEqual([['summon-elemental', 'earth', [7]]]);
    });

    it('riconosce anche lo slug nell\'id e ignora gli oggetti senza evocazione e quelli personalizzati', () => {
        const character = withItems(item('viper-arrow', 'Viper Arrow'), item('custom-abc', 'Viper Arrow'), item('altro', 'Rope'));
        expect(getSummonItemSources(character)).toHaveLength(1);
    });

    it('una voce per ogni oggetto in inventario (due frecce = due fonti con chiavi diverse)', () => {
        const character = withItems(
            item(ITEM_IDS.viperArrow, 'Viper Arrow', { instanceId: 'a' }), item(ITEM_IDS.viperArrow, 'Viper Arrow', { instanceId: 'b' }),
        );
        const keys = getSummonItemSources(character).map(s => s.key);
        expect(new Set(keys).size).toBe(2);
    });

    it('evocare dalla Viper Arrow: Pet `summon` con la Viper (livello -1), non sostenuta, 10 round, e una freccia consumata', async () => {
        const character = withItems(item(ITEM_IDS.viperArrow, 'Viper Arrow', { quantity: 3 }));
        const [source] = getExtraSummonSources(character);
        const [entry] = getSourceCandidates(source, index);
        const next = await summonCharacterFromChoice(character, { entry, slug: source.sourceId, spellName: source.name, rank: source.castRank, source });
        const pet = next.pets![0];
        expect(pet.type).toBe('summon');
        if (pet.type !== 'summon') return;
        const data = pet.data as import('../types/character').SummonData;
        expect(data.creatureId).toBe('viper');
        expect(data.statblock.level).toBe(-1);
        expect(data.sourceKind).toBe('item');
        expect(data.sourceId).toBe('viper-arrow');
        expect(data.castRank).toBe(0);
        expect(data.requiresSustain).toBe(false);
        expect(data.roundsRemaining).toBe(10);
        expect(next.equipment[0].quantity).toBe(2);
        expect(character.equipment[0].quantity).toBe(3);
    });

    it('l\'ultima Viper Arrow si toglie dall\'inventario; la bacchetta e il sigillo restano', async () => {
        const arrow = withItems(item(ITEM_IDS.viperArrow, 'Viper Arrow'), item('x', 'Rope'));
        const [arrowSource] = getExtraSummonSources(arrow);
        expect(consumeSummonSourceItem(arrow, arrowSource).equipment.map(e => e.id)).toEqual(['x']);
        const wand = withAshWand();
        const [wandSource] = getExtraSummonSources(wand);
        expect(consumeSummonSourceItem(wand, wandSource)).toBe(wand);
    });

    it('la scelta del sigillo da livello e rango giusti (Giant Monitor Lizard dal Greater)', async () => {
        const character = affixed(ITEM_IDS.sigilGreater, "Beastmaster's Sigil (Greater)", 'Leather Armor');
        const [source] = getExtraSummonSources(character);
        const entry = getSourceCandidates(source, index).find(e => e.name === 'Giant Monitor Lizard')!;
        const next = await summonCharacterFromChoice(character, { entry, slug: source.sourceId, spellName: source.name, rank: source.castRank, source });
        const data = next.pets![0].data as import('../types/character').SummonData;
        expect(data.statblock.level).toBe(2);
        expect(data.castRank).toBe(3);
        expect(data.requiresSustain).toBe(true);
        expect(next.equipment).toHaveLength(2);
    });
});

describe('Fearsome Familiar (E5 punto 2)', () => {
    it('livello massimo = livello del PG - 4', () => {
        expect(fearsomeFamiliarMaxLevel(8)).toBe(4);
        expect(fearsomeFamiliarMaxLevel(6)).toBe(2);
        expect(fearsomeFamiliarMaxLevel(20)).toBe(16);
    });

    it('PG livello 8: ammessi gli elementali comuni di livello 4, non di livello 5', () => {
        const list = filterFearsomeFamiliarCandidates(index, 8);
        expect(list.length).toBeGreaterThan(0);
        expect(Math.max(...list.map(e => e.level))).toBe(4);
        expect(list.some(e => e.level === 4)).toBe(true);
        expect(list.some(e => e.level >= 5)).toBe(false);
        for (const entry of list) {
            expect(entry.traits).toContain('elemental');
            expect(entry.rarity).toBe('common');
            expect(/^(weak|elite)\s/i.test(entry.name)).toBe(false);
        }
        // a livello 9 compaiono quelli di livello 5
        expect(filterFearsomeFamiliarCandidates(index, 9).some(e => e.level === 5)).toBe(true);
    });

    it('la fonte c\'e\' solo con il talento al livello del PG; accetta lo slug e il rawId', () => {
        expect(getFearsomeFamiliarSource(withFearsome(8))).toBeDefined();
        expect(getFearsomeFamiliarSource(withFearsome(8, FEARSOME_FAMILIAR_ID.rawId))).toBeDefined();
        // talento preso al livello 6, PG di livello 5: effetti ignorati (builder)
        expect(getFearsomeFamiliarSource(withFearsome(5))).toBeUndefined();
        expect(getFearsomeFamiliarSource({ ...createEmptyCharacter(), level: 8 })).toBeUndefined();
        expect(getExtraSummonSources(withFearsome(8))).toHaveLength(1);
    });

    it('il rawId del talento nei dati e\' quello atteso', () => {
        const feat = getFeats().find(f => f.id === FEARSOME_FAMILIAR_ID.slug);
        expect(feat?.rawId ?? feat?.id).toBeTruthy();
        expect(feat?.rawId).toBe(FEARSOME_FAMILIAR_ID.rawId);
    });

    it('la fonte e\' sostenuta per 1 minuto, senza rango, con l\'avviso del limite giornaliero e senza consumare oggetti', () => {
        const source = getFearsomeFamiliarSource(withFearsome(8))!;
        expect(source.kind).toBe('feat');
        expect(source.requiresSustain).toBe(true);
        expect(source.durationRounds).toBe(10);
        expect(source.castRank).toBe(0);
        expect(source.maxLevel).toBe(4);
        expect(source.hidesFamiliar).toBe(true);
        expect(source.noteKeys).toContain('summonSource.note.fearsomeFamiliar');
        expect(source.consumes).toBeUndefined();
        expect(getSourceCandidates(source, index)).toEqual(filterFearsomeFamiliarCandidates(index, 8));
    });

    it('con l\'evocazione attiva il famiglio e\' nascosto; congedandola torna', async () => {
        const character = withFearsome(8);
        expect(isFamiliarHiddenBySummon(character)).toBe(false);
        expect(getVisiblePets(character).map(p => p.id)).toEqual(['fam1']);

        const source = getFearsomeFamiliarSource(character)!;
        const entry = getSourceCandidates(source, index)[0];
        const next = await summonCharacterFromChoice(character, { entry, slug: source.sourceId, spellName: source.name, rank: source.castRank, source });
        const summon = next.pets!.find(p => p.type === 'summon')!;
        expect(summon.data).toMatchObject({ sourceKind: 'feat', sourceId: FEARSOME_FAMILIAR_ID.slug });
        expect(isFamiliarHiddenBySummon(next)).toBe(true);
        expect(getVisiblePets(next)).toEqual([]);
        // il famiglio resta nell'elenco dei Pet (nessuna cancellazione): e' solo nascosto
        expect(next.pets!.some(p => p.type === 'familiar')).toBe(true);

        const back = removeSummon(next, summon.id);
        expect(isFamiliarHiddenBySummon(back)).toBe(false);
        expect(getVisiblePets(back).map(p => p.id)).toEqual(['fam1']);
    });

    it('a evocazione finita (0 PF, scaduta, non sostenuta) il famiglio riappare senza congedo', async () => {
        const character = withFearsome(8);
        const source = getFearsomeFamiliarSource(character)!;
        const entry = getSourceCandidates(source, index)[0];
        const next = await summonCharacterFromChoice(character, { entry, slug: source.sourceId, spellName: source.name, rank: source.castRank, source });
        const summon = next.pets!.find(p => p.type === 'summon')! as SummonPet;
        expect(isFamiliarHiddenBySummon(next)).toBe(true);

        const withSummon = (data: Partial<SummonPet['data']>): Character => ({
            ...next, pets: next.pets!.map(p => (p.id === summon.id ? { ...summon, data: { ...summon.data, ...data } } : p)),
        });
        const banished = withSummon({ hp: { current: 0, max: summon.data.hp.max } });
        expect(isFamiliarHiddenBySummon(banished)).toBe(false);
        expect(getVisiblePets(banished).map(p => p.id)).toEqual(['fam1']);
        expect(isFamiliarHiddenBySummon(withSummon({ roundsRemaining: 0 }))).toBe(false);
        expect(isFamiliarHiddenBySummon(withSummon({ lapsed: true }))).toBe(false);
    });

    it('un\'evocazione da un altro incantesimo non nasconde il famiglio', () => {
        const character = withFearsome(8);
        const other = createSummonedPet({ ...createGMMonster(), id: 'db:giant-rat', name: 'Giant Rat', level: -1, hp: 5, ac: 15, traits: 'animal' }, { creatureId: 'giant-rat', sourceKind: 'spell', sourceId: 'summon-animal', castRank: 1 });
        const next = addSummon(character, other);
        expect(isFamiliarHiddenBySummon(next)).toBe(false);
        expect(getVisiblePets(next).map(p => p.id)).toEqual(['fam1']);
    });
});
