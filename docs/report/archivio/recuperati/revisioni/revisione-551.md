# Revisione #551: testi delle creature, sotto-lotto 5a (Kingmaker e prime avventure di Tian Xia)

Commit `59fb597c3`, branch `claude/testi-creature-5a`, base `lavoro/migliorie-6`. La PR contiene 194 descrizioni in `n5a-01…04` e il report `testi-creature-5a.md`. Porta con sé anche i commit della #541, già rivisti.

La revisione è in sola lettura. Ho usato:
- `chkLot.cjs` su tutte le 194 voci;
- un campione di 9 voci lette per intero: Tartuccio, Grigori, Nyrissa, phantom raven, meokdan, imprecasia, Armag, mastiff of Tindalos, Stag Lord;
- `terms.cjs`, `keptNames.cjs`, `itgrep.cjs`, `names542.cjs`, `dragons.cjs`;
- `sharedInternal.cjs` e `shared.cjs`;
- **`kmTerms.cjs`**, nuovo: per 30 nomi di PNG e luoghi delle avventure, conta le rese nei testi già tradotti (tranche `l*`, `bestiary-texts`, `creature-names`, `backgrounds.it.json`, `creatures-summon.json`) e nel 5a.

## Esito: 0 alte, 1 media, 1 bassa

## Controlli
- **Termini ricorrenti:** tutti rispettati.
  - Cielo, Inferno, Primo Mondo (28), Universo (18), Ossario, Oltretomba, Piano Etereo.
  - Fate / fatati (mai «fey»), immondi, necromante, Eldest in originale.
  - Nessun Paradiso, Piano Materiale, «allineamento», unità imperiali.
  - L'unico drago (Black) è «drago nero / draghi neri», come in `dragonKinds`.
- **Coerenza interna:** 16 frasi ripetute nello stesso file e 8 fra file diversi, **0 diverse**.
- **Nomi di PNG e luoghi contro i testi già tradotti delle stesse avventure** (`l22`-`l24`, `bestiary-texts/lotto-2`): tutti coerenti.

  | Nome | Già tradotto | 5a |
  |---|---|---|
  | Lantern King | Re delle Lanterne (18) | Re delle Lanterne (13) |
  | Wild Hunt | Caccia Selvaggia (106) | Caccia Selvaggia (44) |
  | Stolen Lands | Terre Rubate (8) | Terre Rubate (10) |
  | Drelev | barone / Hannis Drelev | barone / Hannis Drelev, Forte Drelev |
  | Irovetti | re / Castruccio Irovetti | re / Castruccio Irovetti |
  | Bloom | Fioritura (18) | Culto della Fioritura |
  | Tiger Lord | in originale (14) | in originale |
  | Sootscale, Willowshore, Nyrissa, Brevoy, Restov, Season of Ghosts | in originale | in originale |
  | Armag Twice-Born | Armag Nato Due Volte (tabella) | «Armag», senza epiteto nella prosa |

  Pitax, Hooktongue, Thorn River, Narlmarches e simili non compaiono, o solo in originale come in `l23`. «Rovo» per la spada Briar segue `l22`-`l25`.
- **Rese del DA DIRE contro glossario e luoghi già tradotti:**
  - **Guerra dei Re del Fiume:** coerente con River Kingdoms = **Regni del Fiume** (glossario riga 11, `backgrounds.it.json`).
  - **Reame degli Incubi:** coerente con «Reame dei Sogni» e «Reame delle Ombre» già in uso; nessuna resa diversa di Nightmare Realm altrove.
  - **Forte Drelev:** «forte» si usa già così nei background; con «barone Drelev» di `l22`-`l24` è coerente.
  - **Vecchio Sicomoro** (Old Sycamore): nessuna resa precedente, va bene.
  - **Culto della Fioritura:** coerente con «Fioritura» (Bloom) delle tabelle e di `l22`.
  - **Fiume delle Anime:** come il glossario (riga 407).
  - **Samsarani:** come «Samsarano» del glossario (riga 173).
  - **Postulante:** come i 12 «postulante / postulanti» già in uso.
  - **Grande Antico:** come «Grandi Antichi» in `classSpecializationDescriptionsIt.ts`.
  - **Termini Tian Xia in originale** (kami, yokai, nindoru, noppera-bo, bakeneko…): coerenti con la regola dei nomi senza tabella e con Willowshore in originale.
  - Le organizzazioni (Sisters of the Bloodshot Eye) restano in originale fino al lotto delle organizzazioni.
- **Coppie con gli altri sotto-lotti** (solo numero, le allinea lo strumento della #541):

  | Coppia | Coppie diverse |
  |---|---|
  | 1b/5a | 16 su 26 |
  | 1c/5a | 4 su 7 |
  | 2a/5a | 1 su 1 |
  | 2b/5a | 5 su 5 |
  | 3a/5a | 18 su 18 |
  | 3c/5a | 4 su 15 |
  | 4a/5a | 4 su 4 |
  | 4b/5a | 6 su 6 |

- **Campione letto:** traduzione fedele e scorrevole, nessun errore di senso. Tartuccio, Grigori e Nyrissa sono resi con cura, comprese le parti di trama («le scuse di Nyrissa»).

## Rilievi

### M1: «phantom» reso «spirito fantasmatico», ma le tabelle dicono «Fantasma»
- **Dove:** `n5a-03`, `phantom-raven`: «Variante dello spirito fantasmatico», poi 5 volte «spirito / spiriti fantasmatici».
- **Perché:**
  - la tabella dà **Phantom Raven = Corvo Fantasma**, e tutta la famiglia segue lo stesso schema: Cinghiale / Geco / Lupo / Cavaliere / Bestia Fantasma;
  - il GM legge «Corvo Fantasma» nella scheda e nella descrizione un termine nuovo, che non usa nessun'altra parte dell'app;
  - la scelta del delegato ha un motivo vero (ghost = Fantasma), ma le tabelle l'hanno già risolta in modo diverso. Nel testo il contesto basta: «a differenza di spiriti come i fantasmi».
- **Correzione:** «fantasma / fantasmi» per *phantom* («Variante del fantasma»; «questi fantasmi eterei»), tenendo «a differenza dei fantasmi veri e propri» dove il testo li confronta con i *ghost*. Togliere la riga dal DA DIRE.
  - In alternativa, se il coordinatore preferisce distinguere i due nomi, la decisione va estesa alle tabelle dei Phantom (giro dei nomi), non lasciata nel solo testo.

### B1: «fallen redeemer champion» non segue il nome Remaster della causa
- **Dove:** `n5a-01`, `sir-fredero-sinnet`: «Campione redentore caduto umano».
- **Perché:** il glossario (riga 379) dice cause paladin / redeemer / liberator = causa **della Giustizia / della Redenzione / della Liberazione**. Inoltre «redentore caduto» si legge come un redentore che è caduto.
- **Correzione:** «Campione umano caduto della Redenzione». Aggiornare anche la riga del DA DIRE.

## Comandi eseguiti
Leggono soltanto:
- `gh pr view 551`, `git log`, `git show` del report del delegato;
- `node r535/chkLot.cjs <repo> 59fb597c3 5a`;
- `terms.cjs`, `keptNames.cjs`, `sharedInternal.cjs`, `shared.cjs` (con 1a…4b), `dragons.cjs`, `names542.cjs`, `itgrep.cjs`, `showLot.cjs`, `kmTerms.cjs`;
- `git grep` / Grep su glossario, `backgrounds.it.json` e `src/data/i18n` (Regni del Fiume, Reame, postulante, Redenzione).

## Non verificato
- Nessun test eseguito: il delegato riporta `test:guardie` tutto verde.
- Ho letto per intero 9 voci su 194; le altre solo con le scansioni. `kmTerms` copre 30 nomi scelti da me: PNG minori delle due avventure (Akiros, Kressle, Hargulka…) restano in originale ma non li ho contati uno per uno.
- Nessuna prova nel browser.
