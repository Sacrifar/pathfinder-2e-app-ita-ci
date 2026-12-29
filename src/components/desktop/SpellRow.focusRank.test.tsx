/**
 * Guarire Animale (incantesimo di focalizzazione, tratto «focus», rango 1): per un PG di livello 5 la riga della tab Incantesimi e il tiro
 * devono dare la stessa cura (3d8: i focus si alzano da soli a metà livello arrotondata per eccesso, Player Core). Prima la riga
 * alzava solo gli incantesimi presenti nell'elenco dei focus e mostrava 1d8 se la riga stava altrove (es. in uno slot), mentre
 * il tiro (getDisplayedSpellDamage, che legge il tratto) dava 3d8.
 * Mutazione: rimettere in SpellRow.tsx `: spell.damage` al posto di `getDisplayedSpellDamage(...)` rende rosso il primo test.
 */
import type React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { damageMarkupText } from '../common/damageFormulaText';
import type { Character } from '../../types';
import type { LoadedSpell } from '../../data/pf2e-loader';

type Mod = {
    SpellRow: typeof import('./SpellRow').SpellRow;
    LanguageProvider: React.FC<{ children: React.ReactNode }>;
    DiceRollerProvider: React.FC<{ children: React.ReactNode }>;
    createEmptyCharacter: () => Character;
    getSpells: () => LoadedSpell[];
    getDisplayedSpellDamage: typeof import('../../utils/spellDisplayDamage').getDisplayedSpellDamage;
    getAutoHeightenedSpellData: typeof import('../../utils/spellHeightening').getAutoHeightenedSpellData;
};
let m: Mod;

beforeAll(async () => {
    const types = await import('../../types');
    const row = await import('./SpellRow');
    const lang = await import('../../hooks/useLanguage');
    const dice = await import('../../hooks/useDiceRoller');
    const data = await import('../../data');
    const i18n = await import('../../data/i18n');
    const display = await import('../../utils/spellDisplayDamage');
    const heightening = await import('../../utils/spellHeightening');
    await i18n.loadContentTranslations();
    m = {
        SpellRow: row.SpellRow, LanguageProvider: lang.LanguageProvider, DiceRollerProvider: dice.DiceRollerProvider,
        createEmptyCharacter: types.createEmptyCharacter as () => Character, getSpells: data.getSpells as () => LoadedSpell[],
        getDisplayedSpellDamage: display.getDisplayedSpellDamage, getAutoHeightenedSpellData: heightening.getAutoHeightenedSpellData,
    };
}, 300_000);

afterEach(() => { vi.unstubAllGlobals(); });

const spellByName = (name: string): LoadedSpell => {
    const found = m.getSpells().find(s => s.name === name);
    if (!found) throw new Error(`incantesimo ${name} assente dal dato`);
    return found;
};

/** Tag di apertura della cella danno (per leggere il title). */
let lastCellTag = '';
function renderRow(spell: LoadedSpell, level: number, inFocusList: boolean, variantActions: Record<string, number> = {}): string {
    vi.stubGlobal('localStorage', { getItem: () => 'en', setItem: () => undefined });
    const base = m.createEmptyCharacter();
    const character: Character = { ...base, level };
    const spellcasting = { spellcastingType: 'spontaneous', tradition: 'divine', keyAbility: 'cha', proficiency: 'trained', spellSlots: { [Math.max(spell.rank, 1)]: { max: 3, used: 0 } } } as unknown as NonNullable<Character['spellcasting']>;
    const noop = () => undefined;
    const handlers = {
        handleViewSpellDetails: noop, handleOpenDiceBoxForSpell: noop, handleConsumeFocusPoint: noop, handleConsumeSpellSlot: noop,
        handleRemoveHeightenedVersion: noop, handleRemoveSpell: noop, handleToggleSignatureSpell: noop, handleAddHeightenedVersion: noop,
        getKnownHeightenedLevels: () => [], onCharacterUpdate: noop, setVariantActions: noop, setBrowserSlotRank: noop, setRankFilter: noop, setShowBrowser: noop,
    };
    const html = renderToStaticMarkup(
        <m.LanguageProvider><m.DiceRollerProvider>
            <m.SpellRow spell={spell} slotRank={Math.max(spell.rank, 1)} character={character} spellcasting={spellcasting}
                focusSpells={inFocusList ? [{ id: spell.id } as unknown as LoadedSpell] : []} variantActions={variantActions}
                canMakeSignature={() => true} handlers={handlers} />
        </m.DiceRollerProvider></m.LanguageProvider>,
    );
    return html;
}

function rowHtml(spell: LoadedSpell, level: number, inFocusList: boolean, variantActions: Record<string, number> = {}): string {
    const html = renderRow(spell, level, inFocusList, variantActions);
    // i tipi di danno sono icone (DamageFormula): valgono la loro parola
    const cell = /(<span class="spell-row-damage"[^>]*>)(.*?)<\/span>\s*<span class="spell-row-area"/s.exec(damageMarkupText(html));
    lastCellTag = cell ? cell[1] : '';
    return cell ? cell[2].replace(/<[^>]+>/g, '') : '';
}

describe('SpellRow: potenziamento automatico di focus e trucchetti, allineato al tiro', () => {
    it('Guarire Animale a L5: riga (anche fuori dall\'elenco dei focus) e tiro coincidono a 3d8', () => {
        const spell = spellByName('Heal Animal');
        expect(spell.traits).toContain('focus');
        expect(m.getDisplayedSpellDamage(spell, 5)).toContain('3d8');
        expect(rowHtml(spell, 5, false)).toContain('3d8');
        expect(rowHtml(spell, 5, true)).toContain('3d8');
    });

    it('a L1 resta 1d8 (rango 1 = rango base)', () => {
        expect(rowHtml(spellByName('Heal Animal'), 1, false)).toContain('1d8');
    });

    it('Guarire Animale ha il selettore azioni (1 e 2, non 3): a L5 1 azione = 3d8, 2 azioni = 3d8+24 (rango 3: +8 per rango)', () => {
        const spell = spellByName('Heal Animal');
        const oneAction = rowHtml(spell, 5, true, { [spell.id]: 1 });
        const twoActions = rowHtml(spell, 5, true, { [spell.id]: 2 });
        expect(oneAction).toContain('3d8');
        expect(oneAction).not.toContain('+24');
        expect(twoActions).toContain('3d8+24');
        // il selettore offre solo 1 e 2 azioni
        // (rowHtml toglie i tag: le opzioni restano come testo «1 act.2 act.»)
        expect(oneAction).toContain('1 act.');
        expect(oneAction).toContain('2 act.');
        expect(oneAction).not.toContain('3 act.');
        // fuori dall'elenco dei focus la riga mostra lo stesso valore
        expect(rowHtml(spell, 5, false, { [spell.id]: 2 })).toContain('3d8+24');
        // a L1: rango 1, +8
        expect(rowHtml(spell, 1, true, { [spell.id]: 2 })).toContain('1d8+8');
    });

    it('Guarire (non focus) invariato: selettore 1-3 e +8 per rango come nota a parte', () => {
        const heal = spellByName('Heal');
        const html = rowHtml(heal, 5, false, { [heal.id]: 2 });
        expect(html).toContain('3 act.');
        expect(html).toContain('(+8');
    });

    it('Soothe (slot di rango 1, senza tratto focus) resta invariato a L5', () => {
        const spell = spellByName('Soothe');
        expect(spell.traits).not.toContain('focus');
        expect(rowHtml(spell, 5, false)).toContain('1d10+4');
    });

    it('D-08: la cella danno ha il tooltip «Damage: …» (danno), «Healing: …» (cura) e nessuno se non c\'e\' un danno (Scudo: durezza)', () => {
        const title = () => /title="([^"]*)"/.exec(lastCellTag)?.[1];
        const soothe = spellByName('Soothe');
        rowHtml(soothe, 5, false);
        expect(title()).toBe('Healing: 1d10+4');
        const fireball = spellByName('Fireball');
        const text = rowHtml(fireball, 5, false);
        expect(title()).toBe(`Damage: ${text}`);
        expect(title()).toContain('fire');
        rowHtml(spellByName('Shield'), 5, false);
        expect(title()).toBeUndefined();
    });

    it('RK-37: il nome dell\'incantesimo e\' un pulsante con nome accessibile uguale al title (nome intero + «Vedi dettagli»)', () => {
        const spell = spellByName('Heal Animal');
        vi.stubGlobal('localStorage', { getItem: () => 'en', setItem: () => undefined });
        const base = m.createEmptyCharacter();
        const spellcasting = { spellcastingType: 'spontaneous', tradition: 'divine', keyAbility: 'cha', proficiency: 'trained', spellSlots: { 1: { max: 3, used: 0 } } } as unknown as NonNullable<Character['spellcasting']>;
        const noop = () => undefined;
        const handlers = { handleViewSpellDetails: noop, handleOpenDiceBoxForSpell: noop, handleConsumeFocusPoint: noop, handleConsumeSpellSlot: noop, handleRemoveHeightenedVersion: noop, handleRemoveSpell: noop, handleToggleSignatureSpell: noop, handleAddHeightenedVersion: noop, getKnownHeightenedLevels: () => [], onCharacterUpdate: noop, setVariantActions: noop, setBrowserSlotRank: noop, setRankFilter: noop, setShowBrowser: noop };
        const nameTag = (signature: boolean): string => {
            const character = { ...base, level: 5, spellcasting: { ...(base.spellcasting ?? {}), signatureSpells: signature ? [spell.id] : [] } } as Character;
            const html = renderToStaticMarkup(<m.LanguageProvider><m.DiceRollerProvider><m.SpellRow spell={spell} slotRank={1} character={character} spellcasting={spellcasting} focusSpells={[]} variantActions={{}} canMakeSignature={() => true} handlers={handlers} /></m.DiceRollerProvider></m.LanguageProvider>);
            return /<span class="spell-row-name clickable"[^>]*>/.exec(html)![0];
        };
        const plain = nameTag(false);
        const title = /title="([^"]*)"/.exec(plain)![1];
        expect(title).toContain('Heal Animal');
        expect(plain).toContain('role="button"');
        expect(plain).toContain('tabindex="0"');
        expect(/aria-label="([^"]*)"/.exec(plain)?.[1]).toBe(title);
        // con un'icona (incantesimo distintivo) title e aria-label restano la STESSA stringa, che nomina anche l'icona: un solo annuncio, nessuna perdita
        const signature = nameTag(true);
        const sigTitle = /title="([^"]*)"/.exec(signature)![1];
        expect(sigTitle).toContain('Signature');
        expect(sigTitle.startsWith(title)).toBe(true);
        expect(/aria-label="([^"]*)"/.exec(signature)?.[1]).toBe(sigTitle);
    });

    it('QA 28: nome separato dalle icone e durata completa anche nel suggerimento e nel nome accessibile', () => {
        const spell = spellByName('Sure Strike');
        const html = renderRow(spell, 5, false);
        expect(html).toContain('<span class="spell-name-text">Sure Strike</span>');
        const duration = /(<span class="spell-row-duration"[^>]*>)([^<]+)<\/span>/.exec(html)!;
        expect(duration[2]).toContain('end of your turn');
        expect(duration[1]).toContain(`title="${duration[2]}"`);
        expect(duration[1]).toContain(`aria-label="Duration: ${duration[2]}"`);
    });

    it('un trucchetto con danno a L5 si alza come prima', () => {
        const cantrip = m.getSpells().find(s => s.rank === 0 && !!s.damage && s.heightening && s.heightening.type === 'interval'
            && m.getAutoHeightenedSpellData(s, 5).damage !== s.damage);
        if (!cantrip) throw new Error('nessun trucchetto con danno che si alza nel dato');
        const expected = m.getAutoHeightenedSpellData(cantrip, 5).damage!;
        const text = rowHtml(cantrip, 5, false);
        expect(m.getDisplayedSpellDamage(cantrip, 5)).toBe(expected);
        const dice = /^\d+d\d+/.exec(expected)?.[0];
        expect(dice).toBeTruthy();
        expect(text).toContain(dice!);
        // e non è più la formula base (la riga mostra il dado alzato)
        const baseDice = /^\d+d\d+/.exec(cantrip.damage ?? '')?.[0];
        if (baseDice !== dice) expect(text.startsWith(baseDice ?? '§')).toBe(false);
    });
});
