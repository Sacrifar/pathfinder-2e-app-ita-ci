# Creature L0a: una sola strada di resa italiana

## Esito

Fatto il § 4 «L0a» di [piano-creature.md](piano-creature.md). Branch `claude/creature-l0a` da `origin/lavoro/migliorie-6` (`cd9cdd0b9`). Nessuna traduzione nuova e nessun nome italiano nuovo.

## File e comportamento

- **Una funzione di resa** (`localizeMonsterForDisplay`, `summonLocalization.ts`) per carta evocata, anteprima delle evocazioni e Archivio. Sostituisce `localizeSummonMonster`; la vecchia `localizeArchiveMonster` diventa `localizeArchiveAbilities` e serve solo alle etichette dei tiri dell'Archivio.
- **Mostri del GM** (`GMMonstersPage`: scheda in combattimento e nell'editor, menu «mostro», elenco del bestiario, avviso della copia): le copie dell'archivio sono in italiano. L'editor mostra e salva i dati in inglese come prima.
- **Quale mostro è una copia dell'archivio:** quello con `source` non vuoto (l'id della copia è nuovo). Nessuna delle 6.121 creature dei pack ha la fonte vuota. Un mostro creato a mano non si traduce. Limiti: una copia a cui il GM cancella la fonte torna in inglese; un mostro fatto a mano a cui il GM scrive una fonte viene trattato come copia.
- **Precedenza del GM:** `nameIt` (mostro, Colpo, capacità), `textIt` e `descriptionIt` vincono. Testi di capacità e descrizioni si cercano per testo inglese: un testo modificato non combacia più e resta quello del GM. I nomi (creatura, Colpi, capacità) si traducono per nome: in una copia dell'archivio, un nome inglese scritto dal GM che coincide con una voce delle tabelle viene mostrato in italiano.
- **Élite / Debole:** `applyAdjustment` salva `nameIt` = «Electric Eel (Élite)». Quel valore, e solo quello composto in automatico, a schermo diventa «Anguilla Elettrica (Élite)»; il dato salvato non cambia. I testi delle capacità i cui numeri sono stati aggiustati non combaciano più con la chiave e restano in inglese.
- **Nulla di tradotto esce dalla scheda.** `GMMonsterStatBlock` riceve la copia di resa più `adjustSource` (copie Élite/Debole e iniziativa) e `logMonster` (nomi nelle etichette dei tiri). Un test preme tutti i pulsanti di tiro e confronta ciò che riceve la sessione: identico.
- **Archivio:** nomi (anche nell'elenco, **ordine invariato**), Colpi e nomi nei `title` degli incantesimi in italiano dove esiste la resa. Avviso `gm.archive.englishContent` riscritto in en e it. Supera la decisione B25.
- **Effetti dei Colpi:** se un effetto porta il nome di una capacità della stessa creatura che ha un nome italiano, si usa quello (`monsterDamageTextIt(danno, capacità)`). Cambia la riga del glossario «Voci di effetto proprie di una creatura restano in inglese», aggiornata.
- **Descrizioni:** solo il punto di lettura (`creatureDescriptions.ts`), con la tabella vuota; file e caricamento sono di L0b. La chiave è il testo inglese normalizzato. Mai salvata sul mostro o sul compagno.
- Gli evocati mostrano in italiano anche la riga PF della Guarigione Rapida (prima solo l'Archivio).
- In inglese la funzione di resa restituisce lo stesso oggetto.

## Punto 4: tracciato dell'iniziativa e registro della sessione (proposta, non fatto)

Oggi, e dopo questo lotto, i nomi che finiscono nella sessione sono quelli di prima: per una copia del bestiario restano in inglese («Electric Eel: Jaws»), anche se la scheda sopra dice «Anguilla Elettrica» e «Fauci». Vale anche per la finestra dei dadi, che mostra la stessa etichetta. Lettori che scrivono o elencano nomi per la sessione: `GMSessionManager` (aggiunta al tracciato), `GMAddCreaturePopover` (scelta e ricerca), `GMEncounterLibrary`, `handleStatBlockRollInit`.

Proposta, un lotto piccolo:
1. **Etichette dei tiri:** passare le parti bilingui già previste (`{ en, it }` di `nameLabelParts`), così ognuno al tavolo legge nella sua lingua. Serve solo togliere `logMonster` dalla scheda del GM. Non cambia il formato dei dati condivisi.
2. **Tracciato:** il nome è un testo salvato e letto dai giocatori. Consiglio di lasciarlo com'è nei dati e di tradurlo alla resa solo se la voce ha un `monsterId` del bestiario locale; per i giocatori, che non hanno il bestiario, servirebbe un campo in più con il nome italiano, da controllare in `firestore.rules`.
3. **Elenchi del GM** (popover e libreria incontri): usare `shownMonsterName` insieme al punto 2, non prima, perché l'elenco non dica un nome diverso da quello che entra nel tracciato.

## Chiavi degli elenchi noti: prima → dopo

`src/audit/testoIt.known.ts`: **da 33 a 25 righe** (16 viste dal campione). Rimosse a mano solo queste, tutte dopo che l'audit le ha date per corrette:

| Chiave | Prima → dopo | Visto con | Nel piano era |
|---|---|---|---|
| `inglese\|Dagger` | 1 → tolta | campione (`audit:effects`) | L0a |
| `inglese\|Fist` (`title`) | 1 → tolta | campione | L0a (da confermare) |
| `inglese\|Thrown Bottle` | 1 → tolta | campione | D1 |
| `inglese\|Mostra i dettagli di Daze` | 1 → tolta | `AUDIT_FULL=1` | L0a |
| `inglese\|Mostra i dettagli di Detect Magic` | 1 → tolta | `AUDIT_FULL=1` | L0a |
| `inglese\|Mostra i dettagli di Telekinetic Hand` | 1 → tolta | `AUDIT_FULL=1` | L0a |
| `inglese\|più stunning shock` | 1 → tolta | `AUDIT_FULL=1` | N1 |
| `inglese\|#d#-# contundente più #d# elettricità più stunning shock` (`title`) | 1 → tolta | `AUDIT_FULL=1` | N1 |

«Thrown Bottle» aveva già la resa («Bottiglia Lanciata») in `creatures-summon.json` `strikes`: mancava solo l'applicazione nell'Archivio, quindi D1 non deve aggiungerla. Per il piano ([piano-creature.md](piano-creature.md), aggiornato): N1 passa da 12 a 10 righe e D1 da 9 a 8.

**Altra modifica sotto `src/audit`:** in `testoIt.audit.test.ts` la soglia contro un elenco svuotato per sbaglio scende da «> 18» a «> 15», perché il campione ora vede 16 righe note; motivo scritto nel commento.

## Comandi eseguiti (con risultato)

- `npm run generate:pf2e-data`: ok.
- test:guardie: esito **verde** sul codice finale (`60defd867`, in 225 s; principale 63 file, 3.712 test; audit 12 file, 160; isolati 1 file, 2, tra cui `gameDataModuleScan`). Era verde anche sul primo commit `9af5dd5d1` (191 s).
- Test dei file che usano i moduli toccati (compresi i due nuovi), su `9af5dd5d1`: 32 file, 424 test verdi. La ricerca ne trovava 33: il trentatreesimo è `gameDataModuleScan`, della config isolata, verde dentro le guardie.
- `summonTexts.orphans` e `bestiaryTexts.orphans` (config isolata), su `60defd867`: 3 test verdi.
- `npm run audit:effects` su `9af5dd5d1` (699 s, `maxForks=2`): 63 file verdi, 1 rosso (`testoIt`: le 3 righe del campione ormai corrette). Il giro intero **non** è stato ripetuto dopo averle tolte; è stato rilanciato `testoIt` da solo. L'elenco `testoIt.known` è letto, tra gli audit, solo da `testoIt` (fuori dagli audit anche da `scripts/obsidian/fonti.mjs`, non lanciato).
- Lint, `check:delegato`, `testoIt` a campione e QA del browser: sul codice di `60defd867` (dopo `9af5dd5d1` sono cambiati solo i due file di `testoIt` e il report).
- `AUDIT_FULL=1` di `testoIt` e `testoItEn` (1.434 s): `testoItEn` 8 su 8 verdi. `testoIt` rosso solo per le altre 5 righe corrette; nessun difetto nuovo. Dopo averle tolte il giro completo **non** è stato ripetuto.
- `testoIt` a campione sullo stato finale: verde (10 superati, 3 saltati nel modo campione).
- `npm run lint`: 0 errori, 62 avvisi (il tetto).
- `npm run check:delegato -- --base origin/lavoro/migliorie-6 --allow …` (senza `--audit`): **VERDE** (`tsc -b` 0 errori, eslint 0 problemi su 20 file, 14 file di test). Avviso di stile: un `style={{}}` segnalato come nuovo in `GMMonsterStatBlock.tsx` è quello di prima, sulla riga in cui è cambiato il nome della variabile.
- `npm run qa:lingua-layout -- --solo gm-combattimento,gm-scheda-mostro,gm-editor,gm-archivio,gm-archivio-creatura,evocazione-scegli,evocazione-scheda` (sola lettura, 1440 e 375): **verde**, 0 voci nuove. Restano le 8 già note del Goblin Warrior (testi non ancora tradotti, lotto T1). Nessun `--aggiorna` né `--abbassa`.

## Altri lettori controllati

- Resa: `SummonCard`, `SummonPickerModal`, `GMCreatureBrowser`, `GMMonstersPage`, `MonsterAdjustmentBar` (nome nell'anteprima).
- `attack.damage`: `parseAttackEffects` e `attackDamageRolls` leggono ancora la stringa inglese; cambia solo il testo mostrato.
- `action.name`: glossario, ricariche (`rechargeActionStates`) e manovre invariati.
- Sessione: `prepareMonsterRoll` salva id, nome e Destrezza di `logMonster`; `handleStatBlockRollInit` riceve il mostro salvato.
- Non toccati di proposito: `GMSessionManager`, `GMAddCreaturePopover`, `GMEncounterLibrary` (vedi punto 4).
- `docs/MAPPA-APP.md`: due righe nuove (2.10 e 2.11).

## Test visti rossi prima del fix

- `GMMonstersPage.resaItaliana.dom.test.tsx` › «scheda combat…» e «scheda editor…»: rossi (`expected '' to be 'Anguilla Elettrica'`).
- `GMMonsterStatBlock.resaItaliana.dom.test.tsx`: al primo giro tutto il file era rosso per il modulo mancante. Scritte le funzioni di resa e prima di toccare i componenti, restavano rossi i sei test su ciò che si vede o esce dalla scheda: effetto del Colpo, `title` degli incantesimi, descrizione, tiri identici (pagina GM e Archivio), iniziativa e copia Debole. I quattro test sulle funzioni pure non sono mai stati rossi per un'asserzione, solo per l'importazione mancante.

## Test esistenti modificati

Rinominate le chiamate in `GMMonsterStatBlock.test.tsx`, `SummonPickerModal.test.tsx`, `rollLabel.test.ts`, `summonTexts.test.ts` e `summonLocalization.test.ts`, senza cambiare le aspettative. Il blocco «Archivio creature del GM» ora prova `localizeArchiveAbilities`: le sue aspettative (nome e Colpi inglesi) valgono per il registro, non più per lo schermo (commento nel file). `GMMonsterStatBlock.archiveAdjust.dom.test.tsx` è invariato.

## Checklist

1. Test rosso prima del fix: **sì**, con il limite scritto sotto per i quattro test sulle funzioni pure.
2. Stringhe in entrambe le lingue: **sì**, una sola chiave cambiata, in `en.ts` e `it.ts`.
3. Nomi inglesi nell'interfaccia italiana: **parziale**: resta inglese ciò che non ha ancora una resa (lotti N e T), e le etichette dei tiri per le copie salvate (punto 4).
4. Slug e `_id`: **n.a.**, nessun rilevatore di talenti o oggetti.
5. Livello: **n.a.**
6. Righe inerti nel pannello situazionale: **n.a.**, pannello non toccato.
7. Dati calcolati non salvati: **sì**: la copia di resa non si salva; test su copia Élite/Debole, iniziativa e bestiario in archivio locale invariato.
8. Desktop e mobile: **sì** per i componenti condivisi; QA in lettura a 1440 e 375 sulle schermate del GM e delle evocazioni.
9. Doppia applicazione: **sì**: `nameIt`/`textIt` già presenti non vengono ricalcolati e `attack.damage` si traduce solo alla resa.
10. Il report dice quello che fa il codice: **sì**, conteggi presi dagli output.
11. Regola dal manuale: **n.a.**, nessuna regola di gioco cambiata.
12. Advisor: **sì**.
13. Estensione ad altri oggetti: **n.a.**
14. Test di tutta l'area: **sì**, trovati con grep sui moduli toccati; quelli delle config isolata e audit sono girati con la loro config (vedi comandi).
15. Tutte le strade dello stesso dato: **sì** per nome della creatura (titolo, menu, elenco, avvisi, anteprima Élite); tracciato ed elenchi di aggiunta esclusi di proposito.
16. Collisioni e doppioni: **sì**: le ricariche e il glossario usano ancora `name` inglese; le chiavi dei testi tradotti non cambiano.

## Misure CSS

Nessun CSS toccato. I nomi italiani possono essere più lunghi di quelli inglesi: righe da guardare in «Da ricontrollare nel browser».

## Da ricontrollare nel browser

A 1440 e 375, in italiano (e un controllo rapido in inglese, che non deve cambiare):

| Schermata | Cosa fare | Atteso |
|---|---|---|
| GM → Archivio | cercare «anguilla elettrica» | riga con il nome italiano; scheda con nome, Fauci e Coda, «più Scossa Stordente»; avviso nuovo; nessun nome tagliato o spezzato nella riga |
| GM → Archivio → «Copia» | copiare e aprire Combattimento | menu, scheda e avviso in italiano; i pulsanti tirano come prima |
| GM → Editor | stessa copia; cambiare il testo di una capacità | campi dell'editor in inglese; a destra il testo modificato resta quello scritto |
| GM → Élite sulla copia | guardare anteprima e nuovo mostro | «Anguilla Elettrica (Élite)» |
| GM → mostro creato a mano chiamato «Wolf» | guardare elenco e scheda | resta «Wolf» |
| GM → Combattimento con sessione | tirare un Colpo e l'iniziativa | etichette e tracciato come prima del lotto |
| Archivio → Adept | guardare gli incantesimi | `title` con il nome italiano |
| Scheda → Compagni, creatura evocata | aprire la carta | come prima, più la riga PF della Guarigione Rapida se presente |
| GM → Combattimento con una copia nel tracciato | confrontare tracciato, finestra «aggiungi creatura», menu «mostro» e scheda | tracciato e finestra dicono il nome inglese, menu e scheda quello italiano (vedi Decisioni richieste) |

## Non verificato

- Nessuna prova a mano nel browser: il QA in lettura apre le schermate, ma non copia una creatura, non usa Élite/Debole e non fa tiri in sessione.
- Le descrizioni tradotte sono provate solo con una tabella iniettata nei test: in app la tabella è vuota fino a L0b.
- `tsc -b` solo dentro `check:delegato`; test isolati completi, build e CI non lanciati.
- Per i difetti di lingua il QA del browser ha visto solo le sette schermate elencate.

## Decisioni richieste

**Due nomi per lo stesso mostro nella scheda «Combattimento»** (nuovo con questo lotto, per le copie dell'archivio in italiano): tracciato dell'iniziativa e finestra «aggiungi creatura» dicono «Electric Eel», il menu e la scheda accanto «Anguilla Elettrica». Anche le etichette dei tiri restano in inglese. **Consiglio:** unire L0a così com'è (senza il punto 4 nulla di condiviso cambia) e fare subito dopo il lotto del punto 4. L'alternativa è tenere L0a in attesa e unirli insieme.

## Advisor

Due consultazioni in questo lotto.
1. Prima di scrivere il codice: nulla di tradotto deve uscire dalla scheda (da cui `logMonster`), criterio della fonte per le copie salvate, cricchetti da lanciare davvero invece di prevederne l'esito.
2. A lavoro committato: guardie da rilanciare sul commit finale, test isolati da lanciare o dichiarare, i due nomi in «Combattimento» spostati tra le decisioni, verifica di «Thrown Bottle» e dei nomi vecchi (nessun residuo in `utils`, `components`, `pages`, mappa e glossario).
