/** In italiano i gradi di successo degli Eidolon stavano di seguito nello stesso paragrafo: ognuno ha la sua riga, come in inglese. */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { getEidolonType } from '../utils/summonerEidolon';
import { migrateCharacter } from '../types/character';
import { renderToStaticMarkup } from 'react-dom/server';
import { RichDescription } from '../components/common/RichDescription';
import { getSpecializationsForClass } from './classSpecializations';
import { getClasses } from './pf2e-loader';

const IT_FOR_EN: Record<string, string> = {
    'Critical Success': 'Successo critico',
    'Success': 'Successo',
    'Failure': 'Fallimento',
    'Critical Failure': 'Fallimento critico',
};
const DEGREES = ['Successo critico', 'Successo', 'Fallimento', 'Fallimento critico'];

const all = () => getClasses().flatMap(cls => getSpecializationsForClass(cls.id).flatMap(type => type.options));
const lineLabels = (text: string, labels: string[]) => text.split('\n').map(line => line.split(':')[0]).filter(label => labels.includes(label));

describe('Specializzazioni: un grado di successo per riga', () => {
    it('in italiano le righe dei gradi sono le stesse dell\'inglese', () => {
        const withDegrees: string[] = [];
        for (const spec of all()) {
            const english = lineLabels(spec.description, Object.keys(IT_FOR_EN)).map(label => IT_FOR_EN[label]);
            expect(lineLabels(spec.descriptionIt ?? '', DEGREES), spec.name).toEqual(english);
            if (english.length) withDegrees.push(spec.name);
        }
        expect(withDegrees.sort()).toEqual(['Demon Eidolon', 'Plant Eidolon', 'Undead Eidolon']);
    });

    it('nessuna etichetta di grado resta in mezzo a una riga', () => {
        const inline = all().filter(spec => /[^\n](Successo critico|Successo|Fallimento critico|Fallimento):/.test(spec.descriptionIt ?? ''));
        expect(inline.map(spec => spec.name)).toEqual([]);
    });

    it('la finestra dell\'Evocatore riceve il testo a capo (fixture QA dell\'Eidolon Demone)', () => {
        const stored = JSON.parse(readFileSync('scripts/qa/fixtures/W-evocatore-eidolon-demone-L5.json', 'utf8'));
        const eidolon = getEidolonType(migrateCharacter(stored))!;
        expect(lineLabels(eidolon.descriptionIt!, DEGREES)).toEqual(DEGREES);
    });

    it('nella finestra di scelta del piano ogni grado apre il suo paragrafo, con l\'etichetta', () => {
        for (const spec of all().filter(entry => ['Demon Eidolon', 'Plant Eidolon', 'Undead Eidolon'].includes(entry.name))) {
            const markup = renderToStaticMarkup(createElement(RichDescription, { html: spec.descriptionIt!, language: 'it' }));
            for (const degree of DEGREES) {
                expect(markup, `${spec.name}: ${degree}`).toMatch(new RegExp(`<p [^>]*><span [^>]*><span class="degree-label [^"]*">${degree}:</span>`));
            }
        }
    });
});
