/**
 * sf2 jousting, Jousting Mount (Cavaliere dell'Apocalisse 14, War of Immortals): "While riding your apocalypse mount, any two-handed weapon you wield
 * gains the jousting trait with a die size equal to one die size lower than the weapon's normal damage die."
 * La scheda non sa se sei in sella alla cavalcatura apocalittica: e' la spunta del talento nel pannello situazionale (come il RollOption di Foundry).
 * Acceso, il tratto jousting-dN va alle armi a due mani (per uso dell'arma, non per l'impugnatura), e di li' valgono il dado a una mano e la spunta
 * del danno (sf2Jousting.test.ts).
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat, type EquippedItem } from '../types';
import { getFeats, getWeapons, type LoadedWeapon } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { collectSituationalEffects } from './situationalEffects';
import { setSituationToggle } from './situationalToggles';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { calculateWeaponDamage } from './pf2e-math';
import { getStrikeTraits } from './championSanctification';
import { strikeTraitTogglesSpentBy } from './strikeTraitToggles';
import { toggleWeaponGrip } from './weaponInventory';
import { en } from '../i18n/en';
import { it as itDict } from '../i18n/it';

const featEntry = (name: string): CharacterFeat => {
    const f = getFeats().find(x => x.name === name);
    if (!f) throw new Error(`feat ${name} not found`);
    return { featId: f.rawId || f.id, level: Number(f.level) || 1, source: 'class', slotType: 'class' };
};
const build = (cls: string, level: number, featNames: string[], over: Partial<Character> = {}): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName(cls)!, level, feats: featNames.map(featEntry), ...over } as Character);
const weapon = (name: string): LoadedWeapon => {
    const w = getWeapons().find(x => x.name === name);
    if (!w) throw new Error(`weapon ${name} not found`);
    return w;
};
const on = (c: Character, toggle: string) => recalculateCharacter(setSituationToggle(c, toggle, true));
const group = (c: Character, toggle: string) => collectSituationalEffects(c).groups.find(g => g.toggle === toggle);

const STRIKING = { strikingRune: 'striking' } as const;
/** Solo i dadi del danno ("2d6 + 1" -> "2d6"): la specializzazione nelle armi e la Forza non c'entrano con la regola */
const dice = (damage: string) => damage.replace(/\s*[+-].*$/, '');
const calc = (...args: Parameters<typeof calculateWeaponDamage>) => dice(calculateWeaponDamage(...args));

/** La riga del Colpo come la mostra la scheda: l'arma e' impugnata con `hands` mani, con le rune date. */
function line(c: Character, w: LoadedWeapon, hands: 1 | 2, runes?: EquippedItem['runes']) {
    const entry: EquippedItem = { id: w.id, name: w.name, bulk: 0, wielded: { hands }, ...(runes ? { runes } : {}) };
    const withItem = { ...c, equipment: [...c.equipment, entry] };
    const item = getEquippedStrikeItems(withItem, getWeapons()).find(i => (i as { id?: string }).id === w.id)!;
    expect(item).toBeDefined();
    return getStrikeLine(withItem, item, { language: 'en', t: k => k });
}
const lance = weapon('Lance');

describe('Jousting Mount (Cavaliere dell\'Apocalisse 14): un\'arma a due mani prende il tratto jousting', () => {
    const c = build('Fighter', 14, ['Jousting Mount']);
    const traitsOf = (ch: Character, w: LoadedWeapon, hands: 1 | 2 = 2) => line(ch, w, hands).strikeTraits;
    const joustingOf = (traits: string[]) => traits.filter(t => /^jousting-d\d+$/.test(t));
    const withDie = (name: string, die: number): LoadedWeapon => ({ ...weapon(name), damage: `1d${die}` });

    it('spunta spenta o senza il talento: nessun tratto', () => {
        expect(joustingOf(traitsOf(c, weapon('Greatsword')))).toEqual([]);
        const none = build('Fighter', 14, []);
        expect(joustingOf(traitsOf(on(none, 'jousting-mount'), weapon('Greatsword')))).toEqual([]);
        const stale = { ...none, activeToggles: ['jousting-mount'] } as Character;
        expect(joustingOf(traitsOf(stale, weapon('Greatsword')))).toEqual([]);
    });
    it('spunta accesa: il dado del tratto e\' un passo sotto il dado dell\'arma (d12 -> d10, d10 -> d8, d8 -> d6, d6 -> d4)', () => {
        const mount = on(c, 'jousting-mount');
        // armi a due mani dal catalogo (riga della scheda) e armi con dado diverso (calcolo dei tratti: la riga rilegge l'arma dal catalogo)
        expect(joustingOf(traitsOf(mount, weapon('Greatsword')))).toEqual(['jousting-d10']);
        expect(joustingOf(traitsOf(mount, weapon('Halberd')))).toEqual(['jousting-d8']);
        const viaTraits = (w: LoadedWeapon) => joustingOf(getStrikeTraits(w.traits, mount, w));
        expect(viaTraits(withDie('Halberd', 12))).toEqual(['jousting-d10']);
        expect(viaTraits(withDie('Halberd', 8))).toEqual(['jousting-d6']);
        expect(viaTraits(withDie('Halberd', 6))).toEqual(['jousting-d4']);
        expect(viaTraits(withDie('Halberd', 4))).toEqual([]);
    });
    it('solo le armi a due mani per uso: una spada lunga, una spada bastarda a due mani, un arco corto no', () => {
        const mount = on(c, 'jousting-mount');
        expect(joustingOf(traitsOf(mount, weapon('Longsword'), 1))).toEqual([]);
        expect(joustingOf(traitsOf(mount, weapon('Bastard Sword'), 2))).toEqual([]);
        expect(joustingOf(traitsOf(mount, weapon('Shortbow'), 1))).toEqual([]);
    });
    it('un\'arma che ha gia\' il tratto (Lancia) resta com\'e\': nessun secondo jousting', () => {
        const mount = on(c, 'jousting-mount');
        expect(joustingOf(traitsOf(mount, lance))).toEqual(['jousting-d6']);
        expect(joustingOf(traitsOf(mount, weapon('War Lance')))).toEqual(['jousting-d6']);
    });
    it('il tratto viene dall\'arma a due mani, non dall\'impugnatura: passando a una mano resta, e il dado diventa quello del tratto', () => {
        const mount = on(c, 'jousting-mount');
        const sword = weapon('Greatsword');
        expect(joustingOf(traitsOf(mount, sword, 1))).toEqual(['jousting-d10']);
        expect(line(mount, sword, 2).damageText).toMatch(/^1d12(\+\d+)? slashing/);
        expect(line(mount, sword, 1).damageText).toMatch(/^1d10(\+\d+)? slashing/);
        expect(line(mount, sword, 1).hasTwoHand).toBe(true);
        expect(line(mount, sword, 2).hasTwoHand).toBe(true);
        // il tiro del danno dei dadi (calcolo di pf2e-math con i tratti effettivi) e la scomposizione concordano
        const effective = { ...sword, traits: getStrikeTraits(sword.traits, mount, sword) };
        expect(calc(mount, effective, false)).toBe('1d10');
        expect(calc(mount, effective, true)).toBe('1d12');
    });
    it('con le rune striking il dado a una mano resta quello del tratto', () => {
        const mount = on(c, 'jousting-mount');
        expect(line(mount, weapon('Greataxe'), 1, STRIKING).damageText).toMatch(/^2d10(\+\d+)? slashing/);
        expect(line(mount, weapon('Greataxe'), 2, STRIKING).damageText).toMatch(/^2d12(\+\d+)? slashing/);
    });
    it('anche l\'arma data dal talento ha la spunta del danno (dadi dell\'arma)', () => {
        const mount = on(c, 'jousting-mount');
        const sword = weapon('Greatsword');
        const t = getWeaponOptionalModifiers(mount, sword, STRIKING as never, undefined, `test:${sword.id}`).find(m => m.id.endsWith('trait-jousting'))!;
        expect([t.bonus, t.bonusType, t.selectors]).toEqual([2, 'circumstance', ['damage']]);
        expect(getWeaponOptionalModifiers(c, sword, STRIKING as never, undefined, `test:${sword.id}`).find(m => m.id.endsWith('trait-jousting'))).toBeUndefined();
    });
    it('il talento salvato per slug o per _id Foundry vale lo stesso; sotto il livello del talento no', () => {
        const slug: CharacterFeat = { featId: 'jousting-mount', level: 14, source: 'class', slotType: 'class' };
        const bySlug = on(build('Fighter', 14, [], { feats: [slug] }), 'jousting-mount');
        const byId = on(c, 'jousting-mount');
        expect(featEntry('Jousting Mount').featId).not.toBe('jousting-mount');
        expect(joustingOf(traitsOf(bySlug, weapon('Greatsword')))).toEqual(['jousting-d10']);
        expect(joustingOf(traitsOf(byId, weapon('Greatsword')))).toEqual(['jousting-d10']);
        const low = { ...on(c, 'jousting-mount'), level: 12 } as Character;
        expect(joustingOf(traitsOf(low, weapon('Greatsword')))).toEqual([]);
    });
    it('«qualsiasi arma a due mani»: vale anche per un\'arma a distanza che richiede due mani (balestra d8 -> d6, arbalest d10 -> d8)', () => {
        const mount = on(c, 'jousting-mount');
        const crossbow = weapon('Crossbow');
        const arbalest = weapon('Arbalest');
        expect([crossbow.hands, arbalest.hands]).toEqual([2, 2]);
        expect(joustingOf(traitsOf(mount, crossbow))).toEqual(['jousting-d6']);
        expect(joustingOf(traitsOf(mount, arbalest))).toEqual(['jousting-d8']);
        expect(joustingOf(traitsOf(c, crossbow))).toEqual([]);
        // il dado a una mano e la spunta del danno seguono il tratto come per le armi in mischia
        expect(line(mount, arbalest, 1).damageText).toMatch(/^1d8(\+\d+)? piercing/);
        expect(line(mount, arbalest, 2).damageText).toMatch(/^1d10(\+\d+)? piercing/);
        expect(getWeaponOptionalModifiers(mount, crossbow, STRIKING as never, undefined, `test:${crossbow.id}`).find(m => m.id.endsWith('trait-jousting'))!.bonus).toBe(2);
        // un'arma a distanza che si usa con una mano non lo prende
        expect(joustingOf(traitsOf(mount, weapon('Shortbow'), 1))).toEqual([]);
    });
    // D9 (QA giro 2, decisione dell'utente): la presa a una mano di un'arma a due mani vale solo finche' un tratto jousting la permette. Spenta la spunta
    // la presa salvata (1 mano) si IGNORA in lettura (due mani, dado base, nessun tasto) ma non si cancella: riaccesa la spunta torna a una mano.
    it('D9: spenta la spunta la presa salvata a una mano si ignora (due mani, nessun tasto), non si cancella: riaccesa torna a una mano', () => {
        const mount = on(c, 'jousting-mount');
        const sword = weapon('Greatsword');
        const saved: EquippedItem = { id: sword.id, name: sword.name, bulk: 0, instanceId: 'g1', wielded: { hands: 1 } };
        expect(line(mount, sword, 1).hasTwoHand).toBe(true); // con il tratto: tasto 1H/2H, una mano valida
        expect(line(mount, sword, 1).isTwoHanded).toBe(false);
        const off = recalculateCharacter(setSituationToggle(mount, 'jousting-mount', false));
        // spenta la spunta il tratto sparisce: lo spadone e' a due mani anche se la presa salvata e' a una, senza tasto, col danno dello spadone
        expect(joustingOf(traitsOf(off, sword, 1))).toEqual([]);
        expect(line(off, sword, 1).isTwoHanded).toBe(true);
        expect(line(off, sword, 1).hasTwoHand).toBe(false);
        expect(line(off, sword, 1).damageText).toMatch(/^1d12(\+\d+)? slashing/);
        expect(line(off, sword, 2).hasTwoHand).toBe(false);
        // un'arma a una mano non ha il tasto e la sua presa non cambia
        expect(line(off, weapon('Longsword'), 1).hasTwoHand).toBe(false);
        expect(line(off, weapon('Longsword'), 1).isTwoHanded).toBe(false);
        // la presa salvata resta nel personaggio (toggleWeaponGrip la legge ancora a una mano) e, riaccesa la spunta, vale di nuovo
        expect(toggleWeaponGrip([saved], 'g1')[0].wielded?.hands).toBe(2);
        const again = on(off, 'jousting-mount');
        expect(line(again, sword, 1).isTwoHanded).toBe(false);
        expect(line(again, sword, 1).hasTwoHand).toBe(true);
    });
    it('D9: la Lancia (giostra propria) e la spada bastarda (una mano per uso) non cambiano con la spunta spenta', () => {
        expect(line(c, lance, 1).isTwoHanded).toBe(false);
        expect(line(c, weapon('Bastard Sword'), 1).isTwoHanded).toBe(false);
    });
    it('non e\' un\'azione singola: il Colpo non spegne la spunta', () => {
        expect(strikeTraitTogglesSpentBy(on(c, 'jousting-mount'), { range: null })).toEqual([]);
    });
    it('la spunta sta nel pannello situazionale con il suo testo in inglese e in italiano; assente senza il talento', () => {
        const g = group(c, 'jousting-mount')!;
        expect(g.on).toBe(false);
        expect(g.effects).toHaveLength(1);
        expect(g.effects[0].alterationProperty).toBe('strike-traits:jousting-mount');
        expect(group(on(c, 'jousting-mount'), 'jousting-mount')!.on).toBe(true);
        expect(group(build('Fighter', 14, []), 'jousting-mount')).toBeUndefined();
        for (const dict of [en, itDict] as Array<Record<string, string>>) {
            expect(dict['situational.kind.damage-alteration-strike-traits-jousting-mount']).toBeTruthy();
            expect(dict['situational.situation.jousting-mount']).toBeTruthy();
        }
        expect(itDict['situational.kind.damage-alteration-strike-traits-jousting-mount']).toMatch(/Giostra/);
        expect(itDict['situational.situation.jousting-mount']).toMatch(/in sella/i);
    });
});
