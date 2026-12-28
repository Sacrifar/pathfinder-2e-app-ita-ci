/**
 * QA n264: nel modale dell'Alchimista i pulsanti dei mutageni (MutagenControls, `.effect-ally-renew-btn`) erano senza bordo, perché
 * il loro colore `--ally-color` era definito solo sul pannello situazionale e sulla colonna degli effetti attivi: `border: 1px solid
 * var(--ally-color)` con la variabile mancante non vale.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const css = (name: string): string => readFileSync(fileURLToPath(new URL(`./${name}`, import.meta.url)), 'utf8');
const block = (source: string, selector: string): string => {
    const escaped = selector.replace(/[.()]/g, '\\$&');
    return source.match(new RegExp(`(?:^|\\n)${escaped}\\s*\\{([^}]*)\\}`))?.[1] ?? '';
};

describe('pulsanti dei mutageni nel modale dell\'Alchimista', () => {
    it('il modale definisce il colore del bordo che il pulsante usa', () => {
        expect(block(css('situational-effects.css'), '.effect-ally-renew-btn')).toContain('border: 1px solid var(--ally-color)');
        expect(block(css('alchemist-modal.css'), '.alchemist-modal-content')).toContain('--ally-color: var(--desktop-accent-blue)');
    });

    it('due pulsanti vicini non si toccano', () => {
        expect(block(css('alchemist-modal.css'), ':where(.alchemist-modal-content) .effect-ally-renew-btn')).toContain('margin-right');
    });
});
