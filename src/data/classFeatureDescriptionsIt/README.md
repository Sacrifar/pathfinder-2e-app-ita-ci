# Descrizioni IT dei privilegi di classe

Traduzioni italiane (non ufficiali, nostre) delle descrizioni dei privilegi di classe mostrati nelle card del pianificatore
(`levelSections.ts`, `featurePlanChoices.ts`). Un file per classe, piu' `_comuni.ts` (privilegi condivisi da piu' classi e
alias di nome come "Deity", "Hexes", "Vigilant Senses") e `_concesse.ts` (class feature concesse da talenti di altre classi).
L'app risolve per **nome EN**: una traduzione per nome vale per tutte le classi.

## Come lavorare (in parallelo, senza conflitti)

- Modifica **solo** il tuo file (o i file del tuo lotto). Non toccare `index.ts`, `_types.ts`, il test, ne' i file degli altri.
- In ogni file: aggiungi la voce a `<X>_FEATURE_DESCRIPTIONS_IT` (chiave = nome EN esatto) e **rimuovi il nome** da `<X>_PENDING_IT`.
- Eccezioni motivate ai controlli (numeri in lettere, nome proprio inglese, testo molto corto): `<X>_TEST_EXCEPTIONS` nel tuo file, con `reason`.
- Un privilegio condiviso da piu' classi sta SOLO in `_comuni.ts`; uno concesso da talento SOLO in `_concesse.ts`.
- Privilegi che non stanno in `classes[].features` ma compaiono incorporati (@Embed/@UUID) nelle card di altri (campi di ricerca, rackets, scuole, gate, modifiche dell'innovazione, vocazioni mitiche): la loro traduzione sta nel file della classe e il nome va nella lista chiusa `EMBEDDED_CLASS_FEATURE_NAMES` del test. La guardia `src/data/i18n/descrizioniInglesiConNomeIt.test.ts` e' rossa se un privilegio con nome italiano resta con la description inglese.
- `-t "file:<nome>"` non esegue il controllo «nessuna chiave in due file con testo diverso»: prima di chiudere lancia il file di test intero.
- Test (solo dati, pochi secondi), per un solo file:
  `npm test -- --run src/data/classFeatureDescriptionsIt.test.ts -t "file:alchemist"` (nome file senza estensione: `file:_comuni`, `file:_concesse`).
  Senza `-t` gira tutto. Il test fallisce se la lista PENDING e le traduzioni non coprono esattamente i privilegi attesi.
- Controllo "tutto tradotto": `CF_REQUIRE_COMPLETE=1` (PowerShell: `$env:CF_REQUIRE_COMPLETE='1'`) rende bloccante PENDING non vuota.

## Stile (sintesi; autorevole: `docs/GLOSSARIO-IT.md`, `src/data/translations.ts`, `classFeatureNamesIt.ts`)

- Leggi l'INTERA `description` del JSON Foundry (`src/data/pf2e/class-features/`), eccezioni incluse. Traduzione nostra, mai copiare dai manuali.
- Seconda persona singolare ("Ottieni", "Puoi"), niente calchi. Remaster: nessun allineamento, vitalita'/vuoto.
- spell rank = **rango** ("incantesimo di 4° rango"); proficiency rank = **grado** ("grado di competenza"); "slot incantesimo", "Intensificato (+1)", "tiro salvezza (base)", "CD", "PF",
  "bonus di stato/circostanza/oggetto", addestrato/esperto/maestro/leggendario, "successo critico/successo/fallimento/fallimento critico"
  (li riconosce `DegreeOfSuccessText`), azione/reazione/azione gratuita/attivita', "Innesco/Requisiti/Frequenza", "ft", "emanazione", "round".
- Nomi di talenti, azioni, incantesimi e privilegi citati: nome IT esistente (`classFeatureNamesIt.ts`, `feats.it.json`, `spells.it.json`), Title Case; se manca, tradurre coerente col glossario e segnalare.
- Formato: mantieni **esattamente** l'HTML Foundry (`<p>`, `<ul>`, `<li>`, `<h3>`, `<hr>`, tabelle) e le annotazioni; traduci solo il testo e le etichette
  `{...}` di `@UUID[...]{Etichetta}`. NON toccare i target di `@UUID[...]`, `@Damage[...]`, `@Check[...]`, `@Template[...]`, `@Localize[...]`, `[[/r ...]]`.
- Stringhe tra apici doppi (o backtick se contengono virgolette); chiavi tra apici dritti con escape se serve; ordine delle voci come nella lista PENDING (livello poi nome).
