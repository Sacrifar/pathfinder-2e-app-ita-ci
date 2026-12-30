/**
 * Seguiti della gittata (voce A, sempre vero): talenti che allungano l'incremento o tolgono la penalita' per un'arma, senza scelta sul tiro.
 * Far Lobber (bombe 30), Uncanny Bombs (bombe 60), Legion's Aim (bombe: nessuna penalita' al 2° incremento), le bombe sono armi da lancio
 * (Strong Arm, Far Throw: Player Core 2, capitolo dell'equipaggiamento, riga 17189 del .txt: le bombe sono armi da lancio marziali) e gli allungamenti gia' fatti altrove (Advanced Rangefinder, Omnirange Stabilizers,
 * Hurl at the Horizon) arrivano alla finestra dell'arma. Ordine come in Foundry AdjustStrike (tutte a priorita' 110): base -> «upgrade» / «add» -> «multiply».
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat, type EquippedItem } from '../types';
import { setSituationToggle } from './situationalToggles';
import { getFeats, getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { applyWeaponInnovation } from './inventorWeapon';
import { setImbue, setIkonWeaponItem } from './exemplarSpark';
import { EXEMPLAR_IKONS } from './exemplarIkons';
import { buildWeaponStrikeViews } from './weaponStrikeView';
import { getWeaponRange, getRangePenaltyRules, rangePenaltyFor, buildWeaponRangeRoll, asThrownWeapon, combineRangeRules } from './weaponRange';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { collectSituationalEffects } from './situationalEffects';
import { resolveWeaponStrike } from './thrownStrike';
import type { WeaponRollData } from '../types/dice';

const featEntry = (name: string, level?: number): CharacterFeat => {
    const f = getFeats().find(x => x.name === name);
    if (!f) throw new Error(`feat ${name} not found`);
    return { featId: f.rawId || f.id, level: level ?? (Number(f.level) || 1), source: 'class', slotType: 'class' };
};
const weaponOf = (name: string) => getWeapons().find(w => w.name === name)!;
const build = (cls: string, level: number, feats: CharacterFeat[] = []): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName(cls)!, level, feats } as Character);
const penalties = (c: Character, name: string) => { const r = getRangePenaltyRules(c, weaponOf(name)); return [1, 2, 3, 4, 5, 6].map(n => rangePenaltyFor(n, r)); };
const withCrossbow = (c: Character): Character => {
    const { id, name, bulk } = weaponOf('Crossbow');
    return { ...c, equipment: [{ id, name, bulk, wielded: { hands: 2 } }] };
};
const bomb = () => weaponOf('Acid Flask (Lesser)');

describe('Far Lobber e Uncanny Bombs: l\'incremento delle bombe (upgrade 30 / 60)', () => {
    it('senza talenti 20 ft; Far Lobber 30; Uncanny Bombs 60 (livello 12)', () => {
        expect(getWeaponRange(build('Alchemist', 1), bomb()).increment).toBe(20);
        expect(getWeaponRange(build('Alchemist', 1, [featEntry('Far Lobber')]), bomb()).increment).toBe(30);
        expect(getWeaponRange(build('Alchemist', 12, [featEntry('Far Lobber'), featEntry('Uncanny Bombs')]), bomb()).increment).toBe(60);
    });

    it('«upgrade»: mai sotto la base dell\'arma; solo le bombe, non un dardo o un giavellotto', () => {
        const c = build('Alchemist', 12, [featEntry('Far Lobber'), featEntry('Uncanny Bombs')]);
        expect(getWeaponRange(c, weaponOf('Javelin')).increment).toBe(30);
        expect(getWeaponRange(c, weaponOf('Dart')).increment).toBe(20);
        expect(getWeaponRange(c, weaponOf('Shortbow')).increment).toBe(60);
    });

    it('arriva alla finestra dell\'arma (buildWeaponRangeRoll), anche con il talento sopra il livello: nulla', () => {
        expect(buildWeaponRangeRoll(build('Alchemist', 1, [featEntry('Far Lobber')]), bomb())?.incrementFt).toBe(30);
        expect(buildWeaponRangeRoll(build('Alchemist', 1, [featEntry('Uncanny Bombs', 12)]), bomb())?.incrementFt).toBe(20);
    });

    it('ordine con gli altri: upgrade, poi +10 di Strong Arm (la bomba e\' un\'arma da lancio), poi ×2 di Far Shot', () => {
        const c = build('Alchemist', 4, [featEntry('Far Lobber'), featEntry('Strong Arm'), featEntry('Far Shot')]);
        expect(getWeaponRange(c, bomb()).increment).toBe((30 + 10) * 2);
        expect(getWeaponRange(build('Alchemist', 4, [featEntry('Strong Arm')]), bomb()).increment).toBe(30);
    });
});

describe('le bombe sono armi da lancio: Far Throw e Strong Arm le prendono', () => {
    it('Far Throw: -1 per incremento con una bomba (non con un arco)', () => {
        const c = build('Rogue', 6, [featEntry('Far Throw')]);
        expect(penalties(c, 'Acid Flask (Lesser)')).toEqual([0, -1, -2, -3, -4, -5]);
        expect(penalties(c, 'Shortbow')).toEqual([0, -2, -4, -6, -8, -10]);
    });
});

describe('Legion\'s Aim (Golden Legionnaire): le bombe ignorano la penalita\' del 2° incremento', () => {
    // Il talento chiede la sua Dedizione (4°): c'e' in ogni scheda, anche in quella senza il talento
    const legionnaire = () => featEntry('Golden Legionnaire Dedication');
    it('con il talento: 0, 0, -4, -6, -8, -10 per una bomba; l\'arco no; senza il talento nulla', () => {
        const c = build('Fighter', 6, [legionnaire(), featEntry('Legion\'s Aim')]);
        expect(penalties(c, 'Acid Flask (Lesser)')).toEqual([0, 0, -4, -6, -8, -10]);
        expect(penalties(c, 'Shortbow')).toEqual([0, -2, -4, -6, -8, -10]);
        expect(penalties(build('Fighter', 6, [legionnaire()]), 'Acid Flask (Lesser)')).toEqual([0, -2, -4, -6, -8, -10]);
    });

    it('il talento salvato con lo slug del loader (con l\'apostrofo) o con l\'_id vale lo stesso', () => {
        const bySlug = build('Fighter', 6, [legionnaire(), { featId: 'legion\'s-aim', level: 6, source: 'class', slotType: 'class' }]);
        expect(penalties(bySlug, 'Acid Flask (Lesser)')).toEqual([0, 0, -4, -6, -8, -10]);
        const byId = build('Fighter', 6, [legionnaire(), { featId: '2FqgPiW7B0w9jzXd', level: 6, source: 'class', slotType: 'class' }]);
        expect(penalties(byId, 'Acid Flask (Lesser)')).toEqual([0, 0, -4, -6, -8, -10]);
    });

    it('si somma con Far Throw senza spostare la scala (il massimo tra le due regole, mai la somma)', () => {
        const c = build('Rogue', 6, [featEntry('Far Throw'), legionnaire(), featEntry('Legion\'s Aim')]);
        expect(penalties(c, 'Acid Flask (Lesser)')).toEqual([0, 0, -2, -3, -4, -5]);
    });
});

describe('voce B, dichiarati dal giocatore con la spunta che gia\' c\'e\': Crossbow Crack Shot (+10 alle balestre) e Bomb Launcher (bombe 60)', () => {
    const on = (c: Character, atom: string): Character => recalculateCharacter(setSituationToggle(c, atom, true));
    const launcher = { id: 'ApMC9PSOnj7cPAGL', instanceId: 'bl-1', quantity: 1, name: 'Bomb Launcher' } as unknown as EquippedItem;

    it('Crossbow Crack Shot: con la spunta «crossbow-crack-shot» l\'incremento della balestra sale di 10 ft; spenta, o su un arco, nulla', () => {
        const c = withCrossbow(build('Gunslinger', 1, [featEntry('Crossbow Crack Shot')]));
        expect(getWeaponRange(c, weaponOf('Crossbow')).increment).toBe(120);
        const t = on(c, 'crossbow-crack-shot');
        expect(getWeaponRange(t, weaponOf('Crossbow')).increment).toBe(130);
        expect(getWeaponRange(t, weaponOf('Shortbow')).increment).toBe(60);
        expect(buildWeaponRangeRoll(t, weaponOf('Crossbow'))?.incrementFt).toBe(130);
    });

    it('Crack Shot: senza il talento la spunta non da nulla; e\' un «add», prima del ×2 di Far Shot', () => {
        const noFeat = { ...build('Gunslinger', 1), activeToggles: ['crossbow-crack-shot'] } as unknown as Character;
        expect(getWeaponRange(noFeat, weaponOf('Crossbow')).increment).toBe(120);
        const both = on(withCrossbow(build('Gunslinger', 4, [featEntry('Crossbow Crack Shot'), featEntry('Far Shot')])), 'crossbow-crack-shot');
        expect(getWeaponRange(both, weaponOf('Crossbow')).increment).toBe((120 + 10) * 2);
    });

    it('Bomb Launcher (oggetto): con la spunta «bomb-launcher» le bombe hanno incremento 60 (upgrade); spenta 20; un dardo no', () => {
        const c = { ...build('Alchemist', 1), equipment: [launcher] } as unknown as Character;
        const base = recalculateCharacter(c);
        expect(getWeaponRange(base, bomb()).increment).toBe(20);
        const t = on(base, 'bomb-launcher');
        expect(getWeaponRange(t, bomb()).increment).toBe(60);
        expect(getWeaponRange(t, weaponOf('Dart')).increment).toBe(20);
        // upgrade: non somma al 30 di Far Lobber
        const both = on(recalculateCharacter({ ...build('Alchemist', 1, [featEntry('Far Lobber')]), equipment: [launcher] } as unknown as Character), 'bomb-launcher');
        expect(getWeaponRange(both, bomb()).increment).toBe(60);
    });

    it('raggiungibili: le due spunte stanno nel pannello situazionale (un gruppo con quella opzione), con il talento / l\'oggetto e non senza', () => {
        const toggles = (c: Character) => collectSituationalEffects(c).groups.map(g => g.toggle);
        const trained = build('Gunslinger', 1, [featEntry('Crossbow Crack Shot')]);
        expect(toggles(trained)).not.toContain('crossbow-crack-shot');
        expect(toggles(withCrossbow(trained))).toContain('crossbow-crack-shot');
        expect(toggles(build('Gunslinger', 1))).not.toContain('crossbow-crack-shot');
        const bombItem = { id: bomb().id, instanceId: 'b-1', quantity: 1, name: 'Acid Flask' } as unknown as EquippedItem;
        expect(toggles(recalculateCharacter({ ...build('Alchemist', 1), equipment: [launcher, bombItem] } as unknown as Character))).toContain('bomb-launcher');
        expect(toggles(build('Alchemist', 1))).not.toContain('bomb-launcher');
    });

    it('Bomb Launcher: la spunta senza l\'oggetto in inventario non da nulla', () => {
        const stale = { ...build('Alchemist', 1), activeToggles: ['bomb-launcher'] } as unknown as Character;
        expect(getWeaponRange(stale, bomb()).increment).toBe(20);
    });
});

describe('con il Lanciabombe la bomba e\' sparata, non lanciata: niente Strong Arm, Far Throw né Twirling Throw (Strong Arm vale «when you Strike with a thrown weapon»)', () => {
    const launcher = { id: 'ApMC9PSOnj7cPAGL', instanceId: 'bl-1', quantity: 1, name: 'Bomb Launcher' } as unknown as EquippedItem;
    const withLauncher = (c: Character, on: boolean): Character => {
        const base = recalculateCharacter({ ...c, equipment: [launcher] } as unknown as Character);
        return on ? recalculateCharacter(setSituationToggle(base, 'bomb-launcher', true)) : base;
    };

    it('Alchimista con Strong Arm e Lanciabombe acceso: 60 ft (non 70); senza il Lanciabombe acceso, lanciata: 20 + 10 = 30', () => {
        const c = build('Alchemist', 2, [featEntry('Strong Arm')]);
        expect(getWeaponRange(withLauncher(c, true), bomb()).increment).toBe(60);
        expect(getWeaponRange(withLauncher(c, false), bomb()).increment).toBe(30);
        expect(getWeaponRange(c, bomb()).increment).toBe(30);
    });

    it('con Far Lobber + Strong Arm + Lanciabombe: 60; con Far Shot ×2: 120', () => {
        const c = build('Alchemist', 4, [featEntry('Far Lobber'), featEntry('Strong Arm'), featEntry('Far Shot')]);
        expect(getWeaponRange(withLauncher(c, true), bomb()).increment).toBe(120);
        expect(getWeaponRange(withLauncher(c, false), bomb()).increment).toBe((30 + 10) * 2);
    });

    it('Far Throw: con il Lanciabombe acceso la bomba paga -2 per incremento (non e\' lanciata); spento -1', () => {
        const c = build('Rogue', 6, [featEntry('Far Throw')]);
        expect(penalties(withLauncher(c, true), 'Acid Flask (Lesser)')).toEqual([0, -2, -4, -6, -8, -10]);
        expect(penalties(withLauncher(c, false), 'Acid Flask (Lesser)')).toEqual([0, -1, -2, -3, -4, -5]);
    });

    it('Twirling Throw: nessuna spunta per la bomba sparata dal Lanciabombe; la bomba lanciata ce l\'ha', () => {
        const c = recalculateCharacter(setSituationToggle(build('Swashbuckler', 4, [featEntry('Flying Blade'), featEntry('Twirling Throw')]), 'self:effect:panache', true));
        const ticks = (ch: Character) => getWeaponOptionalModifiers(ch, bomb(), undefined, undefined, 'k').filter(m => m.name === 'Twirling Throw');
        expect(ticks(c)).toHaveLength(1);
        expect(ticks(withLauncher(c, true))).toHaveLength(0);
    });

    it('Legion\'s Aim vale anche con il Lanciabombe (attacco a distanza con una bomba)', () => {
        const c = withLauncher(build('Fighter', 6, [featEntry('Golden Legionnaire Dedication'), featEntry('Legion\'s Aim')]), true);
        expect(penalties(c, 'Acid Flask (Lesser)')).toEqual([0, 0, -4, -6, -8, -10]);
    });

    it('la riga del Lanciabombe nel pannello situazionale c\'e\' solo con almeno una bomba in inventario', () => {
        const bombItem = { id: bomb().id, instanceId: 'b-1', quantity: 1, name: 'Acid Flask' } as unknown as EquippedItem;
        const rows = (eq: EquippedItem[]) => collectSituationalEffects(recalculateCharacter({ ...build('Alchemist', 1), equipment: eq } as unknown as Character)).groups.map(g => g.toggle);
        expect(rows([launcher])).not.toContain('bomb-launcher');
        expect(rows([launcher, bombItem])).toContain('bomb-launcher');
        expect(rows([bombItem])).not.toContain('bomb-launcher');
    });
});

describe('Flying Blade + Twirling Throw: la Precisione resta entro il primo incremento (il manuale, Player Core 2 riga 10186; Foundry la darebbe fino al 3°)', () => {
    it('con il finisher armato al 2° e al 3° incremento la spunta di Precisione non c\'e\'; quella di Twirling Throw (regola di gittata) si', () => {
        const c = recalculateCharacter(setSituationToggle(build('Swashbuckler', 4, [featEntry('Flying Blade'), featEntry('Twirling Throw')]), 'self:effect:panache', true));
        const dagger = weaponOf('Dagger');
        const item = { id: dagger.id, instanceId: 'd-1', quantity: 1, wielded: true } as unknown as EquippedItem;
        const v = buildWeaponStrikeViews(c, dagger, item, false, () => '');
        const data = { weaponId: dagger.id, scopeKey: 'k', weaponName: 'Dagger', damageType: 'piercing', isTwoHanded: false, isAgile: true, ...v.view, range: v.range, thrown: v.thrown } as unknown as WeaponRollData;
        const preciseAt = (n: number) => (resolveWeaponStrike(data, n).optionalModifiers ?? []).filter(m => m.source === 'Precise Strike');
        expect(preciseAt(1).length).toBeGreaterThan(0);
        for (const n of [2, 3]) {
            expect(preciseAt(n)).toHaveLength(0);
            expect((resolveWeaponStrike(data, n).optionalModifiers ?? []).some(m => m.name === 'Twirling Throw')).toBe(true);
        }
    });
});

describe('Twirling Throw (Duellante, finisher): una spunta sul tiro che ignora la penalita\' fino al 3° incremento', () => {
    const on = (c: Character, atom: string): Character => recalculateCharacter(setSituationToggle(c, atom, true));
    const twirling = (c: Character, w: ReturnType<typeof weaponOf>) => getWeaponOptionalModifiers(c, w, undefined, undefined, 'k').filter(m => m.name === 'Twirling Throw');
    const feats = [featEntry('Flying Blade'), featEntry('Twirling Throw')];

    it('pugnale lanciato e giavellotto: la spunta con la regola «ignora fino al 3°» (e il finisher come condizione); armata ignora 2° e 3°', () => {
        const c = on(build('Swashbuckler', 4, feats), 'self:effect:panache');
        for (const w of [asThrownWeapon(weaponOf('Dagger')), weaponOf('Javelin')]) {
            const [m, ...rest] = twirling(c, w);
            expect(rest).toHaveLength(0);
            expect(m.rangeRule).toEqual({ ignoreUpTo: 3 });
            expect(m.selectors).toEqual(['ranged-attack']);
            expect(m.conditions).toContain('finisher');
        }
        const [m] = twirling(c, weaponOf('Javelin'));
        expect(rangePenaltyFor(2, combineRangeRules(getRangePenaltyRules(c, weaponOf('Javelin')), [m.rangeRule!]))).toBe(0);
        expect(rangePenaltyFor(3, combineRangeRules(getRangePenaltyRules(c, weaponOf('Javelin')), [m.rangeRule!]))).toBe(0);
        expect(rangePenaltyFor(4, combineRangeRules(getRangePenaltyRules(c, weaponOf('Javelin')), [m.rangeRule!]))).toBe(-6);
    });

    it('il pugnale in mischia, un arco o una balestra, senza panache o senza il talento: nessuna spunta', () => {
        const c = on(build('Swashbuckler', 4, feats), 'self:effect:panache');
        expect(twirling(c, weaponOf('Dagger'))).toHaveLength(0);
        expect(twirling(c, weaponOf('Shortbow'))).toHaveLength(0);
        expect(twirling(build('Swashbuckler', 4, feats), weaponOf('Javelin'))).toHaveLength(0);
        expect(twirling(on(build('Swashbuckler', 4, [featEntry('Flying Blade')]), 'self:effect:panache'), weaponOf('Javelin'))).toHaveLength(0);
    });

    it('una bomba lanciata (arma da lancio) la prende', () => {
        const c = on(build('Swashbuckler', 4, feats), 'self:effect:panache');
        expect(twirling(c, bomb())).toHaveLength(1);
    });
});

describe('voce E: le spunte «solo entro il primo incremento» portano la condizione che la finestra legge dall\'incremento scelto', () => {
    const RANGE1 = 'target:range-increment:1';
    const ticksOf = (c: Character, w: ReturnType<typeof weaponOf>) => getWeaponOptionalModifiers(c, w, undefined, undefined, 'k');

    it('Point Blank Stance (+2 al danno): la condizione «primo incremento» c\'e\' sulla spunta di un\'arma a distanza senza volley', () => {
        const c = { ...build('Fighter', 1, [featEntry('Point Blank Stance', 1)]), activeFighterStance: 'point-blank-stance' } as unknown as Character;
        const pbs = ticksOf(c, weaponOf('Shortbow')).find(m => m.name === 'Point Blank Stance');
        expect(pbs?.conditions).toContain(RANGE1);
    });

    it('Final Shot (successo -> critico, Pistolero 18, arma da fuoco): la condizione c\'e\'', () => {
        const c = recalculateCharacter(setSituationToggle(build('Gunslinger', 18, [featEntry('Final Shot', 18)]), 'final-shot', true));
        const tick = ticksOf(c, weaponOf('Flintlock Pistol')).find(m => m.name === 'Final Shot');
        expect(tick?.conditions).toContain(RANGE1);
    });

    it('Flying Blade (Precisione sul lanciato): la condizione c\'e\' (gia\' provata in swashbucklerFixes); il giavellotto la porta, il pugnale in mischia no', () => {
        const c = recalculateCharacter(setSituationToggle(build('Swashbuckler', 1, [featEntry('Flying Blade')]), 'self:effect:panache', true));
        const precise = (w: ReturnType<typeof weaponOf>) => ticksOf(c, w).filter(m => m.source === 'Precise Strike' && m.conditions.includes(RANGE1));
        expect(precise(asThrownWeapon(weaponOf('Dagger'))).length).toBeGreaterThan(0);
        expect(precise(weaponOf('Dagger'))).toHaveLength(0);
        // nessun requisito di panache, né per Precise Strike né per Flying Blade (AoN, Feats 6130)
        const without = build('Swashbuckler', 1, [featEntry('Flying Blade')]);
        expect(ticksOf(without, asThrownWeapon(weaponOf('Dagger'))).filter(m => m.source === 'Precise Strike' && m.conditions.includes(RANGE1)).length).toBeGreaterThan(0);
    });
});

describe('gia\' fatti altrove: arrivano alla finestra dell\'arma', () => {
    it('Advanced Rangefinder (Inventore, a distanza): +20 ft; l\'arma da lancio senza range non cambia', () => {
        const c = { ...build('Inventor', 7), inventorModifications: [{ name: 'Advanced Rangefinder', level: 7 }] } as unknown as Character;
        const bow = applyWeaponInnovation(c, weaponOf('Shortbow'));
        expect(bow.range).toBe(80);
        expect(getWeaponRange(c, bow).increment).toBe(80);
    });

    it('Omnirange Stabilizers (Inventore): +50 ft, o l\'incremento proprio se maggiore (balestra 120 -> 240)', () => {
        const c = { ...build('Inventor', 7), inventorModifications: [{ name: 'Omnirange Stabilizers', level: 7 }] } as unknown as Character;
        expect(getWeaponRange(c, applyWeaponInnovation(c, weaponOf('Shortbow'))).increment).toBe(60 + 60);
        expect(getWeaponRange(c, applyWeaponInnovation(c, weaponOf('Crossbow'))).increment).toBe(120 + 120);
    });

    it('Hurl at the Horizon (Esemplare), attraverso il costruttore della finestra: Dagger 10 -> 20 ft; una Longsword (nessun lancio) diventa lanciabile a 15 ft e il suo Colpo lanciato e\' a distanza', () => {
        // Lama Scintillante: spade e coltelli
        const ikon = EXEMPLAR_IKONS.find(i => i.name === 'Gleaming Blade')!;
        const exemplar = (weaponId: string): Character => {
            const c = { ...createEmptyCharacter(), classId: getClassIdByName('Exemplar')!, level: 12, feats: [{ featId: 'hurl-at-the-horizon', level: 2, source: 'class' as const }] } as Character;
            c.exemplarIkons = { selectedIkons: [ikon.id], activeIkon: ikon.id };
            c.equipment = [{ id: weaponId, instanceId: `${weaponId}-1`, name: weaponId, bulk: 1, quantity: 1 }];
            return setImbue(setIkonWeaponItem(c, ikon.id, `${weaponId}-1`), 'hurl-at-the-horizon', ikon.id);
        };
        const views = (name: string) => {
            const w = weaponOf(name);
            // come getEquippedStrikeItems: i dati dell'arma del Colpo portano l'instanceId della voce
            return buildWeaponStrikeViews(exemplar(w.id), { ...w, instanceId: `${w.id}-1` }, { id: w.id, instanceId: `${w.id}-1`, quantity: 1, wielded: true } as unknown as EquippedItem, false, () => '');
        };
        const dagger = views('Dagger');
        expect(dagger.range?.incrementFt).toBe(20);
        expect(dagger.thrown?.isRanged).toBe(true);
        const sword = views('Longsword');
        expect(sword.range?.incrementFt).toBe(15);
        expect(sword.range?.canMelee).toBe(true);
        expect(sword.thrown?.isRanged).toBe(true);
        expect(sword.view.isRanged).toBe(false);
        // senza imbuire l'ikon la spada non ha gittata
        const w = weaponOf('Longsword');
        expect(buildWeaponStrikeViews({ ...exemplar(w.id), exemplarIkons: { selectedIkons: [ikon.id], activeIkon: ikon.id } } as Character, w, { id: w.id, instanceId: 'x', quantity: 1 } as unknown as EquippedItem, false, () => '').range).toBeUndefined();
    });
});
