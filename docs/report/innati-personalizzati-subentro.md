# Innati personalizzati quando cambia la voce del talento

## Seguito del 23 dicembre, base `210f9573c`

Il posto corrente cambiava con la Dedizione e la numerazione delle sole voci attive poteva assegnare la spesa a un'altra copia. Ora ogni ripetibile con innati conserva la chiave iniziale, compresa la copia zero. Si riusano `innateOrigin` e `innateCopy`, così le chiavi salvate restano valide. Se il talento unico diventa ripetibile, dopo gli abbinamenti esatti la prima riga compatibile riceve il suo unico contatore. A, B e C restano verdi.

### Strade controllate

| Percorso | Esito |
|---|---|
| `featActions`, `featSelection`, `featPlanChoices`, scelte giornaliere e di eredità | La modifica delle risposte mantiene la copia. Corrette anche le riconferme che ricreano la voce. Un talento diverso riceve una chiave propria. |
| `applyGrantedFeats`, `restoreSharedGrants`, `withGrantParent` | Riutilizzo, trasferimento e riordino dei figli conservano i campi della copia, anche quando il concedente cambia livello. |
| `ensureClassArchetypeDedication`, `alignDedicationGrants` | Identità fissata prima dello scambio dei posti, dello spostamento dei figli di entrambe le voci e del riallineamento dei discendenti. Vale per entrambe le classi. |
| `getSetAsideFeats`, `featSlotUsage`, `featSlotRows` | Sospensioni, varianti disattivate e livello basso lasciano le chiavi riservate. Ordinare le viste del piano, degli innati o della stampa non le cambia. |
| Rimozione da riga, Svuota, `customSlotRemoval`, rimozione Dedizione e cambio di classe o specializzazione | Le voci superstiti mantengono la chiave. Il ricalcolo scarta la spesa della fonte rimossa. |
| `ensureGrantedFeats`, `druidGaps`, privilegi di classe, specializzazioni, seconda classe, ordini e Truffatore Mistico | I riallineamenti di livello e le modifiche a `grantedBy` copiano i campi salvati. Le concessioni aggiunte nella preparazione vengono numerate prima del filtro. |
| `originGrants`, `backgroundSkillFeat`, `backgroundItemFeats`, `originFeatPresets` | Riprendono le voci esistenti o aggiungono quelle mancanti. Il riordino non cambia gli usi. Le copie uniche condividono la riga. |
| `kineticistPlanChoices`, `kineticistPlanMigration`, `archetypeDomainFeats` | Lo stesso impulso conserva i campi. I bonus fissi delle giunzioni e le righe ricostruite di Domain Initiate non concedono innati limitati. |
| `syncTemporaryFeats` | La scelta del Guerriero resta in `fighterFlexibility` anche senza la voce in `feats`. Ora il piano delle spese la recupera sotto soglia e quando una copia permanente la nasconde. `customPack` ne esporta la definizione. |
| `migrateCharacter`, `migrateFeatIds`, `linkLegacyGrants`, `migrateFeatPlanChoices`, `addMissingRepeatableGrants` | Normalizzazione di posto, slug, risposte e collegamenti conserva i campi. Le copie mancanti si aggiungono dopo il primo ricalcolo. |
| Salvataggio, JSON, link e cloud | I campi viaggiano nella voce del talento. Verificati riapertura, JSON e test dei link. Cloud controllato solo sul codice. |

Altri lettori controllati: registro degli innati, `featSkillEffects`, `customEffects`, `spellcastingInitializer`, `spellListData`, `SpellsPanel`, `InnateSpellsTab`, `RestModal`, evocazioni, stampa e conversioni dello Stregone.

### Test visti rossi prima del fix

In `innateLevelChanges.test.ts` sono falliti i due cambi di ripetibilità, lo spostamento al 4°, lo slot extra durante la sospensione, lo scambio dei figli e il riallineamento, la concessione ufficiale, Esoteric Spellcasting nella voce precedente e la sequenza a seme 12023. Al giro di critica sono falliti anche la riconferma della copia rimasta e il recupero di Flessibilità in Combattimento dopo discesa, sovrapposizione o esportazione. Tutti verdi dopo le correzioni.

Le catene di concessioni costruite per isolare gli spostamenti sono sintetiche. In particolare Battle Harbinger non concede Esoteric Spellcasting nelle regole. Il test usa il suo contatore ufficiale («You can cast this spell once per day as an innate spell.»). Nessuna regola di gioco modificata.

### Verifiche e limiti

Vitest con massimo due fork, 916 test verdi in 54 file. La sequenza confronta il risultato di 48 gesti con un modello indipendente in 311 ms. Superati `npx.cmd tsc -b`, ESLint sugli otto file TypeScript e `git diff --check`. In PowerShell ho usato `npx.cmd` perché la firma di `npx.ps1` impediva l'avvio.

Nessuna prova manuale nel browser, sincronizzazione reale o confronto esaustivo di tutte le schede ufficiali. Le spese già cancellate dai vecchi salvataggi non si possono ricostruire. Esclusi dal brief suite completa, `test:guardie`, banco e CI. `check:delegato` imposta tre fork, oltre il limite del brief. Nessun commit o push.

## Intervento precedente

## Esito

Correzione su `claude/codex-unione`, base `a16685460`, senza commit. In A, B e C resta una riga a 0/1 anche alla riapertura. La rimozione dell'ultima fonte dimentica la spesa.

## File e comportamento

`customEffects.ts` metteva il posto di ogni talento nella chiave. Ora legge la ripetibilità da `featSlotUsage.ts`. Un talento unico o uno speciale non assegnato conserva la stessa chiave. Per i ripetibili `grantOwnership.ts` salva il posto iniziale in `CharacterFeat.innateOrigin` quando trasferisce la stessa copia. `recalcSpells.ts` lo riserva anche se un'altra copia occupa il posto liberato. `innateRows.ts` recupera le chiavi precedenti. Se il vecchio salvataggio contiene due contatori dello stesso talento unico, conserva la spesa maggiore.

Altri lettori controllati: `spellListData`, `InnateSpellsTab`, `SpellsPanel`, `RestModal`, `summonSources`, `summonPickerLogic`, `printSpells`, `sorcererEvolutions`, caricamento ed esportazione. Aggiornata `MAPPA-APP.md`.

## Test visti rossi prima del fix

`innateLevelChanges.test.ts` — A, B al 1° e al 9°, C, riapertura con entrambe le vecchie chiavi, speciale non assegnato e trasferimento di Ancestral Paragon ad Advanced General Training. Al secondo giro è fallito anche il recupero del contatore nascosto dopo C. Tutti verdi dopo la correzione.

## Comandi eseguiti

Vitest con massimo due fork, 473 test verdi in 24 file. Dopo la correzione di un accesso facoltativo nel test, ripetuti i 24 test degli innati, tutti verdi. Superati `npx tsc -b`, ESLint sui sette file TypeScript e `git diff --check`.

Controllo aggiuntivo `qaFixtures.test.ts` con 81 errori preesistenti. Ripetuto caricando i sei moduli originali di `a16685460` e poi quelli modificati. Coincidono tutti i nomi dei test falliti, i messaggi e i diff. Fixture invariate.

`test:guardie`, suite completa, banco e CI esclusi dal brief. Saltato `check:delegato` perché il suo comando per i test vicini imposta tre fork.

## Checklist

1. Sì, prove rosse sopra. Le prove di conservazione dei comportamenti esistenti erano già verdi.
2. N.a., nessuna stringa nuova.
3. N.a., nessuna etichetta nuova.
4. Sì, General Training passa da ID Foundry a slug alla riapertura.
5. Sì, discesa, risalita e rimozione sotto soglia.
6. N.a., nessun effetto situazionale.
7. N.a., inventario invariato.
8. Ricalcolo comune verificato, nessun browser.
9. Sì, due voci del talento unico danno una riga.
10. Sì, verificati diff e conteggi.
11. N.a., persistenza definita dal brief. General Training concede «You gain a 1st-level general feat.»
12. Sì, provati il riuso del posto e la vecchia spesa nascosta. Focalizzazione e PF temporanei già corretti nel subentro.
13. N.a., nessuna nuova regola di gioco.
14. Sì, test richiesti e lettori collegati.
15. Sì, lettori elencati sopra.
16. Sì, copie distinte e riuso del posto in ordine inverso.

## Non verificato

Nessuna prova manuale nel browser. Nei vecchi salvataggi che hanno già perso ogni traccia della spesa non è possibile ricostruirla. Per i ripetibili il trasferimento richiede che il piano identifichi la stessa copia.
