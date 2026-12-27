import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import equipmentIt from './equipment.it.json';

/**
 * Lotto R2: i cuori incantati (tratto spellheart, cartella `equipment/spellhearts`) devono avere la descrizione in italiano (`equipment.it.json`, chiave = `_id`).
 * Lista chiusa dei nomi base ancora senza descrizione italiana (con le varianti Superiore/Maggiore): possono solo diminuire; il secondo test fallisce se una
 * voce dell'elenco è stata tradotta. Un cuore incantato nuovo nei dati senza traduzione fa fallire il primo.
 * Lotto T1: le ultime 8 famiglie (23 oggetti) sono tradotte, la lista è vuota.
 */
const NOT_YET_TRANSLATED: string[] = [];

const DIR = join(__dirname, '..', 'pf2e', 'equipment');
const descriptions = (equipmentIt as { descriptions: Record<string, string> }).descriptions;

const baseName = (name: string) => name.replace(/\s*\((?:Greater|Major)\)$/, '');
/** Tutti gli oggetti con il tratto spellheart (stanno in più cartelle, non solo in `spellhearts/`). */
function spellheartItems(dir: string): Array<{ _id: string; name: string }> {
    const out: Array<{ _id: string; name: string }> = [];
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const full = join(dir, entry.name);
        if (entry.isDirectory()) out.push(...spellheartItems(full));
        else if (entry.name.endsWith('.json') && entry.name !== '_folders.json') {
            const raw = readFileSync(full, 'utf8');
            if (!raw.includes('"spellheart"')) continue;
            const json = JSON.parse(raw) as { _id: string; name: string; system?: { traits?: { value?: string[] } } };
            if (json.system?.traits?.value?.includes('spellheart')) out.push({ _id: json._id, name: json.name });
        }
    }
    return out;
}
const spellhearts = spellheartItems(DIR);

describe('descrizioni dei cuori incantati in italiano', () => {
    it('ogni cuore incantato ha la descrizione italiana, tranne la lista chiusa', () => {
        const missing = spellhearts.filter(s => !descriptions[s._id] && !NOT_YET_TRANSLATED.includes(baseName(s.name))).map(s => s.name).sort();
        expect(missing).toEqual([]);
    });
    it('la lista chiusa non contiene nomi già tradotti', () => {
        const translated = NOT_YET_TRANSLATED.filter(n => spellhearts.filter(s => baseName(s.name) === n).some(s => descriptions[s._id]));
        expect(translated).toEqual([]);
    });
    it('Occhio Onniveggente è tradotto (due varianti, nessuna parola inglese di descrizione)', () => {
        const eyes = spellhearts.filter(s => baseName(s.name) === 'All-Seeing Eye');
        expect(eyes).toHaveLength(2);
        for (const eye of eyes) expect(descriptions[eye._id], eye.name).toMatch(/Attivazione.*Lanci/);
    });
});
