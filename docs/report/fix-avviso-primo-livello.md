# Seguito di 1C e 1J: l'avviso quando la copia a mano copre la concessione

Branch `claude/fix-avviso-primo-livello`, base `origin/lavoro/migliorie-6` a `5286114a9`.

## Il difetto

Il giocatore prende a mano, al livello della concessione, un talento non ripetibile che l'eredità, il background o la classe gli danno già. La copia a mano copre la concessione, la voce dell'origine non si scrive, e l'avviso (che cercava le voci salvate) non compariva: la scelta andava sprecata senza che l'app lo dicesse.

## La regola ora

Una sola funzione, `alreadyGrantedNote` (in `levelSections.ts`), prende **talento e livello della scelta** e chiede alle **regole** che cosa il personaggio riceve da solo (`utils/automaticFeatGrants.ts`, nuovo). Se una fonte automatica dà quel talento a quel livello o più in basso, la riga della scelta lo dice. Non conta se la voce dell'origine esiste.

- Copia **al** livello della concessione o **sopra**: nota.
- Copia **sotto** il livello di una concessione di classe (Tenace al 1° per un Custode, che lo riceve al 3°): niente nota, perché lì il talento non è ancora «già concesso».
- Una nota sola per riga: eredità, poi background, poi classe. Testi invariati (`featChoice.alreadyFromOrigin`, `featChoice.alreadyFromClass`), nessuna stringa nuova.
- Talento ripetibile: niente nota.
- Solo visualizzazione: nessun passo del ricalcolo cambia comportamento, `character.feats` resta com'è, niente si cancella.

Le fonti, ciascuna con la funzione che già la decide:

| Fonte | Da dove |
|---|---|
| Eredità (regole) | `getHeritageGrantedFeatIds` |
| Background, talento fisso | `backgroundItemFeatIds` |
| Background, talento dell'abilità scelta | `getBackgroundSkillFeatSlug` |
| Background, regole | `getBackgroundGrantedFeatIds` (salta di proposito le due strade qui sopra: da sola non bastava) |
| Privilegi di classe | `getClassFeatureFeatGrants` (estratta da `ensureClassFeatureFeats`, che ora la usa; Warrior of Legend escluso come prima) |

## Righe che possono portare la nota

| Riga del piano | Prima | Ora |
|---|---|---|
| Posto di talento (di ogni livello, anche aggiunto a mano) | nota solo se la voce dell'origine c'era | sempre |
| «Talento del retaggio» (Umano Versatile e simili) | mai | sì: è la strada normale con cui un Guerriero prende Blocco con lo Scudo al 1°, dove non ha un posto di talento generale |
| Scelta dentro un altro talento (Addestramento Generale) | mai | sì, il **caso (2) del revisore**: era semplice |

Per il caso (2) la nota parte dal **valore della casella**, non da una voce: se il personaggio ha già il talento, `applyGrantedFeats` non scrive la voce figlia. Il piano segna con `PlanChoice.grantsFeat` le sole caselle il cui valore è un talento **concesso** dal talento padre (un `GrantItem` che punta a quella scelta), così una casella che si limita a nominare un talento non ha la nota. Le catene `staleLabel` e «già scelto» vengono prima: resta una nota sola.

**Quando si vede il caso (2):** il menu della casella non offre un talento non ripetibile che il personaggio ha già. La nota compare quindi su una scelta salvata prima, o quando l'origine viene scelta **dopo** la casella.

Telefono: legge lo stesso `staleNote` delle righe del piano (`MobileCharacterSheet`). Stampa: nessuna nota, come prima.

## Attese rovesciate

In `classFeatureGrantedFeats.test.ts`, «piano: copia scelta a mano di un talento che la classe concede già»:

1. **«niente nota quando la copia a mano vale da sola…»**: la prima asserzione diceva che il Custode con Tenace preso al 3° non ha nota. È proprio il caso che questo brief chiede di segnalare: ora è un test a parte, «presa al livello della concessione…», che chiede la nota. Le altre asserzioni sono invariate.
2. **«una concessione a un livello più alto della copia non la segnala»**: il caso era scritto a mano (un Guerriero con una voce di Blocco con lo Scudo al 5°). L'avviso ora chiede alle regole, e al Guerriero quel talento spetta al 1°, quindi la nota lì è giusta. Il test tiene la stessa attesa su un caso vero: Custode, Tenace preso al 1°, concessione al 3°.

Cambiano anche due limiti scritti nel report di 1J (non erano test):

- «La copia presa al 1° che copre l'origine non ha nota» e «il talento scelto dentro la scelta di un altro talento»: ora l'hanno.
- **Nano dell'Incudine** con una copia a mano al 1°: 1J la lasciava senza nota («non è in più»). Con la regola nuova ha la nota: il retaggio da solo darebbe le due voci, quindi anche quella scelta è sprecata. L'eccezione in `alreadyGrantedNote` è tolta e il caso ha un test.

## File

- `src/utils/automaticFeatGrants.ts` (nuovo).
- `src/components/desktop/levelSections.ts`: funzione unica, tre tipi di riga.
- `src/utils/classFeatureGrantedFeats.ts`: `getClassFeatureFeatGrants`.
- `src/utils/backgroundItemFeats.ts`: esportata `backgroundItemFeatIds`.
- `src/utils/featPlanChoices.ts`, `planChoiceTypes.ts`, `featSelection.ts`: `grantsFeat` e `grantedChoiceFlag`.
- Test: `src/utils/originFirstLevelNote.test.ts` (nuovo, 20), `classFeatureGrantedFeats.test.ts`.
- `docs/MAPPA-APP.md`: completata la riga del lotto 1J.

## Test visti rossi prima del fix

- `originFirstLevelNote.test.ts`, prima del fix: 13 rossi e 6 verdi (i verdi sono le guardie «niente nota»). Il caso sulla vera scheda Q01 è stato aggiunto **dopo** il codice, su richiesta del revisore: non visto rosso.
- I due del caso (2) in quel giro erano rossi anche per un errore mio (il nome della casella di Addestramento Generale è `feat`). Corretto il test, li ho rivisti rossi spegnendo il solo ramo della casella (modifica temporanea, tolta), poi verdi.
- Le due attese di 1C: rosse sul codice nuovo prima di aggiornarle.

## Limiti

- **Talenti dati dalle specializzazioni e dai moduli di classe dedicati** (musa del Bardo, metodologia dell'Investigatore, ordine del Druido; Blocco con lo Scudo di Comandante, Druido, Esemplare, Inventore, Forgiarune, Taumaturgo e Chierico Warpriest): non sono in `getAutomaticFeatGrants`, quindi niente nota, come in 1C. Aggiungerli richiede un elenco comune di ciò che ogni modulo darebbe, che oggi non c'è.
- Un talento concesso da un **altro talento** (non da una scelta) non è una fonte per la nota.
- Doppia classe: come `getClassFeatureFeatGrants`, conta solo la classe primaria.
- Nel caso (2) con una concessione di classe il giocatore non può arrivarci dal menu (sopra).

## Comandi

Vitest con al massimo 2 processi, un comando pesante alla volta.

- `originFirstLevelNote.test.ts`: 13 rossi su 19 prima del fix, 19 verdi dopo.
- I file di test, non di audit, che usano il piano, le scelte dei talenti, `featSelection`, `backgroundItemFeats` o le concessioni di classe: 87 file, 2506 verdi, 1 saltato.
- Gli audit che leggono il piano (`sceltaTalenti`, `backgroundHeritage`, `k9Stats`, `k10`, `testoIt`): 9 file, 120 verdi, 5 saltati. Modalità normale: `AUDIT_FULL` non rifatto.
- Sonda poi cancellata: il piano di tutte le 193 schede di `scripts/qa/fixtures` ricalcolate ha **una sola** nota di concessione, quella attesa di Q01 (nessun falso positivo).
- `check:delegato --base origin/lavoro/migliorie-6 --audit` su `be3d39230`: `tsc -b` 0 errori, eslint 0 problemi su 9 file, schede QA verdi, 18 file di test cambiati verdi, audit 888 test in 64 file tutti verdi; **unico rosso** le sezioni di consegna di questo report, non ancora scritte.
- Dopo quel giro sono cambiati solo il report, il caso Q01 in più e un commento: i due file di test toccati 104 verdi; poi `check:delegato` senza `--audit`.
- Schede QA e `src/audit`: nessun file cambiato.

## test:guardie: esito

test:guardie: verde in 211 s su `be3d39230`.

## Checklist

1. Test rosso prima del fix: **sì**, con l'eccezione del caso Q01 aggiunto dopo.
2. Stringhe in entrambe le lingue: **sì**, nessun testo nuovo; le due note esistenti sono provate in italiano e in inglese.
3. Nomi inglesi nell'interfaccia italiana: **sì**, la nota usa il nome italiano di eredità e background (testato).
4. Slug e `_id`: **sì**, classe, eredità e talento fisso del background con entrambi.
5. Livello: **sì**, al livello della concessione, sopra e sotto.
6. Righe inerti nel pannello situazionale: **n.a.**
7. Dati calcolati nell'inventario: **n.a.**, il fix non scrive niente.
8. Desktop e mobile: **sì nel codice** (`LevelSidebar` e `MobileCharacterSheet` mostrano `staleNote` senza guardare il tipo di riga), non visto a schermo.
9. Doppia applicazione: **n.a.**, solo avviso.
10. Il report dice quello che fa il codice: **sì**.
11. Regola dal manuale: **n.a.**, nessuna regola nuova: è l'avviso già deciso dal coordinatore.
12. Advisor: **sì**.
13. Estensione ad altri oggetti: **sì**, tutte le righe della tabella di classe e ogni eredità con la scelta propria.
14. Test di tutta l'area: **sì** (87 file).
15. Tutte le strade dello stesso dato: **sì** per le fonti in tabella; quelle escluse sono nei «Limiti».
16. Collisioni e doppioni: **sì**, una nota per riga.

## Da ricontrollare nel browser

A 1440 e 375, in italiano e in inglese:

- Guerriero Umano Versatile con Blocco con lo Scudo scelto come talento del retaggio: nota di classe sotto la riga «Talento del retaggio». Cambiando talento la nota sparisce e la voce di classe torna.
- Ladro con Coercizione Rapida (Quick Coercion) nel posto di talento di abilità del 1°, poi background Guardia: nota con il nome del background sotto quella riga.
- Umano con Addestramento Generale e Robustezza scelta al suo interno, poi background Fortuna Protetta: nota sotto la riga della scelta, rientrata.
- Scheda Q01: la nota sotto il talento generale del 3° c'è ancora, una sola.

## Non verificato

- **Browser:** saltato. Il brief non lo chiede e sul PC lavorano altre sessioni; le righe sono provate sui dati di `buildLevelSections`, non a schermo.
- Build, suite completa, `test:isolated` per intero, `test:shuffle`, CI. `AUDIT_FULL`.
- Stampa: non mostra note, come prima.

## Advisor

All'inizio: il background dà talenti per quattro strade; al 1° un Guerriero non ha il posto generale, quindi le righe vere sono il talento del retaggio e la scelta annidata; riusare le funzioni che già decidono le concessioni; due attese da rovesciare in chiaro; solo visualizzazione. Prima della consegna: completare il report, aggiungere il caso sulla vera Q01, il rimando nel secondo test di 1C, controllare il telefono e dire che il browser è saltato.

## Candidato strumento

Un elenco comune di «che cosa il personaggio riceve da solo» (specializzazioni e moduli di classe compresi): oggi ogni modulo lo sa per sé, e sia questo avviso sia il filtro dei talenti già posseduti ne avrebbero bisogno.
