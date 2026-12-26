/**
 * RollOption `toggleable: 'totm'` (bersaglio del momento): mai accesa di default. Il +1 circostanza a CA e TS di Twitchy (Goblin) vale solo
 * contro i pericoli (`origin:type:hazard`): non sta nel totale fisso, e' un modificatore condizionato sul tiro. Una RollOption normale
 * (non totm) resta com'era. L'audit su tutte le sorgenti: src/audit/totmRollOption.audit.test.ts.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types/character';
import { ancestries, classes } from '../data';
import { it as itStrings } from '../i18n/it';
import { recalculateCharacter } from './characterRecalculator';
import { buildSheetFacts } from './activeRules';
import { collectSituationalEffects, listOptionalRollModifiers } from './situationalEffects';

const withFeat = (featId: string, ancestryName?: string): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level: 5,
    ancestryId: ancestryName ? ancestries.find(a => a.name === ancestryName)!.id : undefined,
    feats: [{ featId, level: 1, source: 'ancestry' }],
} as Character);

const buffIds = (c: Character): string[] => (c.buffs ?? []).map(b => b.id);

describe('Twitchy (Goblin): +1 circostanza a CA e TS contro i pericoli', () => {
    const goblin = withFeat('twitchy', 'Goblin');

    it('il +1 non e\' nel totale fisso di CA e TS; la CA e le TS di base restano quelle del personaggio senza il talento', () => {
        expect(buffIds(goblin)).not.toContain('feat:twitchy:ac');
        expect(buffIds(goblin)).not.toContain('feat:twitchy:all-saves');
        // la spunta dell'iniziativa e' un'altra regola (toggleable: true) e resta com'era
        expect(buffIds(goblin)).toContain('feat:twitchy:initiative');
    });

    it('il +1 compare come modificatore condizionato sul tiro, con la condizione «pericolo»', () => {
        const mod = collectSituationalEffects(goblin).rollModifiers.find(e => e.source.name === 'Twitchy');
        expect(mod?.bonusSelectors).toEqual(expect.arrayContaining(['ac', 'all-saves']));
        expect(mod?.value).toBe(1);
        expect(mod?.rollAtoms).toEqual(['origin:type:hazard']);
        const optional = listOptionalRollModifiers(goblin).filter(m => m.name === 'Twitchy');
        expect(optional.length).toBeGreaterThan(0);
        expect(optional.every(m => m.bonus === 1 && m.conditions.includes('origin:type:hazard'))).toBe(true);
        expect(itStrings['situational.situation.origin:type:hazard']).toBe('Origine: pericolo');
    });

    it('l\'opzione totm non e\' una roll option accesa, quella toggleable true resta una spunta', () => {
        const facts = buildSheetFacts(goblin);
        expect(facts.rollOptions.has('origin:type:hazard')).toBe(false);
        expect(facts.toggleableOptions.has('origin:type:hazard')).toBe(false);
        expect(facts.toggleableOptions.has('twitchy-initiative')).toBe(true);
    });
});

describe('una RollOption normale (senza toggleable) resta accesa', () => {
    it('Aquatic Pirouette: l\'opzione senza predicato e\' accesa e il modificatore che la legge resta nel totale', () => {
        const c = withFeat('aquatic-pirouette');
        expect(buildSheetFacts(c).rollOptions.has('aquatic-pirouette')).toBe(true);
        expect(buffIds(c)).toContain('feat:aquatic-pirouette:ac');
    });
});
