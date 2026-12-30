import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getFeatById } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';

/**
 * Talenti d'archetipo (12°) la cui description è solo «il tuo grado in <tiro salvezza / Percezione> diventa maestro» e il cui JSON dichiara
 * `subfeatures.proficiencies.<stat>.rank = 3` (nessuna regola): il grado lo applica recalculateSavesAndPerception leggendo le subfeatures.
 * Nessuna delle otto description ha condizioni o un successo che diventa critico: «esperto in …» è solo prerequisito.
 * La fixture di base è un Mago, che al 12° è «esperto» in tutte e quattro le statistiche (la sonda lo asserisce): così ogni riga cambia davvero.
 */
type Stat = 'fortitude' | 'reflex' | 'will' | 'perception';
interface Row { slug: string; stat: Stat; /** Classe che al 12° ha GIÀ maestro in quella statistica */ higher: string }
const ROWS: Row[] = [
    { slug: 'juggernaut\'s-fortitude', stat: 'fortitude', higher: 'Fighter' },
    { slug: 'ironclad-fortitude', stat: 'fortitude', higher: 'Fighter' },
    { slug: 'evasiveness', stat: 'reflex', higher: 'Rogue' },
    { slug: 'resolute', stat: 'will', higher: 'Bard' },
    { slug: 'eagle-eye', stat: 'perception', higher: 'Fighter' },
    { slug: 'master-spotter-investigator', stat: 'perception', higher: 'Fighter' },
    { slug: 'master-spotter', stat: 'perception', higher: 'Fighter' },
    { slug: 'master-spotter-ranger', stat: 'perception', higher: 'Fighter' },
];
const STATS: Stat[] = ['fortitude', 'reflex', 'will', 'perception'];

const read = (c: Character, stat: Stat): string => (stat === 'perception' ? c.perception : c.saves[stat]) as string;
const sheet = (className: string, level: number, featId?: string, feat: Record<string, unknown> = {}, over: Partial<Character> = {}): Character =>
    recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName(className)!, level,
        feats: featId ? [{ featId, level: 12, source: 'archetype' as const, ...feat }] : [],
        ...over,
    } as unknown as Character);

describe('grado di tiro salvezza / Percezione da subfeatures.proficiencies', () => {
    it('la tabella ha una riga per ognuno degli 8 talenti e ognuno ha davvero la subfeature a maestro (rank 3)', () => {
        expect(ROWS).toHaveLength(8);
        for (const r of ROWS) {
            const f = getFeatById(r.slug);
            expect(f, `${r.slug} non è nei dati`).toBeDefined();
            expect((f!.subfeatures as { proficiencies?: Record<string, { rank?: number }> } | undefined)?.proficiencies?.[r.stat]?.rank, r.slug).toBe(3);
        }
    });

    it('la fixture di base: il Mago al 12° è esperto in tutte e quattro le statistiche', () => {
        const w = sheet('Wizard', 12);
        for (const s of STATS) expect(read(w, s), s).toBe('expert');
    });

    it.each(ROWS.map(r => [r.slug, r] as const))('%s: esperto → maestro (slug e _id), le altre statistiche invariate', (_s, r) => {
        const without = sheet('Wizard', 12);
        for (const id of [r.slug, getFeatById(r.slug)!.rawId!]) {
            const c = sheet('Wizard', 12, id);
            expect(read(c, r.stat), `${r.stat} con ${id}`).toBe('master');
            for (const s of STATS.filter(x => x !== r.stat)) expect(read(c, s), `${s} non deve cambiare`).toBe(read(without, s));
        }
    });

    it.each(ROWS.map(r => [r.slug, r] as const))('%s: è un upgrade, non un downgrade (%s)', (_s, r) => {
        const base = sheet(r.higher, 12);
        expect(read(base, r.stat), `${r.higher} deve già essere almeno maestro`).toBe('master');
        expect(read(sheet(r.higher, 12, r.slug), r.stat)).toBe('master');
    });

    it('un grado leggendario resta leggendario (Ladro 14°, Riflessi)', () => {
        expect(read(sheet('Rogue', 14), 'reflex')).toBe('legendary');
        expect(read(sheet('Rogue', 14, 'evasiveness'), 'reflex')).toBe('legendary');
    });

    it.each(ROWS.map(r => [r.slug, r] as const))('%s: talento sopra il livello del personaggio → nessun effetto, e tornando su torna (builder)', (_s, r) => {
        const low = sheet('Wizard', 11, r.slug);
        expect(read(low, r.stat)).toBe('expert');
        expect(low.feats).toHaveLength(1);
        expect(read(recalculateCharacter({ ...low, level: 12 } as Character), r.stat)).toBe('master');
    });

    it.each(ROWS.map(r => [r.slug, r] as const))('%s: archetipo spento (slot archetipo senza Free Archetype) → nessun effetto; con Free Archetype sì', (_s, r) => {
        const slotted = { slotType: 'archetype' };
        expect(read(sheet('Wizard', 12, r.slug, slotted), r.stat)).toBe('expert');
        expect(read(sheet('Wizard', 12, r.slug, slotted, { variantRules: { freeArchetype: true } } as unknown as Partial<Character>), r.stat)).toBe('master');
    });
});
