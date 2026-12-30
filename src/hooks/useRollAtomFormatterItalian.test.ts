import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { it as itDict } from '../i18n/it';
import { en } from '../i18n/en';
import { resolveAtomEntityName } from './useRollAtomFormatter';
import { formatRollAtoms } from '../utils/rollAtomLabel';

// SF2-QA1-B (B08, B09, B11): le condizioni «solo se:» dei modificatori opzionali restavano in inglese
// (nomi di effetti, retaggi, azioni, privilegi di classe e condizioni a testo libero).
const tIt = (k: string) => (itDict as Record<string, string>)[k] ?? k;
const tEn = (k: string) => (en as Record<string, string>)[k] ?? k;
const label = (atom: string, lang: 'it' | 'en' = 'it') => {
    const t = lang === 'it' ? tIt : tEn;
    return formatRollAtoms([atom], { t, language: lang, entityName: (kind, slug) => resolveAtomEntityName(kind, slug, lang, t) });
};

describe('condizioni «solo se:» in italiano', () => {
    it.each([
        ['opportune-riposte', 'Risposta Opportuna'],
        ['strategic-strike', 'Colpo Strategico'],
        ['self:effect:commanders-banner', 'Stendardo del Comandante'],
        ['cliffscale-lizardfolk', 'Squame di Scogliera'],
        ['caveclimber-kobold', 'Scalatore di Caverne'],
        ['gutsy-halfling', 'Coraggioso'],
        ['climb', 'Scalata'],
        ['locomotion:climb', 'Scalata'],
        ['locomotion:swim', 'Nuoto'],
        ['locomotion:fly', 'Volo'],
        ['locomotion:burrow', 'Scavo'],
        ['pursue-a-lead', 'Seguire una Pista'],
        ['you and your spotter can both see the target', 'osservatore vedete entrambi il bersaglio'],
    ])('%s → contiene «%s»', (atom, expected) => {
        expect(label(atom)).toContain(expected);
    });
    it('QA2-08: «Target Conditions 2» e la marca di un talento non restano in inglese', () => {
        expect(label('target-conditions-2')).toBe('Bersaglio con almeno 2 condizioni');
        expect(label('target-conditions-3', 'en')).toBe('Target with at least 3 conditions');
        expect(label('target:mark:precise-debilitations')).toBe('Bersaglio marcato: Debilitazioni Precise');
        expect(label('target:mark:hunted-prey')).toBe('Bersaglio marcato: Preda cacciata');
    });
    it('nessuna delle etichette di B08/B09/B11 resta in inglese', () => {
        for (const atom of ['opportune-riposte', 'strategic-strike', 'self:effect:commanders-banner', 'cliffscale-lizardfolk', 'caveclimber-kobold', 'gutsy-halfling', 'you and your spotter can both see the target']) {
            expect(label(atom), atom).not.toMatch(/Riposte|Strike|Banner|Lizardfolk|Kobold|Gutsy|spotter/);
        }
    });
    it('in inglese i nomi restano inglesi', () => {
        expect(label('self:effect:commanders-banner', 'en')).toContain("Commander's Banner");
        expect(label('you and your spotter can both see the target', 'en')).toBe('you and your spotter can both see the target');
    });
});

// Audit: ogni condizione a testo libero scritta nel codice (`conditions: ['frase in inglese']`) deve avere la chiave
// `situational.situation.<frase>` in italiano e in inglese, altrimenti il pannello la mostra in inglese.
describe('audit: condizioni a testo libero', () => {
    const dir = join(process.cwd(), 'src', 'utils');
    const files = readdirSync(dir).filter(f => f.endsWith('.ts') && !f.endsWith('.test.ts'));
    const found: Array<{ file: string; text: string }> = [];
    for (const f of files) {
        const src = readFileSync(join(dir, f), 'utf8');
        for (const m of src.matchAll(/conditions:\s*\[\s*(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)")\s*\]/g)) {
            const text = (m[1] ?? m[2]).replace(/\\'/g, "'");
            if (/\s/.test(text) && /^[A-Za-z]/.test(text) && !/^(contro|se|il|la|lo)\s/.test(text)) found.push({ file: f, text });
        }
    }
    it('trova almeno le condizioni note', () => {
        expect(found.some(x => x.text.startsWith('you and your spotter'))).toBe(true);
    });
    it.each(found.map(x => [x.file, x.text] as const))('%s: «%s» ha la traduzione in entrambe le lingue', (_file, text) => {
        const key = `situational.situation.${text}`;
        expect((itDict as Record<string, string>)[key], `it: ${key}`).toBeTruthy();
        expect((en as Record<string, string>)[key], `en: ${key}`).toBeTruthy();
    });
});
