import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mountFake, type FakeNode, type FakeRoot } from '../../hooks/fakeReactRoot';
import { createEmptyCharacter, type Character } from '../../types';
import { getFeats, getHeritages } from '../../data/pf2e-loader';
import { getClassIdByName } from '../../data/classMetadata';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { isToggleOn, setSituationToggle } from '../../utils/situationalToggles';
import { INHALE_EXHALE_TOGGLE } from '../../utils/dragonetBreath';
import { DragonetBreathCard } from './DragonetBreathCard';
import { en } from '../../i18n/en';
import { it as itStrings } from '../../i18n/it';

/* La carta del Soffio del Draghetto nel pannello Azioni: tre tiri di danno (TS base), la spunta di Inspira, Espira! (resta accesa per tutti i bersagli
 * dello stesso soffio) e il suo spegnimento con «Soffio usato». Lingua e registro dei dadi sono finti; il DOM è quello finto del progetto. */
vi.mock('../../hooks/useLanguage', () => ({ useLanguage: () => ({ t: (key: string) => key, language: 'en' }) }));
const rollDice = vi.fn();
vi.mock('../../hooks/useDiceRoller', () => ({ useDiceRoller: () => ({ rollDice }) }));

let root: FakeRoot | undefined;
beforeEach(() => { rollDice.mockReset(); });
afterEach(() => { root?.unmount(); root = undefined; });

const textOf = (node: FakeNode): string => (node.nodeType === 3 ? (node.nodeValue ?? node.textContent) : node.childNodes.length === 0 ? node.textContent : node.childNodes.map(textOf).join(' '));
function collect(node: FakeNode, tag: string, out: FakeNode[] = []) {
    if (node.nodeType === 1 && node.nodeName.toLowerCase() === tag) out.push(node);
    node.childNodes.forEach(c => collect(c, tag, out));
    return out;
}
const buttonWith = (text: string) => collect(root!.container, 'button').find(b => textOf(b).includes(text));
const click = (node: FakeNode | undefined) => { expect(node).toBeDefined(); act(() => { (root!.props(node!).onClick as () => void)(); }); };

const featEntry = (name: string, level: number) => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'ancestry', slotType: 'ancestry' };
};
const build = (heritage: string | null, level: number, feats = ['Dragonet Breath']): Character =>
    recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level,
        heritageId: heritage ? getHeritages().find(h => h.name === heritage)!.id : '',
        feats: feats.map(n => featEntry(n, n === 'Inhale, Exhale!' ? 5 : 1)),
    } as Character);

function mount(character: Character, onCharacterUpdate?: (c: Character) => void) {
    root = mountFake();
    root.render(<DragonetBreathCard character={character} onCharacterUpdate={onCharacterUpdate} />);
    return () => textOf(root!.container);
}

describe('DragonetBreathCard', () => {
    it('senza il talento non mostra nulla; senza eredità da draghetto chiede di sceglierla', () => {
        expect(mount(build('Homing Drake', 5, [])) ()).toBe('');
        root!.unmount();
        expect(mount(build(null, 5))()).toContain('dragonet.noHeritage');
    });

    it('Homing Drake liv 5: tre tiri di danno (3d4 acido, doppio, dimezzato) con la CD e la forma', () => {
        const text = mount(build('Homing Drake', 5))();
        expect(text).toContain('3d4');
        expect(text).toContain('30 ft');
        // tiro base su Riflessi: una chiave sola, «TS base su Riflessi» in italiano (revisione #479, B7)
        expect(text.replace(/\s+/g, ' ')).toContain('dragonet.saveBasic.reflex dragonet.dc');
        expect(text).not.toContain('dragonet.save.reflex');
        expect(['fortitude', 'reflex', 'will'].map(s => itStrings[`dragonet.saveBasic.${s}`])).toEqual(['TS base su Tempra', 'TS base su Riflessi', 'TS base su Volontà']);
        expect(['fortitude', 'reflex', 'will'].map(s => en[`dragonet.saveBasic.${s}`])).toEqual(['Fortitude save (basic)', 'Reflex save (basic)', 'Will save (basic)']);
        click(buttonWith('dragonet.failure'));
        expect(rollDice).toHaveBeenLastCalledWith('3d4', expect.any(String), expect.objectContaining({ element: 'acid', halved: false, isCrit: false }));
        click(buttonWith('dragonet.critFail'));
        expect(rollDice).toHaveBeenLastCalledWith('3d4', expect.any(String), expect.objectContaining({ isCrit: true, multiply: expect.objectContaining({ factor: 2, undoubledDice: 0 }) }));
        click(buttonWith('dragonet.successHalf'));
        expect(rollDice).toHaveBeenLastCalledWith('3d4', expect.any(String), expect.objectContaining({ halved: true }));
    });

    it('nessun «Triplo»: il ×3 vale solo per i colpi critici con tiro per colpire, qui il critico e\' il fallimento critico del tiro salvezza', () => {
        const text = mount(build('Homing Drake', 5))();
        expect(text).toContain('dragonet.critFail');
        expect(text).not.toContain('Triple');
        expect(text).not.toContain('×3');
        expect(buttonWith('dragonet.tripleFail')).toBeUndefined();
    });

    it('Fey e Pearl: nessun tiro di danno, resta «Soffio usato» (attesa 1d4 round); la spunta promette solo la lunghezza', () => {
        for (const h of ['Fey Dragonet', 'Pearl Dragonet']) {
            const text = mount(build(h, 5, ['Dragonet Breath', 'Inhale, Exhale!']), vi.fn())();
            expect(buttonWith('dragonet.failure')).toBeUndefined();
            expect(text).toContain('dragonet.inhaleLength');
            expect(text).not.toContain('dragonet.inhale ');
            click(buttonWith('dragonet.used'));
            expect(rollDice).toHaveBeenLastCalledWith('1d4', expect.any(String), expect.any(Object));
            root!.unmount();
        }
    });

    it('House Drake: la carta dice che conta come argento; gli altri no', () => {
        expect(mount(build('House Drake', 5))()).toContain('dragonet.silver');
        root!.unmount();
        expect(mount(build('Homing Drake', 5))()).not.toContain('dragonet.silver');
    });

    it('senza onCharacterUpdate la carta tira lo stesso e non offre la spunta', () => {
        mount(build('Homing Drake', 5, ['Dragonet Breath', 'Inhale, Exhale!']));
        expect(collect(root!.container, 'input')).toHaveLength(0);
        click(buttonWith('dragonet.failure'));
        expect(rollDice).toHaveBeenLastCalledWith('3d4', expect.any(String), expect.any(Object));
        click(buttonWith('dragonet.used'));
        expect(rollDice).toHaveBeenLastCalledWith('1d4', expect.any(String), expect.any(Object));
    });

    it('Inspira, Espira!: la spunta si accende dalla carta, dà un dado e +5 ft; più bersagli dallo stesso soffio tirano tutti con il dado in più; «Soffio usato» la spegne', () => {
        const base = build('Homing Drake', 5, ['Dragonet Breath', 'Inhale, Exhale!']);
        const onUpdate = vi.fn();
        mount(base, onUpdate);
        // accensione: il personaggio nuovo ha la spunta
        const box = collect(root!.container, 'input')[0];
        act(() => { (root!.props(box).onChange as (e: unknown) => void)({ target: { checked: true } }); });
        const switchedOn = onUpdate.mock.calls[0][0] as Character;
        expect(isToggleOn(switchedOn, INHALE_EXHALE_TOGGLE)).toBe(true);
        root!.unmount();

        // con la spunta accesa: 4d4, 35 ft
        onUpdate.mockReset();
        const text = mount(setSituationToggle(base, INHALE_EXHALE_TOGGLE, true), onUpdate)();
        expect(text).toContain('4d4');
        expect(text).toContain('35 ft');
        // due bersagli dello stesso soffio: tiro pieno, poi dimezzato, entrambi con il dado in più; la spunta non si spegne
        click(buttonWith('dragonet.failure'));
        expect(rollDice).toHaveBeenLastCalledWith('4d4', expect.any(String), expect.any(Object));
        click(buttonWith('dragonet.successHalf'));
        expect(rollDice).toHaveBeenLastCalledWith('4d4', expect.any(String), expect.objectContaining({ halved: true }));
        click(buttonWith('dragonet.critFail'));
        expect(rollDice).toHaveBeenLastCalledWith('4d4', expect.any(String), expect.objectContaining({ isCrit: true, multiply: expect.objectContaining({ factor: 2 }) }));
        expect(onUpdate).not.toHaveBeenCalled();
        // il soffio è finito: attesa 1d4 e la spunta si spegne
        click(buttonWith('dragonet.used'));
        expect(rollDice).toHaveBeenLastCalledWith('1d4', expect.any(String), expect.any(Object));
        const spent = onUpdate.mock.calls.at(-1)![0] as Character;
        expect(isToggleOn(spent, INHALE_EXHALE_TOGGLE)).toBe(false);
    });

    it('senza il talento di livello 5 la spunta non c\'è', () => {
        mount(build('Homing Drake', 5), vi.fn());
        expect(collect(root!.container, 'input')).toHaveLength(0);
    });
});
