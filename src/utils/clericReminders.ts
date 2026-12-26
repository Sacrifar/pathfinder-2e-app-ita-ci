/**
 * Reminders for Cleric feats whose effect lands on a target, an ally or the area around the character
 * (spellshapes, continuous auras, an ally's fast healing, a limited-use dance). Nothing here changes a
 * statistic of the sheet: the panel lists them for the feats the character owns at its level.
 */
import type { Character } from '../types/character';
import { getEffectiveFeats } from './featSlotUsage';
import { getAutoHeightenRank } from './spellRanks';

export interface ClericReminder {
    id: string;
    name: string;
    nameIt: string;
    text: string;
    textIt: string;
}

interface ReminderDef {
    slug: string;
    rawId: string; // Foundry _id
    name: string;
    nameIt: string;
    text: (level: number) => string;
    textIt: (level: number) => string;
}

const DEFS: ReminderDef[] = [
    {
        slug: 'cast-down', rawId: 'lGCFVYjL9Lp5m9Ex', name: 'Cast Down', nameIt: 'Scagliare a Terra',
        text: () => "Spellshape (1 action) on Harm or a damaging spell on one creature: the target falls prone if it takes damage; on a critical failure it also takes a -10 ft status penalty to Speed for 1 minute.",
        textIt: () => "Magimorfico (1 azione) su Ferire o su un incantesimo che infligge danni a una creatura: il bersaglio cade a terra se subisce danni; con un fallimento critico ha anche una penalità di status di -3 m alla Velocità per 1 minuto.",
    },
    {
        slug: 'martyr', rawId: 'fFfRsvDavUsTBDF2', name: 'Martyr', nameIt: 'Martire',
        text: () => "Spellshape (1 action) on Heal on one ally: you lose 1d8 Hit Points per spell rank (cannot be reduced) and the ally regains the same amount.",
        textIt: () => "Magimorfico (1 azione) su Guarire su un alleato: perdi 1d8 Punti Ferita per grado dell'incantesimo (non riducibili) e l'alleato ne recupera altrettanti.",
    },
    {
        slug: 'heroic-recovery', rawId: 'KR78kinMmAZQHeoa', name: 'Heroic Recovery', nameIt: 'Recupero Eroico',
        text: () => "Spellshape (1 action) on Heal on one living creature: it also gains +5 ft Speed, +1 to attack rolls and +1 to damage rolls (status) until the end of its next turn; if prone it can Stand for free.",
        textIt: () => "Magimorfico (1 azione) su Guarire su una creatura vivente: ottiene anche un bonus di status di +1,5 m alla Velocità e di +1 ai tiri per colpire e ai danni fino alla fine del suo turno successivo; se a terra può Alzarsi gratuitamente.",
    },
    {
        slug: 'defensive-recovery', rawId: 'd1ktdX1Fk37dG5ms', name: 'Defensive Recovery', nameIt: 'Recupero Difensivo',
        text: () => "Spellshape (1 action) on Heal or Harm on one target that regains Hit Points: it also gains +2 status to AC and saving throws for 1 round.",
        textIt: () => "Magimorfico (1 azione) su Guarire o Ferire su un bersaglio che recupera Punti Ferita: ottiene anche +2 di status a CA e tiri salvezza per 1 round.",
    },
    {
        slug: 'remediate', rawId: 'H5uZqYVClk3s62ce', name: 'Remediate', nameIt: 'Rimediare',
        text: () => "Once per hour. Before a 3-action Heal or Harm cast with your divine font, you also attempt to counteract one divine effect in the spell's area.",
        textIt: () => "Una volta all'ora. Prima di lanciare Guarire o Ferire a 3 azioni con la sorgente divina, tenti anche di contrastare un effetto divino nell'area dell'incantesimo.",
    },
    {
        slug: 'eternal-bane', rawId: 'pzmob1HqVKZfL0BY', name: 'Eternal Bane', nameIt: 'Anatema Eterno',
        text: l => `Aura: Bane is always active around you, rank ${getAutoHeightenRank(l)}, radius 15 ft. You can Dismiss it; it returns after 1 minute.`,
        textIt: l => `Aura: Anatema è sempre attivo attorno a te, grado ${getAutoHeightenRank(l)}, raggio 4,5 m. Puoi Interromperlo; torna dopo 1 minuto.`,
    },
    {
        slug: 'eternal-blessing', rawId: 'kMLvQnx2vY7F3bjI', name: 'Eternal Blessing', nameIt: 'Benedizione Eterna',
        text: l => `Aura: Bless is always active around you, rank ${getAutoHeightenRank(l)}, radius 15 ft. You can Dismiss it; it returns after 1 minute.`,
        textIt: l => `Aura: Benedizione è sempre attiva attorno a te, grado ${getAutoHeightenRank(l)}, raggio 4,5 m. Puoi Interromperla; torna dopo 1 minuto.`,
    },
    {
        slug: 'resurrectionist', rawId: 'Dr6h8WRW6xnLRfxr', name: 'Resurrectionist', nameIt: 'Resurrezionista',
        text: () => "When you restore Hit Points to a dying creature or bring a dead one back to life, it gains fast healing 5 for 1 minute (it ends if the creature is knocked out).",
        textIt: () => "Quando restituisci Punti Ferita a una creatura Morente o riporti in vita una morta, ottiene guarigione rapida 5 per 1 minuto (termina se è messa fuori combattimento).",
    },
    {
        slug: 'dance-of-intercession', rawId: 'epzeES7xJxvIXDdj', name: 'Dance of Intercession', nameIt: "Danza dell'Intercessione",
        text: () => "Three times a day, 3 actions: Stride up to half your Speed with a Performance check. Second use of the day: degree of success one worse; third use: two worse.",
        textIt: () => "Tre volte al giorno, 3 azioni: Avanzare fino a metà Velocità con una prova di Esibizione. Seconda volta nel giorno: grado di successo peggiorato di uno; terza: di due.",
    },
];

/** Reminders for the feats the character owns at its current level. */
export function getClericFeatReminders(character: Character): ClericReminder[] {
    const level = character.level || 1;
    const owned = new Set(getEffectiveFeats(character).filter(f => f.level <= level).map(f => f.featId));
    return DEFS
        .filter(d => owned.has(d.slug) || owned.has(d.rawId))
        .map(d => ({ id: d.slug, name: d.name, nameIt: d.nameIt, text: d.text(level), textIt: d.textIt(level) }));
}
