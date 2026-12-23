# sf2-shuffle-saveerror — `test:shuffle` rosso per `GMMonstersPage.saveError.dom.test.tsx`

## Esito
Causa trovata e corretta nel test. Un solo file cambiato in codice: `src/pages/GMMonstersPage.saveError.dom.test.tsx` (2 righe: spy sull'istanza invece che sul prototipo, più commento). Nessuna asserzione indebolita, nessun file escluso dallo shuffle.

## Causa
Non era stato di modulo (ipotesi 1-3 del brief scartate): diagnostica nel punto rosso → `Storage.prototype.setItem` spiato ma mai chiamato (`spyCalls: []`), mentre la scrittura del mostro in `localStorage` era riuscita; stessi moduli safeStorage (`sameModule: true`), nessuna chiave in `failed`.

Meccanismo: happy-dom (`node_modules/happy-dom/lib/storage/Storage.js` + `utilities/ClassMethodBinder.js`) al primo accesso a un metodo di `localStorage` lo lega come proprietà propria dell'istanza (`Object.defineProperty(target, name, bind(target))`) e lo mette in cache. Con `isolate:false` il `localStorage` è unico nel worker. Se un file precedente ha già chiamato `localStorage.setItem` (qui `SpellsPanel.spellshapeCasts.dom.test.tsx`: `localStorage.setItem('pf2e-language','en')`), il metodo vero resta legato all'istanza e `vi.spyOn(Storage.prototype,'setItem')` non lo intercetta più: la scrittura riesce, nessun errore di quota, nessun avviso. Da solo il file passa perché il primo accesso a `setItem` avviene dopo lo spy.

## Bisezione
Log del seme 1 (ordine di esecuzione) → config temporanea con `sequence.sequencer` che segue una lista (non committata) → 30 predecessori rossi → 15+15 entrambi rossi → coppie (predecessore, target): colpevole `SpellsPanel.spellshapeCasts.dom.test.tsx`.

## Tentativo scartato
Prima ipotesi (copia doppia di safeStorage dopo `vi.resetModules()`) con `vi.resetModules()` nel test: il seme 1 restava rosso, e `src/utils/testResetModulesScan.test.ts` vieta quel reset nei file con mock UI. Annullato.

## Correzione
`vi.spyOn(localStorage, 'setItem')` (istanza; `vi.restoreAllMocks()` già presente in `afterEach`). Controllato che altri test non spiino `Storage.prototype.setItem` (nessuno).

## Verifiche
- `npm run test:shuffle` (corsa unica, 3 semi): seme 1 OK 1068/1068 (788 s), seme 42 OK (747 s), seme 1234 OK (802 s) → VERDE 3/3.
- Suite normale con 3 fork: 1068 file, 17776 test passati (15 skipped).
- `tsc -b`: 0 errori. eslint: 0 problemi. `check:delegato --base lavoro/seguiti-finali-2 --allow …`: ESITO VERDE.

## Lezione nuova
docs/lezioni/test-tipi-lint.md — «Spy su localStorage in happy-dom».

## Candidato hook
`python - <<EOF` che riscrive un file del repo → usare Edit/Write (avviso W4; l'ho ricevuto e usato due volte per file di test temporanei prima di passare a Edit/Write).

## Advisor
Consultato prima della consegna: ha bloccato la prima patch (`vi.resetModules()`), perché la causa non era dimostrata e non c'era un rosso riprodotto; ha indicato bisezione con ordine forzato, controllo dello spy e verifica finale con una corsa unica a 3 semi. Seguito.
