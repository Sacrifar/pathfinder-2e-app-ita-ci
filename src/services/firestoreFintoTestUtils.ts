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
 * - le regole di firestore.rules per `users` e `gmSessions` valgono per ogni scrittura e lettura; un solo rifiuto annulla tutto il gruppo.
 *   Un ascolto che perde il permesso riceve l'errore e finisce li'.
 * - l'accesso: `onAuthStateChanged` avvisa solo se cambia l'utente, anche quando il cambio arriva da un'altra scheda (`rete.accede`, `rete.esce`).
 * Non copia: le regole di `shares`, `orderBy` su un campo assente, le transazioni ripetute per scritture concorrenti.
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
/** `conStato`: `includeMetadataChanges`, si sveglia anche quando cambia solo «viene dalla cache» o «scrittura in attesa». */
interface Ascolto { rif: Riferimento; uid: string; visto: string | null; conStato: boolean; negato?: boolean; next: (foto: unknown) => void; errore?: (e: Error) => void }
/** `campi`: updateDoc con i `FieldPath`, che cambiano un campo dentro una mappa. */
interface Scrittura { modo: 'scrivi' | 'unisci' | 'aggiorna' | 'togli'; percorso: string; dati: Dati; campi?: [string[], unknown][] }
/**
 * `transazioneDi`: una transazione appesa, che non sta nella coda di nessuno; `uid` allora e' solo un'etichetta. `orfana`: la pagina che
 * l'ha mandata e' stata ricaricata. `altrove`: l'ha mandata un'altra scheda.
 */
interface InCoda { op: Operazione; uid: string; transazioneDi?: string; orfana?: boolean; altrove?: boolean; scritture: Scrittura[]; guasto?: Guasto; ferma: boolean; conferma: () => void; respingi: (errore: Error) => void }
interface Utente { uid: string; displayName: string }

const ORA = Symbol('serverTimestamp');
const TOGLI = Symbol('deleteField');
class CambioElenco { constructor(readonly aggiunge: boolean, readonly valori: unknown[]) { } }
class CampoFinto { readonly parti: string[]; constructor(...parti: string[]) { this.parti = parti; } }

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
/** Chi aspetta con `waitForPendingWrites` che il server risponda alle scritture gia' in coda. */
let attendonoCoda: { voci: Set<InCoda>; risolvi: () => void }[] = [];
const utenti = new Map<string, Utente>();
/** `onAuthStateChanged`: restano anche dopo `azzera`, perche' l'app ne registra uno solo quando carica il modulo. */
const osservatori = new Set<(utente: Utente | null) => void>();
let orologio = 0;
let progressivo = 0;

const mittente = () => rete.auth.currentUser?.uid ?? '';
const errore = (codice: string) => Object.assign(new Error(codice), { code: codice, name: 'FirebaseError' });

/** Il server come lo vede la prova. */
export const rete = {
    oraServer: () => Date.now(),
    auth: { currentUser: null as Utente | null },
    /** Chi sceglie l'utente nella finestra di Google; null: la chiude. */
    sceltaGoogle: null as string | null,
    /** Ogni scrittura che il client ha tentato, riuscita o no. */
    tentativi: [] as { op: Operazione; percorsi: string[]; dati: Dati[] }[],
    /** Una scrittura e' rimasta senza risposta e nessuno rispondera' in tempo: `assesta()` fa scadere l'attesa di 20 secondi dell'app. */
    rispostaPersa: false,
    /** Ascolti gia' avvisati che non hanno ancora ricevuto la foto nuova, e transazioni a cui il server sta per rispondere. */
    avvisiInArrivo: 0,
    azzera() {
        rete.oraServer = () => Date.now();
        documenti = new Map(); coda = []; inAttesa = []; staccati = new Map(); ascolti = new Set(); guasti = []; rifiutati = []; attendonoCoda = [];
        orologio = 0; progressivo = 0;
        rete.auth.currentUser = null;
        rete.sceltaGoogle = null;
        rete.tentativi = [];
        rete.rispostaPersa = false;
    },
    /** Chi e' collegato. Un oggetto solo per utente, come in Firebase: un oggetto nuovo farebbe ripartire la coda della sessione. */
    entra(uid: string) {
        if (!utenti.has(uid)) utenti.set(uid, { uid, displayName: uid });
        rete.auth.currentUser = utenti.get(uid)!;
    },
    /** Come `entra`, ma Firebase lo dice all'app: accesso da qui o da un'altra scheda, anche direttamente da un account a un altro. */
    accede(uid: string) { cambiaUtente(() => rete.entra(uid)); },
    /** L'utente esce, da qui o da un'altra scheda. */
    esce() { cambiaUtente(() => { rete.auth.currentUser = null; }); },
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
    stacca() { staccati.set(mittente(), new Map(documenti)); avvisa(); },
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
    togli(percorso: string) { documenti.delete(percorso); avvisa(); },
    /** Il documento non c'e' piu', ma nessun ascolto lo sa ancora: se ne accorge il prossimo cambiamento. */
    togliInSilenzio(percorso: string) { documenti.delete(percorso); },
    leggi: (percorso: string): Dati | undefined => documenti.get(percorso),
    /** Documenti di una raccolta, nell'ordine di creazione. */
    raccolta: (percorso: string) => figli(documenti, percorso),
    /** Le scritture di un tipo, tentate finora. */
    tentativiDi: (op: Operazione) => rete.tentativi.filter(t => t.op === op),
};

/** Le credenziali della pagina cambiano: gli ascolti aperti passano a quelle nuove, e chi segue l'utente lo viene a sapere subito dopo. */
function cambiaUtente(cambia: () => void) {
    const prima = mittente();
    cambia();
    const utente = rete.auth.currentUser;
    if (prima === mittente()) return;
    for (const a of ascolti) if (a.uid === prima) a.uid = mittente();
    queueMicrotask(() => { for (const avvisaOsservatore of [...osservatori]) avvisaOsservatore(utente); });
    avvisa();
}

function figli(mappa: Mappa, percorso: string): { id: string; dati: Dati }[] {
    const prefisso = `${percorso}/`;
    return [...mappa]
        .filter(([p]) => p.startsWith(prefisso) && !p.slice(prefisso.length).includes('/'))
        .map(([p, dati]) => ({ id: p.slice(prefisso.length), dati }))
        .sort((a, b) => ordine(a.dati) - ordine(b.dati));
}
// Un documento appena scritto e non ancora confermato non ha la data del server: sta in fondo
const ordine = (dati: Dati) => (dati.createdAt === null ? Number.MAX_SAFE_INTEGER : (dati.createdAt as { ordine?: number } | undefined)?.ordine ?? 0);

const istante = () => { const adesso = rete.oraServer(); return { ordine: ++orologio, toMillis: () => adesso }; };
const copia = (valore: unknown) => (typeof (valore as { toMillis?: unknown } | null)?.toMillis === 'function' ? valore : structuredClone(valore));

/** `quando` e' l'ora del server; null finche' la scrittura e' solo nella vista di chi l'ha fatta. */
function applica(mappa: Mappa, { modo, percorso, dati, campi = [] }: Scrittura, quando: ReturnType<typeof istante> | null) {
    if (modo === 'togli') { mappa.delete(percorso); return; }
    if (modo === 'aggiorna' && !mappa.has(percorso)) return;
    const prossimo: Dati = modo === 'scrivi' ? {} : { ...mappa.get(percorso) };
    const metti = (dove: Dati, chiave: string, valore: unknown) => {
        if (valore === TOGLI) delete dove[chiave];
        else if (valore instanceof CambioElenco) {
            const prima = (Array.isArray(dove[chiave]) ? dove[chiave] : []) as unknown[];
            dove[chiave] = valore.aggiunge ? [...prima, ...valore.valori.filter(v => !prima.includes(v))] : prima.filter(v => !valore.valori.includes(v));
        } else dove[chiave] = valore === ORA ? quando : copia(valore);
    };
    for (const [chiave, valore] of Object.entries(dati)) metti(prossimo, chiave, valore);
    for (const [parti, valore] of campi) {
        let dove = prossimo;
        for (const parte of parti.slice(0, -1)) dove = dove[parte] = { ...(dove[parte] as Dati | undefined) };
        metti(dove, parti.at(-1)!, valore);
    }
    mappa.set(percorso, prossimo);
}

const eGm = (uid: string, codice: string) => uid !== '' && documenti.get(`gmSessions/${codice}`)?.gmUid === uid;
const seduto = (uid: string, codice: string) => documenti.has(`gmSessions/${codice}/members/${uid}`);
const alTavolo = (uid: string, codice: string) => uid !== '' && (eGm(uid, codice) || seduto(uid, codice));

/** firestore.rules, le letture: di un documento o di una raccolta intera. */
function leggibile(uid: string, percorso: string): boolean {
    const [radice, codice, sotto, id, doni] = percorso.split('/');
    if (uid === '') return false;
    if (radice === 'users') return codice === uid;
    if (radice !== 'gmSessions') return true;
    // Un codice esatto si', l'elenco delle sessioni no
    if (!sotto) return codice !== undefined;
    if (sotto === 'members') return id === uid || (doni ? eGm(uid, codice) : alTavolo(uid, codice));
    if (sotto === 'rolls' || sotto === 'order' || sotto === 'decks') return alTavolo(uid, codice);
    return (sotto === 'rollSecrets' || sotto === 'gmState' || sotto === 'gmRolls') && eGm(uid, codice);
}

const eMappa = (v: unknown): v is Dati => typeof v === 'object' && v !== null && !Array.isArray(v);
const elencoFinoA = (v: unknown, massimo: number) => v === undefined || (Array.isArray(v) && v.length <= massimo);

/** firestore.rules, le scritture: `users/{uid}/**` e tutto quello che sta sotto `gmSessions`. */
function ammessa(uid: string, scrittura: Scrittura): boolean {
    const [radice, codice, sotto, id, , dono] = scrittura.percorso.split('/');
    if (uid === '') return false;
    if (radice === 'users') return codice === uid;
    if (radice !== 'gmSessions') return true;
    const sessione = documenti.get(`gmSessions/${codice}`);
    const gm = eGm(uid, codice);
    const membro = alTavolo(uid, codice);
    const viva = sessione !== undefined && sessione.deleting !== true;
    const prima = documenti.get(scrittura.percorso);

    if (scrittura.modo === 'togli') {
        if (dono) return uid === id || (gm && !viva);
        return gm && (sotto !== 'order' && sotto !== 'decks' || !viva);
    }

    // `updateDoc` su un documento che manca: le regole guardano i campi mandati, poi il server risponde not-found
    const prova: Mappa = new Map(prima ? [[scrittura.percorso, prima]] : []);
    applica(prova, scrittura.modo === 'aggiorna' ? { ...scrittura, modo: 'unisci' } : scrittura, { ordine: 0, toMillis: () => 0 });
    const dopo = prova.get(scrittura.percorso)!;
    const aggiornato = scrittura.dati.updatedAt === ORA;
    const timbri = scrittura.dati.createdAt === ORA && aggiornato;
    const solo = (...ammesse: string[]) => Object.keys(dopo).every(k => ammesse.includes(k));
    const cambiano = (...ammesse: string[]) => [...new Set([...Object.keys(prima!), ...Object.keys(dopo)])]
        .every(k => ammesse.includes(k) || JSON.stringify(prima![k]) === JSON.stringify(dopo[k]));

    if (!sotto) {
        if (!prima) return /^[A-F0-9]{8}$/.test(codice) && timbri && (dopo.gmUid === uid || (dopo.gmUid === '' && dopo.gmless === true));
        if (!aggiornato || dopo.gmUid !== prima.gmUid) return false;
        if (gm) return viva && (!('createdAt' in prima) || JSON.stringify(dopo.createdAt) === JSON.stringify(prima.createdAt));
        return prima.gmUid === '' && prima.gmless === true && membro
            && cambiano('monsters', 'currentTurn', 'round', 'secretRollIds', 'manualPlayerInitiatives', 'initiativeClearedAt', 'updatedAt');
    }
    if (dono) {
        if (prima) return (prima.fromUid ?? '') === uid && timbri && cambiano('createdAt', 'updatedAt');
        if (!viva || !seduto(id, codice) || !timbri || dopo.id !== dono || typeof dopo.fromName !== 'string') return false;
        if ('copper' in dopo) {
            return (gm || (uid !== id && seduto(uid, codice))) && /^coin_[A-Za-z0-9-]{8,64}$/.test(dono) && dopo.fromUid === uid && dopo.fromName.length <= 80
                && Number.isInteger(dopo.copper) && (dopo.copper as number) > 0 && (dopo.copper as number) <= 100000000
                && solo('id', 'copper', 'fromUid', 'fromName', 'createdAt', 'updatedAt');
        }
        return gm && ('item' in dopo) !== ('effect' in dopo) && solo('id', 'item', 'effect', 'fromName', 'createdAt', 'updatedAt');
    }
    const mio = dopo.uid === uid && (!prima || prima.uid === uid);
    const delTiro = dopo.id === id && (prima ? aggiornato : viva && timbri);
    switch (sotto) {
        case 'members':
            return id === uid && dopo.uid === uid && (prima ? aggiornato : timbri && viva && !gm)
                && elencoFinoA(dopo.offers, 16) && elencoFinoA(dopo.dcNotes, 12) && [dopo.skillDCs, dopo.skillDCsNoArmor].every(v => v === undefined || eMappa(v))
                && (dopo.perceptionDC === undefined || typeof dopo.perceptionDC === 'number');
        case 'rolls': return membro && mio && delTiro && dopo.visibility === 'public' && (dopo.kind === 'roll' || dopo.kind === 'initiative');
        case 'rollSecrets': return membro && mio && delTiro && typeof dopo.initiativeSkill === 'string';
        case 'gmRolls': return gm && dopo.uid === uid && delTiro && dopo.visibility === 'gm';
        case 'gmState': return gm && viva && aggiornato && ((id === 'monsterSkills' && eMappa(dopo.skills))
            || (id === 'monsterStats' && solo('stats', 'updatedAt') && eMappa(dopo.stats))
            || (id === 'notes' && solo('text', 'updatedAt') && typeof dopo.text === 'string' && dopo.text.length <= 20000));
        case 'order': return membro && viva && aggiornato && id === 'manual' && solo('ids', 'updatedAt') && Array.isArray(dopo.ids);
        case 'decks': {
            const passo = (nome: 'hit' | 'fumble') => {
                const nuove = dopo[nome] as unknown[], vecchie = prima?.[nome] as unknown[] | undefined;
                if (!Array.isArray(nuove) || nuove.length <= 1) return Array.isArray(nuove);
                return !!vecchie && nuove.length <= 53 && (JSON.stringify(nuove) === JSON.stringify(vecchie) || (nuove.length === vecchie.length + 1 && vecchie.every(n => nuove.includes(n))));
            };
            return membro && viva && aggiornato && id === 'critical' && solo('hit', 'fumble', 'updatedAt') && passo('hit') && passo('fumble');
        }
        default: return false;
    }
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

/** `uid` ha una scrittura senza risposta su questo documento, o in questa raccolta. */
const inSospeso = (uid: string, r: Riferimento) => coda.some(c => c.uid === uid
    && c.scritture.some(s => s.percorso === r.percorso || (r.tipo === 'col' && s.percorso.slice(0, s.percorso.lastIndexOf('/')) === r.percorso)));

/** `uid` manca nelle transazioni, che leggono sempre dal server. */
function scatta(r: Riferimento, mappa: Mappa, fromCache: boolean, uid?: string) {
    const stato = (dove: Riferimento) => ({ fromCache, hasPendingWrites: uid !== undefined && inSospeso(uid, dove) });
    const documento = (ref: Riferimento, dati: Dati | undefined) => ({ id: ref.id, ref, exists: () => dati !== undefined, data: () => dati, metadata: stato(ref) });
    if (r.tipo === 'doc') return documento(r, mappa.get(r.percorso));
    const docs = figli(mappa, r.percorso).map(({ id, dati }) => documento({ tipo: 'doc', percorso: `${r.percorso}/${id}`, id }, dati));
    return { docs, empty: docs.length === 0, size: docs.length, forEach: (fn: (d: unknown) => void) => docs.forEach(fn), metadata: stato(r) };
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
        if (a.negato || occupata(a.uid)) continue;
        const staccato = staccati.has(a.uid);
        if (!staccato && !leggibile(a.uid, a.rif.percorso)) {
            a.negato = true;
            rete.avvisiInArrivo++;
            setTimeout(() => { rete.avvisiInArrivo--; if (ascolti.delete(a)) a.errore?.(errore('permission-denied')); }, 0);
            continue;
        }
        const mappa = vista(a.uid);
        const contenuto = a.rif.tipo === 'doc' ? [mappa.get(a.rif.percorso)] : figli(mappa, a.rif.percorso);
        const visto = JSON.stringify(a.conStato ? [contenuto, staccato, inSospeso(a.uid, a.rif)] : contenuto);
        if (visto === a.visto) continue;
        a.visto = visto;
        const foto = scatta(a.rif, mappa, staccato, a.uid);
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
            if (prossima.guasto !== 'scrive-e-tace') {
                for (const a of attendonoCoda) if (a.voci.delete(prossima) && a.voci.size === 0) a.risolvi();
                attendonoCoda = attendonoCoda.filter(a => a.voci.size > 0);
            }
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
/** L'SDK controlla i valori prima di accodare, anche senza rete e prima del commit di un gruppo. */
function valida(valore: unknown, inElenco = false): void {
    if (valore === undefined || (inElenco && Array.isArray(valore))) {
        const motivo = valore === undefined ? 'Unsupported field value: undefined' : 'Nested arrays are not supported';
        throw Object.assign(errore('invalid-argument'), { message: motivo });
    }
    if (valore instanceof CambioElenco) valida(valore.valori);
    else if (Array.isArray(valore)) {
        for (const voce of valore) valida(voce, true);
    } else if (eMappa(valore)) {
        for (const voce of Object.values(valore)) valida(voce);
    }
}

function scrittura(r: Riferimento, dati: Dati, opzioni?: { merge?: boolean }): Scrittura {
    valida(dati);
    return { modo: opzioni?.merge ? 'unisci' : 'scrivi', percorso: r.percorso, dati };
}

/** Una lettura singola: senza rete risponde solo con quello che un ascolto tiene gia' nella cache. */
async function leggi(r: Riferimento, dalServer = false) {
    const uid = mittente();
    await turno(uid);
    const staccato = staccati.has(uid);
    const inCache = [...ascolti].some(a => a.uid === uid && (a.rif.percorso === r.percorso || a.rif.percorso === r.percorso.slice(0, r.percorso.lastIndexOf('/'))));
    if (staccato && (dalServer || (r.tipo === 'doc' && !inCache))) throw errore('unavailable');
    if (!staccato && !leggibile(uid, r.percorso)) throw errore('permission-denied');
    return scatta(r, vista(uid), staccato, uid);
}

/** updateDoc: un oggetto di campi, oppure campo, valore, campo, valore... con stringhe o `FieldPath`. */
function modifica(r: Riferimento, primo: Dati | CampoFinto | string, resto: unknown[]): Scrittura {
    if (!(primo instanceof CampoFinto) && typeof primo !== 'string') {
        valida(primo);
        return { modo: 'aggiorna', percorso: r.percorso, dati: primo };
    }
    const dati: Dati = {};
    const campi: [string[], unknown][] = [];
    const tutti = [primo, ...resto];
    for (let i = 0; i < tutti.length; i += 2) {
        const campo = tutti[i] as CampoFinto | string;
        valida(tutti[i + 1]);
        if (campo instanceof CampoFinto) campi.push([campo.parti, tutti[i + 1]]);
        else dati[campo] = tutti[i + 1];
    }
    return { modo: 'aggiorna', percorso: r.percorso, dati, campi };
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
    arrayUnion: (...valori: unknown[]) => new CambioElenco(true, valori),
    arrayRemove: (...valori: unknown[]) => new CambioElenco(false, valori),
    FieldPath: CampoFinto,
    waitForPendingWrites: () => new Promise<void>(risolvi => {
        const voci = new Set(coda.filter(c => c.uid === mittente()));
        if (voci.size === 0) risolvi(); else attendonoCoda.push({ voci, risolvi });
    }),
    getDoc: (r: Riferimento) => leggi(r),
    getDocFromServer: (r: Riferimento) => leggi(r, true),
    getDocs: (r: Riferimento) => leggi(r),
    getDocsFromServer: (r: Riferimento) => leggi(r, true),
    // Come in Firestore: (riferimento, next, error) oppure (riferimento, opzioni, next, error)
    onSnapshot(r: Riferimento, ...resto: unknown[]) {
        const [next, errore] = resto.filter(a => typeof a === 'function') as [(foto: unknown) => void, ((e: Error) => void)?];
        const conStato = (resto[0] as { includeMetadataChanges?: boolean }).includeMetadataChanges === true;
        const ascolto: Ascolto = { rif: r, uid: mittente(), visto: null, conStato, next, errore };
        ascolti.add(ascolto);
        avvisa();
        return () => { ascolti.delete(ascolto); };
    },
    setDoc: (r: Riferimento, dati: Dati, opzioni?: { merge?: boolean }) => invia('set', [scrittura(r, dati, opzioni)]),
    updateDoc: (r: Riferimento, dati: Dati | CampoFinto | string, ...resto: unknown[]) => invia('update', [modifica(r, dati, resto)]),
    deleteDoc: (r: Riferimento) => invia('delete', [{ modo: 'togli', percorso: r.percorso, dati: {} }]),
    writeBatch: () => {
        const scritture: Scrittura[] = [];
        return {
            set: (r: Riferimento, dati: Dati, opzioni?: { merge?: boolean }) => { scritture.push(scrittura(r, dati, opzioni)); },
            update: (r: Riferimento, dati: Dati | CampoFinto | string, ...resto: unknown[]) => { scritture.push(modifica(r, dati, resto)); },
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
                if (!leggibile(uid, r.percorso)) throw errore('permission-denied');
                return scatta(r, documenti, false);
            },
            set: (r: Riferimento, dati: Dati, opzioni?: { merge?: boolean }) => { scritture.push(scrittura(r, dati, opzioni)); },
            update: (r: Riferimento, dati: Dati | CampoFinto | string, ...resto: unknown[]) => { scritture.push(modifica(r, dati, resto)); },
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

export const moduloAuth = {
    getAuth: () => rete.auth,
    GoogleAuthProvider: class { },
    /** Come in Firebase: la prima risposta arriva da sola, dopo l'abbonamento. */
    onAuthStateChanged(_auth: unknown, osserva: (utente: Utente | null) => void) {
        osservatori.add(osserva);
        queueMicrotask(() => { if (osservatori.has(osserva)) osserva(rete.auth.currentUser); });
        return () => { osservatori.delete(osserva); };
    },
    async signInWithPopup() {
        await new Promise(risolvi => setTimeout(risolvi, 0));
        if (rete.sceltaGoogle === null) throw errore('auth/popup-closed-by-user');
        rete.accede(rete.sceltaGoogle);
        return { user: rete.auth.currentUser! };
    },
    async signOut() {
        await Promise.resolve();
        rete.esce();
    },
};
export const moduloFirebase = { app: {}, auth: rete.auth, db: {}, googleProvider: {}, firebaseConfig: {} };
