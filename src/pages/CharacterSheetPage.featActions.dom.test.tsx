// @vitest-environment happy-dom
/**
 * L1 del banco di certificazione: per le stesse azioni su schede vere (scripts/qa/fixtures) la pagina e le funzioni estratte
 * (utils/featActions.ts + utils/characterUpdate.ts) danno la stessa scheda. Layout, browser dei talenti e finestre del retaggio
 * sono stub che chiamano i comandi della pagina.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import type { Character, CharacterFeat } from '../types';
import { getBackgrounds, getFeats, getHeritages, type LoadedFeat } from '../data/pf2e-loader';
import { _resetCharacterStorageForTests, getCharacter, upsertCharacter } from '../utils/characterStorage';
import { prepareCharacterUpdate } from '../utils/characterUpdate';
import type { CustomFeat } from '../types/customPack';
import { getCustomPack, setCustomPack } from '../utils/customPack';
import { openedFeatTarget } from '../utils/featSelection';
import { getFeatSlotRows } from '../utils/featSlotRows';
import { getPickedFeatSource } from '../utils/featOffers';
import { parseFeatChoices, parseGrantedItems } from '../utils/featChoiceParsing';
import { getHeritageFeatChoices, getHeritageFeatOptions } from '../utils/heritageFeatChoices';
import type { HeritageFeatPick } from '../components/desktop/HeritageFeatModal';
import { pickFeat, pickHeritageFeat, removeFeat, selectHeritage, type FeatPickerPlace } from '../utils/featActions';

interface Commands {
    openSlot: (type: string, level?: number, slotIndex?: number) => void;
    openEntry: (featId: string, level?: number, index?: number) => void;
    select: (feat: LoadedFeat, source: CharacterFeat['source'], choices?: HeritageFeatPick['choices'], grantedItems?: HeritageFeatPick['grantedItems']) => void;
    remove: (featId: string) => void;
    heritage: (heritageId: string) => void;
    heritageFeat: (featId: string, pick?: HeritageFeatPick) => void;
}

const seen = vi.hoisted(() => ({ character: null as Character | null, commands: {} as Partial<Commands>, realPicker: false }));
const commands = seen.commands as Commands;

function resetPicker() {
    delete seen.commands.select;
    delete seen.commands.remove;
    delete seen.commands.heritage;
    delete seen.commands.heritageFeat;
}

vi.mock('../hooks/useLanguage', () => ({
    useLanguage: () => ({ t: (k: string) => k, language: 'en' }),
    useLocalizedName: () => (e: { name: string }) => e.name,
    useLocalizedRawDescription: () => (e: { description: string }) => e.description,
}));
vi.mock('../hooks/useTurnEffects', () => ({ useTurnEffects: () => undefined }));
vi.mock('../hooks/useAllyEffectsReconcile', () => ({ useAllyEffectsReconcile: () => undefined }));
vi.mock('../components/desktop/SheetInitiativePanel', () => ({ SheetInitiativePanel: () => null }));
vi.mock('../components/desktop', async () => {
    const { FeatBrowser } = await import('../components/desktop/FeatBrowser');
    const Null = () => null;
    return {
        DesktopCharacterLayout: (p: { character: Character; onOpenSelection: Commands['openSlot']; onOpenFeatBrowser: Commands['openEntry'] }) => {
            seen.character = p.character;
            seen.commands.openSlot = p.onOpenSelection;
            seen.commands.openEntry = p.onOpenFeatBrowser;
            return null;
        },
        FeatBrowser: (p: React.ComponentProps<typeof FeatBrowser>) => {
            if (seen.realPicker) return <FeatBrowser {...p} />;
            seen.commands.select = (feat, source, choices, grantedItems) => {
                expect(source).toBe(getPickedFeatSource(feat, p.filterCategory));
                p.onSelect(feat, source, choices, grantedItems);
            };
            seen.commands.remove = p.onRemove;
            return null;
        },
        HeritageBrowser: (p: { onSelect: Commands['heritage'] }) => { seen.commands.heritage = p.onSelect; return null; },
        HeritageFeatModal: (p: { onApply: Commands['heritageFeat']; heritageId: string; character: Character }) => {
            const choice = getHeritageFeatChoices(p.heritageId)[0];
            const options = choice ? getHeritageFeatOptions(choice, p.character) : [];
            if (options.length) seen.commands.heritageFeat = (id, pick) => {
                expect(options.some(f => f.id === id)).toBe(true);
                p.onApply(id, pick);
            };
            return null;
        },
        AncestryBrowser: Null, BackgroundBrowser: Null, ClassBrowser: Null, AbilityBoostModal: Null, SkillTrainingModal: Null,
        LevelUpBoostModal: Null, SkillIncreaseModal: Null, CustomSlotsModal: Null, TacticBrowser: Null, IntBonusSkillModal: Null,
    };
});

const actEnvironment = () => (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT;
const originalAct = actEnvironment();

let container: HTMLDivElement;
let root: Root | null = null;
const alerts: string[] = [];

const fixture = (name: string): Character => JSON.parse(readFileSync(join(process.cwd(), 'scripts/qa/fixtures', `${name}.json`), 'utf8'));
const investigator = () => fixture('Q19b-investigatore-L9');
const trickster = () => fixture('QFA-06-ladro-eldritch-trickster-L10');
const dualClass = () => fixture('DC2-guerriero-mago-L5');
const rider = () => fixture('A-guerriero-unicorn-rider-L2');
const automaton = () => fixture('Q09-automa-augmentation-L17');

const page = () => seen.character as Character;
/** Come la si confronta: senza la data del salvataggio */
const stored = (c: Character) => JSON.parse(JSON.stringify({ ...c, updatedAt: undefined })) as Record<string, unknown>;
const feat = (id: string) => getFeats().find(f => f.id === id)!;
const ids = () => page().feats.map(f => f.featId);
const expectHeritageFeat = (id: string) => {
    expect(page().feats.filter(f => f.source === 'heritage')).toEqual([
        expect.objectContaining({ featId: feat(id).rawId, level: 1, slotType: 'ancestry', grantedBy: page().heritageId }),
    ]);
};
const rowOf = (id: string, source?: CharacterFeat['source']) => page().feats.findIndex(f => f.featId === id && (!source || f.source === source));

async function open(character: Character) {
    upsertCharacter(character);
    root = createRoot(container);
    const { default: CharacterSheetPage } = await import('./CharacterSheetPage');
    await act(async () => {
        root!.render(
            <MemoryRouter initialEntries={[`/sheet/${character.id}`]}>
                <Routes><Route path="/sheet/:id" element={<React.Suspense fallback={null}><CharacterSheetPage /></React.Suspense>} /></Routes>
            </MemoryRouter>,
        );
    });
}

/**
 * Fa l'azione sulla pagina e, sulla stessa scheda di partenza, con le funzioni. `expected` torna null quando non cambia nulla.
 * Dopo una modifica, pagina e salvataggio devono coincidere con il risultato delle funzioni.
 * Senza modifica resta intatta anche la copia su disco, che può precedere la migrazione in memoria.
 */
async function same(action: () => void, expected: (before: Character) => Character | null) {
    const before = structuredClone(page());
    const savedBefore = structuredClone(getCharacter(before.id)!);
    await act(async () => { action(); });
    const result = expected(structuredClone(before));
    const want = result ? prepareCharacterUpdate(result) : before;
    expect(stored(page())).toEqual(stored(want));
    if (result) expect(stored(getCharacter(before.id)!)).toEqual(stored(want));
    else expect(getCharacter(before.id)).toEqual(savedBefore);
    return { before, changed: JSON.stringify(stored(page())) !== JSON.stringify(stored(before)) };
}

const fromSlot = (selectionType: string, selectionLevel: number, selectionSlotIndex = 0): FeatPickerPlace =>
    ({ selectionType, selectionLevel, selectionSlotIndex, entryIndex: null });
/** Il posto di un browser aperto da una riga: quello della voce (openedFeatTarget), come lo imposta la pagina */
const fromEntry = (character: Character, index: number): FeatPickerPlace => {
    const target = openedFeatTarget(character, index)!;
    return { selectionType: target.pickerType ?? null, selectionLevel: target.level, selectionSlotIndex: target.slotIndex, entryIndex: index };
};

const openSlot = async (type: string, level: number, slotIndex = 0) => {
    resetPicker();
    await act(async () => { commands.openSlot(type, level, slotIndex); });
    const command = type === 'heritage' || type === 'heritageFeat' ? type : 'select';
    expect(seen.commands[command], type).toBeTypeOf('function');
};
const openRow = async (index: number) => {
    const entry = page().feats[index];
    resetPicker();
    await act(async () => { commands.openEntry(entry.featId, entry.level, index); });
    expect(seen.commands.select).toBeTypeOf('function');
    expect(seen.commands.remove).toBeTypeOf('function');
};

describe('CharacterSheetPage e le funzioni estratte: stessa scheda', () => {
    beforeEach(() => {
        localStorage.clear();
        _resetCharacterStorageForTests();
        alerts.length = 0;
        vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
        vi.stubGlobal('alert', (message: string) => { alerts.push(message); });
        container = document.createElement('div');
        document.body.appendChild(container);
    });

    afterEach(async () => {
        if (root) await act(async () => { root!.unmount(); });
        root = null;
        resetPicker();
        delete seen.commands.openSlot;
        delete seen.commands.openEntry;
        seen.character = null;
        seen.realPicker = false;
        vi.unstubAllGlobals();
        container.remove();
        document.body.innerHTML = '';
        localStorage.clear();
        _resetCharacterStorageForTests();
        expect(actEnvironment()).toBe(originalAct);
    });

    it.each([false, true])('D4: Caduta Felina dal selettore reale di un altro posto (occupato %s) e dal suo', async occupied => {
        seen.realPicker = true;
        const feats: CharacterFeat[] = [{ featId: feat('cat-fall').rawId!, level: 2, source: 'skill', slotType: 'skill' }];
        if (occupied) feats.push({ featId: 'battle-medicine', level: 4, source: 'skill', slotType: 'skill' });
        await open({ ...investigator(), feats });
        const removeButton = () => Array.from(container.querySelectorAll('button')).find(b => b.textContent === 'actions.remove');
        const showCatFall = async (level: number) => {
            await act(async () => { commands.openSlot('skillFeat', level); });
            const row = Array.from(container.querySelectorAll<HTMLElement>('.browser-item')).find(r => r.textContent?.includes('Cat Fall'));
            expect(row).toBeDefined();
            await act(async () => { row!.click(); });
            expect(container.querySelector('h3')?.textContent).toContain('Cat Fall');
        };
        await showCatFall(4);
        if (occupied) {
            await act(async () => { removeButton()!.click(); });
            expect(alerts).toEqual([expect.stringContaining('feats.lockedEntry')]);
            expect(container.querySelector('h3')?.textContent).toContain('Cat Fall');
            expect(ids()).toContain('battle-medicine');
        } else {
            expect(removeButton()).toBeUndefined();
        }
        expect(ids()).toContain('cat-fall');
        await act(async () => { container.querySelector<HTMLButtonElement>('.modal-close')!.click(); });
        expect(container.querySelector('.browser-item')).toBeNull();
        await showCatFall(2);
        expect(removeButton()).toBeDefined();
        await act(async () => { removeButton()!.click(); });
        expect(ids()).not.toContain('cat-fall');
        expect(container.querySelector('.browser-item')).toBeNull();
    });

    it.each([undefined, 'archetype', 'class'] as const)('talento d’archetipo personale (tipo %s) dal selettore reale: riempie il posto, si sostituisce, «Rimuovi»', async category => {
        const previous = getCustomPack();
        const def = (name: string, level: number, traits: string[], requirements: CustomFeat['requirements']): CustomFeat => ({
            id: 'custom:' + name.toLowerCase().replace(' ', '-'), name, level, traits, requirements, category,
            actionType: 'passive', timesTakable: 1, effects: [], description: '',
        });
        try {
            setCustomPack({ ...previous, feats: [
                def('Cool Dedication', 2, ['Archetype', 'Dedication'], []),
                def('Cool Move', 4, ['Archetype'], [{ type: 'feat', featName: 'Cool Dedication' }]),
            ] });
            seen.realPicker = true;
            await open({ ...fixture('DD1-guerriero-dedizione-chierico-L2'), level: 4, feats: [] });
            const click = async (label: string) => {
                const button = Array.from(container.querySelectorAll('button')).find(b => b.textContent === label);
                expect(button, label).toBeDefined();
                await act(async () => { button!.click(); });
            };
            const show = async (level: number, name: string) => {
                await act(async () => { commands.openSlot('classFeat', level); });
                const search = container.querySelector<HTMLInputElement>('[data-testid="feat-search"]')!;
                await act(async () => {
                    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(search, name);
                    search.dispatchEvent(new Event('input', { bubbles: true }));
                });
                const row = Array.from(container.querySelectorAll<HTMLElement>('.browser-item')).find(r => r.textContent?.includes(name));
                expect(row, name).toBeDefined();
                await act(async () => { row!.click(); });
            };
            const occupant = (level: number) => getFeatSlotRows(page(), level).find(r => r.slot.type === 'class')?.feat?.featId;
            for (const [level, name] of [[2, 'Cool Dedication'], [4, 'Cool Move']] as const) {
                await show(level, name);
                await click('actions.select');
            }
            expect([occupant(2), occupant(4)]).toEqual(['custom:cool-dedication', 'custom:cool-move']);
            await show(4, 'Double Slice');
            await click('actions.select');
            expect(occupant(4)).toBe(feat('double-slice').rawId);
            expect(ids()).not.toContain('custom:cool-move');
            await show(4, 'Cool Move');
            await click('actions.select');
            await show(4, 'Cool Move');
            await click('actions.remove');
            expect(occupant(4)).toBeUndefined();
            expect(ids()).not.toContain('custom:cool-move');
        } finally {
            setCustomPack(previous);
        }
    });

    it('talento scelto in un posto: sostituisce quello che c\'è', async () => {
        await open(investigator());
        await openSlot('skillFeat', 2);
        const pick = { feat: feat('cat-fall'), source: 'skill' as const };
        const { changed } = await same(
            () => commands.select(pick.feat, pick.source),
            before => pickFeat(before, fromSlot('skillFeat', 2), pick),
        );
        expect(changed).toBe(true);
        expect(ids()).not.toContain('additional-lore');
    });

    it('talento scelto in un posto su una scheda con archetipo libero', async () => {
        await open(automaton());
        await openSlot('skillFeat', 2);
        const pick = { feat: feat('cat-fall'), source: 'skill' as const };
        const { changed } = await same(
            () => commands.select(pick.feat, pick.source),
            before => pickFeat(before, fromSlot('skillFeat', 2), pick),
        );
        expect(changed).toBe(true);
        expect(ids()).not.toContain('battle-medicine');
    });

    it('talento scelto dalla riga di un talento preso: prende il posto di quella voce', async () => {
        await open(investigator());
        const index = rowOf('toughness', 'general');
        await openRow(index);
        // Il browser attribuisce al posto generale anche i talenti di abilità.
        const pick = { feat: feat('cat-fall'), source: 'general' as const };
        const { changed, before } = await same(
            () => commands.select(pick.feat, pick.source),
            sheet => pickFeat(sheet, fromEntry(sheet, index), pick),
        );
        expect(changed).toBe(true);
        expect(ids()).not.toContain('toughness');
        expect(page().feats[index]).toMatchObject({ featId: pick.feat.rawId, source: 'general', slotType: 'general', level: 3 });
        expect(page().feats.length).toBe(before.feats.length);
    });

    it('riga di un talento concesso: né la scelta né «Rimuovi» cambiano la scheda', async () => {
        await open(investigator());
        const index = rowOf('cooperative-nature');
        await openRow(index);
        const select = await same(() => commands.select(feat('diehard'), 'general'), () => null);
        expect(select.changed).toBe(false);
        await openRow(index);
        const remove = await same(
            () => commands.remove(page().feats[index].featId),
            before => removeFeat(before, fromEntry(before, index), before.feats[index].featId),
        );
        expect(remove.changed).toBe(false);
    });

    it('«Rimuovi» dal posto sbagliato lascia la scheda identica, dalla riga del background conserva solo la sua scelta', async () => {
        const c = investigator();
        const terrain = (level: number, choice: string, source: 'skill' | 'bonus'): CharacterFeat => ({
            featId: 'terrain-expertise', level, source, choices: [choice], choiceMap: { terrain: choice },
        });
        await open({
            ...c, backgroundId: getBackgrounds().find(b => b.name === 'Miner')!.id,
            feats: [
                ...c.feats.filter(f => !['forager', 'multilingual', 'thorough-reports'].includes(f.featId)),
                terrain(1, 'mountain', 'bonus'), terrain(3, 'desert', 'skill'), terrain(4, 'forest', 'skill'),
            ],
        });
        const copies = () => page().feats.filter(f => f.featId === 'terrain-expertise');
        expect(copies()).toHaveLength(3);
        await openSlot('skillFeat', 2);
        const before = page();
        await same(() => commands.remove('terrain-expertise'), () => null);
        expect(page()).toBe(before);

        const index = rowOf('terrain-expertise', 'bonus');
        const origin = page().feats[index];
        expect(origin.choiceMap?.terrain).toBe('mountain');
        await openRow(index);
        await same(() => commands.remove('terrain-expertise'), sheet => removeFeat(sheet, fromEntry(sheet, index), 'terrain-expertise'));
        expect(copies()).toEqual([origin]);
    });

    it('posto allo stesso livello di un concesso dalla specializzazione: il concesso resta, la scelta si aggiunge', async () => {
        await open({ ...investigator(), extraFeatSlots: [{ type: 'skill', level: 1 }] });
        await openSlot('skillFeat', 1);
        const pick = { feat: feat('cat-fall'), source: 'skill' as const };
        const { before } = await same(
            () => commands.select(pick.feat, pick.source),
            sheet => pickFeat(sheet, fromSlot('skillFeat', 1), pick),
        );
        expect(page().feats.length).toBe(before.feats.length + 1);
        expect(ids()).toContain('quick-identification');
        expect(page().feats).toContainEqual(expect.objectContaining({ featId: pick.feat.rawId, source: 'skill', slotType: 'skill', level: 1 }));
        expect(alerts).toHaveLength(0);
    });

    it('posto aggiunto a mano (Custom Feat Choice): la voce lo ricorda', async () => {
        await open({ ...investigator(), extraFeatSlots: [{ type: 'skill', level: 2 }] });
        await openSlot('skillFeat', 2, 1);
        const pick = { feat: feat('cat-fall'), source: 'skill' as const };
        await same(() => commands.select(pick.feat, pick.source), before => pickFeat(before, fromSlot('skillFeat', 2, 1), pick));
        expect(page().feats.find(f => f.featId === 'cat-fall' || f.featId === pick.feat.rawId)?.customSlot).toBe(true);
    });

    it('Doppia Classe: talento scelto e rimosso nel posto della seconda classe', async () => {
        const c = dualClass();
        const first: CharacterFeat = { featId: 'double-slice', level: 2, source: 'class', slotType: 'class' };
        await open({ ...c, feats: [...c.feats, first] });
        await openSlot('secondClassFeat', 2);
        const pick = { feat: feat('reach-spell'), source: 'class' as const };
        const added = await same(
            () => commands.select(pick.feat, pick.source),
            before => pickFeat(before, fromSlot('secondClassFeat', 2), pick),
        );
        expect(added.changed).toBe(true);
        expect(page().feats.filter(f => f.slotType === 'secondClass')).toEqual([
            expect.objectContaining({ featId: pick.feat.rawId, level: 2, source: 'class' }),
        ]);
        expect(page().feats.filter(f => f.slotType === 'class')).toEqual([first]);
        await openSlot('secondClassFeat', 2);
        const removed = await same(
            () => commands.remove('reach-spell'),
            before => removeFeat(before, fromSlot('secondClassFeat', 2), 'reach-spell'),
        );
        expect(removed.changed).toBe(true);
        expect(page().feats.filter(f => f.slotType === 'secondClass')).toEqual([]);
        expect(page().feats.filter(f => f.slotType === 'class')).toEqual([first]);
    });

    it.each([
        { id: 'multitalented', children: ['wizard-dedication'] },
        { id: 'eldritch-archer-dedication', children: ['basic', 'expert', 'master'].map(rank => rank + '-eldritch-archer-spellcasting') },
        { id: 'general-training', children: ['incredible-initiative'] },
    ])('«Rimuovi», $id porta via le sue concessioni e i talenti dell’archetipo', async ({ id, children }) => {
        await open(investigator());
        const index = rowOf(id);
        await openRow(index);
        const { changed, before } = await same(
            () => commands.remove(id),
            sheet => removeFeat(sheet, fromEntry(sheet, index), id),
        );
        expect(changed).toBe(true);
        const gone = [id, ...children];
        expect(before.feats.map(f => f.featId)).toEqual(expect.arrayContaining(gone));
        expect(ids().sort()).toEqual(before.feats.map(f => f.featId).filter(x => !gone.includes(x)).sort());
    });

    it.each(['archetype-hand', 'archetype-granted'])('Dedizione salvata due volte (%s): «Rimuovi» dalla riga', async which => {
        await open(trickster());
        const rows = page().feats.map((f, i) => ({ f, i })).filter(x => x.f.featId === 'wizard-dedication');
        const index = rows.find(x => (which === 'archetype-granted') === !!x.f.grantedBy)!.i;
        await openRow(index);
        const { changed, before } = await same(
            () => commands.remove('wizard-dedication'),
            sheet => removeFeat(sheet, fromEntry(sheet, index), 'wizard-dedication'),
        );
        // La copia concessa segue la sua origine: da entrambe le righe va via solo quella scelta a mano
        expect(changed).toBe(true);
        expect(page().feats.length).toBe(before.feats.length - 1);
        expect(page().feats.find(f => f.featId === 'wizard-dedication')?.grantedBy).toBe('eldritch-trickster');
    });

    it('retaggio: lo stesso di prima tiene il talento, un altro lo toglie', async () => {
        await open(investigator());
        const current = page().heritageId!;
        await openSlot('heritage', 1);
        await same(() => commands.heritage(current), before => selectHeritage(before, current));
        expect(page().heritageChoice).toBe('fleet');

        const other = getHeritages().find(h => h.id !== current && h.ancestrySlug === getHeritages().find(x => x.id === current)?.ancestrySlug)!;
        await openSlot('heritage', 1);
        const { changed } = await same(() => commands.heritage(other.id), before => selectHeritage(before, other.id));
        expect(changed).toBe(true);
        expect(page().feats.some(f => f.grantedBy === current)).toBe(false);
    });

    it('talento del retaggio: uno diverso sostituisce il precedente, lo stesso non cambia nulla', async () => {
        await open(investigator());
        await openSlot('heritageFeat', 1);
        const again = await same(
            () => commands.heritageFeat('fleet', { feat: feat('fleet') }),
            before => pickHeritageFeat(before, 'fleet', { feat: feat('fleet') }),
        );
        expect(again.changed).toBe(false);

        await openSlot('heritageFeat', 1);
        const { changed } = await same(
            () => commands.heritageFeat('diehard', { feat: feat('diehard') }),
            before => pickHeritageFeat(before, 'diehard', { feat: feat('diehard') }),
        );
        expect(changed).toBe(true);
        expectHeritageFeat('diehard');
        expect(page().heritageChoice).toBe('diehard');
    });

    it('il comando del browser inoltra la scelta e il GrantItem di General Training', async () => {
        await open(dualClass());
        await openSlot('ancestryFeat', 1);
        const training = feat('general-training');
        const pick = { feat: training, source: 'ancestry' as const, choices: { feat: 'fleet' }, grantedItems: parseGrantedItems(training) };
        await same(
            () => commands.select(training, pick.source, pick.choices, pick.grantedItems),
            before => pickFeat(before, fromSlot('ancestryFeat', 1), pick),
        );
        expect(page().feats.find(f => f.featId === training.rawId)?.choiceMap).toEqual(pick.choices);
        expect(page().feats.find(f => f.featId === 'fleet')).toMatchObject({ source: 'bonus', level: 1, grantedBy: training.id });
    });

    it('Elfo Antico inoltra la scelta e il talento concesso da Inventor Dedication', async () => {
        const elf = fixture('Q22e-elfo-antico-L1');
        // Il terzo aumento di Intelligenza soddisfa il prerequisito della Dedizione.
        await open({ ...elf, abilityBoosts: { ...elf.abilityBoosts, free: ['str', 'dex', 'con', 'int'] } });
        await openSlot('heritageFeat', 1);
        const dedication = feat('inventor-dedication');
        const innovation = parseFeatChoices(dedication).find(c => c.flag === 'innovation')!.options![0].value;
        const pick = { feat: dedication, choices: { innovation }, grantedItems: parseGrantedItems(dedication) };
        await same(
            () => commands.heritageFeat(dedication.id, pick),
            before => pickHeritageFeat(before, dedication.id, pick),
        );
        expectHeritageFeat(dedication.id);
        expect(page().feats.find(f => f.source === 'heritage')?.choiceMap).toEqual(pick.choices);
        expect(page().feats.find(f => f.featId === 'inventor')).toMatchObject({ source: 'bonus', level: 1, grantedBy: dedication.id });
    });

    it('automa cineta: il retaggio difensivo concede Toughness e conserva la copia personale futura', async () => {
        await open(automaton());
        const other = getHeritages().find(h => h.name === 'Defensive Automaton')!;
        await openSlot('heritage', 1);
        await same(() => commands.heritage(other.id), before => selectHeritage(before, other.id));
        expect(page().heritageId).toBe(other.id);
        expect(getHeritageFeatChoices(other.id)).toEqual([]);
        expect(page().feats.filter(f => f.featId === 'toughness')).toEqual(expect.arrayContaining([
            expect.objectContaining({ source: 'heritage', level: 1, grantedBy: 'heritage-grant:' + other.id }),
            expect.objectContaining({ source: 'general', level: 3 }),
        ]));
    });

    it('cavaliere dell’unicorno: passaggio a Umano Versatile e scelta di Diehard', async () => {
        await open(rider());
        const other = getHeritages().find(h => h.name === 'Versatile Human')!;
        await openSlot('heritage', 1);
        await same(() => commands.heritage(other.id), before => selectHeritage(before, other.id));
        expect(page().heritageId).toBe(other.id);

        await openSlot('heritageFeat', 1);
        const { changed } = await same(
            () => commands.heritageFeat('diehard', { feat: feat('diehard') }),
            before => pickHeritageFeat(before, 'diehard', { feat: feat('diehard') }),
        );
        expect(changed).toBe(true);
        expect(page().heritageChoice).toBe('diehard');
        expectHeritageFeat('diehard');
    });
});
