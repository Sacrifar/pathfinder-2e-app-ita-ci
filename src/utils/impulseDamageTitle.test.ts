import { describe, it, expect, afterEach } from 'vitest';
import { clearArmedModifiers, getArmedModifiers, setArmedModifier } from './optionalRollStore';
import type { OptionalRollModifier } from './situationalEffects';
import {
    extractImpulseDamageParts,
    extractTypedImpulseDamageParts,
    splitImpulseDamage,
    armImpulseDamage,
    getImpulseSecondaryDamage,
    healingRollFormula,
    cleanImpulseFormula,
} from './impulseRollModifiers';
import { formatImpulseDamageTitle, impulseWindowTitle } from './impulseDamageTitle';
import { formatTypedDamageNote } from './classFeatureStrikes';
import { formatTypedDiceNote } from './situationalEffects';
import { it as itDict } from '../i18n/it';
import { getFeats, getActions } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { createEmptyCharacter } from '../types';
import { getCourageousAnthemScopedRollModifiers } from './bardComposition';
import { simplifyFoundryFormula } from './pf2e-math';
import type { Character } from '../types/character';

const anthem: OptionalRollModifier = { id: 'anthem', name: 'Courageous Anthem', bonus: 1, bonusType: 'status', selectors: ['impulse-damage'], conditions: [], source: 'Courageous Anthem' };

describe('B008: tipo di danno nel titolo dei bottoni di danno degli impulsi', () => {
    afterEach(() => clearArmedModifiers());

    it('le parti tipizzate portano il tipo; extractImpulseDamageParts resta senza (forma invariata)', () => {
        const desc = 'Deals @Damage[2d6[fire]] damage and @Damage[1d4[persistent,fire]] damage.';
        expect(extractTypedImpulseDamageParts(desc)).toEqual([
            { formula: '2d6', persistent: false, damageType: 'fire' },
            { formula: '1d4', persistent: true, damageType: 'fire' },
        ]);
        expect(extractImpulseDamageParts(desc)).toEqual([
            { formula: '2d6', persistent: false },
            { formula: '1d4', persistent: true },
        ]);
        expect(extractTypedImpulseDamageParts('regains @Damage[2d8[vitality,healing]] HP')).toEqual([
            { formula: '2d8', persistent: false, healing: true, damageType: 'vitality' },
        ]);
    });

    it('impulso con danno 2d6 fuoco: «2d6 fuoco» in italiano, «2d6 fire» in inglese', () => {
        const split = splitImpulseDamage(extractTypedImpulseDamageParts('Deals @Damage[2d6[fire]] damage.'), 0);
        expect(split).toEqual({ damage: '2d6', damageType: 'fire' });
        expect(formatImpulseDamageTitle(split, false, 'it')).toBe('2d6 fuoco');
        expect(formatImpulseDamageTitle(split, false, 'en')).toBe('2d6 fire');
        expect(formatImpulseDamageTitle(split, true, 'it')).toBe('(2d6 fuoco)×2');
    });

    it('triplo (×3): titolo e formula di un impulso con persistente; il fattore 2 resta il predefinito', () => {
        const split = splitImpulseDamage(extractTypedImpulseDamageParts('Deals @Damage[2d6[fire]] damage and @Damage[1d4[persistent,fire]] damage.'), 0);
        expect(formatImpulseDamageTitle(split, true, 'it', 3)).toBe('(2d6 fuoco + 1d4 fuoco persistente)×3');
        expect(formatImpulseDamageTitle(split, true, 'it')).toBe('(2d6 fuoco + 1d4 fuoco persistente)×2');
        // si tira la formula normale (ogni parte una volta) e il totale si moltiplica
        expect(armImpulseDamage(split, true, 3).formula).toBe('2d6+1d4');
        expect(armImpulseDamage(split, true, 3).multiply).toMatchObject({ factor: 3, undoubledDice: 0 });
        expect(armImpulseDamage(split, true).formula).toBe('2d6+1d4');
        expect(armImpulseDamage(split, false, 3).formula).toBe('2d6 + 1d4');
    });

    it('triplo (×3): note tipate dell\'etichetta (+bonus piatto e +dadi di altro tipo) moltiplicate per 3', () => {
        expect(formatTypedDamageNote([{ damageType: 'fire', value: 2 }], true, 3)).toBe('+6 fire');
        expect(formatTypedDamageNote([{ damageType: 'fire', value: 2 }], true)).toBe('+4 fire');
        expect(formatTypedDamageNote([{ damageType: 'fire', value: 2 }], false, 3)).toBe('+2 fire');
        expect(formatTypedDiceNote([{ damageType: 'void', dice: '2d6' }], true, 3)).toBe('+2d6 void ×3');
        expect(formatTypedDiceNote([{ damageType: 'void', dice: '2d6' }], true)).toBe('+2d6 void ×2');
    });

    it('danno iniziale + persistente: ogni termine col suo tipo («fuoco persistente»)', () => {
        const split = splitImpulseDamage(extractTypedImpulseDamageParts('Deals @Damage[2d6[fire]] damage and @Damage[1d4[persistent,fire]] damage.'), 0);
        expect(split).toEqual({ damage: '2d6 + 1d4', initialDamage: '2d6', otherDamage: '1d4', damageType: 'fire', otherDamageTypes: ['persistent fire'] });
        expect(formatImpulseDamageTitle(split, false, 'it')).toBe('2d6 fuoco + 1d4 fuoco persistente');
        expect(formatImpulseDamageTitle(split, false, 'en')).toBe('2d6 fire + 1d4 persistent fire');
    });

    it('Esplosione: il tipo scelto (damageType) segue la formula; senza tipo la formula resta com\'era', () => {
        expect(formatImpulseDamageTitle({ damage: '2d6+4', damageType: 'electricity' }, false, 'it')).toBe('2d6+4 elettricità');
        expect(formatImpulseDamageTitle({ damage: '2d6+4' }, false, 'it')).toBe('2d6+4');
    });

    it('cura: nessun tipo nel titolo (il bottone dice già «Cura»)', () => {
        const split = splitImpulseDamage(extractTypedImpulseDamageParts('regains @Damage[2d8[vitality,healing]] HP'), 0);
        expect(formatImpulseDamageTitle(split, false, 'it')).toBe('2d8');
        expect(formatImpulseDamageTitle(healingRollFormula('1d8'), false, 'it')).toBe('1d8');
    });

    it('tiro a parte (terreno): il tipo della parte arriva con la formula', () => {
        const parts = extractTypedImpulseDamageParts('Deals @Damage[2d6[fire]] damage. The area is hazardous terrain: for every square a creature moves, it takes @Damage[1d4[slashing]] damage.');
        const terrain = getImpulseSecondaryDamage(parts, 1);
        expect(terrain).toEqual([{ kind: 'terrain', formula: '1d4+1', healing: false, damageType: 'slashing' }]);
        expect(formatImpulseDamageTitle({ damage: terrain[0].formula, damageType: terrain[0].damageType }, false, 'it')).toBe('1d4+1 tagliente');
    });
});

describe('B304: titolo della finestra dadi di un impulso nella lingua dell\'interfaccia', () => {
    const tIt = (k: string) => (itDict as Record<string, string>)[k] ?? k;

    it('impulso: il nameIt in italiano, il nome inglese in inglese (impulseName resta inglese)', () => {
        const impulse = { impulseName: 'Dash of Herbs', nameParts: [{ en: 'Dash of Herbs', it: 'Pizzico d\'Erbe' }] };
        expect(impulseWindowTitle(impulse, tIt, 'it')).toBe('Pizzico d\'Erbe');
        expect(impulseWindowTitle(impulse, k => k, 'en')).toBe('Dash of Herbs');
    });

    it('Esplosione: nome e elemento dalle chiavi i18n; senza nameParts il nome com\'è', () => {
        const blast = { impulseName: 'Elemental Blast (Fire)', nameParts: [{ k: 'impulse.elementalBlast' }, { s: ' (' }, { k: 'traits.fire' }, { s: ')' }] };
        expect(impulseWindowTitle(blast, tIt, 'it')).toBe(`${tIt('impulse.elementalBlast')} (${tIt('traits.fire')})`);
        expect(impulseWindowTitle(blast, tIt, 'it')).not.toMatch(/Elemental Blast/);
        expect(impulseWindowTitle({ impulseName: 'Old Roll' }, tIt, 'it')).toBe('Old Roll');
    });
});

describe('B305: il titolo del bottone riflette le spunte armate come il tiro (senza consumarle)', () => {
    afterEach(() => clearArmedModifiers());

    it('Inno armato +1: titolo «2d6+1 fuoco», come la formula del tiro; la spunta resta armata finché non si tira', () => {
        const split = splitImpulseDamage(extractTypedImpulseDamageParts('Deals @Damage[2d6[fire]] damage.'), 0);
        setArmedModifier(anthem, true);
        expect(formatImpulseDamageTitle(split, false, 'it')).toBe('2d6+1 fuoco');
        expect(formatImpulseDamageTitle(split, true, 'it')).toBe('(2d6+1 fuoco)×2');
        expect(getArmedModifiers()).toHaveLength(1);
        expect(armImpulseDamage(split, false).formula).toBe('2d6+1');
        expect(formatImpulseDamageTitle(split, false, 'it')).toBe('2d6 fuoco');
    });

    it('critico: più termini tra parentesi col raddoppio, l\'extra del critico (non raddoppiato) fuori, come il tiro', () => {
        const split = splitImpulseDamage(extractTypedImpulseDamageParts('Deals @Damage[2d6[fire]] damage and @Damage[1d4[persistent,fire]] damage.'), 0);
        const critOnly: OptionalRollModifier = { id: 'crit-extra', name: 'Crit extra', bonus: 0, dice: '1d6', bonusType: 'untyped', selectors: ['impulse-damage'], conditions: [], source: 'Crit extra', critical: true };
        setArmedModifier(critOnly, true);
        expect(formatImpulseDamageTitle(split, true, 'it')).toBe('(2d6 fuoco + 1d4 fuoco persistente)×2 + 1d6');
        expect(armImpulseDamage(split, true).formula).toContain('+1d6');
        // sul tiro normale l'extra del critico non c'è
        expect(formatImpulseDamageTitle(split, false, 'it')).toBe('2d6 fuoco + 1d4 fuoco persistente');
    });

    it('9d10 + 7d4 persistente con Inno armato: «9d10+1 + 7d4» come il tiro (il +1 solo sull\'iniziale)', () => {
        const split = splitImpulseDamage([{ formula: '9d10', persistent: false }, { formula: '7d4', persistent: true }], 0);
        setArmedModifier(anthem, true);
        const title = formatImpulseDamageTitle(split, false, 'en');
        expect(title).toBe('9d10+1 + 7d4');
        expect(armImpulseDamage(split, false).formula).toBe(title);
    });

    it('spunta di un\'altra finestra (altro scope): non entra nel titolo, come non entra nel tiro', () => {
        const character: Character = { ...createEmptyCharacter(), classId: getClassIdByName('Bard')!, level: 18 };
        const mine = getCourageousAnthemScopedRollModifiers(character, 'impulse', 'impulse:Mine', 0);
        const other = getCourageousAnthemScopedRollModifiers(character, 'impulse', 'impulse:Other', 0);
        other.modifiers.forEach(m => setArmedModifier(m, true));
        const split = { ...splitImpulseDamage(extractTypedImpulseDamageParts('Deals @Damage[2d6[fire]] damage.'), 0), scopeKey: mine.scopeKey };
        expect(formatImpulseDamageTitle(split, false, 'it')).toBe('2d6 fuoco');
        expect(armImpulseDamage(split, false).formula).toBe('2d6');
    });

    it('Retch Rust reale (Bardo 18 con Inno armato): titolo = formula del tiro, con i tipi', () => {
        const feat = getFeats().find(f => f.name === 'Retch Rust')!;
        const character: Character = { ...createEmptyCharacter(), classId: getClassIdByName('Bard')!, level: 18 };
        const parts = extractTypedImpulseDamageParts(feat.rawDescription || feat.description)
            .map(p => ({ ...p, formula: cleanImpulseFormula(simplifyFoundryFormula(p.formula, character)) }));
        const anthemMods = getCourageousAnthemScopedRollModifiers(character, 'impulse', `impulse:${feat.name}`, 0);
        const split = { ...splitImpulseDamage(parts, 0), scopeKey: anthemMods.scopeKey };
        anthemMods.modifiers.filter(m => m.selectors[0] === 'impulse-damage').forEach(m => setArmedModifier(m, true));
        const title = formatImpulseDamageTitle(split, false, 'en');
        const rolled = armImpulseDamage(split, false).formula;
        // stessi termini del tiro, nello stesso ordine, ognuno seguito dal suo tipo
        expect(title.split(' + ').map(t => t.split(' ')[0])).toEqual(rolled.split(' + '));
        expect(rolled).toMatch(/\+1 \+ /);
        expect(title).toMatch(/ persistent /);
    });
});

describe('B420: Estrarre l\'Elemento (Extract Element), description reale', () => {
    // description: "The target takes @Damage[(ceil(@actor.level/2))d4[untyped]] damage (with no damage type)"
    const action = () => {
        const a = getActions().find(x => x.name === 'Extract Element');
        expect(a).toBeDefined();
        return a!;
    };

    it('il danno è davvero senza tipo (lo dice il testo): una sola parte, tipo "untyped", non persistente', () => {
        const a = action();
        expect(a.rawDescription).toMatch(/with no damage type/);
        const parts = extractTypedImpulseDamageParts(a.rawDescription || a.description);
        expect(parts).toHaveLength(1);
        expect(parts[0].damageType).toBe('untyped');
        expect(parts[0].persistent).toBe(false);
    });

    it('al 5° livello: 3d4 (ceil(5/2)); titolo «3d4 senza tipo» in italiano, «3d4 untyped» in inglese', () => {
        const a = action();
        const parts = extractTypedImpulseDamageParts(a.rawDescription || a.description)
            .map(p => ({ ...p, formula: cleanImpulseFormula(simplifyFoundryFormula(p.formula, { level: 5 } as Character)) }));
        const split = splitImpulseDamage(parts, 0);
        expect(split.damage).toBe('3d4');
        expect(split.damageType).toBe('untyped');
        expect(formatImpulseDamageTitle(split, false, 'it')).toBe('3d4 senza tipo');
        expect(formatImpulseDamageTitle(split, false, 'en')).toBe('3d4 untyped');
    });
});
