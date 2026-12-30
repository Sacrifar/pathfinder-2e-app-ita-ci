/**
 * Lotto H7 (seguiti di H1 e H5): le spunte «una volta per turno» di Draining Strike e United Assault («Make a Strike», Frequency once per turn per Draining Strike)
 * si spengono dopo il Colpo che le usa, come Follow-Up Assault: il dado e il bonus valgono per quel Colpo e non per i successivi.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types';
import { getFeats, getGear, getHeritages, getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { setSituationToggle } from './situationalToggles';
import { spendSingleUseStrikeToggles } from './strikeTraitSpend';
import { getEffectiveToggles } from './situationalToggles';
import { getWeaponOptionalModifiers, mergeSplashRolls } from './weaponOptionalModifiers';
import { getWeaponOwnRuleModifiers, isWeaponOwnDamageRule } from './weaponOwnRules';
import { getRuleGrantedStrikes } from './grantedUnarmedStrikes';
import { getCharacterActions } from './characterActions';
import { localizeFoundryOptionLabel } from './featChoiceLabels';
import { getActionTraits } from './actionAlterations';
import { persistentStrikeButtons } from './persistentStrikeRolls';
import { collectSituationalEffects, groupsForPanel } from './situationalEffects';

const featEntry = (name: string): CharacterFeat => {
    const f = getFeats().find(x => x.name === name);
    if (!f) throw new Error(`feat ${name} not found`);
    return { featId: f.rawId || f.id, level: Number(f.level) || 1, source: 'class', slotType: 'class' } as CharacterFeat;
};
const build = (name: string, className: string, level = 10): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: getClassIdByName(className)!, level, feats: [featEntry(name)],
    equipment: [{ id: getWeapons().find(w => w.name === 'Longsword')!.id, name: 'Longsword', quantity: 1, bulk: 1, wielded: { hands: 1 } } as never],
} as Character);
const on = (c: Character, atom: string) => recalculateCharacter(setSituationToggle(c, atom, true));
const longsword = (c: Character) => getEquippedStrikeItems(c, getWeapons()).find(i => (i as { id?: string }).id !== 'fist')!;
const line = (c: Character) => getStrikeLine(c, longsword(c), { language: 'en', t: k => k }).damageText;

/** I pulsanti «Danno da schizzo» del Colpo di un'arma (Player Core, «Splash Trait»: lo schizzo non si moltiplica sul critico) */
const splashButtons = (c: Character, weaponName: string) => {
    const w = getWeapons().find(x => x.name === weaponName)!;
    const item = getEquippedStrikeItems(c, getWeapons()).find(i => (i as { id?: string }).id === w.id)!;
    const wd = (item as unknown as { weaponData: Parameters<typeof getWeaponOptionalModifiers>[1] }).weaponData;
    const mods = getWeaponOptionalModifiers(c, wd, undefined, undefined, 'k');
    return { mods, buttons: persistentStrikeButtons(mods).filter(b => b.splash) };
};
const withWeapon = (name: string, level = 12): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level,
    equipment: [{ id: getWeapons().find(w => w.name === name)!.id, name, quantity: 1, bulk: 1, wielded: { hands: 2 } } as never],
} as Character);

describe('Potent Nectar: la scelta si fa dal talento e le due opzioni hanno un nome leggibile (fix QA giro H, parte C, riga 8f)', () => {
    it('«Danno da spargimento» / «Danno persistente» in italiano, «Splash damage» / «Persistent damage» in inglese (non la chiave di Foundry)', () => {
        const tIt = (k: string) => k;
        const getName = (e: { name: string; nameIt?: string }) => e.nameIt ?? e.name;
        expect(localizeFoundryOptionLabel('PF2E.SpecificRule.Ardande.PotentNectar.SplashDamage', 'it', tIt, getName)).toBe('Danno da spargimento');
        expect(localizeFoundryOptionLabel('PF2E.SpecificRule.Ardande.PotentNectar.PersistentDamage', 'it', tIt, getName)).toBe('Danno persistente');
        expect(localizeFoundryOptionLabel('PF2E.SpecificRule.Ardande.PotentNectar.SplashDamage', 'en', tIt, getName)).toBe('Splash damage');
        expect(localizeFoundryOptionLabel('PF2E.SpecificRule.Ardande.PotentNectar.PersistentDamage', 'en', tIt, getName)).toBe('Persistent damage');
    });
});

describe('Disarm tra le Azioni (fix QA giro H, parte C, riga 8c)', () => {
    // Player Core 1: DISARM [one-action] è sotto «Athletics Trained Action»: un'azione da addestrati (i requisiti «una mano libera, taglia» sono in più). Non è un difetto che la carta manchi a chi non è addestrato
    it('Disarm è un\'azione da addestrati: senza addestramento in Atletica la carta non c\'è; con Atletica addestrata c\'è e con Disarming Flair ha il tratto bravado', () => {
        const base = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Swashbuckler')!, level: 1, feats: [featEntry('Disarming Flair')] } as Character);
        const withAthletics = (proficiency: string) => ({ ...base, skills: base.skills.map(s => (s.name.toLowerCase() === 'athletics' ? { ...s, proficiency } : s)) }) as Character;
        const untrained = withAthletics('untrained');
        expect(getCharacterActions(untrained, 'en').find(a => a.name === 'Disarm')).toBeUndefined();
        const trained = withAthletics('trained');
        const card = getCharacterActions(trained, 'en').find(a => a.name === 'Disarm');
        expect(card, 'carta Disarm con Atletica addestrata').toBeTruthy();
        expect(getActionTraits(trained, card as never).map(t => t.toLowerCase())).toContain('bravado');
        // senza il talento niente bravado
        const noFlair = { ...trained, feats: [] } as Character;
        expect(getActionTraits(noFlair, card as never).map(t => t.toLowerCase())).not.toContain('bravado');
    });
});

describe('Steelhoof (centauro, retaggio Ironhoof): «Your hoof attack deals 1d8 bludgeoning damage instead of 1d6»', () => {
    it('lo zoccolo passa da 1d6 a 1d8 col talento, non senza', () => {
        const her = getHeritages().find(h => h.name === 'Ironhoof Centaur')!;
        const hoof = (feats: CharacterFeat[]) => {
            const c = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 10, heritageId: her.id, feats } as Character);
            return getStrikeLine(c, getEquippedStrikeItems(c, getWeapons()).find(i => String((i as { id?: string }).id).includes('hoof'))!, { language: 'en', t: k => k }).damageText;
        };
        expect(hoof([])).toMatch(/^1d6/);
        expect(hoof([featEntry('Steelhoof')])).toMatch(/^1d8/);
    });
});

describe('Danno da spargimento: ogni regola di schizzo su un selettore proprio che il rilevatore K16 dà per letta produce un pulsante (nessuna fiducia a vuoto)', () => {
    it('armi e munizioni dei dati: per ogni oggetto con regole di spargimento `isWeaponOwnDamageRule`, i pezzi diventano un tiro `splash` non moltiplicato', () => {
        const items = [...getGear(), ...getWeapons()] as unknown as Array<{ id: string; name: string; rules?: Array<Record<string, unknown>> }>;
        const withSplash = items.filter(x => (x.rules ?? []).some(r => (r.category === 'splash' || r.damageCategory === 'splash') && isWeaponOwnDamageRule(r as never)));
        // Elemental Ammunition ×15, Freeze Ammunition, Jistkan War Crossbow, Tidal Crossbow (i dati di oggi): se ne arriva una nuova senza lettore questo test lo dice
        expect(withSplash.length).toBeGreaterThanOrEqual(18);
        for (const x of withSplash) {
            const toggles = new Set((x.rules ?? []).filter(r => r.key === 'RollOption' && r.toggleable === true).map(r => String(r.option)));
            const rolls = mergeSplashRolls(getWeaponOwnRuleModifiers(x as never, toggles), 'piercing').filter(m => m.persistentRoll?.splash);
            expect(rolls.length, x.name).toBeGreaterThan(0);
            for (const m of rolls) expect(m.persistentRoll).toMatchObject({ multiplies: false, splash: true });
        }
    });
});

describe('Danno da spargimento: un tiro a parte, mai nel totale e mai moltiplicato sul critico', () => {
    it('Tidal Crossbow: lo schizzo 1d4 contundente c\'è solo come «con un colpo critico» (al posto del danno extra), non si moltiplica e non è un tick', () => {
        const { mods, buttons } = splashButtons(withWeapon('Tidal Crossbow'), 'Tidal Crossbow');
        expect(buttons).toHaveLength(1);
        expect(buttons[0]).toMatchObject({ kind: 'criticalOnly', formula: '1d4', damageType: 'bludgeoning', splash: true });
        expect(buttons[0].multiply).toBeUndefined();
        // nessun pulsante «×2 / ×3» per lo schizzo e nessun dado nel totale
        expect(persistentStrikeButtons(mods).filter(b => b.splash && b.kind !== 'criticalOnly')).toEqual([]);
        // il danno del Colpo non porta lo schizzo contundente extra (la balestra e' perforante)
        const c = withWeapon('Tidal Crossbow');
        const w = getWeapons().find(x => x.name === 'Tidal Crossbow')!;
        expect(getStrikeLine(c, getEquippedStrikeItems(c, getWeapons()).find(i => (i as { id?: string }).id === w.id)!, { language: 'en', t: k => k }).damageText).not.toContain('1d4');
        expect(mods.filter(m => m.persistentRoll?.splash).every(m => !m.dice && !m.bonus)).toBe(true);
    });
    it('Jistkan War Crossbow, Bolt of War: 10 perforanti da spargimento solo con l\'interruttore acceso, uguali sul critico (nessun ×2)', () => {
        const c = withWeapon('Jistkan War Crossbow');
        // l'interruttore si accende DAL PANNELLO: la riga `bolt-of-war` deve esistere (revisione di #178), e accenderla fa comparire il pulsante
        const rows = groupsForPanel(collectSituationalEffects(c).groups);
        expect(rows.map(g => g.toggle)).toContain('bolt-of-war');
        // la riga dice «schizzo», non «+10 al danno»: l'effetto è marcato `splash`, 10 perforanti (il testo lo scrive il pannello: SituationalEffectsPanel.boltOfWar.dom.test.tsx)
        const bolt = rows.find(g => g.toggle === 'bolt-of-war')!.effects.find(e => e.kind === 'modifier');
        expect(bolt).toMatchObject({ splash: true, value: 10, type: 'piercing' });
        expect(splashButtons(c, 'Jistkan War Crossbow').buttons).toEqual([]);
        // la riga del Colpo (il totale del danno) non cambia con l'interruttore acceso: lo schizzo non è nel totale
        const damageOf = (ch: Character) => getStrikeLine(ch, getEquippedStrikeItems(ch, getWeapons()).find(i => (i as { name?: string }).name === 'Jistkan War Crossbow')!, { language: 'en', t: k => k }).damageText;
        expect(damageOf(on(c, 'bolt-of-war'))).toBe(damageOf(c));
        // Il tratto «splash» che la description dà al Colpo («the arbalest gains the splash trait») NON è applicato: l'ItemAlteration resta «per azione» (strikePropertyRules.ts) finché
        // l'interruttore dell'arma non si spegne col Colpo; il danno da schizzo, che è il numero, sì
        const { buttons } = splashButtons(on(c, 'bolt-of-war'), 'Jistkan War Crossbow');
        expect(buttons).toHaveLength(1);
        expect(buttons[0]).toMatchObject({ kind: 'base', formula: '10', damageType: 'piercing', splash: true, conditions: [] });
        expect(buttons[0].multiply).toBeUndefined();
    });
});

describe('Potent Nectar (Ardande): la scelta «schizzo» dà 1d4 acido da spargimento al Colpo del nettare, «persistente» il persistente; mai nel totale', () => {
    const nectar = (choice?: string): Character => {
        const potent = featEntry('Potent Nectar');
        return recalculateCharacter({
            ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 17,
            feats: [featEntry('Caustic Nectar'), (choice === undefined ? potent : { ...potent, choices: [choice] }) as CharacterFeat],
        } as Character);
    };
    // Fix QA giro H (C): il Colpo del nettare ha il nome italiano «Nettare» (come «Nettare Caustico» / «Nettare Potente» dei talenti), non «Nectar»
    it('il Colpo «Nectar» si chiama «Nettare» in italiano', () => {
        const c = nectar('splash');
        const strike = getRuleGrantedStrikes(c).find(s => s.id.includes('nectar'))!;
        expect(strike.name).toBe('Nectar');
        expect(strike.nameIt).toBe('Nettare');
    });
    // Fix QA giro H (C), riga 8f: «Select one of the following benefits when you gain this feat» (splash OR persistent): senza la scelta nessuno dei due, non tutti e due
    it('senza la scelta (splash o persistent): né lo schizzo né il persistente (si escludono, la description dice «Select one»)', () => {
        expect(buttons(nectar())).toEqual([]);
    });
    const buttons = (c: Character) => {
        const item = getEquippedStrikeItems(c, getWeapons()).find(i => String((i as { id?: string }).id).includes('nectar'))!;
        const wd = (item as unknown as { weaponData: Parameters<typeof getWeaponOptionalModifiers>[1] }).weaponData;
        return persistentStrikeButtons(getWeaponOptionalModifiers(c, wd, undefined, undefined, 'k'));
    };
    it('scelta «splash»: un pulsante «Danno da spargimento» 1d4 acido, non moltiplicato; nessun persistente', () => {
        const b = buttons(nectar('splash'));
        expect(b.filter(x => x.splash)).toMatchObject([{ kind: 'base', formula: '1d4', damageType: 'acid', splash: true }]);
        expect(b.filter(x => !x.splash && x.damageType === 'acid')).toEqual([]);
        // la riga del Colpo non porta l'acido da schizzo (ne' con la scelta «persistent»: il persistente e' un pulsante)
        const damageOf = (c: Character) => getStrikeLine(c, getEquippedStrikeItems(c, getWeapons()).find(i => String((i as { id?: string }).id).includes('nectar'))!, { language: 'en', t: k => k }).damageText;
        const without = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 17, feats: [featEntry('Caustic Nectar')] } as Character);
        expect(damageOf(nectar('splash'))).toBe(damageOf(without));
    });
    it('scelta «persistent»: il persistente c\'è (1d4 acido) e lo spargimento no', () => {
        const b = buttons(nectar('persistent'));
        expect(b.filter(x => x.splash)).toEqual([]);
        expect(b.filter(x => !x.splash && x.damageType === 'acid').length).toBeGreaterThan(0);
    });
});

describe.each([
    ['Draining Strike', 'Necromancer', 'draining-strike', /\+1d6 spirit/],
    ['United Assault', 'Fighter', 'united-assault', undefined],
])('%s: la spunta si spende col Colpo (una volta, non per ogni Colpo)', (name, className, atom, damage) => {
    it('accesa dà il suo danno; il Colpo la spegne; il Colpo dopo non lo ha', () => {
        const off = build(name, className);
        const c = on(off, atom);
        expect(getEffectiveToggles(c).has(atom)).toBe(true);
        expect(line(c)).not.toBe(line(off));
        if (damage) expect(line(c)).toMatch(damage);
        const spent = spendSingleUseStrikeToggles(c, longsword(c) as never);
        expect(spent).not.toBeNull();
        expect(getEffectiveToggles(spent!).has(atom)).toBe(false);
        expect(line(spent!)).toBe(line(off));
    });
    it('spenta: nessuna spesa; senza il talento la spunta non esiste', () => {
        const c = build(name, className);
        expect(spendSingleUseStrikeToggles(c, longsword(c) as never)).toBeNull();
    });
});
