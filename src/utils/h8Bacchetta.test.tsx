/**
 * Lotto H8: il lancio da bacchetta (GM Core, «Wands» e «Wand of Widening»). La bacchetta contiene UN incantesimo del suo rango, si lancia una volta al giorno dalla scheda Innati,
 * col sovraccarico (seconda volta + prova semplice CD 10) e, per la Wand of Widening, l'area allargata: +5 ft al raggio di un'esplosione di almeno 10 ft, +5 ft a un cono o a una linea fino a 15 ft,
 * +10 ft a un cono o a una linea più lunghi. Test sul risultato finale: le righe, gli usi, l'area mostrata e il pannello.
 */
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type EquippedItem } from '../types';
import { getGear, getSpells } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getItemGrantedSpellEntries, overchargeWand, recordWandFlatCheck, resetItemGrantedSpellsOnRest, restoreWand, spendItemGrantedSpell } from './itemGrantedSpellList';
import { collectSituationalEffects, groupsForPanel } from './situationalEffects';
import { spellAreaWithRules } from './spellAreaRules';
import { renderShapedArea } from '../components/desktop/spellshapeAreaCell';
import { wandInfo, wandSpellOptions, wideningActions, wideningBonus, widenedArea, wideningRuleRead } from './wands';
import { RULE_DETECTORS } from '../audit/ruleCoverage';

const gear = (name: string) => getGear().find(g => g.name === name)!;
const spell = (name: string) => getSpells().find(s => s.name === name)!;
const wandItem = (name: string, spellName?: string, extra: Partial<EquippedItem> = {}): EquippedItem =>
    ({ id: gear(name).id, instanceId: 'wand-1', name, bulk: 0, quantity: 1, ...(spellName ? { wand: { spellId: spell(spellName).id } } : {}), ...extra } as EquippedItem);
const withWand = (item: EquippedItem): Character => recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Wizard')!, level: 10, equipment: [item] } as Character);

describe('Wand of Widening: l\'area dalle regole del manuale', () => {
    it.each([
        ['15-foot cone', '20-foot cone'], ['30-foot cone', '40-foot cone'], ['60-foot line', '70-foot line'], ['10-foot line', '15-foot line'],
        ['5-foot burst', '5-foot burst'], ['10-foot burst', '15-foot burst'], ['20-foot burst', '25-foot burst'], ['30-foot emanation', '30-foot emanation'],
    ])('%s → %s (confronto sull\'area di partenza: il cono da 15 prende +5, non +5 e poi +10)', (from, to) => {
        expect(widenedArea(from)).toBe(to);
    });
    it('il costo: 2 azioni se l\'incantesimo ne prende 1, 3 se ne prende 2', () => {
        expect(wideningActions('1')).toBe(2);
        expect(wideningActions('2')).toBe(3);
        expect(wideningActions('reaction')).toBeUndefined();
    });
    it('le bacchette si riconoscono dal nome; le altre no', () => {
        expect(wandInfo('Wand of Widening (3rd-Rank Spell)')).toEqual({ kind: 'widening', rank: 3 });
        expect(wandInfo('Magic Wand (1st-Rank Spell)')).toEqual({ kind: 'magic', rank: 1 });
        expect(wandInfo('Staff of Fire')).toBeUndefined();
    });
    it('l\'incantesimo contenuto: Palla di Fuoco sì (esplosione 20 ft, 2 azioni, nessuna durata), un incantesimo con durata o a 3 azioni no', () => {
        const names = wandSpellOptions({ kind: 'widening', rank: 3 }).map(o => o.name);
        expect(names).toContain('Fireball');
        expect(names.every(n => { const s = spell(n); return !s.duration && wideningBonus(s.area) > 0 && /^[12]$/.test(String(s.castTime)); })).toBe(true);
        // la bacchetta generica accetta più incantesimi (anche con durata)
        expect(wandSpellOptions({ kind: 'magic', rank: 3 }).length).toBeGreaterThan(names.length);
    });
});

describe('Bacchetta nell\'inventario: la riga di lancio, gli usi, l\'azzeramento al riposo', () => {
    it('una Wand of Widening (3°) con Fireball ha la sua riga: rango 3, un lancio al giorno, spesa e riposo', () => {
        const c = withWand(wandItem('Wand of Widening (3rd-Rank Spell)', 'Fireball'));
        const [entry] = getItemGrantedSpellEntries(c);
        expect(entry).toMatchObject({ spellId: spell('Fireball').id, rank: 3, frequency: 'daily', maxCasts: 1, castsLeft: 1, wand: { kind: 'widening', overcharged: false } });
        const spent = spendItemGrantedSpell(c, entry.castItemKey!, entry.spellId);
        expect(getItemGrantedSpellEntries(spent)[0].castsLeft).toBe(0);
        // il riposo lungo la rende di nuovo disponibile e azzera il sovraccarico del giorno (rotta o distrutta resta)
        const over = overchargeWand(spent, entry.castItemKey!).character;
        expect(getItemGrantedSpellEntries(over)[0].wand?.overcharged).toBe(true);
        const rested = resetItemGrantedSpellsOnRest(over);
        expect(getItemGrantedSpellEntries(rested)[0]).toMatchObject({ castsLeft: 1, wand: { overcharged: false } });
    });
    it('senza l\'incantesimo scelto, o rotta, o distrutta: nessuna riga', () => {
        expect(getItemGrantedSpellEntries(withWand(wandItem('Wand of Widening (3rd-Rank Spell)')))).toEqual([]);
        expect(getItemGrantedSpellEntries(withWand(wandItem('Magic Wand (1st-Rank Spell)', 'Fear', { wand: { spellId: spell('Fear').id, broken: true } })))).toEqual([]);
        expect(getItemGrantedSpellEntries(withWand(wandItem('Magic Wand (1st-Rank Spell)', 'Fear', { wand: { spellId: spell('Fear').id, destroyed: true } })))).toEqual([]);
    });
    it('sovraccarico: la seconda volta lancia, poi la prova semplice CD 10 (successo: rotta, fallimento: distrutta); una seconda volta nel giorno la distrugge senza lancio', () => {
        const c = withWand(wandItem('Magic Wand (3rd-Rank Spell)', 'Fireball'));
        const key = getItemGrantedSpellEntries(c)[0].castItemKey!;
        const first = overchargeWand(c, key);
        expect(first.cast).toBe(true);
        expect(recordWandFlatCheck(first.character, key, 'success').equipment[0].wand).toMatchObject({ overcharged: true, broken: true });
        expect(recordWandFlatCheck(first.character, key, 'failure').equipment[0].wand).toMatchObject({ overcharged: true, destroyed: true });
        const second = overchargeWand(first.character, key);
        expect(second.cast).toBe(false);
        expect(second.character.equipment[0].wand).toMatchObject({ destroyed: true });
    });
});

describe('Revisione di #179', () => {
    it('i rituali non si possono mettere in una bacchetta (GM Core: «Cantrips, focus spells, and rituals can\'t be placed in wands»)', () => {
        const rituals = getSpells().filter(s => s.isRitual).map(s => s.id);
        expect(rituals.length).toBeGreaterThan(0);
        for (const kind of ['magic', 'widening'] as const) {
            const offered = wandSpellOptions({ kind, rank: 9 }).map(o => o.id);
            expect(offered.filter(id => rituals.includes(id)), kind).toEqual([]);
        }
    });
    it('sovraccarica → rotta → ripristina → sovraccarica: distrutta e nessun lancio («destroyed even if it had been repaired»)', () => {
        const c = withWand(wandItem('Magic Wand (3rd-Rank Spell)', 'Fireball'));
        const key = getItemGrantedSpellEntries(c)[0].castItemKey!;
        const first = overchargeWand(c, key);
        expect(first.cast).toBe(true);
        expect(first.character.equipment[0].wand).toMatchObject({ overcharged: true, checkPending: true });
        const broken = recordWandFlatCheck(first.character, key, 'success');
        expect(broken.equipment[0].wand).toMatchObject({ broken: true, checkPending: false });
        // «Ripristina»: toglie solo rotta e distrutta; il sovraccarico del giorno resta fino al riposo
        const repaired = restoreWand(broken, key);
        expect(repaired.equipment[0].wand).toMatchObject({ broken: false, destroyed: false, overcharged: true });
        expect(getItemGrantedSpellEntries(repaired)[0].wand).toMatchObject({ overcharged: true, checkPending: false });
        const again = overchargeWand(repaired, key);
        expect(again.cast).toBe(false);
        expect(again.character.equipment[0].wand).toMatchObject({ destroyed: true });
        // il riposo azzera il sovraccarico del giorno
        expect(resetItemGrantedSpellsOnRest(repaired).equipment[0].wand).toMatchObject({ overcharged: false, checkPending: false });
    });
    it('K16: il rango esatto conta (rango 1: `item:rank:1`; gli altri `lte item:rank N` con lo stesso N dello slug)', () => {
        const wand = (n: number) => getGear().find(g => g.name.startsWith(`Wand of Widening (${n}`))!;
        const rule = (n: number, i = 0) => (wand(n).rules as Array<Record<string, unknown>>).filter(r => r.key === 'ItemAlteration' && r.property === 'area-size')[i];
        const slug = (n: number) => wand(n).name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '');
        expect(wideningRuleRead(rule(3), slug(3))).toBe(true);
        expect(wideningRuleRead(rule(3), slug(4))).toBe(false);
        expect(wideningRuleRead(rule(1), slug(2))).toBe(false);
        expect(wideningRuleRead(rule(2), slug(1))).toBe(false);
        expect(wideningRuleRead(rule(5, 1), slug(5))).toBe(true);
        expect(wideningRuleRead(rule(5, 1), slug(6))).toBe(false);
    });
});

describe('Wand of Widening: l\'area si allarga solo per il lancio dalla bacchetta', () => {
    const fireball = spell('Fireball');
    it('la riga mostra l\'area allargata col nome della bacchetta; un lancio da slot resta di 20 ft', () => {
        const c = withWand(wandItem('Wand of Widening (3rd-Rank Spell)', 'Fireball'));
        const t = (k: string) => k;
        const fromWand = renderToStaticMarkup(<>{renderShapedArea(c, fireball, 'en', t, 'item', undefined, 'Wand of Widening (3rd-Rank Spell)')}</>);
        expect(fromWand).toContain('25-foot burst');
        expect(fromWand).toContain('Wand of Widening (3rd-Rank Spell)');
        const fromSlot = renderToStaticMarkup(<>{renderShapedArea(c, fireball, 'en', t, 'class')}</>);
        expect(fromSlot).toContain('20-foot burst');
        expect(fromSlot).not.toContain('25-foot');
        expect(spellAreaWithRules(c, fireball).area).toBe('20-foot burst');
    });
    it('nessuna riga nel pannello situazionale: la bacchetta non ha una spunta, il lancio è l\'attivazione', () => {
        const c = withWand(wandItem('Wand of Widening (3rd-Rank Spell)', 'Fireball'));
        expect(groupsForPanel(collectSituationalEffects(c).groups).map(g => g.toggle)).not.toContain('wand-of-widening');
    });
});

describe('K16: le due regole di ognuna delle 9 bacchette sono lette dal lettore vero, non dal predicato', () => {
    it('ItemAlteration `area-size` di Wand of Widening ×9: coperte; la stessa forma di un\'altra fonte resta non coperta', () => {
        const wands = getGear().filter(g => /^Wand of Widening \(/.test(g.name));
        expect(wands).toHaveLength(9);
        for (const w of wands) {
            const rules = (w.rules as Array<Record<string, unknown>>).filter(r => r.key === 'ItemAlteration' && r.property === 'area-size');
            expect(rules, w.name).toHaveLength(2);
            for (const rule of rules) expect(RULE_DETECTORS.ItemAlteration({ category: 'equipment', item: w.name, id: w.id, key: 'ItemAlteration', index: 0, rule } as never), w.name).toBeNull();
        }
        const stranger = { key: 'ItemAlteration', itemType: 'spell', property: 'area-size', mode: 'add', value: 5, predicate: ['item:rank:1', 'something-else'] };
        expect(RULE_DETECTORS.ItemAlteration({ category: 'equipment', item: 'Wand of Nothing', id: 'x', key: 'ItemAlteration', index: 0, rule: stranger } as never)).toBe('property:area-size');
    });
});
