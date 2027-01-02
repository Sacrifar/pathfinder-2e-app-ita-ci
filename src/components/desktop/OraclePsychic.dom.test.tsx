// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { getClassIdByName } from '../../data/classMetadata';
import { createEmptyCharacter } from '../../types/character';
import { PSYCHIC_CONSCIOUS_MINDS } from '../../utils/psychicConsciousMind';
import { PsychicAmpPanel } from './PsychicAmpPanel';
import { PsychicModal } from './PsychicModal';
import { unleashPsyche } from '../../utils/psychicUnleashPsyche';
import { getAvailableClassModals } from './ClassModalHost';
import { OracleModal } from './OracleModal';
import { PsychicArchetypeModal } from './PsychicArchetypeModal';
import { initializePsychicArchetype } from '../../utils/psychicArchetype';
import { prepareStoredCharacter } from '../../utils/prepareStoredCharacter';

vi.mock('../../hooks/useBackToClose', () => ({ useBackToClose: () => {} }));
const rollDice = vi.fn();
vi.mock('../../hooks/useDiceRoller', () => ({ useDiceRoller: () => ({ rollDice }) }));
let host: HTMLDivElement;
let root: Root;
beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    localStorage.clear();
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
});
afterEach(() => {
    act(() => root.unmount());
    host.remove();
    localStorage.clear();
    rollDice.mockClear();
    vi.unstubAllGlobals();
});

const base = (name: string, level: number) => ({ ...createEmptyCharacter(), classId: getClassIdByName(name)!, level });
async function show(panel: React.ReactNode, lang = 'it') {
    localStorage.setItem('pf2e-language', lang);
    await act(async () => root.render(<LanguageProvider key={lang}>{panel}</LanguageProvider>));
}
async function amps(mind: string, level: number, lang: string) {
    await show(<PsychicAmpPanel character={{ ...base('Psychic', level), psychicConsciousMind: mind }} onCharacterUpdate={vi.fn()} />, lang);
    return Array.from(host.querySelectorAll('.cantrip-item'));
}

it.each(['it', 'en'])('P1 · amp delle sei menti a 6 e 10, %s', async lang => {
    for (const mind of PSYCHIC_CONSCIOUS_MINDS) {
        for (const level of [10, 5, 6, 10]) {
            const rows = await amps(mind.id, level, lang);
            expect(rows).toHaveLength(level === 10 ? 5 : level === 6 ? 4 : 3);
            for (const row of rows) expect.soft(row.querySelector('p')?.textContent, row.textContent!).toBeTruthy();
        }
    }
});

it.each([
    ['the-silent-whisper', 6, '3d10'], ['the-silent-whisper', 20, '10d10'],
    ['the-unbound-step', 6, '2d6'], ['the-unbound-step', 20, '5d6'],
    ['the-oscillating-wave', 10, '6d6'], ['the-oscillating-wave', 20, '16d6'],
] as const)('P1 · tiro %s al %i', async (mind, level, dice) => {
    await amps(mind, level, 'it');
    const spell = host.querySelectorAll('.cantrip-item')[mind === 'the-oscillating-wave' ? 4 : 3];
    const row = Array.from(spell.querySelectorAll('.amp-numeric')).find(r => r.querySelector('strong')?.textContent === dice);
    expect(row).toBeDefined();
    (row!.querySelector('button') as HTMLButtonElement).click();
    expect(rollDice).toHaveBeenCalledWith(dice, expect.any(String));
});

it('P1 · PF temporanei del pensiero piacevole', async () => {
    for (const level of [10, 20]) {
        const rows = await amps('the-silent-whisper', level, 'it');
        expect.soft(rows[4].textContent).toContain('PF temporanei: ' + level);
    }
});

const pick = (featId: string, level: number) => ({ featId, level, source: 'class' as const });
const click = async (selector: string) => act(async () => host.querySelector<HTMLButtonElement>(selector)!.click());

it('O3 · la Dedizione apre solo Maledizione e applica Fiamme', async () => {
    const character = prepareStoredCharacter({ ...base('Fighter', 6), feats: [
        { ...pick('oracle-dedication', 2), choiceMap: { mystery: 'flames' } }, pick('first-revelation', 4)] });
    expect(getAvailableClassModals(character).map(m => m.key)).toContain('oracle-arch');
    const update = vi.fn();
    const modal = (c: typeof character) => <OracleModal character={c} isOpen onClose={vi.fn()} onCharacterUpdate={update} />;
    await show(modal(character));
    expect(host.querySelector('.spells-tab')).toBeNull();
    await click('.curse-actions .btn-tertiary');
    await show(modal(update.mock.calls[0][0]));
    expect(host.querySelector('.active-curse-text')?.textContent).toContain('1 danno persistente da fuoco');
});

it('P2 · talenti e slot reali dopo scelta iniziale della mente', async () => {
    const old = initializePsychicArchetype({ ...base('Fighter', 2), feats: [pick('psychic-dedication', 2)] }, 'the-distant-grasp', 'Telekinetic Hand');
    const feats = [...old.feats, pick('basic-psychic-spellcasting', 4), pick('basic-thoughtform', 6),
        pick('psi-development', 8), pick('expert-psychic-spellcasting', 12), pick('master-psychic-spellcasting', 18)];
    for (const [level, count, rank] of [[20, 6, 8], [4, 2, 1], [8, 4, 3], [20, 6, 8]]) {
        const c = prepareStoredCharacter({ ...old, level, feats });
        await show(<PsychicArchetypeModal key={level} isOpen character={c} onClose={vi.fn()} onCharacterUpdate={vi.fn()} />);
        expect.soft(host.querySelectorAll('.feats-display li')).toHaveLength(count);
        await click('.psychic-archetype-tab:nth-child(3)');
        expect.soft(host.querySelector('.rank-value')?.textContent).toBe(String(rank));
        expect.soft(Array.from(host.querySelectorAll('.slot-value'), el => el.textContent)).toEqual(Array(rank).fill('1'));
        expect.soft(host.querySelectorAll('.cantrip-chip')).toHaveLength(level < 8 ? 2 : 3);
        await click('.psychic-archetype-tab:nth-child(4)');
        if (level === 20) expect.soft(Array.from(host.querySelectorAll('.feat-level'), el => el.textContent?.trim().split(' ').pop())).toContain('18');
    }
});

it('P5 · Strain Mind conserva Barriera Inerziale', async () => {
    const c = prepareStoredCharacter({ ...base('Psychic', 6), psychicConsciousMind: 'the-distant-grasp',
        feats: [pick('strain-mind', 6), pick('inertial-barrier', 6)] });
    const update = vi.fn();
    await show(<PsychicAmpPanel character={{ ...c, spellcasting: { ...c.spellcasting!, focusPool: { current: 0, max: 3 } } }} onCharacterUpdate={update} />);
    const menu = host.querySelector('select')!;
    await act(async () => { menu.value = 'inertial-barrier'; menu.dispatchEvent(new Event('change', { bubbles: true })); });
    await click('.cantrip-item .btn-secondary');
    expect(update.mock.calls[0][0].psychicAmpTracking.activeAmp).toMatchObject({ kind: 'inertial-barrier', hpLost: 12 });
});

it.each(['it', 'en'])('P6–8 · mente, grado, amp e durata %s', async lang => {
    const c = unleashPsyche({ ...base('Psychic', 20), psychicConsciousMind: 'the-oscillating-wave', feats: [pick('twin-psyche', 18)] });
    await show(<PsychicModal character={c} isOpen onClose={vi.fn()} onCharacterUpdate={vi.fn()} />, lang);
    await click('.psychic-tab:nth-child(2)');
    expect.soft(host.querySelector('.spell-level-badge')?.textContent).toBe(lang === 'it' ? 'Grado 1' : 'Rank 1');
    await click('.psychic-tab:nth-child(4)');
    expect.soft(host.querySelector('.psyche-description')?.textContent).toContain('4 round');
    const rows = await amps('the-oscillating-wave', 20, lang);
    const text = rows.map(r => r.querySelector('p')?.textContent).join(' ');
    expect.soft(text).toContain('+1d4');
    expect.soft(text).toMatch(/debolezza|weakness/i);
    const hand = (await amps('the-distant-grasp', 20, lang))[0];
    expect.soft(hand.textContent).toMatch(/Mantieni|Sustain/);
});

it.each(['ashes', 'blight'])('O5–7 · rivelazioni, domini e fonte %s', async mystery => {
    const character = { ...base('Oracle', 2), classSpecializationId: 'mystery_' + mystery, feats: [pick('domain-acumen', 2)] };
    await show(<OracleModal character={character} isOpen onClose={vi.fn()} onCharacterUpdate={vi.fn()} />);
    expect.soft(host.querySelector('.quick-stats')?.textContent).toContain('1 di 3');
    expect.soft(host.querySelector('.quick-stats')?.textContent).toContain('Domini:');
    expect.soft(host.querySelector('.mystery-source')?.textContent).toContain('Lost Omens Divine Mysteries');
    await click('.oracle-tab:nth-child(5)');
    expect.soft(Array.from(host.querySelectorAll('h4'), el => el.textContent)).toContain('Domini');
});

async function choose(menu: HTMLSelectElement, value: string) {
    await act(async () => { menu.value = value; menu.dispatchEvent(new Event('change', { bubbles: true })); });
}

it.each(['it', 'en'])('P9 · Mutamento Mentale su cinque tiri, scelta per uso %s', async lang => {
    const feats = ['psi-burst', 'psi-strikes', 'violent-unleash', 'psi-catastrophe', 'cranial-detonation'].map((id, i) => pick(id, [2, 4, 6, 12, 18][i]));
    const panel = (mind: string) => <PsychicModal isOpen key={mind} character={{ ...base('Psychic', 18), feats, psychicConsciousMind: mind }}
        onCharacterUpdate={vi.fn()} onClose={vi.fn()} />;
    for (const mind of ['the-silent-whisper', 'the-oscillating-wave']) {
        await show(panel(mind), lang);
        await click('.psychic-tab:nth-child(4)');
        const menus = Array.from(host.querySelectorAll<HTMLSelectElement>('.psychic-blasts select'));
        expect(menus).toHaveLength(5);
        for (const [i, menu] of menus.entries()) {
            const row = menu.closest('.psyche-feat')!;
            expect(menu.options).toHaveLength(mind === 'the-oscillating-wave' ? 4 : 2);
            for (const type of mind === 'the-oscillating-wave' ? ['mental', 'fire', 'cold'] : ['mental']) {
                await choose(menu, type);
                const save = type === 'mental' ? /Volontà|Will/ : /Riflessi|Reflex/;
                expect(save.test(row.textContent!)).toBe(i !== 1);
                await act(async () => row.querySelector('button')!.click());
                const label = lang === 'it' ? ({ mental: 'mentale', fire: 'fuoco', cold: 'freddo' } as Record<string, string>)[type] : type;
                expect(rollDice).toHaveBeenLastCalledWith(['9d4', '1d6', '9d6', '18d6', '10d6'][i], expect.stringContaining(label));
                expect(menu.selectedIndex).toBe(0);
            }
        }
    }
});

it.each(['psi-development', 'HkbP5zbN2meRiP7w'])('Psi Development · sostituisci, scendi, risali e spendi un punto %s', async id => {
    const c = prepareStoredCharacter(initializePsychicArchetype({ ...base('Fighter', 6),
        feats: [pick('psychic-dedication', 2), pick(id, 6)] }, 'the-distant-grasp', 'Telekinetic Hand'));
    const update = vi.fn();
    const modal = (owner: typeof c) => <PsychicArchetypeModal isOpen character={owner} onClose={vi.fn()} onCharacterUpdate={update} />;
    await show(modal(c));
    await click('.psychic-archetype-tab:nth-child(3)');
    const menu = () => host.querySelector<HTMLSelectElement>('.available-cantrips select')!;
    expect(menu()).toBeTruthy();
    expect(Array.from(menu().options, o => o.value)).toEqual(['', 'Telekinetic Projectile', 'Telekinetic Rend']);
    await choose(menu(), 'Telekinetic Projectile');
    await show(modal(update.mock.calls[0][0]));
    await choose(menu(), 'Telekinetic Rend');
    const changed = update.mock.calls[1][0] as typeof c;
    expect(changed.psychicArchetype?.selectedPsiCantrips).toEqual(['Telekinetic Hand', 'Telekinetic Rend']);
    expect(c.psychicArchetype?.selectedPsiCantrips).toEqual(['Telekinetic Hand']);
    const down = prepareStoredCharacter({ ...changed, level: 5 });
    await show(modal(down));
    expect(menu()).toBeNull();
    expect(host.querySelector('.amps-tab')).toBeNull();
    const up = prepareStoredCharacter(JSON.parse(JSON.stringify({ ...down, level: 6 })));
    await show(modal(up));
    expect(menu().value).toBe('Telekinetic Rend');
    const rows = host.querySelectorAll('.cantrip-item');
    expect(rows).toHaveLength(2);
    await act(async () => rows[1].querySelector<HTMLButtonElement>('.btn-primary')!.click());
    const spent = update.mock.calls[2][0] as typeof c;
    expect(spent.spellcasting?.focusPool?.current).toBe(0);
    expect(spent.psychicAmpTracking?.activeAmp).toMatchObject({ cantrip: 'telekinetic-rend', rank: 3 });
});
