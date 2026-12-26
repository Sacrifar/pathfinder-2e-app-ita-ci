/** Il badge «n/totale (base + extra)» degli incantesimi distintivi nel pannello Incantesimi, in inglese e in italiano. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { ancestries, classes } from '../../data';
import { loadContentTranslations } from '../../data/i18n';
import { getContentNameIt } from '../../data/translations';
import { migrateCharacter } from '../../types/character';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { createEmptyCharacter } from '../../types';
import type { Character } from '../../types';
import { getFeats, getSpells } from '../../data/pf2e-loader';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { toggleSignatureSpellOf } from '../../utils/spellsPanelState';
import { updateSpellSlotsForLevel } from '../../utils/spellcastingInitializer';
import { SpellsPanel } from './SpellsPanel';

const build = (cls: string, level: number): Character => updateSpellSlotsForLevel(recalculateCharacter({
    ...createEmptyCharacter(), classId: classes.find(x => x.name === cls)!.id, level,
    ancestryId: ancestries.find(a => a.name === 'Human')!.id,
} as Character));

const render = (character: Character, language: 'en' | 'it') => {
    vi.stubGlobal('localStorage', { getItem: () => language, setItem: () => undefined });
    return renderToStaticMarkup(
        <LanguageProvider><DiceRollerProvider><SpellsPanel character={character} onCharacterUpdate={() => undefined} /></DiceRollerProvider></LanguageProvider>,
    );
};

const plain = (text: string) => text.replace(/&#x27;/g, "'");

const badge = (character: Character, language: 'en' | 'it') => {
    const html = render(character, language);
    const match = html.match(/<div class="signature-spells-badge"(?: title="([^"]*)")?>([\s\S]*?)<\/div>/);
    return { title: match?.[1], text: (match?.[2] ?? '').replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, '') };
};

beforeAll(async () => { await loadContentTranslations(); }, 300_000);
afterEach(() => { vi.unstubAllGlobals(); });

describe('SpellsPanel: badge degli incantesimi distintivi', () => {
    it.each([
        ['Oracle', 5, '0/3(3+0)'],
        ['Psychic', 5, '0/3(3+0)'],
        ['Sorcerer', 1, '0/0(0+0)'],
        ['Bard', 2, '0/0(0+0)'],
    ] as const)('%s di livello %i: %s', (cls, level, text) => {
        expect(badge(build(cls, level), 'it').text).toBe(text);
        expect(badge(build(cls, level), 'en').text).toBe(text);
    });

    it('il talento dello Psichico usa il termine del glossario', () => {
        expect(getContentNameIt('feat', 'Signature Spell Expansion (Psychic)')).toBe('Espansione di Incantesimo Distintivo (Psichico)');
    });
});

/** Le fixture delle ricette QA del report: quello che la ricetta si aspetta, sul file vero. */
describe('SpellsPanel: fixture delle ricette QA', () => {
    const fixture = (file: string) => migrateCharacter(JSON.parse(readFileSync(join(process.cwd(), 'scripts', 'qa', 'fixtures', `${file}.json`), 'utf8')) as Character);

    it.each([
        ['FD1-oracolo-distintivi-L5', '0/3(3+0)'],
        ['FD2-oracolo-distintivi-salvati-L5', '5/3(3+0)'],
        ['Q21d-psichico-L14', '0/9(7+2)'],
        ['Q21c-oracolo-potere-dotato-L6', '0/3(3+0)'],
    ])('%s: %s', (file, text) => {
        expect(badge(fixture(file), 'it').text).toBe(text);
    });

    /** Le caselle «distintivo» del pannello: nome → { spuntata, disabilitata, suggerimento } */
    const boxes = (character: Character) => Object.fromEntries(
        [...render(character, 'it').matchAll(/<input type="checkbox"[^>]*aria-label="Incantesimo distintivo: ([^"]*)"[^>]*>/g)].map(m => [
            plain(m[1]), { checked: m[0].includes('checked'), disabled: m[0].includes('disabled'), title: plain(m[0].match(/title="([^"]*)"/)?.[1] ?? '') },
        ]),
    );
    const warnings = (character: Character, language: 'en' | 'it' = 'it') =>
        [...render(character, language).matchAll(/data-testid="signature-conflict"[^>]*>([\s\S]*?)<\/p>/g)]
            .map(m => plain(m[1].replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, '')).trim());
    const tick = (character: Character, name: string) =>
        toggleSignatureSpellOf(character, getSpells().find(s => s.name === name)!.id)!;

    it('FD1: cinque caselle attive senza aprire nulla, nessun avviso', () => {
        const all = boxes(fixture('FD1-oracolo-distintivi-L5'));
        expect(Object.keys(all).sort()).toEqual(['Benedizione', 'Eroismo', 'Guarire', 'Silenzio', "Vedere il Non Visto"]);
        expect(Object.values(all).filter(b => b.disabled || b.checked)).toEqual([]);
        expect(warnings(fixture('FD1-oracolo-distintivi-L5'))).toEqual([]);
    });

    it('FD1: spuntata Guarire, Benedizione (stesso grado) è disabilitata e dice perché; con tre scelte il limite', () => {
        const one = tick(fixture('FD1-oracolo-distintivi-L5'), 'Heal');
        expect(boxes(one).Benedizione).toMatchObject({ disabled: true, title: 'Hai già un incantesimo distintivo di questo grado' });
        expect(boxes(one).Silenzio.disabled).toBe(false);
        const three = tick(tick(one, "See the Unseen"), 'Heroism');
        expect(badge(three, 'it').text).toBe('3/3(3+0)');
        expect(boxes(three).Benedizione).toMatchObject({ disabled: true, title: 'Limite incantesimi distintivi raggiunto' });
    });

    it('FD2: un avviso per grado conteso, le caselle spuntate restano attive; tolte le doppie spariscono', () => {
        const saved = fixture('FD2-oracolo-distintivi-salvati-L5');
        expect(warnings(saved)).toEqual([
            'Un solo incantesimo distintivo per grado. Grado 1: Guarire, Benedizione. Togli la spunta finché ne tieni 1.',
            "Un solo incantesimo distintivo per grado. Grado 2: Vedere il Non Visto, Silenzio. Togli la spunta finché ne tieni 1.",
        ]);
        expect(warnings(saved, 'en')[0]).toBe('Only one signature spell per rank. Rank 1: Heal, Bless. Untick until you keep 1.');
        expect(Object.values(boxes(saved)).filter(b => b.checked && !b.disabled)).toHaveLength(5);
        const fixed = tick(tick(saved, 'Bless'), 'Silence');
        expect(warnings(fixed)).toEqual([]);
        expect(badge(fixed, 'it').text).toBe('3/3(3+0)');
    });

    it('Ultimate Polymath: niente caselle né avvisi, il badge dice che tutto è distintivo', () => {
        const f = getFeats().find(x => x.name === 'Ultimate Polymath')!;
        const bard = updateSpellSlotsForLevel(recalculateCharacter({ ...build('Bard', 20), feats: [{ featId: f.rawId!, level: 20, source: 'class' }] } as Character));
        const known = ['Heal', 'Bless'].map(n => getSpells().find(s => s.name === n)!.id);
        const c = { ...bard, spellcasting: { ...bard.spellcasting!, knownSpells: known } };
        expect(badge(c, 'it').text).toBe('Tuttoilrepertorioèdistintivo');
        expect(boxes(c)).toEqual({});
        expect(warnings(c)).toEqual([]);
    });
});
