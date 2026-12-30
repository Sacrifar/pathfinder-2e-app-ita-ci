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

## Terzo correttivo

Base `4b559aac9` sul branch `claude/codex-ripasso-796`. N1 resta fuori dal brief. Nessuna modifica ad `archetypeDedication.ts`.

### D1 — Un solo bersaglio in comune

Player Core p. 205, Spell Combination, «When you cast a combined spell, it affects only one target». In `preparedSlots.ts`, `combinationPartner` richiede sia la stessa risoluzione sia almeno un tipo di bersaglio in comune. Una creatura può essere alleata o nemica. Un incantesimo che ammette una creatura o un oggetto conserva entrambe le possibilità. Le condizioni sul bersaglio concreto, come livello e materiale, restano da verificare al tavolo.

Duplicate Foe dice «You create a temporary duplicate of an enemy» e richiede «1 enemy of level 15 or lower». Per Metal Reverberation «the target object produces the same note» e il TS su Tempra riguarda le creature nell'area circostante. La coppia è esclusa sia dall'elenco sia al salvataggio. Slow resta disponibile con Duplicate Foe. Lock Item e Tortoise and the Hare richiedono entrambi due bersagli, come documentato nel secondo correttivo.

**Censimento** in `preparedSlots.test.ts` su tutti gli incantesimi di `getSpells()` con rango ≤ 8 e `save` o tratto `attack`, inclusi i trucchetti per la classificazione. I limiti di rango, i riti e gli attacchi in mischia sono verificati separatamente al momento della combinazione.

| Tipo ricavato da `system.target.value` | Incantesimi |
|---|---:|
| Creatura | 426 |
| Nemico | 5 |
| Alleato | 1 |
| Oggetto | 12 |
| Creatura oppure oggetto | 20 |
| Nessun bersaglio singolo (area o più bersagli obbligatori) | 304 |
| Non classificabile, escluso | 71 |
| **Totale** | **839** |

**64 senza bersaglio né area nei campi dati**, esclusi anche quando la descrizione potrebbe precisare il bersaglio.

Anchoring Air · Animus Mine · Aqueous Blast · Aqueous Orb · Blade Barrier · Blanket of Stars · Blazing Blade · Bloody Tendrils · Bridge of Vines · Call of the Quenching · Camel Spit · Catch Your Name · Cloak of Light · Clockwork Devotion · Control Water · Corrosive Muck · Crescent Scepter · Crown of Prophets · Disruptive Transfer · Dive and Breach · Doom Mark · Draconic Barrage · Elemental Blast · Fire Seeds · For Love, For Lightning · Glass Shield · Incarnate Archmage · Incarnate Shadow Minuet · Incarnate Skeletal Giant · Incarnate Tempest of Shades · Infiltrator's Tunnel · Inkshot · Instant Minefield · Life's Flowing River · Living Thunderbolt · Localized Quake · Medusa's Wrath · Mercurial Stride · Mind of Menace · Mirror's Misfortune · Mosquito Blight · Palm-Held Sun · Pollen Pods · Primal Chorus · Pyrefowl Rebuke · Recurring Nightmare · Scorching Blast · Sea Surge · Shadow Projectile · Spectral Blade · Spiritual Weapon · Summon Healing Servitor · Summon Stampede · Swamp of Sloth · Tomorrow's Dawn · Touch of Death · Tree of Life and Death · Tree of Seasons · Trickster's Mirrors · Turbulent Tide · Unfolding Wind Buffet · Wall of Radiance · Wall of Wind · Weapon Storm.

**7 con testo non classificato**, tutti esclusi.

| Incantesimo | Bersaglio Foundry |
|---|---|
| Concordant Choir | varies |
| Manifold Lives | 1 target |
| Painted Scout | a cave wall or other stone surface |
| Pyrotechnics | 1 fire |
| Shape Stone | cube of stone 10 feet across or smaller |
| Shift Blame | the target of the triggering attack or skill check |
| Swallow Light | 1 magical light effect |

Altri lettori controllati: `wizardBond.getSecondSpellMode`, `PreparedSlotGroup`, `SpellsPanel`, `spellOffers.getOfferedSpells`, `spellsPanelState.addBrowserSpellTo` e `prepareAltSpellInSlot`. Le combinazioni già salvate restano invariate.

### D2 — Livello minimo e categoria dell'offerta

Player Core 2 p. 173, Additional Feats. L'archetipo offre il talento al livello indicato nella propria lista. In `featOffers.ts`, quando è già disponibile anche la via nativa, `additionalOfferFor` sceglie il minimo tra i livelli. Conserva l'offerta necessaria per presentare nel posto d'archetipo un talento di abilità. Il dato originale resta disponibile per i posti di abilità.

La prova `featOffers.test.ts` › «ogni coppia di Dedizioni» ricostruisce le vie da `ARCHETYPE_ADDITIONAL_FEATS` e dalle cartelle delle Dedizioni Foundry. Copre **82 talenti condivisi, 131 combinazioni di talento e coppia di Dedizioni, 262 casi nei due ordini**. Per isolare il livello dell'offerta considera le due Dedizioni già attive dal 1° e completate, anche per Domain Initiate del Vindicator. Verifica una voce al minimo e nessuna sotto soglia. Un test separato controlla la Dedizione futura e una via nativa di abilità più bassa. Nel DOM, Cavaliere al 2°, Signore dei Mammut all'8° e Natura esperto consentono di scegliere Montata Rapida dal filtro di 4° nel posto d'archetipo di 10°.

Le sei voci mancanti nella prova prima del fix hanno categoria `skill` e tratto `archetype`. Livelli aggiuntivi dal giornale Foundry, pagine Mammoth Lord e Venture-Gossip. I testi di uso non cambiano i prerequisiti per la selezione.

| Talento | Vie e livello | Estratto della description Foundry | Player Core 2 |
|---|---|---|---|
| Quick Mount | Cavalier e Mammoth Lord, 4 | You and your mount can spring into action at a moment's notice. | 193 |
| Distracting Flattery | Dandy e Venture-Gossip, 4 | You know how to maintain a good impression and manage your image | 195 |
| Fabricated Connections | Dandy e Venture-Gossip, 7 | You can lie about having taken an action | 195 |
| Party Crasher | Dandy e Venture-Gossip, 7 | You attend all the fashionable society parties | 195 |
| Read Shibboleths | Linguist e Venture-Gossip, 7 | All communication is filled with slight tells and signals. | 203 |
| Subjective Truth | Vigilante e Venture-Gossip, 7 | Your disparate identities allow you to defeat magic that detects lies. | 219 |

Altri lettori controllati: `FeatBrowser` (elenco, livello, pulsante e provenienza), `featLevelFor`, `checkSlotFeatPrerequisites`, `characterAtLevel`, `featAvailability` e `isFeatOfArchetype`.

### Test visti rossi prima del fix

- D1. `SpellsPanel.offerte.dom.test.tsx` › «Duplicate Foe nello slot di rango 9» mostrava Metal Reverberation. In `spellOffers.test.ts` › «bersaglio comune» erano accettate in entrambi gli ordini sia nell'offerta sia al salvataggio le coppie Duplicate Foe / Metal Reverberation, Slow / Metal Reverberation, Temporal Twin / Connective Current e Temporal Twin / Invisible Item. Le prove positive erano già verdi. Il censimento verifica il nuovo classificatore.
- D2. `FeatBrowser.offerte.dom.test.tsx` › «Montata Rapida è selezionabile» non trovava la riga. In `featOffers.test.ts` erano rossi «Montata Rapida conserva la via di abilità» e «ogni coppia di Dedizioni» per le sei voci sopra, in entrambi gli ordini. La prima versione della prova impostava le Dedizioni al 2° e quindi non poteva verificare Domain Initiate al 1°. Corretta la precondizione della prova.

### Checklist del terzo correttivo

1. Sì, entrambi i difetti riprodotti in happy-dom e nelle offerte prima dei fix.
2. N.a., nessun nuovo testo UI.
3. N.a., nessuna modifica alle etichette.
4. Sì, Dedizioni per slug e ID Foundry, incantesimi per ID.
5. Sì, livello minimo, livello inferiore, via futura e soglia dei ranghi.
6. N.a., nessun pannello situazionale.
7. N.a., nessuna modifica all'inventario.
8. Parziale, verificati i componenti condivisi in happy-dom, senza browser reale.
9. Sì, una sola offerta al livello minimo. Il conteggio di N1 è fuori ambito.
10. Sì, conteggi verificati nei test e diff ricontrollato.
11. Sì, manuali e dati Foundry sopra.
12. N.a., Advisor indisponibile, nessuna consultazione.
13. Sì, sei talenti di abilità individuati dalla prova sul registro e documentati.
14. Sì, file del brief e test pertinenti trovati per nome e lettore.
15. Sì, controllati offerta e salvataggio per D1, elenco e selezione per D2.
16. Sì, una voce per talento in entrambi gli ordini e categoria originale invariata.

### Comandi e limiti del terzo correttivo

- `npx vitest run --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --silent <file>`, con `RILEVA=0`. **305/305 verdi in 14 file** (48,87 s). Ai cinque file del brief si aggiungono dedicationRule, FeatBrowserAdditionalFeats, wizardBond, spellsPanelState, SpellsPanel.spellshapeCasts.dom, featPlanChoices.innatePools, petAreaDamage, printCompanions e PetAreaDamage.dom. Nessun doppio conteggio dei giri intermedi o di chiusura.
- `npx tsc -b --noEmit` e `npx eslint` sui sette file TS/TSX, uscita 0. `git diff --check` pulito.
- `npm run check:delegato -- --base 4b559aac9 --allow "docs/report/ripasso-796.md,src/components/desktop/FeatBrowser.offerte.dom.test.tsx,src/components/desktop/SpellsPanel.offerte.dom.test.tsx,src/utils/featOffers.test.ts,src/utils/featOffers.ts,src/utils/preparedSlots.test.ts,src/utils/preparedSlots.ts,src/utils/spellOffers.test.ts"` verde con `VITEST_MAX_FORKS=2`. Otto file autorizzati, nessun residuo, parità i18n, dati Foundry intatti, tipi e lint verdi, fixture QA e cinque file di test verdi.
- test:guardie: non eseguito, la PR è già aperta. Nessuna suite completa, build, audit o QA in browser. Nessuna decisione richiesta.

## Quarto correttivo

Base `bd6e9d595` su `claude/codex-ripasso-796`. N1 resta alla PR separata. Nessun commit o push.

### D3 e D4 — Bersaglio comune

Player Core p. 205, Spell Combination, «If any spell in the combination has further restrictions (such as targeting only living creatures), you must abide by all restrictions». Il manuale richiede un bersaglio unico e la stessa risoluzione. Il criterio di inclusione è la decisione del coordinatore per stimare la compatibilità dai dati disponibili.

In `preparedSlots.ts` ogni alternativa del bersaglio inglese ha un genere e un insieme di qualificatori. Conta almeno una coppia dello stesso genere in cui un insieme è incluso nell'altro. Una creatura o un oggetto produce due forme. Le condizioni relative a chi indossa o impugna un oggetto restano sull'oggetto. Gli incantesimi automatici seguono la stessa regola. Restano invariati i controlli su rango, riti, attacchi a distanza e TS. Un bersaglio mancante o non riconosciuto esclude la combinazione anche al salvataggio.

| Slot | Coppia | Atteso e motivo |
|---|---|---|
| 3 | Necromancer's Generosity e Ant Haul | Sì. «your undead minion» restringe «1 creature» con `undead`, `minion` e `you control`. |
| 3 | Restyle e Invisible Item | Sì. «one piece of clothing currently worn by you or an ally» è un oggetto. Ridisegnare è `Restyle` in Foundry e in `spells.it.json`, indicato come Redesign nel brief. |
| 4 | Shadow Zombie e Laughing Fit | No. «the target zombie» di livello 1 o inferiore e «1 living creature» hanno restrizioni indipendenti. |
| 4 | Peaceful Rest e Knock | No. «The targeted corpse» non è una delle alternative «door, lock, or container». Lock e Knock restano compatibili. |
| 9 | Heat Metal e Grease | No secondo il nuovo criterio. «1 metal item» e «1 object of Bulk 1 or less» hanno vincoli indipendenti. Il terzo correttivo li ammetteva. |

Il criterio è prudente. Anche se al tavolo esistesse un oggetto metallico di Ingombro 1, il filtro non può dedurlo dall'inclusione dei due insiemi. I limiti numerici sono qualificatori interi. Nessuna deduzione di gerarchie fra specie o fra soglie diverse. Le condizioni presenti solo nella descrizione e i cambiamenti del bersaglio con il potenziamento restano fuori dal confronto.

Altri lettori controllati: `wizardBond.getSecondSpellMode`, `PreparedSlotGroup`, `SpellsPanel`, `spellOffers.getOfferedSpells`, `spellsPanelState.addBrowserSpellTo` e `prepareAltSpellInSlot`. Le due vie usano già `combinationPartner`. Nessun cambiamento alle preparazioni salvate.

**Campione riproducibile** in `spellOffers.test.ts`. Dodici coppie con attesi manuali, oltre alle coppie dei rilievi. Estrazione sui 315 JSON Foundry fino al rango 8 esclusi riti, trucchetti e tratto attack, con bersaglio che comincia per «1 » diverso da «1 creature», ordinati per nome inglese in ordine di codice. Seme 800, a ogni scelta `s = (s * 16807) % 2147483647`, indice `s % lunghezza`. Seconda scelta fra nomi diversi con lo stesso `defense.save.statistic` anche assente. Le coppie sono fissate nel test e provate in entrambi gli ordini, elenco e salvataggio.

### Censimento del quarto correttivo

`preparedSlots.test.ts` considera tutti i 1.924 record di `getSpells()` fino al rango 8, inclusi i 1.085 senza TS né tratto di attacco. È un censimento del testo, inclusi riti e trucchetti. Questi ultimi non diventano combinabili.

| Esito per incantesimo | Numero |
|---|---:|
| Solo creatura | 736 |
| Solo oggetto | 104 |
| Creatura oppure oggetto | 33 |
| Nessun bersaglio singolo, area o più bersagli obbligatori | 461 |
| Senza bersaglio e senza area nei dati | 537 |
| Testo non riconosciuto | 53 |

Le 961 forme riconosciute degli 873 incantesimi hanno **232 qualificatori distinti**. 437 forme non hanno restrizioni, 309 ne hanno una, 175 due, 36 tre e 4 quattro. Ogni qualificatore conta una volta per forma, anche quando compare su più alternative dello stesso incantesimo.

<details>
<summary>Frequenze dei qualificatori per forma</summary>

| Frequenza | Qualificatori |
|---:|---|
| 101 | `willing` |
| 74 | `living` |
| 59 | `your` |
| 22 | `triggering` |
| 21 | `self` |
| 20 | `unattended` |
| 19 | `weapon` |
| 18 | `companion` · `metal` |
| 17 | `undead` |
| 16 | `thrall` |
| 15 | `non-magical` |
| 14 | `animal` · `eidolon` |
| 13 | `ally` |
| 11 | `bulk <= 1` |
| 10 | `corpse` |
| 9 | `familiar` |
| 7 | `dead` · `size <= large` |
| 6 | `bulk <= light` · `enemy` · `you're wielding` |
| 5 | `bulk <= 2` |
| 4 | `container` · `door` · `level <= 8` · `stone` · `touched` |
| 3 | `dying` · `hunted` · `inanimate` · `minion` · `other than you` · `prey` · `rope` · `size <= medium` · `surface` · `wall` · `you control` |
| 2 | `bulk <= 10` · `bulk <= 5` · `bulk <= 80` · `club` · `construct` · `corporeal` · `doorway` · `held` · `humanoid` · `length <= 50 feet` · `level <= 4` · `lock` · `on the ground` · `other` · `other than yourself` · `plant` · `rope-like` · `shield` · `siege` · `staff` · `that fits entirely within the range` · `that has a shadow` · `that has organs` · `that is unattended or wielded by a willing creature` · `tracked` · `whose true name you know` · `with a latch` · `you hit` · `you hold` · `you know by name and have met in person` |
| 1 | `(cook, lift, or tidy only)` · `(see below)` · `(see text)` · `(such as coins or metal-tipped ammunition)` · `adjacent to a flat surface` · `affected by a curse` · `affected by a disease` · `armor` · `artwork` · `beast` · `being influenced` · `blank` · `broken` · `building` · `bulk <= 15` · `bulk <= 25` · `bulk <= 8` · `bullet` · `cave` · `clothing` · `covered in the skin of sentient humanoids` · `currently worn by you or an ally` · `destroyed` · `device` · `document` · `domesticated` · `extraplanar` · `falling` · `fey` · `flat` · `flying` · `force` · `frame` · `freestanding` · `from 5 to 30 feet long` · `fruit` · `fungus` · `gemstone` · `hinge` · `human-size` · `immobile` · `in line of sight` · `in range` · `in your possession` · `intelligent` · `latch` · `level <= 1` · `level <= 10` · `level <= 13` · `level <= 14` · `level <= 15` · `level <= 16` · `made of flesh` · `made of organic material` · `magic` · `material` · `mindless` · `mounted` · `no larger than 3,000 cubic feet (the size of a huge creature)` · `no more than 10 feet by 10 feet by 10 feet` · `no more than 10 feet tall and 5 feet wide` · `no more than 175 feet long` · `non-hostile` · `of a creature that has a level no greater than your level -4 and has died since the last sunrise` · `of a creature that has died within the past 8 hours` · `of a level no greater than double the bathe in blood ritual's rank` · `of a level no greater than double the geas ritual's rank` · `of a level no greater than double the inveigle ritual's rank` · `of a level no greater than double the ritual's rank who can cast spells` · `of a level no greater than double the terminate bloodline ritual's level` · `of at least 1 bulk` · `of at least 4 bulk` · `of ghosts` · `of lower level than you` · `opening` · `operated by ally crews` · `other than the triggering enemy` · `other than yourself (see text)` · `page` · `parchment` · `per action spent to cast this spell` · `petrified` · `physical` · `piercing` · `sentient` · `ship` · `similar` · `size <= gargantuan` · `slashing` · `sleeping` · `sling` · `snare` · `solid` · `standing on the ground` · `structure` · `taking bleed damage` · `targeted by the attack` · `targeted by the triggering strike` · `that a willing creature is holding` · `that can bleed` · `that can fit in a 20-foot cube` · `that could find you attractive` · `that critically failed an attack roll, perception check, or skill check` · `that died within the last round` · `that has 0 hp` · `that has a soul` · `that have shadows` · `that is currently on the ground` · `that is either taller than you or higher than you` · `that is either unattended or wielded by you or a willing ally` · `that is either wielded by a member of the red mantis or is a praying mantis's leg strike` · `that is unattended or held by a willing creature` · `that is unattended or is wielded by you or a willing ally` · `that is undead or otherwise has void healing` · `that is your companion` · `that isn't on its home plane` · `that needs to breathe` · `that took damage` · `that would take damage from the triggering effect` · `that would take fire damage` · `that you summoned or permanently control` · `that's unattended or attended by a willing creature` · `that's your animal companion or familiar` · `to the red star` · `tool` · `touching or standing on a solid surface` · `trap` · `unconscious` · `unholy` · `up to 20 cubic feet in volume` · `up to 3 square feet in size` · `up to 500 feet by 500 feet` · `up to the level on the table` · `vehicle` · `who would be harmed by the triggering effect` · `whom you love` · `wielded by a separate willing creature within range` · `with a land speed greater than yours` · `with a level no greater than bind undead's spell rank` · `with a level of no more than your level -4` · `with a skeleton` · `with an unarmed claw strike` · `with bones or a natural exoskeleton` · `with no dimension longer than 20 feet` · `with teeth` · `within 60 feet` · `within reach` · `without an unholy rune that is unattended or wielded by you or a willing ally` · `wooden` · `worth 6 gp or more` · `written by a single author and comprised of written text in a single language` · `you are wielding` · `you built` · `you can perceive` · `you can see` · `you dealt damage to on your most recent action` · `you know by name` · `you know well` · `you summoned` · `you're holding` · `you've met` · `zombie` |

</details>

<details>
<summary>53 testi non riconosciuti, esclusi</summary>

| Incantesimo | Bersaglio Foundry |
|---|---|
| Amity Cycle | audience of up to 200 people |
| Arcane Countermeasure | the spell cast by the triggering creature |
| Atone | another creature of up to 8th level who is a worshipper of the same deity or philosophy as you |
| Awaken Curse | 1 curse |
| Awaken Portal | 1 portal |
| Blessing of Defiance | varies |
| Buzzing Servants | one unoccupied 5-foot square |
| Cleanse Cuisine | 1 cubic foot |
| Community Repair | 1 damaged or broken public work no larger than 3,000 cubic feet (the size of a Huge creature) |
| Concordant Choir | varies |
| Dread Ambience | 1 square mile |
| Embodied Font | the disembodied wildspell associated with the primary caster |
| Empower Ley Line | 1 ley line or ley line node up to double this ritual's level |
| Encroaching Woods | a section of forest no larger than 1,000 square feet |
| Enhance Victuals | up to 1 gallon of non-magical water or up to 5 pounds of food |
| Establish Nexus | 1 ley line node up to double establish nexus's level |
| Extract Poison | 1 poison on or in an object |
| Faerie Circle Hop | one faerie circle |
| Festive Finery | 1 room no more than 80 feet in any dimension |
| Footholds and Foothills | area that doesn't contain any structures |
| Forgotten Lines | 1 text or remnants thereof |
| Healing Plaster | a handful of dirt or mud |
| Locate | 1 specific object or type of object |
| Loyalty's Ward | a single room no larger than 25 feet by 25 feet |
| Manifold Lives | 1 target |
| Misty Memory | 1 body of water of at least 5 square feet |
| Mother's Blessing | Ulgrem-Axaan's eggs |
| Oil-Slicked Walls | the outer walls of a settlement |
| Putrefy Food and Drink | 1 cubic foot of clean food or water |
| Pyrotechnics | 1 fire |
| Raise Runelord | 1 dead runelord who is not already active as a risen runelord |
| Recall Past Life | the secondary caster who doesn't perform the Crafting check |
| Redact | unattended written materials of up to 1 Bulk or less |
| Regale the Lost Ones | a settlement with a level equal to or lower than twice the ritual's level |
| Return To Essence | one magically sealed or warded doorway or chest |
| Rite of Cleansing Flame | The city-state of Pol-Bailax |
| Scrying Ripples | 1 gallon of water or more |
| Shadow Siphon | the triggering spell |
| Shape Stone | cube of stone 10 feet across or smaller |
| Shape Wood | an unworked piece of wood up to 20 cubic feet in volume |
| Shift Blame | the target of the triggering attack or skill check |
| Split the Tongue | A creature within 30 feet fails a Deception or Diplomacy check. |
| Swallow Light | 1 magical light effect |
| Sweep and Soap | 1 room no more than 40 feet in any dimension |
| Sweetest Solstice | a settlement with a level equal to or lower than twice the ritual's level |
| Tattoo Whispers | the secondary casters |
| Thermal Remedy | up to 1 gallon of non-magical liquid or up to 5 pounds of food |
| Thief of Fortune | one beneficial spell effect currently affecting a creature, with a duration of 10 minutes or less |
| Transmigrate | the PCs |
| Turnip Lantern | 1 minute |
| Waters of Prediction | 1 pool of water |
| Weaken Earth | 1 creature, unattended object, or hazard or structure made of stone or earth |
| Weave Wood | 1 piece of unprocessed wood, reeds, or plant fiber of 1 Bulk or less |

</details>

<details>
<summary>537 voci prive sia di bersaglio sia di area, escluse</summary>

Aberrant Form · Access Lore · Adapt Self · Adaptive Ablation · Aerial Form · Agile Feet · Ancestral Defense · Ancestral Form · Ancestral Memories · Anchoring Air · Angel Form · Angelic Messenger · Angelic Wings · Animal Feature · Animal Form · Animal Messenger · Animus Mine · Approximate · Aqueous Blast · Aqueous Orb · Arcane Weaving · Armor of Bones · Armor of Thorn and Claw · Artistic Recollection · Ash Form · Asmodean Wager · Aspirational State · Athletic Rush · Augmented Body · Augury · Avenging Wildwood

Bacchanalia · Battlefield Persistence · Beckon the Blasphemous Brethren · Blade Barrier · Blanket of Stars · Blazing Blade · Blight · Bloody Tendrils · Bonding Meal · Bone Shield · Bonewall Bulwark · Boots on the Ground · Bottle the Storm · Bracing Tendrils · Bridge of Graves · Bridge of Vines · Bullhorn · Butterfly Bender

Cackle · Call Spirit · Call of the Quenching · Camel Spit · Capital Dividend · Carryall · Catch Your Name · Chromatic Image · Cinder Gaze · City of Sin · Clairaudience · Clairvoyance · Claws of the Otter · Clinging Shadows Stance · Cloak of Light · Clockwork Devotion · Cloud Current · Collective Memories · Commune · Commune with Corazal · Community Restoration · Competitive Edge · Confetti Cloud · Conglomerate of Limbs · Conjured Conveyance · Conjurer's Countermeasure · Construct Mindscape · Contact Friends · Contingency · Control Water · Control Weather · Cornucopia · Corpse Communion · Corrosive Body · Corrosive Muck · Cosmic Form · Cozy Cabin · Create Demiplane · Create Earthen Facsimile · Create Food · Create Thrall · Create Water · Creation · Crescent Scepter · Crown of Prophets · Cutting Eye

Daemon Form · Daemonic Pact · Dance of Darkness · Darkened Forest Form · Darkvision · Death's Call · Deceiver's Cloak · Deep Breath · Deep Sight · Demon Form · Demonic Pact · Devil Form · Devouring Dark Form · Diabolic Pact · Diabolical Mantle · Diadem of Divine Radiance · Dim the Light · Dimensional Assault · Dimensional Steps · Dinosaur Form · Discern Lies · Disperse into Air · Disruptive Transfer · Div Pact · Dive and Breach · Dividing Trench · Doom Mark · Draconic Barrage · Dragon Form · Dragon Wings · Drain Planar Connection

Earthbreaker Stride · Earthworks · Eat Fire · Electrostatic Glider · Elemental Absorption · Elemental Blast · Elemental Counter · Elemental Form · Elemental Motion · Elemental Sense · Elemental Servitor · Elemental Sheath · Elephant Form · Embodiment of Battle · Embrace the Pit · Empty Inside · Enduring Might · Energy Absorption · Entreat Spirit · Entreat Thunderbird · Entropic Wheel · Ephemeral Tracking · Ethereal Jaunt · Euphoric Renewal · Extend Blood Magic · Extend Boost · Extend Spell

Face in the Crowd · Fact Check · False Vitality · Familiar Form · Far Reach · Far Sight · Feast of Supplication · Ferrous Form · Fey Abeyance · Fey Disappearance · Fey Form · Fey Sidekick · Fiery Body · Figment · Filter Air · Final Fate of the Locust Host · Fire Seeds · Fire Shield · Fire's Pathway · Fishing Spot · Flame Wisp · Flaming Fusillade · Flashy Disappearance · Fleet Step · Flicker · Flowing Strike · For Love, For Lightning · Foraging Friends · Force Fling · Forceful Hand · Form of the Sandpoint Devil · Fortifying Brew · Fortissimo Composition · Fractious Echo · Fulminating Impact · Fungal Hyphae

Ghost Rush · Ghost Sound · Ghostly Carrier · Glamorize · Glass Shield · Gloom Mantle · Glowing Trail · Gravity Weapon · Guardian's Aegis

Harmonize Self · Hasted Assault · Healing Well · Heartbond · Helpful Scribe · Helpful Steps · Heroic Feat · Holy Host · Home Among Mulberry Leaves · Honeyed Words · Hop, Skip, Jump · House of Imaginary Walls · Humanoid Form · Hunter's Luck · Hypercognition

Illusory Creature · Impeccable Flow · Incarnate Ancient Specter · Incarnate Archmage · Incarnate Deific Herald · Incarnate Faerie Revelers · Incarnate Shadow Minuet · Incarnate Skeletal Giant · Incarnate Tempest of Shades · Incarnate Wild Rose · Infectious Enthusiasm · Infernal Supervision · Infiltrator's Tunnel · Inkshot · Inner Upheaval · Inscrutable Mask · Insect Form · Inside Ropes · Instant Armor · Instant Minefield · Instant Pottery · Interdisciplinary Incantation · Interposing Earth · Invisibility Cloak · Invisibility Curtain · Iron Gut · It is Written

Jump

Keen Smell · Know Location · Know the Enemy · Know the Way

Life Siphon · Life's Flowing River · Life-Giving Form · Lifelink Surge · Light · Light of Revelation · Liminal Doorway · Lingering Composition · Living Thunderbolt · Localized Quake · Lotus Walk · Lucky Break · Lucky Number · Lure Dream

Magic Passage · Magic Warrior Aspect · Magic Warrior Transformation · Magnetic Repulsion · Mantis Form · Mantle of Heaven's Slopes · Mantle of the Frozen Heart · Mantle of the Magma Heart · Mantle of the Melting Heart · Mantle of the Unwavering Heart · Medusa's Wrath · Mercurial Stride · Mimic Spell · Mimic Undead · Mind of Menace · Mirror Image · Mirror's Misfortune · Mislead · Momentary Recovery · Monstrosity Form · Moonlight Bridge · Mosquito Blight · Moth's Supper · Musical Accompaniment · Mystic Armor · Mystic Carriage

Nature's Bounty · Nature's Pathway · Nothing Up My Sleeve · Nudge the Odds · Nymph's Token

Oathkeeper's Insignia · Ocular Overload · One with Plants · One with Stone · Ooze Form · Owb Pact

Palm-Held Sun · Path of Least Resistance · Patron's Puppet · Perceive the Threads of Fate · Perfect Strike · Perfected Body · Perfected Mind · Perseis's Precautions · Personal Ocean · Pest Form · Pest Swarm · Phantasmal Custodians · Phantasmal Minion · Phantasmal Protagonist · Phoenix Ward · Pillar of Water · Pillars of Sand · Planar Palace · Planar Servitor · Plant Form · Plant Growth · Pocket Library · Pollen Pods · Portrait of the Artist · Power of the Beasts · Primal Chorus · Primal Summons · Project Image · Protector Tree · Protector's Sacrifice · Proximal Shift · Pulse of Civilization · Purify Soul Path · Pyrefowl Rebuke

Qi Rush

Ransack the Night · Rapid Retreat · Ravenous Reanimation · Read Omens · Read the Air · Rebounding Barrier · Recurring Nightmare · Reed Whistle · Reflected Beauty · Reflective Scales · Retreat Among the Rains · Retrocognition · Return Beacon · Revel in Retribution · Rewinding Step · Rigid Form · Rising Surf · River Carving Mountains · Rune of Observation

Sacred Form · Safe Passage · Scholarly Recollection · Scorching Blast · Scouting Eye · Sea Surge · Seashell of Stolen Sound · See the Unseen · Seed of Mercy · Shadow Blast · Shadow Form · Shadow Illusion · Shadow Jump · Shadow Projectile · Shadow Spy · Shall not Falter, Shall not Rout · Shield · Shielding Strike · Shields of the Spirit · Shift Perspective · Shifting Form · Shining Starlight Attack · Shooting Star · Shrink the Span · Shroud of the Mantis · Sign of Conviction · Skeletal Lancers · Skeleton Army · Sky Laughs at Waves · Sky Sight · Sky Signs · Sliding Blocks · Slough Skin · Snake Fangs · Song of Silver · Soothing Spring · Space Fold Gate · Speak With Magic · Speak With Water · Speak with Animals · Speak with Plants · Speak with Stones · Speaking Sky · Spectral Advance · Spectral Blade · Spell Riposte · Spell Turning · Spellmaster's Ward · Spinning Staff · Spirit Veil · Spiritual Attunement · Spiritual Guardian · Spiritual Transport · Spiritual Weapon · Spontaneous Cartography · Sprawling Tunnels · Steel Fortifications · Stonesense · Store Time · Stormwind Flight · Sudden Shift · Summon Anarch · Summon Animal · Summon Axiom · Summon Celestial · Summon Construct · Summon Dragon · Summon Elemental · Summon Elemental Herald · Summon Entity · Summon Fey · Summon Fiend · Summon Giant · Summon Healing Servitor · Summon Instrument · Summon Irii · Summon Lesser Servitor · Summon Monitor · Summon Plant or Fungus · Summon Stampede · Summon Undead · Summon Warden of the Wild · Summoner's Precaution · Supreme Connection · Sure Strike · Swamp of Sloth · Swarm Form · Swarmsense · Swear Oath

Tailwind · Telepathy · Teleportation Circle · Tempest Form · Temporary Glyph · Temporary Tool · Tentacular Innervation · Tentacular Limbs · Terrain Transposition · Tesseract Tunnel · The Everfull Moon · The Unseeing Blade Master · The World's a Stage · Thicket of Knives · Threefold Aspect · Time Beacon · Time Jump · Time Sense · Timely Reminder · Tomorrow's Dawn · Touch of Death · Tracking Mayflies · Transcribe Conflict · Transcribe Moment · Translocate · Travel by Turtle · Traveler's Transit · Traveling Workshop · Tree of Life and Death · Tree of Seasons · Tremorsense · Trickster's Feathers · Trickster's Mirrors · Truesight · Turbulent Tide

Umbral Extraction · Umbral Graft · Umbral Mindtheft · Unbearable Cacophony · Unblinking Flame Aura · Unbreaking Wave Vapor · Uncouple Memory · Unfolding Wind Blitz · Unfolding Wind Buffet · Unfolding Wind Rush · Unholy Army · Unimpeded Stride · Untamed Form · Untamed Shift · Untwisting Iron Augmentation · Untwisting Iron Buffer · Unusual Anatomy

Vanishing Tracks · Variable Gravity · Veil of Confidence · Ventriloquism · Verdant Sprout · Vibrant Thorns · Vicious Howl · Vital Beacon · Vital Luminance

Wall Of Mirrors · Wall of Fire · Wall of Flesh · Wall of Force · Wall of Ice · Wall of Metal · Wall of Radiance · Wall of Shadow · Wall of Shrubs · Wall of Stone · Wall of Thorns · Wall of Virtue · Wall of Water · Wall of Wind · Wanderer's Guide · Ward Domain · Warding Aggression · Warning Stripes · Warp Step · Wash Your Luck · Weapon Storm · Weapon Trance · Whirling Scarves · Wild Allegiance · Wild Winds Stance · Wind Jump · Wind Whispers · Wings of the Valkyrie · Winter's Breath · Wisdom of the Winds · Wish Market · Wood Walk · Wooden Double · Wooden Fists · Word of Truth · World in Shadow

Zephyr Slip

</details>

### D5 — Dedizione nel posto aperto

Player Core 2 pp. 173 e 193, Additional Feats e Quick Mount. Il talento aggiuntivo richiede l'archetipo che lo offre. Montata Rapida è di abilità per il Cavaliere, con prerequisiti «Cavalier Dedication» ed «expert in Nature». Il testo «You and your mount can spring into action at a moment's notice» descrive l'uso. La via aggiuntiva al 4° viene dalla lista del Signore dei Mammut.

In `featOffers.ts` la query di `getSlotFeats` accetta `openSlotFeatIndex` per escludere l'occupante dalle fonti tramite `getPrerequisiteCharacter`. Il controllo della selezione recupera categoria e livello originali per ID prima di cercare le vie sulla scheda senza l'occupante. Il solo Cavaliere conserva la via di abilità. La Dedizione del Signore dei Mammut in un altro posto mantiene disponibile la via di classe.

Altri lettori controllati: `CharacterSheetPage.openSlotFeatIndexFor`, `FeatBrowser`, `characterAtLevel`, `additionalOfferFor`, `featLevelFor`, `isFeatAvailableForCharacter`, `checkSlotFeatPrerequisites` e `isSlotFeatSelectable`.

`FeatBrowser.tsx` passa l'indice solo alla vista dei prerequisiti. Per l'elenco di Archetipo Gratuito, `getSlotFeats` usa lo stesso `findOpenSlotFeatIndex` di `CharacterSheetPage` se manca l'indice esplicito. `levelingSchedule.ts` prevede un solo posto di questo tipo per livello e `Character.extraFeatSlots` ammette solo classe, stirpe, abilità e generale. La prova DOM controlla l'assenza della riga all'8°, la presenza al 10° e la presenza all'8° con il Signore dei Mammut nel posto di classe dello stesso livello. Per i posti di classe, potenzialmente multipli, l'elenco non deduce un indice. Il controllo finale continua a usare l'indice reale del selettore.

### Test visti rossi prima del fix

- D3 e D4. `spellOffers.test.ts` › «bersaglio comune» falliva per le quattro coppie segnalate, Heat Metal / Grease e tre coppie del campione (Tempest Cloak / Celestial Brand, Guiding Star / Gentle Landing, Bone Moth's Kiss / Stop Heart). In `SpellsPanel.offerte.dom.test.tsx`, dopo aver aperto i ranghi compressi, le prime due liste erano vuote e le altre due includevano Laughing Fit e Knock. D1 è rimasto verde. Il censimento misura il nuovo modello.
- D5. `featOffers.test.ts` › «Montata Rapida non può sostituire la Dedizione» restituiva l'offerta e prerequisiti soddisfatti per slug e ID, posto di classe e di archetipo. In `FeatBrowser.offerte.dom.test.tsx` › «Montata Rapida non può prendere il posto del Signore dei Mammut all’8°» il clic consegnava `class`. Dopo il primo intervento il pulsante era spento, ma la prova di assenza della riga era ancora rossa.

### Checklist del quarto correttivo

1. Sì, riprodotti D3, D4 e D5 in happy-dom e nelle funzioni delle offerte. Le prove positive di regressione erano già verdi.
2. N.a., nessun testo UI aggiunto.
3. N.a., nessuna etichetta cambiata.
4. Sì, Dedizione per slug e ID Foundry, incantesimi per ID.
5. Sì, soglie del rango, Dedizione futura, stesso livello in un altro posto e posto successivo.
6. N.a., nessun pannello situazionale.
7. N.a., nessun inventario.
8. Parziale, verificati i componenti condivisi in happy-dom, senza misure in browser.
9. Sì, nessuna duplicazione di scelte, invariata la prova sulle 262 vie ordinate.
10. Sì, conteggi dal censimento e dal giro integrato.
11. Sì, Player Core e Player Core 2 e dati Foundry sopra. Nessun tiro o durata modificato.
12. N.a., Advisor indisponibile, nessuna consultazione.
13. N.a., nessuna correzione a singole voci del catalogo. Il confronto dipende dal testo del bersaglio.
14. Sì, inclusi i cinque file richiesti e i test pertinenti trovati per nome e lettore.
15. Sì, elenco e salvataggio degli incantesimi, anteprima e selezione dei talenti.
16. Sì, verificati i due ordini delle coppie, la via di abilità e i posti distinti dello stesso livello.

### Verifiche e limiti del quarto correttivo

- `npx vitest run --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --silent <file>`, con `RILEVA=0`. **559/559 verdi in 23 file** (60,64 s), di cui 121 nei cinque file richiesti. Gli altri 18 sono FeatBrowserAdditionalFeats, SpellsPanel.spellshapeCasts.dom, PetAttackRolls.spunte.dom, dedicationRule, wizardBond, spellsPanelState, featPlanChoices.innatePools, petStats, printCompanions, classCompanionUnified, evocatori.activeFeats, itemSpells.consumables, persistentDamageBonus, r1Regole, repeatPreparation, sheetTabs, spellDamageHeightenE15, wayfinderSlots.
- `npx tsc -b --noEmit` e `npx eslint` sui sette file TS/TSX, uscita 0. Corretto il tipo del parametro di rango facoltativo del test parametrico dopo il primo controllo TypeScript.
- `npm run check:delegato -- --base bd6e9d595 --allow "docs/report/ripasso-796.md,src/components/desktop/FeatBrowser.offerte.dom.test.tsx,src/components/desktop/SpellsPanel.offerte.dom.test.tsx,src/utils/featOffers.test.ts,src/utils/featOffers.ts,src/utils/preparedSlots.test.ts,src/utils/preparedSlots.ts,src/utils/spellOffers.test.ts"` verde con `VITEST_MAX_FORKS=2`. Otto file in area, nessun residuo, parità i18n, dati Foundry intatti, tipi, lint, fixture QA e cinque file di test verdi. `git diff --check` pulito.
- test:guardie: non eseguito, PR già aperta. Nessuna suite completa, build, audit o QA in browser. Nessun CSS toccato. Nessuna decisione richiesta.

## Ciclo di import

PR #800, branch `claude/codex-ripasso-796`, base `6072898d7`. Nessun commit. Il rilievo N1 resta separato come motivato nel secondo correttivo.

### Test visti rossi prima del fix

`importCycles.test.ts` › `has no import cycle outside importCycles.baseline.json` era rosso alla punta. Togliendo solo l'import di `classSpellExtras` restava il percorso `preparedSlots → wizardBond → classFeatureOf → secondaryClassView → preparedSlots`. Ripristinandolo e togliendo solo l'import di `wizardBond` rimaneva il percorso attraverso `classSpellExtras → wizardBond`. Il ritorno passa da `resetPreparedSlots`.

`preparedSlots.ts` ora importa solo i tipi delle due funzioni. `spellOffers.ts` passa il lettore dei doni della divinità e `spellsPanelState.ts` passa lo stesso lettore al lancio o la funzione per lo slot del Mago alla preparazione. La verifica del modo è ancora sulla scheda corrente, anche con una finestra aperta prima di un cambio. Adeguati gli invocanti diretti nei test di wizardBond, preparedSlots, spellOffers e spellsPanelState. Guardia dei cicli 8/8 verde con baseline invariata, primo `npx tsc -b --noEmit` verde.

Per D6, D7 e D8 sono fallite le quattro righe «bersaglio comune» di `spellOffers.test.ts` sia nell'elenco sia al salvataggio, nei due ordini, e le quattro righe «nello slot di rango» di `SpellsPanel.offerte.dom.test.tsx`. Il pannello non mostrava Slow, Invisible Item e Ghostly Weapon e mostrava Detect Creator con Haste. Rossi anche i controlli delle forme in `preparedSlots.test.ts` e le quattro coppie aggiuntive sui resti in `spellOffers.test.ts`. I casi negativi di prudenza Lignify e Return To Essence sono controlli di regressione.

### D6, D7 e D8 nella verifica della PR #800

Player Core pp. 205 e 411. Spell Combination richiede un bersaglio singolo comune, stessa risoluzione e almeno due ranghi di scarto. «If any spell in the combination has further restrictions (such as targeting only living creatures), you must abide by all restrictions». Dopo la morte il corpo è un oggetto, salvo gli effetti che richiedono espressamente una creatura morta.

| Rilievo e slot | Coppia provata nei due ordini | Motivo e dati Foundry |
|---|---|---|
| D6, 5 | Weaken Earth e Slow, sì | «You weaken the bonds that hold earth and stone together». Il materiale qualifica sia la creatura sia l'oggetto incustodito e la struttura. Con Slow basta una creatura di pietra, TS su Tempra. Con Lignify al rango 8, no, richiede «1 creature made of flesh». Rage of Elements pp. 97 e 197, Player Core p. 357. |
| D6, 5 | Locate e Invisible Item, sì | «If the target is a specific object, you must have observed it directly with your own senses». L'alternativa per tipo viene scartata. Resta l'oggetto specifico, compatibile con «1 object». Player Core p. 341, Player Core 2 p. 247. |
| D7, 6 | Detect Creator e Haste, no | «You examine the remains or spiritual residue of a destroyed undead creature». I resti non agiscono, mentre Haste richiede «1 creature». La coppia con Invisible Item è ammessa per i resti fisici. Knights of Lastwall p. 93, Player Core p. 335. |
| D7, 8 | Raise Dead e Haste, no. Raise Dead e Peaceful Rest, sì | «requiring the creature's body to be present and relatively intact» e «The targeted corpse». Il limite di livello rimane sul cadavere. Player Core pp. 348, 352 e 411. |
| D7, 5 | Familiar's Resurrection e Haste, no | «You can channel this connection to resurrect a familiar». Il famiglio morto resta vincolato a proprietario e livello. Impossible Magic p. 137. |
| D8, 5 | Conductive Weapon e Ghostly Weapon, sì | «through the metal of a weapon» e «The target weapon becomes translucent and ghostly». Le due condizioni di impugnatura sono equivalenti. La normalizzazione lascia intatti il metallo e il vincolo sul portatore. Rage of Elements p. 142, Player Core p. 333. |

Il censimento confronta 1.924 voci fino al rango 8. Rispetto al quarto correttivo, Locate aggiunge un oggetto e Weaken Earth tre forme di entrambi i generi. Otto voci passano da creatura a oggetto, incluse cinque voci rituali che restano escluse dalle combinazioni. I bersagli sono ora 728 solo creatura, 113 solo oggetto, 34 misti, 461 senza bersaglio singolo, 537 assenti e 51 ignoti. Le 965 forme hanno rispettivamente 437, 311, 177, 36 e 4 occorrenze con zero, uno, due, tre e quattro qualificatori. I qualificatori distinti restano 232.

Un tentativo di ignorare ogni frammento sconosciuto ha fatto fallire il censimento su Split the Tongue. In «a Deception or Diplomacy check» si sceglie una prova. Il filtro conserva le alternative riconosciute di D6 trattando esplicitamente il materiale e la scelta per tipo. Resta prudente sui testi ambigui, compreso Return To Essence, dove «magically sealed or warded doorway or chest» non autorizza un forziere qualsiasi. Restano i limiti sull'inclusione dei qualificatori documentati nel quarto correttivo.

Altri lettori controllati: `PreparedSlotGroup`, `SpellsPanel`, `getSpellBrowserState`, `getOfferedSpells`, `addBrowserSpellTo`, `prepareAltSpellInSlot`, `castMiraculousSlot`, `wizardBond`, `classSpellExtras`, `classFeatureOf` e `secondaryClassView`. Nessuna modifica alle preparazioni già salvate.

### Checklist del ciclo di import

1. Sì, guardia e regressioni D6–D8 viste rosse prima della correzione.
2. N.a., nessun nuovo testo UI.
3. N.a., nessuna etichetta modificata.
4. Sì, Spell Combination per slug nel DOM e ID Foundry nelle funzioni.
5. Sì, controlli di livello, rango e ripristino degli slot nei test esistenti.
6. N.a., nessuna spunta situazionale.
7. N.a., nessuna scrittura in inventario.
8. Parziale, verificato il pannello condiviso in happy-dom, senza QA in browser.
9. Sì, una sola regola per l'offerta e il salvataggio, nessuna duplicazione dei benefici.
10. Sì, risultati dal giro integrato e conteggi dal censimento.
11. Sì, fonti e casi limite sopra. Durate, danni e gradi di successo invariati.
12. N.a., Advisor indisponibile, nessuna consultazione.
13. Sì, altri bersagli morti dettagliati in tabella. I rituali contano solo nel censimento.
14. Sì, ripetuti i file dei quattro correttivi e i test pertinenti ai lettori.
15. Sì, verificati il pannello, l'elenco, il salvataggio e il lancio miracoloso.
16. Sì, entrambe le direzioni di ogni coppia, vincoli e modi dello slot separati.

### Verifiche e limiti del ciclo di import

- `npx vitest run --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --silent <file>` con `RILEVA=0`. **971/971 verdi in 50 file** (64,08 s). Unione dei file dei quattro correttivi più importCycles, printSpells, secondaryClassSpellcasting, weaponChoiceEffects.lasciatiFuori, classSpells, itemSpells.weaponsDefenses, runelordMythic, SpellsPanel.innateSources.dom e SpellsPanel.restrictedRows.dom.
- `npx tsc -b --noEmit` e `npx eslint` sugli otto file TS/TSX, uscita 0. `git diff --check` pulito. Nessuna differenza in `importCycles.baseline.json` rispetto alla base.
- `npm run check:delegato -- --base 6072898d7 --allow "docs/report/ripasso-796.md,src/components/desktop/SpellsPanel.offerte.dom.test.tsx,src/utils/preparedSlots.test.ts,src/utils/preparedSlots.ts,src/utils/spellOffers.test.ts,src/utils/spellOffers.ts,src/utils/spellsPanelState.test.ts,src/utils/spellsPanelState.ts,src/utils/wizardBond.test.ts"` verde con `VITEST_MAX_FORKS=2`. Tutti i nove file in area, nessun residuo, parità i18n, dati Foundry intatti, tipi e lint puliti, fixture QA e cinque file di test verdi. Le ripetizioni dello script non entrano nel totale.
- test:guardie: non eseguito, PR già aperta. Nessuna suite completa, build, audit, suite isolata o prova manuale nel browser. Nessun CSS modificato.
- Candidato strumento: il censimento numerico rileva le riclassificazioni ma non ne identifica sempre i nomi. Un confronto per ID delle forme cambiate renderebbe immediata la revisione delle sole differenze.
- PR #800 · L’audit `tipiDanno` segnalava 50 qualificatori del bersaglio di Combinazione di Incantesimi. Registrati in `ECCEZIONI` solo per `src/utils/preparedSlots.ts#modifiers`. Audit 14/14 e test `preparedSlots`, `spellOffers`, `importCycles` 81/81 verdi. Altri lettori controllati: `targetForm` e `targetAlternatives`, invariati.
