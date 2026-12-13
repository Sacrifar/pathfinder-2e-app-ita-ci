// @vitest-environment happy-dom
/**
 * Lotto E1: la riga del pannello situazionale delle ItemAlteration dei tratti dietro una spunta dice cosa dà (tratti), cosa toglie («perde: …»)
 * e il passo del dado dell'arma: Grasping Reach (portata + dado un passo più piccolo) e Fighter's Fork (perde Lancio), in italiano e in inglese.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { createEmptyCharacter, type Character } from '../../types';
import { getClassIdByName } from '../../data/classMetadata';
import { getFeats, getGear, getWeapons } from '../../data/pf2e-loader';
import { en } from '../../i18n/en';
import { it as itDict } from '../../i18n/it';
import { LanguageProvider } from '../../hooks/useLanguage';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { clearArmedModifiers } from '../../utils/optionalRollStore';
import { traitNameIt } from '../../utils/traitLabel';
import { SituationalEffectsPanel } from './SituationalEffectsPanel';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

const wielded = (name: string) => {
    const item = [...getGear(), ...getWeapons()].find(x => x.name === name)!;
    return { id: item.id, name: item.name, quantity: 1, worn: true, invested: true, wielded: { hands: 'hands' in item && item.hands === 2 ? 2 : 1 } };
};
const withGraspingReach = (): Character => {
    const f = getFeats().find(x => x.name === 'Grasping Reach')!;
    return recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 5,
        feats: [{ featId: f.rawId || f.id, level: 1, source: 'ancestry', slotType: 'ancestry' }], equipment: [wielded('Greatsword')],
    } as unknown as Character);
};
const withFork = (): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 5, feats: [], equipment: [wielded('Fighter\'s Fork')],
} as unknown as Character);

const mount = async (character: Character, language: 'en' | 'it') => {
    localStorage.setItem('pf2e-language', language);
    await act(async () => { root.render(<LanguageProvider><SituationalEffectsPanel character={character} onCharacterUpdate={() => undefined} /></LanguageProvider>); });
};
const text = () => (container.textContent ?? '').replace(/\s+/g, ' ');

beforeEach(() => {
    clearArmedModifiers();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(async () => {
    await act(async () => { root.unmount(); });
    container.remove();
    clearArmedModifiers();
    localStorage.clear();
});

describe('riga delle ItemAlteration dei tratti nel pannello situazionale', () => {
    it('Grasping Reach in italiano: portata e dado un passo più piccolo', async () => {
        await mount(withGraspingReach(), 'it');
        const t = text();
        expect(t).toContain(traitNameIt('reach') as string);
        expect(t).toContain(itDict['situational.strikeDieDown']);
    });

    it('Grasping Reach in inglese: Reach e damage die one step smaller', async () => {
        await mount(withGraspingReach(), 'en');
        const t = text();
        expect(t).toContain('Reach');
        expect(t).toContain(en['situational.strikeDieDown']);
        expect(t).not.toContain(itDict['situational.strikeDieDown']);
    });

    it('Fighter\'s Fork in italiano: perde il tratto Lancio', async () => {
        await mount(withFork(), 'it');
        const t = text();
        expect(t).toContain('perde:');
        // QA giro E (KO 4): il tratto è localizzato come sulle carte e la distanza è in metri (20 ft = 6 m); la spunta ha il nome italiano
        expect(t).toContain('perde: Da lancio 6 m');
        expect(t).not.toContain('Thrown');
        expect(t).toContain('Lunghezza Fluida');
        expect(t).not.toContain('Fluid Length');
    });

    it('Fighter\'s Fork in inglese: loses Thrown', async () => {
        await mount(withFork(), 'en');
        const t = text();
        expect(t).toContain('loses:');
        expect(t).toContain('loses: Thrown 20 ft');
        expect(t).toContain('Fluid Length');
        expect(t).not.toContain('perde:');
    });
});
