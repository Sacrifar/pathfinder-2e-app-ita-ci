import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getFeats, getHeritages } from '../data/pf2e-loader';
import { hasInitiativeTiebreak } from './initiativeTiebreak';
import { applyLongRestHP, applyLongRestToHitPoints } from './longRest';
import { computeGeneralFeatStats } from './generalFeatEffects';
import { recalculateSavesAndPerception } from './recalcDefenses';
import { getAdoptedAncestrySlugs, getCountedAncestrySlugs } from './originGrants';
import { getSpellOffGuardTicks } from './strikeActionTicks';
import { getClassIdByName } from '../data/classMetadata';

const featId = (slug: string, raw: boolean) => { const f = getFeats().find(x => x.id === slug)!; expect(f, slug).toBeDefined(); return raw ? (f.rawId || f.id) : f.id; };
const base = (over: Partial<Character> = {}): Character => ({ ...createEmptyCharacter(), level: 5, classId: getClassIdByName('Fighter'), ...over } as Character);

describe('Pilgrim\'s Token: priorita\' nei pareggi d\'iniziativa (lotto F3)', () => {
    const withToken = (raw: boolean, equipment: unknown[]) => base({ feats: [{ featId: featId("pilgrim's-token", raw), level: 1 }], equipment } as unknown as Partial<Character>);
    it.each([[false], [true]])('vale solo con il gettone o un simbolo religioso nell\'inventario (rawId=%s)', (raw) => {
        expect(hasInitiativeTiebreak(withToken(raw, []))).toBe(false);
        expect(hasInitiativeTiebreak(withToken(raw, [{ name: "Pilgrim's Token" }]))).toBe(true);
        expect(hasInitiativeTiebreak(withToken(raw, [{ name: 'Religious Symbol (Wooden)' }]))).toBe(true);
        expect(hasInitiativeTiebreak(withToken(raw, [{ name: 'Rope' }]))).toBe(false);
    });
    it('senza il talento il gettone non basta; sotto il livello del talento non vale', () => {
        expect(hasInitiativeTiebreak(base({ equipment: [{ name: "Pilgrim's Token" }] } as unknown as Partial<Character>))).toBe(false);
        expect(hasInitiativeTiebreak(base({ level: 1, feats: [{ featId: featId("pilgrim's-token", false), level: 2 }], equipment: [{ name: "Pilgrim's Token" }] } as unknown as Partial<Character>))).toBe(false);
    });
});

describe('Hillock Halfling: +livello ai punti ferita del riposo (hp.recoveryAddend, lotto F3)', () => {
    it('applyLongRestHP somma il numero dopo il moltiplicatore, mai sopra il massimo', () => {
        expect(applyLongRestHP(10, 100, 10, 5, 1, 0)).toBe(15);
        expect(applyLongRestHP(10, 100, 10, 5, 1, 5)).toBe(20);
        expect(applyLongRestHP(10, 100, 10, 5, 2, 5)).toBe(25);
        expect(applyLongRestHP(98, 100, 10, 5, 1, 5)).toBe(100);
        expect(applyLongRestToHitPoints({ current: 10, max: 100 }, 10, 5, 1, 5).current).toBe(20);
    });
    it('la scheda con il patrimonio lo legge dal livello', () => {
        const hillock = getHeritages().find(h => h.name === 'Hillock Halfling')!;
        expect(hillock).toBeDefined();
        expect(computeGeneralFeatStats(base({ level: 7, heritageId: hillock.id })).restHealingAddend).toBe(7);
        expect(computeGeneralFeatStats(base({ level: 3, heritageId: hillock.id })).restHealingAddend).toBe(3);
        expect(computeGeneralFeatStats(base()).restHealingAddend ?? 0).toBe(0);
    });
});

describe('Perfection\'s Path: la salvezza scelta sale a maestro (lotto F3)', () => {
    it.each([[false], [true]])('rawId=%s', (raw) => {
        const c = base({ level: 8, feats: [{ featId: featId("perfection's-path", raw), level: 8, choices: ['fortitude'] }] } as unknown as Partial<Character>);
        const out = recalculateSavesAndPerception(c);
        expect(out.saves.fortitude).toBe('master');
        expect(out.saves.reflex).not.toBe('master');
    });
});

describe('Fuori guardia sugli attacchi con incantesimo (EphemeralEffect spell-attack-roll, lotto F3)', () => {
    it.each([['solo-dancer', 'solo-dancer'], ['voice-of-authority', 'voice-of-authority'], ['callow-may', 'callow-may']])('%s: spunta +2 untyped sul tiro dell\'incantesimo, slug e _id', (slug, tickId) => {
        for (const raw of [false, true]) {
            const c = base({ feats: [{ featId: featId(slug, raw), level: 2 }] } as unknown as Partial<Character>);
            const ticks = getSpellOffGuardTicks(c);
            expect(ticks, `${slug} raw=${raw}`).toHaveLength(1);
            expect(ticks[0]).toMatchObject({ id: `spell-off-guard-${tickId}`, bonus: 2, bonusType: 'untyped', selectors: ['spell-attack'] });
        }
    });
    it('senza i talenti nessuna spunta; le spunte di talenti diversi sono alternative', () => {
        expect(getSpellOffGuardTicks(base())).toEqual([]);
        const both = getSpellOffGuardTicks(base({ feats: [{ featId: featId('solo-dancer', false), level: 2 }, { featId: featId('callow-may', false), level: 2 }] } as unknown as Partial<Character>));
        expect(both).toHaveLength(2);
        expect(both[0].exclusiveWith).toContain(both[1].id);
    });
});

describe('Adopted Ancestry / patrimoni versatili: contano come l\'ascendenza (countsAs, lotto F3)', () => {
    const heritage = (name: string) => getHeritages().find(h => h.name === name)!.id;
    it('Aiuvarin conta come elfo e Dromaar come orco (i loro talenti di ascendenza sono disponibili)', () => {
        expect(getCountedAncestrySlugs(base({ heritageId: heritage('Aiuvarin') }))).toEqual(expect.arrayContaining(['elf', 'aiuvarin']));
        expect(getCountedAncestrySlugs(base({ heritageId: heritage('Dromaar') }))).toEqual(expect.arrayContaining(['orc', 'dromaar']));
    });
    it('un patrimonio comune non aggiunge nulla; senza Adopted Ancestry nessuna ascendenza adottata', () => {
        expect(getCountedAncestrySlugs(base({ heritageId: heritage('Hillock Halfling') }))).toEqual([]);
        expect(getAdoptedAncestrySlugs(base())).toEqual([]);
    });
    it('Adopted Ancestry con la scelta salvata conta l\'ascendenza adottata (slug e _id)', () => {
        for (const raw of [false, true]) {
            const c = base({ feats: [{ featId: featId('adopted-ancestry', raw), level: 1, choices: ['dwarf'] }] } as unknown as Partial<Character>);
            expect(getCountedAncestrySlugs(c)).toContain('dwarf');
        }
    });
});
