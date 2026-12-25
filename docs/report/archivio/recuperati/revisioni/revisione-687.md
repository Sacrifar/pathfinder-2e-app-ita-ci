# Revisione PR #687 — `claude/fix-svuota-concessi` (ec2ac7bde)

«Svuota» nel selettore dei talenti lascia le voci del retaggio e la Dedizione imposta. Il posto della seconda classe ora riepiloga e toglie i propri talenti.

## Verdetto
**Approvata: 0 alte, 0 medie, 0 basse.**

## Rilievi
Nessuno.

## Controllato

### Stessa regola di «Seleziona» (FL-A2, #682)
- `clearableSlotFeats` filtra con `isLockedFeatEntry`, la stessa funzione che nella pagina (`CharacterSheetPage.tsx:205` e `:239`) spegne «Seleziona» sulla voce aperta.
- Così «Svuota» non tocca:
  - le voci del retaggio (`source === 'heritage'`), sia il talento dato sia quello scelto;
  - gli impulsi;
  - le voci concesse (`isGrantedFeatEntry`).
- La Dedizione imposta dall'archetipo di classe ha `grantedBy: 'class-archetype:…'`. `getFeatById` non la risolve, quindi `!granter` la blocca.

### Invariante del builder
- Nessuna voce è tolta per il livello. La Dedizione imposta resta, con le sue scelte, anche con il PG sotto il livello della concessione: c'è un test.
- Le voci bloccate restano tra i sopravvissuti di `planGrantedFeatRemoval`, quindi tengono anche i talenti che concedono.

### Slug e `_id`
- `isGrantedFeatEntry` confronta con `canonicalId`. `featsGrantedBy` usa `findFeat` e `canonId`.
- `isRepeatable`, estratto da `applyGrantedFeats`, è un refactoring senza cambi di comportamento.

### `featsGrantedBy`
- La copia di un talento ripetibile data dal retaggio non conta più come «già posseduta» quando si calcola quanti talenti concede un genitore che resta.
- Senza questo, con la voce del retaggio che ora resta, il test B611 di Eagle Knight perdeva la sua Conoscenza.
- Per la regola è corretto: Additional Lore si può prendere più volte, con una Conoscenza diversa ogni volta.

### Riepilogo e pulsante
- `summarizeClearSlot` usa la stessa `clearableSlotFeats`: la conferma elenca esattamente quello che `clearFeatSlotType` toglie.
- Il pulsante è spento quando non c'è niente da svuotare. Riceve lo stesso `character` completo che usa la pagina, non quello limitato al livello.

### Seconda classe
- `clearSlotType="secondClass"` porta il riepilogo sullo stesso tipo di posto che la pagina svuota (`FEAT_PICKER_SLOT[selectionType]`).
- Prima il riepilogo guardava `filterCategory="class"`, cioè la prima classe.

### Test
I casi nuovi coprono: Dedizione imposta con la sua scelta, livello basso, posto con la sola Dedizione, Sage Jotunborn con la sua Conoscenza, talento scelto con l'Umano Versatile, seconda classe IT/EN.

## Fuori lista (da assegnare subito)
Il delegato lo segnala nel suo report come «Da decidere»:
- **Il difetto.** Quando si **prende** un talento, `applyGrantedFeats` considera «già posseduta» la copia di un talento ripetibile che il personaggio ha da un'altra fonte (`base.some(...)` alla riga 105 circa). Lo stesso fa `keepSharedGrants` nella sostituzione.
- **L'effetto.** Con Sage Jotunborn (Additional Lore dal retaggio), un talento che concede Additional Lore non ne aggiunge un'altra copia. Per la regola dovrebbe, perché Additional Lore è ripetibile con una Conoscenza diversa.
- **Perché va sistemato subito.** Dopo questa PR «Svuota» (`featsGrantedBy`) e «prendi» seguono due regole diverse sullo stesso caso. Va allineato `applyGrantedFeats`, per le copie del retaggio e per quelle prese in un posto.

## Da ricontrollare nel browser
Lo stesso elenco del report del delegato, a 1440 e 375, in IT ed EN, con la fixture `Q19b-investigatore-L9`:
- «Svuota» su stirpe: Piè Veloce resta;
- «Svuota» su classe: la Dedizione del Detective Palatino resta;
- «Svuota» spento con il posto vuoto;
- Classe Doppia: la conferma nomina solo i talenti della seconda classe.

## Comandi eseguiti
- `git fetch`, `git log` e `git diff` contro `origin/lavoro/migliorie-6`.
- `git show` di `featSelection.ts` (righe 52-145, 180-215 e 450-560), `backgroundItemFeats.ts` (`isGrantedFeatEntry`), `clearFeatSlotConfirm.ts`, `CharacterSheetPage.tsx` (`handleClearSlotFeats` e i selettori), del test e del report del delegato.
- Nessun test lanciato. Manuali non consultati: nessuna regola di gioco nuova, tranne il fatto che Additional Lore è ripetibile, già nel `maxTakable` dei dati.
