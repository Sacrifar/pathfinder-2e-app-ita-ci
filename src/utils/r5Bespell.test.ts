import { describe, it, expect } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat, type EquippedItem } from '../types';
import { getFeats, getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { getFistWeapon } from './fistStrike';
import { getBespellDamageType, getBespellTradition, getBespellStrikesModifiers } from './bespellStrikes';
import { collectSituationalEffects } from './situationalEffects';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { DamageLabel } from '../components/common/DamageFormula';
import { setActiveLanguage } from './defaultLanguage';
import { applyArmedToFormula, clearArmedModifiers, setArmedModifier } from './optionalRollStore';

/**
 * Lotto R5 (K16): Bespell Strikes + Secrets of Steel. Bespell Strikes (free action, once per turn, after a non-cantrip spell): the weapon or unarmed attack deals an extra 1d6 force damage
 * (1d8 with Arcana of Iron), of the spell's type when it dealt another, and gains the tradition trait. Secrets of Steel: +1d8 of the same type on a critical hit, added after the doubling.
 */
const feat = (name: string, level: number): CharacterFeat => {
    const f = getFeats().find(x => x.name === name);
    if (!f) throw new Error(`feat ${name}`);
    return { featId: f.rawId || f.id, level, source: 'class', slotType: 'class' } as CharacterFeat;
};
const longsword = () => getWeapons().find(w => w.name === 'Longsword')!;
const items = (): EquippedItem[] => [{ id: longsword().id, instanceId: 'w-0', name: 'Longsword', bulk: 1, quantity: 1, wielded: { hands: 1 as const } } as unknown as EquippedItem];
const build = (cls: string, level: number, feats: CharacterFeat[], extra: Partial<Character> = {}): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName(cls)!, level, feats, equipment: items(), ...extra } as unknown as Character);
const ticks = (c: Character, weapon = longsword()) => getWeaponOptionalModifiers(c, weapon, undefined, undefined, 'b-1');
const bespell = (c: Character, weapon = longsword()) => ticks(c, weapon).find(m => m.id.endsWith('bespell-strikes'));
const secrets = (c: Character) => ticks(c).find(m => m.id.endsWith('bespell-strikes:secrets-of-steel'));

describe('Bespell Strikes: una spunta sul Colpo, mai sempre attiva', () => {
    it('con il talento ogni Colpo (arma e pugno) ha la spunta +1d6 forza; senza il talento nulla', () => {
        const c = build('Wizard', 4, [feat('Bespell Strikes', 4)]);
        const m = bespell(c)!;
        expect(m).toBeDefined();
        expect(m.dice).toBe('1d6');
        expect(m.diceType).toBe('force');
        expect(m.bonus).toBe(0);
        expect(bespell(c, getFistWeapon(c)), 'pugno').toBeDefined();
        expect(bespell(build('Wizard', 4, []))).toBeUndefined();
    });
    it('il danno del Colpo sulla carta NON include il d6 (si arma la spunta quando si dichiara)', () => {
        const withFeat = build('Wizard', 4, [feat('Bespell Strikes', 4)]);
        const without = build('Wizard', 4, []);
        const text = (c: Character) => getStrikeLine(c, getEquippedStrikeItems(c, getWeapons()).find(i => (i as { name?: string }).name === 'Longsword')!, { language: 'en', t: (k: string) => k }).damageText;
        expect(text(withFeat)).toBe(text(without));
    });
    it('il tipo è quello dell\'incantesimo tenuto sulla scheda (fuoco), forza di default', () => {
        const c = build('Wizard', 4, [feat('Bespell Strikes', 4)], { bespellStrikesType: 'fire' });
        expect(getBespellDamageType(c)).toBe('fire');
        expect(bespell(c)!.diceType).toBe('fire');
        expect(getBespellDamageType({ bespellStrikesType: 'nonsense' })).toBe('force');
    });
    it('il registro dei tiri: etichetta «+1d6 forza Colpi Incantati» senza parentesi annidate (che il registro svuota), tipo in italiano; in inglese lo slug', () => {
        // Difetto del QA di R5: «(+1d6 Colpi Incantati (+1d6 forza))» col nome che conteneva già una parentesi → il registro mostrava «()» al posto del tipo
        const c = build('Wizard', 10, [feat('Bespell Strikes', 4), feat('War Mage Dedication', 2), feat('Secrets of Steel', 10)]);
        expect(bespell(c)!.name).toBe('Bespell Strikes');
        expect(bespell(c)!.nameIt).toBe('Colpi Incantati');
        const roll = (lang: 'it' | 'en', crit: boolean, cls = c) => {
            setActiveLanguage(lang);
            clearArmedModifiers();
            for (const m of ticks(cls)) setArmedModifier(m, true);
            const r = applyArmedToFormula('damage', '1d8', [], 'b-1', crit, undefined, false, 'slashing');
            clearArmedModifiers();
            return r.labelSuffix;
        };
        try {
            expect(roll('it', false)).toBe(' (+1d6 forza Colpi Incantati)');
            expect(roll('en', false)).toBe(' (+1d6 force Bespell Strikes)');
            expect(roll('it', true)).toBe(" (+1d6 forza Colpi Incantati) (+1d8 forza Segreti dell'Acciaio)");
            const cold = build('Wizard', 10, [feat('Bespell Strikes', 4), feat('War Mage Dedication', 2), feat('Secrets of Steel', 10)], { bespellStrikesType: 'cold' });
            const it = roll('it', true, cold);
            expect(it).toContain('+1d6 freddo Colpi Incantati');
            expect(it).not.toMatch(/cold|force/);
            for (const s of [roll('it', true), roll('en', true), it]) expect(s).not.toMatch(/\(\s*\)|\([^)]*\([^)]*\)/);
            // La vista del registro (desktop, mobile e GM usano DamageLabel): il tipo diventa UNA icona con il nome accessibile, il nome della spunta resta testo
            const html = renderToStaticMarkup(createElement(DamageLabel, { text: `Spada Lunga (${'tagliente'})${roll('it', false)}`, language: 'it' }));
            expect(html.match(/damage-type-icon/g)).toHaveLength(2);
            expect(html).toContain('title="forza"');
            expect(html).toContain('Colpi Incantati');
        } finally { setActiveLanguage(null); }
    });
    it('una spunta generica con dadi tipizzati dice il tipo in EN e in IT, anche se il nome è tradotto da localizeSourceName o ha solo nameIt; «precision» → «precisione»', () => {
        const base = { bonus: 0, bonusType: 'untyped', selectors: ['damage'], conditions: [] as string[] };
        const cases = [
            { ...base, id: 'g1', name: 'Flame Feat', source: 'Flame Feat', nameIt: 'Talento Fuoco', dice: '1d6', diceType: 'fire' },
            { ...base, id: 'g2', name: 'Precise Thing', source: 'Precise Thing', sourceIt: 'Cosa Precisa', dice: '2d6', diceType: 'precision' },
            { ...base, id: 'g3', name: 'Discordant Voice', source: 'Discordant Voice', dice: '1d6', diceType: 'sonic' },
        ];
        const expected: Record<string, [string, string]> = { g1: ['fire', 'fuoco'], g2: ['precision', 'precisione'], g3: ['sonic', 'sonoro'] };
        try {
            for (const m of cases) {
                for (const [lang, idx] of [['en', 0], ['it', 1]] as const) {
                    setActiveLanguage(lang);
                    clearArmedModifiers();
                    setArmedModifier(m as never, true);
                    const s = applyArmedToFormula('damage', '1d8', [], undefined, false, undefined, false, 'slashing').labelSuffix;
                    expect(s, `${m.id} ${lang}`).toContain(`${m.dice} ${expected[m.id][idx]} `);
                }
            }
        } finally { clearArmedModifiers(); setActiveLanguage(null); }
    });
    it('il promemoria di Secrets of Steel rimanda all\'opzione «Specializzazione critica» della personalizzazione dell\'arma, da togliere a fine turno', () => {
        const c = build('Wizard', 10, [feat('Bespell Strikes', 4), feat('War Mage Dedication', 2), feat('Arcana of Iron', 8), feat('Secrets of Steel', 10)]);
        expect(secrets(c)!.reminderTextIt).toMatch(/personalizzazione dell'arma e toglila a fine turno/);
        expect(secrets(c)!.reminderText).toMatch(/weapon's customization, and turn it off at the end of the turn/);
        expect(secrets(c)!.reminderTextIt).not.toMatch(/spunta della specializzazione/);
    });
    it('Arcana of Iron (War Mage) porta il dado a 1d8', () => {
        const c = build('Wizard', 10, [feat('Bespell Strikes', 4), feat('War Mage Dedication', 2), feat('Arcana of Iron', 8)]);
        expect(bespell(c)!.dice).toBe('1d8');
    });
    it('il tratto di tradizione: Mago arcano, Oracolo divino', () => {
        expect(getBespellTradition(build('Wizard', 4, [feat('Bespell Strikes', 4)]))).toBe('arcane');
        expect(getBespellTradition(build('Oracle', 4, [feat('Bespell Strikes', 4)]))).toBe('divine');
        // Stregone: la tradizione del lignaggio (classe) e, con la dedica, quella scelta con la Dedizione
        expect(getBespellTradition(build('Sorcerer', 4, [feat('Bespell Strikes', 4)], { classSpecializationId: 'bloodline_aberrant' } as Partial<Character>))).toBe('occult');
        expect(getBespellTradition(build('Sorcerer', 4, [feat('Bespell Strikes', 4)], { classSpecializationId: 'bloodline_elemental' } as Partial<Character>))).toBe('primal');
        const dedication = { ...feat('Sorcerer Dedication', 2), choiceMap: { bloodline: 'bloodline_angelic' } } as CharacterFeat;
        expect(getBespellTradition(build('Fighter', 4, [dedication, feat('Bespell Strikes', 4)]))).toBe('divine');
        expect(bespell(build('Wizard', 4, [feat('Bespell Strikes', 4)]))!.reminderText).toMatch(/arcane trait/);
        expect(bespell(build('Wizard', 4, [feat('Bespell Strikes', 4)]))!.reminderTextIt).toMatch(/arcano/);
    });
});

describe('Secrets of Steel: +1d8 sul critico, dopo il raddoppio, dello stesso tipo', () => {
    const wizard = (extra: Partial<Character> = {}) => build('Wizard', 10, [feat('Bespell Strikes', 4), feat('War Mage Dedication', 2), feat('Arcana of Iron', 8), feat('Secrets of Steel', 10)], extra);
    it('una seconda spunta, solo sul critico (non moltiplicata), del tipo di Colpi Incantati, che richiede Colpi Incantati attivi', () => {
        const m = secrets(wizard({ bespellStrikesType: 'cold' }))!;
        expect(m).toBeDefined();
        expect(m.dice).toBe('1d8');
        expect(m.critical).toBe(true);
        expect(m.diceType).toBe('cold');
        expect(m.conditions).toContain('self:effect:bespell-strikes');
    });
    it('UNA sola spunta 1d8 sul critico: il lettore generico della regola del talento non ne aggiunge una seconda, né il gruppo «Colpi Incantati attivi», con l\'interruttore spento e acceso', () => {
        for (const activeToggles of [[], ['self:effect:bespell-strikes']]) {
            const c = wizard({ activeToggles });
            expect(ticks(c).filter(m => m.dice === '1d8' && m.critical === true)).toHaveLength(1);
            const eff = collectSituationalEffects(c);
            expect(eff.groups.flatMap(g => g.effects).filter(e => /Secrets of Steel/.test(e.source.name))).toEqual([]);
            expect(eff.groups.some(g => g.toggle === 'self:effect:bespell-strikes')).toBe(false);
        }
    });
    it('la formula tirata: colpo normale = d8 dell\'arma + 1d8 di Colpi Incantati (Arcana of Iron); critico: il d8 si raddoppia con il resto, il +1d8 di Secrets of Steel si aggiunge DOPO, una volta', () => {
        clearArmedModifiers();
        const c = wizard();
        for (const m of ticks(c)) setArmedModifier(m, true);
        const normal = applyArmedToFormula('damage', '1d8', [], 'b-1', false, undefined, false);
        expect(normal.formula).toBe('1d8+1d8');
        expect(normal.criticalExtra).toBe('');
        const crit = applyArmedToFormula('damage', '1d8', [], 'b-1', true, undefined, false);
        expect(crit.formula).toBe('1d8+1d8');
        expect(crit.criticalExtra).toBe('+1d8');
        clearArmedModifiers();
    });
    it('la spunta si consuma con il tiro dei danni: il secondo Colpo dello stesso turno si arma di nuovo (nessun «sempre attivo»)', () => {
        clearArmedModifiers();
        const c = wizard();
        setArmedModifier(bespell(c)!, true);
        expect(applyArmedToFormula('damage', '1d8', [], 'b-1', false).formula).toBe('1d8+1d8');
        expect(applyArmedToFormula('damage', '1d8', [], 'b-1', false).formula).toBe('1d8');
        clearArmedModifiers();
    });
    it('senza il talento o senza Colpi Incantati nessuna spunta di Secrets of Steel', () => {
        expect(secrets(build('Wizard', 10, [feat('Bespell Strikes', 4), feat('War Mage Dedication', 2), feat('Arcana of Iron', 8)]))).toBeUndefined();
        expect(getBespellStrikesModifiers(build('Wizard', 10, [feat('War Mage Dedication', 2), feat('Secrets of Steel', 10)]))).toEqual([]);
    });
});
