/**
 * QA F-14. Player Core / description of «Devotion Spells»: il Campione sceglie Scudi dello Spirito OPPURE l'incantesimo del canale
 * della sua divinità (Imposizione delle Mani se permette «heal», Tocco del Vuoto se permette «harm»). Solo gli incantesimi del canale
 * richiedono una divinità: Scudi dello Spirito, quando è scelto, vale anche senza (e quindi ci sono Incantesimi di focalizzazione e riserva).
 * Senza divinità e senza scelta non c'è ancora nulla da dare (nessun canale da leggere): resta com'era.
 */
import { describe, expect, it } from 'vitest';
import { getClassIdByName } from '../data/classMetadata';
import { getDeities } from '../data/deities';
import { createEmptyCharacter, type Character } from '../types/character';
import { recalculateCharacter } from './characterRecalculator';
import { getChampionDevotionSpellNames } from './championDevotion';
import { getSpellIdByName } from './magusSpellcasting';

const champion = (extra: Partial<Character> = {}): Character => {
    const c = createEmptyCharacter();
    return recalculateCharacter({ ...c, id: 'champion-nodeity', level: 5, classId: getClassIdByName('Champion')!, ...extra });
};

describe('Campione senza divinità: incantesimo di devozione', () => {
    it('con la scelta Scudi dello Spirito e senza divinità: l\'incantesimo, gli Incantesimi di focalizzazione e la riserva ci sono', () => {
        const c = champion({ championDevotionChoice: 'shields' });
        expect(c.deityId).toBeFalsy();
        expect(getChampionDevotionSpellNames(c)).toEqual(['Shields of the Spirit']);
        expect(c.spellcasting?.focusSpells).toContain(getSpellIdByName('Shields of the Spirit'));
        expect(c.spellcasting?.focusPool?.max).toBeGreaterThanOrEqual(1);
    });

    it('senza divinità la scelta Imposizione delle Mani non può valere: nessun incantesimo', () => {
        expect(getChampionDevotionSpellNames(champion({ championDevotionChoice: 'heal' }))).toEqual([]);
        expect(getChampionDevotionSpellNames(champion())).toEqual([]);
    });

    it('con una divinità che permette heal resta Imposizione delle Mani', () => {
        const deity = getDeities().find(d => d.font === 'heal')!;
        const c = champion({ deityId: deity.id });
        expect(getChampionDevotionSpellNames(c)).toEqual(['Lay on Hands']);
        expect(c.spellcasting?.focusSpells).toContain(getSpellIdByName('Lay on Hands'));
    });
});
