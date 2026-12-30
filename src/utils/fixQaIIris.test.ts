/**
 * Fix QA giro I, riga 4 (Iris of the Sky, «Sear the Sky»): l'interruttore `solar-flame` deve potersi accendere dal pannello situazionale
 * e, acceso, fare TUTTO insieme: danno del Colpo di fuoco, +1d6 fuoco, 1d6 fuoco persistente; spento, niente di tutto questo.
 * «Frequency once per minute»: nessuna durata da seguire, la frequenza resta nel testo dell'oggetto (come Bolt of War, ma senza la spesa al Colpo:
 * «Make a Strike ... All damage from this Strike»; l'attivazione e' un solo Colpo, lo spegnimento dopo il Colpo e' del giocatore).
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types';
import { getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { getEffectiveToggles, setSituationToggle } from './situationalToggles';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { persistentStrikeButtons } from './persistentStrikeRolls';
import { spendSingleUseStrikeToggles } from './strikeTraitSpend';
import { getFistWeapon } from './fistStrike';
import { applyEncounterEndEffects, tickTurnEffects } from './turnEffects';
import { endEncounterStatesOnRest } from './longRest';
import { getClassFeatureStrikeDamage } from './classFeatureStrikes';
import { collectSituationalEffects, groupsForPanel } from './situationalEffects';

const equip = (name: string, classId = 'Fighter', level = 12): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: getClassIdByName(classId)!, level,
    equipment: [{ id: getWeapons().find(w => w.name === name)!.id, name, quantity: 1, bulk: 1, wielded: { hands: 2 } } as never],
} as Character);
const iris = (): Character => equip('Iris of the Sky', 'Gunslinger');
const on = (c: Character) => recalculateCharacter(setSituationToggle(c, 'solar-flame', true));
const item = (c: Character) => getEquippedStrikeItems(c, getWeapons()).find(i => (i as { id?: string }).id !== 'fist')!;
const mods = (c: Character) => getWeaponOptionalModifiers(c, (item(c) as unknown as { weaponData: Parameters<typeof getWeaponOptionalModifiers>[1] }).weaponData, undefined, undefined, 'k');
const rows = (c: Character) => groupsForPanel(collectSituationalEffects(c).groups);
const dump = (c: Character) => JSON.stringify({
    line: getStrikeLine(c, item(c), { language: 'en', t: k => k }).damageText,
    mods: mods(c).map(m => ({ n: m.name, d: m.dice, t: m.diceType, p: m.persistentDice, c: m.conditions })),
    buttons: persistentStrikeButtons(mods(c)).map(b => [b.kind, b.formula, b.damageType, b.conditions]),
    rows: rows(c).map(g => g.toggle),
});

describe('Iris of the Sky, Sear the Sky: un solo interruttore nel pannello che accende fuoco, +1d6 e persistente', () => {
    it('la riga del pannello esiste, con il nome dell\'attivazione', () => {
        expect(rows(iris()).map(g => g.toggle), dump(iris())).toContain('solar-flame');
    });
    it('spento: niente +1d6 fuoco, niente persistente, nessun pulsante, danno perforante', () => {
        const c = iris();
        expect(mods(c).filter(m => m.diceType === 'fire' || m.persistentDice), dump(c)).toEqual([]);
        expect(persistentStrikeButtons(mods(c)), dump(c)).toEqual([]);
        expect(getStrikeLine(c, item(c), { language: 'en', t: k => k }).damageText).not.toMatch(/fire/);
    });
    it('acceso: danno di fuoco, +1d6 fuoco e persistente 1d6 fuoco senza condizioni da confermare, ognuno una sola volta', () => {
        const c = on(iris());
        const m = mods(c);
        expect(getStrikeLine(c, item(c), { language: 'en', t: k => k }).damageText, dump(c)).not.toMatch(/piercing/);
        expect(m.filter(x => x.dice === '1d6' && x.diceType === 'fire' && !(x.conditions?.length)), dump(c)).toHaveLength(1);
        // la riga accesa e' la conferma: il Colpo arma da solo il +1d6 (nessuna spunta da mettere a mano)
        expect(m.find(x => x.dice === '1d6' && x.diceType === 'fire')).toMatchObject({ armOnAttack: true });
        const b = persistentStrikeButtons(m);
        expect(b.map(x => [x.kind, x.formula, x.damageType, x.conditions]), dump(c)).toEqual([['base', '1d6', 'fire', []], ['critical', '1d6', 'fire', []], ['triple', '1d6', 'fire', []]]);
        // nessun doppione: la riga del pannello e' solo l'interruttore, il +1d6 e' il pezzo del Colpo (non un secondo dado da applicare)
        expect(rows(c).find(g => g.toggle === 'solar-flame')!.effects, dump(c)).toEqual([]);
        expect(rows(c).find(g => g.toggle === 'solar-flame')!.on).toBe(true);
    });
});

describe('Iris of the Sky: «Make a Strike ... Frequency once per minute» e\' un Colpo solo (come Bolt of War)', () => {
    it('il Colpo con l\'Iride spegne l\'interruttore (fuoco, +1d6 e persistente tornano spenti); un altro Colpo non lo spende', () => {
        const c = on(iris());
        const w = (item(c) as unknown as { weaponData: Parameters<typeof spendSingleUseStrikeToggles>[1] }).weaponData;
        const spent = spendSingleUseStrikeToggles(c, w);
        expect(spent, dump(c)).not.toBeNull();
        expect(getStrikeLine(spent!, item(spent!), { language: 'en', t: k => k }).damageText).not.toMatch(/fire/);
        expect(persistentStrikeButtons(mods(spent!))).toEqual([]);
        expect(spendSingleUseStrikeToggles(c, getFistWeapon(c) as never)).toBeNull();
        expect(spendSingleUseStrikeToggles(iris(), w)).toBeNull();
    });
});

describe('Attivazioni di un solo Colpo di altre armi: il Colpo con l\'arma spegne l\'interruttore (non si sommano ai Colpi dopo)', () => {
    const CASES: Array<[string, string]> = [
        ['Piston Gauntlets', 'piston-gauntlet'], ['Hydra Head Club', 'reactive-snap'], ['Blood-Drinker Blade', 'drink-life'], ['Blood-Drinker Blade (Greater)', 'drink-life'],
        ['Carver-cutter', 'chop-down'], ['Carver-cutter (Greater)', 'chop-down'], ['Carver-cutter (Major)', 'chop-down'], ['Carver-cutter (True)', 'chop-down'],
        ['Duchy Defender', 'alkenstar-criminal'], ['Retribution Axe', 'retribution-axe'],
    ];
    it.each(CASES)('%s: «%s» acceso si spegne col Colpo di quell\'arma, non col Pugno, e da spento non c\'e\' nulla da spendere', (name, atom) => {
        const c = recalculateCharacter(setSituationToggle(equip(name), atom, true));
        expect(getEffectiveToggles(c).has(atom)).toBe(true);
        const w = (item(c) as unknown as { weaponData: Parameters<typeof spendSingleUseStrikeToggles>[1] }).weaponData;
        const spent = spendSingleUseStrikeToggles(c, w);
        expect(spent, name).not.toBeNull();
        expect(getEffectiveToggles(spent!).has(atom)).toBe(false);
        expect(spendSingleUseStrikeToggles(c, getFistWeapon(c) as never)).toBeNull();
        expect(spendSingleUseStrikeToggles(equip(name), w)).toBeNull();
    });
});

describe('«Until the end of your turn» (Glacier Hammer, Smoking Sword, Storm Hammer): l\'interruttore si spegne a fine turno', () => {
    it.each([['Glacier Hammer', 'grow-icicles'], ['Smoking Sword', 'stoke-flames'], ['Storm Hammer', 'electrify']])('%s: «%s» acceso si spegne col fine turno (tickTurnEffects), spento resta com\'e\'', (name, atom) => {
        const c = recalculateCharacter(setSituationToggle(equip(name), atom, true));
        expect(getEffectiveToggles(c).has(atom)).toBe(true);
        expect(getEffectiveToggles(tickTurnEffects(c)).has(atom)).toBe(false);
        expect(getEffectiveToggles(tickTurnEffects(equip(name))).has(atom)).toBe(false);
    });
    it('un interruttore che dura oltre il turno (Fire Poi acceso) resta acceso', () => {
        const c = recalculateCharacter(setSituationToggle(equip('Fire Poi'), 'lit-fire-poi', true));
        expect(getEffectiveToggles(tickTurnEffects(c)).has('lit-fire-poi')).toBe(true);
    });
});

describe('«Invece di solo 1» (Glacier Hammer, Smoking Sword, Storm Hammer, Golden Blade of Mzali): il pezzo `not: X` si risolve con l\'interruttore X', () => {
    const pieces = (c: Character) => mods(c).map(m => ({ d: m.dice, b: m.bonus, t: m.diceType ?? m.damageType, c: m.conditions }));
    it.each([['Glacier Hammer', 'grow-icicles', 'cold'], ['Smoking Sword', 'stoke-flames', 'fire'], ['Storm Hammer', 'electrify', 'electricity']])('%s: spento 1 %s e\' nel danno del Colpo (nessuna conferma); acceso solo 1d6 in finestra, niente +1', (name, atom, type) => {
        const off = equip(name);
        const p0 = pieces(off);
        expect(p0.every(p => !(p.c ?? []).some(x => x.includes(atom))) && !p0.some(p => p.b === 1), JSON.stringify(p0)).toBe(true);
        expect(getStrikeLine(off, item(off), { language: 'en', t: k => k }).damageText).toMatch(new RegExp(`1 ${type}`));
        const on = recalculateCharacter(setSituationToggle(off, atom, true));
        const p1 = pieces(on);
        // l'1d6 e' nel danno del Colpo (interruttore di stato), non una spunta; il «+1» non c'e' piu'
        expect(getStrikeLine(on, item(on), { language: 'en', t: k => k }).damageText).toContain(`+1d6 ${type}`);
        expect(p1.some(p => p.d === '1d6' && p.t === type), JSON.stringify(p1)).toBe(false);
        expect(p1.some(p => p.b === 1), JSON.stringify(p1)).toBe(false);
        expect(getStrikeLine(on, item(on), { language: 'en', t: k => k }).damageText).not.toMatch(new RegExp(`\\+1 ${type}`));
    });
    it('Golden Blade of Mzali: senza la forma elementale l\'1d6 fuoco e\' nel danno del Colpo; con la forma elementale no', () => {
        const off = equip('Golden Blade of Mzali');
        const text = (c: Character) => getStrikeLine(c, item(c), { language: 'en', t: k => k }).damageText;
        expect(text(off), text(off)).toContain('+1d6 fire');
        expect(pieces(off).some(p => p.d === '1d6' && p.t === 'fire'), JSON.stringify(pieces(off))).toBe(false);
        const on = recalculateCharacter(setSituationToggle(off, 'used-elemental-form', true));
        expect(text(on)).not.toContain('+1d6 fire');
        const afterFight = recalculateCharacter(applyEncounterEndEffects(on));
        expect(text(afterFight)).not.toContain('+1d6 fire');
        const rested = recalculateCharacter(endEncounterStatesOnRest(afterFight));
        expect(text(rested)).toContain('+1d6 fire');
        expect(persistentStrikeButtons(mods(rested)).map(b => b.formula + ' ' + b.damageType)).toEqual(['1d8 fire', '1d8 bleed']);
    });
    it('Arco Spiccateste: la spunta manuale della guarigione in combattimento scade al riposo', () => {
        const toggle = 'splithead-bow-healing';
        const bow = equip('Splithead Bow');
        const active = applyEncounterEndEffects(setSituationToggle(bow, toggle, true));
        expect(getEffectiveToggles(active).has(toggle)).toBe(true);
        expect(getEffectiveToggles(endEncounterStatesOnRest(active))).toEqual(getEffectiveToggles(bow));
    });
});

describe('Bonus piatto dell\'arma dietro il suo interruttore: entra nel danno del Colpo (la riga accesa e\' la conferma), non e\' una spunta', () => {
    const flat = (c: Character) => Number(/^\d+d\d+(?:\+(\d+))?/.exec(getStrikeLine(c, item(c), { language: 'en', t: k => k }).damageText)?.[1] ?? 0);
    const text = (c: Character) => getStrikeLine(c, item(c), { language: 'en', t: k => k }).damageText;
    it('Retribution Axe: acceso +2 nel danno del Colpo e nessun secondo +2 nella finestra dei dadi; spento niente', () => {
        const off = equip('Retribution Axe');
        const on = recalculateCharacter(setSituationToggle(off, 'retribution-axe', true));
        expect(flat(on) - flat(off), `${text(off)} -> ${text(on)}`).toBe(2);
        expect(mods(on).filter(m => m.bonus === 2), JSON.stringify(mods(on))).toEqual([]);
    });
    it('Retribution Axe: il +2 resta di tipo «circostanza» (regola del massimo con gli altri bonus di circostanza), non danno extra senza tipo', () => {
        const off = equip('Retribution Axe');
        const on = recalculateCharacter(setSituationToggle(off, 'retribution-axe', true));
        const weapon = getWeapons().find(w => w.name === 'Retribution Axe')!;
        const strike = { id: weapon.id, name: weapon.name, traits: weapon.traits ?? [], range: null } as Parameters<typeof getClassFeatureStrikeDamage>[1];
        expect(getClassFeatureStrikeDamage(on, strike).flat, JSON.stringify(getClassFeatureStrikeDamage(on, strike).flat)).toEqual(expect.arrayContaining([expect.objectContaining({ value: 2, bonusType: 'circumstance' })]));
        expect(getClassFeatureStrikeDamage(off, strike).flat.some(f => f.value === 2)).toBe(false);
        expect(((item(on) as { ruleExtraDamage?: unknown[] }).ruleExtraDamage ?? []).length).toBe(0);
    });
    it('Glacier Hammer: spento 1 freddo nel danno; acceso (solo 1d6 in finestra) niente +1 nel danno', () => {
        const off = equip('Glacier Hammer');
        const on = recalculateCharacter(setSituationToggle(off, 'grow-icicles', true));
        expect(text(off), text(off)).toMatch(/\+1 cold|1 cold/);
        expect(text(on), text(on)).not.toMatch(/1 cold/);
    });
    it('Chimera Flail, testa di capra: «stride-half» e «not charging-horns-used» si risolvono con gli interruttori propri', () => {
        const base = equip('Chimera Flail');
        const goat = (extra: string[]) => extra.reduce((c, a) => recalculateCharacter(setSituationToggle(c, a, true)), recalculateCharacter({ ...base, equipment: [{ ...base.equipment[0], ruleChoices: { 'chimeraFlail:head': 'goat' } }] } as Character));
        const free = (c: Character) => mods(c).filter(m => m.dice && !(m.conditions ?? []).length);
        expect(free(goat([])), JSON.stringify(mods(goat([])))).toEqual([]);
        expect(free(goat(['chimera-flail:stride-half'])).length, JSON.stringify(mods(goat(['chimera-flail:stride-half'])))).toBeGreaterThan(0);
        expect(free(goat(['chimera-flail:stride-half', 'chimera-flail:charging-horns-used'])), JSON.stringify(mods(goat(['chimera-flail:stride-half', 'chimera-flail:charging-horns-used'])))).toEqual([]);
    });
});

describe('Interruttori di stato (non a uso singolo): il dado entra nel danno di OGNI Colpo finché la riga è accesa, non una spunta armata al primo attacco', () => {
    const lineOf = (c: Character) => getStrikeLine(c, item(c), { language: 'en', t: k => k }).damageText;
    it.each([['Fire Poi', 'lit-fire-poi', '1d4 fire'], ['Glacier Hammer', 'grow-icicles', '1d6 cold'], ['Smoking Sword', 'stoke-flames', '1d6 fire'], ['Storm Hammer', 'electrify', '1d6 electricity']])('%s: acceso +%s %s nel danno del Colpo (ogni Colpo), nessuna spunta; spento niente', (name, atom, piece) => {
        const off = equip(name);
        const on = recalculateCharacter(setSituationToggle(off, atom, true));
        expect(lineOf(on), lineOf(on)).toContain(`+${piece}`);
        expect(lineOf(off)).not.toContain(`+${piece}`);
        expect(mods(on).filter(m => m.dice === piece.split(' ')[0]), JSON.stringify(mods(on))).toEqual([]);
    });
    it.each([['Mageslayer', 'mageslayer', '1d6 spirit'], ['Lumber Lord\'s Axe', 'lumber-lords-axe-fungus-plant', '1d6 slashing']])('%s: acceso +%s nel danno di ogni Colpo; spento niente; nessuna spunta', (name, atom, piece) => {
        const off = equip(name);
        const on = recalculateCharacter(setSituationToggle(off, atom, true));
        expect(lineOf(on), lineOf(on)).toContain(`+${piece}`);
        expect(lineOf(off)).not.toContain(`+${piece}`);
        expect(mods(on).filter(m => m.dice === piece.split(' ')[0]), JSON.stringify(mods(on))).toEqual([]);
    });
    it('Hunter\'s Bow («or» con il suo interruttore): acceso il dado solo sul critico e\' offerto senza condizioni; spento restano le condizioni vere (nascosto, bersaglio accecato...), mai l\'interruttore', () => {
        const off = equip('Hunter\'s Bow');
        const ticks = (c: Character) => mods(c).filter(m => m.dice === '1d6');
        expect(ticks(off), JSON.stringify(mods(off))).toHaveLength(1);
        expect(ticks(off)[0].conditions, JSON.stringify(mods(off))).toEqual(expect.arrayContaining(['self:condition:hidden', 'target:condition:blinded']));
        expect(ticks(off)[0].conditions).not.toContain('hunters-bow-extra-dice');
        const on = recalculateCharacter(setSituationToggle(off, 'hunters-bow-extra-dice', true));
        expect(ticks(on), JSON.stringify(mods(on))).toHaveLength(1);
        expect(ticks(on)[0]).toMatchObject({ conditions: [], critical: true });
        expect(ticks(on)[0].armOnAttack).toBeUndefined();
        // una via sola: la riga dell'interruttore non porta una seconda copia del dado
        expect(rows(on).find(g => g.toggle === 'hunters-bow-extra-dice')?.effects ?? [], JSON.stringify(rows(on))).toEqual([]);
    });
    it('un\'attivazione a uso singolo resta una spunta armata dal Colpo (Piston Gauntlets), non danno extra fisso', () => {
        const on = recalculateCharacter(setSituationToggle(equip('Piston Gauntlets'), 'piston-gauntlet', true));
        expect(mods(on).find(m => m.dice === '2d4')).toMatchObject({ armOnAttack: true });
    });
});

describe('Pezzi `FlatModifier` dell\'arma dietro il suo interruttore (Retribution Axe +2 circostanza, Fire Poi 1 persistente sul critico): ci sono solo da acceso, senza conferme', () => {
    const view = (c: Character) => mods(c).map(m => ({ n: m.name, b: m.bonus, bt: m.bonusType, p: !!m.persistent, cr: m.critical, c: m.conditions }));
    it('Retribution Axe: nessuna spunta da spento ne\' da acceso (il +2 e\' nel danno del Colpo)', () => {
        const off = equip('Retribution Axe');
        expect(view(off), JSON.stringify(view(off))).toEqual([]);
        const v = view(recalculateCharacter(setSituationToggle(off, 'retribution-axe', true)));
        expect(v, JSON.stringify(v)).toEqual([]);
    });
    it('Fire Poi: spento nulla; acceso 1d4 fuoco e 1 persistente fuoco sul critico', () => {
        const off = equip('Fire Poi');
        expect(view(off).filter(m => m.n === 'Fire Poi'), JSON.stringify(view(off))).toEqual([]);
        const on = recalculateCharacter(setSituationToggle(off, 'lit-fire-poi', true));
        const buttons = persistentStrikeButtons(mods(on));
        expect(buttons.map(b => [b.kind, b.formula, b.damageType]), JSON.stringify(view(on))).toEqual([['criticalOnly', '1', 'fire']]);
    });
});

describe('Chimera Flail, Pouncing Whirl: un Colpo solo; il Colpo lo spegne e accende «usato»', () => {
    it('il Colpo col Flagello spegne chimera-flail:pouncing-whirl e accende chimera-flail:pouncing-whirl-used; Charging Horns resta acceso', () => {
        const c = ['chimera-flail:pouncing-whirl', 'chimera-flail:charging-horns'].reduce((x, a) => recalculateCharacter(setSituationToggle(x, a, true)), equip('Chimera Flail'));
        const w = (item(c) as unknown as { weaponData: Parameters<typeof spendSingleUseStrikeToggles>[1] }).weaponData;
        const spent = spendSingleUseStrikeToggles(c, w);
        expect(spent).not.toBeNull();
        const t = getEffectiveToggles(spent!);
        expect(t.has('chimera-flail:pouncing-whirl')).toBe(false);
        expect(t.has('chimera-flail:pouncing-whirl-used')).toBe(true);
        expect(t.has('chimera-flail:charging-horns')).toBe(true);
        expect(spendSingleUseStrikeToggles(c, getFistWeapon(c) as never)).toBeNull();
    });
});

describe('Stesso lettore: ogni arma con un interruttore proprio che governa il suo danno ha la riga nel pannello e offre i pezzi solo ad interruttore acceso', () => {
    it('la riga c\'e\' per ogni interruttore proprio che la regola di danno dell\'arma nomina da solo', () => {
        const missing: string[] = [];
        let checked = 0;
        for (const w of getWeapons() as unknown as Array<{ id: string; name: string; rules?: Array<Record<string, unknown>> }>) {
            const rules = w.rules ?? [];
            const own = new Set(rules.filter(r => r.key === 'RollOption' && r.toggleable === true && typeof r.option === 'string').map(r => String(r.option)));
            const gated = new Set<string>();
            for (const r of rules) {
                if (!['DamageDice', 'FlatModifier'].includes(String(r.key)) || r.override || !/\{item\|(_id|id)\}-damage/.test(String(r.selector))) continue;
                const preds = Array.isArray(r.predicate) ? r.predicate : [];
                for (const p of preds) if (typeof p === 'string' && own.has(p)) gated.add(p);
            }
            if (gated.size === 0) continue;
            const toggles = rows(equip(w.name)).map(g => g.toggle);
            checked++;
            for (const g of gated) if (!toggles.includes(g)) missing.push(`${w.name}: ${g}`);
        }
        expect(checked).toBeGreaterThan(15);
        expect(missing).toEqual([]);
    });
});
