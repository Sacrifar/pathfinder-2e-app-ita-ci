import { describe, expect, it } from 'vitest';
import { ARMOR_PROPERTY_RUNES } from './armorRunes';
import { getGear } from './pf2e-loader';

const completedArmorRuneIds = ['advancing', 'advancingGreater', 'aimAiding', 'antimagic', 'assisting', 'bitter',
    'cavernsHeart', 'convincing', 'convincingGreater', 'convincingMajor', 'deathless', 'dreadGreater', 'dreadLesser',
    'dreadModerate', 'energyAbsorbing', 'energyAbsorbingGreater', 'energyResistant', 'energyResistantGreater',
    'ethereal', 'immovable', 'implacable', 'magnetizing', 'malleable', 'misleading', 'mobile', 'moonweave',
    'moonweaveGreater', 'moonweaveMajor', 'portable', 'quenchingTrue', 'raiment', 'safeguarding', 'selfSealing',
    'sidestepping', 'sizeChanging', 'spellwatch', 'stanchingMajor', 'stanchingTrue', 'sunweave', 'sunweaveGreater',
    'sunweaveMajor', 'swallowSpike', 'swallowSpikeGreater', 'swallowSpikeMajor', 'unnerving', 'rockBraced', 'sinisterKnight'];

describe('completed armor property rune catalog', () => {
    it.each(completedArmorRuneIds)('%s has source metadata and EN/IT text without adding mechanical effects', id => {
        const rune = ARMOR_PROPERTY_RUNES[id];
        expect(rune, id).toBeDefined();
        const sourceName = rune.name.replace(/^(Greater|Major|True|Lesser|Moderate) (.*)$/, '$2 ($1)');
        const source = getGear().find(g => g.name === sourceName)!;
        expect(source, sourceName).toBeDefined();
        expect(rune).toMatchObject({ id, level: source.level, price: source.priceGp, rarity: source.rarity, traits: source.traits });
        expect(rune.nameIt).toBeTruthy();
        expect(rune.description).toBeTruthy();
        expect(rune.descriptionIt).toBeTruthy();
        expect(rune.description).not.toMatch(/<[^>]*>|@UUID|@Damage|@Check|\[\[/);
        expect(rune.resistances).toBeUndefined();
    });

    it('retains energy choice in the text without assigning a guessed resistance', () => {
        for (const id of ['energyResistant', 'energyResistantGreater', 'energyAbsorbing', 'energyAbsorbingGreater']) {
            expect(ARMOR_PROPERTY_RUNES[id].description).toContain('The crafter chooses the damage type');
            expect(ARMOR_PROPERTY_RUNES[id].resistances).toBeUndefined();
        }
        expect(ARMOR_PROPERTY_RUNES.swallowSpike.descriptionIt).toContain('2d6 danni perforanti');
    });
});
