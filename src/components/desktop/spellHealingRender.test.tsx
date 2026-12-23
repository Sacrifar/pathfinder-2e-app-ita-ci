/**
 * Basse L-a: una cura non ha tipo di danno. I due punti di rendering della colonna «Danni» (SpellRow per gli incantesimi noti/preparati,
 * SpellsPanel per le righe innate/da oggetto e i dettagli) applicano `stripHealingUntyped`: niente «senza tipo» / «untyped» accanto a una cura.
 * Mutazione: togliendo la chiamata da SpellRow.tsx o da SpellsPanel.tsx il test corrispondente diventa rosso.
 */
import type React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { damageMarkupText } from '../common/damageFormulaText';
import type { Character } from '../../types';
import type { LoadedSpell } from '../../data/pf2e-loader';

type Mod = {
    SpellRow: typeof import('./SpellRow').SpellRow;
    SpellsPanel: typeof import('./SpellsPanel').SpellsPanel;
    LanguageProvider: React.FC<{ children: React.ReactNode }>;
    DiceRollerProvider: React.FC<{ children: React.ReactNode }>;
    createEmptyCharacter: () => Character;
    getSpells: () => LoadedSpell[];
};
let m: Mod;

beforeAll(async () => {
    // Import in sequenza (come touchTargets.dom.test.tsx): in parallelo i cicli tra moduli possono non risolversi
    const types = await import('../../types');
    const row = await import('./SpellRow');
    const panel = await import('./SpellsPanel');
    const lang = await import('../../hooks/useLanguage');
    const dice = await import('../../hooks/useDiceRoller');
    const data = await import('../../data');
    const i18n = await import('../../data/i18n');
    await i18n.loadContentTranslations();
    m = {
        SpellRow: row.SpellRow, SpellsPanel: panel.SpellsPanel, LanguageProvider: lang.LanguageProvider, DiceRollerProvider: dice.DiceRollerProvider,
        createEmptyCharacter: types.createEmptyCharacter as () => Character, getSpells: data.getSpells as () => LoadedSpell[],
    };
}, 300_000);

afterEach(() => { vi.unstubAllGlobals(); });

const render = (node: React.ReactElement, language: 'en' | 'it') => {
    vi.stubGlobal('localStorage', { getItem: () => language, setItem: () => undefined });
    return renderToStaticMarkup(<m.LanguageProvider><m.DiceRollerProvider>{node}</m.DiceRollerProvider></m.LanguageProvider>);
};

/** Una cura reale del dato il cui danno è «untyped» (senza il filtro la colonna mostrerebbe «senza tipo»). */
const realHealing = () => {
    const found = m.getSpells().find(s => s.healingOnly && /untyped/i.test(s.damage || '') && s.rank >= 1);
    if (!found) throw new Error('nessun incantesimo di cura con danno untyped nel dato');
    return found;
};
/** Un incantesimo di danno con danno «untyped»: il filtro non deve toccarlo (controllo che la mutazione «filtra sempre» sia rossa). */
const realUntypedDamage = () => m.getSpells().find(s => !s.healingOnly && !s.traits?.includes('healing') && /untyped/i.test(s.damage || '') && s.rank >= 1);

function rowHtml(spell: LoadedSpell, language: 'en' | 'it', level = 1): string {
    const character = { ...m.createEmptyCharacter(), level };
    const spellcasting = { spellcastingType: 'spontaneous', tradition: 'divine', keyAbility: 'cha', proficiency: 'trained', spellSlots: { [spell.rank]: { max: 3, used: 0 } } } as unknown as NonNullable<Character['spellcasting']>;
    const noop = () => undefined;
    const handlers = {
        handleViewSpellDetails: noop, handleOpenDiceBoxForSpell: noop, handleConsumeFocusPoint: noop, handleConsumeSpellSlot: noop,
        handleRemoveHeightenedVersion: noop, handleRemoveSpell: noop, handleToggleSignatureSpell: noop, handleAddHeightenedVersion: noop,
        getKnownHeightenedLevels: () => [], onCharacterUpdate: noop, setVariantActions: noop, setBrowserSlotRank: noop, setRankFilter: noop, setShowBrowser: noop,
    };
    return render(
        <m.SpellRow spell={spell} slotRank={spell.rank} character={character} spellcasting={spellcasting} focusSpells={[]} variantActions={{}}
            canMakeSignature={() => true} handlers={handlers} />,
        language,
    );
}

function innatePanelHtml(spell: LoadedSpell, language: 'en' | 'it'): string {
    const base = m.createEmptyCharacter();
    const character: Character = {
        ...base, level: 10,
        spellcasting: {
            ...base.spellcasting!,
            innateSpells: [{ spellId: spell.id, uses: 1, maxUses: 1, source: 'Test', sourceType: 'feat', tradition: 'divine', keyAbility: 'cha' }],
        },
    };
    return render(<m.SpellsPanel character={character} onCharacterUpdate={() => undefined} />, language);
}

/** Testo della colonna «Danni» della prima riga incantesimo del markup. */
function damageColumn(rawHtml: string): string {
    const html = damageMarkupText(rawHtml); // i tipi di danno sono icone (DamageFormula): valgono la loro parola
    const match = html.match(/<span class="spell-row-damage" data-label="[^"]*"[^>]*>([\s\S]*?)<\/span>\s*<span class="spell-row-area"/);
    return (match?.[1] ?? '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

describe('SpellRow: colonna «Danni» di una cura', () => {
    it('cura reale con danno untyped: niente «senza tipo» in italiano né «untyped» in inglese', () => {
        const spell = realHealing();
        const it = damageColumn(rowHtml(spell, 'it'));
        const en = damageColumn(rowHtml(spell, 'en'));
        expect(it, 'la colonna Danni deve avere una formula').toMatch(/\d/);
        expect(en).toMatch(/\d/);
        expect(it).not.toMatch(/senza tipo|untyped/i);
        expect(en).not.toMatch(/senza tipo|untyped/i);
    });

    it('un incantesimo di danno untyped (non cura) conserva «senza tipo»', () => {
        const spell = realUntypedDamage();
        expect(spell, 'nessun incantesimo di danno untyped nel dato').toBeDefined();
        expect(damageColumn(rowHtml(spell!, 'it'))).toMatch(/senza tipo/);
    });
});

describe('SpellRow: Imposizione delle Mani e Tocco del Vuoto mostrano cura e danno', () => {
    it.each([
        ['Lay on Hands', 'it', 'Guarigione: 42 vitalità · Danni: 7d6 vitalità'],
        ['Lay on Hands', 'en', 'Healing: 42 vitality · Damage: 7d6 vitality'],
        ['Touch of the Void', 'it', 'Guarigione: 42 vuoto · Danni: 7d6 vuoto'],
    ] as const)('%s (%s) al livello 14', (name, language, text) => {
        const spell = m.getSpells().find(s => s.name === name)!;
        expect(damageColumn(rowHtml(spell, language, 14))).toBe(text);
    });

    it('anche nella riga innata (livello 10: 30 e 5d6)', () => {
        const spell = m.getSpells().find(s => s.name === 'Lay on Hands')!;
        expect(damageColumn(innatePanelHtml(spell, 'it'))).toBe('Guarigione: 30 vitalità · Danni: 5d6 vitalità');
    });
});

describe('SpellRow: le cure scritte solo nel testo hanno la formula, non «—»', () => {
    it.each([
        ['Unblinking Flame Aura', 15, '24'],
        ["Scrounger's Glee", 15, '4d4'],
        ['Divinity Leech', 17, '6d6'],
        ['Vital Beacon', 9, '4d10 / 4d8 / 4d6 / 4d4 vitalità'],
    ] as const)('%s al livello %i: %s', (name, level, text) => {
        const spell = m.getSpells().find(s => s.name === name)!;
        expect(damageColumn(rowHtml(spell, 'it', level))).toBe(text);
    });
});

describe('cella «Danni» di chi ha i tiri solo nel testo (QA n271)', () => {
    const spellNamed = (name: string) => m.getSpells().find(s => s.name === name)!;
    const titleOf = (html: string) => html.match(/<span class="spell-row-damage" data-label="[^"]*" title="([^"]*)"/)?.[1];

    it('Schiera Sacra: la cura per intero, i sei danni come numero e per intero nel suggerimento', () => {
        const html = rowHtml(spellNamed('Holy Host'), 'it', 19);
        expect(damageColumn(html)).toBe('Guarigione: 4d10+16 · Danni: 6 tiri');
        expect(titleOf(html)).toMatch(/^Guarigione: 4d10\+16 · Danni: 8d6 fuoco \/ /);
        expect(damageColumn(rowHtml(spellNamed('Holy Host'), 'en', 19))).toBe('Healing: 4d10+16 · Damage: 6 rolls');
    });

    it('Forma Donatrice di Vita: cura e danni, anche nella riga innata', () => {
        const spell = spellNamed('Life-Giving Form');
        // di focalizzazione: al 19° si lancia al rango 10, come nei pulsanti
        expect(damageColumn(rowHtml(spell, 'it', 19))).toBe('Guarigione: 10d8 vitalità · Danni: 3d4+4 vitalità');
        expect(damageColumn(innatePanelHtml(spell, 'it'))).toMatch(/^Guarigione: \S+ vitalità · Danni: \S+ vitalità$/);
    });

    it('Esercito Sacrilego: sedici tiri, e nel suggerimento il sanguinamento persistente', () => {
        const html = rowHtml(spellNamed('Unholy Army'), 'it', 19);
        expect(damageColumn(html)).toBe('16 tiri');
        expect(titleOf(html)).toContain('2d6 sanguinamento persistente');
        expect(titleOf(rowHtml(spellNamed('Unholy Army'), 'en', 19))).toContain('4d6 persistent bleed');
    });
});

describe('parola davanti alla cella sul telefono (data-label)', () => {
    const labelOf = (html: string) => html.match(/<span class="spell-row-damage" data-label="([^"]*)"[^>]*title="/)?.[1];

    it('Lenire: «Guarigione» / «Healing», nella riga normale e in quella innata; Palla di Fuoco resta «Danni»', () => {
        const spells = m.getSpells();
        const soothe = spells.find(s => s.name === 'Soothe')!;
        expect(labelOf(rowHtml(soothe, 'it'))).toBe('Guarigione');
        expect(labelOf(rowHtml(soothe, 'en'))).toBe('Healing');
        expect(labelOf(innatePanelHtml(soothe, 'it'))).toBe('Guarigione');
        expect(labelOf(rowHtml(spells.find(s => s.name === 'Fireball')!, 'it'))).toBe('Danni');
    });

    it('Guarigione (cura i vivi, ferisce i non morti): la carta dice «Guarigione» / «Healing», come il suggerimento (QA n268)', () => {
        const heal = m.getSpells().find(s => s.name === 'Heal')!;
        expect(labelOf(rowHtml(heal, 'it', 15))).toBe('Guarigione');
        expect(labelOf(rowHtml(heal, 'en', 15))).toBe('Healing');
        expect(labelOf(innatePanelHtml(heal, 'it'))).toBe('Guarigione');
        expect(labelOf(innatePanelHtml(heal, 'en'))).toBe('Healing');
    });

    it('chi ferisce resta «Danni»: Harm', () => {
        const harm = m.getSpells().find(s => s.name === 'Harm')!;
        expect(labelOf(rowHtml(harm, 'it', 15))).toBe('Danni');
        expect(labelOf(rowHtml(harm, 'en', 15))).toBe('Damage');
    });

    it('Faro Vitale: «Guarigione»', () => {
        const beacon = m.getSpells().find(s => s.name === 'Vital Beacon')!;
        expect(rowHtml(beacon, 'it', 7)).toMatch(/<span class="spell-row-damage" data-label="Guarigione"/);
    });

    it('una cella che porta già le sue etichette (Imposizione delle Mani) non ripete «Guarigione» davanti', () => {
        const lay = m.getSpells().find(s => s.name === 'Lay on Hands')!;
        expect(labelOf(rowHtml(lay, 'it', 14))).toBe('Danni');
        expect(labelOf(rowHtml(lay, 'en', 14))).toBe('Damage');
        expect(damageColumn(rowHtml(lay, 'it', 14))).toMatch(/^Guarigione: /);
    });
});

describe('SpellsPanel: riga innata di una cura', () => {
    it('cura reale con danno untyped: la colonna Danni non ha «senza tipo» / «untyped»', () => {
        const spell = realHealing();
        const it = damageColumn(innatePanelHtml(spell, 'it'));
        const en = damageColumn(innatePanelHtml(spell, 'en'));
        expect(it, 'la riga innata deve avere una formula').toMatch(/\d/);
        expect(en).toMatch(/\d/);
        expect(it).not.toMatch(/senza tipo|untyped/i);
        expect(en).not.toMatch(/senza tipo|untyped/i);
    });

    it('un incantesimo di danno untyped (non cura) conserva «senza tipo» anche nella riga innata', () => {
        const spell = realUntypedDamage();
        expect(spell, 'nessun incantesimo di danno untyped nel dato').toBeDefined();
        expect(damageColumn(innatePanelHtml(spell!, 'it'))).toMatch(/senza tipo/);
    });
});
