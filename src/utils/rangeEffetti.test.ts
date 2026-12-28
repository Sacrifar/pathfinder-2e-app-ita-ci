/**
 * Effetti di gittata che il giocatore accende (lotto B11): Impossible Shot, Favorable Winds, Featherlight Fletching, Aquatic Combat.
 * Il numero sul tiro, acceso e spento (incremento di gittata e, per Aquatic Combat, la spunta -2 all'attacco).
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat, type EquippedItem } from '../types';
import { setSituationToggle } from './situationalToggles';
import { getFeats, getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getWeaponRange, buildWeaponRangeRoll } from './weaponRange';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { collectSituationalEffects } from './situationalEffects';
import { AQUATIC_COMBAT_EFFECT_ID, FEATHERLIGHT_FLETCHING_ID } from './rangeToggles';
import { effectNameIt, getEffectById } from '../data/effectLibrary';
import { getActiveRules } from './activeRules';
import { getBattleForms } from '../data/battleForms';
import { computeBattleFormView } from './battleFormView';

const weaponOf = (name: string) => getWeapons().find(w => w.name === name)!;
const feat = (name: string): CharacterFeat => {
    const f = getFeats().find(x => x.name === name);
    if (!f) throw new Error(`feat ${name} non trovato`);
    return { featId: f.rawId || f.id, level: Number(f.level) || 1, source: 'ancestry', slotType: 'ancestry' };
};
const item = (name: string, id: string): EquippedItem => ({ id, instanceId: `i-${id}`, quantity: 1, name } as unknown as EquippedItem);
const build = (feats: CharacterFeat[], weapons: string[] = ['Shortbow'], extra: EquippedItem[] = []): Character =>
    recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName('Ranger')!, level: 5, feats,
        equipment: [...weapons.map(w => item(w, weaponOf(w).id)), ...extra],
    } as unknown as Character);
const on = (c: Character, atom: string): Character => recalculateCharacter(setSituationToggle(c, atom, true));
const inc = (c: Character, name: string) => getWeaponRange(c, weaponOf(name)).increment;
const rows = (c: Character) => collectSituationalEffects(c).groups.map(g => g.toggle);
const fletching = item('Featherlight Fletching', FEATHERLIGHT_FLETCHING_ID);

describe('Impossible Shot: carta del Hero Point Deck, non modellata', () => {
    it('nessuna riga nel pannello e nessuna spunta che cambi la gittata', () => {
        const c = build([]);
        expect(rows(c)).not.toContain('impossible-shot');
        expect(inc({ ...c, activeToggles: ['impossible-shot'] } as Character, 'Shortbow')).toBe(60);
        expect(buildWeaponRangeRoll(c, weaponOf('Shortbow'))?.incrementFt).toBe(60);
    });
});

describe('Favorable Winds: +10 ft se l\'incremento è 10 ft o meno, per un Colpo', () => {
    it('Cerbottana (20 ft) non cambia; un\'arma a 10 ft guadagna 10 ft; spenta resta com\'è', () => {
        const c = build([feat('Favorable Winds')], ['Shortbow', 'Hand Crossbow']);
        const t = on(c, 'favorable-winds');
        // Arco corto 60: oltre la soglia, invariato
        expect(inc(t, 'Shortbow')).toBe(60);
        expect(inc(c, 'Hand Crossbow')).toBe(60);
    });
    it('soglia ≤ 10: un\'arma con incremento 10 (talento della scheda) passa a 20 solo acceso', () => {
        const c = build([feat('Favorable Winds')], ['Shortbow']);
        const small = { ...weaponOf('Shortbow'), range: 10 };
        expect(getWeaponRange(c, small).increment).toBe(10);
        const t = on(c, 'favorable-winds');
        expect(getWeaponRange(t, small).increment).toBe(20);
        // e 15 ft è già oltre la soglia
        expect(getWeaponRange(t, { ...small, range: 15 }).increment).toBe(15);
        // niente per un attacco senza armi (unarmed)
        expect(getWeaponRange(t, { ...small, category: 'unarmed' }).increment).toBe(10);
    });
    it('senza il talento la spunta non dà nulla e non c\'è la riga', () => {
        const c = build([]);
        expect(rows(c)).not.toContain('favorable-winds');
        const stale = { ...c, activeToggles: ['favorable-winds'] } as Character;
        expect(getWeaponRange(stale, { ...weaponOf('Shortbow'), range: 10 }).increment).toBe(10);
    });
    it('la riga c\'è con il talento e un\'arma a distanza', () => {
        expect(rows(build([feat('Favorable Winds')]))).toContain('favorable-winds');
    });
});

describe('Featherlight Fletching: incremento ×2 sull\'arma scelta', () => {
    it('un\'arma sola: raddoppia l\'arco scelto e non l\'altra arma', () => {
        const c = build([], ['Shortbow', 'Longbow'], [fletching]);
        expect(rows(c)).toEqual(expect.arrayContaining(['featherlight-fletching:shortbow', 'featherlight-fletching:longbow']));
        const t = on(c, 'featherlight-fletching:shortbow');
        expect(inc(c, 'Shortbow')).toBe(60);
        expect(inc(t, 'Shortbow')).toBe(120);
        expect(inc(t, 'Longbow')).toBe(100);
    });
    it('senza l\'oggetto in inventario non c\'è la riga; se è già attivata (1 minuto) l\'effetto resta anche con l\'oggetto consumato, e la riga per spegnerlo', () => {
        const c = build([], ['Shortbow']);
        expect(rows(c).some(r => r.startsWith('featherlight-fletching:'))).toBe(false);
        const activated = recalculateCharacter({ ...c, activeToggles: ['featherlight-fletching:shortbow'] } as Character);
        expect(inc(activated, 'Shortbow')).toBe(120);
        expect(rows(activated)).toContain('featherlight-fletching:shortbow');
    });
    it('si somma moltiplicando con Far Shot', () => {
        const c = on(build([feat('Far Shot')], ['Shortbow'], [fletching]), 'featherlight-fletching:shortbow');
        expect(inc(c, 'Shortbow')).toBe(60 * 4);
    });
});

/** Combattimento Acquatico è un effetto della libreria (+Bonus > Effetti), non una riga del pannello situazionale */
const aquaticOn = (c: Character): Character => recalculateCharacter({ ...c, activeEffects: [...(c.activeEffects ?? []), { id: 'aq-1', effectId: AQUATIC_COMBAT_EFFECT_ID }] } as Character);

describe('Aquatic Combat (effetto della libreria): incremento dimezzato e -2 ai colpi contundenti/taglienti', () => {
    it('arma a distanza: 60 → 30 acceso; con la runa «underwater» invariato', () => {
        const c = build([]);
        const t = aquaticOn(c);
        expect(inc(t, 'Shortbow')).toBe(30);
        expect(getWeaponRange(t, weaponOf('Shortbow'), { propertyRunes: ['underwater'] } as never).increment).toBe(60);
        expect(inc(c, 'Shortbow')).toBe(60);
    });
    it('la spunta -2 (circostanza) all\'attacco compare per un\'arma tagliente o contundente, mai per una perforante, e solo acceso', () => {
        const c = build([], ['Shortbow', 'Longsword', 'Rapier']);
        const t = aquaticOn(c);
        const names = (cc: Character, w: string) => getWeaponOptionalModifiers(cc, weaponOf(w), undefined, undefined, `k-${w}`).filter(m => m.id.includes('aquatic-combat:attack'));
        const sword = names(t, 'Longsword');
        expect(sword).toHaveLength(1);
        expect(sword[0].bonus).toBe(-2);
        expect(sword[0].bonusType).toBe('circumstance');
        expect(names(c, 'Longsword')).toHaveLength(0);
        expect(names(t, 'Rapier')).toHaveLength(0);
        expect(names(t, 'Shortbow')).toHaveLength(0);
    });
    it('nessuna riga nel pannello situazionale (nemmeno da effetto acceso), e una vecchia spunta salvata non ha effetti fantasma', () => {
        expect(rows(build([]))).not.toContain('aquatic-combat');
        expect(rows(build([], ['Longsword']))).not.toContain('aquatic-combat');
        expect(rows(aquaticOn(build([])))).not.toContain('aquatic-combat');
        const stale = recalculateCharacter({ ...build([], ['Shortbow', 'Longsword']), activeToggles: ['aquatic-combat'] } as Character);
        expect(inc(stale, 'Shortbow')).toBe(60);
        expect(getWeaponOptionalModifiers(stale, weaponOf('Longsword'), undefined, undefined, 'k').filter(m => m.id.includes('aquatic-combat:attack'))).toHaveLength(0);
        expect((stale.resistances ?? []).filter(r => r.source?.kind === 'effect')).toEqual([]);
        expect((stale.buffs ?? []).filter(b => b.source === 'effect:Aquatic Combat')).toEqual([]);
    });
    it('l\'effetto è nella libreria, con nome italiano «Combattimento Acquatico»', () => {
        const def = getEffectById(AQUATIC_COMBAT_EFFECT_ID);
        expect(def?.name).toBe('Aquatic Combat');
        expect(effectNameIt(def!)).toBe('Combattimento Acquatico');
        expect(def!.rules.map(r => r.key)).toEqual(['Resistance']);
    });
    it('il -2 vale in mischia e non con la runa «underwater»', () => {
        const t = aquaticOn(build([], ['Longsword']));
        const tick = (runes?: unknown) => getWeaponOptionalModifiers(t, weaponOf('Longsword'), runes as never, undefined, 'k').filter(m => m.id.includes('aquatic-combat:attack'));
        expect(tick()).toHaveLength(1);
        expect(tick({ propertyRunes: ['underwater'] })).toHaveLength(0);
    });
    it('resistenza 5 ad acido e fuoco, e Fuori Guardia (-2 alla CA) senza velocità di nuoto; acceso e spento', () => {
        const c = build([]);
        const t = aquaticOn(c);
        const res = (cc: Character) => (cc.resistances ?? []).filter(r => r.source?.kind === 'effect').map(r => `${r.type}:${r.value}`).sort();
        expect(res(c)).toEqual([]);
        expect(res(t)).toEqual(['acid:5', 'fire:5']);
        // il -2 circostanza alla CA è un buff «effect:» (lo stesso canale degli effetti della libreria, che la CA della scheda legge)
        const acBuffs = (cc: Character) => (cc.buffs ?? []).filter(b => b.source === 'effect:Aquatic Combat' && String(b.selector) === 'ac').map(b => `${b.type}:${b.bonus}`);
        expect(acBuffs(c)).toEqual([]);
        expect(acBuffs(t)).toEqual(['circumstance:-2']);
        // con una velocità di nuoto non si è Fuori Guardia (resta la resistenza)
        const swimmer = recalculateCharacter({ ...c, speed: { ...c.speed, swim: 25 } } as Character);
        expect(acBuffs(aquaticOn(swimmer))).toEqual([]);
        expect(res(aquaticOn(swimmer))).toEqual(['acid:5', 'fire:5']);
    });
    it('una velocità di nuoto solo condizionale non dà il Fuori Guardia automatico (le regole lette senza ricalcolo)', () => {
        const base = aquaticOn(build([]));
        const offGuard = (cc: Character) => getActiveRules(cc, ['FlatModifier']).filter(r => r.source.id === 'aquatic-combat');
        expect(offGuard(base)).toHaveLength(1);
        expect(offGuard({ ...base, conditionalSpeeds: [{ type: 'swim', value: 25, source: 'Rage' }] } as Character)).toHaveLength(0);
        // altre velocità condizionali non c'entrano
        expect(offGuard({ ...base, conditionalSpeeds: [{ type: 'fly', value: 25, source: 'Rage' }] } as Character)).toHaveLength(1);
    });
    it('forma di battaglia: la forma di squalo nuota e non prende il -2 alla CA; la forma di orso (non nuota) lo prende', () => {
        const t = aquaticOn(build([]));
        const acOf = (name: string, rank: number) => computeBattleFormView(t, { formId: getBattleForms().find(f => f.name === name)!.id, rank, source: 'spell' })!.ac!;
        const shark = acOf('Animal Form (Shark)', 5);
        expect(computeBattleFormView(t, { formId: getBattleForms().find(f => f.name === 'Animal Form (Shark)')!.id, rank: 5, source: 'spell' })!.speeds.swim).toBeGreaterThan(0);
        expect(shark.bonus).toBe(0);
        const bear = acOf('Animal Form (Bear)', 5);
        expect(bear.bonus).toBe(-2);
        // spenta, nessuno dei due ha il -2
        expect(computeBattleFormView(build([]), { formId: getBattleForms().find(f => f.name === 'Animal Form (Bear)')!.id, rank: 5, source: 'spell' })!.ac!.bonus).toBe(0);
    });
});
