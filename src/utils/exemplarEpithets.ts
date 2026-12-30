/**
 * Exemplar epithets: Root Epithet (liv. 3), Dominion Epithet (liv. 7), Sovereignty Epithet (liv. 15).
 *
 * Ogni epiteto e' una class feature scelta (ChoiceSet + GrantItem nei dati Foundry). La scelta e' salvata in
 * `character.exemplarEpithets` e, come ogni scelta, resta salvata scendendo di livello: sotto il livello della
 * feature l'effetto semplicemente non si applica (invariante builder-mode).
 *
 * Modellato: la scelta e l'addestramento nell'abilita' degli epiteti radice; l'azione tracciata Spark Transcendence
 * (exemplarSpark.ts) che rende pronti gli effetti "dopo Spark Transcendence" con i numeri calcolati (cura, PF
 * temporanei, CD) e la spunta "usato" (immunita' di 10 minuti del bersaglio); il talento Energized Spark concesso dagli
 * epiteti di dominio (tratto scelto, exemplarEpithets.energizedChoice); su un Colpo critico Restless as the Tide come
 * modificatore opzionale (exemplarImmanence.ts).
 * NON modellato (servono bersagli, terreno, gittata che la scheda non ha): l'esito degli effetti sui bersagli e sul
 * terreno e le condizioni dei Colpi critici degli altri epiteti di dominio (TS dei bersagli) restano giocati al tavolo
 * con i numeri (CD) mostrati.
 * La descrizione resta consultabile nella scelta.
 */

import type { Character } from '../types/character';
import { isExemplarCharacter } from './exemplarStrikes';
import { calculateClassDCWithConditions } from './classProficiency';
import { viewForClass } from './classFeatureOf';

export type EpithetTier = 'root' | 'dominion' | 'sovereignty';

export interface ExemplarEpithet {
    id: string;
    tier: EpithetTier;
    name: string;
    nameIt: string;
    /** Skill id trained by a root epithet */
    skill?: string;
    description: string;
    descriptionIt: string;
}

export const EPITHET_LEVELS: Record<EpithetTier, number> = { root: 3, dominion: 7, sovereignty: 15 };

export const EXEMPLAR_EPITHETS: ExemplarEpithet[] = [
    // Root (liv. 3): abilita' + effetto dopo Spark Transcendence
    { id: 'the-brave', tier: 'root', name: 'The Brave', nameIt: 'Il Coraggioso', skill: 'athletics',
        description: 'Trained in Athletics. After you Spark Transcendence, Stride up to half your Speed in a straight line toward an enemy as a free action (once per enemy per 10 minutes).',
        descriptionIt: 'Addestrato in Atletica. Dopo aver usato la Scintilla della Trascendenza, usi Avanzare fino a metà Velocità in linea retta verso un nemico come azione gratuita (una volta per nemico ogni 10 minuti).' },
    { id: 'the-cunning', tier: 'root', name: 'The Cunning', nameIt: 'L\'Astuto', skill: 'deception',
        description: 'Trained in Deception. After you Spark Transcendence, you can attempt a Deception action as a free action.',
        descriptionIt: 'Addestrato in Inganno. Dopo aver usato la Scintilla della Trascendenza, puoi compiere un\'azione di Inganno come azione gratuita.' },
    { id: 'the-deft', tier: 'root', name: 'The Deft', nameIt: 'L\'Abile', skill: 'thievery',
        description: 'Trained in Thievery. After you Spark Transcendence, you can attempt a Thievery action as a free action; you can also Interact as a free action to reload or draw a weapon ikon (ranged with reload, or one-handed melee with thrown).',
        descriptionIt: 'Addestrato in Furto. Dopo aver usato la Scintilla della Trascendenza, puoi compiere un\'azione di Furto come azione gratuita; puoi anche Interagire come azione gratuita per ricaricare o estrarre un ikon arma (a distanza con ricarica, o a una mano da mischia con lancio).' },
    { id: 'the-mournful', tier: 'root', name: 'The Mournful', nameIt: 'Il Dolente', skill: 'diplomacy',
        description: 'Trained in Diplomacy. After you Spark Transcendence, one enemy within 30 feet who saw it is dazzled until the start of your next turn, then temporarily immune for 10 minutes (emotion, mental).',
        descriptionIt: 'Addestrato in Diplomazia. Dopo aver usato la Scintilla della Trascendenza, un nemico entro 9 m che l\'ha visto è Abbagliato fino all\'inizio del tuo prossimo turno, poi immune per 10 minuti (emozione, mentale).' },
    { id: 'the-proud', tier: 'root', name: 'The Proud', nameIt: 'Il Fiero', skill: 'intimidation',
        description: 'Trained in Intimidation. After you Spark Transcendence, boast to one enemy within 30 feet: until the start of your next turn it takes a -1 status penalty to attacks, damage and skill checks against creatures other than you and gains +1 status bonus to them against you.',
        descriptionIt: 'Addestrato in Intimidazione. Dopo aver usato la Scintilla della Trascendenza, ti vanti con un nemico entro 9 m: fino all\'inizio del tuo prossimo turno subisce penalità di status -1 a attacchi, danni e prove di abilità contro creature diverse da te e ottiene bonus di status +1 contro di te.' },
    { id: 'the-radiant', tier: 'root', name: 'The Radiant', nameIt: 'Il Radioso', skill: 'diplomacy',
        description: 'Trained in Diplomacy. After you Spark Transcendence, an ally within 30 feet regains Hit Points equal to 2 + double your level (mental, emotion), then is temporarily immune for 10 minutes.',
        descriptionIt: 'Addestrato in Diplomazia. Dopo aver usato la Scintilla della Trascendenza, un alleato entro 9 m recupera Punti Ferita pari a 2 + il doppio del tuo livello (mentale, emozione), poi è immune per 10 minuti.' },
    // Dominion (liv. 7): specializzazione critica + effetto al Spark Transcendence + talento Energized Spark
    { id: 'born-of-the-bones-of-the-earth', tier: 'dominion', name: 'Born of the Bones of the Earth', nameIt: 'Nato dalle Ossa della Terra',
        description: 'Energized Spark (earth or fire). A critical Strike against a target on earth or stone immobilizes it in the ground. When you Spark Transcendence on earth or stone you can shatter the surface in a 10-foot emanation (difficult terrain).',
        descriptionIt: 'Scintilla Energizzata (terra o fuoco). Un Colpo critico contro un bersaglio su terra o pietra lo immobilizza nel terreno. Con la Scintilla della Trascendenza su terra o pietra puoi frantumare la superficie in un\'emanazione di 3 m (terreno difficile).' },
    { id: 'dancer-in-the-seasons', tier: 'dominion', name: 'Dancer in the Seasons', nameIt: 'Danzatore delle Stagioni',
        description: 'Energized Spark (cold, fire, void or wood). On a critical Strike you can Step as a free action. When you Spark Transcendence you gain temporary Hit Points equal to half your level until the start of your next turn.',
        descriptionIt: 'Scintilla Energizzata (freddo, fuoco, vuoto o legno). Con un Colpo critico puoi fare un Passo come azione gratuita. Con la Scintilla della Trascendenza ottieni Punti Ferita temporanei pari a metà livello fino all\'inizio del tuo prossimo turno.' },
    { id: 'of-verse-unbroken', tier: 'dominion', name: 'Of Verse Unbroken', nameIt: 'Di Versi Ininterrotti',
        description: 'Energized Spark (sonic or vitality). A critical Strike makes the target Stupefied 1 unless it saves against your class DC. When you Spark Transcendence, allies starting their turn within 30 feet can hum to Sustain an effect.',
        descriptionIt: 'Scintilla Energizzata (sonoro o vitalità). Un Colpo critico rende il bersaglio Sbigottito 1 a meno che superi un TS contro la tua CD di classe. Con la Scintilla della Trascendenza gli alleati che iniziano il turno entro 9 m possono canticchiare per Mantenere un effetto.' },
    { id: 'peerless-under-heaven', tier: 'dominion', name: 'Peerless under Heaven', nameIt: 'Impareggiabile sotto il Cielo',
        description: 'A critical Strike grants you the critical specialization effect of the weapon group. After you Spark Transcendence, an enemy within 30 feet must save against your class DC or be Frightened 1.',
        descriptionIt: 'Un Colpo critico ti concede l\'effetto di specializzazione critica del gruppo dell\'arma. Dopo la Scintilla della Trascendenza un nemico entro 9 m deve superare un TS contro la tua CD di classe o essere Spaventato 1.' },
    { id: 'plunderer-of-the-hives-riches', tier: 'dominion', name: 'Plunderer of the Hive\'s Riches', nameIt: 'Saccheggiatore delle Ricchezze dell\'Alveare',
        description: 'Energized Spark (poison or sonic). A critical Strike gives you temporary Hit Points equal to half the creature\'s level for 1 minute. When you Spark Transcendence you gain concealment until the start of your next turn.',
        descriptionIt: 'Scintilla Energizzata (veleno o sonoro). Un Colpo critico ti dà Punti Ferita temporanei pari a metà del livello della creatura per 1 minuto. Con la Scintilla della Trascendenza ottieni occultamento fino all\'inizio del tuo prossimo turno.' },
    { id: 'restless-as-the-tide', tier: 'dominion', name: 'Restless as the Tide', nameIt: 'Inquieto come la Marea',
        description: 'Energized Spark (water or cold). A critical Strike deals bludgeoning splash damage equal to the number of weapon dice to the target and creatures within 10 feet. When you Spark Transcendence you can Step or push an enemy 5 feet.',
        descriptionIt: 'Scintilla Energizzata (acqua o freddo). Un Colpo critico infligge danni contundenti da spargimento pari al numero di dadi dell\'arma al bersaglio e alle creature entro 3 m. Con la Scintilla della Trascendenza puoi fare un Passo o spingere un nemico di 1,5 m.' },
    { id: 'trespasser-in-deaths-realm', tier: 'dominion', name: 'Trespasser In Death\'s Realm', nameIt: 'Intruso nel Regno della Morte',
        description: 'Energized Spark (vitality or void). A critical Strike forces a Will save against your class DC or the target is Enfeebled 1 for 1 minute. When you Spark Transcendence, living enemies adjacent to you take damage until the start of your next turn.',
        descriptionIt: 'Scintilla Energizzata (vitalità o vuoto). Un Colpo critico impone un TS su Volontà contro la tua CD di classe o il bersaglio è Indebolito 1 per 1 minuto. Con la Scintilla della Trascendenza i nemici viventi adiacenti subiscono danni fino all\'inizio del tuo prossimo turno.' },
    { id: 'whose-cry-is-thunder', tier: 'dominion', name: 'Whose Cry is Thunder', nameIt: 'Il cui Grido è Tuono',
        description: 'Energized Spark (electricity or sonic). A critical Strike forces a save against your class DC or the target is knocked prone and deafened for 1 minute. When you Spark Transcendence you become charged: creatures that hit you with unarmed or non-reach melee attacks take electricity damage.',
        descriptionIt: 'Scintilla Energizzata (elettricità o sonoro). Un Colpo critico impone un TS contro la tua CD di classe o il bersaglio è Prono e Assordato per 1 minuto. Con la Scintilla della Trascendenza ti carichi: le creature che ti colpiscono con attacchi disarmati o da mischia senza portata subiscono danni da elettricità.' },
    // Sovereignty (liv. 15): effetto dopo Spark Transcendence
    { id: 'healer-of-the-world', tier: 'sovereignty', name: 'Healer of the World', nameIt: 'Guaritore del Mondo',
        description: 'After you Spark Transcendence, willing or unconscious creatures in a 30-foot emanation: dying ones lose Dying and stay unconscious at 0 HP, others gain 10 temporary Hit Points until the start of your next turn (healing, vitality).',
        descriptionIt: 'Dopo la Scintilla della Trascendenza, scegli le creature consenzienti o Prive di Sensi in un\'emanazione di 9 m: quelle Morenti perdono la condizione Morente e restano Prive di Sensi a 0 PF, le altre ottengono 10 Punti Ferita temporanei fino all\'inizio del tuo prossimo turno (guarigione, vitalità).' },
    { id: 'teacher-of-heroes', tier: 'sovereignty', name: 'Teacher of Heroes', nameIt: 'Maestro di Eroi',
        description: 'After you Spark Transcendence, Recall Knowledge about an enemy as a free action and share what you learn with allies within 60 feet (the first piece is always its immunities).',
        descriptionIt: 'Dopo la Scintilla della Trascendenza, usi Ricordare Conoscenze su un nemico come azione gratuita e condividi ciò che scopri con gli alleati entro 18 m (la prima informazione riguarda sempre le sue immunità).' },
    { id: 'the-last-ruler', tier: 'sovereignty', name: 'The Last Ruler', nameIt: 'L\'Ultimo Sovrano',
        description: 'After you Spark Transcendence, until the start of your next turn, when an enemy fails an attack roll against you, you can Intimidate it as a free action.',
        descriptionIt: 'Dopo la Scintilla della Trascendenza, fino all\'inizio del tuo prossimo turno, quando un nemico fallisce un tiro per colpire contro di te puoi Intimidirlo come azione gratuita.' },
    { id: 'thief-of-moonlight', tier: 'sovereignty', name: 'Thief of Moonlight', nameIt: 'Ladro di Luce Lunare',
        description: 'After you Spark Transcendence, as a free action you can attempt a Thievery check to Disarm or Steal an item from an enemy within 30 feet; the item reappears in your hand.',
        descriptionIt: 'Dopo la Scintilla della Trascendenza, come azione gratuita puoi tentare una prova di Furto per Disarmare o Rubare un oggetto a un nemico entro 9 m; l\'oggetto riappare nella tua mano.' },
];

export function getEpithetsForTier(tier: EpithetTier): ExemplarEpithet[] {
    return EXEMPLAR_EPITHETS.filter(e => e.tier === tier);
}

export function getEpithetById(id: string | undefined): ExemplarEpithet | undefined {
    return id ? EXEMPLAR_EPITHETS.find(e => e.id === id) : undefined;
}

/** Epithets of the character that are active at its current level. */
export function getActiveEpithets(character: Character): ExemplarEpithet[] {
    if (!isExemplarCharacter(character)) return [];
    const level = character.level || 1;
    const chosen = character.exemplarEpithets;
    if (!chosen) return [];
    const out: ExemplarEpithet[] = [];
    for (const tier of ['root', 'dominion', 'sovereignty'] as const) {
        const epithet = getEpithetById(chosen[tier]);
        if (epithet && epithet.tier === tier && level >= EPITHET_LEVELS[tier]) out.push(epithet);
    }
    return out;
}

/** Skills trained by the root epithet (trained for free by the class: a duplicate frees a skill slot). */
export function getEpithetTrainedSkills(character: Character): string[] {
    return getActiveEpithets(character).filter(e => e.skill).map(e => e.skill!);
}

/** Tratti energetici tra cui scegliere per l'Energized Spark concesso dagli epiteti di dominio. */
export const EPITHET_ENERGIZED_OPTIONS: Record<string, string[]> = {
    'born-of-the-bones-of-the-earth': ['earth', 'fire'],
    'dancer-in-the-seasons': ['cold', 'fire', 'void', 'wood'],
    'of-verse-unbroken': ['sonic', 'vitality'],
    'plunderer-of-the-hives-riches': ['poison', 'sonic'],
    'restless-as-the-tide': ['water', 'cold'],
    'trespasser-in-deaths-realm': ['vitality', 'void'],
    'whose-cry-is-thunder': ['electricity', 'sonic'],
};

/** Keep the granted feat distinct from any separately selected copy. */
export const EPITHET_SPARK_GRANT = 'class:exemplar:dominion-spark';

/** Repeatable feat. This copy's choice belongs to the epithet, independently of any player copies. */
export function ensureEpithetSpark(character: Character): Character {
    const feats = character.feats ?? []; // feats-grezzo: preserve the entire plan, including choices above level and inactive archetype slots.
    const id = character.exemplarEpithets?.dominion;
    const wanted = isExemplarCharacter(character) && id && EPITHET_ENERGIZED_OPTIONS[id];
    const grants = feats.filter(f => f.grantedBy === EPITHET_SPARK_GRANT);
    if (!wanted && !grants.length) return character;
    const picked = character.exemplarEpithets?.energizedChoice;
    const choice = picked && wanted && wanted.includes(picked) ? picked : undefined;
    if (wanted && grants.length === 1 && grants[0].level === EPITHET_LEVELS.dominion && grants[0].choiceMap?.energizedSpark === choice) return character;
    const next = feats.filter(f => f.grantedBy !== EPITHET_SPARK_GRANT);
    if (wanted) next.push({
        featId: 'energized-spark', level: EPITHET_LEVELS.dominion, source: 'bonus', slotType: 'class', grantedBy: EPITHET_SPARK_GRANT,
        ...(choice ? { choiceMap: { energizedSpark: choice }, choices: [choice] } : {}),
    });
    return { ...character, feats: next };
}

/** Tratto Energized Spark concesso dall'epiteto di dominio attivo (se scelto e valido). */
export function getEpithetEnergizedTrait(character: Character): string | undefined {
    const dominion = getActiveEpithets(character).find(e => e.tier === 'dominion');
    const choice = character.exemplarEpithets?.energizedChoice;
    return dominion && choice && EPITHET_ENERGIZED_OPTIONS[dominion.id]?.includes(choice) ? choice : undefined;
}

export interface EpithetTranscendenceEffect {
    id: string;
    name: string;
    nameIt: string;
    /** Effetto con i numeri gia' calcolati, in inglese e italiano */
    summary: string;
    summaryIt: string;
    /** PF temporanei che ottieni tu (applicabili con un pulsante) */
    selfTempHp?: number;
    /** L'effetto ha un'immunita' di 10 minuti del bersaglio: la spunta "usato" la ricorda */
    tenMinuteImmunity?: boolean;
}

/** Effetti "dopo Spark Transcendence" degli epiteti attivi, con i numeri del personaggio (livello, CD di classe). */
export function getEpithetTranscendenceEffects(character: Character): EpithetTranscendenceEffect[] {
    const level = character.level || 1;
    // la CD dell'Esemplare, anche come seconda classe (classFeatureOf.ts)
    const dc = calculateClassDCWithConditions(viewForClass(character, 'Exemplar'), ['str', 'dex'])?.value;
    const dcText = dc ? ` (DC ${dc})` : '';
    const dcIt = dc ? ` (CD ${dc})` : '';
    const out: EpithetTranscendenceEffect[] = [];
    for (const e of getActiveEpithets(character)) {
        const add = (summary: string, summaryIt: string, extra: Partial<EpithetTranscendenceEffect> = {}): void => {
            out.push({ id: e.id, name: e.name, nameIt: e.nameIt, summary, summaryIt, ...extra });
        };
        switch (e.id) {
            case 'the-brave': add('Free Stride up to half your Speed toward an enemy.', "Avanzare gratuito fino a metà Velocità verso un nemico.", { tenMinuteImmunity: true }); break;
            case 'the-cunning': add('One Deception action (Create a Diversion or Feint) as a free action.', "Un'azione di Inganno (Creare un Diversivo o Fintare) gratuita."); break;
            case 'the-deft': add('One Thievery action as a free action; free Interact to reload or draw a weapon ikon.', "Un'azione di Furto gratuita; Interagire gratuito per ricaricare o estrarre un ikon arma."); break;
            case 'the-mournful': add('One enemy within 30 ft that saw it is dazzled until your next turn.', "Un nemico entro 9 m che l'ha visto è Abbagliato fino al tuo prossimo turno.", { tenMinuteImmunity: true }); break;
            case 'the-proud': add('Enemy within 30 ft: -1 status to attacks, damage and checks against others, +1 against you, until your next turn.', "Nemico entro 9 m: -1 di status ad attacchi, danni e prove contro altri, +1 contro di te, fino al tuo prossimo turno."); break;
            case 'the-radiant': {
                const heal = 2 + 2 * level;
                add(`An ally within 30 ft regains ${heal} HP (mental, emotion).`, `Un alleato entro 9 m recupera ${heal} PF (mentale, emozione).`, { tenMinuteImmunity: true });
                break;
            }
            case 'born-of-the-bones-of-the-earth': add('On earth or stone: shatter the surface in a 10-ft emanation (difficult terrain; you ignore it).', "Su terra o pietra: frantumi la superficie in un'emanazione di 3 m (terreno difficile; tu lo ignori)."); break;
            case 'dancer-in-the-seasons': {
                const thp = Math.max(1, Math.floor(level / 2));
                add(`You gain ${thp} temporary HP until the start of your next turn.`, `Ottieni ${thp} PF temporanei fino all'inizio del tuo prossimo turno.`, { selfTempHp: thp });
                break;
            }
            case 'of-verse-unbroken': add('Allies starting their turn within 30 ft can hum to Sustain an effect (once per ally per 10 min).', "Gli alleati che iniziano il turno entro 9 m possono canticchiare per Mantenere un effetto (una volta per alleato ogni 10 min).", { tenMinuteImmunity: true }); break;
            case 'peerless-under-heaven': add(`Enemy within 30 ft: save against your class DC${dcText} or Frightened 1.`, `Nemico entro 9 m: TS contro la tua CD di classe${dcIt} o Spaventato 1.`, { tenMinuteImmunity: true }); break;
            case 'plunderer-of-the-hives-riches': add('You have concealment until the start of your next turn.', "Hai occultamento fino all'inizio del tuo prossimo turno."); break;
            case 'restless-as-the-tide': add(`Step, or move the enemy 5 ft unless it saves against your class DC${dcText}.`, `Passo, oppure sposti il nemico di 1,5 m a meno che superi un TS contro la tua CD di classe${dcIt}.`); break;
            case 'trespasser-in-deaths-realm': add('Living enemies that start their turn adjacent to you (or enter adjacent) take damage until your next turn.', "I nemici viventi che iniziano il turno adiacenti a te (o vi entrano) subiscono danni fino al tuo prossimo turno."); break;
            case 'whose-cry-is-thunder': add('You may become charged until your next turn: creatures hitting you with unarmed or non-reach melee attacks take electricity damage.', "Puoi caricarti fino al tuo prossimo turno: chi ti colpisce con attacchi disarmati o da mischia senza portata subisce danni da elettricità."); break;
            case 'healer-of-the-world': add('Willing or unconscious creatures in a 30-ft emanation: dying ones lose Dying (stay unconscious at 0 HP), others gain 10 temporary HP until your next turn.', "Creature consenzienti o Prive di Sensi in un'emanazione di 9 m: quelle Morenti perdono la condizione Morente (restano Prive di Sensi a 0 PF), le altre ottengono 10 PF temporanei fino al tuo prossimo turno."); break;
            case 'teacher-of-heroes': add('Free Recall Knowledge on an enemy, shared with allies within 60 ft (immunities first).', "Ricordare Conoscenze gratuito su un nemico, condiviso con gli alleati entro 18 m (prima le immunità)."); break;
            case 'the-last-ruler': add('Until your next turn, when an enemy fails an attack roll against you, Intimidate it as a free action.', "Fino al tuo prossimo turno, quando un nemico fallisce un attacco contro di te, puoi Intimidirlo come azione gratuita."); break;
            case 'thief-of-moonlight': add('Free Thievery check to Disarm or Steal an item from an enemy within 30 ft; it appears in your hand.', "Prova di Furto gratuita per Disarmare o Rubare un oggetto a un nemico entro 9 m; compare nella tua mano."); break;
            default: break;
        }
    }
    return out;
}
