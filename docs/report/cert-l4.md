# Lotto L4 del banco di certificazione: schema dell'atteso ed eccezioni

## Esito

Fatto, con il correttivo della revisione (sotto; in `22735ead6`, `9536debd6` e nel commit di N1). Branch `claude/cert-l4`, PR in bozza
[#798](https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/798) verso `lavoro/migliorie-6`. Nessun codice dell'app toccato.

## File e comportamento

| File | Cosa fa |
|---|---|
| `src/certificazione/atteso.schema.ts` | Tipi e validatore delle tabelle di classe, di `comune.json` e delle voci dei talenti; invarianti interne; riferimenti fra le tabelle; forma e confronto a cricchetto delle eccezioni; vocabolario delle voci |
| `src/certificazione/atteso.schema.test.ts` | Tabelle vere senza errori; un guasto per volta con il percorso atteso nell'errore; valori che vengono da un testo dei dati |
| `src/certificazione/eccezioni.json` | Parte vuoto |
| `src/certificazione/eccezioni.test.ts` | Numero di voci fissato (0), nessuna voce per classi certificate, ogni voce con un test vero che la prova |
| `src/certificazione/talenti.test.ts` | Fuori dalla riga L4, autorizzato dal coordinatore solo per il rilievo B5: le costanti del vocabolario sono sostituite da import dallo schema; nessun atteso cambiato |

Come lo usa il banco (L5-L10):

- `caricaAtteso()` restituisce `{ classi: { rogue, bard }, comune, talenti: Map<slug, voce> }`, tipizzati, o lancia con l'elenco
  completo degli errori. Chiave sconosciuta o mancante = errore.
- `caricaEccezioni()` e `confrontaEccezioni(eccezioni, controllo, classe, rilievi)`: il controllo pretende vuoti sia
  `nonDichiarati` (rosso nuovo) sia `superate` (voce non più vera). Va chiamato con **tutti** i rilievi di quel controllo per
  la classe, non con quelli di una sola parte del job a matrice.
- `abilitaCanonica('bardic-lore')` = `lore:bardic`: la forma in cui confrontare le Conoscenze.

Cosa controlla in più di `atteso.test.ts` e `talenti.test.ts`: chiavi chiuse a ogni livello, vocabolari chiusi, livelli 1-20
in ordine, PF = `hpPerLevel` × livello, gradi fra 0 e 4 che non scendono (un grado anticipato lo vede solo `atteso.test.ts`),
slot e Riserva di Focalizzazione che non scendono, campi da incantatore e Attacco Furtivo presenti a tutti i livelli o a
nessuno, numeri delle scelte uguali a quelli che ripetono, ogni talento citato in una tabella di classe con la sua voce
(stesso `_id` e livello, talenti imposti compresi), percorsi delle `interpretations` che portano a qualcosa.

## Correttivo della revisione (#798, punta 39ae90329)

| Rilievo | Cosa fatto | Fonte |
|---|---|---|
| M1 prova positiva | `prova.test` deve essere il titolo esatto di un `it`/`test` che gira (analisi del sorgente con `typescript`): commenti, stringhe, pezzi di nome, `skip`/`todo`/`skipIf` e `describe` spenti non contano, anche spenti con le opzioni (`{ skip: true }`, `{ todo: true }`, opzioni non scritte sul posto: N1 della revisione mirata); un titolo di soli segnaposto (`%s`) è respinto; `eccezioni.test.ts` non vale come prova, neanche con `.`, `..` o un'altra maiuscola nel percorso | progetto del banco §2.4 |
| M2 talenti imposti | il livello dei `forcedFeats` è quello della voce e lì c'è un talento di classe; in più il livello è quello scritto nel privilegio | `class-features/avenger.json`, `wellspring-magic.json` («as your 2nd-level class feat») |
| M3 numeri delle scelte | incantesimi di 1° e 10° = repertorio al livello in cui il rango compare; trucchetti = repertorio e, cumulati, `state.cantrips`; distintivi cumulati = `signatureSpells`; `N+Int` = `additionalBeforeInt` di classe e Avenger; racket o musa e caratteristica: una al 1°; debilitazioni: una dove arriva Debilitating Strike, due dove arriva Double Debilitation («apply two debilitations simultaneously»). Anche una di queste scelte tolta è un errore | Player Core .txt 7727-7731; `classes/rogue.json`, `bard.json`; `class-features/avenger.json`, `debilitating-strike.json`, `double-debilitation.json` |
| B2 Conoscenza Bardica | ogni `<x>-lore` di una sottoclasse vuole un talento concesso con `lore:<x>` nella voce; `atteso/` non toccato | `feats/class/bard/level-1/bardic-lore.json` (`system.skills.bardic-lore`) |
| B3 conteggio dei talenti | `classFeatOptions` senza talento di classe: «di troppo» | `classes/*.json` (`classFeatLevels`) |
| B4 valori liberi | aumenti liberi al 1° = 4 (schema); abilità a scelta ripetute o già fisse (schema); tradizione, caratteristica degli incantesimi e `slotModifier` contro il testo dei dati (test) | Player Core .txt 2329-2332, 7721-7723, 12955-12958; `class-features/bard-spellcasting.json`, `wellspring-magic.json` |
| B5 vocabolari | uno solo, esportato dallo schema (`statisticaNota`, `abilitaDiVoceNota`, `TIPI_RIGA`) e usato da `talenti.test.ts`; grado delle abilità 1 | costanti di `talenti.test.ts` (#792) |
| B6 divinità dell'Avenger | al livello in cui si sceglie il racket | `class-features/avenger.json` |
| C1 indice singolo | `levels[18]` è ammesso nei percorsi, gli indici oltre la tabella no | formato di `interpretations` |
| B1 eccezione mai confrontata | **non in questa PR** (coordinatore): la chiude L5 dopo l'unione di L4, con una verifica che ogni voce appartenga a una coppia (controllo, classe) confrontata | |

## Fonti (per la revisione riga per riga)

L4 **non scrive valori attesi né eccezioni**: `atteso/` è invariata ed `eccezioni.json` è vuoto. Vincoli dello schema che
dipendono dalle regole, oltre a quelli della tabella sopra:

| Vincolo in `atteso.schema.ts` | Fonte |
|---|---|
| PF di classe = `hpPerLevel` × livello | `classes/rogue.json`, `bard.json` (`system.hp`); Player Core .txt 2680-2686, 7424-7428 |
| `focusPoints` e `focusPointsAtFirstLevel` al massimo 3 | Player Core .txt 7783 |
| `maxSkillRank` fra 2 e 4 | Player Core .txt 13040-13043 (Ladro), 7939-7943 (Bardo) |
| Gradi di competenza 0-4 | Player Core .txt 30766-30772 |
| Al massimo un talento per tipo e un aumento di abilità per livello | `classes/*.json` (`*FeatLevels`, `skillIncreaseLevels`) |
| Aumenti di caratteristica al massimo 4 per livello | Player Core .txt 12955-12963, 7721-7729 |
| PF per livello di una classe fra 6 e 12; slot per rango al massimo 5 | limiti larghi di sanità, non regole |
| Gradi, slot, trucchetti, Riserva e Attacco Furtivo non scendono salendo di livello | Player Core .txt 12890-12941, 7664-7707 |

## Casi

Il lotto non aggiunge regole di gioco: la tabella dei casi è quella dei test (`it.each`).

| Gruppo | Casi |
|---|---|
| Tabelle vere | 3 |
| Guasti alle tabelle di classe, più la radice di tipo sbagliato | 25 |
| Guasti a `comune.json` e alle voci dei talenti | 17 |
| Riferimenti fra le tabelle | 12 |
| Rilievi della revisione (schema, riferimenti, vocabolario, dati) | 41 |
| Forma di un'eccezione | 14 |
| Prova positiva di un'eccezione | 9 |
| File delle eccezioni e cricchetto | 7 |

## Test visti rossi prima del fix

- Primo giro: `atteso.schema.test.ts` contro uno stub che non controllava nulla, 49 rossi su 52, di cui 48 per il motivo
  giusto (il quarantanovesimo era uno slug di esempio sbagliato nel test); il caso «versione dello schema» dopo il rosso è
  passato da 1 a 2. `eccezioni.test.ts` contro funzioni vuote, 12 rossi su 18. Due casi sui percorsi delle interpretazioni
  aggiunti dopo, non visti rossi.
- Correttivo: con le mutazioni del revisore, **40 rossi** sul codice di `39ae90329` (35 in `atteso.schema.test.ts`, 5 in
  `eccezioni.test.ts`; il controllo contro i dati e la ricerca dei titoli partivano da stub vuoti). Non rossi fra i nuovi:
  `skill:volo` e `proficiency:volo` (già respinti), i due «contro i dati … passa», «una prova che esiste passa», «file che non
  c'è», «nome mai scritto».
- Altri **10 rossi** sul codice di `22735ead6`, trovati prima di consegnare: titolo `%s` e percorsi con `.`, `..` o maiuscola
  (5); scelta di musa, racket, caratteristica e delle due debilitazioni tolta (5).
- N1: il caso «contano solo i titoli di test che girano», con le righe delle opzioni e di `suite.skip`, rosso sul codice di
  `9536debd6`.
- Cambiato un caso esistente: la «statistica inventata» era `ac`, che nel vocabolario unico è valida; ora è `fortuna`.

## Comandi eseguiti

- `npx vitest run` su `atteso.schema.test.ts` (98), `eccezioni.test.ts` (30), `talenti.test.ts` (12), `atteso.test.ts` (43),
  forks 1-3: 183/183.
- `npx tsc -b`: pulito.
- `npx eslint` sui quattro file `.ts` toccati: pulito.
- `npm run test:guardie`: tutto verde in 546 s (95 file principali, 14 di audit, 3 isolati), su `22735ead6` prima degli
  ultimi 10 casi; non rilanciato dopo: non esegue i file di questo lotto.
- `npm run check:delegato -- --base lavoro/migliorie-6` (senza `--audit`, `--allow` sui sei file del lotto): VERDE.

## Checklist

1. Test rosso prima del fix: sì per i rilievi; l'elenco dei mai rossi è sopra.
2. Stringhe in entrambe le lingue: n.a., nessun testo a schermo.
3. Nomi inglesi nell'interfaccia italiana: n.a.
4. Slug e `_id`: sì, i riferimenti fra tabelle confrontano entrambi.
5. Livello: sì, per le invarianti che vanno per livello e per i talenti imposti.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati nell'inventario: n.a.
8. Desktop e mobile: n.a.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì, le due affermazioni troppo larghe della prima consegna (livello dei talenti
    imposti, «gradi») sono corrette.
11. Regola dal manuale: sì, fonti nelle due tabelle.
12. Advisor: sì.
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: i quattro file che leggono `certificazione/atteso` o lo schema.
15. Tutte le strade dello stesso dato: sì, `atteso.test.ts` è invariato; `talenti.test.ts` usa lo stesso vocabolario dello
    schema.
16. Collisioni e doppioni: sì, voci ripetute (talenti, sottoclassi, eccezioni, abilità) sono errori.

Altri lettori controllati: `atteso/*.json` è letto da `atteso.test.ts`, `talenti.test.ts` e dallo schema; `eccezioni.json`
solo dallo schema e dal suo test.

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser

Niente: il lotto non tocca l'app.

## Non verificato

- Nessuno strato del banco usa ancora `caricaAtteso` e `confrontaEccezioni`: i tipi possono rivelarsi scomodi in L7 e L8.
- Il testo libero (`situational`, `effects`, `value` non numerici, `filter`, `options`) è controllato solo come non vuoto.
- `rankValues`, formule di `comune.json`: forma, non contenuto.
- La prova positiva dimostra che un test con quel nome esiste e non è spento, non che provi davvero l'eccezione: quello resta
  alla revisione. Non controlla nemmeno che il file giri in una configurazione di vitest; `it.concurrent`, `it.for` e i
  titoli calcolati non sono riconosciuti (l'errore va verso il rosso).
- Con un `subclassTag` che non finisce in `muse` o `racket` (una classe nuova) l'invariante «una scelta di sottoclasse al 1°»
  si spegne senza errore.
- Fino a L5 un'eccezione superata diventa rossa solo se qualcuno chiama `confrontaEccezioni` (B1).

## Candidato strumento

`eccezioni.test.ts` è un cricchetto ma non è in `scripts/test-guardie.mjs` (file della riga L5): aggiungerlo lì con il test
del piano.

## Decisioni

- **Punto 2 della riga L4** («contro i JSON delle classi»): il confronto del contenuto c'è già in `atteso.test.ts` (#792), non
  l'ho ripetuto.
- **Valori del pilota** (occulto, Carisma, −1 di Wellspring): controllati nel test contro il testo dei dati, non scritti nello
  schema.
- **Slug scritti nello schema:** `debilitating-strike` e `double-debilitation`, i privilegi che decidono quante debilitazioni
  si scelgono. Una classe senza di essi non ha la scelta.
- **Confronto delle eccezioni in `atteso.schema.ts`** (confermato dal coordinatore): la riga L4 non ha un `eccezioni.ts`.
- **Numero di voci uguale, non solo «non superiore»:** chi aggiunge o toglie una voce cambia il numero in `eccezioni.test.ts`.
  Regola del coordinatore: L5 e L9 possono alzarlo solo nella stessa modifica che aggiunge la voce, e ogni voce nuova ha il
  suo test positivo.
- **`controllo` è un elenco chiuso** (le parti del banco del §2.1).

## Advisor

Primo giro 2 consultazioni, correttivo 2. Prima del codice: un solo sorgente per tipo e controllo, vocabolari dai valori veri,
niente doppioni di `atteso.test.ts`. Prima della prima consegna: rilanciare i test dopo i casi aggiunti e dichiarare i mai
rossi. Prima del correttivo: casi rossi con le mutazioni del revisore, invarianti nello schema e valori dai testi nel test,
titoli dei test letti dal sorgente. Prima della consegna del correttivo: provare due aggiramenti della prova positiva (c'erano:
`%s` e il percorso con `.`) e le scelte tolte (non segnalate: ora obbligatorie), leggere la fonte di Double Debilitation,
dichiarare i limiti della prova e gli slug scritti nello schema.
