# Lotto C3b: avvio più leggero

Branch `lavoro/lotto-c3b-avvio` (da `origin/main` a47651fcb), nessun push. Seguito del [lotto C3](lotto-c-avvio.md). **La conclusione di C3 «il passo 3 non è fattibile» è superata**: `pf2e-classes` (1,78 MB) non arrivava dal loader ma da sei moduli che leggevano la cartella `class-features` con `import.meta.glob` eager, più 90 import JSON di `classSpecializations.ts`. Non servivano tagli nel codice delle regole: bastava spostare quei dati nel blob caricato dopo l'avvio.

Misura: `npm run build` poi `npm run measure:dist` (ora segue anche l'`import('./bootstrap')` di `main.tsx`: la colonna «Home» è ciò che la home scarica davvero, senza i chunk di rotta).

## Prima e dopo

| | Ingresso statico raw / gzip | Home raw / gzip | Blob `pf2e-core-data` (a richiesta) |
|---|---|---|---|
| Base (origin/main) | 3,83 MB / 979 KB | 6,98 MB / 1,88 MB | 22,68 MB |
| Passo 1: class features nel blob | 1,99 MB / 561 KB | 5,24 MB / 1,50 MB | 24,42 MB |
| Passo 2: divinità nel blob | 1,99 MB / 561 KB | **4,85 MB / 1,40 MB** | 24,8 MB (26.045.066 byte) |

«Home» = ingresso + `bootstrap` + i loro import statici; esclude il chunk della pagina (HomePage) e i CSS.

Totale: **home -30% (raw), -26% (gzip)**; `pf2e-classes` da 1,78 MB / 406 KB a 285 KB / 60 KB (restano solo i 90 file di `classSpecializations.ts`, non toccato); `bootstrap` da 3,00 MB / 911 KB a 2,48 MB / 782 KB. Il blob cresce di ~1,9 MB, ma si carica dopo l'avvio e resta in cache (runtime CacheFirst, fuori dal precache come prima).

## Passi fatti (un commit ciascuno)

1. **Class features nel blob** (`6a6c971f8`). `scripts/generate-pf2e-data.mjs` aggiunge la categoria `class-features` (senza `slim`: i lettori usano campi che il loader toglie, p.es. `img`). Nuovo `src/data/classFeatureFiles.ts` (modulo foglia): `getClassFeatureFiles(caller, filtro, chiaveCache)` restituisce le stesse chiavi (`../data/pf2e/class-features/...`), lo stesso ordine e gli stessi valori delle glob; prima del caricamento lancia `GameDataNotReadyError` e non risponde mai con una cartella vuota (anche un blob senza la categoria lancia). I sei lettori (`classFeatures`, `embedResolver`, `witchSpells`, `wizardArcaneSchool`, `archetypeChoiceOptions`, `sorcererBloodlineSpells`) lo chiamano dentro le funzioni; `embedResolver` salta la categoria nel suo primo giro (altrimenti indicizzava due volte). `classGrantedFeats.ts` leggeva gli id delle innovazioni dell'Inventore a livello di modulo (lo ha trovato `gameDataModuleScan`): ora è un getter, valutato quando i dati ci sono. Test permanente `classFeatureFiles.test.ts` (8): confronto con le glob eager su tutti e cinque i pattern (chiavi, ordine, valori), campi non sfrondati, errore prima del caricamento. `_folders.json` non entra nel blob (nessun lettore lo usa: saltano le voci senza `_id` e `name`).
2. **Divinità nel blob** (commit successivo). `generate-deities.mjs` scrive `deitiesData.json` al posto di `deitiesData.ts` (483 divinità, verificate identiche all'array di prima); `generate-pf2e-data.mjs` lo mette nel blob (`deities`); `deities.ts` lo legge in `getDeities()` (già memoizzata e usata solo dentro funzioni) e ne esporta `getDeityData()` (usata dal test delle traduzioni).

## Verifiche

`test:all` (suite principale + isolata, inclusa `gameDataModuleScan` e `App.gameDataGate`: home e 404 si rendono senza dati), `tsc -b`, `check:dist-assets` (325 file, 0 duplicati), `smoke:build` (home, `/characters`, `/browse`, scheda di un Guerriero: 4/4 pulite, console senza errori). Nel precache di `dist/sw.js` ci sono `pf2e-classes` e `pf2e-core` come prima; il blob dati non ha nessuna voce nel precache e resta nella cache a runtime `CacheFirst` (`dist/sw.js` contiene solo la regola `pf2e-core-data-[^/]+\.js$`), come prima. Audit K16 (`ruleCoverage`): il bundle ora ha due categorie in più; l'audit contava le class features due volte, ora le salta nel giro sul blob (`class-features` e `deities`): regole 12.767 (12.766 nel lotto C4 su un main più vecchio).

**Sonda a dati vuoti** (test temporaneo, poi tolto): con i dati di gioco non caricati, su personaggi vuoti di Cinetista, Inventore, Chierico e Campione con divinità, Mago, Stregone e Strega, `migrateCharacter`, `prepareImportedCharacter`, `generateStatBlock` e `getSessionCharacterStats` non lanciano; solo `recalculateCharacter` lancia, e con `getFeats` (come prima del lotto). Nessuna lettura nuova fuori dal gate nei flussi provati. **Non provato**: personaggi con scelte reali (piano del Cinetista, innovazione dell'Inventore) in quei flussi, e login, sincronizzazione e sessione GM nel browser.

**Da ricontrollare nel browser con login**: (1) accesso con Google dalla home e sincronizzazione dei personaggi; (2) apertura di una scheda di Cinetista, Inventore, Stregone, Mago, Strega e Chierico appena caricata (scelte di classe, divinità, descrizioni con `@Embed`); (3) apertura di un link di condivisione e importazione di un personaggio con divinità; (4) sessione del GM: un giocatore con un Cinetista o un Campione che pubblica la scheda; (5) cambio lingua in italiano e poi ricarica.

Non eseguito: `bench:avvio -- --browser` (tempi reali nel browser).

## Cosa non ho fatto e perché

Misure dalla simulazione dei tagli sul grafo dei moduli (`vite.analyze.config.ts`; somma delle dimensioni rese, non minificate, della chiusura statica di `bootstrap`: 5.775 KB):

| Taglio simulato | Chiusura | Il loader (`pf2e-core`, 808 KB / 217 KB gzip) resta dentro? |
|---|---|---|
| `lazy()` su `GlobalDiceDisplay` e `SessionQueue` | 5.099 KB (-12%) | sì, da `useDiceRoller → optionalRollStore → situationalEffects` |
| + `optionalRollStore`, `characterExport`, `gmSession` | 4.549 KB (-21%) | sì, da `useDiceRoller → thrownStrike → weaponRange → classMetadata` |

- **`lazy()` su `GlobalDiceDisplay` / `SessionQueue`** (passo 3 del brief): abbassa solo ciò che blocca il primo render, non i byte scaricati, perché i due componenti sono sempre montati e il chunk parte subito. Per non scaricarli dalla home dovrebbero montarsi a condizione (primo tiro / sessione attiva): cambia comportamento (battito e regali di `SessionQueue`, tiri chiesti mentre la libreria carica in `GlobalDiceDisplay`). Fermato come da brief; da decidere.
- **`useDiceRoller`, `AuthContext`**: il loader resta nella chiusura anche dopo cinque tagli (catene sopra). Servirebbe spezzare il provider dei tiri (stato) dalle regole (`optionalRollStore`, `thrownStrike`) e `AuthContext` dai servizi cloud del GM: refactor largo, non fatto.
- **Firebase a richiesta** (`vendor` 803 KB / 205 KB gzip, quasi tutto Firebase): `services/firebase.ts` esporta `auth` e `db` sincroni, usati da otto moduli tutti nella chiusura di avvio; rendere l'inizializzazione asincrona cambia la firma di ogni funzione cloud (login, sincronizzazione, sessione GM). Non fatto.
- **Dizionario della lingua non attiva** (`it.ts` 131 KB gzip, `en.ts` 121 KB gzip): otto moduli di produzione (`rollLabel`, `gmEffectApply`, `monsterTextIt`, `printSheet`, `printStrikes`, `summonLocalization`, `GMMonsterStatBlock`, `StrikeEffectApply`) importano entrambe le lingue in modo sincrono (etichette nell'altra lingua, stampa, messaggi al GM). Un registro con la sola lingua attiva li romperebbe senza che i test lo vedano. Non fatto.

Guadagno ancora sul tavolo: dizionario non attivo ~120 KB gzip, Firebase ~205 KB gzip, loader ~217 KB gzip, `pf2e-classes` residuo 60 KB gzip.

## Per il coordinatore

- **Lezione nuova** (da mettere in `docs/lezioni/`): `class-features` e divinità si leggono SOLO dentro le funzioni (`getClassFeatureFiles`, `getDeityData`), mai in una costante di modulo, e `npm run test:isolated` (con `gameDataModuleScan`) è obbligatorio quando si tocca un modulo della chiusura di avvio: `npm test` non lo vede.
- **Candidato strumento**: un test che vieta nuove `import.meta.glob` eager o import JSON statici su `class-features` o `deitiesData` fuori da `classSpecializations.ts` (altrimenti il chunk di avvio ricresce senza che nessuno se ne accorga).
- **AGENTS.md**: la sezione «Game data pipeline» va aggiornata: il blob ora contiene anche `class-features` (senza `slim`) e `deities` (`deitiesData.json`, generato da `scripts/generate-deities.mjs`); `src/data/generated/pf2e-data.generated.d.ts` elenca le categorie a mano.

## Decisioni per l'utente

- Montare `GlobalDiceDisplay` e `SessionQueue` solo quando servono (primo tiro, sessione attiva) per non scaricarli dalla home: cambia il momento in cui partono battito, regali e finestra dei dadi.
- Firebase e dizionari: conviene un lotto dedicato (e un QA con login), dopo aver spezzato `useDiceRoller` e `AuthContext`.
