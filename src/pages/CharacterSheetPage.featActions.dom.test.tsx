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
import { getFeats, getHeritages, type LoadedFeat } from '../data/pf2e-loader';
import { _resetCharacterStorageForTests, getCharacter, upsertCharacter } from '../utils/characterStorage';
import { prepareCharacterUpdate } from '../utils/characterUpdate';
import { openedFeatTarget } from '../utils/featSelection';
import { pickFeat, pickHeritageFeat, removeFeat, selectHeritage, type FeatPickerPlace } from '../utils/featActions';

interface Commands {
    openSlot: (type: string, level?: number, slotIndex?: number) => void;
    openEntry: (featId: string, level?: number, index?: number) => void;
    select: (feat: LoadedFeat, source: CharacterFeat['source']) => void;
    remove: (featId: string) => void;
    heritage: (heritageId: string) => void;
    heritageFeat: (featId: string, pick?: { feat: LoadedFeat }) => void;
}

const seen = vi.hoisted(() => ({ character: null as unknown, commands: {} as Record<string, unknown> }));
const commands = seen.commands as unknown as Commands;

vi.mock('../hooks/useLanguage', () => ({
    useLanguage: () => ({ t: (k: string) => k, language: 'en' }),
    useLocalizedName: () => (e: { name: string }) => e.name,
}));
vi.mock('../hooks/useTurnEffects', () => ({ useTurnEffects: () => undefined }));
vi.mock('../hooks/useAllyEffectsReconcile', () => ({ useAllyEffectsReconcile: () => undefined }));
vi.mock('../components/desktop/SheetInitiativePanel', () => ({ SheetInitiativePanel: () => null }));
vi.mock('../components/desktop', () => {
    const Null = () => null;
    return {
        DesktopCharacterLayout: (p: { character: Character; onOpenSelection: unknown; onOpenFeatBrowser: unknown }) => {
            seen.character = p.character;
            seen.commands.openSlot = p.onOpenSelection;
            seen.commands.openEntry = p.onOpenFeatBrowser;
            return null;
        },
        FeatBrowser: (p: { onSelect: unknown; onRemove: unknown }) => {
            seen.commands.select = p.onSelect;
            seen.commands.remove = p.onRemove;
            return null;
        },
        HeritageBrowser: (p: { onSelect: unknown }) => { seen.commands.heritage = p.onSelect; return null; },
        HeritageFeatModal: (p: { onApply: unknown }) => { seen.commands.heritageFeat = p.onApply; return null; },
        AncestryBrowser: Null, BackgroundBrowser: Null, ClassBrowser: Null, AbilityBoostModal: Null, SkillTrainingModal: Null,
        LevelUpBoostModal: Null, SkillIncreaseModal: Null, CustomSlotsModal: Null, TacticBrowser: Null, IntBonusSkillModal: Null,
    };
});

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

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
 * La scheda mostrata e quella salvata devono coincidere con il risultato delle funzioni.
 */
async function same(action: () => void, expected: (before: Character) => Character | null) {
    const before = structuredClone(page());
    await act(async () => { action(); });
    const result = expected(structuredClone(before));
    const want = result ? prepareCharacterUpdate(result) : before;
    expect(stored(page())).toEqual(stored(want));
    expect(stored(getCharacter(before.id)!)).toEqual(stored(want));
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
    await act(async () => { commands.openSlot(type, level, slotIndex); });
};
const openRow = async (index: number) => {
    const entry = page().feats[index];
    await act(async () => { commands.openEntry(entry.featId, entry.level, index); });
};

describe('CharacterSheetPage e le funzioni estratte: stessa scheda', () => {
    beforeEach(() => {
        localStorage.clear();
        _resetCharacterStorageForTests();
        alerts.length = 0;
        vi.stubGlobal('alert', (message: string) => { alerts.push(message); });
        container = document.createElement('div');
        document.body.appendChild(container);
    });

    afterEach(async () => {
        if (root) await act(async () => { root!.unmount(); });
        root = null;
        vi.unstubAllGlobals();
        container.remove();
        document.body.innerHTML = '';
        localStorage.clear();
        _resetCharacterStorageForTests();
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
        // Un talento di abilità in un posto generale: l'origine non coincide con quella della voce, conta solo la riga aperta
        const pick = { feat: feat('cat-fall'), source: 'skill' as const };
        const { changed, before } = await same(
            () => commands.select(pick.feat, pick.source),
            sheet => pickFeat(sheet, fromEntry(sheet, index), pick),
        );
        expect(changed).toBe(true);
        expect(ids()).not.toContain('toughness');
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

    it('posto allo stesso livello di un concesso dalla specializzazione: il concesso resta, la scelta si aggiunge', async () => {
        await open(investigator());
        await openSlot('skillFeat', 1);
        const pick = { feat: feat('cat-fall'), source: 'class' as const };
        const { before } = await same(
            () => commands.select(pick.feat, pick.source),
            sheet => pickFeat(sheet, fromSlot('skillFeat', 1), pick),
        );
        expect(page().feats.length).toBe(before.feats.length + 1);
        expect(ids()).toContain('quick-identification');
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
        await open(dualClass());
        await openSlot('secondClassFeat', 2);
        const pick = { feat: feat('reach-spell'), source: 'class' as const };
        const added = await same(
            () => commands.select(pick.feat, pick.source),
            before => pickFeat(before, fromSlot('secondClassFeat', 2), pick),
        );
        expect(added.changed).toBe(true);
        await openSlot('secondClassFeat', 2);
        const removed = await same(
            () => commands.remove('reach-spell'),
            before => removeFeat(before, fromSlot('secondClassFeat', 2), 'reach-spell'),
        );
        expect(removed.changed).toBe(true);
    });

    it.each([
        ['talento normale che concede una Dedizione (Multitalented)', 'multitalented'],
        ['Dedizione: va via con i talenti dell\'archetipo', 'eldritch-archer-dedication'],
        ['talento che concede un altro talento (General Training)', 'general-training'],
    ])('«Rimuovi», %s', async (_name, id) => {
        await open(investigator());
        const index = rowOf(id);
        await openRow(index);
        const { changed, before } = await same(
            () => commands.remove(id),
            sheet => removeFeat(sheet, fromEntry(sheet, index), id),
        );
        expect(changed).toBe(true);
        expect(page().feats.length).toBeLessThan(before.feats.length);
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
        expect(page().feats.filter(f => f.source === 'heritage')).toHaveLength(1);
        expect(page().heritageChoice).toBe('diehard');
    });

    it.each([
        ['cavaliere dell\'unicorno', rider],
        ['automa cineta', automaton],
    ])('retaggio su un\'altra scheda (%s): cambio e talento del retaggio', async (_name, sheet) => {
        await open(sheet());
        const current = page().heritageId!;
        const slug = getHeritages().find(x => x.id === current)!.ancestrySlug;
        const other = getHeritages().find(h => h.id !== current && h.ancestrySlug === slug)!;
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
    });
});
