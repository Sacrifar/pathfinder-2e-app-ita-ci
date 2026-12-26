# Integrazione a [difetti-4c-codex.md](difetti-4c-codex.md)

## Secondo correttivo, già nel ramo a 319cb5d31

Nel selettore, `isFeatTaken` e `getOwnedFeatIds` ignorano le concessioni sospese. `FeatBrowser` passa le regole della variante e usa lo stesso insieme per filtro e «Seleziona». Resta il blocco del talento manuale nello spazio di Archetipo Gratuito spento. Per le vecchie schede senza riga del racket, `plannedEldritchDedication` segnala a `dropRemovedDedicationChoices` che la fonte è ancora in piano. Mente e trucchetto del Sensitivo sopravvivono allo spegnimento e alla riapertura. Prove ripetute in `FeatBrowser.offerte.dom` e `featPlanChoices.banco`.

## Terzo correttivo, concessioni sospese della seconda classe

Guerriero umano di 10°, Ladro come seconda classe, Truffatore Mistico, Druido. Spenta Classe Doppia, Multitalented al 9° concedeva solo la risposta. Ora arriva la Dedizione al 9° e addestra in Natura. All'8° sparisce l'effetto, al 9° torna, alla riaccensione convivono le due copie e l'ordine della prima resta intatto. «Sfoglia» consente «Aggiungi» e la selezione a mano non riscrive la concessione del racket. Fonti verificate nelle descrizioni Foundry e in Player Core, Multitalented p. 65 «You gain a 2nd-level multiclass dedication feat», Druid Dedication p. 218 «Choose a druidic order». È una correzione di possesso e conservazione, senza modifiche ai dati di gioco.

### Lettori e verdetto

La colonna centrale dice se la voce sospesa conta per la decisione. «Sì → no» indica un errore corretto. «No» indica un'esclusione corretta già presente. «Salva» indica che è giusto conservare la voce o i suoi indici, senza attribuirle effetti. La regola rimane in `isInactiveSecondClassGrant`. `getOwnedFeatEntries` la applica per il piano intero, inclusi i livelli futuri. Dove serve l'indice originale il controllo avviene sulla singola riga. I percorsi di scrittura conservano la lista intera.

| Lettore | Conta | Verdetto e prova |
| --- | --- | --- |
| `featAvailability.isFeatTaken` | No | Giusto anche per slug e ID, blocco manuale gratuito invariato. |
| `heritageFeatChoices.getOwnedFeatIds` | No con regole | Il selettore le passava già. Se omesse, considerava spenta anche una variante accesa. Il personaggio è ora obbligatorio nella firma e nelle sette chiamate della certificazione. |
| `FeatBrowser`, filtro e `isSlotFeatSelectable` | No | Possesso comune, sostituzione del retaggio esclusa, prova DOM offerte. |
| `FeatsPanel.alreadyTaken` | Sì → no | Ora usa `isFeatTaken`. In DOM «Aggiungi» era disabilitato. Controlli con variante accesa e posto gratuito spento. |
| `featAvailability.isFeatAvailableForCharacter` | Sì → no | Il limite di un talento personalizzato contava una copia in più. |
| `featOffers`, `getSlotFeats`, prerequisiti del posto | No | Elenco e selezionabilità usano possesso o vista al livello. Confronto prima e dopo Multitalented. |
| `prereqValidator`, `getPrerequisiteCharacter` | No | Normalizzano le voci e valutano sulla vista valida. Controllati anche con gli audit. |
| `characterAtLevel`, `planRecalc`, `characterWithoutEntry` | Salva | Proiezioni prima del filtro per gli effetti. |
| `featSlotUsage.isInactiveArchetypeFeat` | No | Le righe sospese sono inattive anche nel controllo ricorsivo dei concedenti. |
| `getActiveFeats`, `getFeatsInPlay`, `getEffectiveFeats` | No | Varianti, livello ed effetti secondo il rispettivo contratto. |
| `characterHasFeatId`, `characterHasEffectiveFeatId` | No | Stessa esclusione nel confronto degli alias. |
| `getSetAsideFeats`, `withValidFeats`, `ignoredFeats`, `getRedundantFeats` | No | Separano gli effetti e riuniscono i dati salvati. |
| `invalidMuseGrants` | No | Cerca il genitore Multifarious Muse e la sua concessione specifica. |
| `occupiesFeatSlot`, `isSpecializationGrantTag` | No | Le concessioni prodotte sono bonus o hanno il contrassegno di specializzazione. |
| `featSlotRows.featsForSlots`, `getFeatSlotRows` | No | Il confronto sui posti copre i livelli 1–10. |
| `findOpenSlotFeatIndex`, `openedFeatTarget` | No | Cercano gli occupanti effettivi e poi l'indice nella scheda. |
| `clearableSlotFeats`, `customSlotRemoval.findFeatInExtraSlot` | No | Una concessione sospesa non è un posto manuale da cancellare. |
| `featActions`, `applyFeatInnateSpellSelection` | Salva | Usano il posto o la riga aperta. Le concessioni restano protette. |
| `featSelection.applyFeatSelection` | Sì → no | La selezione con risposte aggiornava la copia del racket invece di crearne una personale. |
| `featSelection.addMissingRepeatableGrants` | Salva | In apertura recupera anche il bonus saltato perché coperto da una sospesa. Prima la risposta salvata restava senza Dedizione. |
| `grantOwnership.proposeGrants`, `applyGrantedFeats`, `grantsOf` | Sì → no | La ricerca altrove impediva la concessione al 9°. |
| `grantOwnership.restoreSharedGrants`, `keepSharedGrants` | Sì → no | La copia rimossa non ritornava come concessione di Multitalented. |
| `planGrantedFeatRemoval`, `collectGrantedFeats`, `grantsLeavingWith` | Sì → no | Per la cascata si cercano i genitori nel piano posseduto, si scrive nel piano completo. Prove di rimozione e ripristino. |
| `archetypeDedication.linkLegacyGrants` | Sì → no | La Dedizione del Lottatore si attribuiva un vecchio bonus senza fonte. |
| `removeSingleDedicationEntry` | Sì → no | La copia sospesa faceva credere a due Dedizioni disponibili. |
| `removeDedicationAndArchetypeFeats` | Sì → no | La rimozione preserva la sospesa e segnala correttamente gli ID rimossi. |
| `clearFeatSlotConfirm.summarizeClearSlot` | Sì → no | «Svuota» indicava erroneamente la Dedizione come trattenuta. |
| `backgroundItemFeats.isGrantedFeatEntry` | Sì → no | La sola fonte sospesa bloccava la rimozione di un bonus orfano. |
| `hasOnlyGrantedCopies` | Sì → no | Una concessione sospesa da sola non equivale a possedere solo copie concesse. |
| `withoutRemovedFeat` | Salva | Rimuove le sole copie personali, segue la cascata comune. |
| `reconcileDedicationTracking`, `dedicationPlan` | No | Tracciamento sulle voci attive, verificato nel confronto. |
| `pruneGrantedDedicationTracking` | Salva | Dopo la riconciliazione elimina solo riferimenti superati. |
| `characterSelections.applyClassSpecializationSelection` | Sì → no | Il controllo di copertura saltava i talenti della prima classe. Prova Inventore. |
| `ensureSpecializationGrantedFeats`, `hasCoveringGrantedFeat` | Sì → no | Stesso difetto al ricalcolo, verificato con Shield Block. |
| `ensureClassArchetypeDedication` | Sì → no | La Dedizione del Siniscalco risultava coperta. |
| `addUnconditionalDedicationGrants` | Sì → no | Anche Witch's Charge risultava coperto. |
| `dropOrphanDedicationGrants` | Sì → no | Restava un bonus orfano di archetipo di classe. |
| `alignDedicationGrants` | No | Allinea la copia manuale e la concessione di archetipo di classe individuata per tag. |
| `ensureEldritchTricksterDedication` | Salva | Prima perdeva la risposta in presenza di una nuova copia di 1°. Conserva solo la fonte ancora pianificata. |
| `secondaryClassGrantedFeats` | Salva | Spenta conserva le voci, accesa ricostruisce le proprie fonti. |
| `ensureGrantedFeats` | No | La verifica di copertura esclude già la sospesa. |
| `classFeatureGrantedFeats`, `rogueGrantedFeats`, `runesmithGrantedFeats` | No | Usano la verifica comune. |
| `commanderSimpleFeats`, `exemplarImmanence`, `thaumaturgeImplement` | No | Stesso controllo comune per le concessioni. |
| `originGrants.playerCopiesAtLevelOne` | No | Solo copie del giocatore in gioco al 1°. |
| `ensureOriginGrantedFeats`, `ensureBackgroundItemFeats`, `backgroundSkillFeat` | No | Usano le copie del giocatore e la propria fonte. |
| `heritageFeatChoices`, `originFeatPresets`, rimozione retaggio | No | Solo tag e scelte del retaggio. |
| `ensureCloisteredDomainInitiate`, `ensureWarpriestFeats`, `getSelectedDomains` | No | Tag della dottrina o domini attivi. |
| `archetypeDomainFeats.ensureDomainInitiateGrants` | Sì → no | Una fonte sospesa generava un nuovo Iniziato del Dominio. |
| `getHellknightOrder`, `needsHellknightOrder` | Sì → no | Ordine e obbligo di scelta risultavano presenti. |
| `ensureHellknightOrderFeats` | Sì → no | Order Training sospeso produceva il beneficio. |
| `kineticistJunctionSelection` | Sì → no | La giunzione ometteva Experienced Smuggler con slug, visibile isolando la ricostruzione automatica del Cineta. |
| `featPlanChoices.getFeatPlanChoices` | Sì → no | Caselle della sospesa visibili anche a variante spenta. Il confronto include valori e opzioni. |
| `setFeatPlanChoice` e ricerca dei genitori allo stesso livello | Sì → no | Un indice aperto prima dello spegnimento poteva alterare la risposta. |
| `featPlanChoices.societyChoices` | Sì → no | La società risultava già scelta da un'altra copia. |
| `featPlanChoices.otherLores` | Sì → no | Mancava un suggerimento di Sapienza, verificato confrontando le liste. |
| `featPlanChoicePreview.featHasPlanChildren` | Sì → no | Dopo il filtro alle caselle falliva l'anteprima di Iniziato del Dominio. |
| `featurePlanChoices`, compagno | Sì → no | La scelta del compagno del Druido puntava all'indice della sospesa. |
| `featurePlanChoices`, ikon | Sì → no | Compariva il quarto ikon. |
| `featurePlanChoices`, caselle per riga | Sì → no | Compariva anche la casella di Runic Tattoo. |
| `featurePlanChoices`, Qi e Experimental Spellshaping | No | Prima copia in gioco o tag proprio. |
| `featChoiceOptions.getChoiceOptions`, stringhe distinte | Sì → no | Opzione del proprietario bloccata. |
| `getChoiceOptions`, talenti distinti | Sì → no | Stesso difetto nel filtro dei talenti. |
| `getPendingFeatChoices` | No | Usa la lista attiva. |
| `repeatableChoiceCopies.isChoiceAsked` | Sì → no | Versatile Mutation partiva dalla seconda scelta. |
| `heldByOtherCopies` | Sì → no | Una copia sospesa riservava la risposta. Prova con dominio. |
| `spellsPickedByOtherCopies` | Sì → no | Reclaimant Plea riservava Light. |
| `clericDomainSystem.getDomainInitiateSlots` | Sì → no | Restituiva anche l'indice della sospesa. |
| `setDomainInitiateChoice` | Sì → no | Il dominio risultava occupato e la riga sospesa era modificabile. |
| `featChoiceMigration` e ripiego di `featPlanChoices` sul trucchetto | Sì → no | La nuova Dedizione del Sensitivo importava le risposte del racket. Vecchi salvataggi tutelati. |
| `dedicationAnalyzer.extractAllGrantedSkills` | Sì → no | L'ordine della Foglia aggiungeva Diplomazia all'anteprima per slug. |
| `wizardSpellbook.spellMasteryFeatIndex` | Sì → no | Leggeva le scelte della copia sospesa. |
| `necromancerThralls.getWidespreadFeatSlots`, `setWidespreadFascination` | Sì → no | Indice e fascino già occupati. |
| `mobileSheetUpdates.setFeatSkillChoice` | Sì → no | Assurance riceveva la scelta sulla prima riga, anche sospesa. |
| `kineticistPlanChoices`, cancello | Sì → no | Impulso del 1° non disponibile. |
| `kineticistPlanChoices`, soglia | Sì → no | Stesso blocco alla soglia del 5°. |
| `KineticistImpulseBrowser` | Sì → no | Prova DOM, impulso escluso per slug. |
| `kineticistPlanMigration` | Salva | Collega per posto di impulso e chiave del piano. |
| `oracleMysteryFeat`, `barbarianFuryFeat`, `wizardThesisTools` | No | Usano già la vista attiva. |
| `fighterCombatFlexibility` | No | Solo voci del proprio tag. |
| `druidGaps.ensureDruidGrants`, `fighterWarriorOfLegend` | No | Eseguiti nel ricalcolo interno sulla vista filtrata. |
| `alchemicalCraftingFormulas`, `sorcererCrossblood`, `sorcererEvolutions`, `championBlessingSystem` | No | Scelta attiva prima di ricavare l'indice originale. |
| `championFeatEffects`, `strikeMap`, `classCompanionMigration` | No | Sul personaggio leggono le varianti. Le liste esplicite restano responsabilità del chiamante. |
| `src/data/innateSpellSources` | No | Esclusione tramite inattività dell'archetipo. |
| `src/data/classFeatures` | No | Legge nomi di talenti concessi, non il possesso del personaggio. |
| `syncGrantedItems`, `situationalEffects`, `recalcAbilitiesSkills` | No | Escludono i talenti invalidi o ricevono le righe filtrate. |
| `animistApparitionCasting`, `loreSources` | Salva | Proiezioni della scheda, filtri prima degli effetti. |
| `legacyVerdantPick`, `ensureVerdantSeed`, `werecreatureArchetype` | Salva | Ripristino o conservazione della scelta. |
| `recalcSpells`, `resourceSourcePlan`, `bardFeatEffects` | Salva | Conservano copie innate e spese. |
| `designatedItems`, `aristocraticArmsPicks`, `featDailyPicks`, `spellDamageMaterial`, `wizardUnifiedTheory` | Salva | Scrittura per indice, tag o scelta già individuata. |
| `classChange`, `customPack` | Salva | Cambio della fonte identificata o esportazione integrale. |
| `levelSections`, `printLevels`, `FeatsPanel` escluso «Sfoglia» | Salva | Espongono anche le righe inattive. I posti sono calcolati a parte. |
| `featChoiceDisplay`, `FeatPlanCache`, `PlanChoiceSummary`, `getAllWitchFeats`, `grantedItemsLabels` | Salva | Risoluzione dell'indice o etichetta, nessuna prenotazione. |
| `DesktopCharacterLayout`, `SheetTabContent`, `MobileCharacterSheet`, `WeaponsPanel`, `CharacterSheetPage`, `useLevelChangeNotice` | Salva | Passaggio del piano, lettura della riga o notifica. |

### Prove viste rosse

- In `suspendedGrants.test.ts` sono falliti prima della relativa correzione il confronto con e senza voce, la concessione e la modifica della copia, «Svuota», il ripristino, la specializzazione, il dominio e il compagno. Poi sono fallite le prove su limiti e risposte distinte, ripetibili, indici, Cineta, archetipo di classe, Sensitivo, riapertura, benefici e caselle dedicate, vecchi bonus, orfani e suggerimenti di Sapienza. Le verifiche raggruppate usano anche `expect.soft` per osservare più difetti nello stesso caso.
- In `FeatsPanel.frequencyDetail.dom.test.tsx` sono fallite le prove su «Aggiungi» e sul selettore degli impulsi. Il controllo statico `rawFeatsReads` ha poi segnalato una voce superata per `FeatBrowser` con la nuova firma.
- Le prove usano slug e `_id` quando disponibili. Per il talento personalizzato esiste solo l'ID locale. Nei controlli che in origine confrontavano solo lo slug, il caso con `_id` poteva essere già verde. Alcune prove iniettano un tag sintetico per esercitare il lettore indipendentemente da quali talenti concedono oggi le seconde classi. Il caso del brief usa la fonte reale. La prova comparativa verifica possesso, offerta, concessioni, caselle e opzioni, posti, abilità, PF, magia e tracciamento delle Dedizioni.

### Verifiche e limiti

- Vitest mirato, al massimo due fork e cache disattivata. Contando l'ultimo esito di ciascun file nei quattro giri, 180 file, 7.132 prove superate, 32 saltate da `qaFixtures`, nessun rosso residuo. Non è un giro unico a codice fermo. Il primo giro aveva 5.401 verdi, 32 saltate e la voce superata di `rawFeatsReads`. I successivi hanno dato 767/767, 1.367/1.367 e 552/552, con sovrapposizioni.
- Ultimo giro su 24 file, inclusi `suspendedGrants` 19/19, `FeatBrowser.offerte.dom` 23/23, `FeatsPanel.frequencyDetail.dom` 5/5, `rawFeatsReads` 11/11 ed `eccezioni` 170/170.
- Audit con un fork, 19/19. `archetype-testmatrix` 12/12, 237 Dedizioni e 2.211 talenti, zero anomalie nella matrice. `prerequisites` 7/7, 6.486 talenti di cui 4.026 con requisiti, 4.788 stringhe analizzate, 339 voci non riconosciute nel JSON, nessuna nuova violazione della soglia. Dopo EPERM scrivendo i due JSON in `audit-out`, il giro verde usa `AUDIT_OUT` in una cartella temporanea dedicata.
- ESLint su 41 file, incluso il perimetro della patch su disco. Zero errori, tre avvisi preesistenti (dipendenza di `useMemo` in FeatsPanel e due `any` in featChoiceOptions). `git diff --check` e `git apply --check` sulla patch superati.
- `npx tsc -b` non completato. EPERM sulla cache `node_modules/.tmp/tsconfig.app.tsbuildinfo`. In quel tentativo erano emersi anche due errori nelle prove, corretti, e le tre chiamate ancora in forma vecchia durante la migrazione parziale. Sullo stato finale `npx tsc --noEmit -p tsconfig.json` termina con zero errori. Secondo controllo tramite API TypeScript, stessa configurazione e tutti i 12 file TypeScript della patch sostituiti solo in memoria, zero diagnostiche.
- Nessun browser manuale, suite completa, `test:guardie`, giro integrale del banco, CI, commit, push o PR. Nessuna prova di esecuzione dei sette chiamanti di certificazione nella configurazione completa con la patch.

### Migrazione di `getOwnedFeatIds`, applicata

Lo strumento di modifica di Codex aveva respinto con `approval request failed` gli aggiornamenti di `src/certificazione/contratti/{copie,offerta,scenari}.ts` e di `docs/report/difetti-4c-codex.md`, quindi la migrazione era rimasta in una patch a parte. La patch è stata poi applicata per intero sul ramo `claude/codex-4c-patch`: firma, selettore, sette chiamanti della certificazione, test e riepilogo nel report originale. `getOwnedFeatIds` riceve il personaggio e nessun chiamante può più omettere le regole della variante.
