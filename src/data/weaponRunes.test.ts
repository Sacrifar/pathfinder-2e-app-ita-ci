import { describe, it, expect } from 'vitest';
import { PROPERTY_RUNES, getPropertyRunePrice } from './weaponRunes';
import { parseNamedLoresFromDescription, getBackgrounds, getGear } from './pf2e-loader';

describe('completed weapon property rune catalog', () => {
    const ids = ['animated', 'bloodthirsty', 'crushing', 'crushingGreater', 'cunning', 'deflecting',
        'extending', 'extendingGreater', 'fanged', 'fangedGreater', 'fangedMajor', 'flurrying', 'hooked',
        'rooting', 'rootingGreater', 'rootingMajor', 'rootingTrue', 'shifting', 'shockwave', 'spellReservoir',
        'swarming', 'vitalizingGreater', 'bolkasBlessing', 'bolkasBlessingGreater', 'kolssOath', 'kolssOathGreater',
        'truddsStrength', 'truddsStrengthGreater', 'bloodbane', 'bloodbaneGreater', 'kinWarding', 'serrating'];

    it.each(ids)('%s has source metadata, English text and an Italian translation, without adding effects', id => {
        const rune = PROPERTY_RUNES[id];
        expect(rune, id).toBeDefined();
        const sourceName = rune.name.replace(/^(Greater|Major|True|Lesser|Moderate) (.*)$/, '$2 ($1)');
        const source = getGear().find(g => g.name === sourceName)!;
        expect(source, sourceName).toBeDefined();
        expect(rune).toMatchObject({ id, level: source.level, price: source.priceGp, rarity: source.rarity, traits: source.traits });
        expect(rune.nameIt).toBeTruthy();
        expect(rune.description).toBeTruthy();
        expect(rune.descriptionIt).toBeTruthy();
        expect(rune.description).not.toMatch(/<[^>]*>|@UUID|@Damage|@Check|\[\[/);
        expect(rune.damage).toBeUndefined();
    });

    it.each([
        ['dancing', 'animated'], ['spellStoring', 'spellReservoir'], ['disrupting', 'vitalizing'],
        ['disruptingGreater', 'vitalizingGreater'], ['greaterDisrupting', 'vitalizingGreater'], ['speed', 'quickstrike'],
    ])('keeps saved %s IDs as aliases of %s without duplicate catalog entries', (legacy, current) => {
        expect(PROPERTY_RUNES[legacy]).toBe(PROPERTY_RUNES[current]);
        expect(getPropertyRunePrice(legacy)).toBe(PROPERTY_RUNES[current].price);
        expect(Object.keys(PROPERTY_RUNES)).not.toContain(legacy);
    });
});

describe('weapon property runes (Remaster damage)', () => {
    it('lesser and greater versions deal the same extra die', () => {
        for (const id of ['frost', 'flaming', 'shock', 'corrosive', 'thundering', 'impactful'] as const) {
            expect(PROPERTY_RUNES[id].damage?.dice, id).toBe('1d6');
        }
        for (const id of ['frostGreater', 'flamingGreater', 'shockGreater', 'corrosiveGreater', 'thunderingGreater', 'impactfulGreater'] as const) {
            expect(PROPERTY_RUNES[id].damage?.dice, id).toBe('1d6');
        }
        expect(PROPERTY_RUNES.impactful.damage?.type).toBe('force');
        expect(PROPERTY_RUNES.holy.damage?.dice).toBe('1d4');
        expect(PROPERTY_RUNES.grievous.damage).toBeUndefined();
    });
});

describe('weapon property runes from the pf2e data', () => {
    const ids = ['authorized', 'underwater', 'bane', 'energyVulnerability', 'energyVulnerabilityGreater', 'merciful', 'earthbinding', 'fearsome', 'fearsomeGreater', 'pacifying', 'vitalizing', 'demolishing', 'energizing', 'flickering', 'hauling', 'haulingGreater', 'calledLastwall', 'conducting', 'deathdrinking', 'decaying', 'decayingGreater', 'giantKilling', 'giantKillingGreater', 'ashen', 'ashenGreater', 'coating', 'nightmare', 'hopeful', 'brilliant', 'brilliantGreater', 'ancestralEchoing', 'quickstrike', 'impossible', 'anchoringGreater'];
    it('are defined with level, price and Italian text', () => {
        for (const id of ids) {
            const r = PROPERTY_RUNES[id];
            expect(r, id).toBeDefined();
            expect(r.id).toBe(id);
            expect(r.level, id).toBeGreaterThan(0);
            expect(r.price, id).toBeGreaterThan(0);
            expect(r.nameIt, id).toBeTruthy();
            expect(r.descriptionIt, id).toBeTruthy();
        }
    });
    it('extra damage matches the rune text', () => {
        expect(PROPERTY_RUNES.bane.damage?.dice).toBe('1d6');
        expect(PROPERTY_RUNES.decaying.damage).toMatchObject({ type: 'void', dice: '1d4' });
        expect(PROPERTY_RUNES.giantKillingGreater.damage?.dice).toBe('2d6');
        expect(PROPERTY_RUNES.brilliant.damage).toMatchObject({ type: 'fire', dice: '1d4' });
        expect(PROPERTY_RUNES.ashenGreater.damage).toMatchObject({ type: 'fire', dice: '1d8', persistent: true });
        expect(PROPERTY_RUNES.fearsome.damage).toBeUndefined();
    });
});

describe('background Lore named only in the description', () => {
    it('parses named alternatives and ignores free picks', () => {
        expect(parseNamedLoresFromDescription("<p>You're trained in the Intimidation skill and the Legal Lore or Warfare Lore skill.</p>")).toEqual(['Legal Lore', 'Warfare Lore']);
        expect(parseNamedLoresFromDescription("<p>You're trained in the Society skill and the Lore skill for the city.</p>")).toEqual([]);
        expect(parseNamedLoresFromDescription("<p>You're trained in a Lore skill of your choice (such as Plains Lore).</p>")).toEqual([]);
        expect(parseNamedLoresFromDescription("<p>You're trained in the Intimidation skill and either Legal Lore or the Lore skill for your home settlement.</p>")).toEqual([]);
    });
    it('Guard offers Legal or Warfare Lore', () => {
        const guard = getBackgrounds().find(b => b.name === 'Guard')!;
        expect(guard.loreOptions).toEqual(['Legal Lore', 'Warfare Lore']);
        const squire = getBackgrounds().find(b => b.name === 'Squire')!;
        expect(squire.loreOptions).toEqual(['Heraldry Lore', 'Warfare Lore']);
    });
});
