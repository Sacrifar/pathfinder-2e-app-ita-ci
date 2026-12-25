/**
 * Guardie delle correzioni di testo del QA ondata 3, giro 2 (report docs/report/fix-qa-o3-g2-r1.md).
 * Ogni caso è un testo che a schermo era sbagliato: il test legge il file sorgente, così una regressione torna rossa.
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { classFeatureNamesIt } from '../classFeatureNamesIt';

const leggi = (rel: string) => fs.readFileSync(path.join(process.cwd(), rel), 'utf8');

describe('QA ondata 3 giro 2: testi corretti', () => {
    it('A FL-A6: la carta 43 del mazzo dei critici è «I Miei Denti!»', () => {
        const deck = leggi('src/data/i18n/criticaldeck.it.json');
        expect(deck).toContain('"I Miei Denti!"');
        expect(deck).not.toContain('Denfi');
    });

    it('D FL2: Overdrive dell\'Inventore si chiama «Sovraccarico» (come inventor.* e le righe del pannello), mai «Sovralimentazione» nei nomi', () => {
        const names = classFeatureNamesIt;
        expect(names['Overdrive']).toBe('Sovraccarico');
        expect(names['Expert Overdrive']).toBe('Sovraccarico Esperto');
        expect(names['Master Overdrive']).toBe('Sovraccarico Maestro');
        expect(names['Legendary Overdrive']).toBe('Sovraccarico Leggendario');
        expect(JSON.parse(leggi('src/data/i18n/actions.it.json')).names.Overdrive).toBe('Sovraccarico');
        // revisione #445: anche le citazioni del nome (con la maiuscola) nei testi; la prosa minuscola («sovralimentazione critica») è un seguito
        for (const file of ['src/data/i18n/actions.it.json', 'src/data/i18n/feats.it.json', 'src/data/classSpecializationDescriptionsIt.ts', 'src/data/classFeatureDescriptionsIt/inventor.ts']) {
            expect(leggi(file), file).not.toMatch(/Sovralimentazion/);
        }
    });

    it('D FL1: le lettere del grado di competenza vengono da prof.short.* (mai «T» scritto a mano nelle tabelle)', () => {
        for (const file of ['src/components/desktop/DefensePanel.tsx', 'src/components/desktop/impulses/ImpulseProficiencyHeader.tsx']) {
            expect(leggi(file), file).not.toMatch(/\['T',\s*'E',\s*'M',\s*'L'\]/);
        }
    });

    it('EF (revisione #445): la chiave «en» del Bisonte resta identica ai dati (refuso «upwards1» compreso), la traduzione non ha il refuso', () => {
        const entry = JSON.parse(leggi('src/data/i18n/creatures-descriptions/d01.it.json')).entries?.find?.((e: { id: string }) => e.id === 'bison')
            ?? null;
        const raw = leggi('src/data/i18n/creatures-descriptions/d01.it.json');
        expect(raw).toContain('they weigh an upwards1 of 2,000 pounds');
        if (entry) expect(String(entry.it ?? '')).not.toContain('upwards1');
    });
});
