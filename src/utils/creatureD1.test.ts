import { beforeAll, describe, expect, it } from 'vitest';
import { getLoreNameIt } from '../data/translations';
import { creatureDescriptionIt } from './creatureDescriptions';
import { creatureNameIt, strikeTableNameIt } from './creatureNames';
import { isLeftOriginal } from './creatureOriginal';
import { creatureDescriptionFiles } from './creatureTextSources';
import { loadSummonTexts, summonTextIt } from './summonTexts';

/* Creature D1 (descrizioni del primo blocco di animali e tre creature fuori tranche; termini approvati dall'utente il 2026-12-02). */
beforeAll(async () => { await loadSummonTexts(); });

describe('D1: nomi e termini', () => {
    it('Adept, Abberton Ruffian, Abyssal Drool, Colpo Journal, Splorch in originale, Conoscenza (Gioco d\'Azzardo)', () => {
        expect(creatureNameIt('Adept')).toBe('Adepto');
        expect(creatureNameIt('Abberton Ruffian')).toBe('Furfante di Abberton');
        expect(creatureNameIt('Abyssal Drool')).toBe('Bava Abissale');
        expect(strikeTableNameIt('Journal')).toBe('Diario');
        expect(isLeftOriginal('strikes', 'Splorch')).toBe(true);
        expect(getLoreNameIt('Gambling Lore')).toBe("Conoscenza (Gioco d'Azzardo)");
    });
});

describe('D1: descrizioni e testi', () => {
    const entries = creatureDescriptionFiles().flatMap(file => file.batch.entries);

    it('revisione #445: la descrizione del Bisonte caricata dai dati (refuso «upwards1» di Foundry compreso) trova la traduzione, senza refuso', async () => {
        const { readFileSync } = await import('node:fs');
        const bison = JSON.parse(readFileSync('src/data/pf2e/pathfinder-monster-core-2/bison.json', 'utf8'));
        const html: string = bison.system?.details?.publicNotes ?? bison.system?.details?.description ?? '';
        expect(html).toContain('upwards1');
        const entry = entries.find(e => e.id === 'bison')!;
        expect(html.replace(/<[^>]+>/g, '')).toContain(entry.en.slice(0, 60));
        const it_ = creatureDescriptionIt(entry.en);
        expect(it_).toBe(entry.it.trim());
        expect(it_).not.toContain('upwards1');
        expect(it_).toContain('pesano oltre');
    });

    it('il file d01 ha 74 descrizioni, tutte tradotte, e si trovano alla resa dal testo inglese', () => {
        expect(entries.length).toBeGreaterThanOrEqual(74);
        expect(entries.filter(entry => !entry.it.trim())).toEqual([]);
        for (const entry of entries) expect(creatureDescriptionIt(entry.en), entry.id).toBe(entry.it.trim());
    });

    it('le sei descrizioni della riga nota di T24 e quelle delle righe note ci sono: ratto gigante, aquila, anguilla, bisonte, cave fisher, deinonychus', () => {
        const byId = new Map(entries.map(entry => [entry.id, entry]));
        for (const id of ['giant-rat', 'eagle', 'electric-eel', 'bison', 'cave-fisher', 'deinonychus', 'adept']) expect(byId.get(id)?.it, id).toBeTruthy();
        // misure convertite: bisonte 1.000 kg e 1,8 m; cave fisher 2,1 m e 200 kg; deinonico 1,8 m e 75 kg
        expect(byId.get('bison')!.it).toMatch(/1\.000 kg.*1,8 m/);
        expect(byId.get('cave-fisher')!.it).toMatch(/2,1 m.*200 kg/);
        expect(byId.get('deinonychus')!.it).toMatch(/1,8 m.*75 kg/);
    });

    it('i testi di capacità delle tre creature', () => {
        const text = 'If abyssal drool critically hits a target, that creature also takes 1 persistent acid damage.';
        expect(summonTextIt(text)).toBe('Se la bava abissale mette a segno un colpo critico contro un bersaglio, quella creatura subisce anche 1 danno persistente da acido.');
        expect(summonTextIt("Requirements The ruffian hasn't acted yet on their turn Effect The ruffian uses an Interact action to draw their dagger, then uses Demoralize")).toContain('Requisiti');
    });
});
