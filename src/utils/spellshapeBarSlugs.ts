/**
 * Slug dei talenti (`LoadedFeat.id`) dei 46 plasmaggi della barra «Plasmaggio» generica (spellshapeBar.ts: l'elenco, le frequenze, il Lancia che li consuma).
 * Sta in un modulo foglia senza import: chi deve solo sapere QUALI plasmaggi ha la barra (il pannello situazionale, le spunte dei danni) non importa spellshapeBar.ts, che
 * a sua volta importa i moduli del Mago e del Druido (un ciclo di import con situationalEffects). 42 slug dell'audit toggle (41 + Ostentatious Arrival) e i 4 del lotto H3.
 */
export const SPELLSHAPE_BAR_SLUGS: readonly string[] = [
    'burning-spell', 'cleansing-spell', 'conceal-spell', 'contagious-spell', 'courageous-onslaught', 'divine-infusion', 'dousing-spell',
    'ebb-and-flow', 'echoing-channel', 'echoing-spell', 'energy-fusion', "familiar's-resolve", 'grasping-spirits-spell', 'growth-spell',
    'gusting-spell', 'heraldic-proclamation', 'interweave-dispel', 'intimidating-spell', 'into-the-future', 'kaleidoscopic-entreaty',
    'marked-for-rebuke', 'ostentatious-arrival', 'overwhelming-breath', 'overwhelming-energy', 'quickened-casting', 'reverberating-spell', 'rockslide-spell',
    'safeguard-spell', 'scintillating-spell', 'seneschal-spell', 'shared-sight', 'sinbladed-spell', 'spell-shroud', 'spiritual-expansion-spell',
    'spiritual-secret', 'split-shot', 'synergistic-spell', 'unusual-composition', 'vexing-tempest', 'what-could-have-been', 'widen-spell',
    'wind-tossed-spell',
    // Lotto H3 (L13): i quattro plasmaggi di classe che nessuna barra copriva (Chierico/Oracolo/Stregone: Consecrate Spell; Oracolo: Knowledge of Shapes, Mystery Conduit; Bardo: Melodious Spell)
    'consecrate-spell', 'knowledge-of-shapes', 'melodious-spell', 'mystery-conduit',
];
