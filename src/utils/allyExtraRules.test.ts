/**
 * Condividi Cacciatore, parte A: le regole `MultipleAttackPenalty` e `DamageDice` passano dalla pipeline degli effetti SOLO per le voci
 * del catalogo degli alleati con `extraRuleKeys` (`EffectDef.allyExtraRules`). Gli effetti di libreria devono dare gli stessi numeri di prima
 * (rischio principale: il doppio conteggio).
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { getEffectLibrary, type EffectDef, type EffectRule } from '../data/effectLibrary';
import { effectRulesOf, EFFECT_RULE_KEYS, instantiateEffect, isAcBonusSuppression, isBulkLimitRule, isConditionGrant, isPlainRollOption } from './effectInstances';
import { isValidAllyRules } from './allyOffers';
import { loadContentTranslations } from '../data/i18n';

const MAP: EffectRule = { key: 'MultipleAttackPenalty', selector: 'attack', value: -3, predicate: ['target:mark:share-hunters-edge'] };
const DICE: EffectRule = { key: 'DamageDice', selector: 'strike-damage', category: 'precision', diceNumber: 'ternary(lt(@item.level,11),1,2)', dieSize: 'd8', predicate: ['target:mark:share-hunters-edge'] };
const FLAT: EffectRule = { key: 'FlatModifier', selector: 'perception', type: 'circumstance', value: 2 };

const def = (over: Partial<EffectDef> = {}): EffectDef => ({
    id: 'test-def', name: 'Test', category: 'feat', level: 1, rules: [FLAT, MAP, DICE], description: '', choices: [], rankable: true, sources: [], ...over,
});

/** Il filtro di prima della parte A (con le RollOption semplici di sf2-colpi-lacune), riscritto qui: la libreria deve restare identica */
const legacyKeep = (rule: EffectRule): boolean =>
    EFFECT_RULE_KEYS.has(String(rule.key)) || rule.key === 'AdjustDegreeOfSuccess' || rule.key === 'RollTwice' || isAcBonusSuppression(rule) || isPlainRollOption(rule)
    // Lotto F3: la condizione che un effetto acceso impone (Leaden Steps: Encumbered) passa e diventa una condizione derivata; i promemoria (Core Cannon: Immobilized) no
    || isConditionGrant(rule)
    // Lotto H4 (L14), Enlarge: le due regole `CreatureSize` (Grande, Enorme) passano: la taglia e la portata di un effetto sono lette da getCharacterSize / getCharacterReach
    // («You grow to size Large … Your reach increases by 5 feet»); voluto, in `effectRulesOf` (effectInstances.ts)
    || rule.key === 'CreatureSize'
    // Mutageno Braccio Flessibile: la portata in più passa, ed è letta da getCharacterReach
    || (rule.key === 'ActiveEffectLike' && rule.path === 'system.attributes.reach.base')
    // Mutageno Cognitivo: lo svantaggio all'Ingombro (le due `ActiveEffectLike` sui limiti) passa, ed è letto solo da getBulkLimitAddends; nessun'altra voce le ha
    || isBulkLimitRule(rule);

describe('effectRulesOf: regole che passano dalla pipeline', () => {
    it('senza il flag MultipleAttackPenalty e DamageDice sono scartate (come prima)', () => {
        expect(effectRulesOf(def(), 11, {}).map(r => r.key)).toEqual(['FlatModifier']);
    });

    it('con il flag passano, e @item.level entra anche nel numero di dadi', () => {
        const rules = effectRulesOf(def({ allyExtraRules: true }), 11, {});
        expect(rules.map(r => r.key)).toEqual(['FlatModifier', 'MultipleAttackPenalty', 'DamageDice']);
        expect(rules[1].value).toBe(-3);
        expect(rules[2].diceNumber).toBe('ternary(lt(11,11),1,2)');
    });

    it('il flag non fa passare altre chiavi (RollOption con spunta o condizione, TokenMark, Note)', () => {
        const rules = effectRulesOf(def({ allyExtraRules: true, rules: [
            { key: 'RollOption', option: 'x', toggleable: true }, { key: 'RollOption', option: 'y', predicate: ['target:mark:x'] },
            { key: 'TokenMark', slug: 'x' }, { key: 'Note', selector: 'attack', text: 'x' }, FLAT,
        ] }), 5, {});
        expect(rules.map(r => r.key)).toEqual(['FlatModifier']);
    });

    it('una RollOption semplice (sf2-colpi-lacune) passa con o senza il flag, e il flag non la cambia', () => {
        const plain: EffectRule = { key: 'RollOption', option: 'core-cannon' };
        expect(effectRulesOf(def({ rules: [plain, FLAT] }), 5, {}).map(r => r.key)).toEqual(['RollOption', 'FlatModifier']);
        expect(effectRulesOf(def({ allyExtraRules: true, rules: [plain, FLAT] }), 5, {}).map(r => r.key)).toEqual(['RollOption', 'FlatModifier']);
    });
});

describe('non regressione: gli effetti di libreria danno gli stessi numeri di prima', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    it('nessuna voce di libreria porta il flag', () => {
        expect(getEffectLibrary().filter(d => d.allyExtraRules)).toEqual([]);
    });

    it('per ogni effetto di libreria le regole istanziate sono quelle del vecchio filtro (stesse chiavi, stesso ordine, stessi valori)', () => {
        let withDroppedKeys = 0;
        for (const d of getEffectLibrary()) {
            const instance = instantiateEffect({ id: `i-${d.id}`, effectId: d.id, rank: d.level });
            expect(instance, d.name).toBeDefined();
            // Le eccezioni per nome (LIBRARY_EXTRA_RULE_KEYS, effectInstances.ts): i dadi di Kishin Rage (lotto I1: «your horns deal an additional 1d4 electricity
            // damage»), il Colpo e le rune di Invoke Offense; di One with the Spirits la runa Tocco Fantasma, l'interruttore e il tipo di danno; i dadi
            // del Mutageno Energetico dal Moderato in su («add 1d4 damage of the attuned energy type»)
            const keepsStrikeDice = /Kishin Rage$|^Energy Mutagen \((Moderate|Greater|Major)\)$/.test(d.name);
            const keepsOwn = (r: EffectRule) => (d.name === 'Invoke Offense' && (r.key === 'Strike' || r.key === 'ItemAlteration'))
                || (d.name === 'Sky and Heaven Stance' && r.key === 'Strike' && r.replaceAll === true)
                || (d.name === 'One with the Spirits' && ['AdjustStrike', 'RollOption', 'ItemAlteration'].includes(String(r.key)));
            // The rules on a picked weapon (`{item|flags…}-damage`) never reach the general readers: weaponChoiceEffects.ts reads them per Strike
            const onPickedWeapon = (r: EffectRule) => /\{item\|flags\.[\w.-]+\}-(?:damage|attack|attack-roll)"/.test(JSON.stringify(r.selector ?? ''));
            const expected = d.rules.filter(r => !onPickedWeapon(r) && (legacyKeep(r) || keepsOwn(r) || (keepsStrikeDice && r.key === 'DamageDice')));
            if (expected.length !== d.rules.length) withDroppedKeys++;
            expect(instance!.rules.map(r => r.key), d.name).toEqual(expected.map(r => r.key));
            expect(instance!.rules.some(r => r.key === 'MultipleAttackPenalty' || (r.key === 'DamageDice' && !keepsStrikeDice)), d.name).toBe(false);
            // Il numero fisso non cambia (le formule con @item.level sono sostituite, ma solo `value`)
            instance!.rules.forEach((r, i) => { if (typeof expected[i].value === 'number') expect(r.value, d.name).toBe(expected[i].value); });
        }
        // La prova ha senso solo se la libreria ha davvero effetti con regole scartate (MAP / DamageDice / RollOption...)
        expect(withDroppedKeys).toBeGreaterThan(0);
    });
});

describe('isValidAllyRules: le chiavi in piu\' solo con il flag della voce', () => {
    it('senza il flag MultipleAttackPenalty e DamageDice non sono accettate', () => {
        expect(isValidAllyRules([FLAT, MAP])).toBe(false);
        expect(isValidAllyRules([FLAT, DICE])).toBe(false);
    });

    it('con il flag sono accettate se complete', () => {
        expect(isValidAllyRules([FLAT, MAP, DICE], true)).toBe(true);
        expect(isValidAllyRules([{ key: 'MultipleAttackPenalty', selector: 'attack' }], true)).toBe(false);
        expect(isValidAllyRules([{ key: 'DamageDice', selector: 'strike-damage', dieSize: 'd8' }], true)).toBe(false);
        expect(isValidAllyRules([{ key: 'DamageDice', diceNumber: 1, dieSize: 'd8' }], true)).toBe(false);
    });

    it('il flag non rende valide chiavi sconosciute', () => {
        expect(isValidAllyRules([{ key: 'RollOption', option: 'x' }], true)).toBe(false);
        expect(isValidAllyRules([{ key: 'Strike' }], true)).toBe(false);
    });
});
