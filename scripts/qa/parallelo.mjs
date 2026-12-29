// Giri del QA nel browser in parallelo (qa:lingua-layout: le larghezze; qa:flussi: i percorsi) con l'esito di quando andavano in
// fila: i risultati tornano per indice e le righe di avanzamento escono nell'ordine dei compiti, senza mescolarsi.

/**
 * Esegue `esegui(elemento, log, indice)` su ogni elemento, al massimo `quanti` insieme, presi in ordine. Le righe di `log` del
 * primo compito non ancora chiuso escono subito; quelle degli altri aspettano il loro turno e poi escono in blocco.
 * Errore: non parte altro, si aspettano i compiti già partiti (chiudono i loro browser), si scrivono le righe rimaste e si
 * rilancia il primo errore (chi chiama esce con 1).
 */
export async function inParallelo(elementi, quanti, esegui, scrivi = console.log) {
  const risultati = new Array(elementi.length);
  const inAttesa = elementi.map(() => []);
  const chiusi = elementi.map(() => false);
  const errori = [];
  let primo = 0; // il primo compito non ancora chiuso: è l'unico che scrive subito
  let prossimo = 0;
  const svuota = (i) => { for (const riga of inAttesa[i].splice(0)) scrivi(riga); };
  const avanza = () => {
    while (primo < elementi.length && chiusi[primo]) {
      primo++;
      if (primo < elementi.length) svuota(primo);
    }
  };
  const lavoratore = async () => {
    while (prossimo < elementi.length && !errori.length) {
      const i = prossimo++;
      try {
        risultati[i] = await esegui(elementi[i], (riga) => { if (i === primo) scrivi(riga); else inAttesa[i].push(riga); }, i);
      } catch (e) {
        errori.push(e);
      } finally {
        chiusi[i] = true;
        avanza();
      }
    }
  };
  const lavoratori = Math.max(1, Math.min(quanti, elementi.length));
  await Promise.all(Array.from({ length: lavoratori }, lavoratore));
  if (errori.length) {
    elementi.forEach((_, i) => svuota(i));
    throw errori[0];
  }
  return risultati;
}

/** `--paralleli N`: intero da 1 a `massimo`; senza opzione, `predefinito`. `null` = valore non valido. */
export function leggiParalleli(testo, predefinito, massimo) {
  if (testo === undefined) return predefinito;
  const n = Number(testo);
  return Number.isInteger(n) && n >= 1 && n <= massimo ? n : null;
}
