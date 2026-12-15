# Ripasso PR #794

## Quarto correttivo #801 · copie

Base `979e4d55b`. In `archetypeDedication.ts` la vecchia copia contesa copre prima una proposta vuota. Le altre proposte mantengono scelta, concedente, livello, posto e chiave del piano. Tra proposte equivalenti decide lo slug del concedente. Se tutte le proposte fissano una scelta, una completa la vecchia riga vuota e le altre vengono aggiunte. La riapertura lascia senza etichetta la scelta storica ambigua. Prima di «Svuota», `featSelection.ts` risolve le capacità residue quando entrambi i concedenti sono ancora presenti. La copia generata ha già un proprietario e quella vecchia può seguire l'unica fonte rimasta disponibile.

### Test visti rossi prima del fix

`featSelection.test.ts` ha riprodotto N1 in quattro celle. Con Aquila prima, Politica risultava addestrata al 7°. In ordine inverso era maestra ma alla seconda apertura cambiava l'etichetta della vecchia copia. N2 ha lasciato Devil e Hell dopo le due rimozioni in otto celle. Le prove incrociano entrambi i posti, entrambi gli ordini dei concedenti e, per N2, entrambe le sequenze di «Svuota». Il primo giro dopo il fix ha superato 134/134 test in `featSelection`, `rimozioneConcessi`, `repeatableGrantsOnOpen` e `backgroundRepeatableFeats`.

Altre quattro celle rosse dopo il primo intervento con due scelte fisse, Aquila e Duellante Aldori («for Dueling Lore»). Una delle due restava addestrata. Dopo il completamento della vecchia riga, entrambe sono a maestro al 7° e stabili dopo due aperture. I 153 test su sei file, inclusi `concessioniCoppie` e `importCycles`, sono passati. N2 usa il Guerriero al 2° di R7e e la casella del piano per compilare Hell.

Player Core p. 252 e JSON Additional Lore, «At 3rd, 7th, and 15th levels» per gli aumenti. Eagle Knight indica «for Politics Lore», Rogue «You gain a skill feat», Chelaxian Scion include «Devil Lore, Hell Lore». Altri lettori controllati: `prepareStoredCharacter`, `migrateFeatIds`, `applyGrantedFeats`, `setFeatPlanChoice`, `planGrantedFeatRemoval`, `grantsLeavingWith`, `rescueGrants`, `clearFeatSlotConfirm`, `ancestryBackgroundEffects`. Verifiche integrate e checklist nel quarto correttivo di `ripasso-795.md`.

## Esito

**Unione con L2** — Per il rilievo 4, `SkillTrainingModal.tsx:30–40` conta le scelte piene e delega a `skillActions.ts:68,83–125` la gestione delle posizioni, il subentro della prima scelta oltre il limite e il salvataggio senza vuoti finali. I tre casi DOM di Natura e le due nuove prove in `skillActions.test.ts` sono passati da rossi a verdi. Vitest con due fork al massimo, otto file, **105/106 verdi**. Resta rosso «abilità iniziali, investigatore» in `CharacterSheetPage.statActions.dom.test.tsx:287,562–563` perché `picks.length` conta anche il posto appena liberato. Chiesta autorizzazione per aggiornare il test L2, lasciato invariato. Superati `npx tsc -b --noEmit`, ESLint sui tre sorgenti e `git diff --check`.

**Verifica finale L2** — Con l’autorizzazione del coordinatore, il test delle abilità iniziali ora conta solo le caselle piene in `check()` e nel ciclo di riempimento e ignora `''` quando cerca un’abilità da selezionare o deselezionare. Vitest su otto file con al massimo due fork, **106/106 verdi**, incluso «abilità iniziali, investigatore». ESLint superato su `CharacterSheetPage.statActions.dom.test.tsx`.

Fatto sul branch `claude/codex-ripasso-794`, senza commit. Quattro correzioni di comportamento e cinque interventi sui test. Tutti i riferimenti di riga riguardano il worktree finale. I file sono in `src/utils/` salvo il modale e il suo test DOM, in `src/components/desktop/`.

| Rilievo | Esito | Cosa hai fatto (file e riga) | Prova |
|---|---|---|---|
| 1. Copie di Dedizioni diverse senza `grantedBy` | Vero | `archetypeDedication.ts:81,488–530,551` ricostruisce i collegamenti all'apertura e alla rimozione. Abbina una copia per regola, tiene conto di livello, chiave del piano, Conoscenza fissa e slot. Protegge il background del 1° livello. | `rimozioneConcessi.test.ts:200–223`, R7 in entrambe le direzioni, R7b a pari livello e R7c dopo migrazione. Visti rossi. |
| 2. Talento condiviso | Vero | `archetypeDedication.ts:561–580` restringe le copie con `grantsLeavingWith`, poi usa `planGrantedFeatRemoval` di «Svuota». La copia trasferita conserva le formule e segue il nuovo concedente per livello, slot e chiave. È esclusa dagli ID rimossi. | `rimozioneConcessi.test.ts:243–262`, R9 con etichetta, senza e dopo riapertura. Rossi senza trasferimento. Verificata anche la rimozione dell'ultimo concedente. |
| 3. Concessione dinamica | Vero | `archetypeDedication.ts:475–484` legge il flag della regola e risolve la risposta salvata tramite `getFeatChoiceValue` e `resolveGrantedFeat`. | `rimozioneConcessi.test.ts:225–236`, R8 rosso per slug, ID Foundry, UUID e vecchia risposta posizionale. |
| 4. «Applica» sposta Natura | Vero | `SkillTrainingModal.tsx:71–88,116` conserva le posizioni, conta solo le scelte piene e occupa il primo posto libero. `skillTrainingSlots.ts:166–176` elimina solo i vuoti finali nel salvataggio comune. | `SkillTrainingModal.positions.dom.test.tsx:19–49`, tre rossi sul modale iniziale. Verificati clic, contatore, JSON, riapertura e grado. |
| 5. D11 e R4 | Vero | `rimozioneConcessi.test.ts:151–182,196,238` deriva le attese dalle regole fisse del catalogo, verifica il parser, ciascun bonus, le molteplicità e l'intero elenco finale. | D11 rosso col parser che salta Aldori, R4 rosso con la concessione omessa in applicazione. |
| 6. R5 e R5b | Vero | `rimozioneConcessi.test.ts:271–292` personalizza la Conoscenza di Library Dweller e verifica scelta e grado prima e dopo. | Entrambi rossi simulando la perdita della copia originaria. |
| 7. E7 | Vero | `rimozioneConcessi.test.ts:433–444` usa lo stesso talento e lo stesso livello, inverte i bonus e isola a turno chiave e tipo di slot. | Entrambe le varianti rosse disattivando i due criteri in `grantOwnership.ts:30,32`. |
| 8. E8 | Vero | `rimozioneConcessi.test.ts:446–453` distingue Mining e Sailing, verifica anche il grado superstite. | Rosso togliendo sempre la prima copia e, nel verso opposto, sempre l'ultima. |
| 9. Premessa del Guerriero | Vero | `caselleAddestramento.test.ts:30–33` verifica tre posti di classe prima di Intelligenza, come `src/data/pf2e/classes/fighter.json:226–228`, e almeno tre caselle nella fixture. | Rosso simulando quattro posti di classe. Il vecchio confronto sul totale avrebbe accettato anche quattro. |

## Comandi eseguiti

Solo Vitest mirato con `--run` e `--poolOptions.forks.maxForks=2`. Le esecuzioni intermedie sono riassunte qui per distinguere i guasti provocati dal risultato finale.

| Selezione | Risultato |
|---|---|
| R7, R8, R9 iniziali | 8 falliti su 8 |
| D11, R4, R5, R5b, E7, E8, premessa Guerriero e DOM con guasti | 11 falliti su 12. Togliere sempre la prima copia funziona quando si chiede proprio la prima. |
| Addestramento, cinque file | 42/42 verdi |
| Rimozioni, prima versione | 56/56 verdi |
| R7–R9 ampliati ed E8 con guasti | 10 falliti su 13 |
| Stato integrato, 19 file | **364/364 verdi** in 46,63 s |

Comando finale riproducibile

```text
npx vitest --run src/utils/rimozioneConcessi.test.ts src/utils/archetypeDedication.test.ts src/utils/archetypeDedication.removal.test.ts src/utils/archetypeDedication.singleRemoval.test.ts src/utils/backgroundRepeatableFeats.test.ts src/utils/dedicationRule.test.ts src/utils/customSlotRemoval.test.ts src/utils/featActions.test.ts src/utils/innateSpellRemovalReset.test.ts src/utils/itemArchetypeRemoval.test.ts src/utils/repeatableGrantsOnOpen.test.ts src/utils/clearFeatSlotConfirm.test.ts src/utils/alchemicalCraftingFormulas.test.ts src/utils/planChoices.test.ts src/utils/caselleAddestramento.test.ts src/utils/skillTrainingSlots.test.ts src/components/desktop/SkillTrainingModal.positions.dom.test.tsx src/components/desktop/skillTrainingSorcererDedication.dom.test.tsx src/components/desktop/skillTrainingOverLimit.dom.test.tsx --poolOptions.forks.maxForks=2 --silent
```

`git diff --check` pulito. Nessuna modifica residua in `grantOwnership.ts` dopo le prove.

## Test visti rossi prima del fix

- `rimozioneConcessi.test.ts` › R7, R8 e R9 sul codice iniziale, otto casi falliti. Persa la Conoscenza superstite o il suo grado, Medicina di Battaglia ancora presente, nessuna copia per l'Erborista.
- D11 con il risultato del parser vuoto per Aldori, R4 senza applicare la sua concessione. Entrambi rossi.
- R5 e R5b senza protezione del background. Il ricalcolo rimetteva Library Lore al posto di Mining.
- E7 con chiave e slot disattivati e concessi in ordine inverso. E8 togliendo sempre il primo concesso, col secondo concedente rimosso.
- `caselleAddestramento.test.ts` › premessa del Guerriero con una casella di classe in più simulata nel test, quattro invece di tre.
- `SkillTrainingModal.positions.dom.test.tsx` › Applica in tre varianti sul codice iniziale. Natura passava sempre in prima posizione.
- Secondo giro di prove. R7b rosso senza confronto della Conoscenza fissa, R7c rosso con la copia in più alla riapertura, R8 rosso anche per le scelte posizionali senza risoluzione dinamica, R9 rosso senza trasferimento. E8 rosso anche togliendo sempre l'ultimo bonus.

## Dati e altri lettori

Le descrizioni Foundry distinguono «for Dueling Lore» (Aldori) e «Cheliax Lore, Devil Lore, Hell Lore» (Rampollo). Additional Lore permette più copie con scelte diverse. Rogue Dedication dice «You gain a skill feat» e la regola punta a `skillFeat`. Alchemical Crafting indica «four common 1st-level alchemical items». Per l'Erborista il legame con questo talento è nel `GrantItem`. La descrizione specifica «You remember herbal item formulas and don't need a formula book for them». Nessuna variazione alle regole di gioco o ai dati Foundry.

Altri lettori controllati: `featActions.ts`, `customSlotRemoval.ts`, `backgroundItemFeats.ts`, `featSelection.ts` (applicazione, migrazione dei ripetibili, «Svuota»), `featPlanChoices.ts`, `prepareStoredCharacter.ts`, `alchemicalCraftingFormulas.ts`, `featurePlanChoices.ts`, `recalcAbilitiesSkills.ts`, `levelSections.ts:712–725`, `CharacterSheetPage.tsx:379–384,724–727`.

## Limiti e non verificato

- Se su una vecchia scheda mancano tutte le informazioni che distinguono due copie equivalenti, resta l'ordine di acquisizione. Una concessione dinamica richiede la risposta salvata o il collegamento al concedente. Per la sola rimozione di uno slot extra su una scheda mai migrata, se mancano entrambi dopo che il chiamante ha già eliminato la Dedizione, serve il file `src/utils/customSlotRemoval.ts:69–70` per passare la riga originale. Il normale percorso di apertura ricostruisce prima il legame.
- D11 e R4 usano un Ranger per Hunt Prey. Per Familiar Master il test simula il requisito soddisfatto sull'input della concessione, perché la scheda non produce `self:has-familiar`. L'attivazione di quel predicato resta fuori dalla prova. I casi E7 ed E8 sono schede sintetiche per collaudare la rimozione di copie altrimenti indistinguibili.
- Per aggiornare la descrizione del salvataggio compatto e della vecchia rimozione per nome serve il file `docs/MAPPA-APP.md` §2.9, escluso dal brief.
- `test:guardie` non eseguito. Come richiesto, niente suite completa, build, audit, `test:isolated`, `check:delegato`, lint o browser. Saltato `npx tsc -b --noEmit` perché la configurazione copre tutto `src` ed è un controllo pesante. Nessuna CI avviata.

## Da ricontrollare nel browser

A 1440 e 375 px, aprire `scripts/qa/fixtures/bb1/BB1-ladro-scelte-L1.json`. Nel piano del 1° livello aprire «Addestramento abilità» (0/9), selezionare Società e Natura, premere «Applica» (2/9). Riaprire, togliere Società, applicare e riaprire. Attesi 1/9 e Natura ancora selezionata. Le singole posizioni sono raggruppate nella UI, quindi la posizione 3 è controllata sul valore salvato dal modale nel test DOM.

## Checklist

1. Sì, rossi osservati come sopra.
2. N.a., nessun testo nuovo.
3. N.a., nessun nome mostrato in più.
4. Sì, slug, ID e UUID provati. D11 e R4 comprendono Witch's Charge.
5. Sì, discesa al 5° e risalita al 20° con fonte al 10°.
6. N.a., nessun effetto situazionale.
7. N.a., inventario invariato.
8. Parziale, modale condiviso provato in DOM, nessuna misura nel browser.
9. Sì, il bonus condiviso rimane singolo e la migrazione riconosce le copie esistenti.
10. Sì, conteggi e file verificati sul risultato integrato.
11. N.a., correzione di collegamenti e salvataggio, nessuna nuova regola da manuale.
12. N.a., advisor non disponibile.
13. N.a., nessuna estensione di una regola di gioco.
14. Sì per i 19 file pertinenti indicati, con i limiti del brief.
15. Sì, lettori elencati sopra.
16. Sì, copie, chiavi del piano, ordine inverso e casi oltre il limite.

## Advisor

Nessuna consultazione, strumento non disponibile.

## Decisioni richieste

Nessuna.
