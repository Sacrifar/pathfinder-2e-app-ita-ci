import { describe, expect, it } from 'vitest';
import { RUNESMITH_RUNES } from './runesmithRunes';
import { RUNE_INVOCATION_IT, getRuneInvocation } from './runesmithRunesIt';

// B422: ogni runa con descrizione (invocazione) inglese deve averne una italiana, non vuota e diversa dall'inglese.
describe('Fabbro delle Rune: invocazioni delle rune in italiano (B422)', () => {
    const withInvocation = RUNESMITH_RUNES.filter(r => r.invocation);

    it('esiste almeno una runa con invocazione (controllo di sanità)', () => {
        expect(withInvocation.length).toBeGreaterThan(30);
    });

    it('nessuna runa con invocazione inglese resta senza traduzione italiana', () => {
        const missing = withInvocation.filter(r => !RUNE_INVOCATION_IT[r.id]?.trim()).map(r => r.id);
        expect(missing).toEqual([]);
    });

    it('ogni traduzione è diversa dall\'inglese e il testo mostrato in italiano non ripiega sull\'inglese', () => {
        for (const rune of withInvocation) {
            const it = getRuneInvocation(rune, 'it');
            expect(it, rune.id).toBeTruthy();
            expect(it, rune.id).not.toBe(rune.invocation);
            expect(getRuneInvocation(rune, 'en'), rune.id).toBe(rune.invocation);
        }
    });

    it('nessuna chiave della tabella italiana è orfana', () => {
        const ids = new Set(RUNESMITH_RUNES.map(r => r.id));
        expect(Object.keys(RUNE_INVOCATION_IT).filter(id => !ids.has(id))).toEqual([]);
    });

    // SR1b: distanze in metri (decisione utente 2026-11-15), mai «ft».
    it('nessuna invocazione italiana contiene distanze in ft', () => {
        for (const rune of withInvocation) {
            expect(RUNE_INVOCATION_IT[rune.id], rune.id).not.toMatch(/\d\s*ft\b/);
        }
    });

    it('le distanze sono convertite in metri (5 ft = 1,5 m)', () => {
        expect(RUNE_INVOCATION_IT.baruiel).toContain('3 m');
        expect(RUNE_INVOCATION_IT.feikris).toContain('1,5 m');
        expect(RUNE_INVOCATION_IT.jurroz).toContain('18 m');
    });

    it('SR1b: tratto subtle = «inavvertibile»', () => {
        expect(RUNE_INVOCATION_IT.oraloq).toContain('senza il tratto inavvertibile');
        expect(RUNE_INVOCATION_IT.oraloq).not.toMatch(/sottile/);
    });

    it('SR1b: Kojastri usa «afferrato» e libera chi viene tenuto', () => {
        expect(RUNE_INVOCATION_IT.kojastri).toContain('Afferrato');
        expect(RUNE_INVOCATION_IT.kojastri).not.toMatch(/\bpresa\b/);
    });

    it('SR1b: Jurroz, Trolistri, Rovan, Holtrik, Marssyl seguono il manuale', () => {
        expect(RUNE_INVOCATION_IT.jurroz).toContain('derubato il portatore');
        expect(RUNE_INVOCATION_IT.jurroz).toContain('fino alla fine del prossimo turno del portatore');
        expect(RUNE_INVOCATION_IT.trolistri).toContain('nemici');
        expect(RUNE_INVOCATION_IT.rovan).toContain('per 1 round');
        expect(RUNE_INVOCATION_IT.rovan).toContain('Rallentato 2');
        expect(RUNE_INVOCATION_IT.holtrik).toContain('Alzare lo Scudo');
        expect(RUNE_INVOCATION_IT.marssyl).toContain('prossimo turno di chi impugna');
    });

    it('le traduzioni non contengono termini di gioco rimasti in inglese', () => {
        const english = /\b(basic|damage|dazzled|crit fail|Fortitude|Reflex|Will save|class DC|difficult|emanation|slowed|drained|enfeebled|doomed|quickened|persistent|nonlethal|(?<!di )status|bearer|Strike|Step|Stride|Fly|Teleport|Hardness|temp HP)\b/;
        for (const rune of withInvocation) {
            expect(RUNE_INVOCATION_IT[rune.id], rune.id).not.toMatch(english);
        }
    });
});
