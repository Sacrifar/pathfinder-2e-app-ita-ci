/**
 * Specifica delle condizioni legate al morire (controllo K2 / lotto L4 di docs/audit/ANALISI-BUCHI-AUDIT-2.md).
 *
 * Tabella delle transizioni Morente / Ferito / Condannato / Privo di sensi / Prono scritta DAL MANUALE, non dal codice:
 * ogni `it` cita la regola (Player Core 1, "Hit Points, Healing, and Dying" p. 410-411 e "Conditions Related to Dying" p. 412)
 * e, tra parentesi quadre, il bug storico di docs/BUG-REGISTRO.md che quella regola avrebbe preso. `conditionModifiers.test.ts`
 * copre ciò che l'implementatore ha pensato; qui si parte dal testo delle regole. Se una riga è rossa su codice nuovo, è una
 * regressione o un bug nuovo: non riscrivere la riga per farla tornare verde.
 *
 * Funzioni sotto prova (src/utils/conditionModifiers.ts): gainedConditionValue (si ottiene Morente/Ferito),
 * updateConditionValue ("+"/"-" della card), effectiveDyingMax (Condannato), loseDyingCondition (si perde Morente),
 * restoreHitPoints (PF da 0 a ≥ 1), removeConditionWithGrants (fine di Privo di sensi), getGrantedConditions (concessioni).
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import { getConditions } from '../data/pf2e-loader';
import {
    applyLongRestToConditions,
    calculateConditionPenalties,
    effectiveDyingMax,
    gainedConditionValue,
    getACPenalty,
    getConditionSlug,
    getGrantedConditions,
    getPerceptionPenalty,
    getSavePenalty,
    isDeadFromDying,
    loseDyingCondition,
    removeConditionWithGrants,
    restoreHitPoints,
    updateConditionValue,
} from './conditionModifiers';

type Cond = { id: string; value?: number };

const idOf = (name: string): string => {
    const found = getConditions().find(c => c.name === name);
    if (!found) throw new Error(`Condizione assente dai dati: ${name}`);
    return found.id;
};
const dying = (value = 1): Cond => ({ id: idOf('Dying'), value });
const wounded = (value = 1): Cond => ({ id: idOf('Wounded'), value });
const doomed = (value = 1): Cond => ({ id: idOf('Doomed'), value });
const unconscious = (): Cond => ({ id: idOf('Unconscious') });

const slugs = (list: Cond[]): string[] => list.map(c => getConditionSlug(c.id)).sort();
const valueOf = (list: Cond[], slug: string): number | undefined => list.find(c => getConditionSlug(c.id) === slug)?.value;
/** Le condizioni attive: quelle memorizzate più quelle concesse (come le mostra la scheda). */
const effectiveSlugs = (list: Cond[]): string[] => [...slugs(list), ...getGrantedConditions(list).map(g => g.slug)].sort();

const BASE_MAX = 4; // "If this value ever reaches dying 4, you die" (Player Core p. 411)

describe('specifica condizioni: Morente / Ferito / Condannato / Privo di sensi / Prono (Player Core, appendice Condizioni)', () => {
    describe('ottenere Morente (0 PF)', () => {
        it('[B023] "If you have the wounded condition, increase your dying value by an amount equal to your wounded value" (p. 410): Ferito 2 + Morente 1 → Morente 3', () => {
            expect(gainedConditionValue([wounded(2)], idOf('Dying'), 1, BASE_MAX)).toBe(3);
        });

        it('[B023] senza Ferito il Morente resta 1; con colpo critico ("dying 2 instead", p. 410) resta 2; con Ferito 1 diventa 3', () => {
            expect(gainedConditionValue([], idOf('Dying'), 1, BASE_MAX)).toBe(1);
            expect(gainedConditionValue([], idOf('Dying'), 2, BASE_MAX)).toBe(2);
            expect(gainedConditionValue([wounded(1)], idOf('Dying'), 2, BASE_MAX)).toBe(3);
        });

        it('[B023] il valore di Morente non supera il valore a cui si muore: Ferito 3 + Morente 2 = 5 → 4 (morto), Robusto (base 5) → 5', () => {
            expect(gainedConditionValue([wounded(3)], idOf('Dying'), 2, BASE_MAX)).toBe(4);
            expect(gainedConditionValue([wounded(3)], idOf('Dying'), 2, 5)).toBe(5);
        });

        it('[B023] SCELTA DI MODELLAZIONE (non è una regola del manuale): Ferito si ferma a dyingMax - 1 (3; Robusto 4) perché con Ferito = dyingMax ogni Morente varrebbe già la morte', () => {
            expect(gainedConditionValue([], idOf('Wounded'), 9, BASE_MAX)).toBe(3);
            expect(gainedConditionValue([], idOf('Wounded'), 9, 5)).toBe(4);
        });

        it('0 PF → Morente concede Privo di sensi, e questo Accecato, Impreparato e Prono (p. 412 "you fall prone"; dying.json: "you are Unconscious")', () => {
            expect(effectiveSlugs([dying(1)])).toEqual(['blinded', 'dying', 'off-guard', 'prone', 'unconscious']);
        });

        it('Privo di sensi: −4 di stato a CA, Percezione e Riflessi; Impreparato e Prono non si cumulano (CA −6 in tutto, p. 412)', () => {
            const p = calculateConditionPenalties([dying(1)]);
            expect(getACPenalty(p)).toBe(-6);
            // le penalità di stato non si cumulano: Privo di sensi e Accecato (entrambi di stato) danno −4, non −8
            expect(getPerceptionPenalty(p)).toBe(-4);
            expect(getSavePenalty('dex', p)).toBe(-4);
        });
    });

    describe('Morente durante lo stato di Morente ("+" / "-" sulla card, danno subito)', () => {
        it('[B031] aumentare Morente a mano ("+") NON somma Ferito: il valore di Ferito si aggiunge solo quando si ottiene Morente (p. 410-411)', () => {
            const after = updateConditionValue([dying(1), wounded(1)], idOf('Dying'), 2, BASE_MAX);
            expect(valueOf(after, 'dying')).toBe(2);
            expect(valueOf(after, 'wounded')).toBe(1);
        });

        it('[B031] il "+" si ferma al valore a cui si muore (p. 411); Ferito al massimo dyingMax - 1 (scelta di modellazione, non regola del manuale)', () => {
            expect(valueOf(updateConditionValue([dying(3), wounded(1)], idOf('Dying'), 9, BASE_MAX), 'dying')).toBe(4);
            expect(valueOf(updateConditionValue([dying(3), wounded(1)], idOf('Wounded'), 9, BASE_MAX), 'wounded')).toBe(3);
        });
    });

    describe('Condannato', () => {
        it('[B030] "The maximum dying value at which you die is reduced by your doomed value" (p. 412): Condannato 1 → si muore a Morente 3', () => {
            expect(effectiveDyingMax([doomed(1)], BASE_MAX)).toBe(3);
            expect(effectiveDyingMax([doomed(2)], 5)).toBe(3);
            expect(effectiveDyingMax([], BASE_MAX)).toBe(4);
        });

        it('[B030] il massimo ridotto vale anche quando si ottiene Morente: Ferito 2 + Condannato 1 + Morente 2 = 4 → 3', () => {
            expect(gainedConditionValue([wounded(2), doomed(1)], idOf('Dying'), 2, BASE_MAX)).toBe(3);
        });

        it('[B030] SCELTA DI MODELLAZIONE: Condannato non abbassa il tetto di Ferito (che resta dyingMax BASE - 1); il manuale non dice nulla sul tetto di Ferito', () => {
            expect(gainedConditionValue([doomed(1)], idOf('Wounded'), 9, BASE_MAX)).toBe(3);
            expect(valueOf(loseDyingCondition([dying(1), wounded(2), doomed(1)], idOf('Dying'), 0, BASE_MAX), 'wounded')).toBe(3);
        });

        it('LIMITE DEL MODELLO (non regola): il massimo di Morente non scende sotto 1, quindi Condannato 3, 4 e 9 su base 4 danno lo stesso valore', () => {
            expect(effectiveDyingMax([doomed(4)], BASE_MAX)).toBe(1);
            expect(effectiveDyingMax([doomed(9)], BASE_MAX)).toBe(1);
        });

        // `effectiveDyingMax` resta ≥ 1 (tetto del valore di Morente); la morte è un segnale derivato a parte (`isDeadFromDying`), decisione utente 2026-11-13.
        it('"If your maximum dying value is ever reduced to 0, you instantly die" (p. 412): Condannato ≥ massimo di Morente è morte istantanea, anche senza Morente (segnale di morte)', () => {
            expect(isDeadFromDying([doomed(4)], BASE_MAX)).toBe(true);
            expect(isDeadFromDying([doomed(5)], 5)).toBe(true);
            expect(isDeadFromDying([doomed(9)], BASE_MAX)).toBe(true);
            expect(isDeadFromDying([doomed(3)], BASE_MAX)).toBe(false);
            expect(isDeadFromDying([doomed(4)], 5)).toBe(false);
        });

        it('"you die upon reaching dying 3 instead of dying 4" (p. 412): Morente raggiunge il massimo effettivo → morto (Condannato 1: a Morente 3)', () => {
            expect(isDeadFromDying([dying(4)], BASE_MAX)).toBe(true);
            expect(isDeadFromDying([dying(3)], BASE_MAX)).toBe(false);
            expect(isDeadFromDying([dying(3), doomed(1)], BASE_MAX)).toBe(true);
            expect(isDeadFromDying([dying(2), doomed(1)], BASE_MAX)).toBe(false);
            expect(isDeadFromDying([dying(4)], 5)).toBe(false);
            expect(isDeadFromDying([dying(5)], 5)).toBe(true);
        });

        it('senza Morente né Condannato non si è morti; Ferito da solo non uccide; Morente doppio (slug e _id) vale il più alto', () => {
            expect(isDeadFromDying([], BASE_MAX)).toBe(false);
            expect(isDeadFromDying([wounded(3)], BASE_MAX)).toBe(false);
            expect(isDeadFromDying([{ id: 'dying', value: 1 }, dying(4)], BASE_MAX)).toBe(true);
        });

        it('il segnale è derivato: il tetto del valore di Morente non cambia e la lista non viene toccata', () => {
            const list = [doomed(4), dying(1)];
            const copy = JSON.parse(JSON.stringify(list));
            isDeadFromDying(list, BASE_MAX);
            expect(list).toEqual(copy);
            expect(effectiveDyingMax(list, BASE_MAX)).toBe(1);
        });

        it('"Your doomed value decreases by 1 each time you get a full night\'s rest" (p. 412): riposo lungo Condannato 2 → 1, 1 → tolto', () => {
            expect(valueOf(applyLongRestToConditions([doomed(2)]), 'doomed')).toBe(1);
            expect(applyLongRestToConditions([doomed(1)])).toEqual([]);
        });
    });

    describe('perdere Morente', () => {
        it('[B010] "Anytime you lose the dying condition, you gain the wounded 1 condition" (p. 411): Morente 2 → Ferito 1', () => {
            const after = loseDyingCondition([dying(2)], idOf('Dying'), 0, BASE_MAX);
            expect(valueOf(after, 'wounded')).toBe(1);
            expect(slugs(after)).not.toContain('dying');
        });

        it('[B010] "…or increase your wounded value by 1 if you already have that condition": Ferito 1 → 2, una sola voce', () => {
            const after = loseDyingCondition([dying(1), wounded(1)], idOf('Dying'), 0, BASE_MAX);
            expect(valueOf(after, 'wounded')).toBe(2);
            expect(after.filter(c => getConditionSlug(c.id) === 'wounded')).toHaveLength(1);
        });

        it('[B010] "If you\'re still at 0 Hit Points, you remain unconscious" (p. 411): perso Morente a 0 PF → Privo di sensi, con Prono concesso', () => {
            const after = loseDyingCondition([dying(1)], idOf('Dying'), 0, BASE_MAX);
            expect(slugs(after)).toEqual(['unconscious', 'wounded']);
            expect(effectiveSlugs(after)).toContain('prone');
            expect(effectiveSlugs(after)).toContain('blinded');
        });

        it('[B010] "If you\'re restored to 1 Hit Point or more… you lose the dying and unconscious conditions": con PF ≥ 1 niente Privo di sensi (Ferito +1)', () => {
            const after = loseDyingCondition([dying(1)], idOf('Dying'), 5, BASE_MAX);
            expect(slugs(after)).not.toContain('unconscious');
            expect(valueOf(after, 'wounded')).toBe(1);
        });

        it('SCELTA DI MODELLAZIONE (per il manuale Ferito 3 diventerebbe 4): perdendo Morente Ferito non supera dyingMax - 1, quindi 3 resta 3 (Robusto: 4)', () => {
            expect(valueOf(loseDyingCondition([dying(1), wounded(3)], idOf('Dying'), 0, BASE_MAX), 'wounded')).toBe(3);
            expect(valueOf(loseDyingCondition([dying(1), wounded(3)], idOf('Dying'), 0, 5), 'wounded')).toBe(4);
        });

        it('Ferito presente due volte (slug e _id Foundry): una sola voce, alzata una sola volta', () => {
            const after = loseDyingCondition([dying(1), { id: 'wounded', value: 1 }, wounded(1)], idOf('Dying'), 0, BASE_MAX);
            expect(after.filter(c => getConditionSlug(c.id) === 'wounded')).toHaveLength(1);
            expect(valueOf(after, 'wounded')).toBe(2);
        });
    });

    describe('guarigione da 0 PF', () => {
        it('[B021] "You lose the dying condition automatically and wake up if you ever have 1 Hit Point or more" (p. 411): Morente 2, PF 0 → 5: niente Morente né Privo di sensi, Ferito 1', () => {
            const after = restoreHitPoints([dying(2)], 0, 5, BASE_MAX);
            expect(slugs(after)).not.toContain('dying');
            expect(slugs(after)).not.toContain('unconscious');
            expect(effectiveSlugs(after)).not.toContain('unconscious');
            expect(valueOf(after, 'wounded')).toBe(1);
        });

        it('[B021] a 0 PF stabilizzato (Privo di sensi, non Morente) e curato: "If you receive healing… you lose the unconscious condition" (p. 412), Ferito invariato', () => {
            const after = restoreHitPoints([unconscious(), wounded(1)], 0, 8, BASE_MAX);
            expect(effectiveSlugs(after)).not.toContain('unconscious');
            expect(valueOf(after, 'wounded')).toBe(1);
        });

        it('[B021] ogni Privo di sensi presente (anche memorizzato due volte, slug e _id) sparisce con la cura da 0 PF', () => {
            const after = restoreHitPoints([{ id: 'unconscious' }, unconscious()], 0, 5, BASE_MAX);
            expect(slugs(after)).not.toContain('unconscious');
        });

        it('[B021] Morente doppio (slug e _id): tolti entrambi, Ferito +1 una volta sola', () => {
            const after = restoreHitPoints([{ id: 'dying', value: 1 }, dying(1), wounded(1)], 0, 5, BASE_MAX);
            expect(slugs(after)).not.toContain('dying');
            expect(valueOf(after, 'wounded')).toBe(2);
        });

        // Player Core p. 412: "If you're unconscious and have more than 1 Hit Point (typically because you're asleep…), you wake up… You take
        // damage, provided the damage doesn't reduce you to 0 Hit Points… You receive healing other than the natural healing you get from resting."
        it('"You receive healing other than the natural healing you get from resting" (p. 412): Privo di sensi a PF > 0 si sveglia con una guarigione (12 → 20 PF); Prono resta', () => {
            const after = restoreHitPoints([unconscious()], 12, 20, BASE_MAX);
            expect(slugs(after)).not.toContain('unconscious');
            expect(effectiveSlugs(after)).toContain('prone'); // Prono (staccato) resta; Impreparato viene da Prono
        });

        it('"You take damage, provided the damage doesn\'t reduce you to 0 Hit Points" (p. 412): Privo di sensi a PF > 0 si sveglia con un danno che non lo porta a 0 PF (12 → 5 PF)', () => {
            const after = restoreHitPoints([unconscious()], 12, 5, BASE_MAX);
            expect(slugs(after)).not.toContain('unconscious');
        });

        it('ogni Privo di sensi presente (slug e _id) si perde nel risveglio a PF > 0, le altre condizioni restano', () => {
            const after = restoreHitPoints([{ id: 'unconscious' }, unconscious(), wounded(1)], 12, 20, BASE_MAX);
            expect(slugs(after)).not.toContain('unconscious');
            expect(valueOf(after, 'wounded')).toBe(1);
        });

        it('"the natural healing you get from resting" (p. 412): il riposo (guarigione naturale) NON sveglia chi è Privo di sensi con PF > 0', () => {
            const list = [unconscious()];
            expect(restoreHitPoints(list, 12, 20, BASE_MAX, { naturalHealing: true })).toBe(list);
        });

        it('la guarigione naturale non cambia il passaggio da 0 PF: 0 → 8 toglie comunque Privo di sensi e Morente', () => {
            const after = restoreHitPoints([dying(2)], 0, 8, BASE_MAX, { naturalHealing: true });
            expect(slugs(after)).not.toContain('dying');
            expect(effectiveSlugs(after)).not.toContain('unconscious');
        });

        it('un danno resta un danno anche con l\'opzione di guarigione naturale (12 → 5 sveglia)', () => {
            expect(slugs(restoreHitPoints([unconscious()], 12, 5, BASE_MAX, { naturalHealing: true }))).not.toContain('unconscious');
        });

        it('"You take damage" (p. 412): addormentato 12/20 con PF temporanei che assorbono tutto il danno (PF 12 → 12, evento danno) si sveglia', () => {
            const after = restoreHitPoints([unconscious()], 12, 12, BASE_MAX, { event: 'damage' });
            expect(slugs(after)).not.toContain('unconscious');
        });

        it('"You receive healing" (p. 412): cura a PF massimi (20 → 20) o azzerata dalla penalità della cura magica (12 → 12), evento cura, sveglia', () => {
            expect(slugs(restoreHitPoints([unconscious()], 20, 20, BASE_MAX, { event: 'healing' }))).not.toContain('unconscious');
            expect(slugs(restoreHitPoints([unconscious()], 12, 12, BASE_MAX, { event: 'healing' }))).not.toContain('unconscious');
        });

        it('PF invariati senza evento (12 → 12) non cambiano nulla; il riposo senza evento resta escluso', () => {
            const list = [unconscious()];
            expect(restoreHitPoints(list, 12, 12, BASE_MAX)).toBe(list);
            expect(restoreHitPoints(list, 12, 20, BASE_MAX, { naturalHealing: true })).toBe(list);
        });

        it('un danno che porta a 0 PF con evento danno non sveglia: resta Privo di sensi', () => {
            const list = [unconscious()];
            expect(restoreHitPoints(list, 12, 0, BASE_MAX, { event: 'damage' })).toBe(list);
        });

        it('senza Privo di sensi un cambio di PF sopra 0 non tocca la lista (stesso oggetto)', () => {
            const list = [wounded(1)];
            expect(restoreHitPoints(list, 12, 20, BASE_MAX)).toBe(list);
            expect(restoreHitPoints(list, 12, 5, BASE_MAX)).toBe(list);
        });

        it('Privo di sensi a PF > 0: se il danno lo porta a 0 PF resta Privo di sensi (e diventa Morente a parte), e senza variazione di PF nulla cambia', () => {
            const list = [unconscious()];
            expect(slugs(restoreHitPoints(list, 12, 0, BASE_MAX))).toContain('unconscious');
            expect(restoreHitPoints(list, 12, 12, BASE_MAX)).toBe(list);
        });

        it('senza passaggio da ≤ 0 a ≥ 1 PF nulla cambia (ancora a 0, già sopra 0, danno)', () => {
            const list = [dying(2)];
            expect(restoreHitPoints(list, 0, 0, BASE_MAX)).toBe(list);
            expect(restoreHitPoints(list, 3, 8, BASE_MAX)).toBe(list);
            expect(restoreHitPoints(list, 3, 0, BASE_MAX)).toBe(list);
        });

        it('Condannato non cambia il Ferito guadagnato curandosi da 0 PF: Ferito 2 → 3', () => {
            expect(valueOf(restoreHitPoints([dying(1), wounded(2), doomed(1)], 0, 5, BASE_MAX), 'wounded')).toBe(3);
        });
    });

    describe('fine di Privo di sensi e Prono', () => {
        it('[B038] "When you gain this condition, you fall prone" (p. 412): quando finisce Privo di sensi la creatura NON si rialza da sola, Prono resta (CA −2, non −6)', () => {
            const after = removeConditionWithGrants([unconscious()], idOf('Unconscious'));
            expect(slugs(after)).toEqual(['prone']);
            const p = calculateConditionPenalties(after);
            expect(getACPenalty(p)).toBe(-2);
            expect(getPerceptionPenalty(p)).toBe(0); // Accecato e Privo di sensi spariscono
        });

        it('[B038] Prono resta anche quando finisce il Morente che concedeva Privo di sensi (cura a ≥ 1 PF): Prono, Ferito, niente Privo di sensi', () => {
            const after = restoreHitPoints([dying(2)], 0, 5, BASE_MAX);
            expect(slugs(after)).toEqual(['prone', 'wounded']);
        });

        it('[B038] Prono già presente: togliere Privo di sensi non lo duplica', () => {
            const after = removeConditionWithGrants([unconscious(), { id: idOf('Prone') }], idOf('Unconscious'));
            expect(slugs(after)).toEqual(['prone']);
        });

        it('Prono concede Impreparato (Conditions Appendix, Prone: "off-guard"), che sparisce se Prono viene tolto', () => {
            expect(effectiveSlugs([{ id: idOf('Prone') }])).toEqual(['off-guard', 'prone']);
            expect(effectiveSlugs(removeConditionWithGrants([{ id: idOf('Prone') }], idOf('Prone')))).toEqual([]);
        });

        it('una condizione non legata a Privo di sensi non lascia Prono (tolto Accecato non compare nulla)', () => {
            const after = removeConditionWithGrants([{ id: idOf('Blinded') }, { id: 'frightened', value: 1 }], idOf('Blinded'));
            expect(slugs(after)).toEqual(['frightened']);
        });
    });

    describe('copertura della specifica', () => {
        it('i sei bug storici K2 corretti (B010, B021, B023, B030, B031, B038) hanno almeno una riga in questo file', () => {
            // Il titolo di ogni `it` porta il bug tra parentesi quadre; questo test fallisce se qualcuno cancella tutte le righe di un bug.
            const source = readFileSync(fileURLToPath(import.meta.url), 'utf8');
            for (const bug of ['B010', 'B021', 'B023', 'B030', 'B031', 'B038']) {
                expect(source.includes(`[${bug}]`), bug).toBe(true);
            }
        });
    });
});
