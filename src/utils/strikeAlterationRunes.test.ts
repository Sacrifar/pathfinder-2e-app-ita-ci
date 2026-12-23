/**
 * Lotto F2 (ItemAlteration `runes-potency` / `runes-striking`): un Colpo agisce come se avesse la runa («You gain the benefits of a +2 weapon potency rune with these
 * unarmed attacks»: Phantom Shroud; i corni dell'Unholy Plate; la testa del Lion's Shield; i denti del Berserker's Cloak; Dwarven Thrower per un nano).
 * Regola: il piu' alto tra la runa vera e questa, MAI la somma; con i Bonus Automatici di Progressione vale quello del livello (strikeData.ts, bonus di oggetto).
 * Non lette (restano nell'elenco K16 con il motivo): formule (Runic Weapon, Augmented Body), oggetti scelti al tavolo (olio di potenza, cristallo); Rod of Razors e' letta altrove
 * (le rune dell'oggetto: specificRunes.test.ts). Dal lotto H6 sono lette anche luce / ambiente di un interruttore dell'oggetto (Gloom Blade, Frost Fair Yanyuedao: riga del pannello),
 * il tag dei Colpi dell'istinto (Berserker's Cloak) e la runa di Core Cannon (scelta sull'effetto): lottoH6MunizioniRune.test.ts.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type EquippedItem } from '../types';
import { getAncestries, getArmor, getGear, getShields, getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getEquippedStrikeItems, getStrikeExistingBonuses, getStrikeLine } from './strikeData';
import { buildSheetFacts, getActiveRules } from './activeRules';
import { strikeAlterationRunes, withVirtualRunes } from './grantedStrikeAlterations';
import { getABPBonuses } from './pf2e-math';
import { HANDWRAPS_ID } from './fistStrike';
import { RULE_DETECTORS } from '../audit/ruleCoverage';

type RuneShape = { potencyRune?: number; strikingRune?: string };
const find = <T extends { id: string; name: string }>(list: T[], name: string): T => { const x = list.find(i => i.name === name); if (!x) throw new Error(`${name} not found`); return x; };
const build = (equipment: Array<Partial<EquippedItem> & { id: string; name: string }>, over: Partial<Character> = {}): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 5, abilityBaseScores: { str: 14, dex: 14, con: 10, int: 10, wis: 10, cha: 10 },
    equipment: equipment.map(e => ({ quantity: 1, worn: true, invested: true, ...e })), ...over,
} as unknown as Character);
type StrikeItem = { id: string; weaponData: Parameters<typeof getStrikeExistingBonuses>[1]; runes?: RuneShape };
const strikeOf = (c: Character, idPart: string) => (getEquippedStrikeItems(c, getWeapons()) as unknown as StrikeItem[]).find(i => i.id.includes(idPart));
const itemBonus = (c: Character, s: StrikeItem) => getStrikeExistingBonuses(c, s.weaponData, s.runes as never).attack.filter(b => b.type === 'item').map(b => b.bonus);

describe('Phantom Shroud: il Colpo concesso agisce con potenza +2 e greater striking (regola propria dell\'oggetto)', () => {
    const shroud = () => find(getGear(), 'Phantom Shroud');
    it('con il mantello indossato il Colpo ha le rune, +2 di oggetto all\'attacco', () => {
        const c = build([{ id: shroud().id, name: 'Phantom Shroud' }]);
        const s = strikeOf(c, 'granted-phantom-shroud');
        expect(s, 'Strike del mantello').toBeDefined();
        expect(s!.runes).toMatchObject({ potencyRune: 2, strikingRune: 'greaterStriking' });
        expect(itemBonus(c, s!)).toEqual([2]);
    });
    it('senza il mantello nessun Colpo e nessuna runa su nessun Colpo', () => {
        const c = build([]);
        expect(strikeOf(c, 'granted-phantom-shroud')).toBeUndefined();
        expect((getEquippedStrikeItems(c, getWeapons()) as unknown as StrikeItem[]).every(i => i.runes === undefined)).toBe(true);
    });
    it('con i Bonus Automatici di Progressione: una sola voce di oggetto, quella del livello', () => {
        const c = build([{ id: shroud().id, name: 'Phantom Shroud' }], { variantRules: { ...createEmptyCharacter().variantRules, automaticBonusProgression: true } });
        expect(itemBonus(c, strikeOf(c, 'granted-phantom-shroud')!)).toEqual([getABPBonuses(5).potency]);
    });
});

describe('Bendaggi (handwraps) con un Colpo concesso da un oggetto: le rune si risolvono PRIMA, poi il massimo voce per voce', () => {
    const wraps = (runes: Record<string, unknown>) => ({ id: HANDWRAPS_ID, name: 'Handwraps of Mighty Blows', invested: true, worn: true, runes });
    const shroud = () => find(getGear(), 'Phantom Shroud');
    // Le rune finali che il Colpo usa davvero: la riga (getStrikeLine) le risolve dai Bendaggi quando la voce non ne porta di proprie
    const finalRunes = (c: Character) => {
        const item = (getEquippedStrikeItems(c, getWeapons()) as unknown as Array<StrikeItem & Record<string, unknown>>).find(i => i.id.includes('granted-phantom-shroud'))!;
        return getStrikeLine(c, item as never, { language: 'en', t: k => k }).weaponRunes;
    };
    it('Bendaggi +3 major striking flaming + Phantom Shroud (+2 greater): restano +3 major striking con flaming', () => {
        const c = build([{ id: shroud().id, name: 'Phantom Shroud' }, wraps({ potencyRune: 3, strikingRune: 'majorStriking', propertyRunes: ['flaming'] }) as never]);
        expect(finalRunes(c)).toEqual({ potencyRune: 3, strikingRune: 'majorStriking', propertyRunes: ['flaming'] });
    });
    it('Bendaggi +1 striking flaming + Phantom Shroud: potenza e dadi salgono al massimo (+2 greater), le rune di proprieta\' restano', () => {
        const c = build([{ id: shroud().id, name: 'Phantom Shroud' }, wraps({ potencyRune: 1, strikingRune: 'striking', propertyRunes: ['flaming'] }) as never]);
        expect(finalRunes(c)).toEqual({ potencyRune: 2, strikingRune: 'greaterStriking', propertyRunes: ['flaming'] });
    });
    // (I denti del Berserker's Cloak chiedono `self:effect:rage` E `not feature:animal-instinct`: l'istinto del Barbaro decide l'atomo, ma servono la Furia e un istinto non animale,
    // che questa scheda non ha; la prova sui denti veri e' in strikeResolvedRunes.test.ts. Qui la stessa prova con il Phantom Shroud)
    it('Bendaggi +2 greater striking flaming + Phantom Shroud (+2 greater: niente da alzare): item.runes e weaponRunes sono comunque le rune finali, risolte una volta sola', () => {
        const c = build([{ id: shroud().id, name: 'Phantom Shroud' }, wraps({ potencyRune: 2, strikingRune: 'greaterStriking', propertyRunes: ['flaming'] }) as never]);
        const item = (getEquippedStrikeItems(c, getWeapons()) as unknown as Array<StrikeItem & { runesResolved?: boolean }>).find(i => i.id.includes('granted-phantom-shroud'));
        expect(item).toBeDefined();
        expect(item!.runesResolved).toBe(true);
        expect(item!.runes).toEqual({ potencyRune: 2, strikingRune: 'greaterStriking', propertyRunes: ['flaming'] });
        expect(getStrikeLine(c, item as never, { language: 'en', t: k => k }).weaponRunes).toEqual({ potencyRune: 2, strikingRune: 'greaterStriking', propertyRunes: ['flaming'] });
    });
    it('senza Bendaggi valgono le rune virtuali', () => {
        expect(finalRunes(build([{ id: shroud().id, name: 'Phantom Shroud' }]))).toEqual({ potencyRune: 2, strikingRune: 'greaterStriking' });
    });
});

describe('Unholy Plate: i corni agiscono con potenza +2', () => {
    it('armatura indossata e investita: il Colpo dei corni ha potenza 2 (la regola propria, itemId {item|id})', () => {
        const plate = find(getArmor(), 'Unholy Plate');
        const c = build([{ id: plate.id, name: 'Unholy Plate' }], { equippedArmor: plate.id });
        const s = strikeOf(c, 'granted-unholy-plate');
        expect(s, 'Strike dei corni').toBeDefined();
        expect(s!.runes?.potencyRune).toBe(2);
        expect(s!.runes?.strikingRune).toBeUndefined();
    });
});

describe('Lion\'s Shield: la testa agisce con potenza +1 e striking (predicato item:slug:lions-head)', () => {
    it('lo scudo in uso: il Colpo della testa ha potenza 1 e striking', () => {
        const shield = find(getShields(), "Lion's Shield");
        const c = build([{ id: shield.id, name: "Lion's Shield", wielded: true, worn: false, invested: false } as never], { equippedShield: shield.id as never });
        const s = strikeOf(c, 'lions-head') ?? strikeOf(c, 'lions-shield');
        expect(s, 'Strike della testa di leone').toBeDefined();
        expect(s!.runes).toMatchObject({ potencyRune: 1, strikingRune: 'striking' });
    });
});

describe('Dwarven Thrower: striking 2 solo per un nano (self:ancestry:dwarf)', () => {
    const hammer = () => find(getWeapons(), 'Dwarven Thrower');
    const withAncestry = (name: string) => build([{ id: hammer().id, name: 'Dwarven Thrower', wielded: { hands: 1 } as never }], { ancestryId: getAncestries().find(a => a.name === name)!.id });
    it('nano: la voce impugnata ha striking maggiore (greaterStriking); umano: nessuna runa in piu\'', () => {
        expect(strikeOf(withAncestry('Dwarf'), hammer().id)?.runes?.strikingRune).toBe('greaterStriking');
        expect(strikeOf(withAncestry('Human'), hammer().id)?.runes?.strikingRune).not.toBe('greaterStriking');
    });
});

describe('lettore: massimo con la runa vera, mai la somma', () => {
    it('withVirtualRunes: +3 vera e +2 virtuale = +3; +1 e +2 = +2; striking vera maggiore resta; nessun cambiamento = lo stesso oggetto', () => {
        expect(withVirtualRunes({ potencyRune: 3 }, { potency: 2, striking: 0 })).toEqual({ potencyRune: 3 });
        expect(withVirtualRunes({ potencyRune: 1 }, { potency: 2, striking: 0 })).toEqual({ potencyRune: 2 });
        expect(withVirtualRunes({ potencyRune: 1, strikingRune: 'greaterStriking' }, { potency: 0, striking: 1 })).toEqual({ potencyRune: 1, strikingRune: 'greaterStriking' });
        expect(withVirtualRunes(undefined, { potency: 2, striking: 2 })).toEqual({ potencyRune: 2, strikingRune: 'greaterStriking' });
        const same = { potencyRune: 2 };
        expect(withVirtualRunes(same, { potency: 2, striking: 0 })).toBe(same);
    });

    it('Berserker\'s Cloak: i denti concessi dal mantello prendono +1 / striking; il Colpo di un\'altra fonte no', () => {
        const cloak = find(getGear(), "Berserker's Cloak");
        const c = build([{ id: cloak.id, name: "Berserker's Cloak" }]);
        const rules = getActiveRules(c, ['ItemAlteration']);
        const facts = buildSheetFacts(c);
        const jaws = { id: 'granted-berserkers-cloak-jaws', name: 'Jaws', grantedByItem: cloak.id, ruleSlug: 'jaws', category: 'unarmed', group: 'brawling', traits: ['unarmed'], damage: '1d10', damageType: 'piercing' } as never;
        expect(strikeAlterationRunes(jaws, 'jaws', new Set(), rules, facts)).toEqual({ potency: 1, striking: 1 });
        const other = { ...(jaws as object), id: 'granted-other-jaws', grantedByItem: 'altro' } as never;
        expect(strikeAlterationRunes(other, 'jaws', new Set(), rules, facts)).toEqual({ potency: 0, striking: 0 });
    });
});

describe('rilevatore K16: stessa domanda del lettore', () => {
    const occ = (item: string, rule: Record<string, unknown>) => ({ key: 'ItemAlteration', item, category: 'equipment', rule: { key: 'ItemAlteration', property: 'runes-potency', ...rule } }) as never;
    it('coperte: regola propria, predicato di arma, Rod of Razors (letta altrove)', () => {
        expect(RULE_DETECTORS.ItemAlteration(occ('Phantom Shroud', { itemId: '{item|_id}', mode: 'upgrade', value: 2 }))).toBeNull();
        expect(RULE_DETECTORS.ItemAlteration(occ("Lion's Shield", { itemType: 'weapon', mode: 'upgrade', value: 1, predicate: ['item:slug:lions-head'] }))).toBeNull();
        expect(RULE_DETECTORS.ItemAlteration(occ('Rod of Razors', { itemType: 'weapon', mode: 'upgrade', value: '@item.system.runes.potency', predicate: ['item:slug:flechette'] }))).toBeNull();
    });
    it('non coperte: formula, scelta al tavolo, tag mai dato', () => {
        const bad = 'property:runes-potency';
        expect(RULE_DETECTORS.ItemAlteration(occ('Runic Weapon', { itemId: '{item|flags.pf2e.rulesSelections.weapon}', mode: 'upgrade', value: 'ternary(gte(@item.level,9),3,1)' }))).toBe(bad);
        expect(RULE_DETECTORS.ItemAlteration(occ('Altro oggetto', { itemType: 'weapon', mode: 'upgrade', value: 2, predicate: ['item:category:unarmed', 'item:tag:un-tag-mai-dato'] }))).toBe(bad);
    });
    // Lotto H6: la luce e l'ambiente dell'interruttore dell'oggetto (Gloom Blade, Frost Fair Yanyuedao: riga del pannello) e il tag dell'istinto (Berserker's Cloak: Colpi dell'istinto animale) sono letti
    it('coperte (lotto H6): luce e ambiente di un interruttore dell\'oggetto, tag dell\'istinto', () => {
        expect(RULE_DETECTORS.ItemAlteration(occ('Gloom Blade', { itemId: '{item|_id}', mode: 'upgrade', value: 2, predicate: [{ or: ['lighting:dim-light', 'lighting:darkness'] }] }))).toBeNull();
        expect(RULE_DETECTORS.ItemAlteration(occ('Frost Fair Yanyuedao', { itemId: '{item|id}', mode: 'upgrade', value: 3, predicate: ['environment:severe-cold'] }))).toBeNull();
        expect(RULE_DETECTORS.ItemAlteration(occ("Berserker's Cloak", { itemType: 'weapon', mode: 'upgrade', value: 2, predicate: ['item:category:unarmed', 'item:tag:instinct-unarmed-strike'] }))).toBeNull();
    });
});
