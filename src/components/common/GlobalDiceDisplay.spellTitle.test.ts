import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { getSpells } from '../../data/pf2e-loader';
import { spellRollTitleFormula } from './GlobalDiceDisplay.spellTitle';
import { spellDamageTitle, spellHealingTitle } from './GlobalDiceDisplay.rollPlans';

// SF2 basse L-e: nella finestra dei dadi il titolo del pulsante di un incantesimo di cura non deve dire «senza tipo» / «untyped»
// (come SpellsPanel e SpellRow). Due controlli: il comportamento del helper sul dato reale e il collegamento nel componente
// (GlobalDiceDisplay non si renderizza nei test: lo leggiamo ad albero, come GlobalDiceDisplay.manualRoll.test.ts).
const spell = (name: string) => {
    const found = getSpells().find(s => s.name === name);
    if (!found) throw new Error(`incantesimo mancante: ${name}`);
    return found;
};
const rollData = (name: string, healing?: string) => {
    const s = spell(name);
    return { spellId: s.id, damage: s.damage ?? '', healing: healing ?? '' };
};

describe('spellRollTitleFormula: danno persistente (SF2 B07)', () => {
    it('«persistent» passa dal traduttore in it (con e senza tipo), resta inglese in en', () => {
        const data = rollData('Fireball');
        expect(spellRollTitleFormula(data, '5d6 fire + 2 persistent fire', 'it')).toBe('5d6 fuoco + 2 fuoco persistente');
        expect(spellRollTitleFormula(data, '5d6 fire + 2 persistent', 'it')).toBe('5d6 fuoco + 2 persistente');
        expect(spellRollTitleFormula(data, '5d6 fire + 2 persistent fire', 'en')).toBe('5d6 fire + 2 persistent fire');
    });
});

describe('spellRollTitleFormula (titolo dei pulsanti danno/cura nella finestra dei dadi)', () => {
    it('Soothe (cura pura, danno «untyped» nel dato): niente «senza tipo» in it, niente «untyped» in en', () => {
        const data = rollData('Soothe');
        expect(data.damage).toMatch(/untyped/i); // il dato di partenza contiene davvero il tipo
        const it_ = spellRollTitleFormula(data, data.damage, 'it');
        const en = spellRollTitleFormula(data, data.damage, 'en');
        expect(it_).toBe('1d10+4');
        expect(en).toBe('1d10+4');
        expect(it_).not.toMatch(/senza tipo/);
        expect(en).not.toMatch(/untyped/i);
    });
    it('tutte le cure pure del dato con danno «untyped» perdono il tipo nel titolo', () => {
        const healers = getSpells().filter(s => s.healingOnly && /untyped/i.test(s.damage || ''));
        expect(healers.length).toBeGreaterThan(3);
        for (const s of healers) {
            const data = { spellId: s.id, damage: s.damage as string };
            expect(spellRollTitleFormula(data, data.damage, 'it'), s.name).not.toMatch(/senza tipo/);
            expect(spellRollTitleFormula(data, data.damage, 'en'), s.name).not.toMatch(/untyped/i);
        }
    });
    it('il ramo cura (campo `healing`, 4° argomento true) non porta mai «senza tipo»; il ramo danno di Heal resta con la vitalità', () => {
        const heal = rollData('Heal', '1d8 untyped');
        expect(spellRollTitleFormula(heal, heal.healing, 'it', true)).toBe('1d8');
        expect(spellRollTitleFormula(heal, heal.healing, 'en', true)).toBe('1d8');
        // il ramo danno di Heal resta con il suo tipo (vitalità: ferisce i non morti)
        expect(spellRollTitleFormula(heal, heal.damage, 'it')).toBe('1d8 vitalità');
    });
    it('un incantesimo di danno mantiene il tipo: Fireball (fuoco), Harm (vuoto) e un danno «untyped» di un incantesimo di danno', () => {
        const fireball = rollData('Fireball');
        expect(spellRollTitleFormula(fireball, fireball.damage, 'it')).toBe('6d6 fuoco');
        expect(spellRollTitleFormula(fireball, fireball.damage, 'en')).toBe('6d6 fire');
        const harm = rollData('Harm');
        expect(spellRollTitleFormula(harm, harm.damage, 'it')).toBe('1d8 vuoto');
        const damageUntyped = getSpells().find(s => !s.healingOnly && !s.traits.includes('healing') && /untyped/i.test(s.damage || ''));
        expect(damageUntyped, 'nessun incantesimo di danno con danno untyped nel dato').toBeDefined();
        if (!damageUntyped) return;
        const data = { spellId: damageUntyped.id, damage: damageUntyped.damage as string };
        expect(spellRollTitleFormula(data, data.damage, 'it')).toMatch(/senza tipo/);
        expect(spellRollTitleFormula(data, data.damage, 'en')).toMatch(/untyped/i);
    });
    it('incantesimo non trovato nel dato: testo localizzato invariato (nessun filtro alla cieca)', () => {
        expect(spellRollTitleFormula({ spellId: 'non-esiste' }, '2d6 untyped', 'it')).toBe('2d6 senza tipo');
    });
});

// Collegamento nel componente: i tre titoli dei pulsanti incantesimo passano dall'helper, non da localizeSpellDamage diretto.
const file = join(__dirname, 'GlobalDiceDisplay.tsx');
const source = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
function walk(node: ts.Node, visit: (n: ts.Node) => void) {
    visit(node);
    ts.forEachChild(node, child => walk(child, visit));
}
function calls(name: string): ts.CallExpression[] {
    const out: ts.CallExpression[] = [];
    walk(source, n => { if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === name) out.push(n); });
    return out;
}
/** L'argomento è `spellData.<campo>` (accesso a proprietà), a prescindere da come è chiamata la variabile */
const isSpellField = (arg: ts.Expression | undefined, field: string) =>
    !!arg && ts.isPropertyAccessExpression(arg) && arg.name.text === field;

describe('GlobalDiceDisplay: i titoli dei pulsanti incantesimo usano spellRollTitleFormula', () => {
    it('nessuna chiamata diretta a localizeSpellDamage sui campi damage/healing di spellData', () => {
        const direct = calls('localizeSpellDamage').filter(c => isSpellField(c.arguments[0], 'damage') || isSpellField(c.arguments[0], 'healing'));
        expect(direct).toHaveLength(0);
    });
    // N23: i titoli contano le spunte armate, quindi passano da spellDamageTitle / spellHealingTitle (rollPlans), che chiamano l'helper
    it('danno, critico, triplo e cura passano da spellDamageTitle / spellHealingTitle', () => {
        // Danni + Critico + Triplo (×3), più il tiro e i moltiplicati dei pulsanti dei tiri separati del testo (`textRolls`)
        expect(calls('spellDamageTitle').filter(c => isSpellField(c.arguments[1], 'damage'))).toHaveLength(6);
        expect(calls('spellHealingTitle').filter(c => isSpellField(c.arguments[1], 'healing'))).toHaveLength(1);
    });
    it('il ramo cura dice all\'helper che è una cura (quarto argomento true): Soothe non scrive «senza tipo», un danno «untyped» sì', () => {
        const soothe = rollData('Soothe');
        const data = { ...soothe, spellName: 'Soothe', rank: 1, spellAttack: 0, spellDC: 20, castTime: '2' };
        expect(spellHealingTitle(data, soothe.damage, 'it')).toBe('1d10+4');
        const damageUntyped = getSpells().find(s => !s.healingOnly && !s.traits.includes('healing') && /untyped/i.test(s.damage || ''))!;
        expect(spellDamageTitle({ ...data, spellId: damageUntyped.id }, damageUntyped.damage as string, undefined, 'it')).toMatch(/senza tipo/);
    });
    it('in italiano il critico traduce il tipo dentro il moltiplicatore', () => {
        const fireball = rollData('Fireball');
        const data = { ...fireball, spellName: 'Fireball', rank: 3, spellAttack: 0, spellDC: 20, castTime: '2' };
        expect(spellDamageTitle(data, fireball.damage, 2, 'it')).toBe('(6d6 fuoco)×2');
    });
    it('le chiamate a localizeSpellDamage rimaste sono le armi (weaponData): niente tipo da togliere in una cura', () => {
        const remaining = calls('localizeSpellDamage');
        expect(remaining.length).toBeGreaterThan(0);
        for (const c of remaining) {
            const text = c.getText(source);
            expect(text, text).not.toMatch(/spellData/);
        }
    });
});
