// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import summon from '../data/i18n/creatures-summon.json';

/* T22: le famiglie di draghi («Whisper Dragon», «Cinder Dragon»…) hanno UNA resa italiana, quella di `dragonKinds` in `creatures-summon.json`
 * (es. «del Sussurro», «di Cenere», «Runico», «Corona di Tempesta»). Le descrizioni scritte in parallelo la reinventavano ogni volta:
 * «draghi sussurranti», «di brace», «delle rune», «urlanti», «di palude», «del sottomondo», «di mare», «del diletto».
 * Questa guardia segnala le forme alternative già incontrate nelle revisioni, con la resa giusta. Se ne trovi una nuova, aggiungila a WRONG.
 * Vale per le descrizioni (`dNN`, `n<lotto><sotto>-NN`) e per i testi di capacità delle creature. */
const KINDS = (summon as unknown as { dragonKinds: Record<string, string> }).dragonKinds;
const I18N = path.resolve(__dirname, '..', 'data', 'i18n');

/** Chiave inglese di dragonKinds → forme italiane sbagliate (frammenti di regex dopo «drago/draghi/draghessa/draghetto»; senza maiuscole: la ricerca ignora le maiuscole) */
const WRONG: Record<string, string[]> = {
    Whisper: ['sussurrant[ei]', 'dei sussurri', 'bisbigliant[ei]'],
    Cinder: ['di brace', 'della brace', 'di ceneri', 'cinerei', 'cinereo'],
    Rune: ['delle rune', 'di rune', 'della runa'],
    Wailing: ['urlant[ei]', 'ululant[ei]', 'piangent[ei]', 'lamentos[oi]'],
    Bog: ['di palude', 'delle paludi', 'della torbiera', 'di torbiera'],
    Underworld: ['del sottomondo', 'dell\'oltretomba', 'degli inferi', 'del mondo sotterraneo', 'sotterrane[oi]'],
    Sea: ['di mare', 'marin[oi]', 'dell\'oceano', 'oceanic[oi]'],
    Delight: ['del diletto', 'del piacere', 'della delizia', 'delle delizie'],
    Despair: ['della disperanza', 'della disperazion\\b'],
    Resurrection: ['della risurrezione', 'di resurrezione'],
    Stormcrown: ['della corona di tempesta', 'con corona di tempesta', 'della corona della tempesta'],
    Brass: ['di ottone', 'ottonat[oi]'],
    Brine: ['di acqua salata', 'salmastr[oi]', 'della salamoia'],
    Rime: ['di gelo', 'di galaverna', 'gelid[oi]'],
    Cloud: ['di nuvola', 'della nuvola', 'nuvolos[oi]'],
    Crystal: ['cristallin[oi]'],
    Forest: ['di foresta', 'del bosco', 'boschiv[oi]'],
    Magma: ['di lava', 'lavic[oi]'],
    Mirage: ['di miraggio', 'dell\'illusione'],
    Oath: ['di giuramento', 'del voto'],
    Omen: ['dell\'auspicio', 'del segno', 'dell\'omen'],
    Time: ['temporal[ei]'],
    Umbral: ['d\'ombra', 'ombros[oi]', 'di ombra'],
    Vizier: ['vizir', 'vizier'],
    Wish: ['dei desideri', 'del volere'],
    Sovereign: ['regal[ei]'],
    Sage: ['sapient[ei]'],
};

const DRAGON = '\\bdrag(?:o|hi|hessa|he|hett[oi])\\s+';

function loadTexts(): Array<{ file: string; id: string; it: string }> {
    const out: Array<{ file: string; id: string; it: string }> = [];
    for (const dir of ['creatures-descriptions', 'creatures-tranche-texts']) {
        for (const f of readdirSync(path.join(I18N, dir)).filter(n => n.endsWith('.it.json'))) {
            const j = JSON.parse(readFileSync(path.join(I18N, dir, f), 'utf8')) as { entries?: Array<{ id?: string; name?: string; it?: string }> };
            for (const e of j.entries ?? []) if (e.it) out.push({ file: `${dir}/${f}`, id: e.id ?? e.name ?? '?', it: e.it });
        }
    }
    return out;
}

describe('famiglie di draghi: una sola resa italiana (T22)', () => {
    it('ogni chiave della tabella delle forme sbagliate esiste in dragonKinds', () => {
        for (const key of Object.keys(WRONG)) expect(KINDS[key], `dragonKinds non ha «${key}»`).toBeTruthy();
    });

    it('nessuna descrizione usa una forma sbagliata di una famiglia di draghi (usa la resa di dragonKinds)', () => {
        const rules = Object.entries(WRONG).map(([key, forms]) => ({ key, correct: KINDS[key], re: new RegExp(`${DRAGON}(?:${forms.join('|')})(?![\\p{L}])`, 'iu') }));
        const errors: string[] = [];
        for (const t of loadTexts()) {
            for (const r of rules) {
                const m = r.re.exec(t.it);
                if (m) errors.push(`${t.file}/${t.id}: «${m[0]}» → famiglia ${r.key} = «${r.correct}»`);
            }
        }
        expect(errors, `Forme sbagliate di famiglie di draghi (resa giusta = dragonKinds in creatures-summon.json):\n${errors.slice(0, 12).join('\n')}`).toEqual([]);
    });

    it('le forme sbagliate sono riconosciute nei testi (la regola funziona)', () => {
        const hit = (text: string) => Object.entries(WRONG).filter(([, forms]) => new RegExp(`${DRAGON}(?:${forms.join('|')})(?![\\p{L}])`, 'iu').test(text)).map(([k]) => k);
        expect(hit('I draghi sussurranti vivono qui.')).toEqual(['Whisper']);
        expect(hit('Un drago di brace.')).toEqual(['Cinder']);
        expect(hit('Un drago delle rune e un drago del diletto.')).toEqual(['Rune', 'Delight']);
        expect(hit('Un drago di Cenere, un drago runico e i draghi gementi.')).toEqual([]);
        expect(hit('Il drago di mare e il drago di marmo.')).toEqual(['Sea']);
    });
});
