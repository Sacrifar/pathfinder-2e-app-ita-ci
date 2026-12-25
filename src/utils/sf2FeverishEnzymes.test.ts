/**
 * Feverish Enzymes (Ghoul 6, due azioni): «Strike with your claw or jaws. This attack deals void damage instead of its normal type; on a hit, the target
 * halves any healing it receives until the start of your next turn...». Spunta nel pannello (azione singola: si spende col Colpo) che porta a void il tipo
 * di danno dei Colpi di artiglio (`claw`) e fauci (`jaws`), e promemoria «cure dimezzate» sul Colpo. L'ambito e' per selettore (slug claw / jaws), come in Foundry.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types';
import { ancestries } from '../data';
import { getFeats, getHeritages, getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { collectSituationalEffects } from './situationalEffects';
import { setSituationToggle } from './situationalToggles';
import { getRuleGrantedStrikes, grantedStrikeId } from './grantedUnarmedStrikes';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { getFistWeapon } from './fistStrike';
import { spendSingleUseStrikeToggles } from './strikeTraitSpend';
import { strikeTraitTogglesSpentBy } from './strikeTraitToggles';
import { alterStrike } from './grantedStrikeAlterations';
import { buildSheetFacts, type ActiveRule } from './activeRules';

const TOGGLE = 'feverish-enzymes';
const featEntry = (name: string, slotType: 'class' | 'archetype' = 'class'): CharacterFeat => {
    const f = getFeats().find(x => x.name === name);
    if (!f) throw new Error(`feat ${name} not found`);
    return { featId: f.rawId || f.id, level: Number(f.level) || 1, source: 'class', slotType } as CharacterFeat;
};
const build = (level: number, feats: CharacterFeat[], over: Partial<Character> = {}): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level, feats, ...over } as Character);
const ghoul = (level = 6, over: Partial<Character> = {}) => build(level, [featEntry('Ghoul Dedication'), featEntry('Feverish Enzymes')], over);
const on = (c: Character) => recalculateCharacter(setSituationToggle(c, TOGGLE, true));
const strikes = (c: Character) => getRuleGrantedStrikes(c);
const ghoulStrike = (c: Character, key: 'claw' | 'jaws') => strikes(c).find(w => w.id === grantedStrikeId('ghoul-dedication', key))!;
/** La riga del Colpo come la mostra il pannello armi */
const line = (c: Character, id: string) => {
    const item = getEquippedStrikeItems(c, getWeapons()).find(i => (i as { id?: string }).id === id)!;
    expect(item).toBeDefined();
    return getStrikeLine(c, item, { language: 'en', t: k => k });
};
const group = (c: Character) => collectSituationalEffects(c).groups.find(g => g.toggle === TOGGLE);

describe('Feverish Enzymes: il tipo di danno di artiglio e fauci diventa void con la spunta', () => {
    const c = ghoul();
    it('spunta spenta: artiglio tagliente e fauci perforanti (tipo originale), dalla riga del Colpo', () => {
        expect(line(c, ghoulStrike(c, 'claw').id).damageText).toMatch(/slashing/);
        expect(line(c, ghoulStrike(c, 'jaws').id).damageText).toMatch(/piercing/);
    });
    it('spunta accesa: void su artiglio E fauci', () => {
        const e = on(c);
        expect(ghoulStrike(e, 'claw').damageType).toBe('void');
        expect(ghoulStrike(e, 'jaws').damageType).toBe('void');
        expect(line(e, ghoulStrike(e, 'claw').id).damageText).toMatch(/void/);
        expect(line(e, ghoulStrike(e, 'jaws').id).damageText).toMatch(/void/);
    });
    it('non sugli altri Colpi: pugno, spada, fauci del Goblin Razortooth (slug razortooth-jaws) restano al loro tipo', () => {
        const e = on(c);
        expect(getFistWeapon(e).damageType).toBe('bludgeoning');
        const razor = on(build(6, [featEntry('Ghoul Dedication'), featEntry('Feverish Enzymes')], {
            ancestryId: ancestries.find(a => a.name === 'Goblin')!.id, heritageId: getHeritages().find(h => h.name === 'Razortooth Goblin')!.id,
        }));
        const razorJaws = strikes(razor).find(w => w.id === 'granted-razortooth-goblin-jaws')!;
        expect(razorJaws.damageType).toBe('piercing');
        expect(ghoulStrike(razor, 'jaws').damageType).toBe('void');
    });
    it('una Spada lunga impugnata dal Ghoul con la spunta accesa resta tagliente (dalla riga del Colpo)', () => {
        const sword = getWeapons().find(w => w.name === 'Longsword')!;
        const armed = on(ghoul(6, { equipment: [{ id: sword.id, name: sword.name, bulk: 0, wielded: { hands: 1 } } as never] }));
        // la spunta e' accesa e le fauci del Ghoul sono void: il test non e' vuoto
        expect(ghoulStrike(armed, 'jaws').damageType).toBe('void');
        const item = getEquippedStrikeItems(armed, getWeapons()).find(i => (i as { id?: string }).id === sword.id);
        expect(item).toBeDefined();
        const l = getStrikeLine(armed, item!, { language: 'en', t: k => k });
        expect(l.damageText).toMatch(/slashing/);
        expect(l.damageText).not.toMatch(/void/);
    });
    it('ambito per selettore, come Foundry: ogni Colpo con slug claw o jaws (un Lucertoloide col suo artiglio e l\'artiglio del Ghoul: entrambi void)', () => {
        const liz = on(build(6, [featEntry('Ghoul Dedication'), featEntry('Feverish Enzymes')], { ancestryId: ancestries.find(a => a.name === 'Lizardfolk')!.id }));
        const claws = strikes(liz).filter(w => w.name === 'Claw');
        expect(claws.length).toBe(2);
        expect(claws.every(w => w.damageType === 'void')).toBe(true);
    });
});

describe('Feverish Enzymes: l\'ambito e\' SOLO claw e jaws (altri Colpi di stirpe con slug diverso non cambiano)', () => {
    const typesWith = (anc: string) => {
        const c = on(build(6, [featEntry('Ghoul Dedication'), featEntry('Feverish Enzymes')], { ancestryId: ancestries.find(a => a.name === anc)!.id }));
        return Object.fromEntries(strikes(c).map(w => [w.id.replace('granted-', ''), w.damageType]));
    };
    it('Minotauro: le Corna (slug horns) restano perforanti, artiglio e fauci del Ghoul diventano void', () => {
        expect(typesWith('Minotaur')).toEqual({ 'horns-minotaur-horns': 'piercing', 'ghoul-dedication-claw': 'void', 'ghoul-dedication-jaws': 'void' });
    });
    it('Tengu: il Becco (slug beak) resta perforante', () => {
        const t = typesWith('Tengu');
        expect(t['sharp-beak-beak']).toBe('piercing');
        expect(t['ghoul-dedication-claw']).toBe('void');
    });
    it('Sarangay (corna) e Ratfolk (fauci dell\'ancestry con slug jaws: void, come da selettore)', () => {
        expect(typesWith('Sarangay')['horns-sarangay-horns']).toBe('piercing');
        // i denti dei Ratfolk sono un Colpo `jaws` (slug jaws): il selettore li comprende, come in Foundry
        expect(typesWith('Ratfolk')['sharp-teeth-jaws']).toBe('void');
    });
    it('il pugno non cambia', () => {
        expect(getFistWeapon(on(ghoul())).damageType).toBe('bludgeoning');
    });
});

describe('override.damageType nei DamageDice non cambia il conteggio dei passi di dado (alterStrike, regole sintetiche)', () => {
    const base = build(6, []);
    const facts = buildSheetFacts(base);
    const strike = { ...getFistWeapon(base), name: 'Claw', damage: '1d4', damageType: 'slashing', traits: ['unarmed'] };
    const src = { kind: 'feat' as const, id: 'x', name: 'X', slug: 'x' };
    const dd = (override: Record<string, unknown>): ActiveRule => ({ rule: { key: 'DamageDice', selector: ['claw-damage', 'jaws-damage'], override }, source: src, selections: {} });
    const ia = (mode: string): ActiveRule => ({ rule: { key: 'ItemAlteration', itemType: 'weapon', mode, property: 'damage-dice-faces', predicate: ['item:slug:claw'] }, source: src, selections: {} });
    const alter = (rules: ActiveRule[]) => alterStrike(strike as never, 'claw', new Set(), rules, facts);
    it('solo il tipo di danno: il dado non cambia', () => {
        const a = alter([dd({ damageType: 'void' })]);
        expect([a.damage, a.damageType]).toEqual(['1d4', 'void']);
    });
    it('con un upgrade di DamageDice: UN solo passo (d6) e il tipo cambia; la regola del tipo non e\' un secondo upgrade', () => {
        const a = alter([dd({ damageType: 'void' }), dd({ upgrade: true })]);
        expect([a.damage, a.damageType]).toEqual(['1d6', 'void']);
    });
    it('con l\'aumento dell\'oggetto: d6 (una volta) e il tipo cambia; non toglie ne\' aggiunge passi', () => {
        const a = alter([ia('upgrade'), dd({ damageType: 'void' }), dd({ upgrade: true })]);
        expect([a.damage, a.damageType]).toEqual(['1d6', 'void']);
    });
    it('un override con dado E tipo applica entrambi; un selettore diverso non tocca questo Colpo', () => {
        const both = alter([dd({ damageType: 'void', dieSize: 'd8' })]);
        expect([both.damage, both.damageType]).toEqual(['1d8', 'void']);
        const other: ActiveRule = { rule: { key: 'DamageDice', selector: 'horns-damage', override: { damageType: 'void' } }, source: src, selections: {} };
        expect(alter([other]).damageType).toBe('slashing');
    });
});

describe('Feverish Enzymes: pannello, livello, archetipo, uso singolo', () => {
    it('la spunta e\' nel pannello (spenta), con la Ghoul Dedication e il talento al livello 6', () => {
        const g = group(ghoul())!;
        expect(g).toBeDefined();
        expect(g.on).toBe(false);
        expect(g.effects).toHaveLength(1);
        expect(group(on(ghoul()))!.on).toBe(true);
    });
    it('sopra il livello del talento (livello 5): nessuna spunta e nessun effetto, anche se il toggle e\' rimasto nei dati', () => {
        const low = ghoul(5);
        expect(group(low)).toBeUndefined();
        const stale = { ...low, activeToggles: [TOGGLE] } as Character;
        expect(strikes(stale).find(w => w.id === grantedStrikeId('ghoul-dedication', 'claw'))!.damageType).toBe('slashing');
    });
    it('archetipo gratuito spento: Feverish Enzymes in uno slot d\'archetipo spento non esiste e non agisce (la Ghoul Dedication, in uno slot di classe, e\' attiva)', () => {
        const feats = [featEntry('Ghoul Dedication', 'class'), featEntry('Feverish Enzymes', 'archetype')];
        const variant = (freeArchetype: boolean) => ({ variantRules: { ...createEmptyCharacter().variantRules, freeArchetype } });
        const off = build(6, feats, variant(false));
        expect(ghoulStrike(off, 'claw')).toBeDefined(); // la Dedication c'e': il test non passa per forza
        expect(group(off)).toBeUndefined();
        const stale = { ...off, activeToggles: [TOGGLE] } as Character;
        expect(ghoulStrike(stale, 'claw').damageType).toBe('slashing');
        const enabled = build(6, feats, variant(true));
        expect(group(enabled)).toBeDefined();
        expect(ghoulStrike(on(enabled), 'claw').damageType).toBe('void');
    });
    it('senza la Ghoul Dedication non ci sono ne\' artigli ne\' fauci da cambiare: nell\'elenco dei Colpi del pannello (anche con la spunta accesa) c\'e\' solo il pugno', () => {
        const none = on(build(6, [featEntry('Feverish Enzymes')]));
        const ids = getEquippedStrikeItems(none, getWeapons()).map(i => (i as { id?: string }).id);
        expect(ids.some(id => String(id).startsWith('granted-'))).toBe(false);
        expect(ids).toContain(getFistWeapon(none).id);
        expect(getFistWeapon(none).damageType).toBe('bludgeoning');
    });
    it('azione singola: il Colpo di artiglio o fauci spende la spunta, il pugno no; dopo la spesa il tipo torna a quello originale', () => {
        const e = on(ghoul());
        const claw = ghoulStrike(e, 'claw');
        expect(strikeTraitTogglesSpentBy(e, claw)).toEqual([TOGGLE]);
        expect(strikeTraitTogglesSpentBy(e, ghoulStrike(e, 'jaws'))).toEqual([TOGGLE]);
        expect(strikeTraitTogglesSpentBy(e, getFistWeapon(e))).toEqual([]);
        expect(spendSingleUseStrikeToggles(e, getFistWeapon(e))).toBeNull();
        const spent = spendSingleUseStrikeToggles(e, claw)!;
        expect(spent.activeToggles ?? []).not.toContain(TOGGLE);
        expect(ghoulStrike(spent, 'claw').damageType).toBe('slashing');
        expect(group(spent)!.on).toBe(false);
    });
});

describe('Feverish Enzymes: la spesa vale anche per l\'artiglio del Lucertoloide (slug claw)', () => {
    const liz = () => on(build(6, [featEntry('Ghoul Dedication'), featEntry('Feverish Enzymes')], { ancestryId: ancestries.find(a => a.name === 'Lizardfolk')!.id }));
    it('dopo il Colpo con l\'artiglio del Lucertoloide la spunta si spegne e tutti gli artigli tornano taglienti; il pugno non la spende', () => {
        const e = liz();
        const own = strikes(e).find(w => w.id === 'granted-claws-claw')!;
        expect(own).toBeDefined();
        expect(own.damageType).toBe('void');
        expect(strikeTraitTogglesSpentBy(e, own)).toEqual([TOGGLE]);
        expect(strikeTraitTogglesSpentBy(e, getFistWeapon(e))).toEqual([]);
        const spent = spendSingleUseStrikeToggles(e, own)!;
        expect(spent).not.toBeNull();
        expect(spent.activeToggles ?? []).not.toContain(TOGGLE);
        expect(strikes(spent).filter(w => w.name === 'Claw').map(w => w.damageType)).toEqual(['slashing', 'slashing']);
        expect(group(spent)!.on).toBe(false);
    });
});

describe('Feverish Enzymes: promemoria «cure dimezzate» sul Colpo (solo con la spunta accesa)', () => {
    const ticks = (c: Character, key: 'claw' | 'jaws') => getWeaponOptionalModifiers(c, ghoulStrike(c, key), undefined, undefined, `test:${key}`).filter(m => m.id.includes('strike-feverish-enzymes'));
    it('compare su artiglio e fauci con la spunta accesa: cure dimezzate fino all\'inizio del tuo turno, Interagire due volte per toglierlo, sazieta\' = 1 minuto; non nel totale', () => {
        const e = on(ghoul());
        for (const key of ['claw', 'jaws'] as const) {
            const [m] = ticks(e, key);
            expect(m).toBeDefined();
            expect([m.bonus, m.dice]).toEqual([0, undefined]);
            expect(m.degreeNote).toMatch(/halves any healing/);
            expect(m.degreeNote).toMatch(/start of your next turn/);
            expect(m.degreeNote).toMatch(/two Interact actions/);
            expect(m.degreeNote).toMatch(/satiated/);
            expect(m.degreeNote).toMatch(/1 minute/);
            expect(m.degreeNoteIt).toMatch(/dimezz/);
            expect(m.degreeNoteIt).toMatch(/sazi/);
            expect(m.sourceIt).toBe('Enzimi Febbrili');
        }
    });
    it('non con la spunta spenta, ne\' sul pugno', () => {
        expect(ticks(ghoul(), 'claw')).toEqual([]);
        const e = on(ghoul());
        expect(getWeaponOptionalModifiers(e, getFistWeapon(e), undefined, undefined, 'test:fist').some(m => m.id.includes('strike-feverish-enzymes'))).toBe(false);
    });
});
