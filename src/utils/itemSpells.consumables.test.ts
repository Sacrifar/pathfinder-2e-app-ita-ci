/** Consumabili che lanciano un incantesimo (itemSpells/consumables.ts): le righe, il consumo, i numeri stampati e gli esclusi */
import { beforeAll, describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type EquippedItem } from '../types/character';
import { getGear, getSpellById, getWeapons } from '../data/pf2e-loader';
import { getSpellGrantingItem } from '../data/spellGrantingItems';
import { summonCharacterFromChoice } from '../components/desktop/summonPickerLogic';
import { filterSummonCandidates } from './summonRules';
import { getSummonRuleForSpell } from './summonSpellTable';
import { getSummons } from './summonedCreatures';
import { loadContentTranslations } from '../data/i18n';
import { getCreatureIndex } from '../data/creatureIndex';
import { parseItemActivations } from './itemActivations';
import { getItemFormGrants } from './itemBattleForms';
import { getItemGrantedSpellEntries, spendItemGrantedSpell } from './itemGrantedSpellList';
import { getItemRowStats } from './spellPanelStats';
import { consumeSummonSourceItem, getSourceCandidates, getSummonItemSources, getSummonSourceNameIt, getSummonSpellSources } from './summonSources';

const catalog = () => [...getGear(), ...getWeapons()];
const entry = (name: string, extra: Partial<EquippedItem> = {}): EquippedItem => {
    const found = catalog().find(i => i.name === name);
    if (!found) throw new Error(`oggetto mancante: ${name}`);
    return { id: found.id, instanceId: `i-${name}`, name, bulk: 0, quantity: 1, ...extra } as EquippedItem;
};
const carrying = (...equipment: EquippedItem[]): Character => ({ ...createEmptyCharacter(), level: 20, equipment } as Character);
const rows = (c: Character) => getItemGrantedSpellEntries(c).map(e => [getSpellById(e.spellId)!.name, e.rank, e.castsLeft]);

beforeAll(async () => { await loadContentTranslations(); }, 90_000);

describe('oggetti monouso: righe e consumo', () => {
    it('ogni riga ha il rango della description e tante copie quante la pila', () => {
        expect(rows(carrying(entry('Invisibility Potion', { quantity: 3 })))).toEqual([['Invisibility', 2, 3]]);
        expect(rows(carrying(entry('Dust of Disappearance')))).toEqual([['Invisibility', 4, 1]]);
        expect(rows(carrying(entry('Anointing Oil (Greater)')))).toEqual([['Peaceful Rest', 5, 1]]);
        expect(rows(carrying(entry('Bonmuan Swapping Stone (Lesser)')))).toEqual([['Translocate', 4, 1]]);
        expect(rows(carrying(entry('Psyche Salts (Greater)')))).toEqual([['Clear Mind', 8, 1]]);
        expect(rows(carrying(entry('Roaring Potion (Moderate)')))).toEqual([['Bullhorn', 5, 1]]);
        expect(rows(carrying(entry('Shrinking Potion (Greater)')))).toEqual([['Shrink', 4, 1]]);
    });

    it('usarla ne toglie una; l\'ultima lascia l\'inventario', () => {
        let c = carrying(entry('Potion of Quickness', { quantity: 2 }));
        const [row] = getItemGrantedSpellEntries(c);
        c = spendItemGrantedSpell(c, row.castItemKey!, row.spellId);
        expect(c.equipment[0].quantity).toBe(1);
        c = spendItemGrantedSpell(c, row.castItemKey!, row.spellId);
        expect(c.equipment).toEqual([]);
    });

    it('la CD è quella stampata sull\'oggetto', () => {
        const c = carrying(entry('Stone Bullet'), entry('Trident of Lightning'), entry('Fairy Bullet'));
        expect(getItemGrantedSpellEntries(c).map(e => getItemRowStats(c, e.itemId, e.spellId)?.dc)).toEqual([34, 25, 23]);
    });

    it('il Seme Antico e la Brace della Fenice restano nell\'inventario', () => {
        let c = carrying(entry('Elder Seed'), entry('Phoenix Cinder'));
        expect(rows(c)).toEqual([['Enlarge', 2, 1], ['Speak with Animals', 2, 1], ['Speak with Plants', 3, 1], ['Web', 2, 1], ['Ignition', 0, 999]]);
        const [enlarge] = getItemGrantedSpellEntries(c);
        c = spendItemGrantedSpell(c, enlarge.castItemKey!, enlarge.spellId);
        expect(c.equipment).toHaveLength(2);
        expect(rows(c)[0]).toEqual(['Enlarge', 2, 0]);
    });

    it('un salvataggio con la scelta svuotata non fa sparire la riga di un oggetto con un solo incantesimo', () => {
        const emptied = entry('Invisibility Potion', { spellGrant: { selectedChoice: '' } as EquippedItem['spellGrant'] });
        expect(rows(carrying(emptied))).toEqual([['Invisibility', 2, 1]]);
    });

    it('gli esclusi non danno righe', () => {
        expect(rows(carrying(entry('Frozen Lava'), entry('Void Fragment'), entry('Rose of Loves Lost'), entry('Bargainer\'s Instrument')))).toEqual([]);
    });

    it('la Lava Congelata tira i suoi dadi dalle attivazioni dell\'oggetto', () => {
        const damage = (name: string) => parseItemActivations(catalog().find(i => i.name === name)!.rawDescription)
            .flatMap(a => a.damages.map(d => `${d.formula} ${d.type}`));
        expect(damage('Frozen Lava')).toEqual(['5d6 fire']);
        expect(damage('Frozen Lava of Barrowsiege')).toEqual(['19d6 fire']);
    });
});

describe('Frammenti Elementali di due elementi', () => {
    const fragment = (element: string) => entry('Elemental Fragment', { instanceId: element, spellGrant: { selectedChoice: element } as EquippedItem['spellGrant'] });

    it('due righe di Forma Elementale e due di Evoca Elementale, ognuna con il suo elemento nel nome', () => {
        const c = carrying(fragment('air'), fragment('fire'));
        expect(getItemGrantedSpellEntries(c).map(e => [e.itemName, getSpellById(e.spellId)!.name, e.itemNameIt])).toEqual([
            ['Elemental Fragment (Air)', 'Elemental Form', 'Frammento Elementale (Aria)'],
            ['Elemental Fragment (Air)', 'Summon Elemental', 'Frammento Elementale (Aria)'],
            ['Elemental Fragment (Fire)', 'Elemental Form', 'Frammento Elementale (Fuoco)'],
            ['Elemental Fragment (Fire)', 'Summon Elemental', 'Frammento Elementale (Fuoco)'],
        ]);
        expect(getItemFormGrants(c).map(g => [g.itemNameIt, g.choices?.spellEffectElementalForm])).toEqual([
            ['Frammento Elementale (Aria)', ['air']], ['Frammento Elementale (Fuoco)', ['fire']],
        ]);
    });

    it('usare la forma di uno consuma quello, non l\'altro', () => {
        const c = carrying(fragment('air'), fragment('fire'));
        const fire = getItemGrantedSpellEntries(c).find(e => e.itemName.endsWith('(Fire)'))!;
        expect(spendItemGrantedSpell(c, fire.castItemKey!, fire.spellId).equipment.map(e => e.instanceId)).toEqual(['air']);
    });

    it('due dello stesso elemento restano una riga per incantesimo', () => {
        const c = carrying(fragment('air'), { ...fragment('air'), instanceId: 'air-2' });
        expect(getItemGrantedSpellEntries(c)).toHaveLength(2);
    });
});

// «Usa e consuma» sulla riga toglieva l'oggetto, e il selettore non lo offriva più: il consumo avviene aggiungendo la creatura
describe('oggetti monouso che evocano: si usano dal selettore', () => {
    const fragment = (element: string) => entry('Elemental Fragment', { instanceId: element, spellGrant: { selectedChoice: element } as EquippedItem['spellGrant'] });
    const summonRows = (c: Character) => getItemGrantedSpellEntries(c).filter(e => getSummonRuleForSpell(getSpellById(e.spellId)!));

    it('tutti gli oggetti monouso con un incantesimo di evocazione: riga senza consumo, una fonte che consuma, nessun incantesimo libero', () => {
        const found: string[] = [];
        for (const item of catalog()) {
            const def = getSpellGrantingItem(item.id);
            if (!def?.consumed) continue;
            const choice = def.choices.find(c => [c.spellId, ...(c.extraSpellIds ?? [])].some(id => id && getSummonRuleForSpell(getSpellById(id)!)));
            if (!choice) continue;
            found.push(item.name);
            const c = carrying(entry(item.name, { spellGrant: { selectedChoice: choice.value } as EquippedItem['spellGrant'] }));
            expect(summonRows(c).map(e => e.useFromSummonPicker), item.name).toEqual([true]);
            expect(getSummonSpellSources(c), item.name).toEqual([]);
            const sources = getSummonItemSources(c);
            expect(sources.map(s => !!s.consumes), item.name).toEqual([true]);
            expect(consumeSummonSourceItem(c, sources[0]).equipment, item.name).toEqual([]);
        }
        expect(found.sort()).toEqual([
            'Elemental Fragment', 'Elemental Fragment (Greater)', 'Elemental Fragment (Major)', 'Elemental Gem',
            'Spirit Bulb', 'Spirit Bulb (Greater)', 'Spirit Bulb (Major)',
        ]);
    });

    it('due Frammenti: due fonti con il loro nome, e le creature dell\'incantesimo di quell\'elemento', async () => {
        const c = carrying(fragment('water'), fragment('fire'));
        const sources = getSummonItemSources(c);
        expect(sources.map(s => [s.name, getSummonSourceNameIt(s)])).toEqual([
            ['Elemental Fragment (Water)', 'Frammento Elementale (Acqua)'], ['Elemental Fragment (Fire)', 'Frammento Elementale (Fuoco)'],
        ]);
        const index = await getCreatureIndex();
        const fire = getSourceCandidates(sources[1], index);
        expect(fire.length).toBeGreaterThan(0);
        expect(fire).toEqual(filterSummonCandidates(index, 'summon-elemental', 5, { element: 'fire' }));
    });

    it('aggiungere la creatura toglie quel Frammento, non l\'altro, e la creatura è quella dell\'incantesimo', async () => {
        const c = carrying(fragment('water'), fragment('fire'));
        const source = getSummonItemSources(c)[1];
        const [creature] = getSourceCandidates(source, await getCreatureIndex());
        const markup = await summonCharacterFromChoice(c, { entry: creature, slug: source.spell!.slug, spellName: source.spell!.name, rank: source.castRank, source });
        expect(markup.equipment.map(e => e.instanceId)).toEqual(['water']);
        expect(getSummons(markup).map(p => [p.data.sourceKind, p.data.sourceId, p.data.sourceName, p.data.castRank, p.data.requiresSustain]))
            .toEqual([['spell', 'summon-elemental', 'Summon Elemental', 5, true]]);
    });
});

describe('Gemma Elementale', () => {
    it('la riga manda alle evocazioni, e la fonte offre i quattro elementali, non l\'incantesimo libero', async () => {
        const c = carrying(entry('Elemental Gem', { quantity: 2 }));
        const [row] = getItemGrantedSpellEntries(c);
        expect(row.useFromSummonPicker).toBe(true);
        expect(getSummonSpellSources(c)).toEqual([]);
        const [source] = getSummonItemSources(c);
        expect([source.sourceId, source.castRank, source.requiresSustain, source.durationRounds]).toEqual(['elemental-gem', 5, true, 10]);
        expect(getSourceCandidates(source, await getCreatureIndex()).map(x => x.name)).toEqual(['Living Whirlwind', 'Living Landslide', 'Living Wildfire', 'Living Waterfall']);
        expect(consumeSummonSourceItem(c, source).equipment[0].quantity).toBe(1);
    });
});
