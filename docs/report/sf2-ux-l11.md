# SF2-UX L11: repertorio compresso (S11, D6)

## Esito
Fatto. Branch `lavoro/sf2-ux-l11` (da `lavoro/seguiti-finali-2`, che contiene UX-L2). Un solo punto, un commit.

## File e comportamento
- [SpellsPanel.tsx](../../src/components/desktop/SpellsPanel.tsx): il titolo di ogni gruppo di rango diventa un pulsante `.spell-rank-toggle` dentro l'`h5` (icona chevron + «Rango N»), con `aria-expanded`, `aria-controls` (solo da aperto: da chiuso le righe non esistono) e `title` localizzato («Comprimi/Espandi questo rango»). Il nome accessibile è il testo visibile, già localizzato («Rango incantesimo 3» / «Spell Rank 3»). Da compresso le righe (`.spell-rows`, intestazione colonne e segnaposto compresi) non sono renderizzate; il contatore slot N/M (`SpellSlotIcons`), l'avviso curriculum e le icone slot restano nell'intestazione.
- Dove: gruppi di rango dell'incantatore spontaneo/innato-a-ranghi (`renderSpellLevelGroup`, trucchetti compresi, sempre aperti di partenza), incantatore preparato (`renderPreparedSlotGroup`) e ranghi delle voci archetipo (`renderArchetypeEntry`, chiave `a:<slug>:<rango>`). Non toccati: slot ristretti, barre spellshape, tab Focus/Innati/Rituali.
- **Predefinito (scelta mia, motivata)**: fino al livello 10 tutti i ranghi aperti; dal livello 11 si apre solo il rango più alto (quello con più slot da usare, anche negli archetipi: il rango più alto della voce). È la D6 della sintesi: a L20 ogni rango ripete tutte le versioni potenziate, ma a livello basso un rango chiuso nascondeva i pulsanti di lancio per poco guadagno. Alternativa scartata: comprimere i ranghi senza slot liberi, perché le righe sparirebbero da sole mentre si lancia.
- **Memoria per personaggio**: si ricorda solo la scelta esplicita dell'utente (rango → aperto/chiuso), chiave `pf2e-spell-rank-open` = `{ [characterId]: { "3": true, … } }`. Letture in try/catch; scrittura con `setItemNoRetry` di `utils/safeStorage.ts` (già nell'elenco chiuso di `storageWritesScan`: non lancia e non alza l'avviso «salvataggio fallito»; è una comodità come la barra laterale). Nessun `localStorage` diretto, nessuna eccezione nuova alla scansione. Senza `character.id` non si scrive. JSON rotto o storage bloccato = predefiniti. Una scelta esplicita vince sul predefinito anche se il livello cambia.
- Nessuna logica di gioco cambia: slot, contatore, lancio, potenziamenti, preparazione identici; solo `spell-rows` non montato quando compresso.
- [en.ts](../../src/i18n/en.ts) / [it.ts](../../src/i18n/it.ts): `spells.rankCollapse`, `spells.rankExpand` (solo inserimenti).
- Test: [SpellsPanel.rankCollapse.dom.test.tsx](../../src/components/desktop/SpellsPanel.rankCollapse.dom.test.tsx) (happy-dom, Bardo): L10 il clic sul rango 3 mette `aria-expanded=false`, le sue righe spariscono, gli altri ranghi restano aperti; contatore «1/3» visibile da compresso e riapertura; nome/titolo in italiano; L20 aperto solo rango 9 e un clic riapre il rango scelto senza chiudere gli altri; scelta ricordata per personaggio (altro id = predefiniti); storage illeggibile.

## Comandi eseguiti (con risultato)
- `npx vitest run src/components/desktop/SpellsPanel.rankCollapse.dom.test.tsx`: 6/6 verdi. `SpellsPanel.innateSummon.test.tsx` + `SpellSlotIcons.test.tsx`: 6/6 verdi.
- `npx tsc -b`: pulito. `npx eslint` sui due file: pulito.
- `npx vitest run src/utils/storageWritesScan.test.ts`: 22/23. L'unico rosso («nessun file di produzione usa le chiavi delle code fuori da characterStorage.ts», B608) segnala `utils/storageFailureText.ts:29-30`, file che questo diff NON tocca: rosso già presente sul branch di base (baseline), non causato da L11. Le scritture di L11 non compaiono (il test sulle scritture dirette è verde).
- `npm run check:delegato -- --base lavoro/seguiti-finali-2 --allow "src/components/desktop/SpellsPanel*.tsx,src/i18n/en.ts,src/i18n/it.ts,src/styles/desktop.css,docs/report/sf2-ux-l11.md"`: VERDE (area, residui, misure CSS, i18n, tsc, eslint).

## Misure CSS
- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; regola messa in `desktop.css` accanto a `.spell-level-header` perché lì vive l'intestazione dei ranghi (scheda desktop, pannello Incantesimi, tabella sez. 1) e `mobile-item-browsers.css` riguarda solo il browser incantesimi, non queste intestazioni. Selettore `.spell-level-header .spell-rank-toggle` (specificità sopra `button` globali, niente `!important`, niente stile in linea). Margine `-6px 0` sul pulsante: l'area di tocco cresce senza alzare l'intestazione.
- Elementi toccati: `.spell-level-header .spell-rank-toggle` (intestazione di rango, scheda → Incantesimi).
- Non misurato: nessun browser (il brief non lo autorizza).

| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| `.spell-level-header` (altezza attesa invariata) | non misurato: nessun browser | non misurato | non misurato | non misurato |
| `.spell-rank-toggle` | n/a (nuovo) | non misurato | n/a (nuovo) | non misurato |

## Da ricontrollare nel browser
- Scheda → Incantesimi (Bardo/Stregone L20, a 1440 e 375): all'apertura solo il rango 9 ha le righe; i ranghi chiusi mostrano titolo con chevron, icone slot e contatore N/M senza andare a capo male; clic o Invio/Spazio sul titolo apre/chiude; il focus è visibile (anello oro).
- Stesso pannello a L10: tutti i ranghi aperti, altezza dell'intestazione uguale a prima (il margine negativo non deve sovrapporre l'intestazione al gruppo sopra).
- Incantatore preparato (Mago/Chierico) L11+: solo il rango più alto aperto; l'avviso curriculum resta visibile da compresso (Mago).
- Chiudere un rango, ricaricare la pagina: resta chiuso; altro personaggio: predefiniti.

## Non verificato
- Aspetto e area di tocco a 375 px (nessun browser). Lettore di schermo (testo letto «Spell Rank 3, pulsante, espanso»: dedotto dall'ARIA, non provato).
- Suite completa e `test:all` (spetta al coordinatore).

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: per le scritture di stato UI su localStorage senza avviso, `setItemNoRetry` è già il canale giusto ma non è documentato come tale; una riga in DELEGA.md/LEZIONI («stato UI: `setItemNoRetry`, mai `localStorage` diretto») eviterebbe nuove eccezioni alla scansione. Lo segnalo, non l'ho scritto (la lista breve la modifica solo il coordinatore).
