/**
 * Comandante: le concessioni di Deceptive Tactics (Lengthy Diversion) seguono il genitore ATTIVO (SF2 talenti attivi, lotto B).
 * - grantLevel cerca il genitore tra i talenti attivi (livello minimo); ripiego sul grezzo solo se nessuno e' attivo.
 * - Con Archetipo Gratuito spento un genitore in slot 'archetype' e' inattivo: ensureCommanderShieldBlock/recalculateCharacter
 *   tolgono la voce concessa e alla riaccensione la ricreano (la voce del genitore non sparisce mai: invariante builder).
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types/character';
import { getClassIdByName } from '../data/classSpecializations';
import { loadContentTranslations } from '../data/i18n';
import { ensureCommanderShieldBlock } from './commanderSimpleFeats';
import { recalculateCharacter } from './characterRecalculator';

beforeAll(async () => { await loadContentTranslations(); });

const GRANT = 'feat:deceptive-tactics:lengthy-diversion';

const entry = (featId: string, slotType: CharacterFeat['slotType'], level: number): CharacterFeat =>
    ({ featId, level, source: slotType === 'archetype' ? 'archetype' : 'class', slotType }) as CharacterFeat;

function commander(feats: CharacterFeat[], freeArchetype: boolean, level = 10): Character {
    return {
        ...createEmptyCharacter(),
        level,
        classId: getClassIdByName('Commander')!,
        feats,
        variantRules: freeArchetype ? { freeArchetype: true } : undefined,
    } as Character;
}

const granted = (c: Character) => (c.feats ?? []).filter(f => f.grantedBy === GRANT);

describe('Comandante: Lengthy Diversion segue il Deceptive Tactics attivo', () => {
    it('genitore inattivo (L2, archetype) + genitore di classe attivo (L4): la concessione nasce al L4, non al L2', () => {
        const c = ensureCommanderShieldBlock(commander([
            entry('deceptive-tactics', 'archetype', 2),
            entry('deceptive-tactics', 'class', 4),
        ], false));
        const g = granted(c);
        expect(g).toHaveLength(1);
        expect(g[0].featId).toBe('lengthy-diversion');
        expect(g[0].level).toBe(4);
    });

    it('con piu\' genitori attivi vale il livello minimo', () => {
        const c = ensureCommanderShieldBlock(commander([
            entry('deceptive-tactics', 'class', 6),
            entry('deceptive-tactics', 'class', 2),
        ], false));
        expect(granted(c).map(f => f.level)).toEqual([2]);
    });

    it('con Archetipo Gratuito acceso tutti i genitori sono attivi: livello minimo (L2)', () => {
        const c = ensureCommanderShieldBlock(commander([
            entry('deceptive-tactics', 'archetype', 2),
            entry('deceptive-tactics', 'class', 4),
        ], true));
        expect(granted(c).map(f => f.level)).toEqual([2]);
    });

    it('un solo genitore attivo senza altri: livello del genitore', () => {
        const c = ensureCommanderShieldBlock(commander([entry('deceptive-tactics', 'class', 4)], false));
        expect(granted(c).map(f => f.level)).toEqual([4]);
    });

    it('FA spento con unico genitore in slot archetype: nessuna voce concessa; riaccendendo la ricrea; il genitore resta', () => {
        const feats = [entry('deceptive-tactics', 'archetype', 2)];
        const off = recalculateCharacter(commander(feats, false));
        expect(granted(off)).toHaveLength(0);
        expect(off.feats?.some(f => f.featId === 'deceptive-tactics' && f.slotType === 'archetype')).toBe(true);

        const on = recalculateCharacter({ ...off, variantRules: { ...off.variantRules, freeArchetype: true } } as Character);
        expect(granted(on)).toHaveLength(1);
        expect(granted(on)[0].level).toBe(2);

        const offAgain = recalculateCharacter({ ...on, variantRules: { ...on.variantRules, freeArchetype: false } } as Character);
        expect(granted(offAgain)).toHaveLength(0);
        expect(offAgain.feats?.some(f => f.featId === 'deceptive-tactics' && f.slotType === 'archetype')).toBe(true);
    });
});
