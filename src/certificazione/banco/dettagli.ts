/** Valori dipendenti. Le alternative della stessa casella si provano prima di confermare quella del percorso. */
import istinti from '../atteso/barbarian.json';
import linee from '../atteso/sorcerer.json';

export interface Dettaglio {
    casella: string;
    valori: string[];
    percorsi?: number;
    tradizione?: string;
    abilita?: string;
}

// La prima colonna di ogni coppia è il danno iniziale, la seconda quello di Elemental Evolution.
const elementi: { elemento: keyof typeof istinti.choiceLists.elements; tipi: [string, string] }[] = [
    { elemento: 'air', tipi: ['electricity', 'slashing'] },
    { elemento: 'earth', tipi: ['bludgeoning', 'poison'] },
    { elemento: 'fire', tipi: ['fire', 'cold'] },
    { elemento: 'metal', tipi: ['slashing', 'electricity'] },
    { elemento: 'water', tipi: ['cold', 'acid'] },
    { elemento: 'wood', tipi: ['piercing', 'bludgeoning'] },
    { elemento: 'earth', tipi: ['bludgeoning', 'piercing'] },
];
export const evoluzione = (i: number) => elementi[i % elementi.length].tipi[1];

// Le domande condizionali non esistono tutte insieme. La famiglia della creatura
// determina i tratti. Le resistenze sono esempi da confermare col GM per la creatura.
const mutazioni: Record<string, [string, string | undefined, string, string]> = {
    Angelic: ['angel', 'celestial', 'darkvision', 'fly'],
    Aberrant: ['aberration', undefined, 'darkvision', 'amphibious'],
    Draconic: ['dragon', undefined, 'darkvision', 'sonic'],
    Fey: ['fey', undefined, 'low-light-vision', 'cold'],
    Demonic: ['demon', 'fiend', 'darkvision', 'acid'],
    Diabolic: ['devil', 'fiend', 'darkvision', 'fire'],
    Genie: ['genie', 'air', 'darkvision', 'electricity'],
    Undead: ['undead', 'ghost', 'darkvision', 'void'],
};
export function mutazione(linea: string): Record<string, string> {
    const [traitOne, secondo, sense, beneficio] = mutazioni[linea.replace(/^Bloodline: /, '')];
    const resiste = !['fly', 'amphibious'].includes(beneficio);
    return {
        traitOne, ...(traitOne === 'aberration' ? {} : { scelta1: secondo ? 'second-trait' : 'no-second-trait' }),
        ...(secondo ? { traitTwo: secondo } : {}), sense, scelta4: resiste ? 'resistance' : beneficio,
        ...(resiste ? { damageType: beneficio } : {}),
    };
}

export function dettaglioDi(nome: string): Dettaglio | undefined {
    const linea = linee.subclasses.find(l => l.name === nome);
    if (linea) {
        const esemplare = linea.tradition === 'exemplar';
        const valori = esemplare ? ['arcane', 'divine', 'occult', 'primal'] : Object.keys(linea.variants ?? {});
        return {
            casella: 'sorcerer-exemplar', valori,
            tradizione: esemplare ? valori[0] : linea.tradition,
            ...(esemplare ? { abilita: linea.variants!.arcane!.skill } : {}),
        };
    }
    switch (nome) {
        case 'Animal Instinct': {
            const primi = ['bear', 'spider', 'scorpion'];
            return { casella: 'barbarian-animal', percorsi: primi.length,
                valori: [...primi, ...Object.keys(istinti.choiceLists.animals).filter(a => !primi.includes(a))] };
        }
        case 'Dragon Instinct': return { casella: 'dragonType', valori: ['adamantine', 'diabolic', 'mirage'], percorsi: 3 };
        case 'Elemental Instinct': return { casella: 'elementalElement', valori: elementi.map(e => e.elemento + '/' + e.tipi[0]), percorsi: elementi.length };
        case 'Fury Instinct': return { casella: 'furyFeat', valori: ['sudden-charge', 'acute-vision'], percorsi: 2 };
        case 'Giant Instinct': return { casella: 'giantEnergy', valori: ['cold', 'electricity', 'fire'], percorsi: 3 };
        case 'Superstition Instinct': return { casella: 'superstitionTraditions', valori: ['arcane-occult', 'arcane-primal', 'divine-occult', 'divine-primal'], percorsi: 4 };
    }
}
