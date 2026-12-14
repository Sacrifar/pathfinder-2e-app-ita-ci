// @vitest-environment happy-dom
/**
 * Fix QA giro H (D), nota 1: il dettaglio di un'azione di abilità (Disarm e le altre manovre di Atletica, Hide, Feint...) dice «Abilità: Atletica» in italiano, non «Athletics»;
 * il tratto resta quello della tabella dei tratti (Bravado è già il termine italiano in uso: traitLabel.ts, «Azioni bravado»). Un solo punto: ActionDetailContent.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { LanguageProvider } from '../../hooks/useLanguage';
import { ActionDetailContent } from './DetailModal';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
beforeEach(() => { container = document.createElement('div'); document.body.appendChild(container); root = createRoot(container); });
afterEach(() => { act(() => root.unmount()); container.remove(); localStorage.clear(); });

const mount = async (language: 'en' | 'it', skill: string) => {
    localStorage.setItem('pf2e-language', language);
    await act(async () => { root.render(<LanguageProvider><ActionDetailContent name="Disarm" cost="1" description="" traits={['attack', 'bravado']} skill={skill} /></LanguageProvider>); });
    return container.querySelector('.skill-value')!.textContent;
};

describe('Dettaglio di un\'azione di abilità: il nome dell\'abilità è localizzato', () => {
    it.each([['athletics', 'Atletica', 'Athletics'], ['Athletics', 'Atletica', 'Athletics'], ['acrobatics', 'Acrobazia', 'Acrobatics'], ['stealth', 'Furtività', 'Stealth']])('%s → IT «%s», EN «%s»', async (skill, it_, en_) => {
        expect(await mount('it', skill)).toBe(it_);
        act(() => root.unmount()); root = createRoot(container);
        expect(await mount('en', skill)).toBe(en_);
    });
    it('un\'abilità che non è nell\'elenco (una Conoscenza) resta com\'è', async () => {
        expect(await mount('it', 'Fireworks Lore')).toBe('Fireworks Lore');
    });
});
