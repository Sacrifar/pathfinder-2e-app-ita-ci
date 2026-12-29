# Lotto V02-c: errata di Forma Ancestrale, Adozione di Stirpe, Torcia, quattro effetti da un tiro

Branch `claude/fix-v02-c`, **impilato su `claude/fix-v02-b`** (base `f2c4b766e`, l'ultimo commit di V02-b). La PR è verso `lavoro/migliorie-6`: mostra anche i commit di V02-b finché non è unita. Dal triage [triage-3d-v02.md](triage-3d-v02.md), righe 16 e 24, più le decisioni del coordinatore.

## Esito

Fatto. Cinque punti.

| Punto | Che cosa cambia |
|---|---|
| **Forma Ancestrale** | La resistenza di 10 esclude anche il danno **spirituale** (oltre a forza e Tocco Spettrale). Manuale: Player Core 2 p. 258; nessuna errata contraria trovata online (verifica sotto). Errata sull'effetto in `errataSystem.ts` (regola e descrizione inglese). |
| **Adozione di Stirpe** (media) | Il refuso `preselectCoices` di Elemental Existence diventa `preselectChoices`: il talento concesso arriva con la stirpe **oread** già scelta, e i talenti oread contano per la stirpe. Le schede salvate la leggono all'uso (vedi sotto). |
| **Torcia** (bassa) | La Torcia in uso ha un Colpo improvvisato: 1d4 contundente, semplice, **-2 oggetto** all'attacco; accesa (interruttore dell'oggetto) fa anche +1 fuoco. |
| **Quattro effetti a un tiro** | Physical Boost, Battlefield Persistence, Orchestral Brooch, Skinstitch Salve passano al comportamento di V02-b (spunta che si spegne dopo il tiro). Errata `singleRollModifier`: aggiunge `removeAfterRoll` al loro FlatModifier. |
| **Bonus alla CA «contro l'attacco che l'ha innescato»** | Nota che dice di spegnerli a mano dopo quell'attacco: Cutting Eye (con la CA), Guardian's Deflection, Repel Metal, Defense of Liberty. |

## Dettagli

### Forma Ancestrale
- Il testo dell'incantesimo nei dati (inglese e italiano) dice già «forza, spirito e Tocco Spettrale»: era sbagliato solo l'**effetto** della libreria. La descrizione inglese dell'effetto è corretta con `fixKnownEffectDescription` (nuova, in `errataSystem.ts`, letta da `effectLibrary.ts`).
- Il raddoppio (non magico e precisione) resta come in V02-a: scritto, mai applicato.
- **Verifica online (richiesta dell'utente):** nessuna errata trovata per l'incantesimo. [Archives of Nethys](https://2e.aonprd.com/Spells.aspx?ID=2068&Redirected=1) riporta «except force, spirit, and damage from Strikes with the ghost touch property rune»; la scheda del libro dice ultima errata 1.1 del 16/12/2024. Le pagine di errata di Paizo rifiutano le letture automatiche (403): il giro di primavera 2026 non è stato letto.

### Adozione di Stirpe
- Errata `FEAT_RULE_SHAPE_FIXES['elemental-existence']`: sposta il valore sul campo che il lettore guarda.
- Casella del piano, scelta fatta ora: mostra «oread» (non è fra le 54 stirpi proposte), non resta vuota. Provato con `getFeatPlanChoices`.
- **Schede già salvate:** la voce concessa c'è e non ha la scelta (nessun codice riscrive una voce che il talento stesso concede). `getAdoptedAncestrySlugs` (`originGrants.ts`) legge **all'uso** il valore fisso del talento che l'ha concessa; senza il talento o con una scelta del giocatore non cambia. Nessuna migrazione.
- **Casella di una scheda salvata:** il test del piano l'ha trovata **vuota**, cioè avrebbe chiesto una scelta fra 54 stirpi senza oread (e una scelta lì avrebbe nascosto oread). `featPlanChoices.ts` non la chiede più quando il talento che concede ha già deciso la stirpe (solo Adozione di Stirpe, solo senza scelta salvata). Un Adozione di Stirpe preso dal giocatore chiede la casella come prima. Test rosso prima, poi verde.
- I talenti oread per la stirpe passano da `getCountedAncestrySlugs`, la lista che `FeatBrowser` usa: provato fin lì, non il catalogo nel browser.

### Torcia
- `ruleToWeapon` (`grantedUnarmedStrikes.ts`): una regola Strike con `otherTags: ['improvised']` e senza nome prende il nome dell'oggetto, `tags: ['improvised']`, nome italiano «Torcia» (quello dell'oggetto in `equipment.it.json`).
- Delle due regole (accesa / spenta) vale quella il cui predicato regge: il danno proprio dell'oggetto (`{item|_id}-damage`, +1 fuoco) si attacca al suo Colpo, come per un'arma con un interruttore proprio: sta **nel danno** («+1 fuoco» nella riga), non è una spunta da confermare. Solo per gli oggetti improvvisati, per non cambiare le altre fonti.
- **-2 oggetto:** `getWeaponAttackBonus` (`pf2e-math.ts`), unico posto del tiro per colpire. Non lo prendono: chi ha la **Dedizione dell'Improvvisatore di Armi** (Player Core 2: «You don't take the normal -2 penalty to attack rolls with improvised weapons»; nei dati un `AdjustModifier` su `strike-attack-roll`, slug `improvised`, `suppress`: si legge la **regola**, non il nome del talento) e il Magus di **Maelstrom Resurgente**. Funzione `ignoresImprovisedPenalty` in `utils/improvisedPenalty.ts` (rilievo del revisore sulla PR; test rosso prima, poi verde, e il talento sopra il livello del personaggio non conta). La nota di `ruleCoverage.json` («la scheda non applica quel -2») era diventata falsa: riscritta. Non ho trovato un dettaglio del tiro per colpire dove nominare il -2 (nessuna scomposizione in parti: ricerca nel codice, non verificato sul tooltip della riga dell'arma nel browser).
- Il suggerimento `weapons.improvisedHint` diceva che la scheda non applica mai il -2: riscritto (non lo applica all'arma segnata a mano nelle opzioni; sì al Colpo di un oggetto che è già improvvisato).
- Le Fasciature dei Colpi Potenti (Handwraps of Mighty Blows) con potenza +2 e Percussione investite: il Colpo della Torcia (arma semplice) **non** le prende, quello senz'armi sì (+2). Il Colpo senz'armi non cambia con la Torcia in uso; una Torcia portata ma non in uso non ha Colpo. Tutto con test.

### Quattro effetti a un tiro
Letto il testo delle fonti: Physical Boost «il **prossimo** controllo di Acrobazia, Atletica, TS su Tempra o Riflessi»; Battlefield Persistence «il TS che l'ha innescata»; Orchestral Brooch (trigger: tiri Intrattenere); Skinstitch Salve, Stitch Wounds: «il tiro di Medicina che l'ha innescato».

| Effetto | Spunta | Tiri |
|---|---|---|
| Physical Boost | +2 stato | Acrobazia, Atletica, Tempra, Riflessi |
| Battlefield Persistence | +2 stato | tutti i tiri salvezza |
| Orchestral Brooch | +1 stato | Intrattenere |
| Skinstitch Salve | +2 oggetto | Medicina |

- La regola dei gradi di Orchestral Brooch e Skinstitch Salve (successo → successo critico) resta **automatica finché l'effetto è acceso**, come per Tempt Fate: un tiro fatto senza spunta riceve la promozione senza il bonus e non spegne l'effetto.
- Le note di Orchestral Brooch e Skinstitch Salve ora dicono «spunta il bonus su quel tiro e l'effetto si spegne da solo (con i dadi veri spegnilo a mano)». Il testo inglese dell'errata coincide con `en[chiave]` (guardia `effectExtraNotesI18n.test.ts`).
- Offerte degli alleati: nessuno dei quattro id è nel catalogo.

### Note CA
Chiavi nuove `effects.note.cuttingEyeAc` e `effects.note.acOneAttack` (inglese e italiano, accanto alle altre note degli effetti), nessun nome nuovo.

## Cambio di numeri

- **Forma Ancestrale:** la voce di resistenza ha una eccezione in più (spirito). Il numero non cambia.
- **Quattro effetti:** le schede salvate con uno acceso perdono il bonus dai numeri (stesse conseguenze di V02-b); torna spuntandolo sul tiro.
- **Torcia:** una Torcia in uso aggiunge una riga ai Colpi (non c'era).
- **Adozione di Stirpe:** nessun numero; per chi ha Elemental Existence, i talenti di stirpe oread diventano disponibili.

## Chiavi dell'elenco noto (`ruleFields.known.ts`)

| Chiave | Prima → dopo |
|---|---|
| `GrantItem.preselectCoices` | «da verificare (media)», 1 caso → **tolta** (l'errata fa sparire il refuso dai dati letti) |
| `Strike.otherTags` | «da verificare (media)», 2 casi → **tolta** (letta da `ruleToWeapon`) |

Unica modifica sotto `src/audit`: `ruleFields.known.ts`. Nessuna fotografia riscritta (`situationalNoChange` verde senza ritocchi, K16 e fixture QA invariate).

## File

`data/errataSystem.ts`, `data/effectLibrary.ts`, `i18n/en.ts`, `i18n/it.ts`, `utils/grantedUnarmedStrikes.ts`, `utils/pf2e-math.ts`, `utils/magusStudyStrikes.ts`, `utils/originGrants.ts`, `utils/featPlanChoices.ts`, `docs/MAPPA-APP.md`, test: `fixV02c.test.ts` (nuovo, 21 test), `activeEffects.test.ts`, `grantedStrikesRange.test.ts`.

**Test cambiati di significato:**
- `grantedStrikesRange.test.ts`, due test sulla Torcia: dicevano «la Torcia non genera un Colpo: è già un'arma». La premessa era **falsa**: nell'elenco delle armi non c'è nessuna Torcia (è equipaggiamento) e impugnata non aveva nessun Colpo. Ora controllano un Colpo solo; la Pozione di Pugno di Pietra resta senza Colpo; la scansione dei dati ammette l'unica eccezione, «Torch [improvvisata]».
- `activeEffects.test.ts`, due test di Skinstitch Salve: il +2 non è più un buff ma una spunta (stessi numeri), e la nota ha il testo nuovo.

## Comandi eseguiti (con risultato)

Tutti in locale, uno alla volta, a PC libero.

- Test dell'area, primo giro (191 file: gli effetti, i Colpi concessi, le stirpi, il Magus, le note): 5299 passati e 4 rossi, tutti attesi (vedi sopra); i quattro test sono stati aggiornati.
- Test dell'area **sullo stato finale** (244 file, in due parti per la lunghezza della riga di comando di Windows): **tutto verde**: parte 1, 112 file e 1729 test; parte 2, 132 file e 4303 test (6032 in tutto, `situationalNoChange` compreso, nessuna fotografia riscritta).
- **test:guardie: esito verde in 3 corse** (63 file / 3712 test, 12 file / 160, 1 file / 2), lanciate **dopo l'ultima modifica ai sorgenti** (la casella di Adozione di Stirpe).
- `npm run audit:effects`: **64 file, 696 passati e 5 saltati, verde**, anche questo sullo stato finale (`k9Invariants` ha dato esito).
- `npm run lint`: 0 errori, 62 avvisi (il tetto), sullo stato di prima dell'ultima modifica (poi eslint dei file cambiati: 0 problemi in `check:delegato`).
- `npm run check:delegato` (senza `--audit`): **VERDE** sullo stato finale (`tsc -b` 0 errori, eslint 0 problemi, fixture QA verde, 16 file di test cambiati verdi). Un primo giro era rosso per due test miei (la Torcia compare due volte nella scansione, Skinstitch ha anche la spunta dei gradi): corretti.
- **Base:** `origin/lavoro/migliorie-6` è andata avanti (`20ee88654`); merge di prova in sola lettura (`git merge-tree`): nessun conflitto. Sovrapposizioni di file: solo `docs/MAPPA-APP.md`, `i18n/en.ts`, `i18n/it.ts` (si uniscono).
- Il commit «wip» resta nella storia del branch (messaggio non rifatto: nessuna riscrittura di commit già pubblicati).

## Checklist (DELEGA)

1 test rossi prima: sì. 2-3 stringhe EN/IT e nomi: sì, nessun nome nuovo («Torcia» è quello dell'oggetto). 4 slug e `_id`: la Torcia usa `{item|_id}-damage` (nel codice), l'errata di Elemental Existence è per slug. 5 livello: nessun dato cancellato; il fisso di Adozione di Stirpe vale a ogni livello. 6 righe inerti: nessuna aggiunta al pannello. 7 dati calcolati salvati: la scheda salvata si legge all'uso, niente migrazione. 8 desktop e mobile: stesso codice, non provato nel browser. 9 doppia applicazione: il +1 fuoco della Torcia sta solo nel danno (la spunta non esiste). 10 il report dice quello che fa il codice: sì. 11 manuale: Forma Ancestrale (p. 258, letto nel manuale e su Archives of Nethys), Torcia e Maelstrom Resurgente (descrizioni); per i quattro effetti la descrizione. 12 advisor: sì, due volte. 13 estensioni in blocco: no. 14 test dell'area: sì. 15 strade del dato: il -2 e il nome passano da un solo punto; l'attacco della Torcia in dettaglio e nel tiro è lo stesso numero (`getWeaponAttackBonus`). 16 collisioni: nessuna.

## Test visti rossi prima del fix

`fixV02c.test.ts`: 16 rossi su 17 al primo giro (Forma Ancestrale 2, Adozione di Stirpe 2, Torcia 2, quattro effetti 7, note CA 4; passava solo la guardia sulla regola dei gradi). In seguito: la scheda salvata di Adozione di Stirpe (rosso con il lettore tolto, poi verde), la Torcia portata ma non in uso, e Maelstrom Resurgente.

## Da ricontrollare nel browser (1440 e 375)

- Torcia nell'inventario, impugnata: riga dei Colpi «Torcia» con 1d4 contundente e attacco di 2 in meno rispetto a un Randello; accendendola (interruttore «accesa») la riga mostra «+1 fuoco». A 375 la riga non sbordi.
- Personaggio con Elemental Existence: la casella di Adozione di Stirpe mostra «oread» (non vuota), e il catalogo dei talenti offre i talenti oread.
- Forma Ancestrale accesa: Difesa mostra «resistenza 10 a tutti i danni (tranne forza, spirito, …)».
- Physical Boost, Battlefield Persistence, Orchestral Brooch, Skinstitch Salve accesi: i numeri della scheda non cambiano e la spunta c'è sul tiro.
- Cutting Eye con la CA: la riga dell'effetto ha la nota «spegni l'effetto dopo quell'attacco».
- Nessuna voce LL attesa risolta.

## Non verificato

- Niente browser.
- Suite completa, `test:isolated` oltre le guardie, build.
- Le pagine di errata di Paizo (403): non letta la primavera 2026.
- Il manuale non è stato riletto per i quattro effetti (vale la description); Maelstrom Resurgente: description della classe.

## Decisioni richieste

Nessuna. Nota per il coordinatore: la premessa «la Torcia è già un'arma» dei due test vecchi era sbagliata (vedi sopra).

## Follow-up (non corretti)

- Maelstrom Resurgente rende improvvisate le armi con tratti e dado minimo anche per la Torcia (oggi legge il flag a mano nelle opzioni dell'arma, che la Torcia non ha): qui solo il -2.
- Resta da decidere se l'interruttore «accesa» della Torcia, oggi una riga del pannello situazionale, vada anche sulla scheda dell'oggetto.

## Advisor

Due consultazioni.

1. Prima di scrivere il codice dei punti dopo i test: Adozione di Stirpe (schede salvate e casella del piano, da cui il lettore all'uso e il test sul piano), Torcia (casi mancanti, il -2, il testo del suggerimento, la costruzione dei fatti una volta sola), i quattro effetti (offerte degli alleati, test vecchi, regola dei gradi automatica), elenco noto, testo di Forma Ancestrale (già corretto nei dati dell'incantesimo), report impilato su V02-b.
2. A lavoro committato: ha bloccato su quattro punti, tutti chiusi. (a) Il `check:delegato` era rosso e il report aveva dei segnaposto: rilanciato, verde, compilato. (b) La scheda salvata di Adozione di Stirpe: il test sulla casella del piano la trovò **vuota**, quindi la casella non si chiede più (difetto vero, corretto con test). (c) Fasciature dei Colpi Potenti: il titolo del test le nominava ma non le equipaggiava; ora le equipaggia con rune e il Colpo della Torcia non le prende. (d) Controllo dei conflitti con la base. Restano non bloccanti: il commit «wip» nella storia (dichiarato) e la frase «nessuna scomposizione del tiro per colpire» (letta con una ricerca, non sul tooltip della riga dell'arma: non verificata a mano).
