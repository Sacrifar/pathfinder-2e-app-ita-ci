import { describe, it, expect } from 'vitest';
import { createEmptyCharacter, migrateCharacter } from '../types';
import { armorRuneRules } from '../data/armorRuneEffects';
import { localizeSourceByKind } from './sourceNameLabel';
import { getBulkStatus } from './encumbrance';
import type { Character, CharacterFeat, EquippedItem } from '../types';
import { ancestries, classes } from '../data';
import { getArmor, getFeats } from '../data/pf2e-loader';
import { ARMOR_PROPERTY_RUNES } from '../data/armorRunes';
import { recalculateCharacter } from './characterRecalculator';
import { getBuffBonus } from './conditionModifiers';
import { collectSituationalEffects, groupsForPanel, isDefenseDCOnlyEffect, listOptionalRollModifiers } from './situationalEffects';
import { persistentRecoveryDC } from './persistentRecovery';
import { getBulkLimitAddends } from './equipmentRules';
import { getEffectiveArmorPenalties } from './inventorArmor';
import { getBulkReader } from './encumbrance';
import { getDefenseDCNotes } from './defenseDCs';
import { buildArmorOptionsItem } from './armorOptionsItem';
import { localizeSourceName } from './sourceNameLabel';
import { buildPrintPage1 } from './printSheet';
import { getEffectByName } from '../data/effectLibrary';
import { createActiveEffect } from './effectInstances';
import { activateEffect } from './effectActivation';
import type { BonusSelector } from '../types/character';

const fighter = classes.find(c => c.name === 'Fighter')!;
const ancestry = (name: string) => ancestries.find(a => a.name === name)!.id;
const feat = (name: string, level: number): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'ancestry' };
};
const armorData = (name: string) => getArmor().find(a => a.name === name)!;

type Extra = Partial<Character> & { armor?: string; energyTypes?: Record<string, string> };

/** Fighter con un'armatura addosso (Studded Leather di base) e le rune date */
const wearing = (runes: string[], { armor = 'Studded Leather Armor', energyTypes, ...extra }: Extra = {}): Character => {
    const data = armorData(armor);
    const entry: EquippedItem = { id: data.id, name: data.name, bulk: data.bulk, worn: true, invested: true, runes: { propertyRunes: runes, ...(energyTypes ? { energyTypes } : {}) } };
    return recalculateCharacter({
        ...createEmptyCharacter(), classId: fighter.id, level: 1, ancestryId: ancestry('Human'),
        equippedArmor: data.id, equipment: [entry], ...extra,
    } as Character);
};
const bonus = (ch: Character, selector: string) => getBuffBonus(ch.buffs, selector as BonusSelector);
const tickOf = (ch: Character, runeId: string) =>
    listOptionalRollModifiers(ch).filter(m => (m.sourceIt ?? localizeSourceName(m.source, 'it')) === ARMOR_PROPERTY_RUNES[runeId].nameIt);

describe('rune di proprietà d’armatura sul personaggio: bonus fissi', () => {
    it.each([
        ['shadow', 'skill-stealth', 1], ['greaterShadow', 'skill-stealth', 2], ['majorShadow', 'skill-stealth', 3],
        ['sunweave', 'perception', 1], ['sunweaveGreater', 'perception', 2], ['sunweaveMajor', 'perception', 3],
        ['sinisterKnight', 'skill-deception', 1],
    ])('%s: bonus di oggetto a %s +%i, senza spunta', (runeId, selector, value) => {
        const ch = wearing([runeId]);
        expect(ch.buffs!.filter(b => b.selector === selector)).toMatchObject([{ bonus: value, type: 'item' }]);
        expect(tickOf(ch, runeId)).toEqual([]);
        // Armatura non indossata: niente
        expect(bonus(wearing([runeId], { equippedArmor: undefined }), selector)).toBe(0);
    });

    it('soaring: +3 m (10 ft) di oggetto alla Velocità di volare, solo per chi ne ha una', () => {
        const strix: Extra = { level: 9, ancestryId: ancestry('Strix'), feats: [feat('Fully Flighted', 9)] };
        expect(wearing([], strix).speed.fly).toBe(25);
        expect(wearing(['soaring'], strix).speed.fly).toBe(35);
        expect(wearing(['soaring']).speed.fly ?? 0).toBe(0);
        expect(wearing(['soaring']).speed.land).toBe(wearing([]).speed.land);
    });

    it('assisting: limiti di Ingombro +1 e +1', () => {
        expect(getBulkLimitAddends(wearing(['assisting']))).toEqual({ encumberedAfter: 1, max: 1 });
        expect(getBulkLimitAddends(wearing(['assisting'], { equippedArmor: undefined }))).toEqual({ encumberedAfter: 0, max: 0 });
    });

    it.each(['fortification', 'greaterFortification'])('%s: Ingombro dell’armatura e Forza richiesta +1', runeId => {
        const plain = wearing([], { armor: 'Full Plate' });
        const ch = wearing([runeId], { armor: 'Full Plate' });
        const bulkOf = (c: Character) => getBulkReader(c).unit(c.equipment[0]);
        expect(bulkOf(ch)).toBe(bulkOf(plain) + 1);
        const penalties = (c: Character) => getEffectiveArmorPenalties(c, armorData('Full Plate'));
        expect(penalties(plain).strengthRequirement).toBe(4);
        expect(penalties(ch).strengthRequirement).toBe(5);
        // Riposta nello zaino l'armatura resta più ingombrante
        const stowed = wearing([runeId], { armor: 'Full Plate', equippedArmor: undefined });
        expect(bulkOf(stowed)).toBe(bulkOf(wearing([], { armor: 'Full Plate', equippedArmor: undefined })) + 1);
    });

    it.each([
        ['quenching', ['fire', 'acid'], 12], ['greaterQuenching', ['fire', 'acid'], 10], ['majorQuenching', ['fire', 'acid'], 8], ['quenchingTrue', ['fire', 'acid'], 5],
        ['stanching', ['bleed'], 12], ['greaterStanching', ['bleed'], 10], ['stanchingMajor', ['bleed'], 8], ['stanchingTrue', ['bleed'], 5],
    ])('%s: CD della prova semplice contro %j = %i', (runeId, types, dc) => {
        const ch = wearing([runeId]);
        for (const type of types) expect(persistentRecoveryDC(ch, type)).toMatchObject({ dc, assistedDc: Math.max(dc - 5, 0) });
        expect(persistentRecoveryDC(ch, 'cold').dc).toBe(15);
        expect(persistentRecoveryDC(wearing([runeId], { equippedArmor: undefined }), types[0]).dc).toBe(15);
    });

    it.each([
        ['energyResistant', 5], ['energyResistantGreater', 10], ['energyAbsorbing', 5], ['energyAbsorbingGreater', 10],
    ])('%s: resistenza %i al tipo di energia scelto', (runeId, value) => {
        const ch = wearing([runeId], { energyTypes: { [runeId]: 'cold' } });
        expect(ch.resistances).toMatchObject([{ type: 'cold', value, source: { kind: 'rune', name: ARMOR_PROPERTY_RUNES[runeId].name } }]);
        // Senza scelta, o con un tipo che la runa non dà: niente
        expect(wearing([runeId]).resistances).toEqual([]);
        expect(wearing([runeId], { energyTypes: { [runeId]: 'mental' } }).resistances).toEqual([]);
    });

    it('le opzioni dell’armatura salvano il tipo di energia delle sole rune scelte', () => {
        const entry: EquippedItem = { id: 'a', name: 'Studded Leather Armor', bulk: 1 };
        const saved = buildArmorOptionsItem(entry, { bulk: 1 }, { potencyRune: 0, propertyRunes: ['energyResistant'], energyTypes: { energyResistant: 'fire', energyAbsorbing: 'acid' } });
        expect(saved.runes).toMatchObject({ energyTypes: { energyResistant: 'fire' } });
        expect((saved.runes as { energyTypes?: object }).energyTypes).not.toHaveProperty('energyAbsorbing');
    });

    it('il tipo di energia resta dopo esportazione e importazione del personaggio', () => {
        const ch = wearing(['energyResistant'], { energyTypes: { energyResistant: 'fire' } });
        const back = recalculateCharacter(migrateCharacter(JSON.parse(JSON.stringify(ch))));
        expect(back.resistances).toMatchObject([{ type: 'fire', value: 5 }]);
    });

    it('l’Ingombro totale trasportato sale con la Fortificazione', () => {
        const total = (c: Character) => getBulkStatus(c).currentBulk;
        expect(total(wearing(['fortification'], { armor: 'Full Plate' }))).toBeGreaterThan(total(wearing([], { armor: 'Full Plate' })));
    });

    // La fonte di una regola della runa si legge col nome italiano della runa, non con quello di un talento o oggetto omonimo
    it.each(Object.keys(ARMOR_PROPERTY_RUNES).filter(id => armorRuneRules(id).length > 0))('%s: come fonte si chiama col suo nome italiano', runeId => {
        const rune = ARMOR_PROPERTY_RUNES[runeId];
        expect(localizeSourceByKind('item', rune.name, 'it')).toBe(rune.nameIt);
    });
});

describe('rune di proprietà d’armatura sul personaggio: bonus condizionati', () => {
    it.each([
        ['slick', 'skill-acrobatics', 1], ['greaterSlick', 'skill-acrobatics', 2], ['majorSlick', 'skill-acrobatics', 3],
        ['convincing', 'skill-diplomacy', 1], ['convincingGreater', 'skill-diplomacy', 2], ['convincingMajor', 'skill-diplomacy', 3],
    ])('%s: spunta sul tiro di %s, bonus di oggetto +%i', (runeId, selector, value) => {
        const ch = wearing([runeId]);
        expect(bonus(ch, selector)).toBe(0);
        const ticks = tickOf(ch, runeId);
        expect(ticks).toMatchObject([{ bonus: value, bonusType: 'item', selectors: [selector] }]);
        expect(ticks[0].conditions).toEqual(selector === 'skill-acrobatics' ? ['action:escape', 'action:squeeze'] : ['action:make-an-impression', 'action:request']);
        expect(ticks[0].conditionsJoin).toBe('or');
        expect(tickOf(wearing([runeId], { equippedArmor: undefined }), runeId)).toEqual([]);
    });

    it('antimagic: spunta sui tiri salvezza, bonus di stato +1', () => {
        const ch = wearing(['antimagic']);
        expect(bonus(ch, 'all-saves')).toBe(0);
        expect(tickOf(ch, 'antimagic')).toMatchObject([{ bonus: 1, bonusType: 'status', selectors: ['all-saves'], conditions: ['item:magical'] }]);
    });

    it('rockBraced: nota per il GM sulla CD di Tempra contro i movimenti forzati, nessuna spunta per il giocatore', () => {
        const ch = wearing(['rockBraced']);
        expect(getDefenseDCNotes(ch)).toMatchObject([{ dc: 'fortitude', bonus: 4, when: ['forced-movement'], sourceIt: ARMOR_PROPERTY_RUNES.rockBraced.nameIt }]);
        expect(tickOf(ch, 'rockBraced')).toEqual([]);
        expect(bonus(ch, 'fortitude-dc')).toBe(0);
    });

    it('selfSealing: resistenza 10 ai danni ambientali, segnata come situazionale anche in stampa', () => {
        const ch = wearing(['selfSealing']);
        expect(ch.resistances).toMatchObject([{ type: 'environmental', value: 10, conditional: true }]);
        expect(buildPrintPage1(ch, 'it').defenses.resistances).toEqual(['Ambientale 10 (situazionale)']);
    });
});

describe('rune d’armatura in stampa e con l’armatura soppressa', () => {
    it('i bonus fissi sono nei numeri stampati, quelli condizionati no', () => {
        const plain = buildPrintPage1(wearing([]), 'it');
        const page = buildPrintPage1(wearing(['shadow', 'sunweave', 'slick']), 'it');
        const skill = (p: typeof page, key: string) => p.skills.find(s => s.key === key)!.total;
        expect(skill(page, 'stealth')).toBe(skill(plain, 'stealth') + 1);
        expect(page.perception.total).toBe(plain.perception.total + 1);
        expect(skill(page, 'acrobatics')).toBe(skill(plain, 'acrobatics'));
    });

    it('nel pannello situazionale restano solo le voci che lì si attivano: niente righe per le rune fisse o per la CD del GM', () => {
        const inPanel = (runes: string[]) => {
            const { groups, unresolved } = collectSituationalEffects(wearing(runes));
            const names = runes.map(id => ARMOR_PROPERTY_RUNES[id].name);
            return [...groupsForPanel(groups).flatMap(g => g.effects), ...unresolved.filter(u => !isDefenseDCOnlyEffect(u))].filter(e => names.includes(e.source.name));
        };
        expect(inPanel(['shadow', 'sunweave', 'quenching'])).toEqual([]);
        expect(inPanel(['stanching', 'soaring', 'rockBraced'])).toEqual([]);
    });

    it('una forma che sopprime l’armatura toglie anche le rune', () => {
        const base = wearing(['shadow', 'slick', 'quenching']);
        const ch = recalculateCharacter(activateEffect(base, createActiveEffect(getEffectByName('Body of Air')!, 'inst-boa', { rank: 14 })));
        expect(bonus(ch, 'skill-stealth')).toBe(0);
        expect(tickOf(ch, 'slick')).toEqual([]);
        expect(persistentRecoveryDC(ch, 'fire').dc).toBe(15);
    });
});
