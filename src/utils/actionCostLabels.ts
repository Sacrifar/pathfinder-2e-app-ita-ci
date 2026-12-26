export type ActionCost = '1' | '2' | '3' | 'free' | 'reaction';

/** Chiavi del nome a parole di ogni costo: l'icona è spesso l'unico segno del costo, quindi l'etichetta si legge */
export const ACTION_COST_LABEL_KEY: Record<ActionCost, string> = {
    '1': 'l10n.altOneAction',
    '2': 'l10n.altTwoActions',
    '3': 'l10n.altThreeActions',
    free: 'l10n.altFreeAction',
    reaction: 'l10n.altReaction',
};
