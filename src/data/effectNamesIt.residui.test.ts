/**
 * Lotto J1: scansione permanente dei rimandi «Effetto: <nome>» senza etichetta nei testi italiani (src/data/i18n/*.it.json).
 * Conta i nomi che escono ancora inglesi (nessuna traduzione, né diretta, né dal nome base, né dalla mappa unica effectNamesIt.ts).
 * Il tetto non deve salire: ogni nome nuovo senza traduzione fa rosso; quando i nomi vengono tradotti si abbassa il tetto.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseUUIDAnnotation } from '../utils/pf2eAnnotationParser';

const DIR = join(__dirname, 'i18n');
/** Tetto dei nomi distinti ancora inglesi (stato prima delle traduzioni approvate del lotto J1). */
const TETTO_NOMI_INGLESI = 1;
/** Nomi propri: restano uguali in italiano (decisione J1, sezione D). */
const NOMI_PROPRI = ['Azarim'];

describe('rimandi agli effetti senza traduzione (scansione dei *.it.json)', () => {
    it('i nomi distinti ancora inglesi non superano il tetto', async () => {
        const { loadContentTranslations } = await import('./i18n');
        await loadContentTranslations();
        const re = /@UUID\[([^\]]*\.Item\.(?:Spell Effect|Effect|Stance|Aura): [^\]]+)\](?!\{)/g;
        const inglesi = new Set<string>();
        for (const f of readdirSync(DIR).filter(n => n.endsWith('.it.json'))) {
            const testo = readFileSync(join(DIR, f), 'utf8');
            for (const m of testo.matchAll(re)) {
                const nome = /Item\.(?:Spell Effect|Effect|Stance|Aura): (.+)$/.exec(m[1])![1].replace(/\\/g, '').trim();
                const out = parseUUIDAnnotation(m[1], 'it');
                if (out.replace(/^[^:]+: /, '') === nome) inglesi.add(nome);
            }
        }
        console.log(`[J1 effetti] nomi ancora inglesi: ${inglesi.size} (${[...inglesi].join(', ')})`);
        expect(inglesi.size).toBeLessThanOrEqual(TETTO_NOMI_INGLESI);
        expect([...inglesi].filter(n => !NOMI_PROPRI.includes(n))).toEqual([]);
    });
});
