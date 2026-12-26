// B723: la voce specchio del talento temporaneo deve essere la stessa dopo migrateCharacter e dopo il ricalcolo (il file si assesta).
import { describe, it, expect, vi } from 'vitest';
import type { CustomFeat } from '../types/customPack';
import { emptyCustomPack, resetCustomPackCache, setCustomPack } from './customPack';
import { createEmptyCharacter, migrateCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { classes } from '../data';
import { recalculateCharacter } from './characterRecalculator';
import { getCombatFlexibilityMaxLevels, getEligibleFlexibilityFeats, setTemporaryFeat, COMBAT_FLEXIBILITY_SOURCE } from './fighterCombatFlexibility';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { prepareCharacterUpdate } from './characterUpdate';
import { personaggio, talento } from '../pages/personaggioTestUtils';

const fighterId = classes.find(c => c.name === 'Fighter')!.id;
const own = (featId: string, level: number): CharacterFeat =>
    ({ featId, level, source: 'class', slotType: 'class', choices: [] });

const build = (level: number, feats: CharacterFeat[]): Character => ({
    ...createEmptyCharacter(), classId: fighterId, level, feats,
} as Character);

const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));

describe('Versatilità con i gradi del livello attuale', () => {
    it('solo una casella precedente valida può fornire il grado richiesto, anche dopo un cambio del pacchetto', () => {
        const storage = new Map<string, string>();
        vi.stubGlobal('localStorage', { getItem: (k: string) => storage.get(k) ?? null,
            setItem: (k: string, v: string) => storage.set(k, v), removeItem: (k: string) => storage.delete(k) });
        resetCustomPackCache();
        try {
            const first: CustomFeat = {
                id: 'custom:training', name: 'Training', description: '', traits: ['fighter'], actionType: 'passive',
                level: 1, timesTakable: 1, requirements: [],
                effects: [{ kind: 'set-proficiency', category: 'skill', name: 'Occultism', rank: 'master' }],
            };
            const second: CustomFeat = {
                ...first, id: 'custom:practice', name: 'Practice',
                requirements: [{ type: 'proficiency', skill: 'Occultism', rank: 'master' }],
                effects: [{ kind: 'set-proficiency', category: 'skill', name: 'Arcana', rank: 'master' }],
            };
            setCustomPack({ ...emptyCustomPack(), feats: [first, second] });
            const pg = personaggio('Fighter', { level: 15 });
            const offered = (c: Character, i: number) => getEligibleFlexibilityFeats(c, i).map(f => f.id);
            expect(offered(pg, 1)).not.toContain(second.id);
            const picked = setTemporaryFeat(pg, 0, first.id);
            expect(offered(picked, 1)).toContain(second.id);
            const both = prepareStoredCharacter(clone(setTemporaryFeat(picked, 1, second.id)));
            const active = (c: Character) => c.feats.filter(f => f.grantedBy === COMBAT_FLEXIBILITY_SOURCE).map(f => f.featId);
            expect(active(both)).toEqual([first.id, second.id]);
            expect(active(recalculateCharacter(setTemporaryFeat(both, 0, null)))).toEqual([]);
            // Stale ranks from the previously valid pair must not start a cycle.
            setCustomPack({ ...emptyCustomPack(), feats: [{ ...first,
                requirements: [{ type: 'proficiency', skill: 'Arcana', rank: 'master' }] }, second] });
            expect(offered(both, 0)).not.toContain(first.id);
            const cycle = recalculateCharacter(both);
            expect(active(cycle)).toEqual([]);
            expect(cycle.fighterFlexibility).toEqual(both.fighterFlexibility);
            expect(recalculateCharacter(cycle)).toEqual(cycle);
        } finally {
            vi.unstubAllGlobals();
            resetCustomPackCache();
        }
    });

    for (const level of [9, 12, 15, 18, 20]) {
        it(`ogni offerta al ${level}° si riapre e torna attiva in un solo ricalcolo`, () => {
            const base = personaggio('Fighter', { level, feats: [talento('Ultimate Flexibility', 20)] });
            const missing: string[] = [];
            for (const position of getCombatFlexibilityMaxLevels(base).keys()) {
                const options = getEligibleFlexibilityFeats(base, position);
                expect(options.map(f => f.id)).toEqual(expect.arrayContaining(['pain-tolerance', 'inured-to-alchemy', 'blind-fight']));
                for (const feat of options) {
                    const selected = setTemporaryFeat(base, position, feat.id);
                    const active = (c: Character) => c.feats.some(f => f.grantedBy === COMBAT_FLEXIBILITY_SOURCE && f.featId === (feat.rawId || feat.id));
                    const saved = prepareCharacterUpdate(selected);
                    const opened = prepareStoredCharacter(clone(saved));
                    const down = recalculateCharacter({ ...opened, level: 1 });
                    const back = recalculateCharacter({ ...down, level });
                    const again = recalculateCharacter(back);
                    const high = recalculateCharacter({ ...back, level: 20 });
                    const returned = recalculateCharacter({ ...high, level });
                    const label = `${position + 1} ${feat.name}`;
                    if (!active(saved)) missing.push(label + ' scelta');
                    if (!active(opened)) missing.push(label + ' riapertura');
                    if (active(down) || !active(back)) missing.push(label + ' livello');
                    if (!active(high) || !active(returned)) missing.push(label + ' discesa');
                    if (JSON.stringify(again) !== JSON.stringify(back)) missing.push(label + ' secondo ricalcolo');
                }
            }
            expect(missing).toEqual([]);
        }, 90000);
    }

    for (const level of [1, 5, 8]) {
        it(`Blind-Fight torna subito dal ${level}° al 9° anche con slug salvato`, () => {
            const pg = personaggio('Fighter', { level, fighterFlexibility: {
                temporaryFeats: [{ featId: 'blind-fight', level: 8, sourceDate: '2026-12-26' }], lastUpdateDate: '2026-12-26',
            } });
            const up = recalculateCharacter({ ...pg, level: 9 });
            expect(up.feats).toContainEqual(expect.objectContaining({ featId: 'blind-fight', grantedBy: COMBAT_FLEXIBILITY_SOURCE }));
            expect(recalculateCharacter(up)).toEqual(up);
        });
    }
});

describe('B723: Combat Flexibility si assesta (migrazione e ricalcolo danno la stessa voce)', () => {
    it('L9: voce specchio con slotType bonus, migrate dopo recalc e secondo recalc identici', () => {
        const base = build(9, [own('combat-flexibility', 9)]);
        const chosen = setTemporaryFeat(base, 0, 'exacting-strike');
        const slot = chosen.fighterFlexibility?.temporaryFeats ?? [];
        expect(slot.length).toBe(1);

        const r1 = recalculateCharacter(migrateCharacter(clone(chosen)));
        const mirror = r1.feats.filter(f => f.grantedBy === COMBAT_FLEXIBILITY_SOURCE);
        expect(mirror).toHaveLength(1);
        expect(mirror[0].slotType).toBe('bonus');

        const reloaded = migrateCharacter(clone(r1));
        expect(reloaded.feats).toEqual(r1.feats);
        const r2 = recalculateCharacter(clone(reloaded));
        expect(r2.feats).toEqual(r1.feats);
    });
});
