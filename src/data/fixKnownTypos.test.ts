import { describe, it, expect } from 'vitest';
import { fixKnownTypos, fixKnownRuleTypos, fixKnownEffectRules } from './errataSystem';
import { getHeritages, getSpells, getWeapons } from './pf2e-loader';
import { getClassFeatureByName } from './classFeatures';
import { foundrySlug } from '../utils/foundrySlug';
import { createEmptyCharacter } from '../types';
import { evaluateRuleNumber } from '../utils/ruleValues';

const makeChar = (extra: Record<string, unknown>) => ({ ...createEmptyCharacter(), ...extra }) as ReturnType<typeof createEmptyCharacter>;

describe('fixKnownTypos', () => {
    it('corrects Gladatorial Lore and leaves other text untouched', () => {
        expect(fixKnownTypos('Gladatorial Lore')).toBe('Gladiatorial Lore');
        expect(fixKnownTypos('Warfare Lore')).toBe('Warfare Lore');
    });
});

describe('fixKnownEffectRules', () => {
    const swimRules = [{ key: 'BaseSpeed', selector: 'swim', value: 'round(@actor.system.movement.speeds.land.value/2)' }];

    it('Adapt Self (Swim): metà della Velocità arrotondata per difetto ai 5 piedi (prove scritte a mano: 25 → 10, 30 → 15, 35 → 15)', () => {
        const [rule] = fixKnownEffectRules('Adapt Self (Swim)', swimRules);
        const swim = (land: number) => evaluateRuleNumber(rule.value, makeChar({}), {}, { speeds: { land } });
        expect(swim(25)).toBe(10);
        expect(swim(30)).toBe(15);
        expect(swim(35)).toBe(15);
        expect(swimRules[0].value).toContain('round('); // l'originale non viene modificato
    });

    it('Musical Accompaniment: la penalità a Furtività diventa di circostanza, il bonus a Esibirsi resta di stato', () => {
        const rules = [
            { key: 'FlatModifier', selector: 'stealth', type: 'status', value: -4 },
            { key: 'FlatModifier', selector: 'performance', type: 'status', value: 1 },
        ];
        const out = fixKnownEffectRules('Musical Accompaniment', rules);
        expect(out.map(r => r.type)).toEqual(['circumstance', 'status']);
        expect(fixKnownEffectRules('Musical Accompaniment', out)).toEqual(out); // idempotente
        expect(fixKnownEffectRules('Bless', rules)).toBe(rules);
    });

    it('Mutageno Teatrale: la regola di competenza (livello) diventa una regola per abilità, valida solo se quella abilità non è addestrata', () => {
        const rules: Array<Record<string, unknown>> = [
            { key: 'FlatModifier', selector: ['acrobatics', 'crafting', 'performance'], slug: 'theatrical-mutagen-proficiency', type: 'proficiency', value: '@actor.level' },
            { key: 'FlatModifier', selector: 'land-speed', type: 'status', value: 5 },
        ];
        const out = fixKnownEffectRules('Theatrical Mutagen (Lesser)', rules);
        expect(out).toHaveLength(4);
        expect(out.slice(0, 3).map(r => [r.selector, r.predicate])).toEqual([
            ['acrobatics', [{ not: 'skill:acrobatics:rank:1' }]],
            ['crafting', [{ not: 'skill:crafting:rank:1' }]],
            ['performance', [{ not: 'skill:performance:rank:1' }]],
        ]);
        expect(out[3]).toBe(rules[1]);
        expect(fixKnownEffectRules('Theatrical Mutagen (Lesser)', out)).toEqual(out); // idempotente
    });

    it('Mutageno Sereno: l\'AdjustModifier (upgrade) a Volontà diventa un secondo bonus di oggetto con lo stesso predicato', () => {
        const rules = [{ key: 'AdjustModifier', mode: 'upgrade', predicate: ['item:trait:mental'], selector: 'will', slug: 'serene-mutagen-bonus', value: 3 }];
        const out = fixKnownEffectRules('Serene Mutagen (Moderate)', rules);
        expect(out).toEqual([{ key: 'FlatModifier', selector: 'will', type: 'item', value: 3, predicate: ['item:trait:mental'], slug: 'serene-mutagen-bonus-mental' }]);
        expect(fixKnownEffectRules('Serene Mutagen (Moderate)', out)).toEqual(out);
    });

    it('Soothing Tonic: le quattro qualità (UUID del compendio) diventano slug, quelli dei predicati delle regole di guarigione rapida', () => {
        const rules = [{ key: 'ChoiceSet', rollOption: 'soothing-tonic', choices: [
            { value: 'Compendium.pf2e.equipment-srd.Item.Soothing Tonic (Lesser)', predicate: [{ not: 'parent:origin:item' }] },
            { value: 'Compendium.pf2e.equipment-srd.Item.Soothing Tonic (Major)' },
        ] }];
        const out = fixKnownEffectRules('Soothing Tonic', rules);
        expect(out[0].choices).toEqual([{ value: 'soothing-tonic-lesser', label: 'Soothing Tonic (Lesser)' }, { value: 'soothing-tonic-major', label: 'Soothing Tonic (Major)' }]);
        expect(fixKnownEffectRules('Soothing Tonic', out)).toEqual(out);
    });
});

describe('refusi nei nomi citati dalle regole dei privilegi di classe', () => {
    it('L\'Onda Oscillante: ogni incantesimo nella regola sul tipo di danno esiste (Falling Stars, non «falling-star»)', () => {
        const rule = getClassFeatureByName('The Oscillating Wave')?.rules?.find(r => r.key === 'DamageAlteration' && JSON.stringify(r.predicate).includes('item:slug:fireball'));
        const named = [...JSON.stringify(rule?.predicate).matchAll(/item:slug:([a-z-]+)/g)].map(m => m[1]);
        expect(named).toContain('falling-stars');
        const spells = new Set(getSpells().map(s => foundrySlug(s.name)));
        expect(named.filter(slug => !spells.has(slug))).toEqual([]);
    });
});

describe('refusi nei tratti dei predicati di Foundry', () => {
    it('Chrysanthemum Leshy: il +1 ai tiri salvezza vale contro il veleno (i dati scrivono «posion», un tratto che non esiste)', () => {
        const heritage = getHeritages().find(h => h.name === 'Chrysanthemum Leshy')!;
        const rule = heritage.rules!.find(r => r.key === 'FlatModifier')!;
        expect(rule.predicate).toEqual(['item:trait:poison']);
    });
});

describe('fixKnownRuleTypos', () => {
    it('renames diceSize to dieSize on DamageDice only', () => {
        const rules = [{ key: 'DamageDice', diceNumber: 1, diceSize: 'd8' }, { key: 'FlatModifier', diceSize: 'x' }];
        const out = fixKnownRuleTypos(rules)!;
        expect(out[0]).toEqual({ key: 'DamageDice', diceNumber: 1, dieSize: 'd8' });
        expect(out[1]).toEqual(rules[1]);
    });
    it('dwarven thrower loads with a readable dieSize', () => {
        const t = getWeapons().find(w => w.name === 'Dwarven Thrower');
        const dd = t?.rules?.find(r => r.key === 'DamageDice');
        expect(dd?.dieSize).toBe('d8');
        expect(dd && 'diceSize' in dd).toBe(false);
    });
});
