# Creature T1: testi delle capacità dei Monster Core, livello −1…3, parte 1 di 3

## Esito

Fatto. Branch `claude/creature-t01-6c13cb`, PR in bozza verso `lavoro/migliorie-6`.
- Tradotte tutte le **139 voci** di `src/data/i18n/creatures-mc-texts/t01.it.json`: 43.874 caratteri inglesi, 49.338 italiani (+12 %).
- Il Goblin Warrior è in T1. Le sue 8 voci `gm-archivio-creatura` sono state tolte da `docs/audit/lingua-layout-noti.json`, che ora ha `voci` vuoto.
- **File fuori dall'elenco del brief:** `src/data/effectNamesIt.ts` (una voce, `Unluck Aura`), necessaria per tenere verde `creatureTextEffettiIt.test.ts`.
- **Misure:** inizio 20:40:47, testo tradotto e controllato alle 20:51 (circa 11 minuti), report e controlli finali fino a circa 21:10.
- **Token:** il contesto della sessione era a circa 279.000 token (70 % di 400.000) a fine traduzione, prima di `test:guardie` e della PR. Di questi, i messaggi pesano circa 193.000: lettura delle regole, file da tradurre, consultazioni e un'unica scrittura del file. Quota settimanale «tutti i modelli» al 52 % a fine lavoro (il dato di partenza non è stato letto).

## File e comportamento

| File | Cosa cambia |
|---|---|
| `scripts/extract-mc-texts.mjs` (nuovo) | Estrae un lotto T per fascia di livello e parte. È idempotente: conserva le traduzioni già presenti e non scrive se una voce è sparita dai dati. |
| `src/data/i18n/creatures-mc-texts/t01.it.json` (nuovo) | 139 testi tradotti. In `names` c'è «Cacodaemonia» = «Cacodaemonia»: il nome resta in originale, con il marcatore «valore uguale all'inglese». |
| `src/data/effectNamesIt.ts` | `'Unluck Aura': 'Aura di Sfortuna'`: il rimando «Effect: Unluck Aura» ora dà lo stesso nome della capacità (vedi «Test visti rossi»). |
| `docs/audit/lingua-layout-noti.json` | Tolte le 8 voci del Goblin Warrior. Le ho tolte a mano, nel formato che scriverebbe `--abbassa`, perché `qa:lingua-layout` non è stato lanciato. |

**Altri lettori controllati:**
- `summonTextIt` e `actionTextIt`, con vite-node su goblin-warrior, pugwampi e cacodaemon: escono in italiano.
- `parseUUIDAnnotation` per i rimandi «Effect: …».
- I test delle chiavi e delle guardie elencati sotto.

### Criterio di divisione (per T2 e T3)

Comando: `npx vite-node scripts/extract-mc-texts.mjs -- --min-level -1 --max-level 3 --first 1 --parts 3 --part N` (`--dry` mostra solo le statistiche).

1. **Creature:** pack `pathfinder-monster-core` e `pathfinder-monster-core-2`, livello da −1 a 3. Sono ordinate per livello, poi per nome inglese (`localeCompare`), poi per id.
2. **Testi:** per ogni creatura, in quell'ordine, i testi delle azioni normalizzati (`foundryCreatureToGMMonster().actions[].text`). Restano fuori:
   - i testi coperti dalle famiglie a regola (`actionTextFamilyIt`);
   - i testi già presenti in un file di un'altra cartella `creatures-*-texts` (evocati, bestiario, extra) o in un file mc fuori dalla fascia;
   - i testi già visti in una creatura precedente: ogni testo appartiene alla prima creatura che lo usa.
3. **Parti:** la divisione è per caratteri inglesi e cade sempre tra una creatura e l'altra. Una creatura va nella parte `floor(caratteri prima di lei / (totale/3)) + 1`.
4. **Stabilità:** la divisione non dipende da quanto è già tradotto nei file della fascia, quindi T2 e T3 riprendono esattamente da dove finisce T1.

5. **Controllo per T2/T3:** i confini dipendono anche dalle altre cartelle e dalle famiglie a regola. Se il totale cambia, il confine si sposta e una creatura può finire in nessun file: nessuna guardia lo vede. Per questo c'è l'opzione `--expect-first <id>`: se la parte non inizia da quella creatura, lo script esce con errore (codice 1) senza scrivere nulla. Provata: `--part 2 --expect-first imp` esce con 1. L'ordine per nome usa `localeCompare(…, 'en')`, quindi non dipende dal locale della macchina; con il locale fisso i confini sono invariati. Comandi esatti:
   - T2: `npx vite-node scripts/extract-mc-texts.mjs -- --min-level -1 --max-level 3 --first 1 --parts 3 --part 2 --expect-first jinkin`
   - T3: `npx vite-node scripts/extract-mc-texts.mjs -- --min-level -1 --max-level 3 --first 1 --parts 3 --part 3 --expect-first poppet-mage`

Numeri della fascia: 325 creature, 427 testi, 131.476 caratteri.

| Lotto | Creature | Testi | Caratteri | Dalla creatura | Alla creatura |
|---|---|---|---|---|---|
| T1 | 100 | 139 | 43.874 | Animated Broom (−1) | **Imp (1)**: ultima creatura di T1 |
| T2 | 119 | 143 | 44.011 | Jinkin (1) | Pipefox (2) |
| T3 | 106 | 145 | 43.591 | Poppet Mage (2) | Zephyr Hawk (3) |

## Termini nuovi (3, più 1 nome lasciato in originale)

Ho usato la proposta consigliata nel file.

| inglese | proposta consigliata | alternativa | dove compare |
|---|---|---|---|
| soul gem | gemma dell'anima | gemma delle anime | Soul Lock (Cacodaemon) |
| Outer Gods | Dei Esterni | Divinità Esterne | Share Devotion (Deep One) |
| voidglass | vetro del vuoto | vetrovuoto | Shock Mind (Grioth Scout) |
| Cacodaemonia (malattia) | resta in originale | Cacodemonia | Cacodaemonia (Cacodaemon) |

Rese prese da dati già esistenti, quindi non sono nuove:
- spirit guide = guida spirituale; Forbidden Cravings = Brame Proibite (lotti del bestiario);
- standby = in attesa; Universe = Universo;
- flat check = prova semplice (glossario, riga 322); Knockdown = Sgambettare; Rupture = Rottura;
- spells.it.json: Unione con le Piante, Velo di Riservatezza, Riparazione, Suggestione, Desiderio, Cerchio Vincolante.

I tratti tra parentesi seguono `traitNameIt` (per esempio Manipulate = «Manipolare», come nei lotti del bestiario).

**Correzioni dalla revisione di #466** (autorizzate dal coordinatore):
- **M1:** la Resonance del Fire Wisp e del Water Wisp ha l'«en» sbagliato nei dati Foundry («air trait»). Il Monster Core 2 dice «As air wisp, but for the fire trait» e «… water trait». L'«it» ora dice «tratto fuoco / i tratti elementale e fuoco» e «tratto acqua / i tratti elementale e acqua». L'«en» resta invariato, perché è la chiave: l'errata dei dati è un seguito.
- **Bestiario, `creatures-bestiary-texts/lotto-1.it.json`:**
  - «Carbuncle Empathy» = «Empatia con i Carbonchi», come il nome della creatura (Carbonchio).
  - «Coiled Strike» = «Colpo Attorcigliato», come «Colpo Attorcigliato (speciale)» del lotto evocati e come Coil = Attorcigliarsi.
  - Nessun altro rimando nel codice o nei test. Resta solo il vecchio report `lotto-d6-bestiario.md`, che è storico e non l'ho toccato.
- **Lasciati invariati: «Coiled Leap» = Balzo Avvolto e «Coiled Rockslide» = Frana Avvolta.**
  - È la stessa parola inglese, ma non indica lo stato Coiled del serpente: nessuna delle due capacità dipende da Coil.
  - Coiled Leap è il balzo «a molla» del Leaping Thief («Leaps up to 10 feet vertically or 30 feet horizontally»).
  - Coiled Rockslide è il Calpestare da nascosto del Desecrated Guardian.
  - «Attorcigliato» non renderebbe il senso di «pronto a scattare». Se si vuole allinearle, la resa migliore sarebbe «Balzo a Molla» / «Frana in Agguato»: sono termini nuovi, da far approvare.

**Incoerenze viste nel primo giro (ora corrette, vedi sopra):**
- La creatura Carbuncle è «Carbonchio», ma il nome della capacità approvato in N3/N4 è «Empatia con i Carbuncle». Nel testo ho usato «il carbonchio».
- Coiled Strike: il nome approvato è «Colpo Avvolto», ma nel testo lo stato «Coiled» è «Attorcigliato» (da Coil = Attorcigliarsi, anch'esso approvato). Ho seguito Coil; uno dei due nomi andrebbe allineato all'altro.
- Possibili errata dei dati: la Resonance del Fire Wisp e del Water Wisp dice «air trait» invece di fuoco o acqua. L'ho tradotta fedelmente («tratto aria»).

## Comandi eseguiti (con risultato)

- `npx vite-node scripts/extract-mc-texts.mjs … --part 1 --dry`: 139 voci, 139 tradotte, 0 nomi senza resa, nessuna «ATTENZIONE». Gli `en` sono identici a quelli del commit di estrazione (confronto voce per voce: 0 differenze).
- `npx vitest run creatureTextGuards, summonTexts, creatureChunks, creatureTextKey, creatureTextEffettiIt` (maxForks=2): il primo giro aveva 1 test rosso (`creatureTextEffettiIt`, Unluck Aura), corretto; poi verde.
- `npx vitest run creatureTextEffettiIt, effectNamesIt, effectNamesIt.residui, effectLibraryChecklist, originChoiceVariants` (maxForks=2): 5 file, 52 test verdi.
- test:guardie: verde in 222 s (20:52:33-20:56:29); dopo la correzione «Tiro salvezza tiro salvezza» di nuovo verde in 215 s (21:02:03-21:05:43). Ritestati anche `creatureTextGuards`, `summonTexts`, `creatureTextEffettiIt` (19 test verdi) ed estrattore `--dry` (139/139, nessuna ATTENZIONE).
- Dopo le correzioni della revisione: `creatureTextGuards`, `summonTexts`, `creatureTextEffettiIt` e `creatureChunks` verdi (23 test); chiavi orfane (config isolata) verdi (3 test); estrattore `--dry` con `--expect-first` giusto/sbagliato provato; test:guardie verde in 237 s.
- Fine lavoro: 21:06 (circa 26 minuti in tutto, di cui circa 11 di traduzione).
- `npx vitest run --config vitest.isolated.config.ts bestiaryTexts.orphans summonTexts.orphans` (maxForks=2): 2 file, 3 test verdi (nessuna chiave orfana).
- `npm run check:delegato -- --base origin/lavoro/migliorie-6 --allow "<5 file>"`: VERDE (area, residui, tsc -b 0 errori, eslint, fixture QA, test dei file cambiati).

## Checklist

1. Test rosso prima del fix: sì. `creatureTextEffettiIt` era rosso con la sola traduzione ed è diventato verde con la voce in `effectNamesIt`.
2. Stringhe in entrambe le lingue: sì. L'inglese resta la chiave; l'italiano c'è per tutte le 139 voci.
3. Nomi inglesi nell'interfaccia italiana: sì. Distanze in metri e niente ft o lb (guardia verde). Restano in originale solo i nomi propri approvati (wisp, scamp, soulrider, haniver…).
4. Slug e `_id`: n.a. (nessun registro).
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati salvati: n.a. (la traduzione si cerca al momento della resa).
8. Desktop e mobile: le stesse stringhe passano per la stessa funzione di resa. Le ricette sotto coprono 1440 e 375.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì. I conteggi vengono dall'estrattore e da `node` sul file.
11. Regola dal manuale: n.a. (traduzione fedele del testo dei dati).
12. Advisor: consultato prima di tradurre; consultazione finale fatta prima della PR (vedi «Advisor»).
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì. Lanciati i test che leggono `effectNamesIt` e `creatures-*-texts`.
15. Tutte le strade dello stesso dato: sì. Rimando «Effetto:» del parser e testo tradotto ora coincidono; resa verificata con `actionTextIt`.
16. Collisioni e doppioni: sì. «Nessuna chiave in due file» è verde (`creatureTextGuards`, `summonTexts`). L'estrattore esclude i testi delle altre cartelle.

## Test visti rossi prima del fix

`src/utils/creatureTextEffettiIt.test.ts` › «Effetto: <nome>» e simili hanno lo stesso nome italiano di parseUUIDAnnotation. Era rosso con «Effetto: Aura di Sfortuna» perché il parser leggeva «Effect: Unluck» come «Sfortuna». È verde dopo la voce `Unluck Aura` in `effectNamesIt.ts`.

## Da ricontrollare nel browser

Archivio del GM in italiano (`/gm/monsters`, lingua italiana), a 1440 e 375.

- **Goblin Warrior.**
  - Passi: cerca «Guerriero Goblin» e apri la scheda.
  - Atteso nella capacità Scatto Goblin: «Innesco Un alleato goblin termina un'azione di movimento adiacente al goblin. Effetto Il guerriero goblin fa un Passo.»
  - `qa:lingua-layout` non deve più segnalare le 8 voci `gm-archivio-creatura`.
- **Pugwampi.**
  - Passi: apri la scheda.
  - Atteso in Aura di Sfortuna: inizia con «(Aura, Mentale, Sfortuna, Primordiale) 6 m.» e finisce con «Effetto: Aura di Sfortuna».
- **Cacodaemon.**
  - Passi: apri la scheda.
  - Atteso in Cambiare Forma: «Lucertola Velocità 6 m Mischia fauci +8 (agile, accurata), Danni 1d8+1 perforanti …». I dadi devono restare cliccabili.
- **Spia a Orologeria.**
  - Atteso in Caricamento: inizia con «24 ore, Furto CD 14, in attesa».

## Non verificato

- `qa:lingua-layout` non è stato lanciato (13 minuti, da far girare da solo sul PC). Le 8 voci sono state tolte a mano: la conferma arriva dal QA del coordinatore.
- Nessuna verifica nel browser.
- Non lanciati la suite completa, `test:isolated` per intero (lanciati solo i due test delle chiavi orfane) e gli audit: sono controlli del coordinatore.
- La copertura a cricchetto per insieme, rinviata da L0b, non è stata fatta qui.

## Advisor

2 consultazioni:
1. Prima di tradurre. Ha portato: commit subito dopo l'estrazione, controllo delle CD in `summonTexts.test`, nomi dei Colpi nella consultazione, `traitNameIt` per i tratti, la segnalazione dell'errata dei wisp e quella del Carbuncle.
2. Prima di dichiarare finito: ha trovato «Tiro salvezza tiro salvezza di» in 7 afflizioni (corretto in «Tiro salvezza di», come i lotti del bestiario); ha chiesto la verifica di ulteriori termini (Ingombro leggero, danni da schizzo, mo, fiuto (impreciso), privo di mente, incremento di gittata, Colpo senz'armi, quadretto, «tiri salvezza su»): tutti con riscontro in glossario o lotti esistenti, quindi i termini nuovi restano 3; ha fatto aggiungere la nota su Coiled Strike e il controllo dei confini per T2/T3.

## Candidato strumento

L'estrattore potrebbe stampare, con un'opzione, i nomi italiani delle creature, delle capacità e degli incantesimi citati nel lotto. Oggi li ho cercati con uno script di appoggio nello scratchpad (`creatureNameIt`, `abilityNameIt`, `getContentNameIt`) che ogni lotto T rifarà.
