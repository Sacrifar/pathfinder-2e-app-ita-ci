/**
 * Collegamenti fra le voci del catalogo grezzo («Compendium.pf2e.feats-srd.Item.Double Slice»): dove stanno (regole, dati, descrizione), a quale
 * voce puntano, e se il nome italiano mostrato è quello della voce. Punto 4 dei controlli su tutti i dati. Niente funzioni dell'app.
 */
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { grezzi, type Grezzo } from './grezzi';

/** Cartella di `src/data/pf2e` di ogni pacchetto di Foundry che non si chiama come la cartella */
const CARTELLE: Record<string, string> = {
    'feats-srd': 'feats', 'spells-srd': 'spells', 'equipment-srd': 'equipment', actionspf2e: 'actions', conditionitems: 'conditions', classfeatures: 'class-features', ancestryfeatures: 'ancestry-features',
};
export const cartellaDi = (pacchetto: string): string => CARTELLE[pacchetto] ?? pacchetto;

export interface Collegamento {
    /** `regola`: concessioni, scelte, effetti; `dato`: voci di classi, stirpi, background, divinità; `descrizione`: si legge soltanto */
    sede: 'regola' | 'dato' | 'descrizione';
    pacchetto: string;
    /** Nome o `_id` della voce citata */
    voce: string;
}

const RIFERIMENTO = /Compendium\.pf2e\.([\w-]+)\.(?:Item\.)?([^\]"|{}#]+)/g;

/**
 * Tutti i collegamenti di una voce a un'altra voce (non a pagine del manuale, macro e tabelle). `selfEffect` è l'effetto che Foundry mette sul
 * token quando si usa l'azione: l'app non lo legge (ha la sua libreria degli effetti), quindi non conta.
 */
export function collegamenti(voce: Pick<Grezzo, 'system'>): Collegamento[] {
    const trovati: Collegamento[] = [];
    const visita = (o: unknown, sede: Collegamento['sede']): void => {
        if (typeof o === 'string') {
            for (const m of o.matchAll(RIFERIMENTO)) {
                if (/^(?:JournalEntry|Macro|RollTable|Actor)\./.test(m[2]) || m[1] === 'journals') continue;
                // «@Embed[Compendium….Item.abc inline=true]»: l'opzione non fa parte del nome
                const nome = m[2].replace(/ inline(?:=\w+)?$/, '').replace(/\\/g, '').trim();
                if (nome) trovati.push({ sede, pacchetto: m[1], voce: nome });
            }
        } else if (Array.isArray(o)) o.forEach(x => visita(x, sede));
        else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) if (k !== 'selfEffect') visita(v, k === 'description' ? 'descrizione' : k === 'rules' ? 'regola' : sede);
    };
    visita(voce.system, 'dato');
    return trovati;
}

const indici = new Map<string, Map<string, Grezzo>>();

/** La voce grezza citata, per `_id` o per nome; `undefined` se il pacchetto non ce l'ha */
export function bersaglio(c: Pick<Collegamento, 'pacchetto' | 'voce'>): Grezzo | undefined {
    const cartella = cartellaDi(c.pacchetto);
    let indice = indici.get(cartella);
    if (!indice) {
        const voci = existsSync(join(process.cwd(), 'src', 'data', 'pf2e', cartella)) ? grezzi(cartella) : [];
        indici.set(cartella, indice = new Map(voci.flatMap(v => [[v.name, v] as const, [v._id, v] as const])));
    }
    return indice.get(c.voce);
}

/** Un `_id` di Foundry (16 caratteri fra maiuscole, minuscole e cifre): se resta nel testo mostrato, il giocatore legge un codice */
export const ID_GREZZO = /(?<!\w)(?=[A-Za-z0-9]*\d)(?=[A-Za-z0-9]*[A-Z])(?=[A-Za-z0-9]*[a-z])[A-Za-z0-9]{16}(?!\w)/;

/** I collegamenti di regole e dati che non portano a una voce del pacchetto, uno per sede e bersaglio */
export function pendenti(voce: Pick<Grezzo, 'system'>): string[] {
    const rotti = collegamenti(voce).filter(c => c.sede !== 'descrizione' && !bersaglio(c));
    return [...new Set(rotti.map(c => `${c.sede}: ${c.pacchetto} «${c.voce}»`))];
}

// ---- Il nome italiano mostrato ----

const parole = (testo: string): string[] => testo.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(' ');
/** Parole che un'etichetta aggiunge al nome senza cambiarlo («Scatenare la tua Psiche», «Lanci questo incantesimo») */
const VUOTE = /^(?:il|lo|la|le|gli|una?|uno|d[aei]l?|del(?:lo|la|le)|dei|degli|al(?:lo|la|le)?|nel(?:la)?|con|sul(?:la)?|per|tuo|tua|tuoi|tue|suo|sua|suoi|sue|quest[oa]|grado|azione|incantesim[oi]|talento|condizione|run[ae])$/;
const radice = (parola: string): string => parola.slice(0, 3);

/**
 * Le parole dell'etichetta italiana che il nome della voce non ha. Contano le radici, perché nel testo il nome si coniuga e si declina
 * («Cerchi», «Archi Lunghi»); un'etichetta più corta del nome va bene («Elisir della Vita» per «Elisir della Vita (Minore)»), e così la
 * scelta fra parentesi («Garanzia (Furto)»).
 */
export function paroleEstranee(etichetta: string, nome: string): string[] {
    const ammesse = new Set(parole(nome).map(radice));
    return parole(etichetta.replace(/\([^)]*\)/g, '')).filter(p => p.length > 2 && !VUOTE.test(p) && !/^\d/.test(p) && !ammesse.has(radice(p)));
}

export interface Etichetta { pacchetto: string; voce: string; etichetta: string }

/** I collegamenti a una voce con l'etichetta scritta a mano («@UUID[…]{etichetta}») */
export const etichette = (html: string): Etichetta[] =>
    [...html.matchAll(/@UUID\[Compendium\.pf2e\.([\w-]+)\.Item\.([^\]]+)\]\{([^}]+)\}/g)].map(m => ({ pacchetto: m[1], voce: m[2], etichetta: m[3] }));
