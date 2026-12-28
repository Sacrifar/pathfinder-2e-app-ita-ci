/**
 * Lotto F1: i `DamageDice` con `override` sul selettore di UN Colpo (`<colpo>-damage`: Vicious Incisors, Littlehorn Minotaur, Steelhoof, Powerful Lash...) e la munizione che cambia il
 * tipo di danno (Ooze Ammunition).
 * Regola (Player Core, danno dell'arma): «If you are already using a d12, the size is already at its maximum. You can't increase your weapon damage die size more than once.»
 * Scelta: gli aumenti non si cumulano (vale uno solo); una sostituzione («dieSize») imposta il dado e vale per ultima, come in Foundry; il tipo di danno e' indipendente dal dado.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type EquippedItem } from '../types';
import { getFeats, getGear, getHeritages, getWeapons, type LoadedWeapon } from '../data/pf2e-loader';
import { buildSheetFacts, type ActiveRule } from './activeRules';
import { alterStrike, isGenericStrikeDieOverride, isStrikeOwnDamageOverride } from './grantedStrikeAlterations';
import { getClassIdByName } from '../data/classMetadata';
import { parseFeatChoices, parseGrantedItems } from './featChoiceParsing';
import { applyFeatSelection } from './featSelection';
import { recalculateCharacter } from './characterRecalculator';
import { getEquippedStrikeItems } from './strikeData';
import { collectSituationalEffects } from './situationalEffects';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { applyArmedModifiers, applyArmedToFormula, applyDieChange, armedDamageType, armedDieChange, clearArmedModifiers, setArmedModifier } from './optionalRollStore';
import { applyLoadedAmmo, getLoadedAmmoDamageType, isTypeOverrideAmmo } from './loadedAmmo';

const SOURCE = { kind: 'feat' as const, id: 'f1', name: 'f1', slug: 'f1' };
const rule = (r: Record<string, unknown>): ActiveRule => ({ rule: r, source: SOURCE, selections: {} } as unknown as ActiveRule);
const over = (override: Record<string, unknown>, selector = 'jaws-damage', extra: Record<string, unknown> = {}): ActiveRule => rule({ key: 'DamageDice', selector, override, ...extra });
const faces = (mode: 'upgrade' | 'downgrade'): ActiveRule => rule({ key: 'ItemAlteration', itemType: 'weapon', property: 'damage-dice-faces', mode, predicate: ['item:slug:jaws'] });
const jaws = { ...getWeapons().find(w => w.name === 'Dagger')!, name: 'Jaws', damage: '1d4', damageType: 'piercing', traits: [] } as LoadedWeapon;
const facts = buildSheetFacts(createEmptyCharacter());
const alter = (...rules: ActiveRule[]) => alterStrike(jaws, 'jaws', new Set(), rules, facts);

describe('override del dado di un Colpo (alterStrike)', () => {
    it('un aumento: un passo (d4 -> d6)', () => expect(alter(over({ upgrade: true })).damage).toBe('1d6'));

    it('due aumenti non si cumulano: vale uno solo', () => expect(alter(over({ upgrade: true }), over({ upgrade: true })).damage).toBe('1d6'));

    it('l\'aumento dell\'oggetto (ItemAlteration) e quello del talento non si sommano: un solo passo in tutto', () => {
        expect(alter(faces('upgrade'), over({ upgrade: true })).damage).toBe('1d6');
    });

    it('una sostituzione imposta il dado outright e vale per ultima, anche dopo un aumento (d4 + aumento + d8 = d8, non d10)', () => {
        expect(alter(over({ upgrade: true }), over({ dieSize: 'd8' })).damage).toBe('1d8');
    });

    it('d12 e\' il massimo: un aumento non lo supera', () => {
        expect(alterStrike({ ...jaws, damage: '1d12' }, 'jaws', new Set(), [over({ upgrade: true })], facts).damage).toBe('1d12');
    });

    it('il tipo di danno e\' indipendente dal dado (Feverish Enzymes: void, dado invariato)', () => {
        const s = alter(over({ damageType: 'void' }));
        expect(s.damageType).toBe('void');
        expect(s.damage).toBe('1d4');
    });

    it('un override sul selettore di un altro Colpo non si applica', () => expect(alter(over({ dieSize: 'd8' }, 'claw-damage')).damage).toBe('1d4'));

    it('un predicato della scheda che non e\' vero (spunta spenta) non applica la regola', () => {
        expect(alter(over({ dieSize: 'd8' }, 'jaws-damage', { predicate: ['ursine-avenger-form-toggle'] })).damage).toBe('1d4');
    });

    it('un override senza dado ne\' tipo, o con selettore generico (Dual-Handed Assault), non e\' un override del Colpo', () => {
        expect(isStrikeOwnDamageOverride({ key: 'DamageDice', selector: 'strike-damage', override: { upgrade: true } })).toBe(false);
        expect(isStrikeOwnDamageOverride({ key: 'DamageDice', selector: 'jaws-damage', override: { diceNumber: 2 } })).toBe(false);
        expect(isStrikeOwnDamageOverride({ key: 'DamageDice', selector: '{item|id}-damage', override: { damageType: 'piercing' } })).toBe(false);
        expect(isStrikeOwnDamageOverride({ key: 'DamageDice', selector: 'jaws-damage', override: { dieSize: 'd6' } })).toBe(true);
    });
});

describe('override dei dati reali letti come override del Colpo', () => {
    const rulesOf = (name: string): Array<Record<string, unknown>> => {
        const f = getFeats().find(x => x.name === name) ?? getHeritages().find(x => x.name === name);
        if (!f) throw new Error(name);
        return ((f as { rules?: unknown[] }).rules ?? []) as Array<Record<string, unknown>>;
    };
    it.each(['Vicious Incisors', 'Steelhoof', 'Puncturing Horn', 'Powerful Lash', 'Fearsome Fangs', 'Littlehorn Minotaur', 'Breaker Surki', 'Fang Sharpener', 'Petrified Skin', "Syu Tak-nwa's Deadly Hair", 'Automaton Armament'])(
        '%s: ogni override di dado e\' del Colpo (classificatore; la lettura sul Colpo reale e\' provata solo per le fonti di STRIKE_OVERRIDE_PROVEN)', (name) => {
            const overrides = rulesOf(name).filter(r => r.key === 'DamageDice' && r.override);
            expect(overrides.length).toBeGreaterThan(0);
            for (const r of overrides) expect(isStrikeOwnDamageOverride(r), JSON.stringify(r)).toBe(true);
        });

    it('Claws of the Dragon non ha più l\'override del dado (Dragon Claws assente nel Remaster, decisione utente 2026-11-24)', () => {
        expect(rulesOf('Claws of the Dragon').some(r => r.key === 'DamageDice')).toBe(false);
        expect(rulesOf('Claws of the Dragon').some(r => r.key === 'Resistance')).toBe(false);
        expect(rulesOf('Claws of the Dragon').some(r => r.key === 'Strike')).toBe(true);
    });

    it('Dual-Handed Assault (strike-damage generico) e\' letto dal dado della presa, non come override di un Colpo; Ghost Dedication (solo tipo) resta fuori', () => {
        const dual = rulesOf('Dual-Handed Assault').filter(r => r.key === 'DamageDice' && r.override);
        expect(dual).toHaveLength(5);
        expect(dual.every(r => !isStrikeOwnDamageOverride(r) && isGenericStrikeDieOverride(r))).toBe(true);
        const ghost = rulesOf('Ghost Dedication').filter(r => r.key === 'DamageDice' && r.override);
        expect(ghost.every(r => !isStrikeOwnDamageOverride(r) && !isGenericStrikeDieOverride(r))).toBe(true);
    });
});

describe('Dual-Handed Assault (spunta accesa)', () => {
    // description: «If the weapon doesn't normally have the two-hand trait, increase its weapon damage die by one step for this attack. If the weapon has the two-hand trait, you gain
    // the benefit of that trait and a circumstance bonus to damage equal to the weapon's number of damage dice.»
    const feat = getFeats().find(f => f.name === 'Dual-Handed Assault')!;
    const held = (name: string, hands: 1 | 2): EquippedItem => {
        const w = getWeapons().find(x => x.name === name)!;
        return { id: w.id, instanceId: 'w1', name, bulk: 1, quantity: 1, wielded: { hands } } as EquippedItem;
    };
    const build = (name: string, useSlug = false, extra: Partial<Character> = {}): Character =>
        recalculateCharacter({
            ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 8, equipment: [held(name, 1)],
            feats: [{ featId: useSlug ? feat.id : feat.rawId || feat.id, level: 4, source: 'class', slotType: 'class' }],
            ...extra,
        } as unknown as Character);
    // the Strike as the sheet rolls it (Deadly Simplicity and the like already in its die), then the weapon card's ticks for the grip
    const strikeOf = (c: Character) => getEquippedStrikeItems(c, getWeapons()).find(i => (i as { instanceId?: string }).instanceId === 'w1')!.weaponData;
    const tickOf = (c: Character, hands: 1 | 2 = 1) => getWeaponOptionalModifiers(c, strikeOf(c), undefined, undefined, 'w1', { hands }).find(m => m.id.endsWith('fighter:dual-handed-assault'));

    it.each([false, true])('arma senza two-hand (featId slug: %s): UNA spunta del Colpo, un passo di dado (d8 -> d10) per quell\'attacco, nessun bonus', (slug) => {
        const t = tickOf(build('Longsword', slug))!;
        expect(t.dieChange).toEqual({ step: 1 });
        expect(t.bonus).toBe(0);
        expect(applyDieChange('1d8+3', t.dieChange)).toBe('1d10+3');
        expect(applyDieChange('1d12', { step: 1 })).toBe('1d12');
    });

    it('arma con two-hand-d12 (Bastard Sword): la stessa spunta porta il dado del tratto E il bonus di circostanza pari ai dadi', () => {
        const t = tickOf(build('Bastard Sword'))!;
        expect(t.dieChange).toEqual({ size: 'd12' });
        expect([t.bonus, t.bonusType]).toEqual([1, 'circumstance']);
        expect(applyDieChange('1d8+2', t.dieChange)).toBe('1d12+2');
    });

    it('«for this attack»: la spunta e\' consumata dal tiro del danno (e dall\'attacco no)', () => {
        clearArmedModifiers();
        setArmedModifier(tickOf(build('Longsword'))!, true);
        expect(armedDieChange('w1')).toEqual({ step: 1 });
        applyArmedModifiers('attack', 0, [], 'w1');
        expect(armedDieChange('w1')).toEqual({ step: 1 });
        applyArmedToFormula('damage', applyDieChange('1d8', armedDieChange('w1')), [], 'w1');
        expect(armedDieChange('w1')).toBeUndefined();
        clearArmedModifiers();
    });

    it('nessuna riga/interruttore nel pannello situazionale (la spunta e\' quella del Colpo)', () => {
        const groups = collectSituationalEffects(build('Longsword')).groups;
        expect(groups.filter(g => g.toggle === 'dual-handed-assault')).toEqual([]);
    });

    it('il Pugno (e ogni Colpo senz\'armi) non e\' un\'arma impugnata: nessuna spunta (d4 non diventa d6)', () => {
        const c = build('Longsword');
        const fist = getEquippedStrikeItems(c, getWeapons()).find(i => i.isFist && !i.isGranted && !i.isShieldBash)!;
        expect(String(fist.weaponData.category).toLowerCase()).toBe('unarmed');
        expect(getWeaponOptionalModifiers(c, fist.weaponData, undefined, undefined, 'fist', { hands: 1 }).some(m => m.id.endsWith('fighter:dual-handed-assault'))).toBe(false);
    });

    it('a due mani (hands 2), arma a distanza o senza il talento: nessuna spunta', () => {
        expect(tickOf(build('Longsword'), 2)).toBeUndefined();
        const bow = (() => { const c = build('Shortbow'); return getWeaponOptionalModifiers(c, getWeapons().find(w => w.name === 'Shortbow')!, undefined, undefined, 'w1', { hands: 1 }).find(m => m.id.endsWith('fighter:dual-handed-assault')); })();
        expect(bow).toBeUndefined();
        const noFeat = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 8, equipment: [held('Longsword', 1)] } as unknown as Character);
        expect(tickOf(noFeat)).toBeUndefined();
    });

    it('percorso reale: Deadly Simplicity (mazza di Asmodeus d6 -> d8) ha gia\' il suo unico aumento: la spunta NON sale ancora, il dado resta d8', () => {
        // a Cleric (Deadly Simplicity from the doctrine) who got Dual-Handed Assault the way a non-Fighter does: Fighter Dedication, then Advanced Maneuver (featSupplementRules.ts)
        const advanced = getFeats().find(f => f.name === 'Advanced Maneuver')!;
        const [choice] = parseFeatChoices(advanced);
        const cleric = recalculateCharacter({
            ...createEmptyCharacter(), classId: getClassIdByName('Cleric')!, classSpecializationId: 'doctrine_warpriest', deityId: 'deity-asmodeus', level: 10, equipment: [held('Mace', 1)],
            feats: [{ featId: 'fighter-dedication', level: 2, source: 'archetype', slotType: 'archetype' }],
        } as unknown as Character);
        const withDS = applyFeatSelection(cleric, {
            feat: advanced, source: 'class', slotType: 'archetype', level: 8, choices: { [choice.flag]: feat.id }, grantedItems: parseGrantedItems(advanced),
        }, 0)!;
        // the feat really came through the grant (a bonus feat of Advanced Maneuver), not by hand
        expect(withDS.feats.some(f => f.source === 'bonus' && f.grantedBy === advanced.id && (f.featId === feat.id || f.featId === feat.rawId))).toBe(true);
        expect(strikeOf(withDS).damage).toMatch(/^1d8/);
        const t = tickOf(withDS);
        expect(t?.dieChange).toBeUndefined();
        expect(t === undefined || applyDieChange(strikeOf(withDS).damage, t.dieChange).startsWith('1d8')).toBe(true);
        // the same mace (d6) in a Fighter's hand, with no Deadly Simplicity, does take the step
        const without = build('Mace');
        expect(strikeOf(without).damage).toMatch(/^1d6/);
        expect(tickOf(without)?.dieChange).toEqual({ step: 1 });
    });
});

describe('Dazing Blow: «bludgeoning damage» con la spunta armata', () => {
    // description: «Make a melee Strike against a creature you have grabbed. ... deals bludgeoning damage» (la CD e gli effetti sono nella nota della spunta)
    const feat = getFeats().find(f => f.name === 'Dazing Blow')!;
    const sword = getWeapons().find(w => w.name === 'Longsword')!;
    const c = recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 8,
        feats: [{ featId: feat.rawId || feat.id, level: 8, source: 'class', slotType: 'class' }],
    } as unknown as Character);
    const tick = () => getWeaponOptionalModifiers(c, sword, undefined, undefined, 'w1').find(m => m.name === 'Dazing Blow')!;

    it('spenta: il tipo e\' quello dell\'arma; armata: contundente dall\'attacco al danno, poi la spunta si consuma', () => {
        clearArmedModifiers();
        expect(armedDamageType('w1')).toBeUndefined();
        const m = tick();
        expect(m.setsDamageType).toBe('bludgeoning');
        setArmedModifier(m, true);
        expect(armedDamageType('w1')).toBe('bludgeoning');
        applyArmedModifiers('attack', 0, [], 'w1');
        expect(armedDamageType('w1')).toBe('bludgeoning');      // the attack roll does not spend it: the damage roll still needs it
        applyArmedToFormula('damage', '1d8', [], 'w1');
        expect(armedDamageType('w1')).toBeUndefined();
        clearArmedModifiers();
    });

    it('armata su un\'altra arma: non cambia il tipo di questa', () => {
        clearArmedModifiers();
        setArmedModifier(tick(), true);
        expect(armedDamageType('w2')).toBeUndefined();
        clearArmedModifiers();
    });
});

describe('Ooze Ammunition: «it deals acid damage instead of its normal damage type»', () => {
    const bow = getWeapons().find(w => w.name === 'Longbow')!;
    const ooze = getGear().find(g => g.name === 'Ooze Ammunition (Lesser)')!;
    const wield = (instanceId: string): EquippedItem => ({ id: bow.id, instanceId, name: bow.name, bulk: 1, quantity: 1, wielded: { hands: 2 as const } });
    const character = (loaded?: Record<string, string>): Character => ({
        ...createEmptyCharacter(), level: 5,
        equipment: [wield('w-bow'), wield('w-bow2'), { id: ooze.id, instanceId: 'a-ooze', name: ooze.name, bulk: 0, quantity: 3 } as EquippedItem],
        ...(loaded ? { loadedAmmo: loaded } : {}),
    } as unknown as Character);

    it('e\' una munizione che cambia il tipo', () => expect(isTypeOverrideAmmo(ooze)).toBe(true));

    it('caricata nell\'arco: il Colpo di quell\'arco fa danno da acido (il dado non cambia); l\'altro arco no', () => {
        const c = character({ 'w-bow': 'a-ooze' });
        expect(getLoadedAmmoDamageType(c, 'w-bow', bow)).toBe('acid');
        expect(applyLoadedAmmo(c, bow, 'w-bow').damageType).toBe('acid');
        expect(applyLoadedAmmo(c, bow, 'w-bow').damage).toBe(bow.damage);
        expect(applyLoadedAmmo(c, bow, 'w-bow2').damageType).toBe(bow.damageType);
    });

    it('non caricata: il tipo resta quello dell\'arma', () => {
        expect(getLoadedAmmoDamageType(character(), 'w-bow', bow)).toBeUndefined();
        expect(applyLoadedAmmo(character(), bow, 'w-bow').damageType).toBe(bow.damageType);
    });
});
