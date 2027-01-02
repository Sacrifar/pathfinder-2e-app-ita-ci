/**
 * Lettura dei prerequisiti dal testo, indipendente da quella dell'app (progetto §2.3 e §2.6): il banco non deve credere al codice
 * che controlla. Forme riconosciute a elenco chiuso; ciò che non è riconosciuto è `ignoto` e non vale mai come soddisfatto.
 */
import type { RichiestaDivina } from './assi';

export const ABILITA = [
    'acrobatics', 'arcana', 'athletics', 'crafting', 'deception', 'diplomacy', 'intimidation', 'medicine', 'nature',
    'occultism', 'performance', 'religion', 'society', 'stealth', 'survival', 'thievery',
] as const;

export const CARATTERISTICHE: Record<string, string> = {
    strength: 'str', dexterity: 'dex', constitution: 'con', intelligence: 'int', wisdom: 'wis', charisma: 'cha',
};

export type Grado = 'trained' | 'expert' | 'master' | 'legendary';
export const GRADI: Grado[] = ['trained', 'expert', 'master', 'legendary'];

/**
 * Livello minimo per portare un'abilità a quel grado con un aumento di abilità (Player Core, «Skill Increases» delle classi:
 * maestro dal 7°, leggendario dal 15°).
 */
export const LIVELLO_MINIMO: Record<Grado, number> = { trained: 1, expert: 2, master: 7, legendary: 15 };

export type Requisito =
    /** Una qualunque fra le abilità elencate al grado richiesto */
    | { tipo: 'abilita'; abilita: string[]; grado: Grado; dellaTradizione?: boolean }
    | { tipo: 'percezione'; grado: Grado }
    | { tipo: 'arma'; arma: string }
    | { tipo: 'caratteristica'; alternative: Array<{ car: string; minimo: number }> }
    | { tipo: 'tradizione'; ammesse: string[] }
    | { tipo: 'culto' }
    | { tipo: 'sottoclasse'; nome: string }
    /** Un talento o un privilegio per nome, da risolvere sui dati */
    | { tipo: 'nome'; nome: string }
    | { tipo: 'dadi'; nome: string; dadi: number }
    | { tipo: 'talento'; nome: string }
    /** Talenti da possedere, in ordine di acquisizione, dalla Dedizione in poi. */
    | { tipo: 'archetipo'; talenti: readonly string[] }
    | { tipo: 'privilegio'; nome: string; livello: number }
    | { tipo: 'oppure'; alternative: Requisito[] }
    /** La divinità del Chierico, la sua fonte o la sua santificazione (assi.ts) */
    | { tipo: 'divino'; chiede: RichiestaDivina }
    /** Il grado nell'arma preferita della divinità, che dipende dalla dottrina */
    | { tipo: 'armaDivina'; grado: Grado }
    | { tipo: 'ignoto'; testo: string };

const GRADO = '(trained|expert|master|legendary)';

// Capacità che le classi del pilota possono ottenere nei posti di classe tramite un archetipo.
// La via dipende dal prerequisito, non dal talento che lo chiede (Player Core 2, p. 188).
const VIE_ARCHETIPO = new Map<string, readonly string[]>([
    ['mature animal companion', ['Beastmaster Dedication', 'Mature Beastmaster Companion']],
    ['twin parry', ['Dual-Weapon Warrior Dedication', 'Twin Parry']],
]);

/** I talenti di un'altra classe che un archetipo offre fra gli «Additional Feats», col livello che hanno lì (Player Core 2, Dual-Weapon Warrior) */
export const TALENTI_AGGIUNTIVI: Readonly<Record<string, { dedizione: string; livello: number }>> = {
    'Twin Parry': { dedizione: 'Dual-Weapon Warrior Dedication', livello: 6 },
    'Thaumaturgic Ritualist': { dedizione: 'Palatine Detective Dedication', livello: 6 },
};

/**
 * Le Dedizioni che un archetipo di classe rende superflue per i talenti che offre: «This feat counts as Wizard Dedication» (Spellshot) e i
 * talenti aggiuntivi del Detective Palatino, che altrove chiedono la Dedizione dell'Esorcista.
 */
export const DEDIZIONI_EQUIVALENTI: Readonly<Record<string, Readonly<Record<string, string>>>> = {
    gunslinger: { 'Wizard Dedication': 'Spellshot Dedication' },
    investigator: { 'Exorcist Dedication': 'Palatine Detective Dedication' },
};

/** I talenti che quegli archetipi elencano fra i propri aggiuntivi: l'equivalenza vale solo per loro (Guns & Gears pp. 140–141, Divine Mysteries p. 288). */
export const CON_DEDIZIONE_EQUIVALENTE: Readonly<Record<string, readonly string[]>> = {
    gunslinger: ['basic-arcana', 'basic-wizard-spellcasting'],
    investigator: ['cast-out'],
};

/** Ogni via resta una sequenza distinta, anche dentro un'alternativa. */
export function vieArchetipo(r: Requisito): (readonly string[])[] {
    if (r.tipo === 'oppure') return r.alternative.flatMap(vieArchetipo);
    return r.tipo === 'archetipo' ? [r.talenti] : [];
}

/** La Dedizione da sola non basta: tutti i passi devono essere già stati acquisiti al livello del posto. */
export function viaCompletata(talenti: readonly string[], posseduti: ReadonlyMap<string, number>, livello: number): boolean {
    return talenti.length > 0 && talenti.every(nome => (posseduti.get(nome) ?? Infinity) <= livello);
}

/** «Arcana, Nature, Occultism, or Religion» → le quattro abilità; `null` se una voce non è un'abilità */
function elencoAbilita(testo: string): string[] | null {
    const voci = testo.split(/,\s*(?:or\s+)?|\s+or\s+/).map(v => v.trim().toLowerCase()).filter(Boolean);
    return voci.length && voci.every(v => (ABILITA as readonly string[]).includes(v)) ? voci : null;
}

/** `armi` = nomi inglesi (singolari, minuscoli) delle armi dei dati, per distinguere «trained in sawtooth sabers» da un testo ignoto */
export function leggiPrerequisito(testo: string, armi: ReadonlySet<string> = new Set(), talentiClasse?: ReadonlyMap<string, string>): Requisito {
    const t = testo.trim();
    const ignoto: Requisito = { tipo: 'ignoto', testo };
    const via = VIE_ARCHETIPO.get(t.toLowerCase());
    if (via) {
        const omonimo = talentiClasse?.get(t.toLowerCase());
        return omonimo ? { tipo: 'talento', nome: omonimo } : { tipo: 'archetipo', talenti: via };
    }

    // «legendary in Thievery or master in Arcana, …»: due richieste con il proprio grado
    const alternative = t.split(/\s+or\s+(?=(?:trained|expert|master|legendary) in )/i);
    if (alternative.length > 1) return { tipo: 'oppure', alternative: alternative.map(a => leggiPrerequisito(a, armi, talentiClasse)) };

    // «trained in at least one skill» (Assurance): addestrato in una qualsiasi abilità
    if (/^trained in at least one skill$/i.test(t)) return { tipo: 'abilita', abilita: [...ABILITA], grado: 'trained' };

    const conGrado = new RegExp(`^${GRADO} in (.+)$`, 'i').exec(t);
    if (conGrado) {
        const grado = conGrado[1].toLowerCase() as Grado;
        const resto = conGrado[2].trim();
        if (/^perception$/i.test(resto)) return { tipo: 'percezione', grado };
        const abilita = elencoAbilita(resto);
        if (abilita) return { tipo: 'abilita', abilita, grado };
        const arma = resto.toLowerCase().replace(/s$/, '');
        return grado === 'trained' && armi.has(arma) ? { tipo: 'arma', arma } : ignoto;
    }

    // «Charisma +2», «Strength or Dexterity +2», «Intelligence +2 or Charisma +2», e la forma vecchia «Dexterity 14»
    const car = '(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma)';
    if (new RegExp(`^${car}( \\+\\d+| \\d+)?( or ${car}( \\+\\d+| \\d+)?)*$`, 'i').test(t) && /\d/.test(t)) {
        const pezzi = t.split(/\s+or\s+/i).map(p => new RegExp(`^${car}(?: (\\+?\\d+))?$`, 'i').exec(p)!);
        const valore = (s: string) => (s.startsWith('+') ? Number(s.slice(1)) : Math.floor((Number(s) - 10) / 2));
        const comune = pezzi.map(p => p[2]).filter(Boolean).pop()!;
        return { tipo: 'caratteristica', alternative: pezzi.map(p => ({ car: CARATTERISTICHE[p[1].toLowerCase()], minimo: valore(p[2] ?? comune) })) };
    }

    const sottoclasse = /^(.+?) (?:racket|muse)$/i.exec(t);
    if (sottoclasse) return { tipo: 'sottoclasse', nome: sottoclasse[1].toLowerCase() };

    // solo d6, i dadi dell'Attacco Furtivo (i soli che l'inventario sa risolvere): un'altra faccia resta ignota
    const dadi = /^(.+?) (\d+)d6$/i.exec(t);
    if (dadi) return { tipo: 'dadi', nome: dadi[1].toLowerCase(), dadi: Number(dadi[2]) };

    // un talento della classe col nome intero, anche se sembra una frase («Grit and Tenacity», «Clue Them All In»)
    const intero = talentiClasse?.get(t.toLowerCase());
    if (intero && /\b(?:and|in)\b/i.test(t)) return { tipo: 'talento', nome: intero };

    // un nome: poche parole, senza punteggiatura da frase
    return /^[A-Za-z][A-Za-z' -]*$/.test(t) && t.split(' ').length <= 5 && !/\b(?:or|and|you|at least|ability to|in)\b/i.test(t)
        ? { tipo: 'nome', nome: t.toLowerCase() }
        : ignoto;
}
