/**
 * Lotto 2G, T01: Traditional Resistances («the same tradition as your lineage») legge la tradizione dalla scelta del retaggio
 * Dragonblood ({actor|flags.system.dragonblood.tradition}). Con la scelta fatta la riga dice la tradizione, senza scelta non c'è.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { heritages } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { collectSituationalEffects, getOptionalRollModifiers } from './situationalEffects';
import { getOriginChoices } from './originGrants';
import { formatRollAtoms, type RollAtomContext } from './rollAtomLabel';
import { resolveAtomEntityName } from '../hooks/useRollAtomFormatter';
import { it as itDict } from '../i18n/it';

const dragonblood = () => heritages.find(h => h.name === 'Dragonblood')!;
/** Il valore che il modale della scelta salva in `heritageChoices`: quello delle opzioni di getOriginChoices */
const exemplar = (tradition: string): string => {
    const choice = getOriginChoices('heritage', dragonblood().id).find(c => c.flag === 'dragonblood')!;
    return choice.options.find(o => (JSON.parse(o.value) as { tradition: string }).tradition === tradition)!.value;
};
const ticks = (c: Character) => getOptionalRollModifiers(c, 'ac').filter(m => JSON.stringify(m).includes('Traditional Resistances'));
const sheet = (extra: Partial<Character>): Character => {
    const f = getFeats().find(x => x.name === 'Traditional Resistances')!;
    return recalculateCharacter({
        ...createEmptyCharacter(), level: 5, heritageId: dragonblood().id,
        feats: [{ featId: f.rawId || f.id, level: 5, source: 'ancestry', slotType: 'ancestry' }], ...extra,
    } as Character);
};
const rows = (c: Character) => {
    const all = collectSituationalEffects(c);
    return [...all.groups.flatMap(g => g.effects), ...all.rollModifiers].filter(e => e.source.name === 'Traditional Resistances');
};
const t = (k: string) => (itDict as Record<string, string>)[k] ?? k;
const ctx: RollAtomContext = { t, language: 'it', entityName: (kind, slug) => resolveAtomEntityName(kind, slug, 'it', t) };

describe('Traditional Resistances e la tradizione del retaggio', () => {
    it('con l’esemplare scelto le condizioni nominano la tradizione, senza segnaposto', () => {
        const found = rows(sheet({ heritageChoices: { dragonblood: exemplar('arcane') } }));
        expect(found.length).toBeGreaterThan(0);
        for (const row of found) {
            expect(row.rollAtoms.join(' ')).not.toContain('{');
            expect(row.rollAtoms).toContain('item:trait:arcane');
            expect(row.rollAtoms).toContain('spellcasting:arcane');
        }
        expect(formatRollAtoms(found[0].rollAtoms, ctx)).toContain('Effetto con tratto: Arcano');
    });

    it('la spunta della CA c’è con l’esemplare scelto e non c’è senza', () => {
        const on = ticks(sheet({ heritageChoices: { dragonblood: exemplar('arcane') } }));
        // il +1 e il suo +2 contro sonno e paralisi (AdjustModifier), alternativi
        expect(on.map(m => m.bonus)).toEqual([1, 2]);
        for (const m of on) {
            expect(m.conditions).toContain('item:trait:arcane');
            expect((m.conditions ?? []).join(' ')).not.toContain('{');
        }
        expect(ticks(sheet({}))).toEqual([]);
    });

    it('la tradizione segue la scelta', () => {
        for (const row of rows(sheet({ heritageChoices: { dragonblood: exemplar('primal') } }))) expect(row.rollAtoms).toContain('item:trait:primal');
    });

    it('senza la scelta nessuna riga aspetta un segnaposto', () => {
        expect(rows(sheet({})).filter(r => r.rollAtoms.some(a => a.includes('{')))).toEqual([]);
        expect(rows(sheet({}))).toEqual([]);
    });
});
