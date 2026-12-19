# Seconda classe (Dual Class), PR 5: slot dei talenti di classe della seconda classe

## Esito
Fatto. Con la Classe Doppia accesa, a ogni livello in cui la seconda classe prende un talento di classe c'è uno slot in più, «Talento di classe (Guerriero)». Il selettore ha i talenti della seconda classe e, come lo slot di classe, quelli di archetipo. Il talento si salva con `slotType: 'secondClass'`. Con la variante spenta resta nella lista ma non conta, e torna quando la si riaccende (invariante del builder).

La regola (GMG pp. 192-193): «A dual-class character gains the class feats and class features for both classes at each level». Per questo lo slot segue i livelli dei talenti di classe della seconda classe:
- Guerriero + Chierico: niente slot del Chierico al livello 1 (il Chierico prende talenti dal 2);
- Chierico + Guerriero: al livello 1 c'è solo lo slot del Guerriero.

La PR sta **sopra la #633** (PR 4), che sta sopra #628, #625 e #623: va unita dopo di loro.

## File e comportamento
- `src/utils/levelingSchedule.ts`:
  - `getAllFeatSlotsUpToLevel` riceve la seconda classe e aggiunge gli slot `secondClass` ai suoi livelli di talento di classe. Lo fa solo con la variante accesa e con la seconda classe diversa dalla prima;
  - nuovo `getCharacterFeatSlots(character, withExtras)`, l'unica fonte degli slot del personaggio: lo usano il piano e la stampa (`featSlotRows`), la rimozione degli slot custom (`customSlotRemoval`) e il conteggio degli slot standard nella pagina. Prima ognuno passava solo `classId`.
- `src/utils/featSlotRows.ts`: ordine del piano ancestry, class, **secondClass**, general, archetype, skill. Lo slot della seconda classe prende solo le voci con il suo `slotType`, come quello di archetipo.
- `src/utils/featSlotUsage.ts`: `isInactiveArchetypeFeat`, unico punto della regola, spegne anche un talento dello slot della seconda classe con la Classe Doppia spenta. I talenti concessi da quel talento lo seguono, con la stessa ricorsione dell'Archetipo Gratuito.
- `src/components/desktop/levelSections.ts`: riga `secondClassFeat` con l'etichetta «Talento di classe ({classe})» e l'icona dei talenti di classe; apre il selettore `secondClassFeat`. Desktop e mobile usano lo stesso piano.
- `src/components/mobile/MobileCharacterSheet.tsx`: l'espressione regolare che riconosce le righe dei talenti scelti (apertura in sola lettura, S10) accetta anche `secondClassFeat…`.
- `src/pages/CharacterSheetPage.tsx`:
  - tipo di selettore `secondClassFeat`: il FeatBrowser riceve la seconda classe come `classId` e un titolo con il suo nome;
  - una sola mappa selettore → slot (`FEAT_PICKER_SLOT` in `featSelection.ts`) per scelta, rimozione e svuotamento; prima ce n'erano tre copie;
  - un talento dello slot della seconda classe, riaperto dalla sua riga, riapre il selettore della seconda classe. Prima avrebbe aperto quello della prima e risalvato il talento come `class`.
- `src/components/desktop/FeatBrowser.tsx`: prop `kindTitle` per il tipo di slot nel titolo.
- `src/components/desktop/FeatsPanel.tsx`: la nota dei talenti inattivi dice «Inattivo: Classe Doppia disattivata» anche per lo slot della seconda classe.
- Stampa: `PrintPage2.tsx` ha l'etichetta «Talento di classe (2ª classe)» (`builder.secondClassFeatShort`); `printLayoutPages.ts` mette lo slot a destra con quelli di classe e archetipo.
- `src/utils/prereqValidator.ts`: un prerequisito che la prima classe non soddisfa, o su cui dà solo un avviso, si ricontrolla sul personaggio visto con la seconda classe come classe (`secondaryClassModalView`, memorizzato per personaggio come le altre cache). Vale se lo soddisfa una delle due classi, perché il personaggio ha i privilegi di entrambe. Conta solo un «sì» pulito della seconda classe: un suo avviso («non verificabile») non ribalta un «no» verificato della prima (Barbaro furia + Guerriero non diventa un «dragon instinct» solo perché la vista del Guerriero non ha una specializzazione da confrontare). Un solo meccanismo copre musa, ordine, istinto, privilegi (`CLASS_FEATURE_PREREQS_MAP`), Vendicatore e simili. Senza, nel selettore della seconda classe molti talenti sarebbero nascosti.
  - Il confronto per nome delle specializzazioni («dragon instinct», «maestro muse»…) ora guarda anche il tipo: una specializzazione di un altro tipo non lo soddisfa (l'eidolon drago dell'Evocatore non è un «dragon instinct»). Il ricontrollo con la seconda classe rendeva il caso frequente; prima valeva già per un Evocatore con la Dedizione del Barbaro. I tipi il cui nome non contiene nessuna delle parole note (Ordine, Causa, Patrono, Vantaggio del Cacciatore, Metodologia…) restano al solo confronto per nome, come prima.
- `src/utils/featAvailability.ts`: `isOwnClassDedication` conta anche la seconda classe attiva (Guerriero + Mago non può prendere la Dedizione del Mago).
- `src/types/character.ts`: `slotType` ha `'secondClass'`. `migrateCharacter` non lo riscrive: riempie `slotType` solo se manca, e la `source` resta `class` (test di salvataggio e ricarica).
- Stringhe nuove: `builder.secondClassFeat` (EN «Class Feat ({class})», IT «Talento di classe ({class})») e `builder.secondClassFeatShort` (EN «Class Feat (2nd class)», IT «Talento di classe (2ª classe)»).

## Comandi eseguiti (con risultato)
- `npx tsc -p tsconfig.json --noEmit`: pulito.
- `npx eslint` sui 20 file toccati: pulito, a parte un avviso preesistente (`FeatsPanel.tsx:145`, dipendenze di `useMemo`).
- `npx vitest run` (`maxForks=2`):
  - `secondaryClassFeatSlots.test.ts` (14) e `CharacterSheetPage.secondClassFeat.dom.test.tsx` (1), nuovi;
  - rilanciata dopo l'ultima modifica al validatore (stessi gruppi più `prerequisit*`, `unmetFeatPrereqs`, `classSpecial*`): 73 file, 3444 verdi, 30 saltati; `tsc` ed `eslint` sui file toccati di nuovo puliti;
  - dopo la correzione del tipo di specializzazione: `prereq*`, `prerequisit*`, `unmetFeatPrereqs`, `featAvailability*`, `FeatBrowser*`, `classSpecial*`: 32 file, 567 verdi;
  - area: `featSlotRows`, `featSelection`, `featSlotUsage`, `prereqValidator*`, `featAvailability*`, `customSlotRemoval`, `printLevels`, `printLayout*`, `printPages*`, `levelingSchedule`, `archetypeDedication*`, `freeArchetype*`, `qaFixtures`, `secondaryClass*`, `projectionMark`, `levelSections*`, `FeatsPanel*`, `FeatBrowser*`, `featBrowserLogic`, `ClassModalHost*`, `MobileCharacterSheet*`, `print/*`, `CharacterSheetPage*`: 54 file, 3015 verdi, 30 saltati (già presenti in `qaFixtures`).
- `audit:effects`, suite completa e build: non lanciati in locale (CI).
- test:guardie: vedi in fondo.

## Checklist
1. Test rosso prima del fix: sì (sezione sotto).
2. Stringhe in entrambe le lingue: sì, due chiavi nuove.
3. Nomi inglesi nell'interfaccia: no (il nome della classe è localizzato).
4. Slug e `_id`: la scelta salva `rawId || id` come gli altri slot; il test cerca per tutte e due.
5. Livello: lo slot segue i livelli della seconda classe; scendendo di livello il talento resta e torna risalendo (test).
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati: si salva solo la voce del talento con il suo `slotType`; lo slot esce dal calendario.
8. Desktop e mobile: stesso `buildLevelSections`; sul mobile l'apertura in sola lettura riconosce la riga nuova.
9. Doppia applicazione: lo slot della prima classe e quello della seconda prendono voci diverse (test di scelta, sostituzione e svuotamento).
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: GMG pp. 192-193.
12. Advisor: vedi sotto.
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì (elenco sopra).
15. Tutte le strade dello stesso dato: piano desktop e mobile, selettore (dalla riga e dal talento già scelto), rimozione, svuotamento, slot custom, stampa, salvataggio e ricarica, variante spenta e riaccesa, livello giù e su.
16. Collisioni: il tipo `secondClass` è nuovo e confrontato per uguaglianza. Gli slot di classe usano `slotType === 'class'` o la `source` solo quando lo `slotType` manca, quindi non prendono le voci della seconda classe.

## Test visti rossi prima del fix
- Senza gli slot nel calendario: 7 test su 11 di `secondaryClassFeatSlots.test.ts`. Resta verde «senza Classe Doppia… nessuno slot», insieme ai tre dei prerequisiti.
- Senza lo spegnimento con la variante: «variante spenta: il talento resta ma è inattivo…».
- Senza il secondo controllo dei prerequisiti: «la musa della seconda classe…» e «un privilegio della seconda classe…».
- Senza la seconda classe in `isOwnClassDedication`: «la Dedizione della seconda classe non si può prendere».
- Senza la riapertura dal talento: il test DOM della pagina.
- Senza il controllo del tipo di specializzazione: «la specializzazione di un'altra classe non soddisfa per nome» (eidolon drago preso per «dragon instinct»).
- Con la seconda classe accettata anche con un avviso (condizione di prima): «un «no» verificato della prima classe non diventa un avviso per la seconda».
- Con i talenti concessi esclusi dalla ricorsione (segnaposto temporaneo, poi tolto): «i talenti concessi da un talento dello slot della seconda classe lo seguono».
- Il test del piano a variante spenta descrive il comportamento esistente (riga senza slot), non un codice nuovo: non ha una prova del rosso.

## Da ricontrollare nel browser
Fixture `scripts/qa/fixtures/DC2-guerriero-mago-L5.json` (Guerriero + Mago). Ogni riga va fatta a 1440 e a 375 px, in IT e in EN.
1. **Piano, livelli 1-5.** Atteso:
   - dove il Mago prende un talento di classe compare «Talento di classe (Mago)» (EN «Class Feat (Wizard)»), sotto il talento di classe del Guerriero;
   - icona dei talenti di classe.
2. **Riga «Talento di classe (Mago)» del livello 2.** Atteso:
   - il selettore ha il titolo «Talento di classe (Mago) – Livello 2» e mostra i talenti del Mago (più quelli di archetipo);
   - scelto un talento, la riga lo mostra e quella del Guerriero resta com'era.
3. **Il talento scelto, riaperto dalla riga.** Atteso: selettore del Mago; «Rimuovi» lo toglie, «Svuota» toglie solo i talenti degli slot del Mago.
4. **Varianti, Classe Doppia spenta.** Atteso:
   - la riga «Talento di classe (Mago)» sparisce; al suo livello il talento resta come riga «Talento aggiunto» (riga senza slot, come un talento di archetipo con l'Archetipo Gratuito spento);
   - nella scheda Talenti il talento c'è, segnato «Inattivo: Classe Doppia disattivata»;
   - riaccesa, il talento torna nella riga «Talento di classe (Mago)» e la riga «Talento aggiunto» sparisce.
5. **Stampa, pagina 2.** Atteso: «Talento di classe (2ª classe)» con il nome del talento, nella colonna destra. Con anche l'Archetipo Gratuito acceso, nei livelli pari la colonna destra ha tre slot: controllare che la cella non trabocchi (se serve compare «+N»).
6. **Selettore del Mago, Dedizione del Mago.** Atteso: non disponibile (classe propria). Nel selettore del Guerriero anche la Dedizione del Guerriero resta non disponibile.
7. **Classe Doppia spenta, riga «Talento aggiunto» del talento del Mago (e lo stesso dalla scheda Talenti).** Atteso: si apre il selettore del Mago, titolo «Talento di classe (Mago)», con il talento selezionato; sostituirlo lo tiene nello slot del Mago (resta inattivo finché la variante è spenta).
8. **Barbaro (furia) + Guerriero, slot di classe del Barbaro al livello 2.** Atteso: Draconic Arrogance non disponibile («dragon instinct»).

## Decisioni e limiti (per il coordinatore)
- **Talenti di archetipo nello slot della seconda classe:** ammessi, come nello slot di classe. Le Dedizioni contano come talenti di classe propri (`isArchetypeSlotFeat`: lo slot non è `archetype`).
- **Cambio di seconda classe:** i talenti dello slot restano e restano attivi, come quelli della prima classe dopo un cambio di classe. Non c'è un segnale «talento di un'altra classe» per nessuna delle due.
- **Prerequisiti:** «soddisfatto da una delle due classi» è la lettura del GMG («all the class features of both classes»). Il secondo controllo gira solo quando il primo non basta, quindi non cambia nulla per chi non usa la variante.
- **Seconda classe tolta con un talento nel suo slot:** la voce resta (invariante del builder), inattiva, come riga «Talento aggiunto». Riaperta, apre il selettore `secondClassFeat` senza classe: titolo generico «Talento di classe» e talenti di classe non filtrati per classe. Caso raro, lasciato così: scegliendo di nuovo la seconda classe la voce torna nel suo slot.
- **Fuori ambito, preesistente:** nel confronto per nome delle specializzazioni `requiredSpecName.includes(charSpecNameIt)` è sempre vero se la specializzazione non ha `nameIt` (stringa vuota). Non toccato qui.
- **Alla PR 6 (B):** gradi e competenze iniziali con il massimo, e i talenti di abilità e gli aumenti in più del Ladro come seconda classe (il GMG li cita: «extra skill feats and skill increases for rogues»).
- **Alla PR 7 (C):** rilevatori per classe che leggono solo la prima classe:
  - `championSimpleFeats.ts:348`, `investigatorSimpleFeats.ts:343`, `thaumaturgeSimpleFeats.ts:350`, `wizardSimpleFeats.ts:227/240`: contano solo gli slot `class`;
  - l'archetipo di classe della seconda classe (`classArchetypeDedication.ts:158`, la Dedizione imposta nello slot del livello 2);
  - il filtro degli impulsi del Cineticista come seconda classe (`FeatBrowser.tsx`, elementi dalla specializzazione della prima classe);
  - i privilegi che concedono talenti dalla seconda classe (`computeClassGrantedPrerequisite`, solo la prima).

## Lezioni / candidati
Nessuna lezione nuova.
Candidato hook: `npx eslint $(cat elenco.txt)` → B4 lo blocca (vede il file dell'elenco e la parentesi come percorsi mancanti); passare i percorsi in chiaro.

## Advisor
1. Prima di scrivere. Cambiato:
   - un helper unico per gli slot invece di tre chiamanti che passano solo `classId`;
   - tutte le mappe selettore → slot della pagina (scelta, rimozione, svuotamento, riapertura dal talento);
   - verifica di `migrateCharacter` con un test di salvataggio e ricarica;
   - prerequisiti della seconda classe nel selettore;
   - rilevatori per classe lasciati alla PR 7 e dichiarati.
2. Revisione finale. Cambiato:
   - il falso positivo incrociato dei prerequisiti di specializzazione (Barbaro furia + Evocatore eidolon drago soddisfaceva «dragon instinct»): corretto con il controllo del tipo, test nuovo;
   - riapertura da un talento già scelto: tutti i chiamanti che aprono da una voce esistente (piano desktop e mobile, scheda Talenti) passano l'indice della voce; le righe dei talenti del background non passano l'indice ma non sono mai della seconda classe;
   - due frasi del report non provate: test sui talenti concessi che seguono lo slot spento e sul piano a variante spenta; ricetta 4 corretta (il talento resta come «Talento aggiunto», la riga non sparisce del tutto).
3. Prima di dichiarare finito. Cambiato:
   - il ricontrollo sulla seconda classe accettava un suo «sì con avviso» sopra un «no» verificato della prima (Barbaro furia + Guerriero passava «dragon instinct»): ora conta solo un «sì» pulito, test nuovo;
   - test sulla Dedizione della prima classe con la variante accesa;
   - titolo del selettore senza «()» quando la seconda classe non c'è più; ricette 7 e 8; limite della seconda classe tolta dichiarato;
   - area dei 54 file rilanciata dopo l'ultima modifica al validatore.

test:guardie (su a9171ee93, con la #633 e `lavoro/migliorie-6` 4d74a5749 dentro, checkout pulito): tutta verde in 536 s (principale 82 file, 4715 verdi e 30 saltati; audit 12 file, 160; isolati 2 file, 7). `check:delegato` senza `--audit`: ESITO VERDE (`tsc -b` 0 errori, fixture QA verdi, chiavi i18n allineate, dati intatti).
