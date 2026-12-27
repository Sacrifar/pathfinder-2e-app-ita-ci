# Creature L0b: testi delle creature a richiesta, file a cartelle, guardie

## Esito

Fatto in codice, in attesa di CI e QA sulla build vera (vedi «Non verificato»). I testi delle creature (capacità, descrizioni) escono dal gate di avvio in italiano e si caricano **a richiesta** e **a riposo**; i file spediti sono compressi («impronta → italiano», niente inglese); cartelle e test leggono i file con un glob (un file nuovo entra da solo); ci sono le guardie delle descrizioni, il marcatore «resta in originale» e lo script che prepara il file di un lotto di descrizioni. Nessuna traduzione nuova, nessun nome nuovo in uso. Decisione sulle capacità nel registro: **restano come salvate (inglese)**, vedi «Decisioni».

## File e comportamento

**Caricamento a richiesta** ([summonTexts.ts](../../src/utils/summonTexts.ts), [useCreatureTexts.ts](../../src/hooks/useCreatureTexts.ts))
- Due tempi: `loadSummonNames()` (i soli `names`, resta nel gate perché servono subito e in modo sincrono, anche a chi **scrive** etichette) e `loadSummonTexts()` (nomi + testi + descrizioni, idempotente, ritentabile dopo un errore). `loadContentTranslations` chiama solo il primo.
- `useCreatureTexts()` avvia il caricamento in italiano (e al ritorno della rete) e rifà il disegno quando arriva (`useSyncExternalStore` su un numero di versione). È chiamato da `GMMonsterStatBlock`, `GMCreatureBrowser`, `SummonCard`, `SummonPickerContent`, `SummonPreviewStatBlock`, `GMMonstersPage`: le copie di visualizzazione non sono memoizzate, quindi la versione basta a farle rifare.
- A riposo dopo l'avvio in italiano: `preloadCreatureTextsAtIdle()` da `bootstrap.tsx` (`requestIdleCallback`, 10 s di tetto; altrimenti 3 s): i testi restano in memoria e nella cache del service worker per il tavolo senza rete. In inglese non si carica nulla.
- Cambio lingua a runtime EN→IT: il ricaricamento della pagina c'è solo se i contenuti italiani non erano già caricati o i salvataggi lo permettono (`useLanguage`); negli altri casi la lingua cambia senza ricaricare e i testi li porta `useCreatureTexts` (parte con `language === 'it'`). Il precaricamento a riposo parte solo da `bootstrap`, quindi dopo un cambio senza ricarica i testi arrivano a richiesta.
- La lingua del precaricamento è quella del provider (`resolveInitialLanguage`, che per un utente nuovo con browser italiano salva la chiave), non una lettura diretta di `pf2e-language`.

**Formato spedito** ([creatureTextKey.ts](../../src/utils/creatureTextKey.ts), [creature-texts-compact.ts](../../vite-plugins/creature-texts-compact.ts))
- La chiave diventa un'**impronta** (cyrb53, 53 bit, base 36) del testo inglese normalizzato; la stessa funzione serve app, plugin e script. Il plugin di Vite produce, per ogni sorgente `.it.json`, `?compact` (`{ texts: { impronta: italiano } }`) o `?names` (`{ nome: italiano }`): niente `en`, `name`, `creatures`, né voci non tradotte. Il plugin lancia se due testi diversi dello stesso file collidono; `creatureTextKey.test.ts` controlla che non collida nessun testo di nessun file.
- Misura sui lotti di oggi (test `summonTexts.caricamento`): il file spedito pesa meno del 70 % del sorgente (la stima del piano per la tranche 1: da ~4 MB a circa 2-2,5 MB). I sorgenti con `en` restano per chi traduce, test e script.
- Il loader accetta **anche il sorgente intero** (un config di test senza il plugin darebbe `entries` con `en`): ogni config di vitest carica il plugin, ma una dimenticanza non rompe nulla.
- Il suffisso `.js` dell'id virtuale evita che il plugin JSON di Vite riprenda il codice generato (errore visto al primo giro).

**Chunk e cache** ([vite.config.ts](../../vite.config.ts), `creatureChunkName`)
- Nomi che finiscono per `.it` (le regole del service worker li riconoscono da `.it-<hash>.js`: fuori dal precache, cache `pf2e-it-translations`): `creature-names.it`, `creature-texts-base.it` (evocati + bestiario), `creature-mc-0..2.it` (15 lotti T a gruppi di 5), `creature-extra-0.it`, `creature-descriptions-0..4.it` (23 lotti D a gruppi di 5). La regola sta **prima** di quella che ignora i percorsi con «bestiary».
- `maxEntries` della cache `pf2e-it-translations`: **24 → 48** (i `.it` esistenti sono ~20 più al massimo 11 nuovi). Il nome del chunk lo prova `creatureChunks.test.ts`.

**Cartelle a glob, niente elenchi a mano** ([creatureTextLoaders.ts](../../src/utils/creatureTextLoaders.ts), [creatureTextSources.ts](../../src/utils/creatureTextSources.ts))
- App: `creatures-*-texts/*.it.json` e `creatures-descriptions/*.it.json` (import dinamici, solo da `summonTexts.ts`). Test e guardie: gli stessi percorsi via `creatureTextSources.ts`. Cambiati: i due test delle chiavi orfane, `creatureTextEffettiIt.test`, l'esenzione di `en/name/creatures/id` in `glossarioLib.ts`, `inventario-copertura.mjs`, `extract-bestiary-texts.mjs` (`BATCHES` = i lotti presenti; i testi già in **ogni** altra cartella non si ripetono).
- Resta fuori dal giro (non toccato): `extract-summon-texts.mjs` e `merge-bestiary-names.mjs` (lavorano sui loro lotti fissi, già chiusi).

**Guardie e marcatore** 
- [creatureTextGuards.ts](../../src/utils/creatureTextGuards.ts) + `.test`: niente `ft/feet/foot/«4-foot»/pound/lb/piedi/libbre/miglia` nell'italiano (anche in capacità); misure in piedi, libbre e miglia dell'originale convertite (metri, chili, chilometri); niente resti di annotazioni o HTML; stessi dadi; nessuna copia dall'inglese; nessuna descrizione in due file. Su tutti i lotti di oggi (1.779 voci tradotte): **1 caso preesistente**, tenuto con tetto nel test: «Mindfog Aura» (bestiario, lotto 1) omette «20 feet» (6 m). Va corretto nel lotto (segnalato sotto).
- [creatures-original.json](../../src/data/i18n/creatures-original.json) + [creatureOriginal.ts](../../src/utils/creatureOriginal.ts): elenchi `names`, `strikes`, `traits`, **vuoti** (si riempiono solo dopo l'approvazione dell'utente, in N1…). L'audit (`costruisciLessico`) li mette tra le voci senza resa diversa; il test impedisce che una voce abbia anche una resa diversa.
- [creatureDescriptions.orphans.test.ts](../../src/utils/creatureDescriptions.orphans.test.ts) (suite isolata): ogni descrizione tradotta esiste ancora nei dati; id e nome della voce combaciano con l'indice. (Senza file di descrizioni non scansiona nulla: si accende con D1.)
- [creatureNames.unique.test.ts](../../src/utils/creatureNames.unique.test.ts): nessun nome italiano dato a due nomi inglesi diversi nella tabella dei nomi, salvo casi scritti con la ragione (oggi nessun doppione, elenco dei permessi vuoto).
- Marcatore provato sull'audit: `src/audit/testoItOriginale.audit.test.ts` (elenco finto): un nome marcato non dà `inglese`, lo stesso nome non marcato sì. `senzaResa` è letta dalla regola `inglese` di `scanText` («un nome proprio da solo non è una frase in inglese»).
- **Rinviata**: la copertura a cricchetto per insieme (piano, punto 6): non c'è ancora nessuna traduzione di tranche 1 da misurare; si aggiunge con N1/T1, quando c'è un conteggio di partenza.
- Controllo sul markup: le descrizioni estratte (8 creature provate) sono testo semplice, senza HTML né annotazioni: la regola «niente tag» non rifiuta voci valide. Nota: la descrizione del Bisonte ha un refuso dei dati («upwards1 of 2,000 pounds») che il traduttore dovrà risolvere.

**Estrazione**: [extract-creature-descriptions.mjs](../../scripts/extract-creature-descriptions.mjs) prepara `creatures-descriptions/dNN.it.json` con `it` vuoto, per nomi, fascia di livello o pubblicazione, a ~55.000 caratteri; idempotente, non ripete ciò che sta in un altro `dNN` o è già tradotto. Provato a secco su «Giant Rat, Eagle, Adept» (3 descrizioni). **Non fatto**: un'estrazione analoga per i testi di capacità MC (`creatures-mc-texts/tNN`): `extract-bestiary-texts.mjs` resta quella dei testi più frequenti (soglie). Va scritta con T1 (serve decidere la divisione per fascia nello stesso lotto).

**Audit**: `testoIt.audit` e `compagni.audit` fanno `await loadSummonTexts()` (il gate non dà più i testi); `testoItLib` legge il marcatore.

## Decisioni prese

- **Nomi delle capacità nel registro (chiesto dal coordinatore): restano come salvati.** I nomi sono ora sincroni (gate), ma `abilityNameIt` pesca da `it.ts`, glossario, azioni e talenti: metterlo in `sessionNames.ts` farebbe entrare quel peso nei pannelli iniziativa del telefono; usare solo i `names` dei lotti tradurrebbe alcuni nomi sì e altri no. Il registro **non traduce alla lettura** i nomi delle capacità: dice «Ratto Gigante 2: Jaws - Attack» solo con i Colpi della tabella tradotti (come in L0c). Chi **scrive** non cambia: il GM che tira dall'archivio scrive i nomi delle capacità già in italiano (`localizeArchiveAbilities`, comportamento di prima; usa i `names`, che stanno nel gate: la scrittura non dipende dal tempo di caricamento dei testi, controllato: le etichette usano `nameIt` e mai `text`/`textIt`). Se serve, è un lotto a parte (foglia con tutte le fonti dei nomi).
- Le copie di visualizzazione non sono memoizzate: la versione dei testi non va in dipendenze, basta il rifacimento del componente.
- `loadSummonTexts` carica **tutti** i gruppi (non per creatura): il filtro per scheda non porterebbe nulla al tavolo e complica il precaricamento.

## Comandi eseguiti (con risultato)

- `npx tsc -b`: 0 errori. `eslint` sui file toccati: 0 problemi.
- 14 file di test delle creature con `--isolate` (un processo per file, prova di indipendenza dall'ordine): 234 test verdi. Suite isolata sui file toccati (`gameDataModuleScan`, `i18n/index`, tre orfani): 8 verdi. Audit `testoItOriginale`, `tipiDanno`, `compagni`: 24 verdi.
- `npm run test:guardie`: primo giro con 2 rossi veri (`tipiDanno`: «precision» nell'elenco dei tipi; `gameDataModuleScan`: import dinamico di `bootstrap` senza ragione scritta), corretti; secondo giro **verde** (principale 63 file, 3.712 test; audit 12 file, 160; isolati 1 file, 2).
- `npm run qa:lingua-layout -- --solo evocazione-scegli,evocazione-scheda,gm-scheda-mostro,gm-archivio-creatura,compagno-animale` (sola lettura, 1440 e 375, build compresa 38 s): **verde**, 0 voci nuove. La build è in una cartella temporanea del QA: `dist/sw.js` non ispezionato.
- Non lanciati: `audit:effects` completo, `AUDIT_FULL`, suite completa.

test:guardie: esito verde.

## Checklist

1. Test rosso prima del fix: **parziale**, vedi sotto (codice nuovo; due errori veri visti rossi).
2. Stringhe in entrambe le lingue: **n.a.**, nessuna chiave UI nuova.
3. Nomi inglesi nell'interfaccia italiana: **invariato**: i nomi delle capacità nel registro restano inglesi (decisione sopra).
4. Slug e `_id`: **n.a.** (le descrizioni portano lo slug della creatura come `id`; lo controlla l'orfano isolato).
5. Livello: **n.a.**
6. Righe inerti nel pannello situazionale: **n.a.**
7. Dati calcolati non salvati: **sì**: le traduzioni si cercano alla resa, nessuna si salva.
8. Desktop e mobile: **n.a.** (nessuna schermata nuova); da guardare nel QA: l'attimo in inglese dopo l'apertura.
9. Doppia applicazione: **sì**: il caricamento è idempotente (promessa unica); un nuovo tentativo solo dopo un errore.
10. Il report dice quello che fa il codice: **sì**, controllato rileggendo `summonTexts.ts` e il plugin.
11. Regola dal manuale: **n.a.**
12. Advisor: **sì**.
13. Estensione ad altri oggetti: **sì**: stessa strada per capacità e descrizioni, qualunque cartella `creatures-*-texts`.
14. Test di tutta l'area: **sì**: 26 file dei componenti e utilità delle creature (296 test) più i nuovi.
15. Tutte le strade dello stesso dato: **sì**: letture di `summonTextIt`/`summonAbilityNameIt`/`creatureDescriptionIt` (una sola, in `summonLocalization.ts` e `GMMonsterStatBlock.tsx`); chi li disegna ora ascolta la versione.
16. Collisioni e doppioni: **sì**: impronte (test su tutti i testi, il plugin lancia), nessuna descrizione in due file, nessun testo in due lotti.

## Misure CSS

Nessun CSS toccato.

## Test visti rossi prima del fix

- Il primo giro del test `summonTexts.caricamento` era rosso per un errore reale del plugin («Failed to parse JSON file»: il plugin JSON di Vite riprendeva il codice generato), corretto col suffisso `.js`.
- Dopo l'introduzione di `useCreatureTexts`, 111 test dei componenti erano rossi («Missing getServerSnapshot» nei test che usano `renderToStaticMarkup`): corretto con il terzo argomento di `useSyncExternalStore`.
- **Mai rossi** (scritti insieme al codice, dichiarato): `creatureTextKey.test`, `creatureTextGuards.test`, `creatureOriginal.test`, `creatureChunks.test`, `creatureDescriptions.orphans.test`. Provano il comportamento finale; per le guardie ci sono casi negativi (testi sbagliati) e positivi.
- Il caso «Mindfog Aura» è la prova che la guardia vede un difetto vero (era verde per le descrizioni, rossa per le capacità finché non è entrato il tetto).

## Test esistenti modificati

`bestiaryTexts.orphans`, `summonTexts.orphans` (da import fissi a glob), `creatureTextEffettiIt` (cartelle a glob). Nessun'asserzione cambiata.

## Da ricontrollare nel browser

| Schermata | Cosa fare | Atteso |
|---|---|---|
| Italiano, prima apertura dopo l'avvio | aprire subito l'archivio creature e una scheda di un animale | la scheda compare in inglese per un attimo e poi in italiano (testi caricati a richiesta); dopo l'avvio e un po' di riposo compare già in italiano |
| Italiano, rete spenta dopo una prima visita | riaprire un animale evocato | testi e descrizioni in italiano (cache del service worker) |
| Inglese | aprire creature | nessuna richiesta dei chunk `creature-*` (rete degli strumenti del browser) |

## Non verificato

- **Build vera e service worker**: nessun `vite build` in locale (controlli pesanti in CI). Da guardare al primo `qa:lingua-layout`: i chunk `creature-*.it-<hash>.js` esistono, **non** sono nel precache di `dist/sw.js`, passano dalla regola `pf2e-it-translations`; nessun chunk senza `.it` che contenga testi di creature; peso dei chunk (attesi: base ~1 MB, nomi ~0,3 MB).
- **Tempi**: tempi dell'audit e del QA con il caricamento a richiesta; il QA e l'audit sono stati pensati con i testi sempre presenti.
- Dev server: il glob con la query `?compact` e il modulo virtuale si provano in vitest (stessa catena di plugin), non nel dev server né nella build.
- L'estrazione dei testi di capacità MC (vedi sopra).

## Lezione nuova / Candidato

Nessuna.

## Decisioni richieste

1. Correggere «Mindfog Aura» (bestiario, lotto 1, manca «6 m» all'inizio): lo fa N1 o un passaggio dedicato?
2. Il registro dei tiri resta con i nomi delle capacità in inglese (sopra): confermare, oppure aprire un lotto per la foglia dei nomi.

## Advisor

Consultato prima di scrivere codice: ha portato (1) i nomi delle capacità nel gate (le scritture non dipendono dal tempo di caricamento), (2) le trappole di `vite.config` (`.it`, regola `bestiary`, `translations`, `maxEntries`), (3) il loader che accetta entrambi i formati, (4) gli `await loadSummonTexts()` negli audit e (5) l'ordine in due commit. Consulto finale: vedi la sezione a fine lavori.
