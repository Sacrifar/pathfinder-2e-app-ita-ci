/** Benefici da incantatore d'archetipo (PC2) e modifica di Exultant Blood Magic (WoI, errata).
 * Le soglie sono minimi. Conta anche il livello effettivo di ciascuna scelta. */
interface Progressione {
    abilita: 'cha' | 'int' | 'wis';
    tradizioni: Record<string, string>;
    passi: { talento: string; ranghi: number[]; firma: number; raddoppia?: boolean }[];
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
};

export function magiaArchetipo(livello: number, posti: { talento: string; livello: number }[], abilita?: string) {
    const ha = (nome: string) => posti.some(x => x.talento === nome && x.livello <= livello);
    const nome = Object.keys(progressioni).find(ha);
    if (!nome) return;
    const p = progressioni[nome];
    const passi = p.passi.filter(x => ha(x.talento));
    const ranghi = passi.flatMap(x => x.ranghi).filter(l => l <= livello).length;
    const slot = passi.some(x => x.raddoppia) ? 2 : 1;
    return {
        tradizione: p.tradizioni[abilita ?? ''], chiave: p.abilita, ranghi,
        firme: passi.filter(x => livello >= x.firma).length,
        slot: Array.from({ length: 10 }, (_, i) => i < ranghi ? slot : 0),
    };
}
