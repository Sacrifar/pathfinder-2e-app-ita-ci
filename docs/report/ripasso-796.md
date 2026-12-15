# Ripasso PR 796

## Esito

Corretti i 25 rilievi su `claude/codex-ripasso-796`, senza commit. I percorsi nella tabella sono relativi a `src/utils/` per le funzioni e a `src/components/desktop/` per i test DOM.

## File e comportamento

| Rilievo | Esito | Intervento | Prova |
|---|---|---|---|
| 1 | Vero | featOffers.ts:44–70,260, dedizioni fino al livello del posto, inclusa l'anteprima | Rosso featOffers.test.ts:17,47, Arciere futuro e Dedizione sostituita |
| 2 | Vero | featOffers.ts:44–52, minimo tra le vie disponibili | Rosso featOffers.test.ts:25, Running Reload al 6° in entrambi gli ordini |
| 3 | Vero | featOffers.ts:77–83, copia per il selettore col livello dell'archetipo, preservata la via di classe più bassa | Rosso featOffers.test.ts:38, Assisting Shot al 4° per il Ladro e al 2° per il Guerriero |
| 4 | Vero | featOffers.ts:59,87,259, tetto nella lista e nel dettaglio preselezionato | Rosso featOffers.test.ts:53, seconda copia, terza, preselezione e illimitate |
| 5 | Vero | rogueChoices.ts:25,47, requisito al 1° e rifiuto della scelta non ammessa | Rosso rogueChoices.test.ts:12,25, Intelligenza iniziale +0, alternative di Magus e Psichico |
| 6 | Vero | preparedSlots.ts:79–125, spellOffers.ts:99, spellsPanelState.ts:205, controllo condiviso prima di imparare il secondo | Rossi spellOffers.test.ts:45–80, primo assente, troppo alto, area, TS diversi, automatico, attacco e contesto obsoleto |
| 7 | Vero | preparedSlots.ts:408–424 e spellOffers.ts:104, lista divina conosciuta anche cambiando filtro | Rossi preparedSlots.test.ts:131 e spellOffers.test.ts:91, Palla di Fuoco con e senza Sarenrae, rarità |
| 8 | Vero | spellOffers.ts:69–74, doni solo per la classe | Rosso spellOffers.test.ts:134, Erastil con Nature's Pathway nella voce Mago e Sarenrae nella voce Chierico |
| 9 | Vero | spellOffers.ts:118–120 e spellsPanelState.ts:173–191, separazione dei rituali | Rosso spellOffers.test.ts:118, Bacchanalia a livello 20 sia in lista sia in aggiunta |
| 10 | Vero | spellsPanelState.ts:173–191, progressione del repertorio della voce anche con filtro esplicito | Rossi spellOffers.test.ts:124, 88 voci di rango 5 al 4° e aggiunta di Aberrant Form, spellsPanelState.test.ts:121 fuori catalogo |
| 11 | Vero | FeatBrowser.offerte.dom.test.tsx:142, Q06 originale rinominata e caso con Mago aperto | Rosso senza anteprima, manca Advanced Arcana |
| 12 | Vero | FeatBrowser.offerte.dom.test.tsx:103,149, passa l'indice dell'occupante | Rosso senza indice, Basic Arcana selezionabile al posto della Dedizione |
| 13 | Vero | FeatBrowser.offerte.dom.test.tsx:157, Additional Lore già acquisito | Rosso bloccando anche i ripetibili |
| 14 | Vero | FeatBrowser.offerte.dom.test.tsx:123–127,176, solo valore vuoto scartato | Rosso con filter(Boolean), manca lo zero nel campione |
| 15 | Vero | FeatBrowser.offerte.dom.test.tsx:25,130 e SpellsPanel.offerte.dom.test.tsx:29,159 | Rossi con controllo di verità su 0 e false, solo 1 abilita la rilevazione |
| 16 | Vero | SpellsPanel.offerte.dom.test.tsx:163, Mentalismo con Paura negli altri posti | Rosso senza vincolo, 134 voci anziché le 3 di curriculum |
| 17 | Vero | SpellsPanel.offerte.dom.test.tsx:144–152, confronto delle righe DOM e impronta delle offerte complete intercettate | Rosso scambiando 301 e 302, Q21 sempre 905 voci, impronta 876ba63c anziché 2e94201f |
| 18 | Vero | spellOffers.test.ts:91, Chierico col talento e slot designato | Rosso cambiando il calcolo da −2 a −1, ottenuto 2 anziché 1 |
| 19 | Vero | spellOffers.test.ts:36–89, preparazioni reali per entrambi i modi | Rosso con 134 proposte a slot vuoto e coppie incompatibili |
| 20 | Vero | spellOffers.test.ts:110, indici residui e rito di rango 6 | Rosso applicando il tetto dello slot ai rituali |
| 21 | Vero | spellOffers.test.ts:156, secondo potenziamento al rango 3 | Rosso togliendo il confronto col rango, uno spazio anziché due |
| 22 | Vero | RogueModal.scelte.dom.test.tsx:67, scheda aggiornata e controllo dei grant Bardo → Mago → nessuno | Rosso ripartendo dalla scheda iniziale, selezione vuota dopo Bardo |
| 23 | Vero | rogueChoices.ts:19,25, copie degli elenchi e delle opzioni | Rosso rogueChoices.test.ts:35, riferimenti condivisi |
| 24 | Vero | FeatBrowser.offerte.dom.test.tsx:60, SpellsPanel.offerte.dom.test.tsx:77, RogueModal.scelte.dom.test.tsx:38 | Rosso in tutti e tre con assegnazione diretta, true anziché undefined dopo il ripristino |
| 25 | Vero | featOffers.ts:103, solo Quick Mount come esempio di abilità | Controllo dei due JSON, Gossip Lore è class. Nessun rosso eseguibile per il solo commento |

## Test visti rossi prima del fix

La tabella identifica i test e gli esiti osservati. Per le lacune di copertura ho provato anche le regressioni indicate, poi ho rimosso le alterazioni temporanee. Per la sola rilevazione delle impronte ho usato RILEVA=1. Le differenze di contenuto dipendono da rituali e progressione, quelle a parità di conteggio dall'inclusione della coda.

## Regole consultate

- Player Core pp. 215, 217, 223 e Player Core 2 pp. 173, 185. La Dedizione precede i talenti, spendibili in posti di classe al livello dell'archetipo. I livelli aggiuntivi vengono dal registro ricavato dal giornale Foundry. Verificato anche [Game Hunter su Archives of Nethys](https://2e.aonprd.com/Archetypes.aspx?ID=169), Running Reload all'8°. Il limite personalizzato viene da customPackLoaded.ts:53, con zero convertito in null.
- [Truffatore Mistico su Archives of Nethys](https://2e.aonprd.com/Rackets.aspx?ID=4), assente dai manuali Remaster locali. Il JSON eldritch-trickster dice «though you must meet its other prerequisites». Mago richiede Intelligence +2. Dark Archive Remastered p. 48 e Secrets of Magic p. 75 confermano le alternative di Psichico e Magus.
- Player Core p. 205, spell-combination «Each spell in the combination must be 2 or more spell ranks below the slot's rank» e «both must target only one creature or object or have the option to target only one creature or object». I due devono risolversi con lo stesso TS, con attacco magico a distanza o automaticamente.
- Player Core pp. 110–111, 121, 217. miraculous-possibility «any spell you know from the divine spell list that's at least 2 ranks lower» e cleric-dedication «You don't gain any other abilities from your choice of deity». Contano i comuni divini, i doni, le aggiunte di Incantesimi Sacri e gli altri divini appresi.
- Player Core pp. 97, 230–231, 389. Il Bardo aggiunge incantesimi del rango degli slot, i rituali hanno un percorso proprio. spell-repertoire.json rimanda a stringhe @Localize. Nessuna decisione in docs che autorizzi il repertorio anticipato. La registrazione di un incantesimo nel libro o nella lista dei preparati resta distinta dall'aggiunta al repertorio spontaneo secondo Learned Spells.

## Checklist

1. Sì, rossi indicati per le correzioni eseguibili. Il commento è verificato sui dati.
2. N.a., nessun nuovo testo per l'interfaccia.
3. N.a., nessuna nuova chiave mostrata.
4. Sì, prove con slug e identificativi Foundry, incluse le Dedizioni del Mago e Combinazione di Incantesimi.
5. Sì, livelli del posto, incrementi successivi, slot, benefici e copie conservate.
6. N.a., nessuna spunta situazionale.
7. N.a., inventario invariato.
8. Parziale, verificati i componenti condivisi in happy-dom, senza browser.
9. Sì, vie alternative conteggiate una volta sola.
10. Sì, riferimenti ricontrollati sul diff.
11. Sì, fonti e casi limite sopra.
12. N.a., advisor indisponibile.
13. N.a., nessun nuovo registro di effetti.
14. Sì, test pertinenti delle funzioni e dei lettori.
15. Sì, verificati l'offerta, il salvataggio e le funzioni che consumano gli slot.
16. Sì, controllati duplicati, concessioni, isolamento dei globali e ordine.

Altri lettori controllati: FeatBrowser, characterAtLevel, featAvailability, archetypeDedication, RogueModal, rogueEldritchTrickster, SpellsPanel, SpellBrowserModal, wizardBond, wizardCurriculumSlot, classSpellExtras, spellHeightening e spellListData.

## Non verificato e limiti

- Per la combinazione leggo il bersaglio inglese di Foundry dal pacchetto già caricato. Espressioni insolite, modalità condizionali scritte solo nella descrizione e incantesimi personalizzati privi di bersaglio strutturato non sono tutti classificabili. L'app non conosce il bersaglio concreto al tavolo. Il primo incantesimo resta preparabile singolarmente.
- Il punto 3 riguarda l'offerta. Per far contare anche la scelta aggiuntiva in un posto di classe verso il vincolo delle due acquisizioni **serve il file src/utils/archetypeDedication.ts** (isArchetypeSlotFeat, riga 376), esterno al brief. Va distinta dalla via nativa di classe. Non ho modificato il conteggio.
- Le scelte già salvate sono conservate. Non ho introdotto una migrazione né una rivalidazione delle vecchie Dedizioni in fase di ricalcolo. Il punto 10 limita il rango, non il numero di incantesimi conosciuti.
- Nessun intervento su src/data/pf2e, nessun commit. Nessuna suite completa, build o audit.

## Da ricontrollare nel browser

Browser non previsto dal brief. A 1440 e 375 px, QLV-04-bardo-L4, Incantesimi → Aggiungi incantesimo → rango 5, cercare Aberrant Form. Attese zero righe. Con Q12-bardo-composizioni-L20, in Aggiungi incantesimo cercare Bacchanalia. Attese zero righe, mentre in Rituali → Aggiungi rito la ricerca restituisce Bacchanalia.

## Decisioni richieste

Nessuna. Per il tetto di rango ho seguito la distinzione di Player Core p. 231.

## Advisor

Nessuna consultazione, strumento assente.

## Comandi eseguiti

- test:guardie: non eseguito, il brief circoscrive i test e vieta gli audit.
- `npx vitest --run --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --silent <file>` con `RILEVA=0`, 326/326 verdi in 23 file (61,44 s). Le esecuzioni intermedie hanno usato sottoinsiemi degli stessi file e, per le controprove, il filtro `-t`.
  - Funzioni in `src/utils` (file .test.ts) — featOffers, rogueChoices, spellOffers, preparedSlots, wizardBond, spellsPanelState, characterAtLevel, featAvailability, dedicationRule, rogueEldritchTrickster, wizardCurriculumSlot, archetypeDedication.duplicate, archetypeDedication.singleRemoval, archetypeDedicationInactive, archetypeFeatInactive, classFeatEntries, rogueSneakAttack.
  - Componenti in `src/components/desktop` (file .test.tsx) — FeatBrowser.offerte.dom, SpellsPanel.offerte.dom, RogueModal.scelte.dom, FeatBrowserGrantedEntry, FeatsPanel.archetype, SpellsPanel.spellshapeCasts.dom.
- `npx eslint` sui 14 file TS/TSX, uscita 0. `git diff --check` pulito.
- `npx tsc -b --noEmit` eseguito anche dopo le tre controprove finali, uscita 0.
- `npm run check:delegato -- --base lavoro/migliorie-6 --allow "src/utils/featOffers.test.ts,src/utils/rogueChoices.test.ts,src/utils/spellOffers.test.ts,src/utils/preparedSlots.test.ts,src/utils/wizardBond.test.ts,src/utils/spellsPanelState.test.ts,src/utils/featOffers.ts,src/utils/rogueChoices.ts,src/utils/preparedSlots.ts,src/utils/spellOffers.ts,src/utils/spellsPanelState.ts,src/components/desktop/FeatBrowser.offerte.dom.test.tsx,src/components/desktop/SpellsPanel.offerte.dom.test.tsx,src/components/desktop/RogueModal.scelte.dom.test.tsx,docs/report/ripasso-796.md"` verde, senza audit. Impostato `VITEST_MAX_FORKS=2` per i processi figli. Controllati 15 file, nessun residuo, parità i18n, dati Foundry intatti, tipi e lint verdi, fixture QA e nove file di test verdi. Il totale di 326 si riferisce al giro mirato, senza duplicare i test rieseguiti dallo script.

## Candidato strumento

Per i test con impronte di elenchi troncati, una prova di mutazione oltre l'ultima riga visibile rileverebbe automaticamente una coda esclusa dal confronto.

## Secondo correttivo

Base `8ae973d07` su `claude/codex-ripasso-796`. Tutti e sei i casi riprodotti in Vitest prima delle modifiche alla logica.

**Esito parziale.** Cinque correzioni, nessun falso positivo. N1 resta aperto per il vincolo sui file. Nessun commit.

### Test visti rossi prima del fix

| Rilievo | Verifica e intervento | Prova passata da rossa a verde |
|---|---|---|
| 6 | Vero. In `preparedSlots.ts` il secondo bersaglio obbligatorio esclude la combinazione anche con «and the» o «and either». | `spellOffers.test.ts` › Lock Item con Acid Grip nello slot 4, prima offerto e salvato in entrambi gli ordini. Anche Tortoise and the Hare con Slow nello slot 6 passava con il filtro di tutte le tradizioni. Ora la scheda resta identica. |
| N2 | Vero. `additionalOfferFor` in `featOffers.ts` verifica l'appartenenza originaria senza talenti aggiuntivi, entro il livello del posto. Se il livello originale è già accessibile e almeno altrettanto basso, evita la sostituzione. | `featOffers.test.ts` › il livello del Cavaliere, prima 12 invece di 10 in entrambi gli ordini. Verificati anche 9° e Dedizione futura. `FeatBrowser.offerte.dom.test.tsx` › Carica Calpestante, prima assente, ora selezionata al 10° nei posti di classe e archetipo. |
| N3 | Vero. `rogueChoices.ts` mantiene l'opzione corrente per poterla cancellare anche se non sono più soddisfatti i requisiti. Riselezionarla lascia invariata la scheda. Le nuove scelte richiedono ancora i prerequisiti al 1°. | `RogueModal.scelte.dom.test.tsx` › senza più attributi a +2, prima mancava la tendina. Ora con Int, Sag e Car sotto +2 si vede Mago, si seleziona «nessuno» e scompaiono scelta e concessione. |
| N4 | Vero. `preparedSlots.ts` riconosce «enemy» come bersaglio singolo. | `spellOffers.test.ts` › Slow e Duplicate Foe nello slot 9, prima assenti dalle offerte reciproche e senza secondo incantesimo al salvataggio. Ora entrambi gli ordini producono lo slot combinato. |
| N5 | Vero. `featOffers.ts` esclude gli ID personalizzati dalla ricerca per nome nel registro degli archetipi. | `featOffers.test.ts` › Assisting Shot personalizzato, prima offerto come l'originale al 4°. Ora soltanto l'originale compare nei posti di classe e archetipo. Verificati livello del dettaglio, prerequisiti e posto generale al 12°. |

### Fonti e lettori

Ho letto le description complete dei JSON interessati. Per le condizioni espresse in campi separati riporto il campo pertinente.

- **6 e N4** — Player Core p. 205, Spell Combination, «both must target only one creature or object or have the option to target only one creature or object». Un solo bersaglio comune, stesso TS nei casi provati, almeno due ranghi di scarto. Acid Grip e Slow hanno bersaglio «1 creature». Lock Item richiede «1 object held by 1 creature and the creature holding it» (anche Knights of Lastwall p. 94). Tortoise and the Hare richiede «1 foe, and either yourself or 1 ally» (Impossible Magic p. 168). Duplicate Foe ammette «1 enemy of level 15 or lower» (Player Core p. 327) e dice «The target can attempt a Fortitude save to disrupt the spell».
- **N2** — Player Core 2 pp. 192–193 e giornale Foundry, Trampling Charge ha prerequisito «Cavalier Dedication» e livello 10. Il 12° è l'offerta aggiuntiva del Signore dei Mammut. La frase «You are riding a mount that has a melee Strike using its legs» riguarda l'uso in gioco.
- **N3** — Eldritch Trickster, «though you must meet its other prerequisites». Wizard Dedication richiede «Intelligence +2» (Player Core p. 223). La scelta salvata resta fino alla sostituzione o alla rimozione esplicita, senza migrazioni o cambi al ricalcolo delle concessioni.
- **N5** — La distinzione è nel caricatore. `pf2e-loader.ts` unisce i cataloghi e `customPack.ts` identifica le voci personalizzate tramite `isCustomId`.

Altri lettori controllati: FeatBrowser, featAvailability, characterAtLevel, prereqValidator, featSelection, archetypeDedication, RogueModal, rogueEldritchTrickster, spellOffers, wizardBond e spellsPanelState. La verifica del bersaglio resta basata sul testo inglese di Foundry. Il livello e le condizioni del nemico concreto si verificano al tavolo.

### N1 — Vero, correzione fuori dai file assegnati

Player Core 2 pp. 173 e 185 include nel conteggio i talenti aggiuntivi presi tramite l'archetipo. Ho letto le description di Archer Dedication, Assisting Shot e Running Reload. I livelli 4 e 6 vengono dall'elenco dell'Arciere nel giornale Foundry, non dai requisiti d'uso dei due talenti.

Prova temporanea in `featOffers.test.ts` › «N1 conteggio e rimozione in posti di classe», rimossa dopo il rosso. Con un Ladro senza Dedizioni, per ogni coppia `archer-dedication` al 2°, `assisting-shot` al 4°, `running-reload` al 6° ho passato la voce di `getSlotFeats` ad `applyFeatSelection` con `source` e `slotType` di classe, indice 0. Dopo il ricalcolo ho osservato tutti e tre gli errori.

- `archer.featsCount` vale 1 anziché 3.
- `canSelectFeatWithDedicationConstraint` segnala irregolare la Dedizione del Cavaliere all'8°.
- `removeDedicationAndArchetypeFeats` lascia `UiQbjeqBUFjUtgUR` e `meQJfsKVar9tm6c9`.

Serve **`src/utils/archetypeDedication.ts`**. `isArchetypeSlotFeat` esclude i posti di classe nei percorsi di ricalcolo, verifica e rimozione (righe 376, 490, 665–666 e 746). Il selettore consegna una copia, ma `featSelection.ts` salva l'identificatore e il tipo di posto. I lettori ricaricano l'originale. Cambiare il tipo di posto occuperebbe quello sbagliato e renderebbe la scelta dipendente da Archetipo Gratuito. Occorre distinguere le acquisizioni aggiuntive dalle native, preservando il caso Monaco con Crushing Grab di `dedicationRule.test.ts`.

### Checklist del secondo correttivo

1. Sì, sette prove nuove viste rosse e poi verdi. Per N1 solo riproduzione temporanea rossa.
2. N.a., nessun testo UI aggiunto.
3. N.a., nessuna nuova etichetta.
4. Sì, Dedizioni per slug e ID Foundry, talento personalizzato con ID proprio.
5. Sì, provati livello inferiore, soglia e Dedizione futura senza eliminare scelte.
6. N.a., nessuna modifica al pannello situazionale.
7. N.a., nessuna modifica all'inventario.
8. Parziale, verificati i componenti condivisi in happy-dom. Nessun browser reale.
9. Sì per l'offerta, una voce con due vie. Il conteggio dopo il salvataggio resta aperto in N1.
10. Sì, ricontrollati diff e conteggi.
11. Sì, fonti e campi pertinenti elencati sopra.
12. N.a., Advisor indisponibile, nessuna consultazione.
13. Sì, verificato anche il secondo bersaglio di Tortoise and the Hare.
14. Sì, rieseguiti i 23 file precedenti e altri sei dei lettori interessati.
15. Sì, lettori elencati sopra, compresi quelli fuori area per N1.
16. Sì, provati omonimi, vie alternative e rimozione della concessione del Truffatore.

### Comandi e limiti del secondo correttivo

- `npx vitest --run --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --silent <file>` con `RILEVA=0`, **473/473 verdi in 29 file** (51,80 s). Ai 23 elencati nel primo correttivo ho aggiunto featPlanChoices.innatePools, generalActiveFeats, grantsDualClass, petAreaDamage, printCompanions e PetAreaDamage.dom. I giri con filtro per osservare i rossi e le ripetizioni dello script di chiusura non entrano nel totale.
- `npx tsc -b --noEmit` e `npx eslint` sui sette file TypeScript e TSX, uscita 0. `git diff --check` pulito.
- `npm run check:delegato -- --base 8ae973d07 --allow "src/components/desktop/FeatBrowser.offerte.dom.test.tsx,src/components/desktop/RogueModal.scelte.dom.test.tsx,src/utils/featOffers.test.ts,src/utils/featOffers.ts,src/utils/preparedSlots.ts,src/utils/rogueChoices.ts,src/utils/spellOffers.test.ts,docs/report/ripasso-796.md"` verde con `VITEST_MAX_FORKS=2`. Otto file nell'area autorizzata, nessun residuo, parità i18n, dati Foundry intatti, tipi e lint verdi, fixture QA e sei file di test verdi.
- test:guardie: non eseguito, nessuna PR in questo incarico. Niente suite completa, build, audit o QA in browser.
- Candidato strumento — Una prova che seleziona un talento aggiuntivo, ricalcola e rimuove la relativa Dedizione intercetterebbe la perdita della provenienza tra selettore e scheda.
