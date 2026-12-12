/**
 * Critical specialization effect per weapon group (Player Core, "Critical Specialization Effects"; paraphrased).
 * Keyed by the group slug as loaded (`weapon.group`). Italian text is unofficial.
 */
export const WEAPON_CRIT_SPEC: Record<string, { en: string; it: string }> = {
    axe: {
        en: 'Pick a creature adjacent to the target and within reach: if your attack roll beats its AC, it takes damage equal to one weapon damage die you rolled (not doubled, no extra bonuses).',
        it: 'Scegli una creatura adiacente al bersaglio e a portata: se il tuo tiro per colpire supera la sua CA, subisce danni pari a un dado di danno dell\'arma tirato (non raddoppiato, senza altri bonus).',
    },
    bomb: {
        en: 'The bomb\'s splash radius increases to 10 feet.',
        it: 'Il raggio dei danni ad area della bomba diventa 3 m.',
    },
    bow: {
        en: 'If the target is adjacent to a surface, it is pinned there by the missile: immobilized until it spends an Interact action on a DC 10 Athletics check to pull it free.',
        it: 'Se il bersaglio è adiacente a una superficie, il proiettile lo inchioda: è Immobilizzato finché non spende un\'azione Interagire con una prova di Atletica CD 10 per liberarsi.',
    },
    brawling: {
        en: 'The target must succeed at a Fortitude save against your class DC or be slowed 1 until the end of your next turn.',
        it: 'Il bersaglio deve superare un tiro salvezza su Tempra contro la tua CD di classe o è Rallentato 1 fino alla fine del tuo prossimo turno.',
    },
    club: {
        en: 'You knock the target up to 10 feet in a straight line away from you (forced movement).',
        it: 'Spingi il bersaglio fino a 3 m in linea retta lontano da te (movimento forzato).',
    },
    crossbow: {
        en: 'The target takes 1d8 persistent bleed damage, plus the weapon\'s item bonus to attack rolls.',
        it: 'Il bersaglio subisce 1d8 danni persistenti da sanguinamento, più il bonus di oggetto dell\'arma ai tiri per colpire.',
    },
    dart: {
        en: 'The target takes 1d6 persistent bleed damage, plus the weapon\'s item bonus to attack rolls.',
        it: 'Il bersaglio subisce 1d6 danni persistenti da sanguinamento, più il bonus di oggetto dell\'arma ai tiri per colpire.',
    },
    flail: {
        en: 'The target is knocked prone unless it succeeds at a Reflex save against your class DC.',
        it: 'Il bersaglio cade Prono a meno che superi un tiro salvezza su Riflessi contro la tua CD di classe.',
    },
    hammer: {
        en: 'The target is knocked prone unless it succeeds at a Fortitude save against your class DC.',
        it: 'Il bersaglio cade Prono a meno che superi un tiro salvezza su Tempra contro la tua CD di classe.',
    },
    knife: {
        en: 'The target takes 1d6 persistent bleed damage, plus the weapon\'s item bonus to attack rolls.',
        it: 'Il bersaglio subisce 1d6 danni persistenti da sanguinamento, più il bonus di oggetto dell\'arma ai tiri per colpire.',
    },
    pick: {
        en: 'The target takes 2 additional damage per weapon damage die.',
        it: 'Il bersaglio subisce 2 danni aggiuntivi per ogni dado di danno dell\'arma.',
    },
    polearm: {
        en: 'You move the target 5 feet in a direction of your choice (forced movement).',
        it: 'Sposti il bersaglio di 1,5 m in una direzione a tua scelta (movimento forzato).',
    },
    shield: {
        en: 'You knock the target back 5 feet from you (forced movement).',
        it: 'Respingi il bersaglio di 1,5 m lontano da te (movimento forzato).',
    },
    sling: {
        en: 'The target must succeed at a Fortitude save against your class DC or be stunned 1.',
        it: 'Il bersaglio deve superare un tiro salvezza su Tempra contro la tua CD di classe o è Stordito 1.',
    },
    spear: {
        en: 'The target is clumsy 1 until the start of your next turn.',
        it: 'Il bersaglio è Maldestro 1 fino all\'inizio del tuo prossimo turno.',
    },
    sword: {
        en: 'The target is made off-guard until the start of your next turn.',
        it: 'Il bersaglio è colto in contropiede fino all\'inizio del tuo prossimo turno.',
    },
};

export function getWeaponCritSpec(group: string | undefined | null, language: string): string | undefined {
    const entry = group ? WEAPON_CRIT_SPEC[group.toLowerCase()] : undefined;
    return entry ? (language === 'it' ? entry.it : entry.en) : undefined;
}
