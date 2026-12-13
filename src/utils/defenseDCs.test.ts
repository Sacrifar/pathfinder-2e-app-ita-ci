/**
 * CD difensive pubblicate al GM (defenseDCs.ts + getSessionCharacterStats): numeri con i soli bonus `*-dc` sempre attivi, CD di abilità solo se
 * toccate, note descrittive per i condizionali (mai nei numeri).
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, EquippedItem } from '../types';
import { ancestries, classes } from '../data';
import { getArmor, getGear, getHeritages } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { calculateSavingThrow } from './pf2e-math';
import { calculateSkills } from './sheetStats';
import { getSheetContext } from './printSheet';
import { RULE_DETECTORS } from '../audit/ruleCoverage';
import { getPublishedDefenseDCs, DEFENSE_DC_KEYS } from './defenseDCs';
import { DEFENSE_DC_SELECTORS } from './recalcModifiers';
import { dcNoteText } from './defenseDCNoteText';
import { getSessionCharacterStats } from '../services/gmSessionCharacter';
import { memberPerceptionDc } from '../services/gmStealthDetection';

const fighter = classes.find(c => c.name === 'Fighter')!;
const base = (extra: Partial<Character> = {}): Character =>
    ({ ...createEmptyCharacter(), classId: fighter.id, level: 10, ...extra } as Character);
const gear = (name: string): EquippedItem => {
    const g = getGear().find(x => x.name === name);
    if (!g) throw new Error(`gear not found: ${name}`);
    return { id: g.id, name: g.name, bulk: 0, worn: true, invested: true };
};
const published = (c: Character) => getSessionCharacterStats(recalculateCharacter(c));
/** Athletics as the sheet shows it (same condition and armor penalties as the layout: printSheet.getSheetContext), the independent oracle of the DC */
const sheetAthletics = (c: Character) => {
    const ctx = getSheetContext(c);
    return calculateSkills(c, ctx.conditionPenalties, ctx.armorPenaltyInfo).find(s => s.id === 'athletics')!.modifier;
};
const leather = getArmor().find(a => a.name === 'Leather Armor') ?? getArmor()[0];
const withResilient = (resilientRune: number, extra: Partial<Character> = {}, gearItems: EquippedItem[] = []): Character =>
    base({
        equippedArmor: leather.id,
        equipment: [{ id: leather.id, name: leather.name, bulk: 0, worn: true, runes: { resilientRune } } as EquippedItem, ...gearItems],
        ...extra,
    });

describe('CD difensive pubblicate al GM', () => {
    it('i selettori letti dall\'helper sono quelli del recalculator', () => {
        expect(DEFENSE_DC_KEYS.map(k => `${k}-dc`).sort()).toEqual([...DEFENSE_DC_SELECTORS].sort());
    });

    it('senza regole *-dc: 10 + TS, e nessun campo opzionale (documento invariato per i client vecchi)', () => {
        const c = recalculateCharacter(base());
        const stats = getSessionCharacterStats(c);
        expect(stats.fortitudeDC).toBe(10 + calculateSavingThrow(c, 'fortitude'));
        expect(stats.reflexDC).toBe(10 + calculateSavingThrow(c, 'reflex'));
        expect(stats.willDC).toBe(10 + calculateSavingThrow(c, 'will'));
        expect('perceptionDC' in stats).toBe(false);
        expect('skillDCs' in stats).toBe(false);
        expect('dcNotes' in stats).toBe(false);
    });

    it('Mantis Plate: CD di Atletica = 10 + Atletica + 2 (numero esatto), le altre CD invariate', () => {
        const mantis = getArmor().find(a => a.name === 'Mantis Plate')!;
        expect(mantis).toBeTruthy();
        const c = base({
            equippedArmor: mantis.id,
            equipment: [{ id: mantis.id, name: mantis.name, bulk: 0, worn: true, invested: true } as EquippedItem],
        });
        const worn = recalculateCharacter(c);
        const stats = published(c);
        // Player Core, "Armor and Skills": the armor's check penalty applies to Strength/Dexterity skill checks AND skill DCs: the DC follows the number the sheet shows
        expect(getSheetContext(worn).armorPenaltyInfo.checkPenalty).toBeLessThan(0); // not vacuous: the armor does cost something here
        expect(stats.skillDCs).toEqual({ athletics: 10 + sheetAthletics(worn) + 2 });
        expect(stats.skillDCs && 'deception' in stats.skillDCs).toBe(false);
        // the armor's own bonuses stay in the saves; the `*-dc` rule adds nothing to them
        expect(stats.fortitudeDC).toBe(10 + calculateSavingThrow(worn, 'fortitude'));
        expect(stats.reflexDC).toBe(10 + calculateSavingThrow(worn, 'reflex'));
        expect(stats.dcNotes).toBeUndefined();
    });

    it('Mantis Plate con requisito di Forza non soddisfatto: la CD tiene la penalità, e il GM riceve la CD senza penalità per le azioni con tratto attacco (Fuggire)', () => {
        const mantis = getArmor().find(a => a.name === 'Mantis Plate')!;
        const wear = (str: number) => base({
            abilityScores: { ...createEmptyCharacter().abilityScores, str },
            equippedArmor: mantis.id,
            equipment: [{ id: mantis.id, name: mantis.name, bulk: 0, worn: true, invested: true } as EquippedItem],
        });
        const weak = published(wear(10));
        const worn = recalculateCharacter(wear(10));
        const penalty = getSheetContext(worn).armorPenaltyInfo.checkPenalty;
        expect(penalty).toBeLessThan(0);
        expect(weak.skillDCs!.athletics).toBe(10 + sheetAthletics(worn) + 2);
        expect(weak.skillDCsNoArmor).toEqual({ athletics: weak.skillDCs!.athletics! - penalty });
        // no armor penalty at all (no armor worn, only an always-on Athletics DC rule): nothing more to tell
        const plain = recalculateCharacter(base());
        const bare = { ...plain, buffs: [...(plain.buffs ?? []), { id: 't', name: 't', bonus: 2, type: 'item', selector: 'athletics-dc' }] } as Character;
        const bareStats = getPublishedDefenseDCs(bare);
        expect(bareStats.skillDCs).toBeDefined();
        expect(bareStats.skillDCsNoArmor).toBeUndefined();
    });

    it('il nome italiano della fonte vale anche per le eredità (Stoutheart Centaur)', () => {
        const centaur = ancestries.find(a => a.name === 'Centaur')!;
        const heritageId = getHeritages().find(h => h.name === 'Stoutheart Centaur')!.id;
        const stats = published(base({ ancestryId: centaur.id, heritageId }));
        const note = stats.dcNotes!.find(n => n.source === 'Stoutheart Centaur')!;
        expect(note).toMatchObject({ dc: 'reflex', bonus: 1, sourceIt: 'Centauro Cuore Saldo' });
        expect(note.when).toEqual(['action:trip']);
    });

    it('runa di resilienza +1 e un bonus di oggetto +1 su fortitude-dc sempre attivo non si sommano', () => {
        const noRune = recalculateCharacter(withResilient(0));
        const rune = recalculateCharacter(withResilient(1));
        const item = { id: 't', name: 'x', bonus: 1, type: 'item', selector: 'fortitude-dc' };
        const runeWithItem = { ...rune, buffs: [...(rune.buffs ?? []), item] } as Character;
        const noRuneWithItem = { ...noRune, buffs: [...(noRune.buffs ?? []), item] } as Character;
        const base0 = getPublishedDefenseDCs(noRune).fortitudeDC;
        expect(getPublishedDefenseDCs(rune).fortitudeDC).toBe(base0 + 1);
        expect(getPublishedDefenseDCs(runeWithItem).fortitudeDC).toBe(base0 + 1);
        expect(getPublishedDefenseDCs(noRuneWithItem).fortitudeDC).toBe(base0 + 1);
        // un bonus di un altro tipo si somma
        const circ = { ...rune, buffs: [...(rune.buffs ?? []), { ...item, type: 'circumstance' }] } as Character;
        expect(getPublishedDefenseDCs(circ).fortitudeDC).toBe(base0 + 2);
    });

    it('perception-dc sempre attivo: CD di Percezione pubblicata; il GM la usa al posto di 10 + Percezione', () => {
        const c = recalculateCharacter(base());
        const withBuff = { ...c, buffs: [...(c.buffs ?? []), { id: 't', name: 'Observant', bonus: 1, type: 'circumstance', selector: 'perception-dc' }] } as Character;
        const stats = getSessionCharacterStats(withBuff);
        expect(stats.perceptionDC).toBe(10 + stats.perception + 1);
        expect(memberPerceptionDc(stats)).toBe(stats.perception + 11);
        expect(memberPerceptionDc({ perception: 5 })).toBe(15);
        expect(memberPerceptionDc(undefined)).toBeUndefined();
    });

    it('Root Boots (condizionale): la nota c\'è senza toggle e con un toggle vecchio acceso, stessa nota, nessun numero cambiato', () => {
        const plain = recalculateCharacter(base({ equipment: [gear('Root Boots')] }));
        const noToggle = published(base({ equipment: [gear('Root Boots')] }));
        const staleToggle = published(base({ equipment: [gear('Root Boots')], activeToggles: ['root-boots-grip-ground'] }));
        for (const stats of [noToggle, staleToggle]) {
            expect(stats.fortitudeDC).toBe(10 + calculateSavingThrow(plain, 'fortitude'));
            expect(stats.reflexDC).toBe(10 + calculateSavingThrow(plain, 'reflex'));
            expect(stats.skillDCs).toBeUndefined();
            const note = stats.dcNotes!.find(n => n.dc === 'fortitude')!;
            expect(note.bonus).toBe(4);
            expect(note.when).toEqual(expect.arrayContaining(['action:shove', 'action:reposition', 'action:pull', 'forced-movement']));
            expect(note.activation).toBe('grip-ground');
            expect(note.sourceIt).toBe('Stivali di Radici');
        }
        expect(staleToggle.dcNotes).toEqual(noToggle.dcNotes);
        const labels: Record<string, string> = { 'gm.fortitudeDc': 'CD Tempra', 'gm.dcNoteAgainst': 'contro', 'gm.dcNoteAfter': 'dopo', 'gm.dcActivation.grip-ground': 'Mettere Radici', 'gm.dcWhen.action:shove': 'Spingere', 'gm.dcWhen.action:pull': 'Tirare' };
        const t = (k: string) => labels[k] ?? k;
        const note = noToggle.dcNotes!.find(n => n.dc === 'fortitude')!;
        expect(dcNoteText({ ...note, when: ['action:shove', 'action:pull'] }, t, 'it')).toBe('CD Tempra +4 contro Spingere, Tirare dopo Mettere Radici (Stivali di Radici)');
        expect(dcNoteText({ ...note, when: ['action:shove'] }, t, 'en')).toContain('(Root Boots)');
        // a malformed document (another client) never breaks the GM's view
        expect(() => dcNoteText({ dc: 'will', bonus: 2, when: undefined as never, source: 'x' }, t)).not.toThrow();
    });

    it('Golden Greaves (condizionali senza spunta): note su Tempra e Riflessi, numeri invariati', () => {
        const plain = recalculateCharacter(base());
        const stats = published(base({ equipment: [gear('Golden Greaves')] }));
        expect(stats.fortitudeDC).toBe(10 + calculateSavingThrow(plain, 'fortitude'));
        expect(stats.reflexDC).toBe(10 + calculateSavingThrow(plain, 'reflex'));
        expect(stats.dcNotes?.map(n => `${n.dc}:${n.bonus}:${n.when.join('|')}`)).toEqual(['fortitude:1:forced-movement', 'reflex:1:inflicts:prone']);
    });

    it('la nota dice solo il guadagno: resilienza +1 e Golden Greaves +1 oggetto → nessuna nota; resilienza +2 e Root Boots +4 → +2', () => {
        const greaves = published(withResilient(1, {}, [gear('Golden Greaves')]));
        expect(greaves.dcNotes).toBeUndefined();
        const boots = published(withResilient(2, {}, [gear('Root Boots')]));
        expect(boots.dcNotes!.find(n => n.dc === 'fortitude')!.bonus).toBe(2);
        // without the rune the full +4 is told
        expect(published(withResilient(0, {}, [gear('Root Boots')])).dcNotes!.find(n => n.dc === 'fortitude')!.bonus).toBe(4);
    });

    it('l\'audit K16 e l\'helper vanno d\'accordo: un selettore *-dc è «coperto» solo se un buff sempre attivo cambia davvero il documento pubblicato', () => {
        const c = recalculateCharacter(base());
        const plain = getPublishedDefenseDCs(c);
        const changes = (selector: string) => {
            const withBuff = { ...c, buffs: [...(c.buffs ?? []), { id: 't', name: 't', bonus: 1, type: 'circumstance', selector }] } as Character;
            const out = getPublishedDefenseDCs(withBuff);
            return out.fortitudeDC !== plain.fortitudeDC || out.reflexDC !== plain.reflexDC || out.willDC !== plain.willDC || !!out.perceptionDC || !!out.skillDCs;
        };
        for (const s of ['fortitude-dc', 'reflex-dc', 'will-dc', 'perception-dc', 'athletics-dc', 'deception-dc', 'inline-dc', 'spell-dc']) {
            const covered = RULE_DETECTORS.FlatModifier({ category: 'feats', item: 'x', id: 'x', key: 'FlatModifier', index: 0, rule: { key: 'FlatModifier', selector: s } }) === null;
            // `spell-dc` is covered too, but by the spell DC of the spellcasting panel, not by this helper
            if (s === 'spell-dc') continue;
            expect(covered, s).toBe(changes(s));
        }
    });

    it('i campi pubblicati non contengono undefined (Firestore li rifiuta)', () => {
        const stats = published(base({ equipment: [gear('Golden Greaves')] }));
        expect(JSON.parse(JSON.stringify(stats))).toEqual(stats);
    });
});
