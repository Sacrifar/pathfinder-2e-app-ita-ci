import { describe, expect, it } from 'vitest';
import fs from 'fs';
import path from 'path';
import { creatureDescriptionFiles, creatureTextFiles } from '../../utils/creatureTextSources';

/**
 * Luoghi di Golarion nei testi italiani («tradurre ovunque», decisione utente 2026-12-02): si usano i nomi già in uso nell'app
 * (docs/GLOSSARIO-IT.md). Questa guardia fallisce se un testo italiano di creatura, background o equipaggiamento riporta di nuovo
 * il nome inglese di un luogo tradotto. Non toccano questo elenco i titoli di libri («Towns of the Inner Sea»).
 */
const LUOGHI_INGLESI = [
    'River Kingdoms', 'Realm of the Mammoth Lords', 'Whistling Plains', 'Mwangi Expanse', 'Stolen Lands', 'Verduran Forest',
    'Five Kings Mountains', 'Free Captains of the Shackles', 'Saga Lands', 'Shining Kingdoms', 'Golden Road', 'High Seas',
    'Broken Lands', 'Eye of Dread', 'Old Cheliax', 'Impossible Lands', 'Absalom and Starstone Isle', 'Inner Sea',
    'Lost Coast', 'Old Coast', 'Kindred Coast', 'Dongun Hold', "Emperor's Peak", 'Silver Mount',
    // QA giro 2: Hold of Belkzen = «Roccaforte di Belkzen» (glossario); la forma mista «Hold di Belkzen» non deve tornare
    'Hold di Belkzen', 'Hold of Belkzen',
    // Tranche 2 l22-l24 (Kingmaker): Mille Respiri, Culla di Lamashtu, Lago delle Candele, Casa ai Confini del Tempo
    'Thousandbreaths', 'Cradle of Lamashtu', 'Candlemere', 'House at the Edge of Time',
    // revisione #499 (tranche 2 l26-l27): Palude Adamantina, Santuario degli Affamati
    'Adamantine Fen', 'Sanctum of the Starved',
];
const LIBRI = ['Towns of the Inner Sea', 'Sandpoint: Light of the Lost Coast'];

/** I luoghi inglesi ancora presenti in un testo italiano (titoli di libri esclusi) */
function luoghiRimasti(testo: string): string[] {
    let t = testo;
    for (const libro of LIBRI) t = t.split(libro).join('');
    return LUOGHI_INGLESI.filter(luogo => t.includes(luogo));
}

const base = path.join(__dirname);
const leggi = (file: string): unknown => JSON.parse(fs.readFileSync(path.join(base, file), 'utf8'));

/** Tutti i testi italiani di un file: valori di una mappa, oppure il campo `it` delle voci */
function testiItaliani(json: unknown): string[] {
    const out: string[] = [];
    const visit = (v: unknown, key?: string): void => {
        if (typeof v === 'string') { if (key === undefined || key === 'it' || /^[0-9A-Za-z]+$/.test(key)) out.push(v); return; }
        if (Array.isArray(v)) { v.forEach(x => visit(x)); return; }
        if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (k !== 'en' && k !== '_nota') visit(x, k);
    };
    visit(json);
    return out;
}

/** I luoghi inglesi rimasti nei campi `it` (e solo lì: `en` è l'originale) dei lotti delle creature: capacità, evocati, extra, descrizioni, lotti futuri */
function luoghiNelleCreature(lotti: Array<{ path: string; batch: { entries?: Array<{ it?: string }> } }>): string[] {
    const out: string[] = [];
    for (const { path: file, batch } of lotti) {
        for (const e of batch.entries ?? []) for (const luogo of luoghiRimasti(e.it ?? '')) out.push(`${file}: ${luogo}`);
    }
    return out;
}

describe('luoghi di Golarion nei testi delle creature (tutti i lotti)', () => {
    it('i lotti delle capacità e delle descrizioni non hanno luoghi inglesi nel testo italiano', () => {
        const lotti = [...creatureTextFiles('all'), ...creatureDescriptionFiles()];
        // la guardia legge davvero i lotti (capacità del bestiario, evocati, extra e descrizioni)
        expect(lotti.length).toBeGreaterThanOrEqual(8);
        expect(lotti.some(l => l.path.includes('creatures-bestiary-texts'))).toBe(true);
        expect(lotti.some(l => l.path.includes('creatures-summon-texts'))).toBe(true);
        expect(luoghiNelleCreature(lotti as Parameters<typeof luoghiNelleCreature>[0])).toEqual([]);
    });
    it('vede un luogo inglese piantato nel campo it, non nel campo en', () => {
        const finto = [{ path: 'finto.it.json', batch: { entries: [{ it: 'Vive nella Mwangi Expanse.' }, { it: 'Vive nell\'Espansione Mwangi.' }] } }];
        expect(luoghiNelleCreature(finto)).toEqual(['finto.it.json: Mwangi Expanse']);
    });
});

describe('luoghi di Golarion in italiano', () => {
    const files = [
        'backgrounds.it.json', 'equipment.it.json', 'equipment-combat.it.json', 'feats.it.json',
        ...fs.readdirSync(path.join(base, 'creatures-descriptions')).map(f => `creatures-descriptions/${f}`),
    ];
    it.each(files)('%s non ha luoghi tradotti rimasti in inglese', file => {
        const testi = testiItaliani(leggi(file));
        expect(testi.length).toBeGreaterThan(0);
        const rimasti = new Set<string>();
        for (const testo of testi) for (const luogo of luoghiRimasti(testo)) rimasti.add(luogo);
        expect([...rimasti]).toEqual([]);
    });

    it('la guardia vede un luogo inglese piantato e ignora i titoli dei libri', () => {
        expect(luoghiRimasti('Vivi nelle Stolen Lands e a Dongun Hold.')).toEqual(['Stolen Lands', 'Dongun Hold']);
        expect(luoghiRimasti('Descritta in Towns of the Inner Sea e in Sandpoint: Light of the Lost Coast.')).toEqual([]);
        expect(luoghiRimasti('Vivi nelle Terre Rubate e nella Roccaforte di Dongun.')).toEqual([]);
    });
});
