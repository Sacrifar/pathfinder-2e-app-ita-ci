# Revisione del correttivo della PR #793 (L0 misura)

Diff `d1659ecb2..8803c14a4`, ramo `claude/cert-l0`, 8 file. Revisione in sola lettura, nessun commit. Gravità secondo la scala di
`docs/QA-PLAYBOOK.md`. Prove su un worktree temporaneo della punta (nello scratchpad, poi rimosso), con `npm run generate:pf2e-data`
e un test usa e getta (`vitest.cert.config.ts`, `maxForks=1`) sul Ladro che il copione costruisce.

## Esito

**Accettabile.** Tutti i miei rilievi sono chiusi (A1, M1, M2, B1, B2, B3 come segnalazione); restano solo due osservazioni basse (O1, O2).
Dei tre difetti dell'app dichiarati dal banco: **il primo è vero e l'ho riprodotto in tutti e due i casi**. Il secondo è B3, già
riprodotto. **Il terzo non è un difetto visibile**: differisce una fotografia salvata, mentre i valori che la scheda mostra sono uguali
nei due percorsi. I nuovi tempi sono coerenti con il codice; la proposta di 12 parti regge come stima per eccesso.

## Rilievi della prima revisione

| Voce | Chiusa | Prova |
|---|---|---|
| A1 guardia `rawFeatsReads` rossa | **sì** | `'certificazione'` in `SKIP_DIRS` (`rawFeatsReads.audit.test.ts:46-48`). Il motivo nel commento regge: la cartella costruisce personaggi di prova e confronta i salvataggi grezzi, come `utils/__fixtures__`. Il confronto è per percorso esatto (`SKIP_DIRS.has(relative(SRC_ROOT, dir))`), quindi salta solo `src/certificazione` e nessun'altra cartella con lo stesso nome. Il buco esiste solo se un giorno ci finisce codice dell'app: oggi nessun file fuori da `src/certificazione` la importa (`git grep` sulla punta). Vedi O1. Il delegato dichiara `test:guardie` verde |
| M1 globali e moduli finti | **sì** | `preparaScheda`/`ripristina` in `beforeAll`/`afterAll`, con due test in un `describe` successivo (globali e `fetch` rimessi, DOM vuoto, modulo finto di `dice-box` tolto). `pwaUpdates` non ha una prova propria. Usa la stessa chiamata (`vi.doUnmock` con lo stesso specificatore del `vi.mock`) e lo stesso `vi.resetModules()`, e `src/testSetup.ts` rivaluta comunque componenti e servizi nel file dopo uno che ha usato `vi.mock` (`prevUsedMock`, riga 116). Rischio basso: una prova in più costerebbe due righe, ma non la ritengo necessaria. Regola per L9 scritta nel progetto |
| M2 elenco del posto di classe senza archetipi | **sì** | `elencoOfferto` ora offre anche i talenti d'archetipo (`isArchetypeFeat`) filtrati con `isFeatAvailableForCharacter`, come `FeatBrowser` (`\|\| isArchetypeFeat(f)`). Il costo del posto di classe sale a 196-221 ms e il personaggio prende molte Dedizioni: il report lo dice («caso pesante») |
| B1 togli e rimetti senza la rimozione vera | **sì** | `rimuovi` è la copia di `handleRemoveFeat` (`CharacterSheetPage.tsx:586-637`): stesse funzioni nello stesso ordine (`hasOnlyGrantedCopies`, `removeSingleDedicationEntry`/`removeDedicationAndArchetypeFeats`, `withoutRemovedFeat`, `updateDedicationTrackingOnRemove`, `reconcileDedicationTracking`, ricalcolo). L'indice preso dalla riga, o -1 per una copia concessa, è lo stesso dell'app. `rimetti` rifà dal copione solo ciò che risulta vuoto |
| B2 proposta delle parti | **sì** | Il progetto ora dice «a ogni lancio del coordinatore», il fattore 1,6 da un solo file, il costo fisso di ogni parte (~1,5 min) e la memoria (heap misurato, stabile intorno a 1,4 GB dopo 321 montaggi) |
| B3 caselle «Scelta N» compattate (app) | **dichiarato** | Elencato come difetto 2 dell'app; il copione lo segnala (sotto) |

## Il copione dell'addestramento nasconde B3?

**No.** Adesso il copione sceglie nella «Scelta N» che l'azione nomina solo se è vuota. Se è piena prende la prima vuota a schermo,
come farebbe l'utente che la vede occupata, e non sovrascrive mai. Dopo ogni scelta controlla che il valore compaia nella casella in
cui è stato scelto: se compare altrove lo segnala come difetto dell'app (`applica`, callback `altrove`, chiave
`valore in un'altra casella`). Nella costruzione in ordine B3 non scatta (si riempie sempre la prima vuota). Nell'ordine permutato sì,
ed è registrato: è proprio il caso che avevo riprodotto (`class-training-7` = Natura con 6 scelte fatte → compare in «Scelta 7»).
Una precisazione: il controllo `altrove` è passato solo nel rigioco permutato, non in `rimetti`. Basta così, perché dopo una rimozione
le caselle vuote si riempiono in ordine.

## Difetti dell'app dichiarati dal banco

| # | Difetto | Riprodotto | Causa probabile | Gravità |
|---|---|---|---|---|
| 1a | Togliere una Dedizione porta via le Conoscenze Aggiuntive concesse da altri talenti | **sì** | `utils/archetypeDedication.ts:514`: `grantedFeatIds.includes(charFeat.featId)` toglie ogni voce con l'id del talento concesso dalla Dedizione (`additional-lore`), senza guardare `grantedBy`/`choiceParentId` | **alta** |
| 1b | Talento ripetibile preso due volte: togliere una copia porta via anche il talento concesso dall'altra | **sì** | `utils/backgroundItemFeats.ts:128` (`withoutRemovedFeat`): toglie ogni voce `bonus` con `grantedBy` uguale all'id del talento. `grantedBy` è solo l'id (`featSelection.ts:158`), uguale per le due copie; `choiceParentId` le distinguerebbe (`advanced-general-training:ancestry:13:31` contro `…:17:40`) ma non è letto | **media** |
| 2 | «Scelta N» dell'addestramento compattate | **sì** (prima revisione) | `utils/featurePlanChoices.ts:197-199`: `manual[index] = value` e poi `manual.filter(Boolean)` | **bassa** |
| 3 | Compagno druidico 166 PF costruendo prima il 20° contro 150 livello per livello | **sì, ma non è un difetto visibile** | Vedi sotto | **nessuna** per l'utente; regola di confronto per L8 |

### 1a, scenario (Ladro del copione, 20°)

Il Ladro ha `aldori-duelist-dedication` al 2° (concede `additional-lore@2`), `chelaxian-scion-dedication` al 10° (`additional-lore@10`)
e `advanced-general-training` al 17° (`additional-lore@17`). Con «Rimuovi» sulla Dedizione del Duellante di Aldori (`rimuovi`, copia
di `handleRemoveFeat`) spariscono **tutte e tre** le Conoscenze Aggiuntive. Chelaxian Scion e Advanced General Training restano sulla
scheda senza il loro talento concesso e senza la scelta fatta. Lore prima: `Warfare, Dueling (leggendaria), Lore, Mzali`; dopo:
`Warfare, Lore, Mzali`, cioè **Conoscenza del Duello persa**. Lo stesso dopo una riapertura (id in slug). Non ho riprodotto il caso di
una Conoscenza Aggiuntiva scelta a mano in un posto di abilità, ma dalla riga 514 sparirebbe anche quella, quando il suo `featId` è lo
slug (cioè dopo una riapertura). Alta: è una perdita silenziosa di scelte del giocatore in talenti che restano, e chi apre la scheda non
ha nessun avviso. Ricetta per il browser: quella del report del delegato.

### 1b, scenario

Stesso Ladro: `advanced-general-training` al 13° (concede `additional-circus-trick@13`) e al 17° (`additional-lore@17`). Rimuovendo la
copia del 13° sparisce anche `additional-lore@17`; rimuovendo quella del 17° sparisce anche `additional-circus-trick@13`. In questo
Ladro la Conoscenza resta addestrata per altre vie, quindi lo si vede solo nell'elenco dei talenti e nelle caselle del piano, di nuovo
vuote. Media: perdita silenziosa come 1a, ma solo con un talento ripetibile che concede talenti, preso due volte.

### 3, perché non è un difetto visibile

- `druidCompanion.hitPoints` salvato è una **fotografia** presa quando si sceglie il tipo (`chooseCompanionType`, `animalCompanion.ts:131-135`).
  Livello per livello il tipo si sceglie al 18° (Basic Wilding), quindi 150. Prima il 20: si sceglie al 20°, quindi 166.
- Il valore risolto (`resolveCompanion`, che `PetsPanel` e la stampa usano attraverso `calculateCompanionStats`) è **166/166 in tutti
  e due i percorsi**: `followCompanionMaxHp` fa seguire il massimo. `readSheet` dei due personaggi è identico carattere per carattere.
- Stessa natura per `spellcasting.archetypeBaseline.proficiency` («trained» contro «expert»). È la fotografia del blocco prima che la
  Dedizione del Druido lo prendesse (`recalcSpells.ts:325-326`), letta solo quando la Dedizione se ne va (`recalcSpells.ts:286-292`).
  Oggi non cambia niente a schermo. Può contare solo dopo la rimozione di quella Dedizione (non verificato qui).
- Per L8: confrontare i valori risolti (scheda, stampa, `resolveCompanion`) e non le fotografie salvate, oppure dichiararle tra i campi
  dipendenti dall'ordine. Non è un difetto da registrare.

## Nuovi tempi

Coerenti con il codice. Costruzione 14-16 s: il posto di classe costa 200 ms perché ora valuta centinaia di talenti d'archetipo, ognuno
con `isFeatAvailableForCharacter` e `checkPrerequisites`. Proprietà 38-45 s, di cui 25-30 nel togli e rimetti: `rimetti` ripassa tutte
le azioni e ricalcola le caselle a ogni giro, fino a 200 giri per talento. I totali (61-70 + 34-39 = 95-109 s; × 41-47 personaggi =
65-85 min; × 1,6 = 104-137; / 12 + 1,5 = 10-13 min a parte) tornano. Due precisazioni, nessuna contro la proposta:

- Dei 34-39 s della scheda, circa 16 sono attesa (80 montaggi × 200 ms di DOM fermo): è tempo d'orologio, non di CPU, e moltiplicarlo
  per 1,6 sovrastima. Va nella direzione «per eccesso» dichiarata.
- Il togli e rimetti è due terzi delle proprietà e dipende dal copione (L8 può rifare solo le azioni disfatte): la proposta di 12 parti
  è giusta come tetto. Alla prima corsa in CI si può scendere.

## Osservazioni (non bloccanti)

| # | Gravità | Osservazione |
|---|---|---|
| O1 | bassa | `SKIP_DIRS` esclude `src/certificazione` dalla guardia dei talenti grezzi: se un giorno ci finisce codice che l'app importa, la guardia non lo vede. Oggi nessuno lo importa. Rimedio economico (L1 o un lotto successivo): una riga nella stessa guardia, o in `importCycles`, che fallisca se un file non di test fuori da `src/certificazione` importa da lì |
| O2 | bassa | `src/certificazione/setup.ts` spegne `console.log/info/debug` per tutto il banco: giusto per i tempi, ma un aiuto di diagnosi che scrive con `console.log` nel banco non mostra niente. Basta saperlo (il commento lo dice); per scrivere a schermo nel banco si usa `process.stdout.write`, come fanno i file di misura |

## Comandi eseguiti (worktree temporaneo di `8803c14a4`)

| Comando | Risultato |
|---|---|
| `npm run generate:pf2e-data` | ok |
| `npx vitest run --config vitest.cert.config.ts` sul test usa e getta (rimozioni 1a e 1b, «prima il 20», `resolveCompanion`, `readSheet`), `maxForks=1` | verde, scenari sopra |

## Non verificato

- Non ho rilanciato `misura.cert`, `misuraScheda.cert` (i tempi li ho controllati contro il codice, non rimisurati), `test:guardie`,
  `tsc -b` e lint: mi baso sul report del delegato.
- 1a con una Conoscenza Aggiuntiva scelta a mano: letto nel codice, non riprodotto.
- Pagina 5 della stampa (compagni) nei due percorsi del difetto 3: non confrontata; `resolveCompanion` e `readSheet` sì.
