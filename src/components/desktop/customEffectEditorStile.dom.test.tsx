// @vitest-environment happy-dom
// Sul pannello GM il riquadro «Effetti» dell'oggetto personalizzato era senza stile: il CSS `cpm-*` lo caricavano solo
// le finestre del pacchetto, e alcune sue regole partivano da `.custom-pack-modal`. Il DOM di prova non fa layout: qui si
// controlla che l'editor porti con sé il CSS e che nelle due finestre i suoi elementi prendano le stesse regole.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import type { CustomEffect } from '../../types/customPack';
import { CustomEffectEditor } from './CustomEffectEditor';

const read = (...path: string[]): string => readFileSync(join(__dirname, ...path), 'utf8').replace(/\r\n/g, '\n');

/** Le regole fuori dalle media query, un selettore alla volta */
const rules = read('..', '..', 'styles', 'custom-pack-modal.css')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/@media[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '');
const parsed = [...rules.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .flatMap(m => m[1].split(',').map(selector => ({ selector: selector.trim(), body: m[2].trim().replace(/\s+/g, ' ') })));

// un bonus condizionato, un valore mancante (messaggio d'errore) e la ricerca dell'incantesimo
const effects: CustomEffect[] = [
    { kind: 'bonus', target: 'ac', bonusType: 'status', value: 1, condition: 'in melee' },
    { kind: 'bonus', target: 'ac', bonusType: 'status', value: '' },
    { kind: 'innate-spell', spellId: '', tradition: 'arcane' } as CustomEffect,
];

/** Per ogni elemento del riquadro, le dichiarazioni che gli arrivano dentro quella finestra */
const styled = (windowClass: string): string[] => {
    const editor = renderToStaticMarkup(<LanguageProvider><CustomEffectEditor effects={effects} onChange={() => undefined} /></LanguageProvider>);
    document.body.innerHTML = `<div class="selection-modal ${windowClass}">${editor}</div>`;
    return [...document.querySelectorAll('.cpm-effects, .cpm-effects *:not(option)')].map(element => {
        // senza doppioni: nei pacchetti alcuni elementi combaciano con tutti e due i selettori della stessa regola
        const declarations = new Set(parsed.filter(r => element.matches(r.selector))
            .flatMap(r => r.body.split(';').map(d => d.trim()).filter(Boolean)));
        return `${element.tagName.toLowerCase()}.${element.getAttribute('class') ?? ''} { ${[...declarations].sort().join('; ')} }`;
    });
};

afterEach(() => { document.body.innerHTML = ''; });

describe('riquadro «Effetti» fuori dall\'editor dei pacchetti', () => {
    it('l\'editor degli effetti importa il proprio stile', () => {
        expect(read('CustomEffectEditor.tsx')).toMatch(/^import '\.\.\/\.\.\/styles\/custom-pack-modal\.css';$/m);
    });

    it('nella finestra dell\'oggetto personalizzato ogni elemento prende le stesse regole che nei pacchetti', () => {
        const pack = styled('custom-pack-modal');
        // prova che il confronto vede davvero il bottone «Aggiungi effetto» vestito
        expect(pack.filter(line => line.startsWith('button.') && line.includes('padding: 4px 10px'))).toHaveLength(1);
        expect(styled('custom-item-modal')).toEqual(pack);
    });

    // `/gm/session` ha `.gm-session` attorno alla finestra: `.gm-session label, button, input, select` (0,1,1) battono
    // `.cpm-field` e spostavano etichette e campi. Il riquadro riafferma quelle proprietà con due classi.
    it('le regole di pagina di /gm/session non spostano etichette e campi', () => {
        const body = (selector: string) => parsed.filter(r => r.selector === selector).map(r => r.body).join(' ');
        expect(body('.cpm-effects .cpm-field')).toMatch(/align-items: stretch; gap: 2px; margin: 0;/);
        for (const control of ['.cpm-field input', '.cpm-field select', '.cpm-add-effect select', '.cpm-add-effect button', '.cpm-effect-head button']) {
            expect(body(`.cpm-effects ${control}`), control).toContain('margin: 0;');
        }
    });
});
