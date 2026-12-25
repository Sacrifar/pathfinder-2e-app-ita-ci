/**
 * Firestore finto in memoria per le prove della sessione: `gmSession.ts` resta quello vero, di finto c'e' solo il server.
 *
 * Uso, in cima al file di test:
 *   vi.mock('firebase/firestore', async () => (await import('<percorso>/firestoreFintoTestUtils')).moduloFirestore);
 *   vi.mock('firebase/auth', async () => (await import('<percorso>/firestoreFintoTestUtils')).moduloAuth);
 *   vi.mock('<percorso>/firebase', async () => (await import('<percorso>/firestoreFintoTestUtils')).moduloFirebase);
 *
 * Quello che copia dall'SDK (letto in @firebase/firestore, con la cache su disco che usa `services/firebase.ts`):
 * - setDoc, updateDoc, deleteDoc e i batch entrano in una coda per utente, in ordine. Senza rete non falliscono: aspettano, anche dopo una
 *   ricarica della pagina (`rete.ricarica`), ma dopo la ricarica nessuno riceve piu' la risposta. Li respinge solo un rifiuto certo del server.
 * - chi scrive vede subito le proprie scritture in coda; se il server le rifiuta la sua vista torna indietro.
 * - un ascolto si sveglia solo se cambia quello che vede, e sempre DOPO la risposta a chi ha scritto.
 * - runTransaction non entra in quella coda: senza rete fallisce; se il lavoro o le regole falliscono non scrive nulla.
 * - finche' il server non risponde al commit di una transazione, la pagina di quell'utente non fa altro: scritture, letture, ascolti e altre
 *   transazioni aspettano, e le scritture non si vedono nemmeno in locale (provato sull'SDK vero). Una ricarica perde quello che aspettava.
 * - le regole dei doni (firestore.rules, `match /gifts/{id}`) valgono per ogni scrittura; un solo rifiuto annulla tutto il gruppo.
 * Non copia: le regole degli altri documenti, `orderBy` su un campo assente, le transazioni ripetute per scritture concorrenti.
 *
 * Modulo foglia: non importa nulla dell'app.
 */
type Dati = Record<string, unknown>;
type Mappa = Map<string, Dati>;
type Operazione = 'delete' | 'commit' | 'set' | 'update' | 'transazione';
/**
 * `negato`: il server rifiuta (permission-denied), l'unico errore che arriva a chi ha scritto fuori da una transazione.
 * `scrive-e-tace`: il server scrive ma la risposta si perde: la scrittura resta senza risposta, la transazione fallisce.
 * `appeso`: il server non scrive e non risponde finche' la prova non chiama `rete.sblocca()` (per una scrittura basta anche ricaricare la
 *   pagina). Una transazione appesa ferma tutta la pagina di chi l'ha mandata.
 * `appeso-altrove`: come `appeso`, ma la transazione parte da un'altra scheda del browser dello stesso utente. Ogni scheda ha la sua coda:
 *   questa va avanti, e ricaricarla non tocca l'altra.
 * `senza-rete`: la scrittura resta in coda finche' il client non ne tenta un'altra dello stesso tipo, ricarica la pagina o la prova chiama
 *   `rete.sblocca()`; la transazione fallisce e basta. Per togliere la rete a tutto: `rete.stacca()`.
 */
type Guasto = 'negato' | 'scrive-e-tace' | 'appeso' | 'appeso-altrove' | 'senza-rete';
interface Riferimento { tipo: 'doc' | 'col'; percorso: string; id: string }
interface Ascolto { rif: Riferimento; uid: string; visto: string | null; next: (foto: unknown) => void }
interface Scrittura { modo: 'scrivi' | 'unisci' | 'aggiorna' | 'togli'; percorso: string; dati: Dati }
/**
 * `transazioneDi`: una transazione appesa, che non sta nella coda di nessuno; `uid` allora e' solo un'etichetta. `orfana`: la pagina che
 * l'ha mandata e' stata ricaricata. `altrove`: l'ha mandata un'altra scheda.
 */
interface InCoda { op: Operazione; uid: string; transazioneDi?: string; orfana?: boolean; altrove?: boolean; scritture: Scrittura[]; guasto?: Guasto; ferma: boolean; conferma: () => void; respingi: (errore: Error) => void }

const ORA = Symbol('serverTimestamp');
const TOGLI = Symbol('deleteField');

/** Quello che c'e' sul server. */
let documenti: Mappa = new Map();
let coda: InCoda[] = [];
/** Quello che la pagina di un utente ha chiesto mentre una sua transazione aspetta la risposta. */
let inAttesa: { uid: string; riprendi: () => void }[] = [];
/** Chi e' senza rete, con l'ultima copia dei documenti che ha visto. */
let staccati = new Map<string, Mappa>();
let ascolti = new Set<Ascolto>();
let guasti: { op: Operazione; guasto: Guasto }[] = [];
let rifiutati: { op: Operazione; id?: string }[] = [];
const utenti = new Map<string, { uid: string }>();
let orologio = 0;
let progressivo = 0;

const mittente = () => rete.auth.currentUser?.uid ?? '';
const errore = (codice: string) => Object.assign(new Error(codice), { code: codice, name: 'FirebaseError' });

/** Il server come lo vede la prova. */
export const rete = {
    auth: { currentUser: null as { uid: string } | null },
    /** Ogni scrittura che il client ha tentato, riuscita o no. */
    tentativi: [] as { op: Operazione; percorsi: string[]; dati: Dati[] }[],
    /** Una scrittura e' rimasta senza risposta e nessuno rispondera' in tempo: `assesta()` fa scadere l'attesa di 20 secondi dell'app. */
    rispostaPersa: false,
    /** Ascolti gia' avvisati che non hanno ancora ricevuto la foto nuova, e transazioni a cui il server sta per rispondere. */
    avvisiInArrivo: 0,
    azzera() {
        documenti = new Map(); coda = []; inAttesa = []; staccati = new Map(); ascolti = new Set(); guasti = []; rifiutati = [];
        orologio = 0; progressivo = 0;
        rete.auth.currentUser = null;
        rete.tentativi = [];
        rete.rispostaPersa = false;
    },
    /** Chi e' collegato. Un oggetto solo per utente, come in Firebase: un oggetto nuovo farebbe ripartire la coda della sessione. */
    entra(uid: string) {
        if (!utenti.has(uid)) utenti.set(uid, { uid });
        rete.auth.currentUser = utenti.get(uid)!;
    },
    /** Il prossimo `op` fallisce cosi'; piu' chiamate si mettono in fila. */
    guasta(op: Operazione, guasto: Guasto) { guasti.push({ op, guasto }); },
    /**
     * Il server rifiuta ogni `op` sul documento `id` (senza `id`, su tutti) finche' la prova non chiama `rete.accetta()`. Dopo un rifiuto
     * l'ascolto si risveglia e l'app ritenta da sola: con un solo `negato` il secondo tentativo riesce subito.
     */
    rifiuta(op: Operazione, id?: string) { rifiutati.push({ op, id }); },
    accetta() { rifiutati = []; },
    /** Il server risponde alle scritture rimaste ferme. */
    sblocca() { coda.forEach(c => { c.ferma = false; }); new Set(coda.map(c => c.uid)).forEach(spedisci); },
    /** Chi e' collegato adesso perde la rete: le sue scritture aspettano e non vede piu' quelle degli altri. */
    stacca() { staccati.set(mittente(), new Map(documenti)); },
    /** La rete torna: parte la coda, poi si vede quello che hanno fatto gli altri. */
    riattacca() { const uid = mittente(); staccati.delete(uid); avvisa(); spedisci(uid); },
    /**
     * La pagina si ricarica: la coda resta e riparte con una connessione nuova, ma chi aspettava le risposte non c'e' piu'.
     * Una transazione appesa puo' ancora arrivare al server (`sblocca`), senza che nessuno lo sappia, e non ferma la pagina nuova.
     * La memoria dell'app la azzera `riapri()` (`pages/schedaVeraTestUtils.tsx`).
     */
    ricarica() {
        const uid = mittente();
        for (const c of coda) {
            if (c.transazioneDi === uid && !c.altrove) c.orfana = true;
            else if (c.uid === uid) c.ferma = false;
            else continue;
            c.conferma = c.respingi = () => undefined;
        }
        inAttesa = inAttesa.filter(a => a.uid !== uid);
        for (const a of ascolti) if (a.uid === uid) ascolti.delete(a);
        rete.rispostaPersa = false;
        spedisci(uid);
    },
    /** Mette un documento sul server senza passare dalle regole. */
    scrivi(percorso: string, dati: Dati) { applica(documenti, { modo: 'scrivi', percorso, dati }, istante()); avvisa(); },
    leggi: (percorso: string): Dati | undefined => documenti.get(percorso),
    /** Documenti di una raccolta, nell'ordine di creazione. */
    raccolta: (percorso: string) => figli(documenti, percorso),
    /** Le scritture di un tipo, tentate finora. */
    tentativiDi: (op: Operazione) => rete.tentativi.filter(t => t.op === op),
};

function figli(mappa: Mappa, percorso: string): { id: string; dati: Dati }[] {
    const prefisso = `${percorso}/`;
    return [...mappa]
        .filter(([p]) => p.startsWith(prefisso) && !p.slice(prefisso.length).includes('/'))
        .map(([p, dati]) => ({ id: p.slice(prefisso.length), dati }))
        .sort((a, b) => ordine(a.dati) - ordine(b.dati));
}
// Un documento appena scritto e non ancora confermato non ha la data del server: sta in fondo
const ordine = (dati: Dati) => (dati.createdAt === null ? Number.MAX_SAFE_INTEGER : (dati.createdAt as { ordine?: number } | undefined)?.ordine ?? 0);

const istante = () => { const adesso = Date.now(); return { ordine: ++orologio, toMillis: () => adesso }; };
const copia = (valore: unknown) => (typeof (valore as { toMillis?: unknown } | null)?.toMillis === 'function' ? valore : structuredClone(valore));

/** `quando` e' l'ora del server; null finche' la scrittura e' solo nella vista di chi l'ha fatta. */
function applica(mappa: Mappa, { modo, percorso, dati }: Scrittura, quando: ReturnType<typeof istante> | null) {
    if (modo === 'togli') { mappa.delete(percorso); return; }
    if (modo === 'aggiorna' && !mappa.has(percorso)) return;
    const prossimo: Dati = modo === 'scrivi' ? {} : { ...mappa.get(percorso) };
    for (const [chiave, valore] of Object.entries(dati)) {
        if (valore === TOGLI) delete prossimo[chiave];
        else prossimo[chiave] = valore === ORA ? quando : copia(valore);
    }
    mappa.set(percorso, prossimo);
}

/** firestore.rules, `match /gmSessions/{code}/members/{uid}/gifts/{id}`. Gli altri documenti passano sempre. */
function ammessa(uid: string, scrittura: Scrittura): boolean {
    const parti = scrittura.percorso.match(/^gmSessions\/([^/]+)\/members\/([^/]+)\/gifts\/([^/]+)$/);
    if (!parti) return true;
    if (!uid) return false;
    const [, codice, membro, id] = parti;
    const sessione = documenti.get(`gmSessions/${codice}`);
    const gm = sessione?.gmUid === uid;
    const viva = sessione !== undefined && sessione.deleting !== true;
    if (scrittura.modo === 'togli') return uid === membro || (gm && !viva);

    const prima = documenti.get(scrittura.percorso);
    const prova: Mappa = new Map(prima ? [[scrittura.percorso, prima]] : []);
    applica(prova, scrittura, { ordine: 0, toMillis: () => 0 });
    const dopo = prova.get(scrittura.percorso) ?? {};
    const timbri = scrittura.dati.createdAt === ORA && scrittura.dati.updatedAt === ORA;
    if (prima) {
        const cambiate = [...new Set([...Object.keys(prima), ...Object.keys(dopo)])].filter(k => JSON.stringify(prima[k]) !== JSON.stringify(dopo[k]));
        return (prima.fromUid ?? '') === uid && timbri && cambiate.every(k => k === 'createdAt' || k === 'updatedAt');
    }
    const seduto = (chi: string) => documenti.has(`gmSessions/${codice}/members/${chi}`);
    const solo = (...ammesse: string[]) => Object.keys(dopo).every(k => ammesse.includes(k));
    if (!viva || !seduto(membro) || !timbri || dopo.id !== id || typeof dopo.fromName !== 'string') return false;
    if ('copper' in dopo) {
        return (gm || (uid !== membro && seduto(uid))) && /^coin_[A-Za-z0-9-]{8,64}$/.test(id) && dopo.fromUid === uid && dopo.fromName.length <= 80
            && Number.isInteger(dopo.copper) && (dopo.copper as number) > 0 && (dopo.copper as number) <= 100000000
            && solo('id', 'copper', 'fromUid', 'fromName', 'createdAt', 'updatedAt');
    }
    return gm && ('item' in dopo) !== ('effect' in dopo) && solo('id', 'item', 'effect', 'fromName', 'createdAt', 'updatedAt');
}

/** Tutte le scritture o nessuna. */
function sulServer(uid: string, scritture: Scrittura[]) {
    if (!scritture.every(s => ammessa(uid, s))) throw errore('permission-denied');
    if (scritture.some(s => s.modo === 'aggiorna' && !documenti.has(s.percorso))) throw errore('not-found');
    scritture.forEach(s => applica(documenti, s, istante()));
}

/** I documenti come li vede `uid`: quelli del server (gli ultimi visti, se e' senza rete) con le sue scritture in coda. */
function vista(uid: string): Mappa {
    const mappa = new Map(staccati.get(uid) ?? documenti);
    for (const c of coda) if (c.uid === uid) c.scritture.forEach(s => applica(mappa, s, null));
    return mappa;
}

function scatta(r: Riferimento, mappa: Mappa, fromCache: boolean) {
    const documento = (id: string, dati: Dati | undefined) => ({ id, exists: () => dati !== undefined, data: () => dati, metadata: { fromCache, hasPendingWrites: false } });
    if (r.tipo === 'doc') return documento(r.id, mappa.get(r.percorso));
    const docs = figli(mappa, r.percorso).map(({ id, dati }) => documento(id, dati));
    return { docs, empty: docs.length === 0, size: docs.length, forEach: (fn: (d: unknown) => void) => docs.forEach(fn), metadata: { fromCache, hasPendingWrites: false } };
}

/** La pagina di `uid` aspetta la risposta al commit di una sua transazione. */
const occupata = (uid: string) => coda.some(c => c.transazioneDi === uid && !c.orfana && !c.altrove);
async function turno(uid: string) {
    while (occupata(uid)) await new Promise<void>(riprendi => { inAttesa.push({ uid, riprendi }); });
}
function riprendi(uid: string) {
    const pronti = inAttesa.filter(a => a.uid === uid);
    inAttesa = inAttesa.filter(a => a.uid !== uid);
    pronti.forEach(a => a.riprendi());
}

/** Sveglia chi vede qualcosa di cambiato. L'SDK consegna gli ascolti con setTimeout(0), quindi dopo le risposte a chi ha scritto. */
function avvisa() {
    for (const a of ascolti) {
        if (occupata(a.uid)) continue;
        const mappa = vista(a.uid);
        const visto = JSON.stringify(a.rif.tipo === 'doc' ? [mappa.get(a.rif.percorso)] : figli(mappa, a.rif.percorso));
        if (visto === a.visto) continue;
        a.visto = visto;
        const foto = scatta(a.rif, mappa, staccati.has(a.uid));
        rete.avvisiInArrivo++;
        setTimeout(() => { rete.avvisiInArrivo--; if (ascolti.has(a)) a.next(foto); }, 0);
    }
}

/** `rete.rifiuta` vale per questo gruppo. */
const respinta = (op: Operazione, scritture: Scrittura[]) => rifiutati.some(r => r.op === op && scritture.some(s => r.id === undefined || s.percorso.endsWith(`/${r.id}`)));

/** Manda al server la coda di `uid`, in ordine: una scrittura ferma blocca quelle dopo. */
function spedisci(uid: string) {
    queueMicrotask(() => {
        for (;;) {
            const prossima = staccati.has(uid) || occupata(uid) ? undefined : coda.find(c => c.uid === uid);
            if (!prossima || prossima.ferma) return;
            coda = coda.filter(c => c !== prossima);
            const { transazioneDi } = prossima;
            try {
                if (transazioneDi !== undefined && staccati.has(transazioneDi)) throw errore('unavailable');
                if (prossima.guasto === 'negato' || respinta(prossima.op, prossima.scritture)) throw errore('permission-denied');
                sulServer(transazioneDi ?? uid, prossima.scritture);
                if (prossima.guasto !== 'scrive-e-tace') prossima.conferma();
            } catch (e) { prossima.respingi(e as Error); }
            if (transazioneDi !== undefined && !occupata(transazioneDi)) { riprendi(transazioneDi); spedisci(transazioneDi); }
            avvisa();
        }
    });
}

function prendiGuasto(op: Operazione): Guasto | undefined {
    const indice = guasti.findIndex(g => g.op === op);
    return indice < 0 ? undefined : guasti.splice(indice, 1)[0].guasto;
}

/** Una scrittura entra nella coda di chi e' collegato, subito o quando la sua pagina e' libera. */
function invia(op: Operazione, scritture: Scrittura[], uid = mittente()): Promise<void> {
    if (occupata(uid)) return turno(uid).then(() => invia(op, scritture, uid));
    rete.tentativi.push({ op, percorsi: scritture.map(s => s.percorso), dati: scritture.filter(s => s.modo !== 'togli').map(s => s.dati) });
    const guasto = prendiGuasto(op);
    for (const c of coda) if (c.uid === uid && c.op === op && c.guasto === 'senza-rete') c.ferma = false;
    if (guasto === 'senza-rete' || guasto === 'scrive-e-tace' || staccati.has(uid)) rete.rispostaPersa = true;
    return new Promise((conferma, respingi) => {
        coda.push({ op, uid, scritture, guasto, ferma: guasto === 'appeso' || guasto === 'senza-rete', conferma, respingi });
        avvisa();
        spedisci(uid);
    });
}

const rif = (tipo: 'doc' | 'col', parti: string[]): Riferimento => {
    const percorso = parti.join('/');
    return { tipo, percorso, id: percorso.split('/').pop()! };
};
const unisciPercorso = (base: unknown, parti: string[]) => ((base as Partial<Riferimento> | null)?.percorso ? [(base as Riferimento).percorso, ...parti] : parti);
const scrittura = (r: Riferimento, dati: Dati, opzioni?: { merge?: boolean }): Scrittura => ({ modo: opzioni?.merge ? 'unisci' : 'scrivi', percorso: r.percorso, dati });

/** Una lettura singola: senza rete risponde solo con quello che un ascolto tiene gia' nella cache. */
async function leggi(r: Riferimento, dalServer = false) {
    const uid = mittente();
    await turno(uid);
    const staccato = staccati.has(uid);
    const inCache = [...ascolti].some(a => a.uid === uid && (a.rif.percorso === r.percorso || a.rif.percorso === r.percorso.slice(0, r.percorso.lastIndexOf('/'))));
    if (staccato && (dalServer || (r.tipo === 'doc' && !inCache))) throw errore('unavailable');
    return scatta(r, vista(uid), staccato);
}

export const moduloFirestore = {
    doc: (base: unknown, ...parti: string[]) => (parti.length === 0
        ? rif('doc', [(base as Riferimento).percorso, `auto-${++progressivo}`])
        : rif('doc', unisciPercorso(base, parti))),
    collection: (base: unknown, ...parti: string[]) => rif('col', unisciPercorso(base, parti)),
    query: (base: Riferimento) => base,
    orderBy: () => ({}),
    serverTimestamp: () => ORA,
    deleteField: () => TOGLI,
    arrayUnion: (...valori: unknown[]) => valori,
    arrayRemove: () => [],
    FieldPath: class { },
    getDoc: (r: Riferimento) => leggi(r),
    getDocFromServer: (r: Riferimento) => leggi(r, true),
    getDocs: (r: Riferimento) => leggi(r),
    getDocsFromServer: (r: Riferimento) => leggi(r, true),
    // Come in Firestore: (riferimento, next, error) oppure (riferimento, opzioni, next, error)
    onSnapshot(r: Riferimento, ...resto: unknown[]) {
        const next = resto.find((a): a is (foto: unknown) => void => typeof a === 'function')!;
        const ascolto: Ascolto = { rif: r, uid: mittente(), visto: null, next };
        ascolti.add(ascolto);
        avvisa();
        return () => { ascolti.delete(ascolto); };
    },
    setDoc: (r: Riferimento, dati: Dati, opzioni?: { merge?: boolean }) => invia('set', [scrittura(r, dati, opzioni)]),
    updateDoc: (r: Riferimento, dati: Dati) => invia('update', [{ modo: 'aggiorna', percorso: r.percorso, dati }]),
    deleteDoc: (r: Riferimento) => invia('delete', [{ modo: 'togli', percorso: r.percorso, dati: {} }]),
    writeBatch: () => {
        const scritture: Scrittura[] = [];
        return {
            set: (r: Riferimento, dati: Dati, opzioni?: { merge?: boolean }) => { scritture.push(scrittura(r, dati, opzioni)); },
            update: (r: Riferimento, dati: Dati) => { scritture.push({ modo: 'aggiorna', percorso: r.percorso, dati }); },
            delete: (r: Riferimento) => { scritture.push({ modo: 'togli', percorso: r.percorso, dati: {} }); },
            commit: () => invia('commit', scritture),
        };
    },
    runTransaction: async (_db: unknown, lavoro: (t: unknown) => Promise<unknown>) => {
        const uid = mittente();
        await turno(uid);
        const guasto = prendiGuasto('transazione');
        const scritture: Scrittura[] = [];
        const senzaRete = () => { if (guasto === 'senza-rete' || staccati.has(uid)) throw errore('unavailable'); };
        const esito = await lavoro({
            get: async (r: Riferimento) => {
                senzaRete();
                const dono = r.percorso.match(/^gmSessions\/([^/]+)\/members\/([^/]+)\/gifts\//);
                if (dono && (!uid || (uid !== dono[2] && documenti.get(`gmSessions/${dono[1]}`)?.gmUid !== uid))) throw errore('permission-denied');
                return scatta(r, documenti, false);
            },
            set: (r: Riferimento, dati: Dati, opzioni?: { merge?: boolean }) => { scritture.push(scrittura(r, dati, opzioni)); },
            update: (r: Riferimento, dati: Dati) => { scritture.push({ modo: 'aggiorna', percorso: r.percorso, dati }); },
            delete: (r: Riferimento) => { scritture.push({ modo: 'togli', percorso: r.percorso, dati: {} }); },
        });
        await turno(uid);
        // Anche senza rete il client prepara le scritture. Solo la lettura o il commit richiedono il server.
        rete.tentativi.push({ op: 'transazione', percorsi: scritture.map(s => s.percorso), dati: scritture.filter(s => s.modo !== 'togli').map(s => s.dati) });
        senzaRete();
        if (guasto === 'appeso' || guasto === 'appeso-altrove') {
            await new Promise<void>((conferma, respingi) => { coda.push({ op: 'transazione', uid: `transazione di ${uid}`, transazioneDi: uid, altrove: guasto === 'appeso-altrove', scritture, ferma: true, conferma, respingi }); });
            return esito;
        }
        // Il server non risponde mai nello stesso istante: l'app fa in tempo a mostrare l'invio in corso
        rete.avvisiInArrivo++;
        await new Promise(risolvi => setTimeout(risolvi, 0));
        rete.avvisiInArrivo--;
        if (guasto === 'negato' || respinta('transazione', scritture)) throw errore('permission-denied');
        sulServer(uid, scritture);
        avvisa();
        if (guasto === 'scrive-e-tace') throw errore('unavailable');
        return esito;
    },
};

export const moduloAuth = { onAuthStateChanged: () => () => undefined, getAuth: () => rete.auth, GoogleAuthProvider: class { } };
export const moduloFirebase = { app: {}, auth: rete.auth, db: {}, googleProvider: {}, firebaseConfig: {} };
