import type React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { getSpells } from '../../data';
import { getCreatureIndex, type CreatureIndexEntry } from '../../data/creatureIndex';
import { getAllInnateSpellsForCharacter } from '../../data/innateSpellSources';
import { loadContentTranslations } from '../../data/i18n';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter, type Character, type EquippedItem } from '../../types/character';
import { filterSummonCandidates as filterAllCandidates, hideBeginnerBoxTwins } from '../../utils/summonRules';

// Le righe del selettore sono i candidati senza le varianti «(BB)» che hanno la gemella senza suffisso (B509)
const filterSummonCandidates: typeof filterAllCandidates = (...args) => hideBeginnerBoxTwins(filterAllCandidates(...args));
import { getExtraSummonSources, getSummonItemSources, getSummonSpellSources, type SummonSpellSource } from '../../utils/summonSources';
import { PetsPanel } from './PetsPanel';
import { SpellRow, type SpellRowHandlers } from './SpellRow';
import { SummonPickerContent } from './SummonPickerModal';

const context = { language: 'en' as 'en' | 'it' };
const render = (node: React.ReactElement) => {
    vi.stubGlobal('localStorage', { getItem: () => context.language, setItem: () => undefined });
    return renderToStaticMarkup(<LanguageProvider><DiceRollerProvider>{node}</DiceRollerProvider></LanguageProvider>);
};
afterEach(() => { context.language = 'en'; vi.unstubAllGlobals(); });

let index: readonly CreatureIndexEntry[];
beforeAll(async () => {
    await loadContentTranslations();
    index = await getCreatureIndex();
}, 60_000);

const noop = () => undefined;
const spells = getSpells();
const byName = (name: string) => spells.find(s => s.name === name)!;
const rowLevels = (html: string) => [...html.matchAll(/summon-picker-item[^>]*>.*?Lv (-?\d+)/g)].map(m => Number(m[1]));
const rowNames = (html: string) => [...html.matchAll(/class="item-name">([^<]+)</g)].map(m => m[1]);

/** `<select>` che segue l'etichetta (Spell / Rank / Element): valori delle opzioni, quale e' scelta, se e' disabilitato. */
function select(html: string, label: string) {
    const match = new RegExp(`<span>${label}</span><select([^>]*)>(.*?)</select>`).exec(html);
    if (!match) return null;
    const options = [...match[2].matchAll(/<option value="([^"]*)"( selected)?/g)];
    return { disabled: /\bdisabled/.test(match[1]), values: options.map(o => o[1]), selected: options.find(o => o[2])?.[1] };
}

function picker(spellSources: readonly SummonSpellSource[], extra: Partial<React.ComponentProps<typeof SummonPickerContent>> = {}) {
    return render(<SummonPickerContent entries={index} spellSources={spellSources} onConfirm={noop} onClose={noop} {...extra} />);
}

function caster(overrides: Partial<Character> = {}, casting: Record<string, unknown> = {}): Character {
    const base = createEmptyCharacter();
    return { ...base, level: 13, ...overrides, spellcasting: { ...base.spellcasting, ...casting } as Character['spellcasting'] };
}
function silfo(extraCasting: Record<string, unknown> = {}): Character {
    const feats: Character['feats'] = [{ featId: '569SxRBvTCDiHlbW', level: 13, source: 'ancestry' }];
    const probe = { ...createEmptyCharacter(), level: 13, feats };
    return caster({ feats }, { innateSpells: getAllInnateSpellsForCharacter(probe), ...extraCasting });
}

describe('selettore «Evoca…»: solo ciò che le fonti permettono', () => {
    it('(a) Cineticista Silfo L13 con Summon Air Elemental: incantesimo e rango bloccati, elemento aria fisso, solo elementali dell\'aria fino al livello 5', () => {
        const sources = getSummonSpellSources(silfo());
        const html = picker(sources);
        expect(select(html, 'Spell')).toMatchObject({ disabled: true, values: ['summon-elemental'] });
        expect(select(html, 'Rank')).toMatchObject({ disabled: true, values: ['5'], selected: '5' });
        expect(select(html, 'Element')).toMatchObject({ disabled: true, values: ['air', 'earth', 'fire', 'water', 'metal', 'wood'].filter(v => v === 'air'), selected: 'air' });
        const expected = filterSummonCandidates(index, 'summon-elemental', 5, { element: 'air' });
        expect(expected.length).toBeGreaterThan(0);
        expect(rowLevels(html)).toHaveLength(expected.length);
        expect(Math.max(...rowLevels(html))).toBeLessThanOrEqual(5);
        // every row is an air elemental of the archive
        const byName = new Map(index.map(e => [e.name, e]));
        for (const name of rowNames(html)) expect(byName.get(name)?.traits, name).toEqual(expect.arrayContaining(['elemental', 'air']));
    });

    it('(b) Summon Air Elemental + Summon Animal preparato a rango 3: menu incantesimo con le sole due voci; rango ed elemento seguono la fonte scelta', () => {
        const sources = getSummonSpellSources(silfo({
            spellcastingType: 'prepared',
            spellSlots: { 1: { max: 3, used: 0 }, 2: { max: 3, used: 0 }, 3: { max: 2, used: 0 } },
            preparedSlots: { 3: [{ spellId: byName('Summon Animal').id }] },
        }));
        const animal = picker(sources, { initialSpellSlug: 'summon-animal', initialRank: 3 });
        expect(select(animal, 'Spell')).toMatchObject({ disabled: false, values: ['summon-animal', 'summon-elemental'], selected: 'summon-animal' });
        expect(select(animal, 'Rank')).toMatchObject({ disabled: true, values: ['3'] });
        expect(select(animal, 'Element')).toBeNull();
        expect(rowLevels(animal)).toHaveLength(filterSummonCandidates(index, 'summon-animal', 3, {}).length);
        expect(Math.max(...rowLevels(animal))).toBeLessThanOrEqual(2);
        // the other source: rank and element are those of the innate row, even if the picker started at rank 3
        const elemental = picker(sources, { initialSpellSlug: 'summon-elemental', initialRank: 3 });
        expect(select(elemental, 'Rank')).toMatchObject({ disabled: true, values: ['5'], selected: '5' });
        expect(select(elemental, 'Element')).toMatchObject({ disabled: true, selected: 'air' });
        expect(rowLevels(elemental)).toHaveLength(filterSummonCandidates(index, 'summon-elemental', 5, { element: 'air' }).length);
    });

    it('(c) repertorio spontaneo con Summon Animal e slot fino al 4, senza distintivo: i ranghi offerti sono solo quelli del repertorio', () => {
        const slots = { 1: { max: 3, used: 0 }, 2: { max: 3, used: 0 }, 3: { max: 3, used: 0 }, 4: { max: 2, used: 0 } };
        const sources = getSummonSpellSources(caster({}, {
            spellcastingType: 'spontaneous', spellSlots: slots, knownSpells: [byName('Summon Animal').id],
            heightenedSpells: [{ spellId: byName('Summon Animal').id, heightenedLevel: 3 }],
        }));
        const html = picker(sources, { initialRank: 4 });
        expect(select(html, 'Spell')).toMatchObject({ disabled: true, values: ['summon-animal'] });
        // rank 4 is not in the repertoire: the picker falls to the closest allowed rank below it
        expect(select(html, 'Rank')).toMatchObject({ disabled: false, values: ['1', '3'], selected: '3' });
    });

    it('(d) fonte extra (oggetto) ancora presente: senza incantesimi si parte da lei, il menu «Fonte» non offre «Incantesimi» e la lista e\' quella dell\'oggetto', () => {
        const item = (id: string, name: string, extra: Partial<EquippedItem> = {}): EquippedItem => ({ id, name, bulk: 0, ...extra });
        const character: Character = { ...createEmptyCharacter(), level: 8, equipment: [item('ilB279mxqXnlaSFj', 'Viper Arrow', { quantity: 2 })] };
        expect(getSummonSpellSources(character)).toEqual([]);
        const [source] = getSummonItemSources(character);
        const html = picker([], { extraSources: getExtraSummonSources(character) });
        expect(html).toContain('>Viper Arrow</option>');
        expect(html).not.toContain('>Spells</option>');
        expect(html).not.toContain('<span>Spell</span>');
        expect(rowNames(html)).toEqual(['Viper']);
        // the source menu also lists the item when the picker is opened on it explicitly
        expect(picker([], { extraSources: getExtraSummonSources(character), initialSourceKey: source.key })).toContain('>Viper Arrow</option>');
    });

    it('con spell e fonte extra insieme il menu «Fonte» offre entrambe', () => {
        const item: EquippedItem = { id: 'ilB279mxqXnlaSFj', name: 'Viper Arrow', bulk: 0 };
        const character: Character = { ...silfo(), equipment: [item] };
        const html = picker(getSummonSpellSources(character), { extraSources: getExtraSummonSources(character) });
        expect(html).toContain('>Spells</option>');
        expect(html).toContain('>Viper Arrow</option>');
    });

    it('nessuna fonte: messaggio, nessun menu e nessuna creatura (non si apre l\'elenco libero)', () => {
        const html = picker([]);
        expect(html).toContain('can summon a creature');
        expect(select(html, 'Spell')).toBeNull();
        expect(rowLevels(html)).toHaveLength(0);
        context.language = 'it';
        expect(picker([])).toContain('evochino una creatura');
    });

    it('senza `spellSources` (uso diretto) la tabella delle regole resta libera: tutti gli incantesimi, tutti i ranghi', () => {
        const html = render(<SummonPickerContent entries={index} initialSpellSlug="summon-animal" initialRank={1} onConfirm={noop} onClose={noop} />);
        expect(select(html, 'Spell')!.values.length).toBeGreaterThan(5);
        expect(select(html, 'Rank')).toMatchObject({ disabled: false });
    });
});

describe('riga di incantesimo: «Summon…» solo se l\'incantesimo e\' davvero lanciabile', () => {
    const handlers = {
        handleViewSpellDetails: noop, handleOpenDiceBoxForSpell: noop, handleConsumeFocusPoint: noop, handleConsumeSpellSlot: noop,
        handleRemoveHeightenedVersion: noop, handleRemoveSpell: noop, handleToggleSignatureSpell: noop, handleAddHeightenedVersion: noop,
        getKnownHeightenedLevels: () => [], onCharacterUpdate: noop, setVariantActions: noop, setBrowserSlotRank: noop, setRankFilter: noop, setShowBrowser: noop,
    } as unknown as SpellRowHandlers;
    const wizardRow = (preparedSlots: Record<number, { spellId: string | null }[]>) => {
        const spell = byName('Summon Animal');
        const spellcasting = {
            spellcastingType: 'prepared', keyAbility: 'int', tradition: 'arcane', spellSlots: { 1: { max: 2, used: 0 }, 2: { max: 2, used: 0 } },
            knownSpells: [spell.id], preparedSlots, focusPool: { current: 0, max: 0 },
        } as unknown as NonNullable<Character['spellcasting']>;
        return render(
            <SpellRow
                spell={spell} character={{ ...createEmptyCharacter(), level: 3, spellcasting }} spellcasting={spellcasting}
                focusSpells={[]} variantActions={{}} canMakeSignature={() => false} handlers={handlers}
            />,
        );
    };
    it('Mago con Summon Animal solo nel libro (non preparato): nessun pulsante; preparato: il pulsante c\'e\'', () => {
        expect(wizardRow({ 1: [{ spellId: null }] })).not.toContain('spell-summon-btn');
        expect(wizardRow({ 1: [{ spellId: byName('Summon Animal').id }] })).toContain('spell-summon-btn');
    });
});

describe('tab Pet: «Aggiungi evocazione» solo con una fonte', () => {
    const panel = (character: Character) => render(<PetsPanel character={character} onCharacterUpdate={noop} />);
    it('senza fonti il pulsante non compare', () => {
        expect(panel(createEmptyCharacter())).not.toContain('Add summon');
    });
    it('con Summon Air Elemental compare', () => {
        expect(panel(silfo())).toContain('Add summon');
    });
    it('con un oggetto che evoca compare', () => {
        const item: EquippedItem = { id: 'ilB279mxqXnlaSFj', name: 'Viper Arrow', bulk: 0 };
        expect(panel({ ...createEmptyCharacter(), equipment: [item] })).toContain('Add summon');
    });
});
