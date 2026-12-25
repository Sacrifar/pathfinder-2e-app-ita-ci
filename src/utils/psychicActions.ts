/**
 * Psyche actions granted by the subconscious mind (Calculate Threats, Fade Into Daydreams, Recall the Teachings,
 * Restore the Mind). They have the psyche trait: usable only while the Psyche is unleashed.
 * The app is a paper-sheet replacement, not a VTT: the effects that touch the character are applied with a manual
 * button (a buff / the Concealed condition until the player ends it); the effects on allies are reminders.
 */

import type { Character, Buff } from '../types/character';
import { getPsychicSubconsciousMind } from './characterChoices';
import { classViewOf } from './classFeatureOf';
import { isPsycheUnleashed, restUnleashPsyche } from './psychicUnleashPsyche';
import { setSituationToggle } from './situationalToggles';
import { getConditionSlug } from './conditionModifiers';

export type PsycheActionId = 'calculate-threats' | 'fade-into-daydreams' | 'recall-the-teachings' | 'restore-the-mind';

export interface PsycheAction {
    id: PsycheActionId;
    /** Subconscious mind (slug) that grants it */
    mindId: string;
    nameEn: string;
    nameIt: string;
    textEn: string;
    textIt: string;
    /** True when the action changes the character sheet (buff / condition) and can be ended */
    selfEffect: boolean;
}

export const PSYCHE_ACTIONS: PsycheAction[] = [
    {
        id: 'calculate-threats', mindId: 'precise-discipline', nameEn: 'Calculate Threats', nameIt: 'Calcolare le Minacce', selfEffect: true,
        textEn: '+2 circumstance bonus to AC and Reflex saves until the start of your next turn.',
        textIt: 'Bonus di circostanza +2 a CA e tiri salvezza su Riflessi fino all\'inizio del tuo prossimo turno.',
    },
    {
        id: 'fade-into-daydreams', mindId: 'wandering-reverie', nameEn: 'Fade Into Daydreams', nameIt: 'Svanire nei Sogni a Occhi Aperti', selfEffect: true,
        textEn: 'You become Concealed until the start of your next turn (it cannot be used to Hide).',
        textIt: 'Diventi Nascosto alla vista (Concealed) fino all\'inizio del tuo prossimo turno (non vale per Nascondersi).',
    },
    {
        id: 'recall-the-teachings', mindId: 'gathered-lore', nameEn: 'Recall the Teachings', nameIt: 'Richiamare gli Insegnamenti', selfEffect: false,
        textEn: 'Until the start of your next turn you count as prepared to Aid all allies within 30 feet; when you Aid one of them you roll Occultism (auditory, linguistic).',
        textIt: 'Fino all\'inizio del tuo prossimo turno conti come preparato ad Aiutare tutti gli alleati entro 9 m; quando Aiuti uno di loro tiri Occultismo (uditivo, linguistico).',
    },
    {
        id: 'restore-the-mind', mindId: 'emotional-acceptance', nameEn: 'Restore the Mind', nameIt: 'Ripristinare la Mente', selfEffect: false,
        textEn: 'One ally within 30 feet (then immune for 10 minutes) gets either +1 status bonus to saves against mental effects until your psyche ends, or regains HP equal to 2 + double your level.',
        textIt: 'Un alleato entro 9 m (poi immune per 10 minuti) ottiene un bonus di status +1 ai TS contro effetti mentali finché la tua psiche non termina, oppure recupera PF pari a 2 + il doppio del tuo livello.',
    },
];

export function getPsycheActionById(id: string): PsycheAction | undefined {
    return PSYCHE_ACTIONS.find(a => a.id === id);
}

/** The psyche action granted by the subconscious mind of the character (none without a chosen mind). */
export function getCharacterPsycheAction(character: Character): PsycheAction | undefined {
    const mind = getPsychicSubconsciousMind(character);
    return mind ? PSYCHE_ACTIONS.find(a => a.mindId === mind.id) : undefined;
}

/** Restore the Mind healing: 2 + double the level. */
export function getRestoreTheMindHealing(character: Character): number {
    return 2 + 2 * Math.max(1, character.level || 1);
}

const THREATS_BUFF_PREFIX = 'psychic:calculate-threats';
const CONCEALED_ATOM = 'self:condition:concealed';

function threatsBuffs(): Buff[] {
    const base = { name: 'Calculate Threats', bonus: 2, type: 'circumstance' as const, duration: 1, source: THREATS_BUFF_PREFIX };
    return [
        { ...base, id: `${THREATS_BUFF_PREFIX}:ac`, selector: 'ac' },
        { ...base, id: `${THREATS_BUFF_PREFIX}:reflex`, selector: 'reflex' },
    ];
}

/** Whether the self effect of the action is on the sheet right now. */
export function isPsycheActionActive(character: Character, id: PsycheActionId): boolean {
    if (id === 'calculate-threats') return (character.buffs || []).some(b => b.source === THREATS_BUFF_PREFIX);
    if (id === 'fade-into-daydreams') {
        return (character.conditions || []).some(c => getConditionSlug(c.id) === 'concealed');
    }
    return false;
}

export type PsycheActionFailure = 'no-action' | 'not-unleashed' | 'wrong-mind';

/** Use the action: it needs the matching subconscious mind and the Psyche unleashed. The caller recalculates. */
export function applyPsycheAction(character: Character, id: PsycheActionId): { character: Character; error?: PsycheActionFailure } {
    const action = getPsycheActionById(id);
    if (!action) return { character, error: 'no-action' };
    if (getCharacterPsycheAction(character)?.id !== id) return { character, error: 'wrong-mind' };
    if (!isPsycheUnleashed(character)) return { character, error: 'not-unleashed' };
    if (id === 'calculate-threats') {
        const rest = (character.buffs || []).filter(b => b.source !== THREATS_BUFF_PREFIX);
        return { character: { ...character, buffs: [...rest, ...threatsBuffs()] } };
    }
    if (id === 'fade-into-daydreams') return { character: setSituationToggle(character, CONCEALED_ATOM, true) };
    return { character };
}

/** End the self effect (start of the next turn): removes the buff / the Concealed condition. */
export function endPsycheAction(character: Character, id: PsycheActionId): Character {
    if (id === 'calculate-threats') {
        return { ...character, buffs: (character.buffs || []).filter(b => b.source !== THREATS_BUFF_PREFIX) };
    }
    if (id === 'fade-into-daydreams') return setSituationToggle(character, CONCEALED_ATOM, false);
    return character;
}

/**
 * The night: the Unleashed Psyche, its recovery and the effect of the mind's action (until the next turn at most) are over, even when the
 * Psyche had already subsided. Same object when nothing was on. The class is asked too: a mind stays on the sheet when the class changes.
 */
export function endPsycheOnRest(character: Character): Character {
    const calm = restUnleashPsyche(character);
    const action = classViewOf(calm, 'Psychic') ? getCharacterPsycheAction(calm) : undefined;
    return action && isPsycheActionActive(calm, action.id) ? endPsycheAction(calm, action.id) : calm;
}
