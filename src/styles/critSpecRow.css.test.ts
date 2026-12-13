/**
 * FL-1: sulla carta di un Colpo con specializzazione critica attiva, «Abilitato» andava a capo una lettera per riga e il testo dell'effetto
 * si stringeva accanto a «Danni». `.crit-spec-row` ha `grid-column: 1 / -1` ma ereditava `display: contents` da `.weapon-stat-row`, quindi
 * l'etichetta e il valore finivano nelle colonne `auto 1fr auto` della griglia, dove `overflow-wrap: anywhere` (radice della scheda mobile)
 * riduce il minimo della colonna `1fr` a una lettera. La riga deve essere un blocco a tutta larghezza (come le spunte, che lo ottengono dallo stile in linea).
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('src/styles/desktop.css', 'utf8');

describe('FL-1: la riga della specializzazione critica è a tutta larghezza', () => {
    it('.crit-spec-row non resta «display: contents» (flex con a capo) e può restringersi (min-width: 0)', () => {
        const body = /\n\.crit-spec-row\s*\{([^}]*)\}/.exec(css)?.[1] ?? '';
        expect(body).toMatch(/grid-column:\s*1\s*\/\s*-1/);
        expect(body).toMatch(/display:\s*flex/);
        expect(body).toMatch(/flex-wrap:\s*wrap/);
        expect(body).toMatch(/min-width:\s*0/);
    });
});
