// @vitest-environment happy-dom
import { describe, it, expect } from 'vitest';
import { act, type ReactElement } from 'react';
import { createRoot } from 'react-dom/client';
import { computeAnimalCompanionCombat, getAnimalCompanionById } from '../../data/pets';
import { DamageFormula, DamageTypeIcon } from './DamageFormula';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function render(el: ReactElement) {
    const container = document.createElement('div');
    act(() => { createRoot(container).render(el); });
    return { container };
}

describe('DamageFormula', () => {
    it('IT: tipi come icone con title e aria-label in italiano, dadi e «persistente» restano testo', () => {
        const { container } = render(<DamageFormula text="2d6+4 tagliente + 1d6 fuoco + 1d4 spirituale + 2 vuoto persistente + 1 senza tipo" language="it" />);
        const icons = [...container.querySelectorAll('svg.pf2e-icon')].map(s => s.getAttribute('data-icon'));
        expect(icons).toEqual(['damage-slashing', 'fire', 'ghost', 'damage-void', 'damage-untyped']);
        const titles = [...container.querySelectorAll('.damage-type-icon')].map(s => s.getAttribute('title'));
        expect(titles).toEqual(['tagliente', 'fuoco', 'spirituale', 'vuoto', 'senza tipo']);
        const labels = [...container.querySelectorAll('svg')].map(s => s.getAttribute('aria-label'));
        expect(labels).toEqual(titles);
        expect(container.textContent).toContain('2d6+4');
        expect(container.textContent).toContain('persistente');
        expect(container.textContent).not.toContain('tagliente');
    });

    it.each([
        ['it', '6d6 fuoco + 10 sanguinamento persistente', 'sanguinamento'],
        ['en', '6d6 fire + 10 persistent bleed', 'bleed'],
    ])('celle dei danni (%s): solo il tipo del persistente porta anche la parola, che il telefono mostra', (lang, text, word) => {
        const { container } = render(<DamageFormula text={text} language={lang} persistentWords />);
        const persistent = [...container.querySelectorAll('.damage-type-icon.is-persistent')];
        expect(persistent.map(s => s.querySelector('.sidebar-sr-only')?.textContent)).toEqual([word]);
        // la parola è nel testo, quindi l'icona non la ripete ai lettori di schermo
        expect(persistent[0].querySelector('svg')?.getAttribute('aria-label')).toBeNull();
        // il danno non persistente resta com'era
        expect(container.querySelector('.damage-type-icon:not(.is-persistent) .sidebar-sr-only')).toBeNull();
    });

    it('senza `persistentWords` il persistente resta com\'era', () => {
        const { container } = render(<DamageFormula text="10 sanguinamento persistente" language="it" />);
        expect(container.querySelector('.is-persistent')).toBeNull();
        expect(container.textContent).not.toContain('sanguinamento');
    });

    it('EN: slug inglesi, title in inglese', () => {
        const { container } = render(<DamageFormula text="1d8 slashing + 1d6 cold" language="en" />);
        expect([...container.querySelectorAll('.damage-type-icon')].map(s => s.getAttribute('title'))).toEqual(['slashing', 'cold']);
    });

    it('tipo sconosciuto, guarigione (minuscolo come nella formula vera) e «Forza» caratteristica restano testo', () => {
        const { container } = render(<DamageFormula text="1d6 sacro + 2 guarigione + Forza" language="it" />);
        expect(container.querySelectorAll('svg')).toHaveLength(0);
        expect(container.textContent).toBe('1d6 sacro + 2 guarigione + Forza');
    });

    it('nessun falso positivo dentro un\'altra parola («mentale», «fireball», «forza» in «rinforzata»)', () => {
        for (const [text, lang] of [['mentalmente fireball', 'it'], ['1d6 fireball mentality', 'en'], ['rinforzata coldly', 'it'], ['gelosia freddoso', 'it']] as const) {
            const { container } = render(<DamageFormula text={text} language={lang} />);
            expect(container.querySelectorAll('svg'), text).toHaveLength(0);
            expect(container.textContent, text).toBe(text);
        }
    });

    it('freddo: «gelo» (termine attuale) e «freddo» (nuovo) sono entrambi il tipo cold, EN «cold»', () => {
        for (const word of ['gelo', 'freddo']) {
            const { container } = render(<DamageFormula text={`2d6 ${word}`} language="it" />);
            expect(container.querySelector('svg')?.getAttribute('data-icon'), word).toBe('damage-cold');
            expect(container.querySelector('svg')?.getAttribute('aria-label'), word).toBe(word);
        }
        expect(render(<DamageFormula text="2d6 cold" language="en" />).container.querySelector('svg')?.getAttribute('data-icon')).toBe('damage-cold');
    });

    it('Pungiglione dello Scorpione (dati reali): dado extra «poison» grezzo in inglese; in IT title/aria «veleno», in EN «poison»', () => {
        const scorpion = computeAnimalCompanionCombat(getAnimalCompanionById('scorpion')!, 3, 'young', undefined, { specialized: false });
        const stinger = scorpion.attacks.find(a => a.name === 'Stinger')!;
        expect(stinger.damage).toMatch(/\+ \d+d4 poison$/);
        const it = render(<DamageFormula text={stinger.damage} language="it" />).container.querySelector('.damage-type-icon')!;
        expect(it.getAttribute('title')).toBe('veleno');
        expect(it.querySelector('svg')?.getAttribute('aria-label')).toBe('veleno');
        expect(it.querySelector('svg')?.getAttribute('data-icon')).toBe('poison');
        expect(render(<DamageFormula text={stinger.damage} language="en" />).container.querySelector('.damage-type-icon')?.getAttribute('title')).toBe('poison');
    });

    it('DamageTypeIcon con label: title e aria-label usano la parola del pannello; tipo mancante: niente', () => {
        const { container } = render(<DamageTypeIcon type="cold" language="it" label="Gelo" />);
        expect(container.querySelector('.damage-type-icon')?.getAttribute('title')).toBe('Gelo');
        expect(container.querySelector('svg')?.getAttribute('aria-label')).toBe('Gelo');
        expect(render(<DamageTypeIcon type={undefined as unknown as string} language="it" />).container.innerHTML).toBe('');
    });

    it('DamageTypeIcon senza icona: parola', () => {
        const { container } = render(<DamageTypeIcon type="holy" language="it" />);
        expect(container.textContent).toBe('sacro');
        expect(container.querySelectorAll('svg')).toHaveLength(0);
    });
});
