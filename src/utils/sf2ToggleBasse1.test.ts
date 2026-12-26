/**
 * sf2 toggle basse, lotto 1: Follow-Up Assault e Toppling Dance (spunta del pannello che da' tratti ai Colpi in mischia),
 * Staggering Fire e Slay (spunta sul tiro dell'arma con promemoria).
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat, type EquippedItem } from '../types';
import { getFeats, getWeapons } from '../data/pf2e-loader';
import { ancestries } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { collectSituationalEffects } from './situationalEffects';
import { setSituationToggle } from './situationalToggles';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { hasActiveRageState, stopRaging } from './barbarianRage';
import { autoArmOnAttack } from './weaponTraitTicks';
import { strikeTraitTogglesSpentBy } from './strikeTraitToggles';
import { spendSingleUseStrikeToggles } from './strikeTraitSpend';
import { clearArmedModifiers, finishCastModifiers, getArmedForScope, markAutoArmed, resetAutoArmed, setArmedModifier, wasAutoArmed } from './optionalRollStore';
import { en } from '../i18n/en';
import { it as itDict } from '../i18n/it';
import { weaponCriticalDamage } from './weaponCriticalDamage';
import { fatalDieOf } from './diceFormula';
import { getStrikeTraits } from './championSanctification';

const featEntry = (name: string): CharacterFeat => {
    const f = getFeats().find(x => x.name === name);
    if (!f) throw new Error(`feat ${name} not found`);
    return { featId: f.rawId || f.id, level: Number(f.level) || 1, source: 'class', slotType: 'class' };
};
const build = (cls: string, level: number, featNames: string[], over: Partial<Character> = {}): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName(cls)!, level, feats: featNames.map(featEntry), ...over } as Character);
const weapon = (name: string) => getWeapons().find(w => w.name === name)!;
const on = (c: Character, toggle: string) => recalculateCharacter(setSituationToggle(c, toggle, true));
const group = (c: Character, toggle: string) => collectSituationalEffects(c).groups.find(g => g.toggle === toggle);

/** I tratti del Colpo come li mostra la scheda (getStrikeLine passa da getStrikeTraits) */
const strikeTraits = (c: Character, name: string): string[] => {
    const w = weapon(name);
    const entry: EquippedItem = { id: w.id, name: w.name, bulk: 0, wielded: { hands: 1 } };
    const withItem = { ...c, equipment: [...c.equipment, entry] };
    const item = getEquippedStrikeItems(withItem, getWeapons()).find(i => (i as { id?: string }).id === w.id)!;
    expect(item).toBeDefined();
    return getStrikeLine(withItem, item, { language: 'en', t: k => k }).strikeTraits;
};

describe('Follow-Up Assault (Barbaro 8): il Colpo in mischia prende backswing e forceful', () => {
    const c = build('Barbarian', 8, ['Follow-Up Assault']);
    it('spunta spenta: la spada lunga resta com\'e\'', () => {
        const t = strikeTraits(c, 'Longsword');
        expect(t).not.toContain('backswing');
        expect(t).not.toContain('forceful');
    });
    it('spunta accesa: backswing e forceful sui Colpi in mischia, non su quelli a distanza', () => {
        const t = strikeTraits(on(c, 'follow-up-assault'), 'Longsword');
        expect(t).toEqual(expect.arrayContaining(['backswing', 'forceful']));
        const bow = strikeTraits(on(c, 'follow-up-assault'), 'Shortbow');
        expect(bow).not.toContain('backswing');
        expect(bow).not.toContain('forceful');
    });
    it('senza il talento la spunta non esiste e i tratti non cambiano', () => {
        const none = build('Barbarian', 8, []);
        expect(group(none, 'follow-up-assault')).toBeUndefined();
        expect(strikeTraits(on(none, 'follow-up-assault'), 'Longsword')).not.toContain('backswing');
    });
    it('la spunta sta nel pannello', () => {
        const g = group(c, 'follow-up-assault')!;
        expect(g.on).toBe(false);
        expect(g.effects).toHaveLength(1);
        expect(group(on(c, 'follow-up-assault'), 'follow-up-assault')!.on).toBe(true);
    });
});

describe('Toppling Dance (Halfling 13): i Colpi in mischia prendono il tratto trip', () => {
    const halfling = ancestries.find(a => a.name === 'Halfling')!;
    const c = build('Fighter', 13, ['Toppling Dance'], { ancestryId: halfling.id });
    it('spenta: niente trip; accesa: trip sul Colpo in mischia, non a distanza', () => {
        expect(strikeTraits(c, 'Longsword')).not.toContain('trip');
        expect(strikeTraits(on(c, 'toppling-dance'), 'Longsword')).toContain('trip');
        expect(strikeTraits(on(c, 'toppling-dance'), 'Shortbow')).not.toContain('trip');
    });
    it('gruppo nel pannello; assente senza il talento', () => {
        expect(group(c, 'toppling-dance')!.on).toBe(false);
        expect(group(build('Fighter', 13, [], { ancestryId: halfling.id }), 'toppling-dance')).toBeUndefined();
    });
});

describe('Follow-Up Assault: solo in Ira (tratto rage)', () => {
    const c = build('Barbarian', 8, ['Follow-Up Assault']);
    it('accendere la spunta accende l\'Ira (come Guard\'s Fury) e i tratti valgono', () => {
        const raging = on(c, 'follow-up-assault');
        expect(hasActiveRageState(raging)).toBe(true);
        expect(strikeTraits(raging, 'Longsword')).toEqual(expect.arrayContaining(['backswing', 'forceful']));
    });
    it('finita l\'Ira i tratti spariscono e la spunta si spegne da sola; nessun gruppo acceso fuori Ira', () => {
        const raging = on(c, 'follow-up-assault');
        const ended = recalculateCharacter(stopRaging(raging));
        expect(strikeTraits(ended, 'Longsword')).not.toContain('backswing');
        expect(ended.activeToggles ?? []).not.toContain('follow-up-assault');
        expect(group(ended, 'follow-up-assault')!.on).toBe(false);
    });
    it('una spunta rimasta nei dati senza Ira non da\' tratti', () => {
        const stale = { ...c, activeToggles: ['follow-up-assault'] } as Character;
        expect(strikeTraits(stale, 'Longsword')).not.toContain('forceful');
    });
});

describe('Tratti backswing e forceful: spunte sul tiro per OGNI arma che li ha', () => {
    const base = build('Fighter', 8, []);
    const forcefulSword = { ...weapon('Longsword'), traits: [...weapon('Longsword').traits, 'forceful'] };
    const backswingAxe = { ...weapon('Longsword'), traits: [...weapon('Longsword').traits, 'backswing'] };
    const mods = (w: typeof forcefulSword, runes?: { strikingRune?: string }, c: Character = base) =>
        getWeaponOptionalModifiers(c, w, runes as never, undefined, `test:${w.id}`);
    const find = (m: ReturnType<typeof mods>, part: string) => m.find(x => x.id.includes(part));

    it('forceful: +1 per dado al 2° attacco, +2 per dado dal 3° (circostanza, sul danno), con striking e greater striking', () => {
        for (const [rune, dice] of [[undefined, 1], ['striking', 2], ['greaterStriking', 3], ['majorStriking', 4]] as const) {
            const m = mods(forcefulSword, rune ? { strikingRune: rune } : undefined);
            const second = find(m, 'trait-forceful-2')!;
            const third = find(m, 'trait-forceful-3')!;
            expect([second.bonus, second.bonusType, second.selectors]).toEqual([dice, 'circumstance', ['damage']]);
            expect([third.bonus, third.bonusType]).toEqual([2 * dice, 'circumstance']);
            // manuali: il numero dell'attacco col MAP e' quello di qualunque arma, la regola conta gli attacchi con QUEST'arma
            expect(second.armOnAttack).toBeFalsy();
            expect(third.armOnAttack).toBeFalsy();
        }
    });
    it('le due spunte forceful sono alternative (exclusiveWith con id dell\'arma)', () => {
        const m = mods(forcefulSword);
        expect(find(m, 'trait-forceful-2')!.exclusiveWith).toEqual([find(m, 'trait-forceful-3')!.id]);
        expect(find(m, 'trait-forceful-3')!.exclusiveWith).toEqual([find(m, 'trait-forceful-2')!.id]);
    });
    it('backswing: +1 circostanza all\'attacco, spunta (mai fissa); senza il tratto niente', () => {
        const b = find(mods(backswingAxe), 'trait-backswing')!;
        expect([b.bonus, b.bonusType, b.selectors]).toEqual([1, 'circumstance', ['attack']]);
        expect(b.armOnAttack).toBeFalsy();
        const plain = mods(weapon('Longsword')).map(x => x.id).join(' ');
        expect(plain).not.toMatch(/trait-backswing|trait-forceful/);
    });
    it('Follow-Up Assault su un\'arma senza i tratti: backswing e forceful valgono, e il backswing si arma da solo (segue sempre un Colpo mancato)', () => {
        const raging = on(build('Barbarian', 8, ['Follow-Up Assault']), 'follow-up-assault');
        const m = mods(weapon('Longsword'), { strikingRune: 'striking' }, raging);
        expect(find(m, 'trait-backswing')!.armOnAttack).toBe(true);
        expect(find(m, 'trait-forceful-2')!.bonus).toBe(2);
        expect(find(m, 'trait-forceful-3')!.bonus).toBe(4);
    });
    it('il tiro d\'attacco non arma ne\' spegne le spunte forceful: restano a mano (una spunta accesa dal giocatore resta accesa)', () => {
        const m = mods(forcefulSword).filter(x => x.id.includes('trait-'));
        const done = new Set<string>();
        expect(autoArmOnAttack(m, id => done.has(id))).toEqual([]);
        clearArmedModifiers();
        try {
            const second = mods(forcefulSword).find(x => x.id.includes('trait-forceful-2'))!;
            setArmedModifier(second, true);
            autoArmOnAttack(m, id => done.has(id)).forEach(t => setArmedModifier(t, true)); // cio' che fa il tiro d'attacco
            expect(getArmedForScope(`test:${forcefulSword.id}`).map(x => x.id)).toEqual([second.id]);
        } finally {
            clearArmedModifiers();
        }
    });
    it('Backswing con Follow-Up: armato dal primo tiro d\'attacco, UNA volta per finestra dadi: il giocatore lo toglie e non rientra', () => {
        const raging = on(build('Barbarian', 8, ['Follow-Up Assault']), 'follow-up-assault');
        const m = mods(weapon('Longsword'), undefined, raging);
        const done = new Set<string>();
        const first = autoArmOnAttack(m, id => done.has(id));
        expect(first.map(x => x.id.split('|')[1])).toEqual(['trait-backswing']);
        first.forEach(t => done.add(t.id));
        expect(autoArmOnAttack(m, id => done.has(id))).toEqual([]);
    });
    it('percorso vero: apri → arma → il giocatore la toglie → chiudi (finishCastModifiers) → riapri: il backswing si arma di nuovo', () => {
        const raging = on(build('Barbarian', 8, ['Follow-Up Assault']), 'follow-up-assault');
        const m = mods(weapon('Longsword'), undefined, raging);
        const scope = `test:${weapon('Longsword').id}`;
        const attackRoll = () => { // cio' che fa il tiro d'attacco nella finestra dadi (GlobalDiceDisplay)
            for (const t of autoArmOnAttack(m, wasAutoArmed)) { setArmedModifier(t, true); markAutoArmed(t.id); }
        };
        clearArmedModifiers();
        try {
            resetAutoArmed(); // apertura della finestra dell'arma (useDiceRoller.openDiceBoxWithWeapon)
            attackRoll();
            const backswing = m.find(x => x.id.includes('trait-backswing'))!;
            expect(getArmedForScope(scope).map(x => x.id)).toEqual([backswing.id]);
            setArmedModifier(backswing, false); // il giocatore la toglie
            attackRoll(); // un secondo tiro nella stessa finestra non la rimette
            expect(getArmedForScope(scope)).toEqual([]);
            finishCastModifiers(); // chiusura della finestra (GlobalDiceDisplay.handleClose)
            expect(wasAutoArmed(backswing.id)).toBe(false);
            attackRoll(); // finestra successiva
            expect(getArmedForScope(scope).map(x => x.id)).toEqual([backswing.id]);
            // anche l'apertura di un'altra finestra (arma) la azzera senza passare dalla chiusura
            setArmedModifier(backswing, false);
            attackRoll();
            expect(getArmedForScope(scope)).toEqual([]);
            resetAutoArmed();
            attackRoll();
            expect(getArmedForScope(scope).map(x => x.id)).toEqual([backswing.id]);
        } finally {
            clearArmedModifiers();
        }
    });
});

describe('Follow-Up Assault e Wolf Drag sono azioni singole: la spunta si spende col Colpo', () => {
    const raging = on(build('Barbarian', 8, ['Follow-Up Assault']), 'follow-up-assault');
    const wolf = on(build('Monk', 6, ['Wolf Stance', 'Wolf Drag'], { activeToggles: ['stance:wolf-stance'] }), 'wolf-drag');
    it('Follow-Up: un Colpo in mischia con la spunta accesa la spende; a distanza, spenta o senza talento no', () => {
        expect(strikeTraitTogglesSpentBy(raging, { range: null })).toEqual(['follow-up-assault']);
        expect(strikeTraitTogglesSpentBy(raging, { range: 60 })).toEqual([]);
        expect(strikeTraitTogglesSpentBy(build('Barbarian', 8, ['Follow-Up Assault']), { range: null })).toEqual([]);
        expect(strikeTraitTogglesSpentBy(build('Fighter', 8, []), { range: null })).toEqual([]);
    });
    it('Wolf Drag: solo il Colpo delle fauci di lupo la spende; dopo il Colpo la spunta e\' spenta e la Posizione del Lupo resta', () => {
        expect(strikeTraitTogglesSpentBy(wolf, { range: null, id: 'stance-wolf-jaw' })).toEqual(['wolf-drag']);
        expect(strikeTraitTogglesSpentBy(wolf, { range: null, id: 'fist' })).toEqual([]);
        // la funzione che usa handleOpenWeaponDiceBox del pannello: un solo aggiornamento del personaggio
        const after = spendSingleUseStrikeToggles(wolf, { range: null, id: 'stance-wolf-jaw' })!;
        expect(spendSingleUseStrikeToggles(wolf, { range: null, id: 'fist' })).toBeNull();
        expect(after.activeToggles ?? []).not.toContain('wolf-drag');
        expect(after.activeToggles ?? []).toContain('stance:wolf-stance');
        expect(getStrikeTraits(['agile'], after, { id: 'stance-wolf-jaw', category: 'unarmed', range: null })).not.toContain('fatal-d12');
        expect(group(after, 'wolf-drag')!.on).toBe(false);
    });
    it('Toppling Dance non e\' a uso singolo (e\' una condizione che dura)', () => {
        const halfling = ancestries.find(a => a.name === 'Halfling')!;
        const td = on(build('Fighter', 13, ['Toppling Dance'], { ancestryId: halfling.id }), 'toppling-dance');
        expect(strikeTraitTogglesSpentBy(td, { range: null })).toEqual([]);
    });
    it('spenta la spunta Follow-Up (funzione del pannello), i tratti spariscono (la finestra gia\' aperta ha i suoi dati) e l\'Ira resta', () => {
        expect(spendSingleUseStrikeToggles(raging, { range: 60 })).toBeNull(); // a distanza non la spende
        const spent = spendSingleUseStrikeToggles(raging, { range: null })!;
        expect(spent.activeToggles ?? []).not.toContain('follow-up-assault');
        expect(strikeTraits(spent, 'Longsword')).not.toContain('backswing');
        expect(hasActiveRageState(spent)).toBe(true);
    });
});

describe('Fatale (fatal d12): sul critico i dadi dell\'arma diventano d12 e se ne aggiunge uno', () => {
    it('formula del critico: 1d8+4 → 1d12+4 (×2) + 1d12; 2d8+3 → 2d12+3 (×2) + 1d12', () => {
        expect(weaponCriticalDamage({ formula: '1d8+4', fatalDie: 12 }).rollFormula).toBe('1d12+4+1d12');
        expect(weaponCriticalDamage({ formula: '2d8+3', fatalDie: 12 }).rollFormula).toBe('2d12+3+1d12');
    });
    it('i dadi extra (altre fonti) restano della loro taglia; senza fatale niente cambia', () => {
        expect(weaponCriticalDamage({ formula: '1d8+4+1d6', fatalDie: 10 }).rollFormula).toBe('1d10+4+1d6+1d10');
        expect(weaponCriticalDamage({ formula: '1d8+4' }).rollFormula).toBe('1d8+4');
    });
    it('fatalDieOf legge il tratto fatal-dN', () => {
        expect(fatalDieOf(['agile', 'fatal-d12'])).toBe(12);
        expect(fatalDieOf(['fatal-d10'])).toBe(10);
        expect(fatalDieOf(['deadly-d10'])).toBeUndefined();
    });
});

describe('Wolf Drag (Monaco 6): fatale d12 sulle fauci di lupo nella Posizione del Lupo', () => {
    const wolfJaw = { id: 'stance-wolf-jaw', category: 'unarmed', range: null };
    const stanced = build('Monk', 6, ['Wolf Stance', 'Wolf Drag'], { activeToggles: ['stance:wolf-stance'] });
    it('spunta spenta: nessun fatale; accesa: fatal-d12 solo sulle fauci di lupo', () => {
        expect(getStrikeTraits(['agile'], stanced, wolfJaw)).not.toContain('fatal-d12');
        const drag = on(stanced, 'wolf-drag');
        expect(getStrikeTraits(['agile'], drag, wolfJaw)).toContain('fatal-d12');
        expect(getStrikeTraits(['agile'], drag, { id: 'fist', category: 'unarmed', range: null })).not.toContain('fatal-d12');
    });
    it('fuori dalla posizione la spunta non c\'e\' e non da\' tratti', () => {
        const noStance = build('Monk', 6, ['Wolf Stance', 'Wolf Drag']);
        expect(getStrikeTraits(['agile'], { ...noStance, activeToggles: ['wolf-drag'] } as Character, wolfJaw)).not.toContain('fatal-d12');
    });
    it('la riga del pannello compare solo con la Posizione del Lupo gia\' attiva: non in Tigre, non fuori posizione, e non accende altre posizioni', () => {
        const feats = ['Wolf Stance', 'Tiger Stance', 'Wolf Drag'];
        const tiger = build('Monk', 6, feats, { activeToggles: ['stance:tiger-stance'] });
        expect(group(tiger, 'wolf-drag')).toBeUndefined();
        expect(group(build('Monk', 6, feats), 'wolf-drag')).toBeUndefined();
        const wolf = build('Monk', 6, feats, { activeToggles: ['stance:wolf-stance'] });
        const g = group(wolf, 'wolf-drag')!;
        expect(g.on).toBe(false);
        expect(g.effects.map(e => e.alterationProperty)).toEqual(['strike-traits:wolf-drag']);
        const accesa = on(wolf, 'wolf-drag');
        expect((accesa.activeToggles ?? []).filter(t => /^stance:/.test(t))).toEqual(['stance:wolf-stance']);
        // derivata dalla posizione del monaco (activeMonkStance) come dal pulsante
        const viaMonk = build('Monk', 6, feats, { activeMonkStance: { stanceId: 'wolf-stance', stanceName: 'Wolf Stance' } });
        expect(group(viaMonk, 'wolf-drag')).toBeDefined();
    });
    it('il testo della riga (en e it) esiste ed e\' quello di Wolf Drag, non quello generico', () => {
        for (const [dict, expectText] of [[en, /fatal d12/i], [itDict, /Fatale d12/]] as const) {
            expect(dict['situational.kind.damage-alteration-strike-traits-wolf-drag']).toMatch(expectText);
            expect(dict['situational.situation.wolf-drag']).toBeTruthy();
        }
    });
    it('il promemoria «prono» compare solo con la spunta accesa', () => {
        const tick = (c: Character) => getWeaponOptionalModifiers(c, { ...weapon('Longsword'), id: 'stance-wolf-jaw', damage: '1d8' } as never, undefined, undefined, 'test:wolf').some(m => m.id.includes('monk-wolf-drag'));
        expect(tick(stanced)).toBe(false);
        expect(tick(on(stanced, 'wolf-drag'))).toBe(true);
    });
});

describe('Staggering Fire (Arciere 6) e Slay (Vendicatore 12): spunta sul tiro con promemoria', () => {
    const ticks = (c: Character, name: string) => getWeaponOptionalModifiers(c, weapon(name), undefined, undefined, `test:${name}`);
    it('Staggering Fire: solo Colpi a distanza con arco o balestra, penalita\' di Velocita\' -1,5/-3 m', () => {
        const c = build('Fighter', 6, ['Archer Dedication', 'Staggering Fire']);
        for (const name of ['Shortbow', 'Crossbow']) {
            const m = ticks(c, name).find(t => t.id.includes('strike-staggering-fire'))!;
            expect(m).toBeDefined();
            expect(m.bonus).toBe(0);
            expect(m.degreeNote).toMatch(/-5-foot/);
            expect(m.degreeNote).toMatch(/-10-foot/);
            expect(m.degreeNoteIt).toMatch(/1,5 m/);
            expect(m.degreeNoteIt).toMatch(/3 m/);
        }
        expect(ticks(c, 'Longsword').some(t => t.id.includes('strike-staggering-fire'))).toBe(false);
        expect(ticks(c, 'Dart').some(t => t.id.includes('strike-staggering-fire'))).toBe(false);
        expect(ticks(build('Fighter', 6, ['Archer Dedication']), 'Shortbow').some(t => t.id.includes('strike-staggering-fire'))).toBe(false);
    });
    it('Slay: promemoria sul Colpo (4d6 precisione con TS Tempra base, bersaglio con Condannato 2+), niente nel totale', () => {
        const c = build('Champion', 12, ['Avenger Dedication', 'Slay']);
        const m = ticks(c, 'Longsword').find(t => t.id.includes('strike-slay'))!;
        expect(m).toBeDefined();
        expect(m.bonus).toBe(0);
        expect(m.dice).toBeUndefined();
        expect(m.degreeNote).toMatch(/4d6/);
        expect(m.degreeNote).toMatch(/Doomed 2/);
        expect(m.degreeNoteIt).toMatch(/Condannato 2/);
        expect(ticks(build('Champion', 12, ['Avenger Dedication']), 'Longsword').some(t => t.id.includes('strike-slay'))).toBe(false);
    });
});
