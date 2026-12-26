/**
 * DamageAlteration `dice-number` con mode `add` (iniziale di Foundry: damage-alteration/rule-element.ts) o senza mode: il valore sono dadi AGGIUNTI al DamageDice
 * con lo stesso slug e fonte (Lethal Finisher: featOptionPicks.test.ts / finalizzatoriLancio.test.ts). Qui i casi vicini che non devono cambiare né contare due volte:
 * - Megaton Strike (alterazione `add` «unstable-state», slug megaton-strike): il dado instabile e' gia' la spunta del modulo dell'Inventore (inventorWeapon.ts),
 *   la lettura generica NON lo somma e il pannello non ha una riga doppione;
 * - Blessed Sentinel (`add`, «contro i demoni»: predicato `target:trait:fiend`): la scheda non conosce il bersaglio, quindi il dado non si somma di nascosto:
 *   il pannello offre una conferma manuale («aumenta di 1») e, confermata, il tiro passa da 1d4 a 2d4.
 * Limite dichiarato: le regole delle AZIONI non sono caricate da getActiveRules (Hellbreaker Strike, stessa forma, e' fuori ambito).
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { getClassFeatureByName } from '../data/classFeatures';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { collectSituationalEffects, getAppliedDamageDice } from './situationalEffects';
import { setSituationToggle } from './situationalToggles';
import { getClassFeatureStrikeDamage } from './classFeatureStrikes';

const effectsJson = (c: Character) => JSON.stringify(collectSituationalEffects(c), (k, v) => (k === 'rollAtoms' ? undefined : v));

describe('Megaton Strike: nessun dado contato due volte', () => {
    const inventor = (): Character => recalculateCharacter({
        ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Inventor')!.id, level: 10,
        classSpecializationId: getClassFeatureByName('Weapon Innovation')!.id, inventorModifications: [],
        feats: [{ featId: 'megaton-strike', level: 4, source: 'class' }] as unknown as Character['feats'],
    } as Character);

    it('spunte esatte del modulo (2d8 a livello 10, +1d8 instabile) e nessun dado in piu\' dalla lettura generica, con o senza lo stato instabile acceso', () => {
        const innov = { name: 'x', traits: [], range: null, innovation: true, damage: '1d8' } as never;
        for (const c of [inventor(), recalculateCharacter(setSituationToggle(inventor(), 'unstable-state', true))]) {
            const optional = getClassFeatureStrikeDamage(c, innov).optional;
            expect(optional.filter(o => o.id.startsWith('inventor:megaton')).map(o => [o.id, o.dice])).toEqual([['inventor:megaton-strike', '2d8'], ['inventor:megaton-strike-unstable', '1d8']]);
            expect(getAppliedDamageDice(c, { weaponDie: 'd8' })).toEqual([]);
        }
    });

    it('nessuna riga «dadi» nel pannello (sarebbe il doppione della spunta «Megaton Strike, unstable function» del modulo), con o senza lo stato instabile', () => {
        for (const c of [inventor(), recalculateCharacter(setSituationToggle(inventor(), 'unstable-state', true))]) {
            expect(effectsJson(c)).not.toMatch(/"alterationProperty":"dice-number/);
        }
    });
});

describe('Blessed Sentinel: il dado contro i demoni non si somma di nascosto', () => {
    const sentinel = (on: boolean): Character => {
        const f = getFeats().find(x => x.name === 'Blessed Sentinel')!;
        // con la Dedizione che il talento richiede: senza non ha effetto
        const feats = [{ featId: 'wylderheart-dedication', level: 2, source: 'class', slotType: 'class' }, { featId: f.id, level: 4, source: 'class', slotType: 'class' }];
        const c = recalculateCharacter({ ...createEmptyCharacter(), level: 6, classId: classes.find(x => x.name === 'Fighter')!.id, feats } as unknown as Character);
        return on ? recalculateCharacter(setSituationToggle(c, 'blessed-sentinel', true)) : c;
    };

    const dieRow = (c: Character) => collectSituationalEffects(c).unresolved.find(e => e.source.name === 'Blessed Sentinel' && e.kind === 'damage-alteration');

    it('spenta: nessun dado e nessuna riga; accesa: 1d4 spirituale e la riga «aumenta di 1» da confermare (il bersaglio è un demone)', () => {
        expect(getAppliedDamageDice(sentinel(false))).toEqual([]);
        expect(dieRow(sentinel(false))).toBeUndefined();
        expect(getAppliedDamageDice(sentinel(true))).toEqual([{ name: 'Blessed Sentinel', dice: '1d4', damageType: 'spirit' }]);
        const row = dieRow(sentinel(true))!;
        expect(row).toMatchObject({ alterationProperty: 'dice-number-add', value: 1, confirmed: false });
        expect(row.manualKey).toBeTruthy();
        expect(JSON.stringify(collectSituationalEffects(sentinel(true)))).not.toMatch(/"alterationProperty":"dice-number"/);
    });

    it('confermato il bersaglio demone: il tiro reale passa da 1d4 a 2d4 (spirituale); tolta la conferma torna 1d4; con la spunta del talento spenta non c\'è nessun dado', () => {
        const on = sentinel(true);
        const confirmed = recalculateCharacter(setSituationToggle(on, dieRow(on)!.manualKey!, true));
        expect(getAppliedDamageDice(confirmed)).toEqual([{ name: 'Blessed Sentinel', dice: '2d4', damageType: 'spirit' }]);
        expect(dieRow(confirmed)).toMatchObject({ confirmed: true }); // la riga resta, per toglierla
        const undone = recalculateCharacter(setSituationToggle(confirmed, dieRow(on)!.manualKey!, false));
        expect(getAppliedDamageDice(undone)).toEqual([{ name: 'Blessed Sentinel', dice: '1d4', damageType: 'spirit' }]);
        const talentOff = recalculateCharacter(setSituationToggle(confirmed, 'blessed-sentinel', false));
        expect(getAppliedDamageDice(talentOff)).toEqual([]);
    });
});
