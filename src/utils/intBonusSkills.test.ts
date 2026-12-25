/** Abilità di Intelligenza dei livelli successivi: conferma della finestra e scelte dei livelli dormienti */
import { describe, expect, it } from 'vitest';
import { applyIntBonusSkills, getIntBonusPickCollisions, getIntBonusUnavailableSkills } from './intBonusSkills';
import { recalculateCharacter } from './characterRecalculator';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { createEmptyCharacter, type Character } from '../types';
import { ancestries, backgrounds, classes } from '../data';
import { buildLevelSections, isChoicePending } from '../components/desktop/levelSections';

const rank = (character: Character, name: string) => character.skills.find(s => s.name === name)?.proficiency;
const deepFreeze = <T,>(value: T): T => {
    if (value && typeof value === 'object') {
        for (const inner of Object.values(value)) deepFreeze(inner);
        Object.freeze(value);
    }
    return value;
};
/** Le righe del piano della scheda, come le costruisce la barra laterale */
const planRows = (character: Character) => buildLevelSections({
    character, t: ((key: string) => key) as never, language: 'it', getName: ((e: { name: string; nameIt?: string }) => e.nameIt || e.name) as never,
    choiceSummary: (() => '') as never, ancestryName: '', className: '', secondaryClassName: null, backgroundName: '', heritageName: '',
    selectedAncestry: ancestries.find(a => a.id === character.ancestryId), selectedBackground: backgrounds.find(b => b.id === character.backgroundId),
    selectedClass: classes.find(c => c.id === character.classId), onOpenSelection: () => undefined, openChoiceModal: () => undefined,
}).flatMap(section => section.choices);
const withGradual = (c: Character, on: boolean): Character => recalculateCharacter({ ...c, variantRules: { ...c.variantRules!, gradualAbilityBoosts: on } });

describe('abilità di Intelligenza dei livelli dormienti', () => {
    it('correttivo R3: cambiare la scelta del 10° a variante spenta non cancella quella del 2°, che torna con la variante', () => {
        const empty = createEmptyCharacter();
        // Intelligenza 14 al 1°, aumenti graduali al 2° (16) e al 10° (18): una scelta per livello
        const on = withGradual({
            ...empty, level: 10, abilityBaseScores: { int: 14 }, intBonusSkills: { 2: ['Arcana'], 10: ['Crafting'] },
            abilityBoosts: { ...empty.abilityBoosts, levelUp: { 2: ['int'], 10: ['int'] } },
        }, true);
        expect([rank(on, 'Arcana'), rank(on, 'Crafting')]).toEqual(['trained', 'trained']);
        // variante spenta e scheda riaperta: il 2° dorme, il 10° (14 → 16) paga ancora
        const off = prepareStoredCharacter(JSON.parse(JSON.stringify(withGradual(on, false))));
        expect(rank(off, 'Arcana')).toBe('untrained');
        expect(off.intBonusSkills).toEqual({ 2: ['Arcana'], 10: ['Crafting'] });
        // la scelta dormiente continua a occupare la sua abilità nella finestra del 10° (correttivo 2, R14): riaccesa la
        // variante, due posti con la stessa abilità ne addestrerebbero una sola
        expect(getIntBonusUnavailableSkills(off, 10).has('arcana')).toBe(true);
        // la finestra del 10° conferma Medicina (passa tutte le scelte salvate, come IntBonusSkillModal); l'ingresso non cambia (R15)
        const frozen = deepFreeze(JSON.parse(JSON.stringify(off)) as Character);
        const changed = applyIntBonusSkills(frozen, { ...off.intBonusSkills, 10: ['Medicine'] });
        expect(rank(frozen, 'Arcana')).toBe('untrained');
        expect(changed.intBonusSkills).toEqual({ 2: ['Arcana'], 10: ['Medicine'] });
        expect([rank(changed, 'Arcana'), rank(changed, 'Medicine'), rank(changed, 'Crafting')]).toEqual(['untrained', 'trained', 'untrained']);
        // riaccesa la variante, Arcano torna
        const back = withGradual(changed, true);
        expect([rank(back, 'Arcana'), rank(back, 'Medicine')]).toEqual(['trained', 'trained']);
    });

    it('correttivo 2, R14: la stessa abilità salvata in due livelli è un doppione, nella finestra e nel piano, anche dormiente', () => {
        const empty = createEmptyCharacter();
        const on = withGradual({
            ...empty, level: 10, abilityBaseScores: { int: 14 }, intBonusSkills: { 2: ['Arcana'], 10: ['Arcana'] },
            abilityBoosts: { ...empty.abilityBoosts, levelUp: { 2: ['int'], 10: ['int'] } },
        }, true);
        // entrambi i livelli pagano: le due caselle chiedono un'abilità diversa, il dato resta salvato
        expect(getIntBonusPickCollisions(on, 10)).toEqual(['arcana']);
        expect(getIntBonusPickCollisions(on, 2)).toEqual(['arcana']);
        expect(on.intBonusSkills).toEqual({ 2: ['Arcana'], 10: ['Arcana'] });
        const rows = planRows(on).filter(r => r.id === 'intBonusSkills2' || r.id === 'intBonusSkills10');
        expect(rows).toHaveLength(2);
        expect(rows.every(isChoicePending)).toBe(true);
        // a variante spenta il 2° dorme ma conta lo stesso: il 10° resta da correggere
        const off = withGradual(on, false);
        expect(getIntBonusPickCollisions(off, 10)).toEqual(['arcana']);
        expect(isChoicePending(planRows(off).find(r => r.id === 'intBonusSkills10')!)).toBe(true);
        // cambiata l'abilità del 10°, nessun doppione
        const fixed = applyIntBonusSkills(on, { 2: ['Arcana'], 10: ['Medicine'] });
        expect(getIntBonusPickCollisions(fixed, 10)).toEqual([]);
        expect(planRows(fixed).filter(r => r.id.startsWith('intBonusSkills')).some(isChoicePending)).toBe(false);
    });

    it('una scelta di un livello che non ha aumenti di Intelligenza con nessuna delle due regole va via', () => {
        const empty = createEmptyCharacter();
        const c = recalculateCharacter({
            ...empty, level: 10, abilityBaseScores: { int: 14 }, intBonusSkills: { 5: ['Arcana'] },
            abilityBoosts: { ...empty.abilityBoosts, levelUp: { 5: ['str', 'dex', 'con', 'wis'] } },
        });
        expect(applyIntBonusSkills(c, { ...c.intBonusSkills }).intBonusSkills).toEqual({});
    });
});
