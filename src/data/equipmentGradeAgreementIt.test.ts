import { describe, expect, it } from 'vitest';
import equipmentIt from './i18n/equipment.it.json';

/* Revisione #488: il grado tra parentesi dei nomi del catalogo concorda con il sostantivo che apre il nome
 * («Ampolla Terrificante (Moderata)», «Piastre Ablative per Scudo (Supreme)», «Guanti Scottanti (Superiori)»).
 * La guardia conosce i sostantivi di testa già presenti nel catalogo; un nome con un'altra testa non è controllato. */

const FEMININE_SINGULAR = new Set([
    'Acqua', 'Alata', 'Ampolla', 'Bambola', 'Birra', 'Bomba', 'Carica', 'Catarsi', 'Catena', 'Corda', 'Effervescenza', 'Erba', 'Estinzione', 'Farinata',
    'Fiala', 'Forgia', 'Freccia', 'Frittella', 'Gomma', 'Granata', 'Lanterna', 'Luce', 'Margherita', 'Maschera', 'Mezzaluna', 'Mina',
    'Pasta', 'Patina', 'Pietra', 'Pistola', 'Poderosa', 'Polvere', 'Pozione', 'Radice', 'Rappresaglia', 'Runa', 'Sacca', 'Scaglia', 'Scivolosa', 'Sfera', 'Spina', 'Tabella', 'Tasca',
    'Veste',
]);
const FEMININE_PLURAL = new Set(['Ali', 'Biglie', 'Bolle', 'Fasce', 'Foglie', 'Maniche', 'Membrane', 'Munizioni', 'Parole', 'Piastre', 'Schegge', 'Spine']);
const MASCULINE_PLURAL = new Set(['Anelli', 'Ferri', 'Feromoni', 'Guanti', 'Occhiali', 'Parabracci', 'Sali', 'Stivali', 'Tendini']);

/** Forma giusta di ogni grado per genere e numero (gli invariabili al singolare valgono per entrambi i generi). */
const FORMS = {
    fs: ['Minore', 'Inferiore', 'Moderata', 'Superiore', 'Maggiore', 'Suprema'],
    fp: ['Minori', 'Inferiori', 'Moderate', 'Superiori', 'Maggiori', 'Supreme'],
    mp: ['Minori', 'Inferiori', 'Moderati', 'Superiori', 'Maggiori', 'Supremi'],
} as const;
const GRADE_WORD = /^(Minor[ei]|Inferior[ei]|Moderat[oaie]|Superior[ei]|Maggior[ei]|Suprem[oaie])$/;

const names = (equipmentIt as { names: Record<string, string> }).names;

function gradeWords(nameIt: string): string[] {
    const parens = /\(([^()]*)\)$/.exec(nameIt)?.[1];
    return parens ? parens.split(',').map(piece => piece.trim()).filter(piece => GRADE_WORD.test(piece)) : [];
}

function wrongAgreements(): string[] {
    return Object.entries(names).flatMap(([en, nameIt]) => {
        const head = nameIt.split(' ')[0];
        const forms = FEMININE_SINGULAR.has(head) ? FORMS.fs : FEMININE_PLURAL.has(head) ? FORMS.fp : MASCULINE_PLURAL.has(head) ? FORMS.mp : undefined;
        if (!forms) return [];
        return gradeWords(nameIt).filter(word => !(forms as readonly string[]).includes(word)).map(word => `${en} → «${nameIt}» (${word})`);
    });
}

describe('gradi del catalogo: accordo con il sostantivo', () => {
    it('la scansione trova nomi con il grado per ognuno dei tre gruppi', () => {
        const checked = (heads: Set<string>) => Object.values(names).filter(n => heads.has(n.split(' ')[0]) && gradeWords(n).length > 0).length;
        expect(checked(FEMININE_SINGULAR)).toBeGreaterThan(100);
        expect(checked(FEMININE_PLURAL)).toBeGreaterThan(30);
        expect(checked(MASCULINE_PLURAL)).toBeGreaterThan(20);
    });

    it('nessun grado maschile o singolare su un nome femminile o plurale', () => {
        expect(wrongAgreements()).toEqual([]);
    });

    it('i casi della revisione #488', () => {
        expect(names['Dread Ampoule (Moderate)']).toBe('Ampolla Terrificante (Moderata)');
        expect(names['Potion of Resistance (Moderate)']).toBe('Pozione della Resistenza (Moderata)');
        expect(names['Ablative Shield Plating (True)']).toBe('Piastre Ablative per Scudo (Supreme)');
        expect(names['Scalding Gauntlets (Greater)']).toBe('Guanti d\'Arme Scottanti (Superiori)');
        expect(names['Energy Breath Potion (Fire, Moderate)']).toBe('Pozione di Soffio di Energia (Fuoco, Moderata)');
        // i maschili singolari restano come sono
        expect(names['Dread (Moderate)']).toBe('Terrore (Moderato)');
    });
});
