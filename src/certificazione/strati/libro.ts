/** Player Core pp. 195, 198. Il giocatore sceglie dal menu della scuola e dell'eventuale ramo.
 * Le scelte libere possono appartenere allo stesso menu. Il conteggio totale si controlla a parte. */
export function verificaLibro(corso: string[][], ramo: string[][], livello: number,
    libro: { nome: string; rank: number; source: string }[], preparati: string[]) {
    const esiti: Record<string, boolean> = {};
    const scelti = libro.filter(x => x.source === 'curriculum');
    const offerta = (r: number) => new Set([...(corso[r] ?? []), ...(ramo[r] ?? [])]);
    const massimo = corso.length ? Math.min(9, Math.ceil(livello / 2)) : -1;
    esiti.rango = scelti.every(x => x.rank >= 0 && x.rank <= massimo);
    for (let r = 0; r <= massimo; r++) {
        const nomi = scelti.filter(x => x.rank === r).map(x => x.nome);
        const numero = r === 1 ? 2 : 1;
        const ammessi = offerta(r);
        esiti['curriculum/' + r] = nomi.length === numero && new Set(nomi).size === numero && nomi.every(x => ammessi.has(x));
    }
    const noti = new Set(libro.filter(x => !x.rank).map(x => x.nome));
    esiti.preparati = new Set(preparati).size === preparati.length && preparati.every(x => noti.has(x));
    if (corso.length) esiti.vincolato = preparati.some(x => offerta(0).has(x));
    return esiti;
}
