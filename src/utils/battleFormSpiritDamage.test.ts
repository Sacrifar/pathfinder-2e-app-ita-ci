/**
 * One with the Spirits in una forma di battaglia (Divine Mysteries p. 295): «Your Strikes gain the benefits of a ghost touch property rune. Whenever you
 * deal damage with a Strike, you can choose to have that Strike deal spirit damage, rather than its usual damage type». Gli attacchi di una forma sono
 * Colpi; Player Core, Polymorph, limita a circostanza, stato e penalità i bonus alle statistiche della forma, e questa non è un numero.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types';
import { migrateCharacter } from '../types/character';
import { ancestries } from '../data';
import type { BattleFormSelection } from '../data/battleForms';
import { getEffectByName } from '../data/effectLibrary';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { createActiveEffect, defaultEffectChoices } from './effectInstances';
import { setSituationToggle } from './situationalToggles';
import { computeBattleFormView } from './battleFormView';

const ANIMAL_BEAR = 'gQnDKDeBTtjwOWAk';
const FIRE_ELEMENTAL = 'lmAwCy7isFvLYdGd';
const TOGGLE = 'one-with-the-spirits-damage';

const build = (extra: Partial<Character> = {}): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: getClassIdByName('Druid')!, level: 16, ancestryId: ancestries.find(a => a.name === 'Human')!.id, ...extra,
} as unknown as Character);
const withEffect = (...names: string[]) => build({
    activeEffects: names.map(name => {
        const def = getEffectByName(name)!;
        return createActiveEffect(def, `inst-${def.id}`, { choices: defaultEffectChoices(def) });
    }),
});
const spiritOn = (c: Character) => recalculateCharacter(setSituationToggle(c, TOGGLE, true));
const strikes = (c: Character, formId: string) => computeBattleFormView(c, { formId, rank: 6, source: 'spell' } as BattleFormSelection)!.strikes;
const types = (c: Character, formId: string) => strikes(c, formId).map(s => s.damage.damageType);

describe('Uno con gli Spiriti nelle forme di battaglia', () => {
    it('interruttore spento: i tipi della forma', () => {
        const c = withEffect('One with the Spirits');
        expect(types(c, ANIMAL_BEAR)).toEqual(types(build(), ANIMAL_BEAR));
        expect(types(c, ANIMAL_BEAR)).not.toContain('spirit');
    });

    it('interruttore acceso: ogni Colpo della forma, anche a distanza, infligge danno spirituale con gli stessi numeri', () => {
        const on = spiritOn(withEffect('One with the Spirits'));
        for (const formId of [ANIMAL_BEAR, FIRE_ELEMENTAL]) {
            const off = strikes(build(), formId);
            const lit = strikes(on, formId);
            expect(lit.length).toBeGreaterThan(0);
            expect(lit.map(s => s.damage.damageType), formId).toEqual(off.map(() => 'spirit'));
            expect(lit.map(s => s.damage.totalFormula), formId).toEqual(off.map(s => s.damage.totalFormula));
        }
        expect(strikes(on, FIRE_ELEMENTAL).some(s => s.range)).toBe(true);
    });

    it('i dadi extra di un altro tipo tengono il loro, come sui Colpi con le armi', () => {
        const extrasOf = (c: Character) => strikes(c, FIRE_ELEMENTAL).flatMap(s => s.extras.map(e => e.damageType));
        expect(extrasOf(spiritOn(withEffect('One with the Spirits')))).toEqual(extrasOf(build()));
    });

    it('la forma ha il Tocco Spettrale mentre l\'effetto è acceso, con o senza l\'interruttore', () => {
        const c = withEffect('One with the Spirits');
        for (const strike of strikes(c, ANIMAL_BEAR)) expect(strike.properties).toContain('ghost-touch');
        for (const strike of strikes(build(), ANIMAL_BEAR)) expect(strike.properties).not.toContain('ghost-touch');
    });

    it('effetto spento con la spunta rimasta: di nuovo i tipi della forma', () => {
        const gone = recalculateCharacter({ ...spiritOn(withEffect('One with the Spirits')), activeEffects: [] });
        expect(types(gone, ANIMAL_BEAR)).toEqual(types(build(), ANIMAL_BEAR));
        for (const strike of strikes(gone, ANIMAL_BEAR)) expect(strike.properties).not.toContain('ghost-touch');
    });

    it('il +1 spirituale della Trance dello Spirito resta fuori dalle forme', () => {
        const trance = withEffect('Enter Spirit Trance');
        expect(strikes(trance, ANIMAL_BEAR).map(s => s.damage.totalFormula)).toEqual(strikes(build(), ANIMAL_BEAR).map(s => s.damage.totalFormula));
    });

    it('il tentacolo di Devouring Dark Form (l\'attacco senz\'armi del personaggio) segue l\'interruttore', async () => {
        const { getBattleForms } = await import('../data/battleForms');
        const dark = getBattleForms().find(f => f.name === 'Devouring Dark Form')!;
        const tentacle = (c: Character) => computeBattleFormView(c, { formId: dark.id, rank: 1, source: 'feat', choices: { 'devouring-dark-form': 'tentacle' } } as BattleFormSelection)!
            .strikes.find(s => s.slug === 'tentacle')!;
        expect(tentacle(build()).damage.damageType).toBe('bludgeoning');
        expect(tentacle(spiritOn(withEffect('One with the Spirits'))).damage.damageType).toBe('spirit');
        expect(tentacle(withEffect('One with the Spirits')).properties).toContain('ghost-touch');
    });

    // I numeri della ricetta «Da ricontrollare nel browser» di docs/report/fix-innati-6.md
    it('fixture O3S1-druido-forma-L12, Forma di Animale (Scimmia): Pugno +20, 2d6+1, spirituale con l\'interruttore', async () => {
        const { readFileSync } = await import('node:fs');
        const { join } = await import('node:path');
        const { getBattleFormFamilyOptions } = await import('./battleFormTab');
        const stored = migrateCharacter(JSON.parse(readFileSync(join(process.cwd(), 'scripts', 'qa', 'fixtures', 'O3S1-druido-forma-L12.json'), 'utf8')));
        const base = recalculateCharacter(stored);
        const ape = getBattleFormFamilyOptions(base).families[0].forms[0];
        expect(ape.name).toBe('Animal Form (Ape)');
        const fist = (c: Character) => computeBattleFormView(c, { formId: ape.id, rank: 2, source: 'spell' } as BattleFormSelection)!.strikes
            .map(s => [s.slug, s.attack, s.damage.formula, s.damage.damageType, (s.properties ?? []).includes('ghost-touch')]);
        const def = getEffectByName('One with the Spirits')!;
        const on = recalculateCharacter({ ...base, activeEffects: [createActiveEffect(def, 'inst-spirits', { choices: defaultEffectChoices(def) })] });
        expect(fist(base)).toEqual([['fist', 20, '2d6+1', 'bludgeoning', false]]);
        expect(fist(on)).toEqual([['fist', 20, '2d6+1', 'bludgeoning', true]]);
        expect(fist(spiritOn(on))).toEqual([['fist', 20, '2d6+1', 'spirit', true]]);
    });
});
