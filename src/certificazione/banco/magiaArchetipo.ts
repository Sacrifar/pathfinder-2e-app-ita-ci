/** Benefici da incantatore d'archetipo (PC2) e modifica di Exultant Blood Magic (WoI, errata).
 * Le soglie sono minimi. Conta anche il livello effettivo di ciascuna scelta. */
interface Progressione {
    abilita: 'cha' | 'int' | 'wis';
    /** Per abilità scelta nella Dedizione, oppure una sola */
    tradizioni: Record<string, string> | string;
    /** Prepara da un libro: niente repertorio e niente firme */
    preparata?: boolean;
    passi: { talento: string; ranghi: number[]; firma?: number; raddoppia?: boolean }[];
    /** Il talento che dà uno slot in più ai ranghi, esclusi i due più alti */
    ampiezza?: string;
}

const progressioni: Record<string, Progressione> = {
    'Bloodrager Dedication': {
        abilita: 'cha', tradizioni: { arcana: 'arcane', religion: 'divine' },
        passi: [
            { talento: 'Rising Blood Magic', ranghi: [4, 6, 8], firma: 6 },
            { talento: 'Surging Blood Magic', ranghi: [12, 14, 16], firma: 12 },
            { talento: 'Exultant Blood Magic', ranghi: [18, 20], firma: 18, raddoppia: true },
        ],
    },
    // G&G Remastered: libro arcano su Intelligenza. L'archetipo non offre Master Wizard Spellcasting
    'Spellshot Dedication': {
        abilita: 'int', tradizioni: 'arcane', preparata: true, ampiezza: 'Arcane Breadth',
        passi: [
            { talento: 'Basic Wizard Spellcasting', ranghi: [4, 6, 8] },
            { talento: 'Expert Wizard Spellcasting', ranghi: [12, 14, 16] },
        ],
    },
};

export function magiaArchetipo(livello: number, posti: { talento: string; livello: number }[], abilita?: string) {
    const ha = (nome: string) => posti.some(x => x.talento === nome && x.livello <= livello);
    const nome = Object.keys(progressioni).find(ha);
    if (!nome) return;
    const p = progressioni[nome];
    const passi = p.passi.filter(x => ha(x.talento));
    const ranghi = passi.flatMap(x => x.ranghi).filter(l => l <= livello).length;
    const slot = passi.some(x => x.raddoppia) ? 2 : 1;
    const ampi = p.ampiezza && ha(p.ampiezza) ? ranghi - 2 : 0;
    return {
        tradizione: typeof p.tradizioni === 'string' ? p.tradizioni : p.tradizioni[abilita ?? ''], chiave: p.abilita, ranghi,
        preparata: !!p.preparata,
        firme: passi.filter(x => x.firma && livello >= x.firma).length,
        slot: Array.from({ length: 10 }, (_, i) => i < ranghi ? slot + Number(i < ampi) : 0),
    };
}
