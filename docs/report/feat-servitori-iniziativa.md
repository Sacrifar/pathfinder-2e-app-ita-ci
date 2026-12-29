# Compagni, famiglio, evocazioni e incantesimi spirituali nell'iniziativa

## Esito

- **a) fatto** (`178f3a6d5`): sotto ogni PG, nei tre tracciati, una riga per compagno animale, famiglio, costrutto ed evocazione attiva (nome, PF, azioni).
- **b) fatto** (`931f346fd`): Armamento, Guardiano e Arma Spirituale sono carte da accendere sulla scheda; sotto il PG compaiono come promemoria, con i PF solo per il Guardiano.
- **c) NON fatto** (vedi «Lavoro restante»): è una funzione nuova, non un fix. Il coordinatore è stato avvisato subito.

Branch `claude/feat-servitori-iniziativa`, nato dalla punta di `claude/fix-qa-n264-sessione`: **da unire dopo quella PR** (#744).

## File e comportamento

Righe in iniziativa (a):

- `src/utils/sessionMinions.ts` (nuovo): cosa pubblica il giocatore, dalle stesse fonti della scheda Compagni e della stampa. L'eidolon è escluso.
- `src/utils/sessionMinionsRead.ts` (nuovo, foglia): sanificazione di ciò che arriva da un altro dispositivo (massimo 8 voci, stringhe di 80 caratteri) e nome nella lingua di chi legge.
- `gmSessionCharacter.ts`, `gmSession.ts`: campo `minions` sul membro, sempre presente (anche `[]`). Nessuna modifica a `firestore.rules`: la regola dei membri non elenca le chiavi ammesse.
- `InitiativeMinions.tsx` + `initiative-minions.css` (nuovi): l'elenco dentro la riga del PG, senza turno né frecce.
- `SessionPanel` (GM, e tabella senza GM tramite `SharedInitiativeTable`), `SheetInitiativePanel`, `MobileInitiativePanel`, `GMSessionManager`, `GMSessionPage`: collegamento.
- Le righe non entrano in `initiativeOrder`: non contano per «Turno successivo», ordine a mano e numero dei combattenti.

Incantesimi spirituali (b):

- Tre effetti scritti a mano in `src/data/custom-items/effects/` e tre voci in `effect-library.json` (categoria incantesimo, «Sostenuti»): chi ha l'incantesimo li trova fra i suggeriti.
- Sulla carta: nota «non è una creatura…»; per il Guardiano il grado (5°-10°) e i PF con i tasti −10, −1, +1 (50 al 5°, +20 ogni +2).
- Come le altre carte sostenute non hanno il conto dei round: si chiudono con lo scontro, con il riposo o con la X.
- `ActiveEffect.hp` (facoltativo, tenuto da `migrateCharacter`), `src/utils/spiritEffects.ts` (nuovo).

Guardie e documenti: `testoItComponenti.ts` monta il componente nuovo; `effectSuggestions.test.ts` conta 3 effetti da incantesimo in più (173 → 176); `docs/MAPPA-APP.md` §2.10 e `docs/CSS-MAPPA.md` aggiornati.

## Comandi eseguiti (con risultato)

- Test di sessione, dei tre incantesimi e delle evocazioni (66 file): 930 passati.
- `spiritEffects`, carta, tracciati, `src/components/mobile`, `src/styles`, parità IT/EN, chiusura d'avvio, cicli di import, scritture in localStorage, fixture QA (50 file): 3770 passati, 32 saltati.
- Isolati: `gameDataModuleScan` 2 passati; `gmSessionRemoved` e `gmSessionCoinGifts` 11 passati.
- `npx tsc -b` pulito; `eslint` sui file toccati: nessun errore (un avviso fast-refresh già presente in `DesktopCharacterLayout.tsx`).
- `node scripts/generate-pf2e-data.mjs` (dati di gioco, file ignorato da git), necessario per vedere i tre effetti nuovi nei test.
- test:guardie: non lanciato (il brief lo vieta sul PC); idem `check:delegato`, audit, suite completa, build.

## Checklist

1. Test rosso prima del fix: no. Sono funzioni nuove: i test sono nati insieme al codice (senza, componenti e funzioni non esistono).
2. Stringhe in entrambe le lingue: sì; il test dei tracciati legge le righe in IT ed EN con i dizionari veri.
3. Nomi inglesi nell'interfaccia italiana: nessuno nelle righe e sulle carte. Il testo lungo nel dettaglio del selettore degli effetti è in inglese come per tutti gli effetti.
4. Slug e `_id`: n.a. (le carte usano il proprio `_id`).
5. Livello: PF di compagni, famiglio e costrutto calcolati al livello attuale dalle funzioni della scheda; il grado del Guardiano lo sceglie il giocatore.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati nell'inventario: sì; si salva solo il PF rimasto del Guardiano.
8. Desktop e mobile: sì (tabella, pannello desktop, linguetta del telefono; carta su entrambe le schede).
9. Doppia applicazione: le righe non toccano numeri. Un'evocazione che il GM aggiunga anche a mano fra i mostri si vede due volte (vedi «Decisioni»).
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: tirapiedi Player Core p. 301 e testo dei tre incantesimi nei dati; regole già verificate dal coordinatore nel brief.
12. Advisor: sì, tre consultazioni prima della PR.
13. Estensione ad altri oggetti: tre incantesimi, letti uno per uno (tutti «sustained up to 1 minute»; solo il Guardiano ha PF; l'Arma Spirituale è la versione non Remaster ancora nei dati).
14. Test di tutta l'area: sì (grep dei tre nomi, degli `_id` e delle funzioni di sessione).
15. Tutte le strade dello stesso dato: scheda, pubblicazione, tre tracciati. Controllato che `publishSessionCharacter` scrive l'intero oggetto a ogni cambio (nessun confronto su alcune chiavi), che `watchMembers` passa il documento intero e che le due posizioni di `ActiveConditions` (telefono e desktop) ricevono `onSetSpiritHp`. L'elenco dei combattenti di `/gm/monsters` non disegna le righe.
16. Collisioni e doppioni: chiavi React `genere-id`; `_id` nuovi non presenti nei dati.

## Test visti rossi prima del fix

Nessuno (funzioni nuove, vedi Checklist 1). L'unico rosso visto è il conteggio di `effectSuggestions.test.ts`, aggiornato di proposito.

## Misure CSS

- Letto `docs/CSS-MAPPA.md`: sì. File nuovo `initiative-minions.css`, importato dal componente; in `desktop.css` due regole `.duration-control.spirit-hp-control button`.
- Nessun browser: larghezze non misurate, valori dichiarati dalle regole.

| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| `.initiative-minions` | non esisteva | non misurato (larghezza della riga) | non esisteva | non misurato |
| `.mobile-initiative-row` con tirapiedi | una riga | n.a. | una riga | va a capo (l'elenco sotto) |
| `.spirit-hp-control button` | non esisteva | non misurato (min 32×32) | non esisteva | non misurato (min 44×44) |

## Da ricontrollare nel browser

### Senza login

1. **1440 e 375, IT ed EN.** Un incantatore con Guardiano Spirituale (o qualunque scheda, cercandolo a mano). Aggiungi buff → libreria degli effetti → «Guardiano Spirituale» (EN «Spiritual Guardian») → grado 7 → accendi. Atteso: carta con la nota «Non è una creatura…», «PF del guardiano: 70/70»; «−10» → 60/70; «−1» → 59/70; «+1» → 60/70; ricaricando la pagina restano 60/70. A 375 i tasti sono alti almeno 44 px.
2. **1440 e 375.** «Armamento Spirituale» e «Arma Spirituale»: carta con la nota, senza PF.
3. **1440.** Riposo lungo con le tre carte accese: spariscono tutte.

### Con login

4. **GM + giocatore, 1440 e 375, IT ed EN.** Giocatore: fixture `D-strega-famiglio-L5`, entra in sessione. Atteso, in tutti e tre i posti (tabella del GM, pannello della scheda, linguetta Iniziativa del telefono): sotto la riga del PG «Mimì · Famiglio · PF 25/25 · 2 azioni», rientrata, senza frecce né numero d'iniziativa.
5. **GM + giocatore.** Fixture `AR1-guerriero-cavalcatura-apocalisse-L16`: due righe («Pallido», «Fenrir», «Compagno animale», PF). Togliere 10 PF a un compagno dalla scheda: entro pochi secondi il GM vede il numero nuovo.
6. **GM + giocatore.** Evocare una creatura dalla scheda (un incantesimo di evocazione): riga «…, Evocato, PF, 2 azioni»; nel turno del PG, non ancora sostenuta, «2 azioni · Da sostenere», dopo «Sostieni» «· Sostenuta» (EN «To Sustain» / «Sustained»); congedandola la riga sparisce. Con 8 evocazioni e il Guardiano acceso: il Guardiano si vede, l'ultima riga è «+1 non in elenco» (EN «+1 not listed»).
7. **GM + giocatore.** Accendere il Guardiano Spirituale sul giocatore: riga «Guardiano Spirituale · Incantesimo sostenuto · PF 50/50», senza «azioni»; «−10» sulla carta → 40/50 anche dal GM. «Svuota iniziativa» dopo almeno un turno: la riga sparisce.
8. **GM + giocatore.** «Turno successivo» e le frecce: le righe figlie seguono il PG e non ricevono mai il turno; il numero dei combattenti non cambia.
9. **Senza GM (login).** `/gm/session` → sessione senza GM con `D-strega-famiglio-L5`: la riga del famiglio compare anche lì.

## Non verificato

- Niente nel browser; nessuna misura.
- Audit (compreso `testoIt` con il componente nuovo), `test:guardie`, suite completa e build: alla CI.
- Regole Firestore lette, non provate con l'emulatore.

## Lavoro restante (pezzo c)

Oggi compagni, famiglio, costrutto ed evocazioni **non ricevono nessun buff, aura, offerta degli alleati né condizione**: `companionStats`, `petStats` e `allyOffers` non li toccano. Le durate che esistono sono già giuste (round delle evocazioni all'inizio del turno del padrone, Sostenere controllato a fine turno). Il coordinatore ne fa un lotto a sé (vedi «Per il lotto c)»):

1. carte (effetti e condizioni) per ogni servitore, con durata legata al turno del padrone, compresi quelli «fino alla fine del prossimo turno del bersaglio»;
2. i numeri di compagni, famiglio ed evocazioni che le leggono;
3. le offerte «tu e i tuoi alleati» proposte anche ai servitori, con le eccezioni mindless (effetti mentali) e linguistiche;
4. la vista del GM.

## Per il lotto c)

Regole (brief, verificate su Player Core e Archives of Nethys): i tirapiedi sono alleati, quindi ricevono aure e buff «tu e i tuoi alleati»; agiscono nel turno del padrone; «fino alla fine del prossimo turno del bersaglio» si lega al turno del padrone; mindless immuni agli effetti mentali; un effetto linguistico vale solo se il bersaglio capisce la lingua. Gli incantesimi spirituali (`kind: 'spirit'`) restano fuori: non ricevono nulla.

**Come si distinguono oggi**

| servitore | dove sta | come si riconosce | numeri |
|---|---|---|---|
| compagno animale | `character.pets` (`type: 'animal-companion'`) e, per quelli di classe, [classCompanionPets.ts](../../src/utils/classCompanionPets.ts) | `isAnimalCompanionPet` (`petStats.ts`) | `calculateCompanionStats` (`companionStats.ts`) |
| famiglio | `character.pets` (`type: 'familiar'`) | `isFamiliarPet`; `getVisiblePets` (`summonSources.ts`) lo nasconde sotto un'evocazione | `calculateFamiliarStats` (`petStats.ts`), `familiarEffects.ts` |
| costrutto | non è un `Pet` | `calculateConstructStats` restituisce un valore; `getConstructCondition` | `inventorConstruct.ts` |
| evocazione | `character.pets` (`type: 'summon'`) | `isSummonPet`, `getSummonStatus` | copia `data.statblock` (`GMMonster`), ritoccata da `computeModifiedStatblock` (`summonModifiers.ts`) |
| eidolon | `character.pets` | `isEidolonPet` | **non è un tirapiedi** |

L'elenco unico già pronto è `getSessionMinions` ([sessionMinions.ts](../../src/utils/sessionMinions.ts)), con `kind` e `id` stabili.

**Dove scendono le durate** ([turnEffects.ts](../../src/utils/turnEffects.ts))

- inizio turno del padrone (`applyTurnStartEffects`): `countSummonRounds` (round delle evocazioni), `endCompanionSupport`, `tickManualAllyOffers`, `tickActiveEffects`;
- fine turno (`tickTurnEffects`): `tickSummons` (Sostenere), `endActiveEffects`, `tickBuffsAtTurnEnd`;
- fine scontro e riposo: `endOneRoundSummons` (chiamata nella catena intorno alla riga 183), `applyCombatResetEffects`.

Le carte dei servitori non esistono ancora: vanno salvate sul personaggio (oggi `activeEffects`, `conditions` e `buffs` sono solo del PG) e fatte passare per questi stessi passi.

**File da toccare**

- modello e salvataggio: `types/character.ts` (`migrateCharacter`), il dato per servitore di effetti e condizioni;
- numeri: `companionStats.ts`, `petStats.ts`, `inventorConstruct.ts`, `summonModifiers.ts` (statblock dell'evocazione), poi `petStrikeTicks.ts` / `petAttackBonuses.ts` per i Colpi;
- offerte: `utils/allyOffers.ts` (`getAllyOffers`, `AllyBuffEntry`), `data/allyBuffCatalog.ts`, `utils/allyEffects.ts` (`acceptAllyOffer`: oggi copia solo sul PG), `hooks/useAllyOffers.ts`, `useAllyEffectsReconcile.ts`, `MyAllyOffersSection.tsx`, `SituationalEffectsPanel.tsx`;
- le aure del PG stesso valgono anche per i suoi tirapiedi: `auraSelfEffects.ts`, `auraDefaultOn.ts`;
- vista: la scheda Compagni, `printCompanions.ts`, e la riga di `InitiativeMinions.tsx` se deve mostrare condizioni (`PublishedMinion` + `readSessionMinions`).

**Mindless e linguistici**

- `AllyBuffEntry` non ha un campo per i tratti dell'effetto: le voci usano `item:trait:mental` solo nei predicati dei tiri salvezza. Serve un campo (o una lettura dal talento o incantesimo sorgente) con `mental` e `linguistic`.
- Evocazioni: `mindless` va cercato in `data.statblock.traits` (stringa) e nelle immunità; le lingue in `data.statblock.languages`.
- Compagni, famigli e costrutto: se capiscono una lingua o sono privi di mente **non è verificato**; controllare sui manuali (famiglio con la capacità di parlare; costrutto dell'Inventore, Guns & Gears).

## Candidato hook

`npx vitest` subito dopo aver aggiunto file in `custom-items` (effetti «non trovati» nei test) → `npm run generate:pf2e-data` prima dei test (lezione già in `LEZIONI-AGENTI.md`).

## Dopo la revisione della PR

- **B1.** Nota del Guardiano (IT, EN, `errataSystem.ts`): Lanciare o Sostenere serve a dare l'ordine; la protezione dura finché non gliene dai un altro.
- **B2.** I promemoria spirituali stanno prima delle evocazioni; oltre le 8 voci l'ultima riga è «+N non in elenco» (decisione del coordinatore).
- **C1.** Rimesso lo spazio in `effects.note.restfulBanner1`.
- **C2.** «Sostenuta» (glossario) e «Da sostenere» con la maiuscola.
- Visti rossi: i 6 casi di `InitiativeMinions.dom.test.tsx` prima di componente e stringhe. Il test sull'ordine oltre il tetto è stato scritto dopo il cambio dell'ordine.
- `tsc -b` pulito, `eslint` senza errori; 84 file di test pertinenti, 592 passati.

## Dopo la CI

- La guardia «ogni voce cambia la scheda» (`activeEffects.test.ts`) segnava inerti le tre carte spirituali: per regola non danno numeri. Ora, solo per le voci `spirit`, controlla che accendendole compaia la riga promemoria per l'iniziativa (con i PF per il Guardiano): se la riga sparisse, la voce tornerebbe inerte.
- Il file passa (111); i 39 file di test che leggono la libreria degli effetti passano (970). Gli audit non sono stati lanciati.

## Visto di passaggio

- I tasti tondi `.duration-control button` (round delle composizioni) restano 20×20 anche al telefono (`desktop.css`).
- Un GM che aveva aggiunto a mano un'evocazione fra i mostri ora la vede anche sotto il PG.

## Decisioni

- **Il giocatore pubblica nomi e PF dei suoi tirapiedi.** Finora non pubblicava PF né evocazioni: lo richiede il brief; i PF del PG restano non pubblicati.
- **Eidolon escluso:** non è un tirapiedi (PF e azioni condivisi).
- **Costrutto dell'Inventore incluso**; se è distrutto la riga non compare.
- **Famiglio nascosto da un'evocazione** (come nella scheda): non compare.
- **Cavalcatura:** l'app non ha uno stato «in sella» generale (c'è solo la spunta del talento Cavalcatura da Giostra): nessuna riga a parte. Una cavalcatura che è un compagno animale compare come compagno.
- **Incantesimi spirituali: si accendono a mano**, come gli altri effetti; lanciare l'incantesimo non accende la carta. Smesso di sostenere, la carta si toglie con la X.
- **«+1» sui PF del Guardiano** serve solo a correggere un errore: l'incantesimo dice che non li recupera.
- **«Da sostenere» si vede solo nel turno del padrone**: fuori turno il segno è sempre azzerato e direbbe cose strane.
- **Nomi:** l'interfaccia non usa «servitore» (nel glossario minion = Tirapiedi); le righe dicono il genere: «Compagno animale», «Famiglio», «Costrutto», «Evocato», «Incantesimo sostenuto».

## Advisor

Prima del codice di a) (dato pubblicato, sanificazione, righe fuori dall'ordine d'iniziativa), prima di b) (le carte reggono con un solo campo in più) e prima della PR.
