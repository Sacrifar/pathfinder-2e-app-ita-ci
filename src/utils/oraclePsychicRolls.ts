import type { Character } from '../types/character';
import type { OptionalRollModifier } from './situationalEffects';
import { getPsiCantripInfos } from './psychicAmps';
import { hasDivineAegis, hasMeddlingFutures, hasWhispersOfWeakness } from './oracleSimpleFeats';
import { getOracleCurseboundApplied } from './oracleCurseEffects';
import { hasEmotionalSurge, hasPsychicRapport } from './psychicSimpleFeats';

function tick(id: string, name: string, nameIt: string, selectors: string[], bonus: number,
    reminderText: string, reminderTextIt: string, bonusType = 'status'): OptionalRollModifier {
    return { id: 'class:' + id, name, nameIt, source: name, sourceIt: nameIt, bonus, bonusType, selectors,
        ...(selectors.includes('impulse-attack') ? { everyAttackRoll: true } : {}),
        conditions: [], reminderText, reminderTextIt };
}

const attacks = ['attack', 'spell-attack', 'impulse-attack', 'skill-*'];
const futures = ['Meddling Futures', 'Futuri Interferenti'] as const;

export function oraclePsychicRolls(c: Character): OptionalRollModifier[] {
    const out: OptionalRollModifier[] = [];
    const amp = c.psychicAmpTracking?.activeAmp;
    if (amp?.cantrip === 'omnidirectional-scan' && amp.kind === 'standard'
        && getPsiCantripInfos(c).some(info => info.slug === amp.cantrip)) {
        const scan = ['Omnidirectional Scan', 'Scansione Onnidirezionale'] as const;
        out.push(tick('scan-attack', ...scan, ['attack', 'spell-attack', 'impulse-attack'], 1,
            'Against the scanned enemy.', 'Contro il nemico esaminato.', 'circumstance'),
        tick('scan-damage', ...scan, ['damage', 'spell-damage', 'impulse-damage'], 1,
            'Against the scanned enemy.', 'Contro il nemico esaminato.', 'circumstance'));
    }
    if (hasEmotionalSurge(c)) {
        out.push(tick('emotional-surge', 'Emotional Surge', 'Impeto Emotivo', attacks, 2,
            'After Emotional Surge until your next turn starts.', 'Dopo Impeto Emotivo, fino all’inizio del tuo prossimo turno.'));
    }
    if (hasPsychicRapport(c)) {
        out.push(tick('psychic-rapport', 'Psychic Rapport', 'Rapporto Psichico',
            ['skill-deception', 'skill-diplomacy', 'skill-intimidation', 'perception'], 1,
            'After a mental spell until your next turn starts. Perception only to Sense Motive.',
            'Dopo un incantesimo mentale, fino all’inizio del tuo prossimo turno. Percezione solo per Percepire Intenzioni.', 'circumstance'));
    }
    if (hasWhispersOfWeakness(c)) {
        out.push(tick('whispers-of-weakness', 'Whispers of Weakness', 'Sussurri di Debolezza', attacks, 2,
            'Next attack against that foe this turn, including a skill check as part of an attack action.',
            'Prossimo attacco contro quel nemico in questo turno, inclusa una prova di abilità come parte di un’azione di attacco.'));
    }
    if (hasDivineAegis(c)) {
        for (const divine of [false, true]) {
            const mod = tick(divine ? 'divine-aegis-divine' : 'divine-aegis-magic', 'Divine Aegis', 'Egida Divina', ['all-saves'], divine ? -1 : 1,
                (divine ? 'Divine effects' : 'Nondivine magic') + ' until your next turn starts.',
                (divine ? 'Effetti divini' : 'Magia non divina') + ' fino all’inizio del tuo prossimo turno.', 'circumstance');
            out.push({ ...mod, exclusiveGroup: 'divine-aegis' });
        }
    }
    if (hasMeddlingFutures(c)) {
        const cursebound = getOracleCurseboundApplied(c);
        // PC2 p. 139: Adept says “cursebound 3”, the other spirits say “at least”.
        out.push(tick('meddling-warrior-attack', ...futures, ['strike-attack'], 1, '1 · Warrior, next Strike.', '1 · Guerriero, prossimo Colpo.'),
            tick('meddling-warrior-damage', ...futures, ['damage'], cursebound >= 3 ? 6 : 2, '1 · Warrior, next Strike.', '1 · Guerriero, prossimo Colpo.'),
            tick('meddling-adept', ...futures, ['perception', 'skill-*'], cursebound === 3 ? 2 : 1,
                '2 · Adept, next Perception check or skill action.', '2 · Adepto, prossima prova di Percezione o azione di abilità.'));
    }
    return out;
}

/** Heal and Harm can have two rolls. Only the damage branch already includes status damage. */
export function meddlingSage(c: Character, rank: number, status: number, separateHealing: boolean): OptionalRollModifier[] {
    if (!hasMeddlingFutures(c)) return [];
    const amount = rank + (getOracleCurseboundApplied(c) >= 3 ? 3 : 0);
    const base = tick('meddling-sage', ...futures, ['spell-damage'], amount, '3 · Sage, next spell.', '3 · Saggio, prossimo incantesimo.');
    if (separateHealing && status <= 0) {
        const selectors = ['spell-damage', 'spell-healing'];
        return [{ ...base, selectors, sharedAcross: selectors }];
    }
    const extra = amount - Math.max(0, status);
    return [
        ...(extra > 0 ? [{ ...base, bonus: extra }] : []),
        ...(separateHealing ? [{ ...base, id: base.id + '-healing', selectors: ['spell-healing'] }] : []),
    ];
}
