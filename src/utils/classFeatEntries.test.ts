import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types/character';
import { getFeats } from '../data/pf2e-loader';
import { getClassFeatEntries, getClassFeatIds } from './classFeatEntries';
import { getGunslingerFeatCount, getGunslingerFeats } from './gunslingerSimpleFeats';
import { getInventorFeatCount, getInventorFeats } from './inventorSimpleFeats';
import { getAllRogueFeats } from './rogueSimpleFeats';
import { getSummonerFeatCount, getSummonerFeats } from './summonerSimpleFeats';
import { getSwashbucklerFeatCount, getSwashbucklerFeats } from './swashbucklerSimpleFeats';

/** Due talenti distinti del tratto, presi dai dati (niente id scritti a mano). */
const twoFeats = (trait: string) => {
    const found = getFeats().filter(f => f.traits.includes(trait) && !!f.rawId && f.level <= 2);
    expect(found.length, `talenti ${trait}`).toBeGreaterThanOrEqual(2);
    return [found[0], found[1]];
};

const withFeats = (level: number, feats: Array<Partial<Character['feats'][number]>>): Character => ({
    ...createEmptyCharacter(),
    level,
    feats: feats.map(f => ({ source: 'class', slotType: 'class', ...f })),
} as unknown as Character);

describe('getClassFeatEntries (regola comune dei talenti di classe nei modali)', () => {
    const [a, b] = twoFeats('rogue');
    const opts = { trait: 'rogue' };

    it('slug e _id della stessa voce (stesso livello e slot) → una riga', () => {
        const c = withFeats(5, [{ featId: a.rawId!, level: 4 }, { featId: a.id, level: 4 }]);
        expect(getClassFeatEntries(c, opts)).toHaveLength(1);
    });

    it('due prese legittime dello stesso talento a livelli diversi → due righe', () => {
        const c = withFeats(6, [{ featId: a.rawId!, level: 2 }, { featId: a.rawId!, level: 4 }]);
        expect(getClassFeatEntries(c, opts).map(e => e.level)).toEqual([2, 4]);
        // a livello 3 la presa del 4 è nascosta, non cancellata
        expect(getClassFeatEntries({ ...c, level: 3 }, opts)).toHaveLength(1);
        expect(c.feats).toHaveLength(2);
    });

    it('scartare le voci sopra il livello, i talenti senza il tratto e gli slot esclusi', () => {
        const other = getFeats().find(f => !f.traits.includes('rogue') && !!f.rawId)!;
        const c = withFeats(5, [
            { featId: a.rawId!, level: 4 },
            { featId: b.rawId!, level: 6 },
            { featId: other.rawId!, level: 1 },
            { featId: a.id, level: 1, slotType: 'general' },
        ]);
        expect(getClassFeatIds(c, { ...opts, excludeSlotTypes: ['general'] })).toEqual([a.rawId]);
    });

    it('slot archetipo: con Archetipo Gratuito spento la voce (e il figlio concesso solo da lei) non compare e il contatore scende; acceso compare', () => {
        const feats = [
            { featId: a.rawId!, level: 2 },
            { featId: b.rawId!, level: 2, slotType: 'archetype' as const },
        ];
        const off = withFeats(5, feats);
        off.variantRules = { ...off.variantRules, freeArchetype: false };
        expect(getClassFeatIds(off, opts)).toEqual([a.rawId]);
        const on = { ...off, variantRules: { ...off.variantRules, freeArchetype: true } };
        expect(getClassFeatIds(on, opts)).toEqual([a.rawId, b.rawId]);
        // builder: niente si cancella
        expect(off.feats).toHaveLength(2);
        // concesso da un privilegio (non da una voce dei talenti) resta attivo anche con FA spento
        const granted = withFeats(5, [{ featId: b.rawId!, level: 2, slotType: 'archetype', source: 'bonus', grantedBy: 'eldritch-trickster' }]);
        expect(getClassFeatIds(granted, { ...opts, onlyClassSource: false })).toEqual([b.rawId]);
    });

    it('figlio concesso solo da una voce archetipo (grantedBy = slug del concedente, source bonus): segue il concedente', () => {
        const found = getFeats().filter(f => f.traits.includes('rogue') && !!f.rawId && f.level <= 2);
        expect(found.length).toBeGreaterThanOrEqual(3);
        const [x, parent, kid] = found;
        const feats = [
            { featId: x.rawId!, level: 2 },
            { featId: parent.rawId!, level: 2, slotType: 'archetype' as const },
            { featId: kid.rawId!, level: 2, slotType: 'archetype' as const, source: 'bonus' as const, grantedBy: parent.id },
        ];
        const off = withFeats(5, feats);
        off.variantRules = { ...off.variantRules, freeArchetype: false };
        const all = { trait: 'rogue', onlyClassSource: false };
        expect(getClassFeatIds(off, all)).toEqual([x.rawId]);
        const on = { ...off, variantRules: { ...off.variantRules, freeArchetype: true } };
        expect(getClassFeatIds(on, all)).toEqual([x.rawId, parent.rawId, kid.rawId]);
        // concedente concesso a sua volta da un privilegio: attivo, quindi anche il figlio
        const active = withFeats(5, [
            { featId: parent.rawId!, level: 2, slotType: 'archetype', source: 'bonus', grantedBy: 'eldritch-trickster' },
            feats[2],
        ]);
        expect(getClassFeatIds(active, all)).toEqual([parent.rawId, kid.rawId]);
    });

    it('livello della voce mancante: ripiego sul livello del talento', () => {
        const high = getFeats().find(f => f.traits.includes('rogue') && !!f.rawId && f.level >= 6)!;
        const c = withFeats(5, [{ featId: high.rawId!, level: undefined as unknown as number }]);
        expect(getClassFeatEntries(c, opts)).toHaveLength(0);
        expect(getClassFeatEntries({ ...c, level: high.level }, opts)).toHaveLength(1);
    });
});

describe.each([
    { nome: 'Gunslinger', trait: 'gunslinger', list: getGunslingerFeats, count: getGunslingerFeatCount },
    { nome: 'Inventor', trait: 'inventor', list: getInventorFeats, count: getInventorFeatCount },
    { nome: 'Rogue', trait: 'rogue', list: getAllRogueFeats, count: (c: Character) => getAllRogueFeats(c).length },
    { nome: 'Summoner', trait: 'summoner', list: getSummonerFeats, count: getSummonerFeatCount },
    { nome: 'Swashbuckler', trait: 'swashbuckler', list: getSwashbucklerFeats, count: getSwashbucklerFeatCount },
])('$nome: talenti di classe per livello', ({ trait, list, count }) => {
    const [early, late] = twoFeats(trait);
    const feats = [{ featId: early.rawId!, level: 4 }, { featId: late.rawId!, level: 6 }];

    it('PG L5: solo il talento preso a L4; contatore coerente', () => {
        const c = withFeats(5, feats);
        expect(list(c)).toEqual([early.rawId]);
        expect(count(c)).toBe(1);
    });

    it('PG L6: entrambi; scendendo a L5 la scheda non perde il talento del 6, risalendo torna', () => {
        const c = withFeats(6, feats);
        expect(list(c)).toEqual([early.rawId, late.rawId]);
        expect(count(c)).toBe(2);
        const down = { ...c, level: 5 };
        expect(down.feats).toHaveLength(2);
        expect(list({ ...down, level: 6 })).toHaveLength(2);
    });
});
