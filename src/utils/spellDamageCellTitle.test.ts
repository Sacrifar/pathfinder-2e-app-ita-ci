/**
 * D-08 (QA2-05): la cella danno dell'elenco incantesimi ha un tooltip «Danni: …» come i pulsanti Danno della finestra dei dadi.
 * Interpretazione scelta: title sulla cella (non sul pulsante: nella lista non c'e' un pulsante danno); «Cura» per gli incantesimi di cura.
 */
import { describe, expect, it } from 'vitest';
import { spellDamageCellTitle } from './spellHealingLabel';

const dmg = { traits: ['fire'], damage: '6d6 fire' };
const heal = { traits: ['healing'], damage: '1d10+4 vitality', healingOnly: true };
const labels = { it: { damage: 'Danni', healing: 'Cura' }, en: { damage: 'Damage', healing: 'Healing' } };

describe('spellDamageCellTitle', () => {
    it('danno: «Danni: 6d6 fuoco» in italiano, «Damage: 6d6 fire» in inglese', () => {
        expect(spellDamageCellTitle(dmg, '6d6 fuoco', labels.it)).toBe('Danni: 6d6 fuoco');
        expect(spellDamageCellTitle(dmg, '6d6 fire', labels.en)).toBe('Damage: 6d6 fire');
    });
    it('cella vuota o «—» (nessun danno): nessun tooltip', () => {
        expect(spellDamageCellTitle(dmg, '—', labels.it)).toBeUndefined();
        expect(spellDamageCellTitle(dmg, '', labels.it)).toBeUndefined();
        expect(spellDamageCellTitle(dmg, undefined, labels.it)).toBeUndefined();
        expect(spellDamageCellTitle(dmg, '  ', labels.en)).toBeUndefined();
    });
    it('incantesimo di sola cura: «Cura: 1d10+4», mai «Danni»', () => {
        expect(spellDamageCellTitle(heal, '1d10+4', labels.it)).toBe('Cura: 1d10+4');
        expect(spellDamageCellTitle(heal, '1d10+4', labels.en)).toBe('Healing: 1d10+4');
    });
    it('valore gia\' etichettato («Cura: 3d8 vuoto · Danni: 3d8 spirituale»): resta com\'e\', nessun doppio prefisso', () => {
        const text = 'Cura: 3d8 vuoto · Danni: 3d8 spirituale';
        expect(spellDamageCellTitle(dmg, text, labels.it)).toBe(text);
    });
});
