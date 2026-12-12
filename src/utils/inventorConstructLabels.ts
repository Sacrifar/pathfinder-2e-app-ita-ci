/**
 * Names of the Inventor's construct companion in the two languages (utils/inventorConstruct.ts keeps the rules in English): one table for the
 * card in the Inventor window and for the printed sheet (utils/printCompanions.ts).
 */

/** Italian text of the construct's senses */
export const CONSTRUCT_SENSE_IT: Record<string, string> = {
    'precise vision': 'vista precisa', 'imprecise hearing': 'udito impreciso', 'vague touch': 'tatto vago',
    'low-light vision': 'visione crepuscolare', darkvision: 'scurovisione', 'imprecise tremorsense 30 ft': 'percezione tellurica imprecisa 9 m',
};

/** The construct's stage («prototype»…) as in the names of the companion feats («Compagno Prototipo», «Compagno Costrutto Avanzato») */
export const CONSTRUCT_STAGE_IT: Record<string, string> = { prototype: 'prototipo', advanced: 'avanzato', incredible: 'incredibile', paragon: 'paragon' };

export const CONSTRUCT_ATTACK_IT: Record<string, string> = { Slam: 'Schianto', Blade: 'Lama', Spike: 'Spunzone', Launcher: 'Lanciatore' };

export const CONSTRUCT_COMPANION_NAME = { name: 'Construct companion', nameIt: 'Compagno costrutto' };
