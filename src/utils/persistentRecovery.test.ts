/**
 * Lotto F2 (ItemAlteration `pd-recovery-dc`): CD della prova semplice che termina i danni persistenti.
 * Player Core (condizione Danno Persistente): «DC 15 flat check; DC 10 with appropriate assistance» (aiuto = -5); i talenti che la abbassano
 * dicono «reduced from 15 to 10, or from 10 to 5 after receiving especially appropriate assistance». Casi limite: più fonti (vince la più bassa),
 * tipo diverso (fuoco non toglie nulla al sanguinamento), predicato `or` (Cindersoul), categoria (Steelskin Hobgoblin), featId slug e `_id`.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types';
import { getAncestries, getFeats, getHeritages } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { getActiveRules } from './activeRules';
import { persistentRecoveryByType, persistentRecoveryDC, persistentRecoveryNotRead, PERSISTENT_RECOVERY_BASE_DC } from './persistentRecovery';
import { RULE_DETECTORS } from '../audit/ruleCoverage';

const featEntry = (name: string, asSlug = false): CharacterFeat => {
    const f = getFeats().find(x => x.name === name);
    if (!f) throw new Error(`feat ${name} not found`);
    return { featId: asSlug ? f.id : f.rawId || f.id, level: Number(f.level) || 1, source: 'ancestry', slotType: 'ancestry' } as CharacterFeat;
};
const build = (feats: CharacterFeat[], level = 20): Character => recalculateCharacter({ ...createEmptyCharacter(), level, feats } as unknown as Character);

describe('CD di recupero dei danni persistenti (ItemAlteration pd-recovery-dc)', () => {
    it('senza fonti: 15 per ogni tipo, 10 con aiuto', () => {
        const c = build([]);
        expect(persistentRecoveryDC(c, 'fire')).toMatchObject({ dc: PERSISTENT_RECOVERY_BASE_DC, assistedDc: 10, sources: [] });
        expect(persistentRecoveryByType(c)).toEqual([]);
    });

    it.each([['slug', true], ['_id', false]])('Fire Savvy (featId come %s): fuoco 10 (5 con aiuto), sanguinamento resta 15', (_l, asSlug) => {
        const c = build([featEntry('Fire Savvy', asSlug)]);
        expect(persistentRecoveryDC(c, 'fire').dc).toBe(10);
        expect(persistentRecoveryDC(c, 'fire').assistedDc).toBe(5);
        expect(persistentRecoveryDC(c, 'bleed').dc).toBe(15);
        expect(persistentRecoveryByType(c).map(r => r.damageType)).toEqual(['fire']);
    });

    it('Cindersoul: predicato `or` (acido, sanguinamento, veleno) abbassa a 10; fuoco no', () => {
        const c = build([featEntry('Cindersoul')]);
        for (const type of ['acid', 'bleed', 'poison']) expect(persistentRecoveryDC(c, type).dc).toBe(10);
        expect(persistentRecoveryDC(c, 'fire').dc).toBe(15);
    });

    it('Steelskin Hobgoblin: categoria fisica/energia e veleno a 13 (sanguinamento e fuoco sì, mentale no)', () => {
        const heritage = getHeritages().find(h => h.name === 'Steelskin Hobgoblin')!;
        const c = recalculateCharacter({ ...createEmptyCharacter(), level: 5, ancestryId: getAncestries().find(a => a.name === 'Hobgoblin')!.id, heritageId: heritage.id } as unknown as Character);
        expect(persistentRecoveryDC(c, 'bleed').dc).toBe(13);
        expect(persistentRecoveryDC(c, 'fire').dc).toBe(13);
        expect(persistentRecoveryDC(c, 'poison').dc).toBe(13);
        expect(persistentRecoveryDC(c, 'mental').dc).toBe(15);
    });

    it('più fonti sullo stesso tipo: vince la CD più bassa, tutte le fonti elencate', () => {
        const c = build([featEntry('Scar-Thick Skin'), featEntry('Peculiar Anatomy')]);
        const r = persistentRecoveryDC(c, 'bleed');
        expect(r.dc).toBe(8);
        expect(r.sources).toHaveLength(2);
    });

    it('livello: sotto il livello del talento nessun effetto', () => {
        const f = getFeats().find(x => x.name === 'Fire Savvy')!;
        const c = build([featEntry('Fire Savvy')], Math.max(1, (Number(f.level) || 1) - 1));
        if ((Number(f.level) || 1) > 1) expect(persistentRecoveryDC(c, 'fire').dc).toBe(15);
    });

    it('la CD non scende sotto zero con aiuto', () => {
        const c = build([featEntry('Peculiar Anatomy')]);
        expect(persistentRecoveryDC(c, 'bleed')).toMatchObject({ dc: 8, assistedDc: 3 });
    });
});

describe('rilevatore K16: stessa domanda del lettore', () => {
    const occ = (rule: Record<string, unknown>) => ({ key: 'ItemAlteration', item: 'X', category: 'feats', rule: { key: 'ItemAlteration', itemType: 'condition', property: 'pd-recovery-dc', ...rule } }) as never;
    it('le regole che il lettore applica sono coperte, le altre restano', () => {
        expect(RULE_DETECTORS.ItemAlteration(occ({ mode: 'downgrade', value: 10, predicate: ['item:damage:type:fire'] }))).toBeNull();
        expect(RULE_DETECTORS.ItemAlteration(occ({ mode: 'override', value: 12, predicate: ['item:damage:type:bleed', 'toothy-knife:toothy-knife'] }))).toBe('property:pd-recovery-dc');
    });
    it('ogni regola `pd-recovery-dc` dei dati letta o scartata con lo stesso criterio', () => {
        const c = build([featEntry('Fire Savvy')]);
        const rule = getActiveRules(c, ['ItemAlteration']).find(r => r.rule.property === 'pd-recovery-dc')!.rule as Record<string, unknown>;
        expect(persistentRecoveryNotRead(rule)).toBeNull();
    });
});
