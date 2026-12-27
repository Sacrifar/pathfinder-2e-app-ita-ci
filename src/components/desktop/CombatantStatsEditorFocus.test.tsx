import { act } from 'react';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import * as languageModule from '../../hooks/useLanguage';
import { mountFake, type FakeNode, type FakeRoot } from '../../hooks/fakeReactRoot';
import { CombatantStatsEditor } from './CombatantStatsEditor';

/* F6 L16-5b. Il campo PF è un popover della riga compatta: quando si chiude (Esc, Applica, −, +) il fuoco deve tornare sul pulsante
 * della barra PF che lo ha aperto, non finire sul body. Il DOM finto non ha `focus()` né `document.activeElement`: `focus` viene
 * messo (solo per questo file) su Object.prototype e registra a chi è stato chiesto. */
// Spia sull'export di useLanguage invece di vi.mock + vi.resetModules(): con isolate:false il reset ricarica un'altra copia di tutto il
// dataset nel worker e un vi.mock non arriva a un componente gia' in cache (cosi' il file falliva «useLanguage must be used within a
// LanguageProvider» a seconda dell'ordine nel worker). La spia vale solo per questo file (afterAll).
beforeAll(() => {
    vi.spyOn(languageModule, 'useLanguage').mockImplementation((() => ({ t: (key: string) => key, language: 'en' })) as never);
});

let focused: unknown = null;
let focusOptions: unknown;
let root: FakeRoot;
beforeEach(() => {
    focused = null;
    focusOptions = undefined;
    // eslint-disable-next-line @typescript-eslint/no-this-alias -- the stub has to remember which node was asked to take the focus
    Object.defineProperty(Object.prototype, 'focus', { configurable: true, enumerable: false, writable: true, value(this: unknown, options?: unknown) { focused = this; focusOptions = options; } });
});
afterEach(() => {
    root?.unmount();
    delete (Object.prototype as { focus?: unknown }).focus;
});
// The next files of the worker must not inherit the mocked language.
afterAll(() => { vi.restoreAllMocks(); });

const classOf = (root: FakeRoot, node: FakeNode) => String(root.props(node).className ?? '');
const button = (r: FakeRoot, cls: string) => r.find('button').find(b => classOf(r, b).split(' ').includes(cls))!;

/** Monta la riga compatta con il campo PF aperto e "digita" un'espressione. Restituisce la barra PF e i contatori. */
function openField(expression = '3') {
    const onHpToggle = vi.fn();
    const onChange = vi.fn();
    root = mountFake();
    root.render(
        <CombatantStatsEditor name="Goblin 1" stats={{ hp: { value: 5, max: 12 }, ac: 16 }} onChange={onChange} part="inline" hpOpen onHpToggle={onHpToggle} />,
    );
    const bar = button(root, 'gm-hp-bar');
    const input = root.find('input').find(i => root.props(i).type === 'text')!;
    if (expression) act(() => { (root.props(input).onChange as (ev: unknown) => void)({ target: { value: expression } }); });
    focused = null; // l'apertura del campo mette il fuoco sul campo: da qui conta solo la chiusura
    return { bar, input, onHpToggle, onChange };
}
const click = (node: FakeNode) => act(() => { (root.props(node).onClick as () => void)(); });

describe('UX-04: danno, cura e «Imposta PF» nel campo del tracker', () => {
    const enter = (node: FakeNode) => act(() => { (root.props(node).onKeyDown as (ev: unknown) => void)({ key: 'Enter', preventDefault: () => undefined }); });
    it('un numero + Invio è un DANNO (prima impostava i PF a quel valore)', () => {
        const { input, onChange } = openField('3');
        enter(input);
        expect(onChange).toHaveBeenCalledWith({ kind: 'hp', expression: { kind: 'damage', amount: 3 } });
    });
    it('«=12» + Invio imposta, «+4» cura', () => {
        const a = openField('=12');
        enter(a.input);
        expect(a.onChange).toHaveBeenCalledWith({ kind: 'hp', expression: { kind: 'set', amount: 12 } });
        root.unmount();
        const b = openField('+4');
        enter(b.input);
        expect(b.onChange).toHaveBeenCalledWith({ kind: 'hp', expression: { kind: 'heal', amount: 4 } });
    });
    it('numero + Invio su un combattente a 0 PF: niente «valore non valido» e il campo si chiude', () => {
        const onHpToggle = vi.fn();
        const onChange = vi.fn();
        root = mountFake();
        root.render(<CombatantStatsEditor name="Goblin 1" stats={{ hp: { value: 0, max: 12 }, ac: 16 }} onChange={onChange} part="inline" hpOpen onHpToggle={onHpToggle} />);
        const input = root.find('input').find(i => root.props(i).type === 'text')!;
        act(() => { (root.props(input).onChange as (ev: unknown) => void)({ target: { value: '5' } }); });
        enter(input);
        expect(root.find('span').some(s => root.props(s).role === 'alert')).toBe(false);
        // il danno a un combattente a 0 PF resta un'operazione valida (i PF restano 0): si invia e il campo si chiude
        expect(onChange).toHaveBeenCalledWith({ kind: 'hp', expression: { kind: 'damage', amount: 5 } });
        expect(onHpToggle).toHaveBeenCalledTimes(1);
    });
    it('i pulsanti dicono «Danno», «Cura» e «Imposta PF»; «Imposta PF» col numero fissa il valore', () => {
        const { onChange } = openField('7');
        const flat = (c: unknown): string => (Array.isArray(c) ? c.map(flat).join('') : typeof c === 'string' ? c : '');
        const text = root.find('button').map(b => flat(root.props(b).children)).join(' | ');
        expect(text).toContain('gm.statsHpDamage');
        expect(text).toContain('gm.statsHpHeal');
        expect(text).toContain('gm.statsHpSetButton');
        click(button(root, 'gm-stats-apply'));
        expect(onChange).toHaveBeenCalledWith({ kind: 'hp', expression: { kind: 'set', amount: 7 } });
    });
});

describe('chiusura del campo PF (popover della riga compatta)', () => {
    it('Applica: il fuoco torna sul pulsante della barra PF e il campo si chiude', () => {
        const { bar, onHpToggle, onChange } = openField('-3');
        click(button(root, 'gm-stats-apply'));
        expect(onChange).toHaveBeenCalledTimes(1);
        expect(onHpToggle).toHaveBeenCalledTimes(1);
        expect(focused).toBe(bar);
    });
    it('Esc: il fuoco torna sulla barra PF', () => {
        const { bar, input, onHpToggle } = openField('');
        act(() => { (root.props(input).onKeyDown as (ev: unknown) => void)({ key: 'Escape' }); });
        expect(onHpToggle).toHaveBeenCalledTimes(1);
        expect(focused).toBe(bar);
    });
    // Il fuoco passa alla barra mentre l'Invio è ancora premuto: senza preventDefault il browser lo consegna alla barra, che è un
    // pulsante, e il riquadro appena chiuso si riapre. Il DOM finto non riproduce quel clic: si controlla che sia annullato
    it.each(['3', '=12', '+4'])('«%s» + Invio: l’azione predefinita del tasto è annullata, il campo si chiude una volta sola', expression => {
        const { bar, input, onHpToggle } = openField(expression);
        const preventDefault = vi.fn();
        act(() => { (root.props(input).onKeyDown as (ev: unknown) => void)({ key: 'Enter', preventDefault }); });
        expect(preventDefault).toHaveBeenCalledTimes(1);
        expect(onHpToggle).toHaveBeenCalledTimes(1);
        expect(focused).toBe(bar);
    });
    it('un tasto qualunque non viene annullato', () => {
        const { input } = openField('3');
        const preventDefault = vi.fn();
        act(() => { (root.props(input).onKeyDown as (ev: unknown) => void)({ key: '4', preventDefault }); });
        expect(preventDefault).not.toHaveBeenCalled();
    });
    // QA #310: con la barra fuori schermo, riprendere il fuoco non deve far scorrere la pagina
    it('Esc: la barra riprende il fuoco senza scorrere la pagina', () => {
        const { bar, input } = openField('');
        act(() => { (root.props(input).onKeyDown as (ev: unknown) => void)({ key: 'Escape' }); });
        expect(focused).toBe(bar);
        expect(focusOptions).toEqual({ preventScroll: true });
    });
    it('− e +: il fuoco torna sulla barra PF', () => {
        for (const sign of ['−', '+']) {
            const { bar, onHpToggle } = openField('2');
            const signs = root.find('button').filter(b => classOf(root, b).split(' ').includes('gm-hp-sign'));
            click(signs[sign === '−' ? 0 : 1]);
            expect(onHpToggle).toHaveBeenCalledTimes(1);
            expect(focused).toBe(bar);
            root.unmount();
        }
    });
    it('campo vuoto: − e + inviano un passo di 1 PF, il campo resta aperto e non compare «non capito»', () => {
        const { onHpToggle, onChange } = openField('');
        const signs = root.find('button').filter(b => classOf(root, b).split(' ').includes('gm-hp-sign'));
        click(signs[0]);
        click(signs[1]);
        click(signs[0]);
        expect(onChange).toHaveBeenCalledTimes(3);
        expect(onChange.mock.calls.map(c => c[0].expression)).toEqual([
            { kind: 'damage', amount: 1 }, { kind: 'heal', amount: 1 }, { kind: 'damage', amount: 1 },
        ]);
        expect(onHpToggle).not.toHaveBeenCalled();
        expect(root.find('span').some(s => root.props(s).role === 'alert')).toBe(false);
    });
    it('il segnaposto non e\' piu\' «-7» e i pulsanti sono attivi con PF', () => {
        openField('');
        const input = root.find('input').find(i => root.props(i).type === 'text')!;
        expect(root.props(input).placeholder).toBe('gm.statsHpAmountPlaceholder');
        const signs = root.find('button').filter(b => classOf(root, b).split(' ').includes('gm-hp-sign'));
        expect(signs.every(s => root.props(s).disabled === false)).toBe(true);
    });
    it('testo non valido: il campo resta aperto e il fuoco non si sposta', () => {
        const { onHpToggle } = openField('abc');
        click(button(root, 'gm-stats-apply'));
        expect(onHpToggle).not.toHaveBeenCalled();
        expect(focused).toBeNull();
    });
});
