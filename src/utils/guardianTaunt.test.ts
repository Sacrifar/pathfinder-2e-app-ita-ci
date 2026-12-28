import { afterEach, expect, it, vi } from 'vitest';
import { createEmptyCharacter, type Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { activateStance, addTaunt, clearAllTaunts, deactivateStance, getMaxTaunts, getTauntPenalty, removeBodyguardCharge, removeTaunt,
    setBodyguardCharge } from './guardianTaunt';

afterEach(() => { vi.useRealTimers(); });

function group(featId: string): Character {
    vi.useFakeTimers();
    vi.setSystemTime(0);
    const guardian: Character = { ...createEmptyCharacter(), level: 8, classId: getClassIdByName('Guardian')!,
        feats: [{ featId, level: 8, source: 'class' }] };
    return ['a', 'b', 'c'].reduce((c, id) => addTaunt(c, id), guardian);
}
const ids = (c: Character) => c.guardianTaunt!.activeTaunts!.map(t => t.targetId);

for (const featId of ['group-taunt', 'i991vEx2T7y5L6Ke']) {
    it(`${featId} conserva la scheda iniziale anche riprovocando a elenco pieno`, () => {
        const c = group(featId);
        const original = structuredClone(c.guardianTaunt);
        vi.setSystemTime(1000);
        const again = addTaunt(c, 'b', 'altro nome');
        expect.soft(c.guardianTaunt).toEqual(original);
        expect(again.guardianTaunt!.activeTaunts).toEqual(original!.activeTaunts!.map(t =>
            t.targetId === 'b' ? { ...t, targetName: 'altro nome', startedAt: new Date(1000).toISOString() } : t));
    });

    it(`${featId} scarta il primo a parità di data, contando il rinnovo`, () => {
        const c = group(featId);
        vi.setSystemTime(1000);
        const refreshed = addTaunt(c, 'a');
        expect.soft(ids(refreshed)).toEqual(['a', 'b', 'c']);
        const next = addTaunt(refreshed, 'd');
        expect(ids(next)).toEqual(['a', 'c', 'd']);
        expect(ids(refreshed)).toEqual(['a', 'b', 'c']);
        expect(ids(addTaunt(next, 'e'))).toEqual(['a', 'd', 'e']);
    });

    it(`${featId} sotto soglia riduce solo alla provocazione successiva e conserva il bersaglio scelto`, () => {
        const low = { ...group(featId), level: 7 };
        expect(getMaxTaunts(low)).toBe(1);
        for (const id of ['d', 'b']) {
            const next = addTaunt(low, id);
            expect.soft(ids(next)).toEqual([id]);
            expect.soft(next.guardianTaunt!.maxTaunts).toBe(1);
        }
        expect(ids(low)).toEqual(['a', 'b', 'c']);
        expect(getMaxTaunts({ ...low, level: 8 })).toBe(3);
    });
}

/** Un guardiano di 1° con il protetto e una provocazione, congelato: chi prova a modificarlo si ferma con un errore. */
function congelato(): Character {
    const congela = <T>(valore: T): T => {
        if (valore && typeof valore === 'object') Object.values(Object.freeze(valore)).forEach(congela);
        return valore;
    };
    const c: Character = { ...createEmptyCharacter(), level: 1, classId: getClassIdByName('Guardian')!, feats: [{ featId: 'bodyguard', level: 1, source: 'class' }] };
    return congela(structuredClone(setBodyguardCharge(addTaunt(c, 'orco', 'Orco'), 'kyra', 'Kyra')));
}

const azioni: Record<string, (c: Character) => Character> = {
    'provocare un altro': c => addTaunt(c, 'goblin'),
    'riprovocare lo stesso': c => addTaunt(c, 'orco'),
    'togliere una provocazione': c => removeTaunt(c, 'orco'),
    'cancellare tutte le provocazioni': clearAllTaunts,
    'scegliere il protetto': c => setBodyguardCharge(c, 'ezren', 'Ezren'),
    'togliere il protetto': removeBodyguardCharge,
    'attivare una posizione': c => activateStance(c, 'covering-stance'),
    'disattivare la posizione': deactivateStance,
};
for (const [nome, azione] of Object.entries(azioni)) {
    it(`${nome}: il personaggio di partenza resta com'era`, () => {
        const c = congelato();
        const prima = structuredClone(c);
        const dopo = azione(c);
        expect(c).toEqual(prima);
        expect(dopo).not.toBe(c);
        expect(dopo.guardianTaunt).not.toBe(c.guardianTaunt);
    });
}

it('la penalita\' e\' -1, -2 contro il protetto, nessuna per chi non e\' provocato', () => {
    const c = congelato();
    expect(getTauntPenalty(c, 'orco')).toBe(-1);
    expect(getTauntPenalty(c, 'orco', true)).toBe(-2);
    expect(getTauntPenalty(c, 'goblin', true)).toBe(0);
    expect(getTauntPenalty(removeBodyguardCharge(c), 'orco', true)).toBe(-1);
});
