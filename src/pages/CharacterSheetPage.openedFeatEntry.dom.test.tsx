// @vitest-environment happy-dom
/**
 * QA 49c708b65, FL-A1 e FL-A2: il selettore aperto da un talento gia' sulla scheda (linguetta Talenti, righe del piano).
 * «Seleziona» sostituisce SOLO la voce aperta (stesso livello e posto), mai il posto del livello attuale; un talento concesso non si
 * cambia e non si toglie da li'. Componenti pesanti sostituiti da stub: si osservano il personaggio salvato e le props del selettore.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getBackgrounds, getFeatById, getFeats } from '../data/pf2e-loader';
import { buildLevelSections } from '../components/desktop/levelSections';
import { backgroundItemFeatIds } from '../utils/backgroundItemFeats';
import { _resetCharacterStorageForTests, upsertCharacter } from '../utils/characterStorage';

const seen = vi.hoisted(() => ({
    character: null as unknown, browserProps: null as null | Record<string, unknown>,
    open: ['', undefined, undefined] as [string, number | undefined, number | undefined], pick: '', pickSource: '', remove: '',
}));

vi.mock('../hooks/useLanguage', () => ({
    useLanguage: () => ({ t: (k: string) => k, language: 'en' }),
    useLocalizedName: () => (e: { name: string }) => e.name,
}));
vi.mock('../hooks/useTurnEffects', () => ({ useTurnEffects: () => undefined }));
vi.mock('../hooks/useAllyEffectsReconcile', () => ({ useAllyEffectsReconcile: () => undefined }));
vi.mock('../components/desktop/SheetInitiativePanel', () => ({ SheetInitiativePanel: () => null }));
vi.mock('../components/desktop', async () => {
    const { getFeatById: feat } = await import('../data/pf2e-loader');
    const Null = () => null;
    return {
        DesktopCharacterLayout: (p: {
            character: Character;
            onOpenSelection: (t: string, l?: number, s?: number) => void;
            onOpenFeatBrowser: (id: string, l?: number, i?: number) => void;
        }) => {
            seen.character = p.character;
            return (
                <div>
                    <button data-testid="open" onClick={() => p.onOpenFeatBrowser(...seen.open)} />
                    <button data-testid="open-second-slot" onClick={() => p.onOpenSelection('classFeat', 2, 1)} />
                </div>
            );
        },
        AncestryBrowser: Null, HeritageBrowser: Null, BackgroundBrowser: Null, ClassBrowser: Null, AbilityBoostModal: Null,
        SkillTrainingModal: Null, LevelUpBoostModal: Null, SkillIncreaseModal: Null, CustomSlotsModal: Null,
        TacticBrowser: Null, IntBonusSkillModal: Null, HeritageFeatModal: Null,
        FeatBrowser: (p: Record<string, unknown> & { onSelect: (f: unknown, s: string) => void; onRemove: (id: string) => void; onClose: () => void }) => {
            seen.browserProps = p;
            return (
                <div>
                    <button data-testid="pick" onClick={() => p.onSelect(feat(seen.pick), seen.pickSource)} />
                    <button data-testid="remove" onClick={() => { p.onRemove(seen.remove); p.onClose(); }} />
                </div>
            );
        },
    };
});

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

const click = async (testId: string) => {
    await act(async () => { (container.querySelector(`[data-testid="${testId}"]`) as HTMLElement).click(); });
};

const entry = (featId: string, level: number, slotType: string, extra: Partial<CharacterFeat> = {}): CharacterFeat =>
    ({ featId, level, source: slotType === 'archetype' ? 'class' : slotType, slotType, ...extra }) as CharacterFeat;

async function mount(over: Partial<Character>) {
    upsertCharacter({ ...createEmptyCharacter(), id: 'pg-voce', name: 'Prova', classId: getClassIdByName('Fighter')!, level: 12, ...over });
    root = createRoot(container);
    const { default: CharacterSheetPage } = await import('./CharacterSheetPage');
    await act(async () => {
        root.render(
            <MemoryRouter initialEntries={['/sheet/pg-voce']}>
                <Routes><Route path="/sheet/:id" element={<React.Suspense fallback={null}><CharacterSheetPage /></React.Suspense>} /></Routes>
            </MemoryRouter>,
        );
    });
}

const feats = () => (seen.character as Character).feats;
const slug = (f: CharacterFeat) => getFeatById(f.featId)?.id ?? f.featId;
/** «talento@livello/posto» di ogni voce presa dal giocatore o concessa (le concessioni di classe restano fuori) */
const rows = () => feats().filter(f => !f.grantedBy?.startsWith('class-feature-feat:')).map(f => `${slug(f)}@${f.level}/${f.slotType}`);
const indexOf = (featId: string) => feats().findIndex(f => slug(f) === featId);
const openEntry = async (featId: string, level?: number) => {
    seen.open = [feats()[indexOf(featId)].featId, level, indexOf(featId)];
    await click('open');
};
const pick = async (featId: string, source: string) => {
    seen.pick = featId;
    seen.pickSource = source;
    await click('pick');
};

/** La fixture QA Q01: guerriero con i talenti di classe ai livelli 1, 2, 4, 6, 8 e 12 */
const fighterClassFeats = () => [
    entry('vicious-swing', 1, 'class'), entry('sudden-charge', 2, 'class'), entry('agile-shield-grip', 4, 'class'),
    entry('everstand-stance', 6, 'class'), entry('shield-warfare', 8, 'class'), entry('brutal-finish', 12, 'class'),
];

beforeEach(() => {
    vi.stubGlobal('alert', vi.fn());
    localStorage.clear();
    _resetCharacterStorageForTests();
    seen.browserProps = null;
    container = document.createElement('div');
    document.body.appendChild(container);
});

afterEach(async () => {
    vi.unstubAllGlobals();
    await act(async () => { root.unmount(); });
    container.remove();
    document.body.innerHTML = '';
    localStorage.clear();
    _resetCharacterStorageForTests();
});

describe('FL-A1: scegliere dal selettore aperto su un talento gia\' preso', () => {
    it('gli slug usati qui esistono', () => {
        const missing = ['vicious-swing', 'sudden-charge', 'agile-shield-grip', 'everstand-stance', 'shield-warfare', 'brutal-finish', 'lunge',
            'monk-dedication', 'basic-kata', 'qi-spells', 'toughness', 'fleet', 'cat-fall', 'assurance'].filter(id => !getFeats().some(f => f.id === id));
        expect(missing).toEqual([]);
        root = createRoot(container);
    });

    it.each([12, 11])('PG di %i: il talento di 4° viene sostituito, gli altri restano come erano', async level => {
        await mount({ level, feats: fighterClassFeats() });
        await openEntry('agile-shield-grip', 4);
        expect(seen.browserProps?.characterLevel).toBe(4);
        await pick('lunge', 'class');
        expect(rows()).toEqual([
            'vicious-swing@1/class', 'sudden-charge@2/class', 'lunge@4/class', 'everstand-stance@6/class', 'shield-warfare@8/class', 'brutal-finish@12/class',
        ]);
    });

    it('un posto aperto prima (indice rimasto) non sposta la sostituzione', async () => {
        await mount({ feats: fighterClassFeats() });
        await click('open-second-slot');
        await openEntry('agile-shield-grip', 4);
        await pick('lunge', 'class');
        expect(rows()).toContain('lunge@4/class');
        expect(rows()).toHaveLength(6);
        expect(rows()).toContain('brutal-finish@12/class');
    });

    it('un talento di abilità preso in un posto generale: si sostituisce quel posto, non quello di abilità', async () => {
        await mount({ feats: [entry('cat-fall', 3, 'general'), entry('assurance', 12, 'skill', { choices: ['athletics'] })] });
        await openEntry('cat-fall', 3);
        expect(seen.browserProps?.filterCategory).toBe('general');
        await pick('toughness', 'general');
        expect(rows()).toEqual(['toughness@3/general', 'assurance@12/skill']);
    });

    it('un talento «aggiunto» senza posto: si sostituisce quella voce', async () => {
        await mount({ level: 12, feats: [entry('brutal-finish', 12, 'class'), entry('sudden-charge', 11, 'class')] });
        await openEntry('sudden-charge');
        await pick('lunge', 'class');
        expect(rows()).toEqual(['brutal-finish@12/class', 'lunge@11/class']);
    });

    const qiFeats = () => [
        entry('monk-dedication', 2, 'archetype'), entry('basic-kata', 4, 'archetype'),
        entry('qi-spells', 4, 'archetype', { source: 'bonus', grantedBy: 'basic-kata' }), entry('brutal-finish', 12, 'class'),
    ];

    it('dal talento concesso «Seleziona» non cambia nessun talento, e il selettore lo dice', async () => {
        await mount({ feats: qiFeats() });
        const before = rows();
        await openEntry('qi-spells');
        expect(seen.browserProps?.lockedNote).toBe('feats.lockedEntry');
        await pick('lunge', 'class');
        expect(rows()).toEqual(before);
    });

    it('dal posto del piano il selettore non e\' bloccato', async () => {
        await mount({ feats: qiFeats() });
        await openEntry('qi-spells');
        await click('open-second-slot');
        expect(seen.browserProps?.lockedNote).toBeUndefined();
    });
});

// Revisione #682, M1: le righe di Creazione calcolano l'indice sul piano, che resta indietro rispetto alla scheda (useWarmPlanCharacter)
describe('indice vecchio: dopo una rimozione o una scelta la riga indica ancora un\'altra voce', () => {
    it.each([4, undefined])('indice che ora è di un altro talento (livello %s): si sostituisce il talento cliccato', async level => {
        await mount({ feats: fighterClassFeats() });
        seen.open = ['agile-shield-grip', level, indexOf('brutal-finish')];
        await click('open');
        expect(seen.browserProps?.characterLevel).toBe(4);
        await pick('lunge', 'class');
        expect(rows()).toEqual([
            'vicious-swing@1/class', 'sudden-charge@2/class', 'lunge@4/class', 'everstand-stance@6/class', 'shield-warfare@8/class', 'brutal-finish@12/class',
        ]);
    });

    it('indice che ora è di un\'altra copia dello stesso talento: conta il livello della riga', async () => {
        await mount({ feats: [entry('assurance', 2, 'skill', { choices: ['athletics'] }), entry('assurance', 4, 'skill', { choices: ['stealth'] })] });
        seen.open = ['assurance', 4, 0];
        await click('open');
        await pick('cat-fall', 'skill');
        expect(rows()).toEqual(['assurance@2/skill', 'cat-fall@4/skill']);
    });

    it('il talento cliccato non c\'è più: il selettore è bloccato e non scrive su un\'altra voce', async () => {
        await mount({ feats: fighterClassFeats() });
        const before = rows();
        seen.open = ['cat-fall', 4, indexOf('agile-shield-grip')];
        await click('open');
        expect(seen.browserProps?.lockedNote).toBe('feats.lockedEntry');
        await pick('lunge', 'class');
        expect(rows()).toEqual(before);
    });

    it('le righe di Creazione passano anche il livello della voce', () => {
        root = createRoot(container);
        const background = getBackgrounds().find(b => backgroundItemFeatIds(b).length === 1 && getFeatById(backgroundItemFeatIds(b)[0]))!;
        const feats: CharacterFeat[] = [
            { featId: backgroundItemFeatIds(background)[0], level: 1, source: 'bonus' },
            entry('qi-spells', 4, 'archetype', { source: 'bonus', grantedBy: 'basic-kata' }),
            entry('sudden-charge', 11, 'class'),
        ];
        const opened: unknown[][] = [];
        const sections = buildLevelSections({
            character: { ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 12, backgroundId: background.id, feats },
            t: (k: string) => k, language: 'en', getName: (e: { name: string }) => e.name, choiceSummary: () => '',
            ancestryName: '', className: 'Fighter', secondaryClassName: '', backgroundName: background.name, heritageName: '',
            selectedBackground: background, onOpenSelection: () => undefined, onOpenFeatBrowser: (...args: unknown[]) => { opened.push(args); },
        } as unknown as Parameters<typeof buildLevelSections>[0]);
        sections.flatMap(s => s.choices).filter(r => /^(backgroundFeat|freeFeat|addedFeat)-/.test(r.id)).forEach(r => r.onClick?.());
        expect(opened).toEqual(feats.map((f, i) => [f.featId, f.level, i]));
    });
});

describe('FL-A2: «Rimuovi» e i talenti concessi', () => {
    it('dalla riga del talento concesso «Rimuovi» non lo cancella', async () => {
        await mount({
            level: 6, feats: [
                entry('monk-dedication', 2, 'archetype'), entry('basic-kata', 4, 'archetype'),
                entry('qi-spells', 4, 'archetype', { source: 'bonus', grantedBy: 'basic-kata' }),
            ],
        });
        const before = rows();
        await openEntry('qi-spells');
        seen.remove = 'qi-spells';
        await click('remove');
        expect(rows()).toEqual(before);
        expect(alert).toHaveBeenCalledTimes(1);
        expect(alert).toHaveBeenCalledWith(expect.stringContaining('feats.lockedEntry'));
    });

    it('con una copia presa dal giocatore «Rimuovi» toglie quella, anche dalla riga della concessione', async () => {
        await mount({
            level: 6, feats: [
                entry('monk-dedication', 2, 'archetype'), entry('basic-kata', 4, 'archetype'),
                entry('qi-spells', 4, 'archetype', { source: 'bonus', grantedBy: 'basic-kata' }),
                entry('qi-spells', 6, 'class'),
            ],
        });
        await openEntry('qi-spells');
        seen.remove = 'qi-spells';
        await click('remove');
        expect(rows().filter(r => r.startsWith('qi-spells'))).toEqual(['qi-spells@4/archetype']);
        expect(alert).not.toHaveBeenCalled();
    });
});
