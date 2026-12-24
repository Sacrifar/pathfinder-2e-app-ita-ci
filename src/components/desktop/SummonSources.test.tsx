import type React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { getClassIdByName } from '../../data/classMetadata';
import { getCreatureIndex, type CreatureIndexEntry } from '../../data/creatureIndex';
import { loadContentTranslations } from '../../data/i18n';
import { getArmor, getWeapons } from '../../data/pf2e-loader';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { en } from '../../i18n/en';
import { it as itStrings } from '../../i18n/it';
import { createEmptyCharacter, type Character, type EquippedItem, type Pet } from '../../types/character';
import { removeSummon } from '../../utils/summonedCreatures';
import { FEARSOME_FAMILIAR_ID, getExtraSummonSources, getFearsomeFamiliarSource, getSourceCandidates, getSummonItemSources } from '../../utils/summonSources';
import { PetsPanel } from './PetsPanel';
import { SummonCard } from './SummonCard';
import { SummonPickerContent } from './SummonPickerModal';
import { summonCharacterFromChoice } from './summonPickerLogic';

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
const item = (id: string, name: string, extra: Partial<EquippedItem> = {}): EquippedItem => ({ id, name, bulk: 0, ...extra });
const familiar = (): Pet => ({
    id: 'fam1', name: 'Mimì', type: 'familiar',
    data: { abilities: [], selectedAbilities: [], masterAbilitiesCount: 2, familiarAbilitiesCount: 2 },
});
const rowLevels = (html: string) => [...html.matchAll(/summon-picker-item[^>]*>.*?Lv (-?\d+)/g)].map(m => Number(m[1]));
const rowNames = (html: string) => [...html.matchAll(/class="item-name">([^<]+)</g)].map(m => m[1]);

function picker(character: Character, sourceKey?: string, extra: Partial<React.ComponentProps<typeof SummonPickerContent>> = {}) {
    return render(
        <SummonPickerContent
            entries={index} extraSources={getExtraSummonSources(character)} initialSourceKey={sourceKey}
            onConfirm={noop} onClose={noop} {...extra}
        />,
    );
}

const arrowCharacter = (): Character => ({ ...createEmptyCharacter(), level: 8, equipment: [item('ilB279mxqXnlaSFj', 'Viper Arrow', { quantity: 2 })] });
const fearsomeCharacter = (level = 8): Character => ({
    ...createEmptyCharacter(), level,
    feats: [{ featId: FEARSOME_FAMILIAR_ID.slug, level: 6, source: 'class' as const }],
    pets: [familiar()],
});

describe('selettore: fonti non-incantesimo (E5)', () => {
    it('senza fonti extra non compare il menu «Fonte»', () => {
        const html = render(<SummonPickerContent entries={index} onConfirm={noop} onClose={noop} />);
        expect(html).not.toContain('>Source<');
    });

    it('con la Viper Arrow: menu «Fonte» con l\'oggetto; scelto, l\'unica riga e\' la Viper (livello -1) e non ci sono incantesimo/grado', () => {
        const character = arrowCharacter();
        const [source] = getSummonItemSources(character);
        const html = picker(character, source.key);
        expect(html).toContain('>Source<');
        expect(html).toContain('>Viper Arrow</option>');
        expect(rowNames(html)).toEqual(['Viper']);
        expect(rowLevels(html)).toEqual([-1]);
        expect(html).not.toContain('>Rank<');
        expect(html).not.toContain('>Spell<');
        expect(html).toContain('Creatures: 1');
        // the item note (arrow used up, acts at end of turn) is shown
        expect(html).toContain('the arrow is used up when you summon');
    });

    it('Artiglio di Wyrm base: nessun drago metallico fino al livello 5, e lo dice in tutte e due le lingue', () => {
        const sword = getWeapons().find(w => w.name === 'Longsword')!;
        const character = { ...createEmptyCharacter(), classId: getClassIdByName('Druid')!, level: 12, equipment: [
            item(sword.id, 'Longsword', { instanceId: 'host', wielded: { hands: 1 } }),
            item('r81OfbBRPTXi0Fwd', 'Wyrm Claw', { affixedTo: 'host' }),
        ] };
        const [source] = getSummonItemSources(character);
        const english = picker(character, source.key);
        expect(rowNames(english)).toEqual([]);
        expect(english).toContain(en['summonPicker.none']);
        expect(english).toContain('there is nothing to summon');
        context.language = 'it';
        const italian = picker(character, source.key);
        expect(rowNames(italian)).toEqual([]);
        expect(italian).toContain(itStrings['summonPicker.none']);
        expect(italian).toContain('al grado 5 si arriva al livello 5');
    });

    it('Beastmaster\'s Sigil applicato a un\'arma da mischia impugnata: la sola riga di quell\'ospite', () => {
        const sword = getWeapons().find(w => w.name === 'Longsword')!;
        const character = { ...createEmptyCharacter(), classId: getClassIdByName('Druid')!, level: 9, equipment: [
            item(sword.id, 'Longsword', { instanceId: 'host', wielded: { hands: 1 } }),
            item('ZxOoQ4cHfJXXbP9F', "Beastmaster's Sigil (Major)", { affixedTo: 'host' }),
        ] };
        const [source] = getSummonItemSources(character);
        const html = picker(character, source.key);
        expect(rowNames(html)).toEqual(['Dire Wolf']);
        expect(html).toContain('melee weapon');
    });

    it('The Hollow Star: solo aberrazioni fino al 3° livello, con la sua nota', () => {
        const character = { ...createEmptyCharacter(), level: 9, equipment: [item('MPwrN4KBPycME0tl', 'The Hollow Star')] };
        const [source] = getSummonItemSources(character);
        const html = picker(character, source.key);
        expect(html).toContain('>The Hollow Star</option>');
        expect(rowNames(html)).toContain('Choker');
        expect(rowNames(html)).not.toContain('Leopard');
        expect(Math.max(...rowLevels(html))).toBeLessThanOrEqual(3);
        expect(html).toContain('you summon a common aberration of level 3 or lower');
    });

    it('Sacco di Gatti: la sola riga del leopardo, con la sua nota', () => {
        const character = { ...createEmptyCharacter(), level: 9, equipment: [item('kJSB09q2KTAcWZy9', 'Bag of Cats')] };
        const [source] = getSummonItemSources(character);
        const html = picker(character, source.key);
        expect(rowNames(html)).toEqual(['Leopard']);
        expect(html).toContain('only produces a leopard');
    });

    it('Fearsome Familiar a livello 8: righe solo di elementali fino al livello 4, con il massimo nel contatore e l\'avviso del rischio', () => {
        const character = fearsomeCharacter(8);
        const source = getFearsomeFamiliarSource(character)!;
        const html = picker(character, source.key);
        const levels = rowLevels(html);
        expect(levels.length).toBeGreaterThan(0);
        expect(Math.max(...levels)).toBe(4);
        expect(html).toContain('max level 4');
        expect(html).toContain('dies as soon as it returns the second time');
    });

    it('in italiano: nome della fonte e avvisi tradotti', () => {
        context.language = 'it';
        const character = fearsomeCharacter(8);
        const source = getFearsomeFamiliarSource(character)!;
        const html = picker(character, source.key);
        expect(html).toContain('>Fonte<');
        expect(html).toContain('Famiglio Temibile');
        expect(html).toContain('muore appena torna la seconda volta');
    });

    it('in italiano: la Stella Cava col suo nome e la sua nota', () => {
        context.language = 'it';
        const character = { ...createEmptyCharacter(), level: 9, equipment: [item('MPwrN4KBPycME0tl', 'The Hollow Star')] };
        const [source] = getSummonItemSources(character);
        const html = picker(character, source.key);
        expect(html).toContain('>La Stella Cava</option>');
        expect(html).toContain('aberrazione comune di livello pari o inferiore a 3');
    });

    it('Frammento Elementale di fuoco: fonte col suo nome nelle due lingue, solo elementali del fuoco, e la nota del consumo', () => {
        const character = { ...createEmptyCharacter(), level: 12, equipment: [item('BiFzQ1MlxK7F7jkE', 'Elemental Fragment', { instanceId: 'fuoco', spellGrant: { selectedChoice: 'fire' } as EquippedItem['spellGrant'] })] };
        const [source] = getSummonItemSources(character);
        const english = picker(character, source.key);
        expect(english).toContain('>Elemental Fragment (Fire)</option>');
        expect(english).toContain('max level 5');
        expect(rowNames(english).length).toBeGreaterThan(0);
        expect(Math.max(...rowLevels(english))).toBeLessThanOrEqual(5);
        expect(english).toContain('Summoning uses up the item');
        context.language = 'it';
        const italian = picker(character, source.key);
        expect(italian).toContain('>Frammento Elementale (Fuoco)</option>');
        expect(italian).toContain('la creatura va mantenuta. Evocando');
    });

    it('chiave sconosciuta: si parte dagli incantesimi', () => {
        const html = picker(arrowCharacter(), 'item:nessuno');
        expect(html).toContain('>Spell<');
    });
});

describe('PetsPanel e SummonCard con fonti non-incantesimo (E5)', () => {
    it('l\'unica fonte è un sigillo sull\'armatura indossata: il pulsante per evocare c\'è', () => {
        const armor = getArmor().find(a => a.name === 'Leather Armor')!;
        const character: Character = { ...createEmptyCharacter(), classId: getClassIdByName('Druid')!, level: 9, equippedArmor: armor.id, equippedArmorInstanceId: 'host', equipment: [
            item(armor.id, 'Leather Armor', { instanceId: 'host' }),
            item('JWFR4O5V06UUvx6W', "Beastmaster's Sigil", { affixedTo: 'host' }),
        ] };
        expect(render(<PetsPanel character={character} onCharacterUpdate={noop} />)).toContain(en['summon.add']);
        // senza armatura indossata il sigillo non è attivo: niente pulsante
        expect(render(<PetsPanel character={{ ...character, equippedArmor: undefined, equippedArmorInstanceId: undefined }} onCharacterUpdate={noop} />)).not.toContain(en['summon.add']);
    });

    it('Fearsome Familiar: con l\'evocazione attiva la scheda del famiglio non compare; congedata, torna', async () => {
        const character = fearsomeCharacter(8);
        const source = getFearsomeFamiliarSource(character)!;
        const entry = getSourceCandidates(source, index)[0];
        const summoned = await summonCharacterFromChoice(character, { entry, slug: source.sourceId, spellName: source.name, rank: 0, source });
        const hidden = render(<PetsPanel character={summoned} onCharacterUpdate={noop} />);
        expect(hidden).not.toContain('Mimì');
        expect(hidden).toContain(entry.name);
        expect(hidden).toContain('Your familiar is hidden while this elemental is here');

        const summon = summoned.pets!.find(p => p.type === 'summon')!;
        const back = render(<PetsPanel character={removeSummon(summoned, summon.id)} onCharacterUpdate={noop} />);
        expect(back).toContain('Mimì');
    });

    it('l\'evocazione da oggetto mostra il nome dell\'oggetto senza grado e il testo di regole dell\'oggetto', async () => {
        const character = arrowCharacter();
        const [source] = getExtraSummonSources(character);
        const entry = getSourceCandidates(source, index)[0];
        const summoned = await summonCharacterFromChoice(character, { entry, slug: source.sourceId, spellName: source.name, rank: source.castRank, source });
        const pet = summoned.pets![0] as Pet & { type: 'summon' };
        const html = render(<SummonCard pet={pet as never} onChange={noop} onDismiss={noop} />);
        expect(html).toContain('Viper Arrow');
        expect(html).not.toMatch(/Viper Arrow · rank/);
        expect(html).toContain('acts at the end of your turn, even though you do not Sustain');
        // not sustained: the button reads «Command» and the Sustain warning cannot appear
        expect(html).toContain('Command');
        context.language = 'it';
        const it = render(<SummonCard pet={pet as never} onChange={noop} onDismiss={noop} />);
        expect(it).toContain('Freccia della Vipera');
    });
});

describe('chiavi i18n delle fonti (E5)', () => {
    const keys = [
        'summonPicker.source', 'summonPicker.source.spells', 'summonPicker.countFixed', 'summonPicker.variant.armor', 'summonPicker.variant.melee',
        'summonPicker.variant.ranged', 'summonSource.note.viperArrow', 'summonSource.note.ashPuppet', 'summonSource.note.sigil',
        'summonSource.note.fearsomeFamiliar', 'summon.card.rules.viperArrow', 'summon.card.rules.ashPuppet', 'summon.card.hint.fearsomeFamiliar', 'summonSource.note.consumable',
    ];
    it('presenti in inglese e in italiano e diverse tra loro', () => {
        for (const key of keys) {
            expect((en as Record<string, string>)[key], key).toBeTruthy();
            expect((itStrings as Record<string, string>)[key], key).toBeTruthy();
            expect((itStrings as Record<string, string>)[key]).not.toBe((en as Record<string, string>)[key]);
        }
    });
});
