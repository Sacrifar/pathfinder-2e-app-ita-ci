import { describe, it, expect } from 'vitest';
import { createEmptyCharacter, type Character } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { ensureThaumaturgeShieldBlock } from './thaumaturgeImplement';

const GRANT = 'class-feature:thaumaturge-shield-implement:shield-block';
const thaumaturge = (level: number, implementIds: string[]): Character => ({
    ...createEmptyCharacter(), classId: getClassIdByName('Thaumaturge')!, level, thaumaturgeImplements: { implements: implementIds },
});
const granted = (c: Character) => c.feats.filter(f => f.grantedBy === GRANT);

// Initiate Benefit (Shield): "You gain the Shield Block general feat." The benefit arrives when the shield implement does:
// 1st level (first implement), 5th (Second Implement), 15th (Third Implement). Never before (builder invariant).
describe('Taumaturgo: Shield Block concesso dall\'implemento Scudo', () => {
    it('scudo come primo implemento: Shield Block a livello 1', () => {
        const out = granted(ensureThaumaturgeShieldBlock(thaumaturge(1, ['shield'])));
        expect(out.map(f => [f.featId, f.level])).toEqual([['shield-block', 1]]);
    });

    it('scudo come secondo implemento: a livello 4 niente, a livello 5 concesso con livello 5', () => {
        expect(granted(ensureThaumaturgeShieldBlock(thaumaturge(4, ['amulet', 'shield'])))).toHaveLength(0);
        const out = granted(ensureThaumaturgeShieldBlock(thaumaturge(5, ['amulet', 'shield'])));
        expect(out.map(f => [f.featId, f.level])).toEqual([['shield-block', 5]]);
    });

    it('scudo come terzo implemento: concesso con livello 15, non a livello 14', () => {
        expect(granted(ensureThaumaturgeShieldBlock(thaumaturge(14, ['amulet', 'tome', 'shield'])))).toHaveLength(0);
        const out = granted(ensureThaumaturgeShieldBlock(thaumaturge(15, ['amulet', 'tome', 'shield'])));
        expect(out.map(f => [f.featId, f.level])).toEqual([['shield-block', 15]]);
    });

    it('tornando sotto il livello, il talento concesso sparisce; resta idempotente', () => {
        const at5 = ensureThaumaturgeShieldBlock(thaumaturge(5, ['amulet', 'shield']));
        expect(ensureThaumaturgeShieldBlock(at5)).toBe(at5);
        expect(granted(ensureThaumaturgeShieldBlock({ ...at5, level: 4 }))).toHaveLength(0);
    });

    // Reconciliation: the granted entry already exists, then the shield implement changes position (or the save is old).
    it('implementi riordinati (Scudo da secondo a primo) con personaggio a 3: la voce concessa passa da livello 5 a 1, senza doppioni', () => {
        const at5 = ensureThaumaturgeShieldBlock(thaumaturge(5, ['amulet', 'shield']));
        expect(granted(at5).map(f => f.level)).toEqual([5]);
        const out = ensureThaumaturgeShieldBlock({ ...at5, level: 3, thaumaturgeImplements: { implements: ['shield', 'amulet'] } });
        expect(granted(out).map(f => [f.featId, f.level])).toEqual([['shield-block', 1]]);
        expect(out.feats.filter(f => f.featId === 'shield-block')).toHaveLength(1);
        expect(ensureThaumaturgeShieldBlock(out)).toBe(out);
    });

    it('Scudo da primo a secondo implemento: il livello sale a 5 e a livello 4 la voce sparisce', () => {
        const at3 = ensureThaumaturgeShieldBlock(thaumaturge(3, ['shield', 'amulet']));
        expect(granted(at3).map(f => f.level)).toEqual([1]);
        const moved = ensureThaumaturgeShieldBlock({ ...at3, level: 5, thaumaturgeImplements: { implements: ['amulet', 'shield'] } });
        expect(granted(moved).map(f => f.level)).toEqual([5]);
        expect(granted(ensureThaumaturgeShieldBlock({ ...moved, level: 4 }))).toHaveLength(0);
    });

    it('salvataggio vecchio con la voce concessa a livello 1 ma Scudo secondo implemento: dopo il ricalcolo il livello e\' 5', () => {
        const old = { ...thaumaturge(5, ['amulet', 'shield']), feats: [{ featId: 'shield-block', level: 1, source: 'bonus' as const, slotType: 'general' as const, grantedBy: GRANT }] };
        const out = ensureThaumaturgeShieldBlock(old);
        expect(granted(out).map(f => f.level)).toEqual([5]);
        expect(ensureThaumaturgeShieldBlock(out)).toBe(out);
    });

    it('chi ha gia\' Shield Block preso a mano non ne riceve un secondo', () => {
        const c = { ...thaumaturge(5, ['amulet', 'shield']), feats: [{ featId: 'shield-block', level: 3, source: 'general' as const }] };
        expect(ensureThaumaturgeShieldBlock(c)).toBe(c);
    });

    it('Shield Block gia\' salvato per _id (Foundry) al livello della concessione: nessuna seconda voce', () => {
        const c = { ...thaumaturge(3, ['shield']), feats: [{ featId: 'jM72TjJ965jocBV8', level: 1, source: 'general' as const }] };
        expect(granted(ensureThaumaturgeShieldBlock(c))).toHaveLength(0);
        expect(ensureThaumaturgeShieldBlock(c)).toBe(c);
    });

    it('Shield Block preso a mano al livello 10: la concessione vale dal livello 1, la copia resta in elenco', () => {
        const c = { ...thaumaturge(2, ['shield']), feats: [{ featId: 'shield-block', level: 10, source: 'general' as const }] };
        const out = ensureThaumaturgeShieldBlock(c);
        expect(granted(out).map(f => f.level)).toEqual([1]);
        expect(out.feats.filter(f => f.featId === 'shield-block' && !f.grantedBy).map(f => f.level)).toEqual([10]);
        expect(ensureThaumaturgeShieldBlock(out)).toBe(out);
    });

    it('copia propria a livello 1 aggiunta dopo la concessione: la concessione sparisce (nessun doppione attivo)', () => {
        const g = ensureThaumaturgeShieldBlock(thaumaturge(2, ['shield']));
        const withOwn = { ...g, feats: [...g.feats, { featId: 'shield-block', level: 1, source: 'general' as const }] };
        expect(granted(ensureThaumaturgeShieldBlock(withOwn))).toHaveLength(0);
    });
});
