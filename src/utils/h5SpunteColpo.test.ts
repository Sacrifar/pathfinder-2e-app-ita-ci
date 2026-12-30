/**
 * Lotto H5 (L3 e L4 del triage 251): le spunte d'azione di un talento che aggiungono dadi al Colpo (Draining Strike, Exude Demonic Corruption), lette sul risultato visto al tavolo:
 * la riga del Colpo con la spunta accesa e spenta. Draining Strike: «you can destroy a thrall ... to have your Strike deal an additional 1d6 spirit damage; at 10th and 18th level
 * you can destroy up to one additional thrall ... for each additional thrall destroyed»: i dadi sono il numero degli schiavi distrutti (1, 2 dal 10°, 3 dal 18°).
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat, type EquippedItem } from '../types';
import { groupsForPanel, collectSituationalEffects } from './situationalEffects';
import { buildWeaponStrikeView } from './weaponStrikeView';
import { armedStrikeDamage } from './optionalRollStore';
import { getFeats, getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { setSituationToggle } from './situationalToggles';
import { listFeatDailyPicks, setFeatDailyPick } from './featDailyPicks';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { persistentStrikeButtons } from './persistentStrikeRolls';
import { STRIKE_TRAIT_TOGGLES } from './strikeTraitToggles';
import { spendSingleUseStrikeToggles } from './strikeTraitSpend';

const featEntry = (name: string): CharacterFeat => {
    const f = getFeats().find(x => x.name === name);
    if (!f) throw new Error(`feat ${name} not found`);
    return { featId: f.rawId || f.id, level: Number(f.level) || 1, source: 'class', slotType: 'class' } as CharacterFeat;
};
const build = (name: string, level: number): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level, feats: [featEntry(name),
        ...(name === 'Death from Above' ? [featEntry('Verduran Shadow Dedication')] : []),
        ...(name === 'Exude Demonic Corruption' ? [featEntry('Living Vessel Dedication')] : [])],
    equipment: [{ id: getWeapons().find(w => w.name === 'Longsword')!.id, name: 'Longsword', quantity: 1, bulk: 1, wielded: { hands: 1 } } as never],
} as Character);
const on = (c: Character, atom: string) => recalculateCharacter(setSituationToggle(c, atom, true));
/** La riga del danno della spada lunga come la mostra la carta */
const line = (c: Character) => {
    const item = getEquippedStrikeItems(c, getWeapons()).find(i => (i as { id?: string }).id !== 'fist')!;
    return getStrikeLine(c, item, { language: 'en', t: k => k }).damageText;
};

function damage(c: Character, name: string) {
    const item = getEquippedStrikeItems(c, getWeapons()).find(i => i.name === 'Longsword')!;
    const { view, weapon } = buildWeaponStrikeView(c, item.weaponData, item as EquippedItem, item.isTwoHanded, () => '');
    const ticks = (view.optionalModifiers ?? []).filter(m => m.source === name);
    const roll = armedStrikeDamage('damage', view.damage, view.existingBonuses?.damage ?? [],
        undefined, 1, m => m.source === name, false, weapon.damageType, ticks);
    const bow = getWeapons().find(w => w.name === 'Longbow')!;
    expect(getWeaponOptionalModifiers(c, bow, undefined, undefined, 'bow').filter(m => m.source === name)).toEqual([]);
    return { ticks, formula: roll.formula, base: view.damage };
}

it.each([[1, 1], [10, 2], [18, 3]])('Vicious Swing al %i° aggiunge solo %id8 con la spunta del Colpo', (level, dice) => {
    const c = build('Vicious Swing', level);
    const { groups } = collectSituationalEffects(c);
    expect.soft(groups.map(g => g.toggle)).not.toContain('vicious-swing');
    expect.soft(groupsForPanel(groups).map(g => g.toggle)).not.toContain('vicious-swing');
    const base = damage(c, 'Vicious Swing').base;
    for (const pg of [c, on(c, 'vicious-swing')]) {
        const strike = damage(pg, 'Vicious Swing');
        expect.soft(strike.base).toBe(base);
        expect.soft(strike.ticks.map(m => m.id)).toEqual([expect.stringMatching(/fighter:vicious-swing$/)]);
        expect.soft(strike.formula).toBe(base + '+' + dice + 'd8');
    }
});

describe('Draining Strike: +Nd6 spirituale con la spunta, N = schiavi distrutti', () => {
    it('spenta: niente; accesa con la scelta predefinita (1 schiavo): +1d6 spirituale', () => {
        const c = build('Draining Strike', 10);
        expect(line(c)).not.toContain('spirit');
        expect(line(on(c, 'draining-strike'))).toMatch(/\+1d6 spirit/);
    });
    it('con 2 schiavi scelti (dal 10° livello): +2d6; con 3 (dal 18°): +3d6', () => {
        const c = build('Draining Strike', 10);
        const [pick] = listFeatDailyPicks(c);
        expect(pick).toMatchObject({ flag: 'drainingStrike', options: ['1', '2'], value: '1' });
        const two = recalculateCharacter(setFeatDailyPick(c, pick.featId, pick.flag, '2'));
        expect(line(on(two, 'draining-strike'))).toMatch(/\+2d6 spirit/);
        const high = build('Draining Strike', 18);
        const [pickHigh] = listFeatDailyPicks(high);
        expect(pickHigh.options).toEqual(['1', '2', '3']);
        expect(line(on(recalculateCharacter(setFeatDailyPick(high, pickHigh.featId, pickHigh.flag, '3')), 'draining-strike'))).toMatch(/\+3d6 spirit/);
    });
    it('livello: al 2° (livello del talento) solo uno schiavo; sotto il livello del talento niente', () => {
        const low = build('Draining Strike', 2);
        // una sola scelta possibile: nessuna scelta da offrire, la spunta da' comunque 1d6
        expect(listFeatDailyPicks(low)).toHaveLength(0);
        expect(line(on(low, 'draining-strike'))).toMatch(/\+1d6 spirit/);
        const below = recalculateCharacter({ ...low, level: 1 } as Character);
        expect(line(on(below, 'draining-strike'))).not.toContain('spirit');
    });
});

describe('Death from Above: deadly d8 e dadi extra solo sul Colpo dopo il balzo, con l\'esito scelto (description di Pathfinder #201)', () => {
    const full = (c: Character, weaponName = 'Longsword') => {
        const w = getWeapons().find(x => x.name === weaponName)!;
        const item = getEquippedStrikeItems(c, getWeapons()).find(i => (i as { id?: string }).id === w.id)!;
        const l = getStrikeLine(c, item, { language: 'en', t: k => k });
        return { text: l.damageText, traits: l.strikeTraits ?? [] };
    };
    const pick = (c: Character, value: string) => { const [p] = listFeatDailyPicks(c); return recalculateCharacter(setFeatDailyPick(c, p.featId, p.flag, value)); };
    it('il dado contundente del successo critico entra una volta sola senza una seconda spunta sul tiro', () => {
        const c = pick(build('Death from Above', 10), 'critical-success');
        for (const pg of [c, on(c, 'death-from-above'), on(pick(c, 'success'), 'death-from-above')]) {
            const strike = damage(pg, 'Death from Above');
            expect.soft(strike.ticks.map(m => m.id)).toEqual([]);
            expect.soft(strike.formula).toBe(strike.base);
        }
        expect(full(on(c, 'death-from-above')).text.match(/1d6 bludgeoning/g)).toHaveLength(1);
    });
    it('spenta, anche con «successo critico» scelto: niente dadi extra e niente letale (prima il +1d8 era acceso su ogni Colpo)', () => {
        const c = pick(build('Death from Above', 10), 'critical-success');
        expect(full(c).text).not.toContain('bludgeoning');
        expect(full(c).traits).not.toContain('deadly-d8');
    });
    it('accesa con l\'esito «successo» (predefinito): letale d8, nessun dado extra', () => {
        const c = on(build('Death from Above', 10), 'death-from-above');
        expect(full(c).traits).toContain('deadly-d8');
        expect(full(c).text).not.toContain('+1d6');
    });
    it('accesa con «successo critico»: letale d8 e +1d6 contundente (il d6 della description, non il d8 dei dati); 2d6 da maestro in Atletica, 3d6 da leggendario', () => {
        const c = on(pick(build('Death from Above', 10), 'critical-success'), 'death-from-above');
        expect(full(c).traits).toContain('deadly-d8');
        expect(full(c).text).toMatch(/\+1d6 bludgeoning/);
        const rank = (r: string) => ({ ...c, skills: c.skills.map(s => (s.name === 'Athletics' ? { ...s, proficiency: r } : s)) }) as Character;
        expect(full(rank('master')).text).toMatch(/\+2d6 bludgeoning/);
        expect(full(rank('legendary')).text).toMatch(/\+3d6 bludgeoning/);
    });
    it('«una sola volta»: il Colpo che apre la finestra spende la spunta (singleUse come Follow-Up Assault)', () => {
        expect(STRIKE_TRAIT_TOGGLES.find(d => d.slug === 'death-from-above')).toMatchObject({ singleUse: true, traits: ['deadly-d8'] });
    });
});

// Archives of Nethys, Skysunder: «divine retribution Strikes made with Skysunder gain the deadly d4 trait» (come Foundry); il dado in piu' a segno e' del dono generico
// «Divine Retribution» (GM Core). Il dono e' un'azione: una riga del pannello situazionale, spesa dal Colpo
describe('Skysunder: «Divine Retribution»: il tratto micidiale d4 dell\'oggetto e il dado in piu\' del dono', () => {
    const skyCase = (toggled: boolean) => {
        const sky = getWeapons().find(w => w.name === 'Skysunder')!;
        const base = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 5, equipment: [{ id: sky.id, name: 'Skysunder', quantity: 1, bulk: 1, wielded: { hands: 1 } } as never] } as Character);
        const c = toggled ? recalculateCharacter(setSituationToggle(base, 'divine-retribution', true)) : base;
        const item = getEquippedStrikeItems(c, getWeapons()).find(i => (i as { id?: string }).id === sky.id)!;
        const wd = (item as unknown as { weaponData: Parameters<typeof getWeaponOptionalModifiers>[1] }).weaponData;
        return { traits: getStrikeLine(c, item, { language: 'en', t: k => k }).strikeTraits, tick: getWeaponOptionalModifiers(c, wd, undefined, undefined, 'k').find(m => m.source === 'Skysunder') };
    };
    it('riga spenta: niente dado e niente letale; riga accesa: +1d4 armato dal Colpo e tratto micidiale d4', () => {
        const off = skyCase(false);
        expect(off.tick).toBeUndefined();
        expect(off.traits).not.toContain('deadly-d4');
        const on = skyCase(true);
        expect(on.tick).toMatchObject({ dice: '1d4', conditions: [], armOnAttack: true });
        expect(on.traits).toContain('deadly-d4');
    });
});

describe('Piston Gauntlets: «an extra two dice of weapon damage» con l\'attivazione, dadi del dado dell\'arma', () => {
    // Fix QA giro I (#210): «piston-gauntlet» e' l'attivazione dell'arma (una riga del pannello situazionale, a uso singolo): spenta niente +2d4; accesa il +2d4 (il d4 dell'arma) e'
    // armato dal Colpo (nessuna condizione da confermare), solo su quel Colpo; dopo il Colpo la riga si spegne
    const gauntletCase = (toggled: boolean) => {
        const gauntlet = getWeapons().find(w => w.name === 'Piston Gauntlets')!;
        const base = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 13, equipment: [{ id: gauntlet.id, name: gauntlet.name, quantity: 1, bulk: 1, wielded: { hands: 1 } } as never] } as Character);
        const c = toggled ? recalculateCharacter(setSituationToggle(base, 'piston-gauntlet', true)) : base;
        const item = getEquippedStrikeItems(c, getWeapons()).find(i => (i as { id?: string }).id === gauntlet.id)!;
        const wd = (item as unknown as { weaponData: Parameters<typeof getWeaponOptionalModifiers>[1] }).weaponData;
        return { c, item, wd, tick: getWeaponOptionalModifiers(c, wd, undefined, undefined, 'k').find(m => m.source === 'Piston Gauntlets') };
    };
    it('riga spenta: niente +2d4; riga accesa: +2d4 armato dal Colpo senza condizioni; la formula senza spunta non cambia', () => {
        const off = gauntletCase(false);
        expect(off.tick).toBeUndefined();
        const on = gauntletCase(true);
        expect(on.tick).toMatchObject({ dice: '2d4', conditions: [], armOnAttack: true });
        expect(getStrikeLine(on.c, on.item, { language: 'en', t: k => k }).damageText).not.toMatch(/\+2d4/);
    });
    it('dopo il Colpo la riga si spegne (e il +2d4 sparisce)', () => {
        const on = gauntletCase(true);
        const spent = spendSingleUseStrikeToggles(on.c, on.wd as never);
        expect(spent).not.toBeNull();
        const item = getEquippedStrikeItems(spent!, getWeapons()).find(i => (i as { id?: string }).id === (on.item as { id?: string }).id)!;
        const wd = (item as unknown as { weaponData: Parameters<typeof getWeaponOptionalModifiers>[1] }).weaponData;
        expect(getWeaponOptionalModifiers(spent!, wd, undefined, undefined, 'k').find(m => m.source === 'Piston Gauntlets')).toBeUndefined();
    });
});

describe('Artery Map: 1d6 sanguinamento persistente (1d10 da leggendario in Medicina) con un\'arma del gruppo coltelli', () => {
    const dagger = (): Character => recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 8, feats: [featEntry('Artery Map'), featEntry('Lepidstadt Surgeon Dedication')],
        equipment: [{ id: getWeapons().find(w => w.name === 'Dagger')!.id, name: 'Dagger', quantity: 1, bulk: 0, wielded: { hands: 1 } } as never],
    } as Character);
    const buttons = (c: Character) => {
        const id = getWeapons().find(w => w.name === 'Dagger')!.id;
        const item = getEquippedStrikeItems(c, getWeapons()).find(i => (i as { id?: string }).id === id)!;
        const wd = (item as unknown as { weaponData: Parameters<typeof getWeaponOptionalModifiers>[1] }).weaponData;
        return persistentStrikeButtons(getWeaponOptionalModifiers(c, wd, undefined, undefined, 'k')).filter(b => b.source === 'Artery Map');
    };
    it('pulsante persistente 1d6 sanguinamento sul pugnale, con la condizione «bersaglio fuori guardia»', () => {
        const [b] = buttons(dagger());
        expect(b).toMatchObject({ kind: 'base', formula: '1d6', damageType: 'bleed' });
        expect(b.conditions).toContain('target:condition:off-guard');
    });
    it('legendario in Medicina: 1d10', () => {
        const c = dagger();
        const legendary = { ...c, skills: c.skills.map(s => (s.name === 'Medicine' ? { ...s, proficiency: 'legendary' } : s)) } as Character;
        expect(buttons(legendary)[0]).toMatchObject({ formula: '1d10', damageType: 'bleed' });
    });
});

describe('Exude Demonic Corruption: solo i Colpi in mischia («your melee Strikes deal an additional 1d6 poison damage»)', () => {
    it('con la spunta accesa un arco lungo (Colpo a distanza) non prende il veleno', () => {
        const bow = getWeapons().find(w => w.name === 'Longbow')!;
        const c = recalculateCharacter({
            ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 10, feats: [featEntry('Exude Demonic Corruption'), featEntry('Living Vessel Dedication')],
            equipment: [{ id: bow.id, name: 'Longbow', quantity: 1, bulk: 1, wielded: { hands: 2 } } as never],
        } as Character);
        const item = getEquippedStrikeItems(on(c, 'abyssal-corruption'), getWeapons()).find(i => (i as { id?: string }).id === bow.id)!;
        expect(getStrikeLine(on(c, 'abyssal-corruption'), item, { language: 'en', t: k => k }).damageText).not.toContain('poison');
    });
});

describe('Exude Demonic Corruption: +1d6 veleno con la spunta, 2d6 dal 14°, 3d6 dal 20°', () => {
    it.each([[8, '1d6'], [14, '2d6'], [20, '3d6']])('livello %i: +%s veleno', (level, dice) => {
        const c = build('Exude Demonic Corruption', level);
        expect(line(c)).not.toContain('poison');
        expect(line(on(c, 'abyssal-corruption'))).toContain(`+${dice} poison`);
    });
});
