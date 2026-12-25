/**
 * Tesoro previsto per livello del gruppo (GM Core, «Party Treasure by Level», gruppo di 4 PG), in monete d'oro.
 * - `totalGp`: valore totale del tesoro da distribuire nel corso di UN livello;
 * - `currencyGp`: la parte in valuta (monete, gemme, oggetti rivenduti) di quel totale («Party Currency»);
 * - `perExtraPcGp`: valuta da aggiungere per ogni PG oltre il quarto (o da togliere per ogni PG mancante) («Currency Additional per PC»).
 *
 * FONTE (verificata, tutti i 20 livelli): tabella «Party Treasure by Level» nel giornale Foundry `src/data/pf2e/journals/gm-screen.json`
 * (pagina «Treasure»), colonne Total Value, Party Currency e Currency Additional per PC. Il livello 3 coincide anche con l'esempio del
 * GM Core (500 mo totali, 120 mo di valuta). Il totale del livello 1 (175 mo) ha un asterisco nella fonte.
 */
export interface TreasureByLevelRow {
    level: number;
    totalGp: number;
    currencyGp: number;
    perExtraPcGp: number;
}

export const TREASURE_BY_LEVEL: readonly TreasureByLevelRow[] = [
    { level: 1, totalGp: 175, currencyGp: 40, perExtraPcGp: 10 },
    { level: 2, totalGp: 300, currencyGp: 70, perExtraPcGp: 18 },
    { level: 3, totalGp: 500, currencyGp: 120, perExtraPcGp: 30 },
    { level: 4, totalGp: 850, currencyGp: 200, perExtraPcGp: 50 },
    { level: 5, totalGp: 1350, currencyGp: 320, perExtraPcGp: 80 },
    { level: 6, totalGp: 2000, currencyGp: 500, perExtraPcGp: 125 },
    { level: 7, totalGp: 2900, currencyGp: 720, perExtraPcGp: 180 },
    { level: 8, totalGp: 4000, currencyGp: 1000, perExtraPcGp: 250 },
    { level: 9, totalGp: 5700, currencyGp: 1400, perExtraPcGp: 350 },
    { level: 10, totalGp: 8000, currencyGp: 2000, perExtraPcGp: 500 },
    { level: 11, totalGp: 11500, currencyGp: 2800, perExtraPcGp: 700 },
    { level: 12, totalGp: 16500, currencyGp: 4000, perExtraPcGp: 1000 },
    { level: 13, totalGp: 25000, currencyGp: 6000, perExtraPcGp: 1500 },
    { level: 14, totalGp: 36500, currencyGp: 9000, perExtraPcGp: 2250 },
    { level: 15, totalGp: 54500, currencyGp: 13000, perExtraPcGp: 3250 },
    { level: 16, totalGp: 82500, currencyGp: 20000, perExtraPcGp: 5000 },
    { level: 17, totalGp: 128000, currencyGp: 30000, perExtraPcGp: 7500 },
    { level: 18, totalGp: 208000, currencyGp: 48000, perExtraPcGp: 12000 },
    { level: 19, totalGp: 355000, currencyGp: 80000, perExtraPcGp: 20000 },
    { level: 20, totalGp: 490000, currencyGp: 140000, perExtraPcGp: 35000 },
];

export function treasureRowForLevel(level: number): TreasureByLevelRow {
    const clamped = Math.min(20, Math.max(1, Math.floor(Number.isFinite(level) ? level : 1)));
    return TREASURE_BY_LEVEL[clamped - 1];
}
