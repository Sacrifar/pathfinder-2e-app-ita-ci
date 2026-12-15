import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { migrateCharacter, type Character } from '../types/character';
import { getFeats, getSpells } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { miraculousSpellRank } from './preparedSlots';
import { DEFAULT_SPELL_BROWSER_FILTERS, getEmptySpellCount, getOfferedSpells, getRankSpellLimit, getSpellBrowserState, type SpellBrowserQuery } from './spellOffers';

// I casi che il montaggio del pannello non copre (SpellsPanel.offerte.dom.test.tsx copre il resto sulle fixture)
const mago = (): Character => recalculateCharacter(migrateCharacter(JSON.parse(
    readFileSync(join(process.cwd(), 'scripts/qa/fixtures/Q21-mago-bastone-del-fuoco-L5.json'), 'utf8'))));
const query = (character: Character, extra: Partial<SpellBrowserQuery> = {}): SpellBrowserQuery => ({
    character, activeSubTab: 'class', browserTarget: 'class', browserArchetypeSlug: null,
    browserSlotRank: 3, browserSlotIndex: 0, browserSlotAlt: false, browserMiraculous: false, ...extra,
});
const rangoMassimo = (spells: Array<{ rank: number }>) => Math.max(...spells.map(s => s.rank));
// il libro della fixture è piccolo: nei casi di slot si guarda la lista completa
const LISTA_COMPLETA = { ...DEFAULT_SPELL_BROWSER_FILTERS, showFullList: true };

describe('spellOffers: rango massimo dello slot', () => {
    it('slot preparato: fino al rango dello slot, mai i trucchetti', () => {
        const offerti = getOfferedSpells(getSpells(), query(mago()), LISTA_COMPLETA);
        expect(getSpellBrowserState(query(mago()))).toMatchObject({ slotMode: true, altMode: null, maxRank: 3 });
        // senza lista completa: solo il libro
        expect(getOfferedSpells(getSpells(), query(mago())).length).toBeLessThan(offerti.length);
        expect(rangoMassimo(offerti)).toBe(3);
        expect(offerti.every(s => s.rank >= 1)).toBe(true);
    });

    it('Combinazione di Incantesimi: il secondo è di due ranghi sotto', () => {
        const base = mago();
        const combinazione = getFeats().find(f => f.id === 'spell-combination')!;
        const con = { ...base, level: 20, feats: [...base.feats, { featId: combinazione.id, level: 20, source: 'class', slotType: 'class' }] } as Character;
        const q = query(con, { browserSlotAlt: true });
        expect(getSpellBrowserState(q)).toMatchObject({ altMode: 'combination', maxRank: 1 });
        expect(rangoMassimo(getOfferedSpells(getSpells(), q, LISTA_COMPLETA))).toBe(1);
    });

    it('Slot Sdoppiato: il secondo arriva fino al rango dello slot', () => {
        const base = mago();
        const sdoppiato = getFeats().find(f => f.id === 'split-slot')!;
        const con = { ...base, level: 20, feats: [...base.feats, { featId: sdoppiato.id, level: 6, source: 'class', slotType: 'class' }] } as Character;
        // si sdoppia solo uno slot sotto il rango più alto (la Q21 arriva al 3°)
        const q = query(con, { browserSlotAlt: true, browserSlotRank: 2 });
        expect(getSpellBrowserState(q)).toMatchObject({ altMode: 'split', maxRank: 2 });
        expect(rangoMassimo(getOfferedSpells(getSpells(), q, LISTA_COMPLETA))).toBe(2);
    });

    it('Possibilità Miracolosa: il rango che concede lo slot designato', () => {
        const q = query(mago(), { browserMiraculous: true });
        expect(getSpellBrowserState(q).maxRank).toBe(miraculousSpellRank(3));
        expect(rangoMassimo(getOfferedSpells(getSpells(), q, LISTA_COMPLETA))).toBe(miraculousSpellRank(3));
    });

    it('nei riti lo slot non conta: tutti i riti non unici', () => {
        const offerti = getOfferedSpells(getSpells(), query(mago(), { activeSubTab: 'rituals', browserSlotRank: null, browserSlotIndex: null }));
        expect(offerti.length).toBeGreaterThan(0);
        expect(offerti.every(s => s.isRitual && s.rarity !== 'unique')).toBe(true);
    });
});

describe('spellOffers: posti del repertorio', () => {
    const spontaneo = { spellcasting: { spellcastingType: 'spontaneous', spellSlots: { 2: { max: 3, used: 0 } }, heightenedSpells: [{ spellId: 'a', heightenedLevel: 2 }] } } as unknown as Character;

    it.each([
        ['il limite dei noti vince sugli slot', 2, { 2: 4 }, 4],
        ['senza limite contano gli slot', 2, {}, 3],
        ['rango senza slot né limite', 5, {}, 0],
    ])('%s', (_nome, rango, limiti, atteso) => {
        expect(getRankSpellLimit(spontaneo, rango as number, limiti as Record<number, number>)).toBe(atteso);
    });

    it('senza blocco incantesimi le voci aggiunte contano tutte, come per un preparato', () => {
        // il pannello di prima ripiegava su un blocco vuoto di tipo «prepared»
        expect(getEmptySpellCount({} as Character, 2, 4, 1, [{ id: 'a' }, { id: 'b' }])).toBe(1);
        expect(getRankSpellLimit({} as Character, 2, {})).toBe(0);
    });

    it('le caselle vuote tolgono i noti e le versioni potenziate del rango, mai sotto zero', () => {
        expect(getEmptySpellCount(spontaneo, 2, 4, 1, [{ id: 'a' }, { id: 'b' }])).toBe(2);
        expect(getEmptySpellCount(spontaneo, 2, 2, 5)).toBe(0);
    });
});
