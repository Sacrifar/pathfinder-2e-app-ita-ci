/**
 * La divisione dell'audit «K16 per occorrenza» in file che girano in parallelo. L'unita' che si assegna a una parte e' il POSSESSORE intero (la
 * classe, le stirpi, le forme di battaglia, le regole senza possessore): gli scatti di partenza si riusano per possessore, quindi non si spezza mai.
 * Le parti dalla seconda in poi elencano le loro unita'; la prima prende tutto il resto (anche un possessore nuovo), cosi' nessuna regola resta fuori.
 * Per riequilibrare: i tempi per unita' di un giro stanno in `audit-out/k16-occorrenze-parte-N.json` (`secondiPerUnita`).
 */
export const OTHER_PARTS: ReadonlyArray<readonly string[]> = [
    // parte 2 (giro completo del 2026-11-30: ogni parte tra 340 e 360 s; l'Inventore da solo ne prende 282)
    ['Inventor', 'Monk', 'Investigator', 'Fighter', 'Cleric', 'Druid', 'Bard', 'Guardian', 'Campione'],
    // parte 3
    ['Esemplare', 'Exemplar', 'Thaumaturge', 'battleForms'],
    // parte 4
    ['Barbarian', 'Swashbuckler', 'Ranger', 'Rogue', 'Magus'],
];

export const PART_COUNT = OTHER_PARTS.length + 1;

interface Unit { formRule?: unknown; classRule?: { category: string; owner?: { path: string } } }

/** Il nome dell'unita': per i privilegi di classe la classe, cioe' l'inizio del percorso del possessore («Wizard (…)», «Esemplare (ikon …)») */
export function unitOf({ formRule, classRule }: Unit): string {
    if (formRule) return 'battleForms';
    if (!classRule?.owner) return 'senza-possessore';
    if (classRule.category === 'ancestry-features') return 'ancestry-features';
    return classRule.owner.path.split(' (')[0];
}

/** La parte (0 = la prima) che prova quella unita' */
export const partOfUnit = (unit: string): number => OTHER_PARTS.findIndex(units => units.includes(unit)) + 1;

/** Il file di ogni parte: la prima tiene il nome storico e i controlli sul totale */
export const partFile = (part: number) => (part === 0 ? 'k16Occorrenze.audit.test.ts' : `k16OccorrenzeParte${part + 1}.audit.test.ts`);
