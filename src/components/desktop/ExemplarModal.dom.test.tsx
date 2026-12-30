// @vitest-environment happy-dom
/**
 * ExemplarModal (SF2 basse L-q): ikon bloccato (4º senza Ikon Aggiuntivo) con testi italiani corretti e motivo
 * annunciato (aria-disabled + aria-describedby, pulsante focusabile, click senza effetto).
 * Pragma valido solo per questo file (vitest.config.ts: node).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { en } from '../../i18n/en';
import { it as itDict } from '../../i18n/it';
import { createEmptyCharacter, type Character } from '../../types/character';
import { getClassIdByName } from '../../data/classSpecializations';
import { EXEMPLAR_IKONS } from '../../utils/exemplarIkons';
import { IKON, getExemplarStrikeEffects } from '../../utils/exemplarImmanence';
import { shiftImmanence } from '../../utils/exemplarSpark';
import { ExemplarModal } from './ExemplarModal';
const lang = vi.hoisted(() => ({ value: 'it' as 'it' | 'en' }));
vi.mock('../../hooks/useLanguage', () => ({
    useLanguage: () => ({
        language: lang.value,
        t: (k: string) => (lang.value === 'it' ? itDict : en)[k] ?? k,
    }),
}));

// Riepilogo scelte del piano: non è oggetto del test (e richiede il resto dell'hook di lingua)
vi.mock('./PlanChoiceSummary', () => ({ PlanChoiceSummary: () => null }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const [ikonA, ikonB, ikonC, ikonD] = EXEMPLAR_IKONS;

/** Livello 7 senza Ikon Aggiuntivo: massimo 3 ikon, il 4º è salvato ma non utilizzabile; la scintilla sta proprio sul 4º. */
function lockedCharacter(): Character {
    const c = createEmptyCharacter();
    c.classId = getClassIdByName('Exemplar')!;
    c.level = 7;
    c.exemplarIkons = { selectedIkons: [ikonA.id, ikonB.id, ikonC.id, ikonD.id], activeIkon: ikonD.id };
    return c;
}

let container: HTMLDivElement;
let root: Root;
const onUpdate = vi.fn();

/** Livello 10 con Ikon Aggiuntivo: il 4º ikon è utilizzabile e la scintilla ci sta davvero. */
function unlockedCharacter(): Character {
    const c = lockedCharacter();
    c.level = 10;
    c.feats = [{ featId: 'additional-ikon', level: 10, source: 'class' }];
    return c;
}

async function open(tab: 'overview' | 'spark' | 'ikons', character: Character = lockedCharacter()): Promise<void> {
    await act(async () => {
        root.render(<ExemplarModal isOpen onClose={() => undefined} character={character} onCharacterUpdate={onUpdate} />);
    });
    if (tab === 'spark' || tab === 'ikons') {
        const tabButton = Array.from(document.body.querySelectorAll('button.exemplar-tab'))[tab === 'ikons' ? 1 : 2] as HTMLButtonElement;
        await act(async () => { tabButton.click(); });
    }
}

describe('ExemplarModal: ikon bloccato', () => {
    beforeEach(() => {
        lang.value = 'it';
        onUpdate.mockReset();
        container = document.createElement('div');
        document.body.appendChild(container);
        root = createRoot(container);
    });
    afterEach(async () => {
        await act(async () => { root.unmount(); });
        container.remove();
        document.body.innerHTML = '';
    });

    it('in italiano: «Ikon Aggiuntivo», ikon «non utilizzabile», scintilla «non attiva», mai «Additional Ikon»', async () => {
        await open('overview');
        const text = document.body.textContent ?? '';
        expect(text).toContain('non utilizzabile a questo livello (4° ikon: serve Ikon Aggiuntivo)');
        expect(text).toContain('scintilla non attiva a questo livello');
        expect(text).not.toContain('Additional Ikon');
        // «non attiva» (femminile) non si dice più di un ikon: solo «scintilla non attiva»
        expect(text.match(/non attiva a questo livello/g)).toHaveLength(1);
        // la carta dell'ikon bloccato è attenuata (classe condivisa) e mostra il motivo a schermo; le altre no
        const cards = Array.from(document.body.querySelectorAll('.ikon-card'));
        expect(cards).toHaveLength(4);
        const lockedCards = cards.filter(c => c.classList.contains('ikon-locked'));
        expect(lockedCards).toHaveLength(1);
        expect(lockedCards[0].querySelector('.ikon-locked-reason')?.textContent).toBe('non utilizzabile a questo livello (4° ikon: serve Ikon Aggiuntivo)');
        // D05: la carta bloccata è un gruppo con nome e motivo collegato (stesso testo del motivo a schermo)
        expect(lockedCards[0].getAttribute('role')).toBe('group');
        expect(lockedCards[0].getAttribute('aria-label')).toBeTruthy();
        expect(document.getElementById(lockedCards[0].getAttribute('aria-describedby')!)?.textContent).toBe('non utilizzabile a questo livello (4° ikon: serve Ikon Aggiuntivo)');
        expect(cards.filter(c => !c.classList.contains('ikon-locked')).every(c => !c.querySelector('.ikon-locked-reason'))).toBe(true);
    });

    it('D05: nella scheda Ikon il 4° ikon bloccato è attenuato, aria-disabled, focusabile e col motivo; gli altri no', async () => {
        await open('ikons');
        const items = Array.from(document.body.querySelectorAll('.ikon-item.selected'));
        expect(items).toHaveLength(4);
        const locked = items.filter(i => i.classList.contains('ikon-locked'));
        expect(locked).toHaveLength(1);
        expect(locked[0].getAttribute('aria-disabled')).toBe('true');
        expect(locked[0].getAttribute('tabindex')).toBe('0');
        const reasonId = locked[0].getAttribute('aria-describedby')!;
        expect(document.getElementById(reasonId)?.textContent).toContain('serve Ikon Aggiuntivo');
        for (const i of items.filter(i => i !== locked[0])) expect(i.hasAttribute('aria-disabled')).toBe(false);
        // la Panoramica allineata: stessa carta bloccata con aria-disabled e focusabile
        await act(async () => { root.unmount(); });
        root = createRoot(container);
        await open('overview');
        const card = document.body.querySelector('.ikon-card.ikon-locked')!;
        expect(card.getAttribute('aria-disabled')).toBe('true');
        expect(card.getAttribute('tabindex')).toBe('0');
    });

    it('il filtro conta le icone mostrate e include Mani del Selvaggio solo fra le armi', async () => {
        await open('ikons');
        const filter = document.body.querySelector<HTMLSelectElement>('.ikons-filters select')!;
        expect.soft(Array.from(filter.options, o => o.textContent)).toEqual(['Tutti', 'Corpo (4)', 'Indossato (8)', 'Arma (9)']);
        for (const [type, count] of [['body', 4], ['worn', 8], ['weapon', 9]] as const) {
            await act(async () => {
                filter.value = type;
                filter.dispatchEvent(new Event('change', { bubbles: true }));
            });
            const cards = Array.from(document.body.querySelectorAll('.ikon-item'));
            expect(cards).toHaveLength(count);
            expect(cards.some(card => card.textContent?.includes('Mani del Selvaggio'))).toBe(type === 'weapon');
        }
    });

    it('Scintilla offre il Pugno per Mani del Selvaggio e applica lo spargimento solo finché è attiva', async () => {
        const c = lockedCharacter();
        c.exemplarIkons = { selectedIkons: [ikonA.id, IKON.hands, ikonB.id], activeIkon: IKON.hands };
        await open('spark', c);
        const menu = document.body.querySelector<HTMLSelectElement>('.spark-weapon-link select')!;
        expect(menu).not.toBeNull();
        expect(menu.parentElement?.textContent).toContain('Mani del Selvaggio');
        expect(menu.querySelector('option[value="fist"]')?.textContent).toBe('Pugno');
        await act(async () => {
            menu.value = 'fist';
            menu.dispatchEvent(new Event('change', { bubbles: true }));
        });
        const linked: Character = onUpdate.mock.calls[0][0];
        const damage = (ch: Character) => getExemplarStrikeEffects(ch, { id: 'fist', name: 'Fist', traits: ['unarmed'], damageDice: 2, range: null });
        expect(damage(linked).flat).toEqual([{ name: 'Hands of the Wildling (splash)', damageType: 'spirit', value: 2 }]);
        expect(damage(linked).optional).toEqual([]);
        expect(damage(shiftImmanence(linked, ikonA.id)).flat).toEqual([]);
    });

    it('scheda Scintilla: «La scelta resta salvata…» passa da t() in italiano e in inglese', async () => {
        await open('spark');
        expect(document.body.textContent).toContain('La scelta resta salvata; sposta la scintilla in un altro ikon.');
        await act(async () => { root.unmount(); });
        root = createRoot(container);
        lang.value = 'en';
        await open('spark');
        expect(document.body.textContent).toContain('The choice stays saved; shift the spark to another ikon.');
    });

    it('scheda Scintilla: il titolo «Ikon attivo» c\'è solo se la scintilla è su un ikon utilizzabile (L10 sì, L9 no)', async () => {
        const titles = () => Array.from(document.body.querySelectorAll('.spark-status-card h4')).map(h => h.textContent);
        await open('spark');
        expect(titles()).toEqual([]);
        expect(document.body.querySelector('.spark-status-card .no-active-ikon')?.textContent).toContain('scintilla non attiva a questo livello');
        await act(async () => { root.unmount(); });
        root = createRoot(container);
        await open('spark', unlockedCharacter());
        expect(titles()).toEqual(['Ikon attivo']);
        expect(document.body.querySelector('.spark-status-card .active-ikon-display')).not.toBeNull();
    });

    it('in inglese i testi restano coerenti (Additional Ikon è il nome inglese del talento)', async () => {
        lang.value = 'en';
        await open('overview');
        const text = document.body.textContent ?? '';
        expect(text).toContain('not usable at this level (4th ikon: needs Additional Ikon)');
        expect(text).toContain('spark not active at this level');
    });

    it('pulsante bloccato: aria-disabled, focusabile, descritto dal motivo, click senza effetto', async () => {
        await open('spark');
        const buttons = Array.from(document.body.querySelectorAll<HTMLButtonElement>('.spark-all-ikons button'));
        expect(buttons).toHaveLength(4);
        const locked = buttons[3];
        expect(locked.getAttribute('aria-disabled')).toBe('true');
        expect(locked.disabled).toBe(false);
        const reason = document.getElementById(locked.getAttribute('aria-describedby')!);
        expect(reason?.textContent).toBe('non utilizzabile a questo livello (4° ikon: serve Ikon Aggiuntivo)');
        await act(async () => { locked.click(); });
        expect(onUpdate).not.toHaveBeenCalled();
        // gli ikon utilizzabili restano normali e il click cambia la scintilla
        expect(buttons[0].hasAttribute('aria-disabled')).toBe(false);
        expect(buttons[0].hasAttribute('aria-describedby')).toBe(false);
        await act(async () => { buttons[0].click(); });
        expect(onUpdate).toHaveBeenCalledTimes(1);
    });
});
