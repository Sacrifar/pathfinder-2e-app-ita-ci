# Revisione PR #621: Animista, «Imposta come Primaria», famiglio, seconda classe, setter

PR #621, branch `claude/fix-animista-primaria`, head 04bb0936b, merge-base con `origin/lavoro/migliorie-6` 290153f8e.
File di codice esaminati: `AnimistModal.tsx`, `animistApparitions.ts`, `animistApparitionCasting.ts`, più i quattro file di test nuovi.

## Esito
0 alte, 0 medie, 0 basse.

## Cosa ho controllato

### Bozza e salvataggio immediato
- `handleSetPrimaryApparition` mette sempre l'apparizione nella bozza (`draftPrimary`). Salva subito solo se la lista è uguale a quella salvata (`!hasUnsavedApparitions`, confronto come insieme). In quel caso l'apparizione cliccata è per forza già legata, quindi `setPrimaryApparition` la accetta.
- «Salva» chiama prima `setAttunedApparitions`, poi `setPrimaryApparition(shownDraftPrimary)`. L'ordine è giusto, perché il setter accetta solo le apparizioni legate. Se la primaria della bozza viene scartata dal tetto delle apparizioni, il setter non fa nulla e resta la prima della lista, come `setAttunedApparitions`.
- «Annulla» riporta sia la lista sia la primaria al salvato. Chiudere la finestra scarta la bozza, perché `ClassModalHost` smonta la finestra (`if (!isOpen) return null`).
- `primaryAmong` ricade sulla prima della lista se la primaria della bozza viene tolta, e torna a lei se viene rispuntata. È lo stesso criterio di `setAttunedApparitions`.
- La Panoramica legge il salvato (`isApparitionPrimary`). La scheda Apparizioni legge la bozza (`shownDraftPrimary`).
- L'avviso «nuova apparizione primaria» compare solo quando la lista è invariata e la primaria no. Non si sovrappone all'avviso delle apparizioni non salvate. Ha i testi IT ed EN.

### Ricalcolo e incantesimo del vaso
- Tutte le scritture passano da `ClassModalHost`: `onCharacterUpdate={c => onCharacterUpdate(recalculateCharacter(c))}`.
- `processApparitionSpellcasting` legge `primaryApparition`, quindi il vaso segue sia il salvataggio immediato sia «Salva». Con la lista modificata il vaso resta quello salvato finché non si preme «Salva»: è coerente con la Panoramica.

### Immutabilità
- `withApparitions` crea un nuovo `Character` e un nuovo `animistApparitions` a ogni chiamata. `initializeAnimistApparitions` non scrive più sul personaggio ricevuto.
- Restano condivisi tra vecchio e nuovo personaggio l'array `boundApparitions` (quando non cambia) e l'oggetto `spiritFamiliar`. Nel codice non c'è nessuna scrittura in loco su di loro: nessun `push`, `splice`, `sort` o assegnazione a `animistApparitions.x` o `spiritFamiliar.x` fuori dai test. Il `validIds.length = max` di `setAttunedApparitions` agisce su un array nuovo, creato da `filter`.
- `initializeAnimistApparitions` non ha chiamanti nel codice dell'app.

### Seconda classe senza effetti sulla principale
- `isAnimist` (ora vero anche per `secondaryClassId`) è letto solo dai setter e da `getAnimistSummary`. Nel ricalcolo non entra.
- `processApparitionSpellcasting` resta legato a `isAnimistClass`, cioè solo alla classe principale. Repertorio, slot e focalizzazione della principale non cambiano.
- `getApparitionLoreProficiencies` aggiunge le Conoscenze per la seconda classe solo con `variantRules.dualClass` acceso. `getClassIdByName('Animist')` vuoto non dà falsi positivi, grazie a `!!secondaryClassId`.
- Gli altri lettori di `animistApparitions` (`featChoiceMigration`, `featurePlanChoices`, `animistSimpleFeats`) non cambiano comportamento.

### Famiglio
- Il menu elenca le apparizioni legate e salva subito.
- `setAttunedApparitions` toglie il famiglio quando la sua apparizione viene slegata. È corretto: il talento dice che disperdere l'apparizione distrugge il famiglio.

## Osservazione (non è un difetto)
L'avviso «nuova apparizione primaria» può comparire senza motivo in un solo caso: dati salvati con apparizioni legate ma senza `primaryApparition` (vecchi o importati), quando l'utente toglie e rimette la spunta alla prima della lista, cambiandone l'ordine. Allora `primaryAmong` sceglie come primaria la prima di due liste ordinate diversamente.

Con i dati scritti dall'app non succede, perché `setAttunedApparitions` imposta sempre la primaria. Se lo si vuole chiudere, basta confrontare con `primaryAmong(selectedApparitions, saved)` invece di `primaryAmong(boundApparitions, saved)`.

## Da ricontrollare nel browser
Le righe 1-10 del report del delegato (`docs/report/fix-animista-primaria.md`) bastano. Conta soprattutto la riga 3: dopo «Salva» l'incantesimo del vaso in Panoramica deve seguire la nuova primaria.

## Non verificato
Ho fatto solo letture del diff e del codice a head: nessun test, nessuna prova nel browser.

---

## Ricontrollo del delta 04bb0936b → 59a34d078

Commit: b64005750 (avviso della primaria), 59a34d078 («Salva» a livello abbassato), 579cba905 (documentazione).

### Esito del delta
0 alte, 0 medie, 1 bassa.

### Correzione dell'osservazione
`hasUnsavedPrimary` ora confronta `primaryAmong(selectedApparitions, saved)`, cioè la stessa lista della bozza. Il solo ordine delle spunte non fa più comparire l'avviso, e c'è un test nuovo in `AnimistModal.primaria.dom.test.tsx`. Corretto.

### Nuova forma di `boundApparitions` (per posizione, `''` = posto vuoto)
- `setAttunedApparitions` costruisce la lista così: prima le scelte, tagliate al tetto del livello; poi `''` fino al tetto; poi le apparizioni parcheggiate oltre il tetto, nella loro posizione. Una parcheggiata scelta di nuovo diventa `''` nella parte parcheggiata, quindi non si duplica. I `''` in coda vengono tolti. Senza parcheggiate la lista è quella di prima.
- Il `''` compare solo come riempitivo fra le scelte e le parcheggiate. `getActiveApparitions` (`slice(0, max).filter(Boolean)`) lo scarta, e quando il livello risale le parcheggiate tornano attive nella loro posizione. Ho provato a mano il caso [A, B | C] al 7°, che sceso al 1° e salvato con [A] diventa [A, '', C] e tornato al 7° rende [A, C]: risultato giusto.
- Primaria e famiglio parcheggiati restano salvati (`bound.includes(...)`) e non contano finché sono sopra il livello. Per primaria, vaso e riepilogo, `getActivePrimaryApparition` ripiega sulla prima apparizione attiva. `getActiveSpiritFamiliar` restituisce il famiglio solo se la sua apparizione è attiva.
- `saveApparitions` rispetta una primaria parcheggiata. La sostituisce solo se l'utente ne ha scelta un'altra (`picked`). Se viene rispuntata, diventa attiva e resta primaria.
- `initializeAnimistApparitions` non taglia più la lista oltre il tetto: è giusto, per l'invariante del builder.

### Lettori di `boundApparitions` (grep su `src/` e `scripts/` a 59a34d078)
| Lettore | Legge | `''` e parcheggiate |
|---|---|---|
| Ricalcolo, Conoscenze (`getApparitionLoreSkills` → `getApparitionLoreProficiencies`) | `getActiveApparitions` | escluse |
| Repertorio e slot (`getApparitionRepertoire`) | `getActiveApparitions` | escluse |
| Incantesimo del vaso (`processApparitionSpellcasting`, `getVesselSpell`) | `getActivePrimaryApparition` | escluse |
| `getApparitionSpells` | `getActiveApparitions` | escluse |
| Riepilogo (`getAnimistSummary`: conteggio, primaria, famiglio) | funzioni `getActive*` | escluse |
| Finestra: Panoramica, conteggio «Selezionate», menu del famiglio, Annulla | `boundApparitions` = `getActiveApparitions` | escluse |
| `animistSimpleFeats.getApparitionLoreSkills` | controlla solo se il campo c'è, restituisce `[]` (codice morto preesistente) | nessun effetto |
| `featChoiceMigration`, `featurePlanChoices` | copiano il blocco (`{ boundApparitions: [], ...blocco }`) | conservate così come sono |
| `__reference__/specs/animist.ts` | crea dati di prova senza `''` | n.a. |
| `migrateCharacter`, export/import (`characterExport`), sincronizzazione cloud e GM (`services/`, `components/gm`) | nessuno di loro legge o ripulisce `animistApparitions`: il blocco passa così com'è | `''` e posizioni conservati; Firestore accetta stringhe vuote negli array |

Nessun lettore tratta `''` come un'apparizione.

### B1 (bassa): il formato non è documentato dove si dichiara il campo
Il commento di `src/types/character.ts:1648` e di `animistApparitions.ts:73` dice ancora «IDs of 2-4 attuned apparitions». Il formato nuovo (posizioni, `''` = posto vuoto, parcheggiate oltre il tetto) è scritto solo sopra `boundOf`. Chi in futuro leggesse il campo direttamente conterebbe i `''` e le parcheggiate.

**Proposta.** Aggiornare i due commenti con la regola «leggere solo con `getActiveApparitions` / `getActivePrimaryApparition` / `getActiveSpiritFamiliar`».

### Note minori (non contate)
- `setPrimaryApparition` e `setSpiritFamiliar` accettano anche un id parcheggiato, perché controllano `boundOf(...).includes(id)`. `setPrimaryApparition(c, '')` accetterebbe perfino `''`. Oggi la finestra passa solo id attivi, quindi non succede. Se si vuole chiudere il caso, basta controllare `getActiveApparitions(c).includes(id)` (con l'id non vuoto).

### Una forma diversa sarebbe più sicura?
Un campo separato sarebbe più robusto contro lettori futuri distratti. Per esempio: `boundApparitions` = sole attive, più `parkedApparitions: (string | null)[]` per le posizioni oltre il tetto. Il vecchio significato di `boundApparitions` resterebbe vero, e nessuno vedrebbe mai un `''`. Il prezzo è una migrazione dei dati già salvati con la forma nuova, e un `setAttunedApparitions` un po' più lungo.

Oggi però tutti i lettori passano dalle tre funzioni `getActive*`, e la forma per posizione tiene in modo naturale «la terza apparizione torna al 7°». Non la considero un difetto. Basta B1 (commenti), meglio se con un test di guardia che cerchi `boundApparitions` letto fuori da `animistApparitions.ts`.

### Da ricontrollare nel browser (delta)
Personaggio Animista al 7° con tre apparizioni e il famiglio sulla terza.
- Scendi al 1° livello, apri la finestra e premi «Salva» senza cambiare nulla. Atteso: il famiglio sparisce dalla Panoramica.
- Torna al 7°. Atteso: tornano la terza apparizione e il famiglio, con la stessa primaria.
