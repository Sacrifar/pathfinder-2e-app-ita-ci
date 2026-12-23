/**
 * Audit K10: la TABELLA DI VERITA' «modificatori × tipi di tiro» (docs/audit/ANALISI-BUCHI-AUDIT-2.md, K10; docs/audit/INVENTARIO-COPERTURA.md, P5).
 *
 * Ogni cella dice di quanto la FONTE (colonna) cambia il TIRO (riga) rispetto alla stessa scheda senza la fonte. I valori sono scritti A MANO dal
 * manuale (riferimenti nelle colonne), mai calcolati con le funzioni dell'app: e' l'oracolo.
 *   numero  applicato: la differenza attesa
 *   0       non applicabile: la fonte non deve cambiare questo tiro
 *   -       non applicabile per natura: il tiro o la fonte non esistono (il danno e le CD non hanno un secondo attacco; chi non porta armatura
 *           non ha un malus di armatura: quella colonna si prova sul guerriero)
 *   x       non misurabile: il pannello non offre quel tiro. Una per una, con il file, in `UNMEASURABLE`
 *
 * PC = Player Core (pagine del manuale in inglese), RoE = Rage of Elements.
 */

export type SubjectId = 'marziale' | 'mago' | 'chierico' | 'cineta' | 'ladro' | 'stregone';

export interface RowDef { id: string; subject: SubjectId; label: string; attribute: string }

/** `full`: il soggetto gira solo con AUDIT_FULL=1 */
export const SUBJECTS: Record<SubjectId, { label: string; full?: true }> = {
    marziale: { label: 'Guerriero 5, For 16 / Des 14: Spada d\'arme +1, Pugnale, Arco corto, Armatura a piastre completa (For richiesta +4 non raggiunta)' },
    mago: { label: 'Mago 5, Int 18: Proiettile Telecinetico preparato' },
    chierico: { label: 'Chierico 5, Sag 18: Guarire preparata' },
    cineta: { label: 'Cineticista 5 (Aria), Cos 18 / For 12: Esplosione Elementale a distanza e in mischia' },
    ladro: { label: 'Ladro 5, Des 18 / For 12: Spada da lato (accurata, quindi Destrezza), Arco corto', full: true },
    stregone: { label: 'Stregone 5, Car 18: Proiettile Telecinetico', full: true },
};

export const ROWS: RowDef[] = [
    { id: 'm.spada.atk', subject: 'marziale', label: 'Colpo in mischia (Spada d\'arme +1): attacco', attribute: 'For' },
    { id: 'm.spada.danno', subject: 'marziale', label: 'Colpo in mischia (Spada d\'arme +1): danno', attribute: 'For' },
    { id: 'm.pugnale.atk', subject: 'marziale', label: 'Colpo agile (Pugnale, For): attacco', attribute: 'For' },
    { id: 'm.pugnale.danno', subject: 'marziale', label: 'Colpo agile (Pugnale, For): danno', attribute: 'For' },
    { id: 'm.arco.atk', subject: 'marziale', label: 'Colpo a distanza (Arco corto): attacco', attribute: 'Des' },
    { id: 'm.arco.danno', subject: 'marziale', label: 'Colpo a distanza (Arco corto): danno (senza caratteristica)', attribute: '-' },
    { id: 'm.atletica', subject: 'marziale', label: 'Abilita\': Atletica', attribute: 'For' },
    { id: 'm.furtivita', subject: 'marziale', label: 'Abilita\': Furtivita\'', attribute: 'Des' },
    { id: 'm.arcana', subject: 'marziale', label: 'Abilita\': Arcano', attribute: 'Int' },
    { id: 'm.tempra', subject: 'marziale', label: 'Tiro salvezza: Tempra', attribute: 'Cos' },
    { id: 'm.riflessi', subject: 'marziale', label: 'Tiro salvezza: Riflessi', attribute: 'Des' },
    { id: 'm.volonta', subject: 'marziale', label: 'Tiro salvezza: Volonta\'', attribute: 'Sag' },
    { id: 'm.percezione', subject: 'marziale', label: 'Percezione', attribute: 'Sag' },
    { id: 'm.iniziativa', subject: 'marziale', label: 'Iniziativa (con la Percezione)', attribute: 'Sag' },
    { id: 'm.ca', subject: 'marziale', label: 'Classe Armatura', attribute: 'Des' },
    { id: 'm.cdClasse', subject: 'marziale', label: 'CD di classe (Guerriero: For)', attribute: 'For' },
    { id: 'w.inc.atk', subject: 'mago', label: 'Attacco con incantesimo', attribute: 'Int' },
    { id: 'w.inc.danno', subject: 'mago', label: 'Danno dell\'incantesimo', attribute: 'Int' },
    { id: 'w.inc.cd', subject: 'mago', label: 'CD degli incantesimi', attribute: 'Int' },
    { id: 'h.cura', subject: 'chierico', label: 'Cura (Guarire)', attribute: '-' },
    { id: 'h.inc.cd', subject: 'chierico', label: 'CD degli incantesimi (Saggezza)', attribute: 'Sag' },
    { id: 'k.dist.atk', subject: 'cineta', label: 'Esplosione Elementale a distanza: attacco d\'impulso', attribute: 'Cos' },
    { id: 'k.dist.danno', subject: 'cineta', label: 'Esplosione Elementale a distanza: danno (senza caratteristica)', attribute: '-' },
    { id: 'k.mischia.atk', subject: 'cineta', label: 'Esplosione Elementale in mischia: attacco d\'impulso', attribute: 'Cos' },
    { id: 'k.mischia.danno', subject: 'cineta', label: 'Esplosione Elementale in mischia: danno (aggiunge For)', attribute: 'For' },
    { id: 'k.cd', subject: 'cineta', label: 'CD degli impulsi (la CD di classe del Cineticista)', attribute: 'Cos' },
    { id: 'k.ca', subject: 'cineta', label: 'Classe Armatura (senza armatura)', attribute: 'Des' },
    { id: 'k.tempra', subject: 'cineta', label: 'Tiro salvezza: Tempra', attribute: 'Cos' },
    { id: 'k.percezione', subject: 'cineta', label: 'Percezione', attribute: 'Sag' },
    // solo nel giro completo: le stesse regole su chi attacca con la Destrezza e su chi lancia col Carisma
    { id: 'r.stocco.atk', subject: 'ladro', label: 'Colpo accurato con Destrezza (Spada da lato): attacco', attribute: 'Des' },
    { id: 'r.stocco.danno', subject: 'ladro', label: 'Colpo accurato con Destrezza (Spada da lato): danno', attribute: 'For' },
    { id: 'r.furtivita', subject: 'ladro', label: 'Abilita\': Furtivita\' (senza armatura)', attribute: 'Des' },
    { id: 'r.riflessi', subject: 'ladro', label: 'Tiro salvezza: Riflessi', attribute: 'Des' },
    { id: 'r.ca', subject: 'ladro', label: 'Classe Armatura (senza armatura)', attribute: 'Des' },
    { id: 'r.cdClasse', subject: 'ladro', label: 'CD di classe (Ladro: Des)', attribute: 'Des' },
    { id: 's.inc.atk', subject: 'stregone', label: 'Attacco con incantesimo (Carisma)', attribute: 'Car' },
    { id: 's.inc.cd', subject: 'stregone', label: 'CD degli incantesimi (Carisma)', attribute: 'Car' },
];

export interface ColumnDef { id: string; label: string; rule: string }

export const COLUMNS: ColumnDef[] = [
    { id: 'spaventato2', label: 'Spaventato 2', rule: 'PC p. 444 «Frightened»: penalita\' di stato pari al valore a TUTTE le prove e le CD (la CA e\' una CD). I tiri di danno e di cura non sono prove.' },
    { id: 'infermo1', label: 'Infermo 1', rule: 'PC p. 446 «Sickened»: penalita\' di stato a tutte le prove e le CD.' },
    { id: 'goffo2', label: 'Maldestro 2', rule: 'PC p. 442 «Clumsy»: stato ai tiri e alle CD basati sulla Destrezza: CA, Riflessi, attacchi a distanza, Acrobazia, Furtivita\', Furto.' },
    { id: 'indebolito2', label: 'Indebolito 2', rule: 'PC p. 443 «Enfeebled»: stato a tiri e CD basati sulla Forza: attacco in mischia con For, danno basato sulla For, Atletica.' },
    { id: 'prosciugato2', label: 'Risucchiato 2', rule: 'PC p. 443 «Drained»: stato alle prove basate sulla Costituzione (Tempra); RoE p. 15: riduce anche attacchi d\'impulso e CD di classe del Cineticista.' },
    { id: 'stupefatto2', label: 'Sbigottito 2', rule: 'PC p. 446 «Stupefied»: stato alle prove e CD basate su Int, Sag o Car: Volonta\', attacco e CD degli incantesimi, abilita\' con quegli attributi (la Percezione e\' una prova di Saggezza).' },
    { id: 'affaticato', label: 'Affaticato', rule: 'PC p. 444 «Fatigued»: -1 di stato a CA e tiri salvezza.' },
    { id: 'impreparato', label: 'Impreparato', rule: 'PC p. 445 «Off-Guard»: -2 di circostanza alla CA.' },
    { id: 'prono', label: 'Prono', rule: 'PC p. 445 «Prone»: impreparato (-2 circostanza alla CA) e -2 di circostanza ai tiri per colpire.' },
    { id: 'accecato', label: 'Accecato', rule: 'PC p. 442 «Blinded»: -4 di stato alla Percezione se la vista e\' l\'unico senso preciso (l\'Iniziativa qui e\' una prova di Percezione).' },
    { id: 'ingombrato', label: 'Ingombrato (troppo Ingombro)', rule: 'PC p. 443 «Encumbered»: Maldestro 1 e -3 m alla Velocita\' (qui il peso supera davvero il limite).' },
    { id: 'statoAttacco', label: 'Buff di stato +1 ai tiri per colpire', rule: 'PC p. 402: Colpi, attacchi con incantesimo e attacchi d\'impulso (RoE p. 15: «like a spell attack») sono tiri per colpire; danno, CD e abilita\' no.' },
    { id: 'statoTS', label: 'Buff di stato +1 a tutti i tiri salvezza', rule: 'PC p. 400: il bonus vale per i tiri a cui e\' dichiarato.' },
    { id: 'circostanzaAttacco', label: 'Buff di circostanza +2 ai tiri per colpire', rule: 'PC p. 400 e 402.' },
    { id: 'statoDanno', label: 'Buff di stato +2 ai danni', rule: 'PC p. 406: i bonus ai tiri di danno valgono per i danni di Colpi, incantesimi e impulsi; la cura non e\' un tiro di danno.' },
    { id: 'oggettoAttacco', label: 'Buff d\'oggetto +2 ai tiri per colpire (la Spada ha gia\' la runa +1)', rule: 'PC p. 400: dello stesso tipo conta solo il bonus piu\' alto: sulla Spada +1 la differenza e\' +1, altrove +2.' },
    { id: 'cumuloStato', label: 'Due buff di stato +1 e +2 ai tiri per colpire', rule: 'PC p. 400: bonus dello stesso tipo non si sommano, vale il piu\' alto.' },
    { id: 'statoPiuSpaventato', label: 'Spaventato 2 insieme a un buff di stato +1 ai tiri per colpire', rule: 'PC p. 400: bonus e penalita\' dello stesso tipo si applicano entrambi (Heroism e Sickened).' },
    { id: 'spuntaCircostanza', label: 'Spunta armata: +2 di circostanza ai tiri per colpire', rule: 'PC p. 400 e 402; la spunta viene da un buff condizionale (percorso dell\'app: listOptionalRollModifiers).' },
    { id: 'spuntaStatoConBuff', label: 'Buff di stato +1 sempre attivo e spunta armata di stato +1 ai tiri per colpire', rule: 'PC p. 400: due bonus di stato non si sommano: la differenza resta +1.' },
    // dove la finestra non ha il pulsante del secondo attacco, il secondo tiro del turno e' quello che il giocatore ottiene dall'unico pulsante
    { id: 'secondoAttacco', label: 'Secondo attacco del turno (penalita\' per attacchi multipli)', rule: 'PC p. 402: -5 (agile -4) al secondo attacco; vale per ogni prova con il tratto attacco, anche gli attacchi con incantesimo.' },
    { id: 'malusArmatura', label: 'Malus alle prove dell\'armatura -3', rule: 'PC p. 271 «Check Penalty»: alle prove di abilita\' basate su For e Des, tranne quelle con il tratto attacco; non ad attacchi, tiri salvezza, Percezione, CD.' },
];

/**
 * La griglia, una riga per tipo di tiro, nell'ordine di `COLUMNS`:
 *   spav inf goff inde pros stup affa impr pron acce ingo bAtt bTS cAtt bDan oAtt cumu st+sp spCi spSt MAP armat
 */
// Regola 2 (PC pp. 282, 443): con Indebolito 2 il Pugnale accurato passa da For +3 a Des +2
// perché For scende a +1. L'attacco perde 1, il danno resta basato su For e perde 2.
export const GRID = `
m.spada.atk       -2  -1   0  -2   0   0   0   0  -2   0   0  +1   0  +2   0  +1  +2  -1  +2  +1  -5   0
m.spada.danno      0   0   0  -2   0   0   0   0   0   0   0   0   0   0  +2   0   0   0   0   0   -   0
m.pugnale.atk     -2  -1   0  -1   0   0   0   0  -2   0   0  +1   0  +2   0  +2  +2  -1  +2  +1  -4   0
m.pugnale.danno    0   0   0  -2   0   0   0   0   0   0   0   0   0   0  +2   0   0   0   0   0   -   0
m.arco.atk        -2  -1  -2   0   0   0   0   0  -2   0  -1  +1   0  +2   0  +2  +2  -1  +2  +1  -5   0
m.arco.danno       0   0   0   0   0   0   0   0   0   0   0   0   0   0  +2   0   0   0   0   0   -   0
m.atletica        -2  -1   0  -2   0   0   0   0   0   0   0   0   0   0   0   0   0  -2   0   0   -  -3
m.furtivita       -2  -1  -2   0   0   0   0   0   0   0  -1   0   0   0   0   0   0  -2   0   0   -  -3
m.arcana          -2  -1   0   0   0  -2   0   0   0   0   0   0   0   0   0   0   0  -2   0   0   -   0
m.tempra          -2  -1   0   0  -2   0  -1   0   0   0   0   0  +1   0   0   0   0  -2   0   0   -   0
m.riflessi        -2  -1  -2   0   0   0  -1   0   0   0  -1   0  +1   0   0   0   0  -2   0   0   -   0
m.volonta         -2  -1   0   0   0  -2  -1   0   0   0   0   0  +1   0   0   0   0  -2   0   0   -   0
m.percezione      -2  -1   0   0   0  -2   0   0   0  -4   0   0   0   0   0   0   0  -2   0   0   -   0
m.iniziativa      -2  -1   0   0   0  -2   0   0   0  -4   0   0   0   0   0   0   0  -2   0   0   -   0
m.ca              -2  -1  -2   0   0   0  -1  -2  -2   0  -1   0   0   0   0   0   0  -2   0   0   -   0
m.cdClasse        -2  -1   0  -2   0   0   0   0   0   0   0   0   0   0   0   0   0  -2   0   0   -   0
w.inc.atk         -2  -1   0   0   0  -2   0   0  -2   0   0  +1   0  +2   0  +2  +2  -1  +2  +1  -5   -
w.inc.danno        0   0   0   0   0   0   0   0   0   0   0   0   0   0  +2   0   0   0   0   0   -   -
w.inc.cd          -2  -1   0   0   0  -2   0   0   0   0   0   0   0   0   0   0   0  -2   0   0   -   -
h.cura             0   0   0   0   0   0   0   0   0   0   0   0   0   0   0   0   0   0   0   0   -   -
h.inc.cd          -2  -1   0   0   0  -2   0   0   0   0   0   0   0   0   0   0   0  -2   0   0   -   -
k.dist.atk        -2  -1   0   0  -2   0   0   0  -2   0   0  +1   0  +2   0  +2  +2  -1  +2  +1  -5   -
k.dist.danno       0   0   0   0   0   0   0   0   0   0   0   0   0   0  +2   0   0   0   0   0   -   -
k.mischia.atk     -2  -1   0   0  -2   0   0   0  -2   0   0  +1   0  +2   0  +2  +2  -1  +2  +1  -5   -
k.mischia.danno    0   0   0  -2   0   0   0   0   0   0   0   0   0   0  +2   0   0   0   0   0   -   -
k.cd              -2  -1   0   0  -2   0   0   0   0   0   0   0   0   0   0   0   0  -2   0   0   -   -
k.ca              -2  -1  -2   0   0   0  -1  -2  -2   0  -1   0   0   0   0   0   0  -2   0   0   -   -
k.tempra          -2  -1   0   0  -2   0  -1   0   0   0   0   0  +1   0   0   0   0  -2   0   0   -   -
k.percezione      -2  -1   0   0   0  -2   0   0   0  -4   0   0   0   0   0   0   0  -2   0   0   -   -
r.stocco.atk      -2  -1  -2   0   0   0   0   0  -2   0  -1  +1   0  +2   0  +2  +2  -1  +2  +1  -5   -
r.stocco.danno     0   0   0  -2   0   0   0   0   0   0   0   0   0   0  +2   0   0   0   0   0   -   -
r.furtivita       -2  -1  -2   0   0   0   0   0   0   0  -1   0   0   0   0   0   0  -2   0   0   -   -
r.riflessi        -2  -1  -2   0   0   0  -1   0   0   0  -1   0  +1   0   0   0   0  -2   0   0   -   -
r.ca              -2  -1  -2   0   0   0  -1  -2  -2   0  -1   0   0   0   0   0   0  -2   0   0   -   -
r.cdClasse        -2  -1  -2   0   0   0   0   0   0   0  -1   0   0   0   0   0   0  -2   0   0   -   -
s.inc.atk         -2  -1   0   0   0  -2   0   0  -2   0   0  +1   0  +2   0  +2  +2  -1  +2  +1  -5   -
s.inc.cd          -2  -1   0   0   0  -2   0   0   0   0   0   0   0   0   0   0   0  -2   0   0   -   -
`;

export type Expected = number | '-' | 'x';

/** `riga` → `colonna` → atteso. Una griglia incompleta, con righe in piu' o valori illeggibili e' un errore (non una cella saltata) */
export function parseGrid(grid: string = GRID): Map<string, Map<string, Expected>> {
    const out = new Map<string, Map<string, Expected>>();
    for (const line of grid.trim().split('\n')) {
        const [row, ...cells] = line.trim().split(/\s+/);
        if (!ROWS.some(r => r.id === row)) throw new Error(`griglia: riga sconosciuta «${row}»`);
        if (out.has(row)) throw new Error(`griglia: riga ripetuta «${row}»`);
        if (cells.length !== COLUMNS.length) throw new Error(`griglia: «${row}» ha ${cells.length} celle, le colonne sono ${COLUMNS.length}`);
        out.set(row, new Map(cells.map((text, i): [string, Expected] => {
            if (text === '-' || text === 'x') return [COLUMNS[i].id, text];
            if (!/^[+-]?\d+$/.test(text)) throw new Error(`griglia: «${row}» × «${COLUMNS[i].id}»: valore illeggibile «${text}»`);
            return [COLUMNS[i].id, Number(text)];
        })));
    }
    const missing = ROWS.filter(r => !out.has(r.id)).map(r => r.id);
    if (missing.length) throw new Error(`griglia: mancano le righe ${missing.join(', ')}`);
    return out;
}

/** Le celle `x`, una per una: perche' non si misurano e in quale file. Oggi nessuna */
export const UNMEASURABLE: Array<{ row: string; column: string; why: string; file: string }> = [];

/**
 * «Non applicabili» senza prova sullo stesso soggetto (`soggetto|fonte`): la fonte e' sulla scheda e altrove nella tabella cambia i tiri, ma su
 * questo soggetto non ne cambia nessuno, quindi lo zero non dimostra che il lettore l'avrebbe vista. L'elenco e' fissato: se cambia, il test lo dice.
 */
const pairs = (subject: SubjectId, columns: string): string[] => columns.split(' ').map(column => `${subject}|${column}`);

const UNPROVEN_NORMAL = [
    ...pairs('mago', 'accecato affaticato goffo2 impreparato indebolito2 ingombrato prosciugato2 statoTS'),
    ...pairs('chierico', 'accecato affaticato circostanzaAttacco cumuloStato goffo2 impreparato indebolito2 ingombrato oggettoAttacco prono prosciugato2 spuntaCircostanza spuntaStatoConBuff statoAttacco statoDanno statoTS'),
];

export const UNPROVEN: Record<'normale' | 'completa', string[]> = {
    normale: UNPROVEN_NORMAL,
    completa: [
        ...UNPROVEN_NORMAL,
        ...pairs('ladro', 'accecato prosciugato2 stupefatto2'),
        ...pairs('stregone', 'accecato affaticato goffo2 impreparato indebolito2 ingombrato prosciugato2 statoDanno statoTS'),
    ],
};
