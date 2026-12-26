/**
 * sf2 striking-un-dado: i dadi di striking (la runa, o la progressione automatica «Devastating Attacks») si aggiungono SOLO alle armi che hanno un dado
 * proprio, come Foundry (src/data/module/item/weapon/document.ts, preparazione dell'arma: `inherentDiceNumber === 1`). Una Ankylostar (3d6), una bomba
 * (Alchemist's Fire moderato, 2d8) o le radici di Cuore della Foresta (4d8) non crescono.
 * Testi: GM Core, runa striking: «A striking rune stores destructive magic in the weapon, increasing the weapon damage dice it deals to two instead of one»;
 * Devastating Attacks: «your weapon and unarmed Strikes deal two damage dice instead of one. This increases to three at 12th level and to four at 19th level».
 * Tutti i siti che contano i dadi di striking passano dalla stessa funzione (getStrikingDice, pf2e-math.ts).
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type EquippedItem } from '../types';
import { getFeats, getWeapons, type LoadedWeapon } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { calculateWeaponDamage, getStrikingDice, getStrikingGrade, weaponGainsStrikingDice } from './pf2e-math';
import { calculateDamageBreakdown, formatDamageInline } from './damageBreakdown';
import { getWeaponDamageDiceCount } from './fighterStrikeModifiers';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { getEnchantingShotModifiers } from './eldritchArcherFeats';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { getBestialPhysiqueStrikes, setPhysicalMutagen } from './alchemistPhysicalMutagens';
import { getStrikeTraits } from './championSanctification';

const weapon = (name: string): LoadedWeapon => {
    const w = getWeapons().find(x => x.name === name);
    if (!w) throw new Error(`weapon ${name} not found`);
    return w;
};
const fighter = (level: number, abp = false): Character =>
    ({ ...recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level } as Character), ...(abp ? { variantRules: { automaticBonusProgression: true } } : {}) }) as Character;
const rune = (strikingRune: string) => ({ strikingRune });
const featFor = (name: string) => {
    const f = getFeats().find(x => x.name === name);
    if (!f) throw new Error(`feat ${name} not found`);
    return { featId: f.rawId || f.id, level: Number(f.level) || 1, source: 'class' as const, slotType: 'class' as const };
};
const diceOf = (damage: string) => /^(\d+d\d+)/.exec(damage)![1];
const ankylostar = weapon('Ankylostar');
const bomb = weapon("Alchemist's Fire (Moderate)");
const longsword = weapon('Longsword');

describe('la regola: i dadi di striking solo con un dado proprio', () => {
    it('weaponGainsStrikingDice: un dado proprio si, più dadi no (bombe, Ankylostar, radici), danno senza dadi neutro', () => {
        expect(weaponGainsStrikingDice(longsword)).toBe(true);
        expect(weaponGainsStrikingDice(ankylostar)).toBe(false);
        expect(weaponGainsStrikingDice(bomb)).toBe(false);
        expect(weaponGainsStrikingDice({ damage: '4d8' })).toBe(false);
        expect(weaponGainsStrikingDice({ damage: '1d4' })).toBe(true);
        // un danno senza dado ('1', '3') o ignoto non prende dadi di striking: Foundry `die ? dice : 0` (document.ts:438)
        expect(weaponGainsStrikingDice({})).toBe(false);
        expect(weaponGainsStrikingDice({ damage: '3' })).toBe(false);
        expect(weaponGainsStrikingDice({ damage: '1' })).toBe(false);
        // il Mutageno Bestiale: «Striking runes don't modify the damage caused by these attacks» (tutte le qualita')
        expect(weaponGainsStrikingDice({ id: 'bestial-mutagen-claw', damage: '1d4' })).toBe(false);
        expect(weaponGainsStrikingDice({ id: 'bestial-mutagen-jaws', damage: '1d6' })).toBe(false);
    });
    it('getStrikingDice: la runa o la progressione (tabella di GM Core), mai per le armi a più dadi', () => {
        expect([undefined, 'striking', 'greaterStriking', 'majorStriking'].map(r => getStrikingDice(fighter(5), longsword, r))).toEqual([0, 1, 2, 3]);
        expect([1, 3, 4, 11, 12, 18, 19, 20].map(l => getStrikingDice(fighter(l, true), longsword))).toEqual([0, 0, 1, 1, 2, 2, 3, 3]);
        expect(getStrikingDice(fighter(5), ankylostar, 'greaterStriking')).toBe(0);
        expect(getStrikingDice(fighter(12, true), bomb)).toBe(0);
    });
});

describe('FL-14: una bomba non ha rune, nemmeno con un dado proprio (Player Core / GM Core: «As consumables, bombs can\'t have runes etched onto them»)', () => {
    const lesser = weapon("Alchemist's Fire (Lesser)");
    it('Fuoco dell\'Alchimista (Inferiore, 1d8): la runa striking salvata non dà dadi (grado 0), nemmeno greater', () => {
        expect(lesser.group).toBe('bomb');
        expect(getStrikingDice(fighter(12), lesser, 'greaterStriking')).toBe(0);
        expect(getStrikingGrade(fighter(12), 'greaterStriking', lesser)).toBe(0);
        expect(diceOf(calculateWeaponDamage(fighter(12), lesser, false, { runes: rune('greaterStriking') }))).toBe('1d8');
        // una voce senza `group` (non una bomba) con la stessa runa la prende ancora
        expect(getStrikingGrade(fighter(12), 'greaterStriking', { id: 'x' })).toBe(2);
    });
    it('la progressione automatica non è una runa: «your weapon and unarmed Strikes deal two damage dice instead of one» (GM Core), anche una bomba con un dado (Foundry: weapon/document.ts, inherentDiceNumber === 1)', () => {
        // al 12° «three dice» = 2 dadi in più dell'unico proprio
        expect(getStrikingDice(fighter(12, true), lesser)).toBe(2);
        expect(diceOf(calculateWeaponDamage(fighter(12, true), lesser, false))).toBe('3d8');
        // la bomba da più dadi non cresce, come prima
        expect(getStrikingDice(fighter(12, true), bomb)).toBe(0);
    });
    it('sul percorso vero (riga della scheda + tiro): la bomba Inferiore con greater striking resta 1d8; con la progressione al 12° 3d8 nella riga e nel tiro', () => {
        const entry = (w: LoadedWeapon, runes?: object) => ({ id: w.id, name: w.name, bulk: 0, wielded: { hands: 1 }, ...(runes ? { runes } : {}) }) as EquippedItem;
        const shownAndRolled = (c: Character, runes?: object) => {
            const withItem = { ...c, equipment: [...c.equipment, entry(lesser, runes)] };
            const item = getEquippedStrikeItems(withItem, getWeapons()).find(i => (i as { id?: string }).id === lesser.id)!;
            const line = getStrikeLine(withItem, item, { language: 'en', t: k => k });
            const traits = getStrikeTraits(item.weaponData.traits, c, item.weaponData, { hands: 1 });
            return [/^(\d+d\d+)/.exec(line.damageText)![1], diceOf(calculateWeaponDamage(c, { ...item.weaponData, traits }, false, { runes: line.weaponRunes as never }))];
        };
        expect(shownAndRolled(fighter(12), rune('greaterStriking'))).toEqual(['1d8', '1d8']);
        expect(shownAndRolled(fighter(12, true))).toEqual(['3d8', '3d8']);
        const breakdown = (c: Character, runes?: object) => formatDamageInline(calculateDamageBreakdown(c, lesser, false, entry(lesser, runes)));
        expect(breakdown(fighter(12), rune('greaterStriking'))).toMatch(/^1d8/);
        expect(breakdown(fighter(12, true))).toMatch(/^3d8/);
    });
    it('un\'arma da lancio non bomba con un dado cresce ancora (Dardo)', () => {
        expect(weaponGainsStrikingDice(weapon('Dart'))).toBe(true);
    });
});

describe('il tiro (calculateWeaponDamage)', () => {
    it('Ankylostar 3d6: greater striking e progressione al 12° non aggiungono dadi (prima 5d6)', () => {
        expect(diceOf(calculateWeaponDamage(fighter(12), ankylostar, false, { runes: rune('greaterStriking') }))).toBe('3d6');
        expect(diceOf(calculateWeaponDamage(fighter(12, true), ankylostar, false))).toBe('3d6');
    });
    it('bomba (Alchemist\'s Fire moderato 2d8): invariata con rune e progressione (prima 4d8)', () => {
        expect(diceOf(calculateWeaponDamage(fighter(12), bomb, false, { runes: rune('greaterStriking') }))).toBe('2d8');
        expect(diceOf(calculateWeaponDamage(fighter(12, true), bomb, false))).toBe('2d8');
    });
    it('spada lunga (un dado): invariata, prende i dadi con le rune e con la progressione', () => {
        expect(diceOf(calculateWeaponDamage(fighter(12), longsword, false, { runes: rune('greaterStriking') }))).toBe('3d8');
        const byLevel = [1, 3, 4, 5, 11, 12, 18, 19, 20].map(l => diceOf(calculateWeaponDamage(fighter(l, true), longsword, false)));
        expect(byLevel).toEqual(['1d8', '1d8', '2d8', '2d8', '2d8', '3d8', '3d8', '4d8', '4d8']);
    });
});

describe('percorso vero: la riga della scheda e il tiro con le rune risolte della riga', () => {
    const real = (c: Character, w: LoadedWeapon, runes: object | undefined) => {
        const entry: EquippedItem = { id: w.id, name: w.name, bulk: 0, wielded: { hands: 1 }, ...(runes ? { runes } : {}) } as EquippedItem;
        const withItem = { ...c, equipment: [...c.equipment, entry] };
        const item = getEquippedStrikeItems(withItem, getWeapons()).find(i => (i as { id?: string }).id === w.id)!;
        const line = getStrikeLine(withItem, item, { language: 'en', t: k => k });
        const traits = getStrikeTraits(item.weaponData.traits, c, item.weaponData, { hands: 1 });
        return { shown: /^(\d+d\d+)/.exec(line.damageText)![1], rolled: diceOf(calculateWeaponDamage(c, { ...item.weaponData, traits }, false, { runes: line.weaponRunes as never })) };
    };
    it('Ankylostar con greater striking, e con la progressione al 12°: 3d6 nella riga e nel tiro', () => {
        expect(real(fighter(12), ankylostar, rune('greaterStriking'))).toEqual({ shown: '3d6', rolled: '3d6' });
        expect(real(fighter(12, true), ankylostar, undefined)).toEqual({ shown: '3d6', rolled: '3d6' });
    });
    it('bomba moderata con greater striking: 2d8; la Lancia d\'alicorno (un dado proprio) cresce ancora: 3 dadi con greater striking e al 12° con la progressione (a una mano d6 di Giostra)', () => {
        expect(real(fighter(12), bomb, rune('greaterStriking'))).toEqual({ shown: '2d8', rolled: '2d8' });
        const alicorn = weapon('Alicorn Lance');
        expect(real(fighter(12), alicorn, rune('greaterStriking'))).toEqual({ shown: '3d6', rolled: '3d6' });
        expect(real(fighter(12, true), alicorn, undefined)).toEqual({ shown: '3d6', rolled: '3d6' });
    });
});

describe('Runic Optimization sul percorso vero: la riga e il tiro hanno lo stesso bonus fisso', () => {
    it('Runesmith 7 con Ankylostar e greater striking: la riga mostra lo stesso piatto del tiro, con il +3', () => {
        const runesmith = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Runesmith')!, level: 7 } as Character);
        const fixedOf = (r?: object) => {
            const entry: EquippedItem = { id: ankylostar.id, name: ankylostar.name, bulk: 0, wielded: { hands: 1 }, ...(r ? { runes: r } : {}) } as EquippedItem;
            const withItem = { ...runesmith, equipment: [...runesmith.equipment, entry] };
            const item = getEquippedStrikeItems(withItem, getWeapons()).find(i => (i as { id?: string }).id === ankylostar.id)!;
            const line = getStrikeLine(withItem, item, { language: 'en', t: k => k });
            const traits = getStrikeTraits(item.weaponData.traits, runesmith, item.weaponData, { hands: 1 });
            const rolled = calculateWeaponDamage(runesmith, { ...item.weaponData, traits }, false, { runes: line.weaponRunes as never });
            return { shown: Number(/^\d+d\d+(?:\+(\d+))?/.exec(line.damageText)![1] ?? 0), rolled: Number(/\+ (\d+)$/.exec(rolled)?.[1] ?? 0) };
        };
        const plain = fixedOf();
        const greater = fixedOf(rune('greaterStriking'));
        expect(greater.shown).toBe(greater.rolled);
        expect(greater.shown - plain.shown).toBe(3);
        expect(greater.rolled - plain.rolled).toBe(3);
    });
});

describe('la riga della scheda (calculateDamageBreakdown + formatDamageInline) segue il tiro', () => {
    const line = (c: Character, w: LoadedWeapon, runes?: object) =>
        formatDamageInline(calculateDamageBreakdown(c, w, false, { id: w.id, name: w.name, bulk: 0, ...(runes ? { runes } : {}) } as unknown as EquippedItem));
    it('Ankylostar e bomba: nessun dado di striking nella riga; spada lunga sì', () => {
        expect(line(fighter(12), ankylostar, rune('greaterStriking'))).toMatch(/^3d6/);
        expect(line(fighter(12, true), bomb)).toMatch(/^2d8/);
        expect(line(fighter(12), longsword, rune('greaterStriking'))).toMatch(/^3d8/);
        expect(line(fighter(12, true), longsword)).toMatch(/^3d8/);
    });
});

describe('gli altri siti che contavano i dadi di striking da soli passano dalla stessa regola', () => {
    it('getWeaponDamageDiceCount (Advantageous Assault, Dual-Handed Assault...): Ankylostar 3, spada lunga con greater striking 3', () => {
        expect(getWeaponDamageDiceCount(fighter(12), ankylostar, rune('greaterStriking') as never)).toBe(3);
        expect(getWeaponDamageDiceCount(fighter(12), longsword, rune('greaterStriking') as never)).toBe(3);
        expect(getWeaponDamageDiceCount(fighter(12, true), bomb)).toBe(2);
        expect(getWeaponDamageDiceCount(fighter(12, true), longsword)).toBe(3);
    });
    it('le spunte per dado dell\'arma (Vigorosa, 2° attacco): su un\'arma con 2 dadi proprie il bonus e\' 2, non 4', () => {
        const multi = { ...longsword, damage: '2d8', traits: [...longsword.traits, 'forceful'] };
        const second = (c: Character, runes?: object) => getWeaponOptionalModifiers(c, multi, runes as never, undefined, 'test:multi').find(m => m.id.endsWith('trait-forceful-2'))!.bonus;
        expect(second(fighter(12), rune('greaterStriking'))).toBe(2);
        expect(second(fighter(12, true))).toBe(2);
        const one = { ...multi, damage: '1d8' };
        const secondOne = (c: Character, runes?: object) => getWeaponOptionalModifiers(c, one, runes as never, undefined, 'test:one').find(m => m.id.endsWith('trait-forceful-2'))!.bonus;
        expect(secondOne(fighter(12), rune('greaterStriking'))).toBe(3);
        expect(secondOne(fighter(12, true))).toBe(3);
    });
    it('Enchanting Shot (Arciere Eldritch): max(2, dadi dell\'arma): 3d6 con greater striking o con la progressione al 12° (prima la progressione era ignorata)', () => {
        // il talento (8°) chiede la Dedizione (6°): la scheda con la progressione a 2 dadi (4-11) sta all'8°, il primo livello lecito
        const archer = (c: Character) => ({ ...c, feats: [{ featId: 'eldritch-archer-dedication', level: 6, source: 'class' }, { featId: 'enchanting-shot', level: 8, source: 'class' }] }) as unknown as Character;
        const bow = weapon('Longbow');
        const dice = (c: Character, runes?: object) => getEnchantingShotModifiers(archer(c), bow, runes as never)[0].dice;
        expect(dice(fighter(12), rune('greaterStriking'))).toBe('3d6');
        expect(dice(fighter(12, true))).toBe('3d6');
        expect(dice(fighter(8, true))).toBe('2d6');
        expect(dice(fighter(12))).toBe('2d6');
    });
});

describe('le formule @weapon delle capacità di classe su un\'arma a più dadi', () => {
    const fixedOf = (c: Character, w: LoadedWeapon, runes?: object) => Number(calculateWeaponDamage(c, w, false, { runes: runes as never }).split('+')[1]?.trim() ?? 0);
    const runesmith = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Runesmith')!, level: 7 } as Character);
    it('Runic Optimization (Runesmith 7) usa il GRADO della runa, non i dadi aggiunti: Ankylostar con greater striking +3 (aveva perso il bonus), spada lunga +3, striking +2', () => {
        const gain = (w: LoadedWeapon, r?: object) => fixedOf(runesmith, w, r) - fixedOf(runesmith, w, undefined);
        expect(gain(ankylostar, rune('greaterStriking'))).toBe(3);
        expect(gain(ankylostar, rune('striking'))).toBe(2);
        // FL-14: una bomba non ha rune («As consumables, bombs can't have runes etched onto them»): il grado è 0 anche per le capacità di classe
        expect(gain(bomb, rune('greaterStriking'))).toBe(0);
        expect(gain(longsword, rune('greaterStriking'))).toBe(3);
        expect(gain(longsword, rune('striking'))).toBe(2);
        expect(fixedOf(runesmith, ankylostar, undefined)).toBe(fixedOf(runesmith, ankylostar, {}));
    });
    it('Implement\'s Empowerment (Taumaturgo, +2 per dado dell\'arma) conta i dadi dell\'arma: Ankylostar con greater striking +6 (3 dadi), non +10', () => {
        const held = (c: Character) => ({ ...c, activeToggles: ['implement-held'] }) as Character;
        const thaumaturge = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Thaumaturge')!, level: 1 } as Character);
        const gain = (w: LoadedWeapon, r?: object) => fixedOf(held(thaumaturge), w, r) - fixedOf(thaumaturge, w, r);
        expect(gain(ankylostar, rune('greaterStriking'))).toBe(6);
        expect(gain(longsword, rune('greaterStriking'))).toBe(6);
        expect(gain(longsword)).toBe(2);
    });
});

describe('danno senza dado: nessun dado di striking, nessuna spunta per dado gonfiata', () => {
    const blowgun = weapon('Blowgun');
    const acidFlask = weapon('Acid Flask (Lesser)');
    const tickOf = (c: Character, w: LoadedWeapon, runes?: object) =>
        getWeaponOptionalModifiers(c, { ...w, traits: [...w.traits, 'forceful'] }, runes as never, undefined, `test:${w.id}`).find(m => m.id.endsWith('trait-forceful-2'));
    it('i dati: la cerbottana e il Flacone di Acido hanno un danno senza dado', () => {
        expect(/^\d+d\d+$/.test(blowgun.damage)).toBe(false);
        expect(/^\d+d\d+$/.test(acidFlask.damage)).toBe(false);
    });
    it('cerbottana con major striking e Flacone di Acido con la progressione al 12°: nessun dado di striking, la spunta Vigorosa non e\' gonfiata (conta il dado di partenza: 1, come `damage.dice` di Foundry)', () => {
        expect(getStrikingDice(fighter(12), blowgun, 'majorStriking')).toBe(0);
        expect(getStrikingDice(fighter(12, true), acidFlask)).toBe(0);
        expect(tickOf(fighter(12), blowgun, rune('majorStriking'))!.bonus).toBe(1);
        expect(tickOf(fighter(12, true), acidFlask)!.bonus).toBe(1);
    });
    it('il conteggio e\' quello dei dati (come `damage.dice` di Foundry): un\'arma con 0 dadi, la Bomba Atrofizzante, non ha la spunta per dado', () => {
        const atrophy = weapon('Atrophy Bomb (Greater)');
        expect(atrophy.damage).toBe('0null');
        expect(tickOf(fighter(12, true), atrophy)).toBeUndefined();
        expect(tickOf(fighter(12), atrophy, rune('majorStriking'))).toBeUndefined();
    });
    it('il tiro somma la specializzazione da esperto (+2) alla base fissa, senza dadi di runa o progressione', () => {
        expect(calculateWeaponDamage(fighter(6), blowgun, false, { runes: rune('majorStriking') })).toBe('1');
        expect(calculateWeaponDamage(fighter(12), blowgun, false)).toBe('3');
        expect(calculateWeaponDamage(fighter(12), blowgun, false, { runes: rune('majorStriking') })).toBe('3');
        expect(calculateWeaponDamage(fighter(12, true), acidFlask, false)).toBe('3');
    });
});

describe('Mutageno Bestiale: «Striking runes don\'t modify the damage caused by these attacks» (descrizione di ogni qualita\')', () => {
    it('artiglio e fauci non prendono dadi di striking, né dalla runa né dalla progressione, a ogni qualita\' (anche la lesser a un dado)', () => {
        for (const level of [1, 3, 11, 17]) {
            const alchemist = setPhysicalMutagen(recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Alchemist')!, level } as Character), 'bestial', true);
            const strikes = getBestialPhysiqueStrikes(alchemist);
            expect(strikes.map(s => s.id), `livello ${level}`).toEqual(['bestial-mutagen-claw', 'bestial-mutagen-jaws']);
            for (const s of strikes) {
                const own = /^(\d+d\d+)/.exec(s.damage)![1];
                expect(diceOf(calculateWeaponDamage(alchemist, s, false, { runes: rune('majorStriking') })), `${s.id} L${level} runa`).toBe(own);
                expect(diceOf(calculateWeaponDamage({ ...alchemist, variantRules: { automaticBonusProgression: true } } as Character, s, false)), `${s.id} L${level} progressione`).toBe(own);
            }
        }
    });
    it('Runic Optimization (Runesmith 7) con Fasce con striking e artiglio del mutageno: nessun bonus (il grado e\' 0 sui Colpi del mutageno); sulla spada lunga +3', () => {
        const runesmith = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Runesmith')!, level: 7 } as Character);
        const withMutagen = setPhysicalMutagen(runesmith, 'bestial', true);
        const claw = getBestialPhysiqueStrikes(withMutagen).find(s => s.id === 'bestial-mutagen-claw')!;
        const fixedOf = (c: Character, w: LoadedWeapon, runes?: object) => Number(calculateWeaponDamage(c, w, false, { runes: runes as never }).split('+')[1]?.trim() ?? 0);
        const handwraps = rune('greaterStriking');
        expect(fixedOf(withMutagen, claw, handwraps) - fixedOf(withMutagen, claw)).toBe(0);
        expect(getStrikingGrade(withMutagen, 'greaterStriking', claw)).toBe(0);
        expect(getStrikingGrade(withMutagen, 'greaterStriking', longsword)).toBe(2);
        expect(fixedOf(withMutagen, longsword, handwraps) - fixedOf(withMutagen, longsword)).toBe(3);
    });
    it('un Colpo a un dado qualsiasi (spada lunga) prende ancora i dadi: la regola e\' del solo mutageno', () => {
        const alchemist = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Alchemist')!, level: 3 } as Character);
        expect(diceOf(calculateWeaponDamage(alchemist, longsword, false, { runes: rune('greaterStriking') }))).toBe('3d8');
    });
});

describe('Aerial Piledriver (Monaco): i dadi dell\'arma senza i dadi di striking su un Colpo a più dadi', () => {
    it('Colpo a mani nude con 2d6 propri e greater striking: 2d6 (non 4d6); con un dado proprio 3d6', () => {
        const monk = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Monk')!, level: 12, feats: [featFor('Wrestler Dedication'), featFor('Aerial Piledriver')] } as Character);
        const strike = (damage: string) => ({ ...longsword, id: 'unarmed-test', category: 'unarmed', damage, traits: [] }) as LoadedWeapon;
        const tick = (damage: string) => getWeaponOptionalModifiers(monk, strike(damage), rune('greaterStriking') as never, undefined, 'test:piledriver').find(m => m.id.endsWith('strike-aerial-piledriver'))?.dice;
        expect(tick('2d6')).toBe('2d6');
        expect(tick('1d6')).toBe('3d6');
    });
});
