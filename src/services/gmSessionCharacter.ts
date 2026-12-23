import type { Character } from '../types';
import { classes } from '../data';
import { calculateConditionPenalties, getEffectiveConditions } from '../utils/conditionModifiers';
import { getAbilityModifier } from '../utils/pf2e-math';
import { getPublishedDefenseDCs, type DCNote, type PublishedDefenseDCs } from '../utils/defenseDCs';
import { getAC, getClassDC, getPerceptionMod } from '../utils/sheetStats';
import { hasInitiativeTiebreak } from '../utils/initiativeTiebreak';
import { getAllyOffers, type PublishedOffer } from '../utils/allyOffers';
import { getSessionMinions } from '../utils/sessionMinions';
import type { PublishedMinion } from '../utils/sessionMinionsRead';

export interface SessionCharacterStats {
    characterName: string;
    /** Livello del personaggio (F6 L10: serve al GM per il livello del gruppo). I membri pubblicati da versioni vecchie non lo hanno. */
    level: number;
    dex: number;
    /** Vince i pareggi d'iniziativa contro gli avversari (Elven Instincts, Ambush Awareness, Chronoskimmer). I membri pubblicati da versioni vecchie non hanno il campo (= no). */
    tiebreakFirst?: boolean;
    perception: number;
    ac: number;
    // The sheet may show multiple class DCs (including archetype dedications).
    classDC: { classType: string; value: number }[];
    fortitudeDC: number;
    reflexDC: number;
    willDC: number;
    /** CD difensive opzionali e sparse (solo se una regola `*-dc` le tocca; i membri vecchi non li hanno): CD Percezione, CD di Atletica/Inganno, note dei bonus condizionali (mai nei numeri) */
    perceptionDC?: PublishedDefenseDCs['perceptionDC'];
    skillDCs?: PublishedDefenseDCs['skillDCs'];
    skillDCsNoArmor?: PublishedDefenseDCs['skillDCsNoArmor'];
    dcNotes?: DCNote[];
    /** F7 L2: offerte di buff agli alleati (solo chiave di catalogo, grado e scelte: mai regole). `[]` = nessuna offerta, cosi' un'offerta
     *  ritirata sparisce dal documento; i membri pubblicati da versioni vecchie non hanno il campo (da leggere come `[]`). */
    offers?: PublishedOffer[];
    /** Compagni, famiglio, costrutto ed evocazioni attive (righe sotto il PG nell'iniziativa). Come `offers`: `[]` = nessuno; assente
     *  nei membri pubblicati da versioni vecchie. Si legge con `readSessionMinions`. */
    minions?: PublishedMinion[];
}

/** Tetti delle offerte pubblicate (architettura buff alleati §4.1): voci per membro e lunghezza di ogni stringa */
export const MAX_PUBLISHED_OFFERS = 16;
export const MAX_OFFER_STRING_LENGTH = 80;

const clip = (s: string) => s.slice(0, MAX_OFFER_STRING_LENGTH);

/** Copia delle offerte con i tetti applicati e solo i campi ammessi (Firestore rifiuta `undefined`): sempre un array, `[]` se non ce ne sono. */
export function limitPublishedOffers(offers: readonly PublishedOffer[] | undefined): PublishedOffer[] {
    return (offers ?? []).slice(0, MAX_PUBLISHED_OFFERS).map(o => {
        const out: PublishedOffer = { key: clip(o.key), kind: o.kind };
        if (typeof o.rank === 'number') out.rank = o.rank;
        if (typeof o.rounds === 'number') out.rounds = o.rounds;
        if (o.choices) out.choices = Object.fromEntries(Object.entries(o.choices).map(([k, v]) => [clip(k), clip(String(v))]));
        return out;
    });
}

/** Use the same derived-stat functions as DesktopCharacterLayout / SurvivalHeader. */
/**
 * A sheet without a name publishes `''`: whoever READS the session shows `t('character.unnamed')` in their own language
 * (QA ondata 3 giro 2, FL-A3: one default name everywhere, never the player's language on the GM's screen).
 */
export function getSessionCharacterStats(character: Character): SessionCharacterStats {
    const penalties = calculateConditionPenalties(getEffectiveConditions(character));
    return {
        offers: limitPublishedOffers(getAllyOffers(character)),
        minions: getSessionMinions(character),
        characterName: character.name?.trim() || '',
        level: character.level,
        dex: getAbilityModifier(character.abilityScores.dex),
        tiebreakFirst: hasInitiativeTiebreak(character),
        perception: getPerceptionMod(character, penalties),
        ac: getAC(character, penalties),
        classDC: getClassDC(character, classes.find(c => c.id === character.classId), penalties),
        ...getPublishedDefenseDCs(character),
    };
}
