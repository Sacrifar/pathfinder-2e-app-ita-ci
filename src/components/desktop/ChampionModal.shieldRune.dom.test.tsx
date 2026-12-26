// @vitest-environment happy-dom
/**
 * Pannello del Campione, Scudo Benedetto: la runa concessa si legge col nome del grado, come nelle tendine dello scudo
 * (`shieldRunes.ts`), non col numero «N/6».
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { it as itDict } from '../../i18n/it';
import { en as enDict } from '../../i18n/en';
import { classes } from '../../data';
import { getShields, getWeapons } from '../../data/pf2e-loader';
import { createEmptyCharacter, type Character } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { ChampionModal } from './ChampionModal';

const state = vi.hoisted(() => ({ language: 'it' as 'en' | 'it' }));
vi.mock('../../hooks/useLanguage', async importOriginal => ({
    ...(await importOriginal<Record<string, unknown>>()),
    useLanguage: () => ({
        language: state.language,
        t: (k: string) => ((state.language === 'it' ? itDict : enDict) as Record<string, string>)[k] ?? k,
    }),
    // La sezione dell'incantesimo di devozione (PlanChoiceSummary) ora c'è anche senza divinità
    useLocalizedName: () => (e: { name: string; nameIt?: string }) => (state.language === 'it' ? e.nameIt || e.name : e.name),
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
    state.language = 'it';
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
    document.body.innerHTML = '';
});

const champion = (level: number, ownRune?: number): Character => {
    const shield = getShields().find(s => s.name === 'Steel Shield')!;
    return recalculateCharacter({
        ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Champion')!.id, level,
        championData: { blessingSelections: ['blessed-shield'] },
        equippedShield: shield.id,
        equipment: [{ id: shield.id, name: shield.name, bulk: shield.bulk, ...(ownRune ? { runes: { reinforcingRune: ownRune } } : {}) }],
    } as unknown as Character);
};

/** La riga della runa concessa nella scheda «Benedizioni», com'è a schermo */
const grantedLine = async (c: Character, language: 'en' | 'it'): Promise<string> => {
    state.language = language;
    await act(async () => { root.render(<ChampionModal key={`${language}-${c.level}`} isOpen onClose={() => undefined} character={c} onCharacterUpdate={() => undefined} />); });
    const tabs = Array.from(document.body.querySelectorAll<HTMLButtonElement>('.champion-tab'));
    const blessings = tabs.at(-1)!;
    await act(async () => { blessings.click(); });
    const label = ((language === 'it' ? itDict : enDict) as Record<string, string>)['champion.shieldRune'];
    const line = Array.from(document.body.querySelectorAll('.blessing-note')).map(n => n.textContent ?? '').find(text => text.startsWith(label));
    return line ?? '';
};

/** La nota sotto la scelta dell'Armamento Benedetto, com'è a schermo (FL-6) */
const armamentNote = async (equipment: unknown[], itemId: string): Promise<string> => {
    const c = recalculateCharacter({
        ...createEmptyCharacter(), classId: classes.find(cl => cl.name === 'Champion')!.id, level: 5,
        championData: { blessingSelections: ['blessed-armament'], blessedArmament: { itemId, rune: 'ghostTouch' } },
        equipment,
    } as unknown as Character);
    await act(async () => { root.render(<ChampionModal key={itemId} isOpen onClose={() => undefined} character={c} onCharacterUpdate={() => undefined} />); });
    await act(async () => { Array.from(document.body.querySelectorAll<HTMLButtonElement>('.champion-tab')).at(-1)!.click(); });
    return document.body.querySelector('.blessing-armament-picker .blessing-note')?.textContent ?? '';
};

describe('Campione: nota dell\'Armamento Benedetto (FL-6)', () => {
    const longsword = getWeapons().find(w => w.name === 'Longsword')!;
    const sword = { id: longsword.id, name: longsword.name, bulk: longsword.bulk, instanceId: 'sword-1' };
    it('con l\'arma nello zaino la nota dice che runa e specializzazione sono attive', async () => {
        expect(await armamentNote([sword], 'sword-1')).toContain('Runa e specializzazione critica attive');
    });
    it('con l\'arma uscita dallo zaino la nota NON dice che sono attive', async () => {
        const note = await armamentNote([], 'sword-1');
        expect(note).not.toContain('attive');
        expect(note).toContain((itDict as Record<string, string>)['champion.armamentPick']);
    });
});

describe('Campione: la runa dello Scudo Benedetto si chiama col grado', () => {
    it.each([
        [6, 'Minore', 'Minor'],
        [7, 'Inferiore', 'Lesser'],
        [10, 'Moderata', 'Moderate'],
        [13, 'Superiore', 'Greater'],
        [16, 'Maggiore', 'Major'],
        [19, 'Suprema', 'Supreme'],
    ])('livello %i: %s', async (level, gradeIt, grade) => {
        expect(await grantedLine(champion(level), 'it')).toBe(`Runa Rinforzante concessa: ${gradeIt}`);
        expect(await grantedLine(champion(level), 'en')).toBe(`Reinforcing rune granted: ${grade}`);
    });

    it('il livello che scende e risale riporta il grado giusto', async () => {
        expect(await grantedLine(champion(10), 'it')).toContain('Moderata');
        expect(await grantedLine(champion(9), 'it')).toContain('Inferiore');
        expect(await grantedLine(champion(10), 'it')).toContain('Moderata');
    });

    it('la nota della Durezza +1 resta dopo il grado quando lo scudo ha già la runa giusta', async () => {
        expect(await grantedLine(champion(10, 3), 'it'))
            .toBe(`Runa Rinforzante concessa: Moderata · ${(itDict as Record<string, string>)['champion.shieldHardnessBonus']}`);
    });
});
