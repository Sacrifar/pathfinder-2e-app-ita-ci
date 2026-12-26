/**
 * Ranger Hunter's Edge: data shown in the Ranger modal.
 *
 * The edge is chosen at level 1 (`classSpecializationId`: `edge_flurry`, `edge_outwit`, `edge_precision`).
 * The numbers of each edge (multiple attack penalty, skill/AC bonuses, precision dice) are NOT computed here:
 * they come from the Foundry class-feature rules through the generic pipeline (classFeatureChoices.ts,
 * classFeatureStrikes.ts, situationalEffects). This module only holds the descriptions, which follow the
 * class-feature text of the bundled data (Player Core 2).
 */

import type { Character } from '../types/character';
import { viewForClass } from './classFeatureOf';

export type HuntersEdgeType = 'flurry' | 'outwit' | 'precision' | 'vindication';

export interface HuntersEdgeData {
    id: string;
    name: string;
    nameIt: string;
    description: string;
    descriptionIt: string;
    /** Lines shown under the description (what the edge gives, from the class-feature text) */
    benefits: string[];
    benefitsIt: string[];
    /** Extra benefit of Masterful Hunter (level 17) for this edge */
    masterful: string;
    masterfulIt: string;
}

export const HUNTERS_EDGES: Record<HuntersEdgeType, HuntersEdgeData> = {
    'flurry': {
        id: 'edge_flurry',
        name: 'Flurry',
        nameIt: 'Raffica',
        description: 'You have trained to unleash a devastating flurry of attacks upon your prey.',
        descriptionIt: 'Ti sei addestrato a scatenare una devastante raffica di attacchi sulla tua preda.',
        benefits: [
            'Against your hunted prey, the multiple attack penalty is -3 (-2 with an agile attack) on the second attack of the turn instead of -5',
            'and -6 (-4 with an agile attack) on the third or subsequent attack instead of -10',
        ],
        benefitsIt: [
            'Contro la tua preda cacciata la penalità di attacco multiplo è -3 (-2 con un attacco agile) sul secondo attacco del turno invece di -5',
            'e -6 (-4 con un attacco agile) sul terzo o successivo invece di -10',
        ],
        masterful: 'With master proficiency in the weapon: -2 (-1 agile) on the second attack and -4 (-2 agile) on the third and subsequent attacks against the prey.',
        masterfulIt: 'Con competenza maestra nell\'arma: -2 (-1 agile) sul secondo attacco e -4 (-2 agile) sul terzo e successivi contro la preda.',
    },
    'outwit': {
        id: 'edge_outwit',
        name: 'Outwit',
        nameIt: 'Astuzia Superiore',
        description: 'You are talented at outwitting your prey.',
        descriptionIt: 'Sei bravo a superare in astuzia la tua preda.',
        benefits: [
            '+1 circumstance bonus to AC against your prey\'s attacks',
            '+2 circumstance bonus to Deception, Intimidation and Stealth checks and to checks to Recall Knowledge about the prey',
        ],
        benefitsIt: [
            'Bonus di circostanza +1 alla CA contro gli attacchi della tua preda',
            'Bonus di circostanza +2 alle prove di Inganno, Intimidazione e Furtività e alle prove per Ricordare Conoscenze sulla preda',
        ],
        masterful: 'Master proficiency in one of those skills: its bonus becomes +4. Master proficiency with your armor: the AC bonus becomes +2.',
        masterfulIt: 'Competenza maestra in una di quelle abilità: il suo bonus diventa +4. Competenza maestra nell\'armatura: il bonus alla CA diventa +2.',
    },
    'precision': {
        id: 'edge_precision',
        name: 'Precision',
        nameIt: 'Precisione',
        description: 'You have trained to aim for your prey\'s weak points.',
        descriptionIt: 'Ti sei addestrato a mirare ai punti deboli della tua preda.',
        benefits: [
            'The first time you hit your hunted prey in a round, you deal 1d8 additional precision damage',
            'The extra damage is 2d8 at level 11 and 3d8 at level 19',
        ],
        benefitsIt: [
            'La prima volta in un round che colpisci la tua preda cacciata infliggi 1d8 danni di precisione aggiuntivi',
            'Il danno extra è 2d8 al livello 11 e 3d8 al livello 19',
        ],
        masterful: 'The second hit in a round against the prey also deals 1d8 precision damage (2d8 at level 19); at level 19 the third hit deals 1d8.',
        masterfulIt: 'Anche il secondo colpo in un round contro la preda infligge 1d8 danni di precisione (2d8 al livello 19); al livello 19 il terzo colpo infligge 1d8.',
    },
    'vindication': {
        id: 'edge_vindication',
        name: 'Vindicator',
        nameIt: 'Giustiziere',
        description: 'You have been specially trained to use guile and magic to reveal hidden threats (Vindicator, War of Immortals).',
        descriptionIt: 'Sei stato addestrato in modo speciale a usare astuzia e magia per svelare minacce nascoste (Giustiziere, War of Immortals).',
        benefits: [
            '+1 status bonus to spell attack rolls against your hunted prey (optional modifier with Hunt Prey active)',
            'Your prey takes a -1 status penalty to saving throws against your divine spells (reminder: the app does not track targets)',
            "You follow a deity and gain its sanctification; trained in Religion instead of Nature; trained in your deity's favored weapon",
            "Warden spells are divine spells (Wisdom) and you gain the Vindicator's Mark warden spell",
        ],
        benefitsIt: [
            'Bonus di status +1 ai tiri per colpire con incantesimo contro la tua preda cacciata (modificatore opzionale con Cacciare la Preda attivo)',
            "La tua preda subisce penalità di status -1 ai tiri salvezza contro i tuoi incantesimi divini (promemoria: l'app non traccia i bersagli)",
            "Segui una divinità e ottieni la sua santificazione; addestrato in Religione invece che in Natura; addestrato nell'arma preferita della divinità",
            "Gli incantesimi del custode sono incantesimi divini (Saggezza) e ottieni l'incantesimo del custode Marchio del Giustiziere",
        ],
        masterful: 'The status bonus to divine spell attack rolls against your prey becomes +2, and their status penalty to saves against your divine spells -2.',
        masterfulIt: 'Il bonus di status ai tiri per colpire con incantesimi divini contro la preda diventa +2 e la sua penalità di status ai tiri salvezza contro i tuoi incantesimi divini -2.',
    },
};

/** The builder stores `edge_flurry`; older data used `ranger_flurry`. Both map to the edge type. */
export function edgeIdToType(edgeId: string | undefined | null): HuntersEdgeType | null {
    const m = edgeId?.match(/^(?:ranger|edge)_(flurry|outwit|precision|vindication)$/);
    return m ? (m[1] as HuntersEdgeType) : null;
}

export function getHuntersEdgeType(character: Character): HuntersEdgeType | null {
    // Dual Class: the Ranger may be the second class (its view carries its edge as classSpecializationId)
    const spec = viewForClass(character, 'Ranger').classSpecializationId;
    const edgeId = Array.isArray(spec) ? spec[0] : spec;
    return edgeIdToType(edgeId);
}

export function getHuntersEdge(character: Character): HuntersEdgeData | null {
    const type = getHuntersEdgeType(character);
    return type ? HUNTERS_EDGES[type] : null;
}

export function hasHuntersEdgeAny(character: Character): boolean {
    return getHuntersEdgeType(character) !== null;
}

/** Ranger with the Vindication edge (Vindicator): divine warden spells, Religion instead of Nature. */
export function isVindicator(character: Character): boolean {
    return getHuntersEdgeType(character) === 'vindication';
}
