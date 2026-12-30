/**
 * Ferocious Charge (Beastmaster, level 10): the companions with an antlers, head or horn unarmed Strike learn the activity: two Strides in a straight
 * line and one of those Strikes, +1d8 damage after at least 20 feet (2d8 if the companion is specialized). Ability on the card (companionStats.ts)
 * and tick on that Strike's roll (petStrikeOptions.ts).
 */
import type { PetAbility } from '../types/character';

export const FEROCIOUS_CHARGE_STRIKE = /^(antlers?|head|horn)$/i;

export const FEROCIOUS_CHARGE_ABILITY: PetAbility = {
    id: 'ac-ferocious-charge',
    kind: 'special',
    name: 'Ferocious Charge',
    nameIt: 'Carica Feroce',
    description: 'The companion Strides up to twice its Speed in a straight line and makes an antlers, head, or horn Strike. If it moved at least 20 feet, it deals an additional 1d8 damage (2d8 if specialized).',
    descriptionIt: 'Il compagno usa Passi fino al doppio della sua Velocità in linea retta ed effettua un Colpo di corna, testa o corno. Se si è mosso di almeno 6 m, infligge 1d8 danni aggiuntivi (2d8 se specializzato).',
    type: 'action',
    actionCost: 2,
};
