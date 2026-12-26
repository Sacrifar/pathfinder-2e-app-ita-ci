/** QA n263: la descrizione dell'Eidolon Elementale era un unico paragrafo di ~5.500 caratteri; ora ha i blocchi della fonte, in IT e in EN. */
import { describe, expect, it } from 'vitest';
import { getSpecializationsForClass } from './classSpecializations';
import { getClassIdByName } from './classMetadata';

const spec = () => getSpecializationsForClass(getClassIdByName('Summoner')!).flatMap(type => type.options).find(entry => entry.name === 'Elemental Eidolon')!;
const blocks = (text: string) => text.split('\n').map(line => line.trim()).filter(Boolean);

describe('Eidolon Elementale: descrizione a blocchi', () => {
    it('in italiano ogni elemento ha il suo blocco', () => {
        const lines = blocks(spec().descriptionIt!);
        for (const element of ['Aria', 'Terra', 'Fuoco', 'Metallo', 'Acqua', 'Legno']) {
            expect(lines.filter(line => line.startsWith(`${element}: il tuo eidolon`)), element).toHaveLength(1);
        }
        // il blocco più lungo è il paragrafo «Nucleo Elementale», unico anche nella fonte
        expect(Math.max(...lines.map(line => line.length))).toBeLessThan(900);
    });

    it('in inglese ogni elemento ha il suo blocco, senza segni di servizio', () => {
        const text = spec().description;
        const lines = blocks(text);
        for (const element of ['Air', 'Earth', 'Fire', 'Metal', 'Water', 'Wood']) {
            expect(lines.filter(line => line.startsWith(`${element}: Your eidolon`)), element).toHaveLength(1);
        }
        expect(lines).toContain('Elemental Core');
        expect(lines).toContain('Elemental Burst (7th)');
        expect(lines).toContain('Elemental Maelstrom (17th)');
        expect(text).not.toContain('¶');
        expect(Math.max(...lines.map(line => line.length))).toBeLessThan(800);
    });

    it('le righe vuote in inglese sono solo sue: lo Psichico e gli altri Eidolon tengono la forma di prima', () => {
        const options = (className: string) => getSpecializationsForClass(getClassIdByName(className)!).flatMap(type => type.options);
        const others = [...options('Summoner'), ...options('Psychic')].filter(entry => entry.name !== 'Elemental Eidolon');
        expect(others.length).toBeGreaterThan(18);
        expect(others.filter(entry => entry.description.includes('\n\n')).map(entry => entry.name)).toEqual([]);
        // gli a capo che restano negli altri Eidolon sono i gradi di successo, uno per riga, e il titolo di Trascendenza che li segue (QA n264)
        const lines = blocks(options('Summoner').find(entry => entry.name === 'Demon Eidolon')!.description);
        expect(lines.slice(1).map(line => line.split(/:| \(17th\)/)[0])).toEqual(['Critical Success', 'Success', 'Failure', 'Critical Failure', 'Transcendence']);
    });

    it('un solo nome per Elemental Maelstrom e le lingue come in languages.ts', () => {
        const text = spec().descriptionIt!;
        expect(text).not.toContain('Maelstrom');
        expect(text).toContain('Sussurrante');
        expect(text).not.toMatch(/Sussuran\b|Pyric|Thalassic/);
    });
});
