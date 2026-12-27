/**
 * sf2 QA giro 2, R2: RK-26 (riga inerte di Ruggito del Drago nel pannello situazionale con Q05), CC-05 (predicato di distanza), SS-14 (Fumo Soffocante).
 */
import { describe, it, expect } from 'vitest';
import { buildQaFixture } from './__fixtures__/qaFixtureBuilder';
import { QA_SPECS } from './__fixtures__/qaFixtures';
import { collectSituationalEffects } from './situationalEffects';
import { setStrikeStance } from './grantedUnarmedStrikes';
import { getMonkActionStrikeModifiers } from './monkStrikeAlterations';
import { getFistWeapon } from './fistStrike';
import { formatRollAtom, formatRollAtoms } from './rollAtomLabel';
import { qaFeatIs } from './__fixtures__/qaFixtureBuilder';
import { getActiveFighterStance, isEverstandBraced } from './fighterStanceSystem';
import { getDerivedToggles } from './situationalToggles';
import { getActiveStrikeStance } from './grantedUnarmedStrikes';
import { getActiveStance, hasActiveStance } from './monkStances';
import { getKiDamageTypes } from './monkKiPool';
import { getActiveStanceDetails } from './guardianTaunt';
import { getFighterStrikeModifiers } from './fighterStrikeModifiers';
import { buildCustomBuff } from './customBuff';
import { setActiveLanguage } from './defaultLanguage';
import { effectsFromBuffForm } from './customBuffLibrary';
import { getStrikeActionTicks } from './strikeActionTicks';
import { getHandsFreeCounts } from './handsFree';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { hasOtherParrySource } from './featAdjustModifiers';
import { isWieldingTwoHandedMelee } from './magusHybridStudy';
import { getEffectiveWieldedHands } from './weaponGrip';
import { buildSheetFacts } from './activeRules';
import { clearArmedModifiers, getArmedModifiers, applyArmedToFormula, getArmedForScope, scopedModifierId, setArmedModifier, takeFailureDiceModifier } from './optionalRollStore';
import { recalculateCharacter } from './characterRecalculator';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getFeatById, getFeats, getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { en } from '../i18n/en';
import { it as itDict } from '../i18n/it';

const it_ = itDict as Record<string, string>;

describe('CC-05: predicato di distanza (Torch Goblin: target:distance:5)', () => {
    const ctx = (language: string) => ({ language, t: (k: string) => (language === 'it' ? it_ : (en as Record<string, string>))[k] ?? k });
    it('italiano in metri, inglese in piedi, mai il numero nudo', () => {
        expect(formatRollAtom('target:distance:5', ctx('it'))).toBe('Bersaglio a 1,5 m');
        expect(formatRollAtom('target:distance:5', ctx('en'))).toBe('Target at 5 ft');
        expect(formatRollAtom('origin:distance:30', ctx('it'))).toBe('Attaccante a 9 m');
        expect(formatRollAtom('not:target:distance:5', ctx('it'))).toContain('Bersaglio a 1,5 m');
        expect(formatRollAtoms(['item:melee', 'target:distance:5'], ctx('it'))).not.toMatch(/(^|: |, )5(,|$)/);
    });
});

describe('01-07: posizione salvata sotto il livello del suo talento (si ignora, non si cancella)', () => {
    const everstandFeat = (c: Character) => c.feats.find(f => qaFeatIs(f, 'Everstand Stance'))!;
    const q01 = () => buildQaFixture(QA_SPECS.find(s => s.no === 1)!);
    const enter = (c: Character) => recalculateCharacter({ ...c, activeFighterStance: 'everstand-stance' });
    const atLevel = (c: Character, level: number) => recalculateCharacter({ ...c, level });

    it('Everstand: in posizione a L12 vale; a L5 (talento di L12... sopra il livello) niente, ma il campo resta; risalendo a L12 torna', () => {
        const feat = everstandFeat(q01());
        const lvl = feat.level;
        const c = enter(q01());
        expect(getActiveFighterStance(c)).toBe('everstand-stance');
        expect(isEverstandBraced(c)).toBe(true);
        expect(getDerivedToggles(c).has('stance:everstand-stance')).toBe(true);
        const low = atLevel(c, lvl - 1);
        expect(low.activeFighterStance).toBe('everstand-stance');
        expect(getActiveFighterStance(low)).toBeNull();
        expect(isEverstandBraced(low)).toBe(false);
        expect(getDerivedToggles(low).has('stance:everstand-stance')).toBe(false);
        expect(getDerivedToggles(low).has('self:stance:everstand-stance')).toBe(false);
        const back = atLevel(low, lvl);
        expect(getActiveFighterStance(back)).toBe('everstand-stance');
        expect(getDerivedToggles(back).has('stance:everstand-stance')).toBe(true);
    });
    it('il talento salvato come _id vale come lo slug', () => {
        const c = enter(q01());
        const raw = getFeatById('everstand-stance')!.rawId!;
        const asRaw = recalculateCharacter({ ...c, feats: c.feats.map(f => (qaFeatIs(f, 'Everstand Stance') ? { ...f, featId: raw } : f)) });
        expect(getActiveFighterStance(asRaw)).toBe('everstand-stance');
    });
    it('Monaco Q05 in tre tempi: Posizione del Drago accesa, livello sotto il talento (niente Colpi/CA/interruttore), di nuovo sopra (torna)', () => {
        const q05c = setStrikeStance(buildQaFixture(QA_SPECS.find(s => s.no === 5)!), 'stance:dragon-stance', true);
        const dragon = q05c.feats.find(f => qaFeatIs(f, 'Dragon Stance'))!;
        const fist = (c: Character) => getMonkActionStrikeModifiers(c, getFistWeapon(c)).some(m => m.id === 'monk-dragon-roar');
        expect(getActiveStrikeStance(q05c)?.toggle).toBe('stance:dragon-stance');
        const withMonk = { ...q05c, activeMonkStance: { stanceId: 'dragon-stance' } } as unknown as Character;
        expect(getDerivedToggles(withMonk).has('stance:dragon-stance')).toBe(true);
        const low = recalculateCharacter({ ...withMonk, level: dragon.level - 1 });
        expect(low.activeToggles).toContain('stance:dragon-stance');
        expect(getActiveStrikeStance(low)).toBeUndefined();
        expect(getDerivedToggles(low).has('stance:dragon-stance')).toBe(false);
        expect(fist(low)).toBe(false);
        const back = recalculateCharacter({ ...low, level: 14 });
        expect(getActiveStrikeStance(back)?.toggle).toBe('stance:dragon-stance');
        expect(getDerivedToggles(back).has('stance:dragon-stance')).toBe(true);
        expect(fist(back)).toBe(true);
    });
    it('getActiveStance / hasActiveStance (Monaco), getKiDamageTypes e getActiveStanceDetails (Guardiano): posizione salvata senza il talento = ignorata, con il talento = vale', () => {
        const base = recalculateCharacter({ ...createEmptyCharacter(), level: 8 });
        const flood = { featId: 'flood-stance', level: 4, source: 'class' };
        const noFeat = { ...base, activeMonkStance: { stanceId: 'flood-stance' } } as unknown as Character;
        const withFeat = { ...noFeat, feats: [flood] } as unknown as Character;
        expect(getActiveStance(noFeat)).toBeNull();
        expect(hasActiveStance(noFeat)).toBe(false);
        expect(noFeat.activeMonkStance).toEqual({ stanceId: 'flood-stance' }); // salvata, non cancellata
        expect(getActiveStance(withFeat)?.id).toBe('flood-stance');
        expect(hasActiveStance(withFeat)).toBe(true);
        expect(getKiDamageTypes(noFeat)).not.toContain('cold');
        expect(getKiDamageTypes(withFeat)).toContain('cold');
        const guardianNo = { ...base, guardianTaunt: { activeStance: 'covering-stance' } } as unknown as Character;
        const guardianYes = { ...guardianNo, feats: [{ featId: 'covering-stance', level: 4, source: 'class' }] } as unknown as Character;
        expect(getActiveStanceDetails(guardianNo)).toBeNull();
        expect(getActiveStanceDetails(guardianYes)).not.toBeNull();
    });
    it('Monaco (activeMonkStance) e Guardiano (guardianTaunt.activeStance) senza il talento effettivo: nessun interruttore derivato', () => {
        const base = recalculateCharacter({ ...createEmptyCharacter(), level: 3 });
        const monk = { ...base, activeMonkStance: { stanceId: 'dragon-stance' } } as unknown as Character;
        expect(getDerivedToggles(monk).has('stance:dragon-stance')).toBe(false);
        const guardian = { ...base, guardianTaunt: { activeStance: 'covering-stance' } } as unknown as Character;
        expect(getDerivedToggles(guardian).has('stance:covering-stance')).toBe(false);
        const withFeat = { ...base, level: 8, activeMonkStance: { stanceId: 'dragon-stance' }, feats: [{ featId: 'dragon-stance', level: 6 }] } as unknown as Character;
        expect(getDerivedToggles(withFeat).has('stance:dragon-stance')).toBe(true);
    });
});

describe('01-21 / D15: Assalto Brutale', () => {
    const q01 = () => buildQaFixture(QA_SPECS.find(s => s.no === 1)!);
    it('nessuna riga del pannello situazionale (gruppi, rollModifiers, unresolved) è di Assalto Brutale: la spunta sta sulla card dell\'arma', () => {
        const fx = collectSituationalEffects(q01());
        const all = [...fx.groups.flatMap(g => g.effects), ...fx.rollModifiers, ...fx.unresolved];
        expect(all.filter(e => /brutal.?finish/i.test(`${e.source.name} ${e.source.slug ?? ''}`)).map(e => e.id)).toEqual([]);
        expect(fx.groups.some(g => g.toggle === 'brutal-finish')).toBe(false);
        const sword = { damage: '1d12', traits: ['two-hand-d12'], range: null };
        const tick = getFighterStrikeModifiers(q01(), sword as never).find(m => m.id === 'fighter:brutal-finish');
        expect(tick).toMatchObject({ dice: '1d12', failureDice: true });
        expect(tick?.outcomeNotes?.[0].outcomes).toEqual(['failure']);
    });
    it('D14: l\'etichetta del tiro di danno è in italiano in italiano e la chiave interna (name) non cambia', () => {
        const sword = { damage: '1d12', traits: ['two-hand-d12'], range: null };
        const tick = getFighterStrikeModifiers(q01(), sword as never).find(m => m.id === 'fighter:brutal-finish')!;
        expect(tick.name).toBe('Brutal Finish (two hands, ends your turn; on a failure 1d12 damage)');
        expect(tick.nameIt).toBe('Assalto Brutale (a due mani, termina il tuo turno; con un fallimento 1d12 danni)');
        setActiveLanguage('it');
        try {
            setArmedModifier({ ...tick, id: scopedModifierId('w2', tick.id) }, true);
            const { labelSuffix } = applyArmedToFormula('damage', '1d12+7', [], 'w2', false, undefined, false);
            expect(labelSuffix).toContain('Assalto Brutale (a due mani');
            expect(labelSuffix).not.toMatch(/two hands/);
        } finally {
            takeFailureDiceModifier('damage', 'w2');
            setActiveLanguage(null);
        }
    });
    it('D15: su un fallimento NOTO il Danno è solo il dado del fallimento, senza danno dell\'arma; su un colpo (o senza esito) la spunta resta un dado in più', () => {
        const sword = { damage: '1d12', traits: ['two-hand-d12'], range: null };
        const tick = getFighterStrikeModifiers(q01(), sword as never).find(m => m.id === 'fighter:brutal-finish')!;
        setArmedModifier({ ...tick, id: scopedModifierId('w1', tick.id) }, true);
        expect(takeFailureDiceModifier('skill-athletics', 'w1')).toBeUndefined();
        const taken = takeFailureDiceModifier('damage', 'w1');
        expect(taken?.dice).toBe('1d12');
        expect(getArmedForScope('w1')).toEqual([]);
        // spento: niente da prendere
        expect(takeFailureDiceModifier('damage', 'w1')).toBeUndefined();
    });
});

describe('D9 (R5): la presa realmente tenuta è una sola per tutti (weaponGrip.ts)', () => {
    const feat = (name: string, level?: number) => { const f = getFeats().find(x => x.name === name)!; return { featId: f.rawId || f.id, level: level ?? (Number(f.level) || 1), source: 'class', slotType: 'class' }; };
    const weaponNamed = (name: string) => getWeapons().find(w => w.name === name)!;
    const fighter = (items: Array<{ name: string; hands: 1 | 2; customization?: object }>, over: Partial<Character> = {}): Character => recalculateCharacter({
        ...createEmptyCharacter(), level: 14, classId: getClassIdByName('Fighter')!,
        feats: [feat('Jousting Mount'), feat('Twin Parry', 4)],
        equipment: items.map((it, i) => ({ id: weaponNamed(it.name).id, instanceId: `w${i}`, name: it.name, bulk: 1, wielded: { hands: it.hands }, ...(it.customization ? { customization: it.customization } : {}) })),
        ...over,
    } as unknown as Character);
    const greatsword = weaponNamed('Greatsword');

    it('mani libere: spadone a due mani per uso salvato a una mano: senza Jousting Mount sono 0 libere, con la spunta 1', () => {
        const off = fighter([{ name: 'Greatsword', hands: 1 }]);
        expect(getHandsFreeCounts(off).free).toBe(0);
        const on = recalculateCharacter({ ...off, activeToggles: ['jousting-mount'] });
        expect(getHandsFreeCounts(on).free).toBe(1);
        // un'arma a una mano per uso non cambia
        expect(getHandsFreeCounts(fighter([{ name: 'Longsword', hands: 1 }])).free).toBe(1);
        // la presa salvata resta nel personaggio
        expect(off.equipment[0].wielded?.hands).toBe(1);
    });

    it('Twin Parry: due armi tenute a una mano; lo spadone salvato a una mano conta solo con Jousting Mount acceso', () => {
        const off = fighter([{ name: 'Longsword', hands: 1 }, { name: 'Greatsword', hands: 1 }]);
        const facts = buildSheetFacts(off);
        const slugs = new Set(['twin-parry']);
        expect(hasOtherParrySource(off, facts, slugs)).toBe(false);
        const on = recalculateCharacter({ ...off, activeToggles: ['jousting-mount'] });
        expect(hasOtherParrySource(on, buildSheetFacts(on), slugs)).toBe(true);
        // due armi a una mano per uso: conta sempre
        const two = fighter([{ name: 'Longsword', hands: 1 }, { name: 'Shortsword', hands: 1 }]);
        expect(hasOtherParrySource(two, buildSheetFacts(two), slugs)).toBe(true);
    });

    it('isWieldingTwoHandedMelee (Inexorable Iron): lo spadone salvato a una mano è a due mani senza tratto giostra, a una con la spunta', () => {
        const off = fighter([{ name: 'Greatsword', hands: 1 }]);
        expect(isWieldingTwoHandedMelee(off)).toBe(true);
        expect(isWieldingTwoHandedMelee(recalculateCharacter({ ...off, activeToggles: ['jousting-mount'] }))).toBe(false);
    });

    it('tratto «Jousting d6» aggiunto a mano: la presa a una mano vale (il tasto non è inutile) e le mani libere lo vedono', () => {
        const custom = { extraTraits: ['Jousting d6'] };
        const item = { wielded: { hands: 1 }, customization: custom } as never;
        expect(getEffectiveWieldedHands(fighter([]), item, greatsword)).toBe(1);
        expect(getEffectiveWieldedHands(fighter([]), { wielded: { hands: 1 } } as never, greatsword)).toBe(2);
        expect(getHandsFreeCounts(fighter([{ name: 'Greatsword', hands: 1, customization: custom }])).free).toBe(1);
        // la riga del Colpo: il tasto compare e la presa a una mano vale (stessa funzione dei punti sopra)
        const c = fighter([{ name: 'Greatsword', hands: 1, customization: custom }]);
        const strike = getEquippedStrikeItems(c, getWeapons()).find(i => (i as { id?: string }).id === greatsword.id)!;
        expect(strike.isTwoHanded).toBe(false);
        expect(getStrikeLine(c, strike, { language: 'en', t: k => k }).hasTwoHand).toBe(true);
        // senza il tratto a mano la stessa presa salvata è ignorata
        const plain = fighter([{ name: 'Greatsword', hands: 1 }]);
        const plainStrike = getEquippedStrikeItems(plain, getWeapons()).find(i => (i as { id?: string }).id === greatsword.id)!;
        expect(plainStrike.isTwoHanded).toBe(true);
        expect(getStrikeLine(plain, plainStrike, { language: 'en', t: k => k }).hasTwoHand).toBe(false);
    });
});

describe('D5 (Q50): le tre spunte «Impreparato» sono alternative, un solo promemoria è giusto', () => {
    it('Apertura Opportuna, Capriola alle Spalle e Siamo Uno sono UNA condizione (Impreparato non si cumula): armarne una disarma le altre', () => {
        const featOf = (name: string) => { const f = getFeats().find(x => x.name === name)!; return { featId: f.rawId || f.id, level: Number(f.level) || 1, source: 'class', slotType: 'class' }; };
        const q50 = recalculateCharacter({
            ...createEmptyCharacter(), level: 14, classId: getClassIdByName('Fighter')!,
            feats: ['Blackjacket Dedication', 'Opportune Opening', 'Tumble Behind (Rogue)', 'We Are One'].map(featOf),
        } as unknown as Character);
        const ticks = getStrikeActionTicks(q50, { name: 'Rapier', id: 'rapier', range: null, category: 'martial', group: 'sword' }, { ranged: false, weaponDice: 1 })
            .filter(m => m.id.startsWith('strike-off-guard-'));
        expect(ticks.map(m => m.id)).toEqual(['strike-off-guard-opportune-opening', 'strike-off-guard-tumble-behind', 'strike-off-guard-we-are-one']);
        for (const m of ticks) expect(m.reminderText).toBeTruthy();
        clearArmedModifiers();
        for (const m of ticks) setArmedModifier(m, true);
        // armate «tutte insieme» ne resta una sola (l'ultima): +2 al tiro, non +6, e un solo promemoria
        expect(getArmedModifiers().map(m => m.id)).toEqual(['strike-off-guard-we-are-one']);
        clearArmedModifiers();
    });
});

describe('D3: bonus personalizzato di tipo «Penalità»', () => {
    const form = (bonus: number) => ({ name: 'Prova', bonus, type: 'penalty', selector: 'attack', duration: '', source: '', condition: '', resistanceType: 'fire' }) as never;
    it('un valore positivo o negativo abbassa comunque il tiro', () => {
        expect(buildCustomBuff(form(2), 'a')?.bonus).toBe(-2);
        expect(buildCustomBuff(form(-3), 'b')?.bonus).toBe(-3);
        expect(effectsFromBuffForm(form(2) as never)[0]).toMatchObject({ value: -2 });
        expect(buildCustomBuff({ ...(form(2) as object), type: 'status' } as never, 'c')?.bonus).toBe(2);
        // «Senza tipo»: conserva il segno digitato e si memorizza come il tipo interno che si somma sempre ('penalty'), quindi nulla di salvato cambia significato
        const untyped = (v: number) => ({ ...(form(v) as object), type: 'untyped' }) as never;
        expect(buildCustomBuff(untyped(2), 'd')).toMatchObject({ bonus: 2, type: 'penalty' });
        expect(buildCustomBuff(untyped(-2), 'e')).toMatchObject({ bonus: -2, type: 'penalty' });
        expect(effectsFromBuffForm(untyped(2))[0]).toMatchObject({ bonusType: 'untyped', value: 2 });
        expect(effectsFromBuffForm(form(2) as never)[0]).toMatchObject({ bonusType: 'untyped', value: -2 });
        // un buff già salvato con «Penalità» e valore positivo (modulo vecchio) si legge come prima: il tipo interno non cambia
        expect(buildCustomBuff(form(2), 'f')?.type).toBe('penalty');
    });
});

const q05 = () => {
    const spec = QA_SPECS.find(s => s.no === 5)!;
    return setStrikeStance(buildQaFixture(spec), 'stance:dragon-stance', true);
};

describe('RK-26: Ruggito del Drago con la Posizione del Drago accesa (Q05)', () => {
    it('nessuna riga del pannello (gruppi, rollModifiers, unresolved) cita Dragon Roar; la spunta sul Colpo resta', () => {
        const c = q05();
        const fx = collectSituationalEffects(c);
        const all = [...fx.groups.flatMap(g => g.effects), ...fx.rollModifiers, ...fx.unresolved];
        expect(all.filter(e => /dragon.?roar/i.test(`${e.source.name} ${e.source.slug ?? ''}`)).map(e => e.id)).toEqual([]);
        expect(getMonkActionStrikeModifiers(c, getFistWeapon(c)).some(m => m.id === 'monk-dragon-roar')).toBe(true);
    });
});
