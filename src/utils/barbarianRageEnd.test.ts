/**
 * Che cosa lascia la Furia (Player Core 2): «Rage lasts for 1 minute, until you fall unconscious, or until the encounter ends…
 * When you stop raging, you lose any remaining temporary Hit Points from Rage, and can't gain temporary Hit Points from using the
 * Rage action again for 1 minute». Eccezioni: Revitalizing Rage (17°: basta un turno intero senza Furia) e Second Wind
 * (i PF temporanei subito, poi Affaticato). Ogni passo passa da `recalculateCharacter`, come la scheda.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types/character';
import { getClassIdByName } from '../data/classSpecializations';
import { getConditions, getFeats } from '../data/pf2e-loader';
import { getBattleFormsByFamily } from '../data/battleForms';
import { recalculateCharacter } from './characterRecalculator';
import { startRaging, stopRaging, getRageTempHP, hasActiveRageState } from './barbarianRage';
import { clearRageTempHpLock } from './rageTempHp';
import { applyCombatResetEffects, applyTurnStartEffects, tickTurnEffects } from './turnEffects';
import { activateBattleForm } from './battleFormState';
import { addConditionToCharacter } from './sheetCharacterActions';
import { hasClassFeatureOf } from './classFeatureOf';
import { collectSituationalEffects, groupsForPanel } from './situationalEffects';
import { setSituationToggle } from './situationalToggles';

const barbarian = (level = 8, feats: Character['feats'] = []): Character => recalculateCharacter({
    ...createEmptyCharacter(), level, classId: getClassIdByName('Barbarian')!, classSpecializationId: 'instinct_fury', feats,
});
const temp = (c: Character) => c.hitPoints.temporary ?? 0;
const rage = (c: Character, secondWind = false) => recalculateCharacter(startRaging(c, { secondWind }));
const end = (c: Character) => recalculateCharacter(stopRaging(c));
/** A turn boundary: the end of the current turn, then the start of the next one */
const turns = (c: Character, n: number) => Array.from({ length: n }).reduce<Character>(x => recalculateCharacter(applyTurnStartEffects(tickTurnEffects(x))), c);
const condition = (name: string) => getConditions().find(x => x.name === name)!;
const add = (c: Character, name: string, value?: number) => recalculateCharacter(addConditionToCharacter(c, condition(name), value)!);
const has = (c: Character, name: string) => (c.conditions ?? []).some(x => x.id === condition(name).id);

describe('dopo la Furia: 1 minuto senza i suoi PF temporanei', () => {
    it('una nuova Furia si può fare, ma senza PF temporanei', () => {
        const again = rage(end(rage(barbarian())));
        expect(hasActiveRageState(again)).toBe(true);
        expect(temp(again)).toBe(0);
    });

    it('conta 10 turni (a iniziativa): al nono ancora niente, al decimo di nuovo pieni', () => {
        const after = end(rage(barbarian()));
        expect(temp(rage(turns(after, 9)))).toBe(0);
        expect(temp(rage(turns(after, 10)))).toBe(getRageTempHP(after));
    });

    it('Furia finita allo scadere dei 10 round: il minuto parte da lì, intero', () => {
        const raging = rage(barbarian());
        const done = turns(raging, 10);
        expect(hasActiveRageState(done)).toBe(false);
        expect(done.rageTempHpLock).toEqual({ roundsRemaining: 10 });
    });

    it('«è passato 1 minuto» e l\'azzeramento dell\'iniziativa tolgono l\'attesa', () => {
        const after = end(rage(barbarian()));
        expect(temp(rage(clearRageTempHpLock(after)))).toBe(getRageTempHP(after));
        expect(applyCombatResetEffects(after).rageTempHpLock).toBeUndefined();
    });

    it('i PF temporanei di un\'altra fonte restano, e la nuova Furia non li tocca', () => {
        const other = recalculateCharacter({ ...end(rage(barbarian())), hitPoints: { ...barbarian().hitPoints, temporary: 6 } });
        const again = rage(other);
        expect(temp(again)).toBe(6);
        expect(temp(end(again))).toBe(6);
    });

    it('Dragon Transformation sopra una Furia senza PF: dà solo i suoi, che vanno via con la Furia', () => {
        const dragon = barbarian(16, [{ featId: 'dragon-transformation', level: 16, source: 'class' }]);
        const again = rage(end(rage(dragon)));
        const inForm = recalculateCharacter(activateBattleForm(again, {
            formId: getBattleFormsByFamily('Dragon Form')[0].id, rank: 6, source: 'feat', grantedBy: 'Dragon Transformation', choices: { dragonForm: 'diabolic' },
        }));
        expect(temp(inForm)).toBe(10);
        expect(temp(end(inForm))).toBe(0);
    });
});

describe('Revitalizing Rage (17°): basta un turno intero senza Furia', () => {
    it('Furia terminata a mano nel proprio turno: la fine di questo turno e un turno intero', () => {
        const after = end(rage(barbarian(17)));
        expect(temp(rage(turns(after, 1)))).toBe(0);
        expect(temp(rage(turns(after, 2)))).toBe(getRageTempHP(after));
    });

    it('Furia finita fuori dal proprio turno: il turno successivo, intero, basta', () => {
        const after = end(rage(barbarian(17)));
        const started = applyTurnStartEffects(after);
        expect(temp(rage(started))).toBe(0);
        const over = recalculateCharacter(tickTurnEffects(started));
        expect(temp(rage(over))).toBe(getRageTempHP(over));
    });

    it('il 17° livello preso durante il minuto di attesa: basta comunque un turno intero', () => {
        const waiting = { ...end(rage(barbarian(16))), level: 17 };
        const over = recalculateCharacter(tickTurnEffects(applyTurnStartEffects(recalculateCharacter(waiting))));
        expect(temp(rage(over))).toBe(getRageTempHP(over));
    });

    it('Furia scaduta a inizio turno: quel turno intero basta', () => {
        const done = turns(rage(barbarian(17)), 10);
        expect(temp(rage(done))).toBe(0);
        expect(temp(rage(turns(done, 1)))).toBe(getRageTempHP(done));
    });
});

describe('Second Wind: i PF temporanei prima del minuto, poi Affaticato', () => {
    const feats: Character['feats'] = [{ featId: 'second-wind', level: 2, source: 'class' }];

    it('con il talento la Furia ridà i PF temporanei; alla fine sei Affaticato', () => {
        const again = rage(end(rage(barbarian(8, feats))), true);
        expect(temp(again)).toBe(getRageTempHP(again));
        expect(has(again, 'Fatigued')).toBe(false);
        const over = end(again);
        expect(temp(over)).toBe(0);
        expect(has(over, 'Fatigued')).toBe(true);
    });

    it('vale anche col talento salvato per _id Foundry', () => {
        const rawId = getFeats().find(f => f.id === 'second-wind')!.rawId!;
        const c = barbarian(8, [{ featId: rawId, level: 2, source: 'class' }]);
        expect(temp(rage(end(rage(c)), true))).toBeGreaterThan(0);
    });

    it('preso a un livello sopra quello attuale non vale', () => {
        expect(temp(rage(end(rage(barbarian(1, feats))), true))).toBe(0);
    });

    it('senza il talento non vale', () => {
        expect(temp(rage(end(rage(barbarian())), true))).toBe(0);
    });

    it('fuori dall\'attesa non serve e non affatica', () => {
        expect(has(end(rage(barbarian(8, feats), true)), 'Fatigued')).toBe(false);
    });
});

// La Dedizione non è la classe: la Furia si accende dal pannello situazionale, e l'attesa vale anche per lei
describe('Dedizione del Barbaro', () => {
    const dedicated = (level = 18) => recalculateCharacter({
        ...createEmptyCharacter(), level, classId: getClassIdByName('Fighter')!,
        feats: [{ featId: 'barbarian-dedication', level: 2, source: 'class' as const }],
    });
    const panelRage = (c: Character) => groupsForPanel(collectSituationalEffects(c).groups).find(g => g.toggle === 'self:effect:rage');

    it('non conta come Barbaro (niente Furia Rivitalizzante), ha la riga «Furia» nel pannello, e dopo resta l\'attesa di 1 minuto', () => {
        const c = dedicated();
        expect(hasClassFeatureOf(c, 'Barbarian')).toBe(false);
        expect(panelRage(c)).toBeDefined();
        const raging = recalculateCharacter(setSituationToggle(c, 'self:effect:rage', true));
        expect(hasActiveRageState(raging)).toBe(true);
        const off = recalculateCharacter(setSituationToggle(raging, 'self:effect:rage', false));
        expect(hasActiveRageState(off)).toBe(false);
        expect(off.rageTempHpLock).toEqual({ roundsRemaining: 10 });
    });
});

// «Requirements You aren't fatigued or raging»: vale solo per entrare, una Furia già accesa continua
describe('Affaticato: non si entra in Furia', () => {
    it('con la condizione, per id Foundry e per nome breve, la Furia non parte e non succede altro', () => {
        for (const c of [add(barbarian(), 'Fatigued'), recalculateCharacter({ ...barbarian(), conditions: [{ id: 'fatigued' }] })]) {
            expect(startRaging(c)).toBe(c);
        }
    });

    // La spunta di un talento che richiede la Furia la accende insieme: da Affaticati non parte, e la spunta non resta
    it('spuntare un effetto «in Furia» da Affaticati non accende niente', () => {
        const c = add(barbarian(8, [{ featId: 'follow-up-assault', level: 8, source: 'class' }]), 'Fatigued');
        const group = collectSituationalEffects(c).groups.find(g => g.toggle === 'follow-up-assault');
        expect(group).toBeDefined();
        const ticked = recalculateCharacter(setSituationToggle(c, 'follow-up-assault', true));
        expect(hasActiveRageState(ticked)).toBe(false);
        expect(ticked.activeToggles ?? []).not.toContain('follow-up-assault');
    });

    it('diventare Affaticati durante la Furia non la chiude', () => {
        expect(hasActiveRageState(add(rage(barbarian()), 'Fatigued'))).toBe(true);
    });

    it('dopo la Furia con Secondo Respiro si è Affaticati: niente altra Furia finché la condizione resta', () => {
        const c = barbarian(8, [{ featId: 'second-wind', level: 2, source: 'class' }]);
        const tired = end(rage(end(rage(c)), true));
        expect(hasActiveRageState(rage(tired))).toBe(false);
        expect(hasActiveRageState(rage(tired, true))).toBe(false);
        expect(hasActiveRageState(rage({ ...tired, conditions: [] }))).toBe(true);
    });
});

describe('privi di sensi: la Furia finisce', () => {
    it('Morente 1 aggiunto dalla scheda: Furia finita, i suoi PF temporanei via, attesa avviata', () => {
        const down = add(rage(barbarian()), 'Dying', 1);
        expect(hasActiveRageState(down)).toBe(false);
        expect(temp(down)).toBe(0);
        expect(down.rageTempHpLock).toBeDefined();
    });

    it('Privo di Sensi, per id Foundry e per nome breve', () => {
        expect(hasActiveRageState(add(rage(barbarian()), 'Unconscious'))).toBe(false);
        const bySlug = recalculateCharacter({ ...rage(barbarian()), conditions: [{ id: 'unconscious' }] });
        expect(hasActiveRageState(bySlug)).toBe(false);
    });

    it('un\'altra condizione non la tocca', () => {
        expect(hasActiveRageState(add(rage(barbarian()), 'Frightened', 1))).toBe(true);
    });

    it('da privi di sensi non si entra in Furia', () => {
        const asleep = add(barbarian(), 'Unconscious');
        const tried = rage(asleep);
        expect(hasActiveRageState(tried)).toBe(false);
        expect(temp(tried)).toBe(0);
        expect(tried.rageTempHpLock).toBeUndefined();
    });
});
