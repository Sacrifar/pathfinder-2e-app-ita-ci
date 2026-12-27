import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { mountFake, type FakeNode, type FakeRoot } from '../../hooks/fakeReactRoot';
import { createEmptyCharacter } from '../../types';
import type { Character, CharacterFeat } from '../../types';
import { classes } from '../../data';
import { getArmor, getFeats } from '../../data/pf2e-loader';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { parseFeatChoices } from '../../utils/featChoiceParsing';
import { DefensePanel } from './DefensePanel';

/* What the player reads in the Defense tab: the row of the armor that has its own proficiency (Armiger's Protection) and the note of a
 * resistance doubled against some damage. */

vi.mock('../../services/gmSession', () => ({ shareSessionRoll: vi.fn() }));

let root: FakeRoot | null = null;
beforeEach(() => {
    vi.stubGlobal('localStorage', { getItem: () => 'it', setItem: () => undefined, removeItem: () => undefined });
    vi.stubGlobal('window', {
        event: undefined, addEventListener: () => undefined, removeEventListener: () => undefined, dispatchEvent: () => true, HTMLIFrameElement: class {},
        history: { state: null, pushState: () => undefined, back: () => undefined },
    });
    Object.defineProperty(Object.prototype, 'focus', { configurable: true, enumerable: false, writable: true, value: () => undefined });
});
afterEach(async () => {
    root?.unmount();
    root = null;
    await new Promise(resolve => setTimeout(resolve, 5));
    delete (Object.prototype as { focus?: unknown }).focus;
    vi.unstubAllGlobals();
});

const textOf = (n: FakeNode): string => (n.childNodes.length === 0 ? n.textContent ?? '' : n.childNodes.map(textOf).join(''));
const hasClass = (r: FakeRoot, n: FakeNode, cls: string) => String(r.props(n).className ?? '').split(' ').includes(cls);

const featByName = (name: string) => getFeats().find(f => f.name === name)!;
const render = (c: Character) => {
    const r = mountFake();
    root = r;
    r.render(<LanguageProvider><DiceRollerProvider><DefensePanel character={c} ac={20} onCharacterUpdate={() => undefined} /></DiceRollerProvider></LanguageProvider>);
    const blocks = (cls: string) => r.find('div').filter(n => hasClass(r, n, cls)).map(textOf);
    return { proficiencies: blocks('weapon-prof-item'), resistances: blocks('resistance-item') };
};

describe('Defense tab', () => {
    it('Wizard with Armiger’s Protection: the Hellknight Breastplate has its own row, trained', () => {
        const breastplate = getArmor().find(a => a.name === 'Hellknight Breastplate')!;
        const feat = featByName("Armiger's Protection");
        const entry: CharacterFeat = {
            featId: feat.id, level: 4, source: 'class', slotType: 'class',
            choices: ['hellknight-breastplate'], choiceMap: { [parseFeatChoices(feat)[0].flag]: 'hellknight-breastplate' },
        };
        const dedication: CharacterFeat = { featId: featByName('Hellknight Dedication').id, level: 2, source: 'class', slotType: 'class' };
        const c = recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(x => x.name === 'Wizard')!.id, level: 4, feats: [dedication, entry] } as Character);
        const row = render(c).proficiencies.find(text => text.includes(breastplate.nameIt!));
        expect(row, 'row of the armor').toBeDefined();
        // trained at level 4: +6
        expect(row).toContain('+6');
    });

    it('Ghostly Resistance: «doppia contro non magico: 4» next to the number 2', () => {
        const feats = ['Ghost Dedication', 'Ghostly Resistance'].map(name => ({ featId: featByName(name).id, level: 4, source: 'class', slotType: 'class' }) as CharacterFeat);
        const c = recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(x => x.name === 'Fighter')!.id, level: 10, feats } as Character);
        const row = render(c).resistances.find(text => text.includes('Tutti i danni'));
        expect(row).toContain('(doppia contro non magico: 4)');
    });
});
