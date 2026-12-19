# Fix dei fuori lista bassi del QA n247

Branch `claude/fix-qa-n247` da `origin/lavoro/migliorie-6` (97fbd55cf). Solo testi italiani e la lista dei vietati: nessun codice di calcolo cambia.

## Nomi DA DIRE
- **Encouraging Words = «Parole Incoraggianti»** (talento e azione), scartato «Parole di Incoraggiamento».
  - **Motivo:** è il nome del talento e la scelta consigliata. Il glossario non ne parla.
  - Le occorrenze di «Parole di Incoraggiamento» erano 3, ma erano tutte la stessa voce: il nome dell'azione e la stessa frase («immune a Parole di Incoraggiamento») ripetuta nelle due descrizioni. I numeri non indicano quindi un uso diffuso.
  - L'azione ha un nome a sostantivo e non all'infinito, ma il nome inglese è lo stesso per talento e azione, e lo resta anche in italiano.
- **Shove resta «Spingere»** (glossario r.138), anche al participio e coniugato: «vieni Spinto», «che ti Spingono».

## 1. Encouraging Words: un solo nome
**Prima:**
- `feats.it.json` dava come nome del talento «Parole Incoraggianti»;
- `actions.it.json` dava come nome dell'azione «Parole di Incoraggiamento», e così le descrizioni di entrambi («l'alleato è temporaneamente immune a Parole di Incoraggiamento»).

**Ora:** «Parole Incoraggianti» ovunque, in 3 punti.
- `actions.it.json`: il nome `Encouraging Words` e la descrizione `e2ePMDa7ixbLRryj`.
- `feats.it.json`: la descrizione `dUnT3HWMFD3d2eBJ`.

**Lasciati com'erano:** gli usi comuni minuscoli, che non sono il nome della capacità:
- «Con le parole di incoraggiamento giuste» (Uno per Tutti, One for All);
- «Gridi parole di incoraggiamento» (Rafforzare l'Alleato, Bolster Ally);
- la Pietra dell'Incoraggiamento in due descrizioni dell'equipaggiamento;
- la volta di un incantesimo rituale.

**Vietato nuovo:** `parole-di-incoraggiamento`, `\bParole\s+di\s+Incoraggiamento\b`, solo con le maiuscole. Legge anche il testo dei collegamenti.

## 2. Shove: «Spintonare» → «Spingere»
Quattro punti, tutti riferiti all'azione Shove (collegamento `actionspf2e.Item.Shove` o elenco di manovre):

| File | Voce | Prima | Ora |
|---|---|---|---|
| `equipment-combat.it.json` | Bastone della Terra (Maggiore), `a8YCTjKnXySKpU5C` | «effetti che ti {Spintonano} o ti atterrano Prono» | «effetti che ti {Spingono} o ti fanno cadere Prono», come la versione base e la Superiore |
| `equipment-combat.it.json` | Corazza della Montagna, `JU6gJSmibl5Q3k6F` | «Quando vieni {Spintonato} o comunque costretto a muoverti» | «Quando vieni {Spinto} o comunque costretto a muoverti» |
| `feats.it.json` | Colpo Esorcizzante (Banishing Blow), `dwloLQzWgwjJWzXt` | «una prova di Atletica per {Spintonare} l'immondo» | «una prova di Atletica per {Spingere} l'immondo» |
| `src/data/eidolonTemplates.ts` | Eidolon elementale, Nucleo Elementale (testo italiano) | «terra: +2 alle CD di Tempra/Riflessi contro Spintonare/Sgambettare» | «… contro Spingere/Sgambettare» |

**Casi dubbi, non toccati:** sono nomi propri di capacità delle creature, non l'azione Shove.
- «Shoving Blow» = «Colpo Spintonante» (`creatures-bestiary-texts/lotto-1.it.json`).
- «Shield Shove» = «Spintone con lo Scudo» (`lotto-2.it.json`).

Se si vuole uniformarli («Colpo che Spinge», «Spinta con lo Scudo»), sono nomi nuovi da approvare.

**Vietato nuovo:** `spintonare-shove`, `\b[Ss]pinton(?!(?:e|i|ante|anti)\b)\p{L}*`, che legge anche il testo dei collegamenti.
- Colpisce ogni parola che comincia con «spinton», con o senza maiuscola: Spintonare, Spintonato, Spintonano, Spintonarlo, spintonando…
- Lascia stare «spintone/i» e «spintonante/i», cioè i due nomi sopra.

## 3. Medicine Meravigliose (base): un solo nome nella descrizione
`equipment.it.json`, `aZ8HzjZCOJCV7ZWh`, allineata alla Superiore (`wYpWQCD2IYqDtqpc`):

| Prima | Ora |
|---|---|
| «Se usi i *rimedi meravigliosi* quando…» | «Se usi le *medicine meravigliose* quando…» |
| «i rimedi tentano di controbilanciare» | «le medicine tentano di controbilanciare» |
| «I rimedi non possono essere usati di nuovo… sullo stesso paziente», senza punto finale | «Le medicine non possono essere usate di nuovo… sullo stesso paziente.» |

«rimedi curativi di qualità impeccabile» nella prima frase resta: lì descrive il contenuto della cassetta, non è il nome dell'oggetto.

**Vietato nuovo:** `rimedi-meravigliosi`, `\brimedi\s+meravigliosi\b`, senza distinguere le maiuscole.

## Prova delle regole nuove
Ho provato le tre regole su frasi giuste e sbagliate, con un comando `node -e` non salvato nel repo:
- **colpite:** le frasi di prima, cioè «immune a Parole di Incoraggiamento», «vieni Spintonato», «ti Spintonano», «per Spintonare l'immondo», «contro Spintonare/Sgambettare», «i rimedi meravigliosi»;
- **colpite anche:** «Spintonarlo», «spintonando»;
- **non colpite:** «Colpo Spintonante», «Spintone con lo Scudo», «due spintoni», «parole di incoraggiamento giuste», «Parole Incoraggianti».

**Altri controlli.**
- In `src/audit` l'unica voce su questi testi è l'eccezione di parola `medicine` («plurale di medicina», `testoIt.eccezioni.ts`): copre anche le nuove occorrenze, quindi niente da cambiare.
- Le altre corrispondenze in `docs/audit` riguardano Banishing Blow e Encouraging Words come regole, non i testi.

**Glossario.** Due voci nuove in `docs/GLOSSARIO-IT.md`, in coda alle decisioni dei QA n245-n246:
- Encouraging Words;
- Shove/Spintonare insieme a Marvelous Medicines.

## Ricette (atteso esatto)
1. **Parole Incoraggianti, talento.**
   - App in italiano, Sfoglia → Talenti (`/browse/feats`): cerca «Parole Incoraggianti» (talento di abilità di 2° livello) e apri il dettaglio.
   - Atteso: il nome è «Parole Incoraggianti». La descrizione dice «l'alleato è temporaneamente immune a Parole Incoraggianti finché non Prende Fiato oppure riposa per la giornata».
2. **Parole Incoraggianti, azione.**
   - Sfoglia → Azioni (`/browse/actions`), cerca «Parole Incoraggianti» (azione della variante Stamina).
   - Atteso: compare con questo nome, con la stessa frase «immune a Parole Incoraggianti». Cercando «Parole di Incoraggiamento» non compare nulla.
   - L'azione è nel blob dei dati (`actions/stamina/encouraging-words.json`), e `getActions()` la passa al Sfoglia senza filtri.
3. **Bastone della Terra (Maggiore).**
   - Sfoglia → Equipaggiamento, apri «Bastone della Terra (Maggiore)».
   - Atteso: «…alla CD contro gli effetti che ti Spingono o ti fanno cadere Prono.», la stessa frase del Bastone della Terra base e del Superiore.
4. **Corazza della Montagna.**
   - Apri «Corazza della Montagna».
   - Atteso: «Quando vieni Spinto o comunque costretto a muoverti, puoi ridurre di un massimo di 3 m la distanza di cui ti muovi.»
5. **Colpo Esorcizzante.**
   - Talenti del Campione di livello 20, apri «Colpo Esorcizzante».
   - Atteso: «Tenti una prova di Atletica per Spingere l'immondo che ha innescato la reazione del tuo campione».
6. **Eidolon elementale.**
   - Scheda di un Evocatore: Compagni → aggiungi l'eidolon «Elementale» (il testo arriva da `eidolonTemplates.ts` tramite `pets.ts` e `PetAddModal`). Apri la capacità «Nucleo Elementale».
   - Atteso: «terra: +2 alle CD di Tempra/Riflessi contro Spingere/Sgambettare».
7. **Medicine Meravigliose.**
   - Apri «Medicine Meravigliose» (la versione base, livello più basso).
   - Atteso: «Se usi le *medicine meravigliose* quando Curi un Veleno o Curi una Malattia, … le medicine tentano di controbilanciare …» e in fondo «Le medicine non possono essere usate di nuovo per curare la stessa afflizione sullo stesso paziente.»

## Comandi eseguiti
- `npx vitest --run --poolOptions.forks.maxForks=2 src/i18n/glossarioVietati.test.ts src/i18n/collegamentiAzioniConiugati.test.ts`: 40 test verdi.
- `npm run test:guardie -- --skip-audit`: verde, con 74 file e 4334 test (30 saltati), più 1 file isolato con 2 test.
- `glossarioVietati.test.ts` rilanciato da solo dopo aver allargato la regola `spintonare-shove`: 36 test verdi.
- JSON validi, eslint su `eidolonTemplates.ts` pulito.
- Controllo del diff parola per parola: cambiano solo le parole volute.
- Non eseguiti: suite completa, `tsc -b`, audit (in CI o dal coordinatore).

## Non verificato
- Le ricette nel browser.
- Il testo dell'eidolon (ricetta 6): la guardia dei vietati non legge `eidolonTemplates.ts`, che non è un `*.it.json` né `it.ts`.

## Fuori ambito, visto per caso
`eidolonTemplates.ts`, la stessa frase italiana del Nucleo Elementale, dice per l'acqua «Velocità a terra 15 e nuoto 25»: sono piedi nel testo italiano, che vuole i metri (4,5 m e 7,5 m). Non l'ho toccato.

Lo stesso problema c'è nelle descrizioni italiane di `classSpecializationDescriptionsIt.ts`: «Summoner/Elemental Eidolon» e le menti dello Psichico usano ancora «ft» («Velocità: 25 ft», «60 ft», «10 ft»).
