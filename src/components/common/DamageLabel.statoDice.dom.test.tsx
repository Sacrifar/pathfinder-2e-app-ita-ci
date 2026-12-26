// @vitest-environment happy-dom
/**
 * Fix QA giro I-2, punto 3: nel dettaglio del tiro già eseguito di Fire Poi / Glacier Hammer il testo mostra «(+1d4 )» / «(+1d6 )»: il tipo del dado di stato c'è, ma è l'ICONA
 * (titolo e nome accessibile «fuoco» / «freddo»), come per ogni altro tipo di danno dell'etichetta (`DamageLabel`: i tipi tra parentesi diventano icone, solo resa visiva).
 * Questo test fissa che il tipo non va perso: l'icona del dado extra ha il tipo giusto, e il testo senza icone non è un difetto del dato.
 */
import { describe, expect, it } from 'vitest';
import { act, type ReactElement } from 'react';
import { createRoot } from 'react-dom/client';
import { DamageLabel } from './DamageFormula';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function render(el: ReactElement) {
    const container = document.createElement('div');
    act(() => { createRoot(container).render(el); });
    return container;
}

describe('Etichetta del tiro di danno con un dado di stato: il tipo è l\'icona con nome accessibile', () => {
    it.each([['Danno: Poi di Fuoco (contundente) (+1d4 fuoco)', ['contundente', 'fuoco']], ['Danno: Martello del Ghiacciaio (contundente) (+1d6 freddo)', ['contundente', 'freddo']]])('%s', (text, types) => {
        const c = render(<DamageLabel text={text} language="it" />);
        const titles = [...c.querySelectorAll('.damage-type-icon')].map(s => s.getAttribute('title'));
        expect(titles).toEqual(types);
        // FL-D2 (qa-ondata3-deploy.md, già visto nei giri H e I-2): il tipo era solo l'aria-label dell'icona, e chi legge il testo vedeva «(+1d4 )».
        // Ora la parola sta nel testo (nascosta alla vista, accanto all'icona) e l'icona è decorativa: il tipo si legge una volta sola
        expect(c.textContent).toBe(text);
        expect([...c.querySelectorAll('svg')].map(s => s.getAttribute('aria-hidden'))).toEqual(types.map(() => 'true'));
        expect([...c.querySelectorAll('.damage-type-icon .sidebar-sr-only')].map(s => s.textContent)).toEqual(types);
    });

    it('titolo del danno della Spada d\'Arme: niente parentesi vuote nel testo («Tiro del danno: Spada d\'Arme (tagliente)»)', () => {
        const c = render(<DamageLabel text="Tiro del danno: Spada d'Arme (tagliente)" language="it" />);
        expect(c.textContent).toBe("Tiro del danno: Spada d'Arme (tagliente)");
        expect(c.textContent).not.toContain('()');
        expect(c.querySelector('.damage-type-icon svg')).not.toBeNull();
        const en = render(<DamageLabel text="Damage Roll: Longsword (slashing) (Critical)" language="en" />);
        expect(en.textContent).toBe('Damage Roll: Longsword (slashing) (Critical)');
    });
});
