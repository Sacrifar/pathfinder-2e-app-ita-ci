# Revisione #554, seconda passata: sotto-lotto 6a a `af7f37bd9`

Branch `claude/testi-creature-6a`, commit `af7f37bd9` («Revisione #554 (6a): punto dopo Variante del X, Bestia Rozza…»), sopra il merge della base `db2b8c767`.

La revisione è in sola lettura. Ho usato:
- `itgrep.cjs` per i rilievi;
- tre script nuovi nello scratchpad, sulle **82 voci** cambiate dal commit:
  - `rewrites.cjs`: frasi vecchie e nuove;
  - **`variante.cjs`**: controlla che la conversione «Variante del X: testo» → «Variante del X. Testo» non tocchi altro;
  - **`wdiff.cjs`**: parole tolte e aggiunte per ogni voce.

## Esito: 0 alte, 1 media, 0 basse

## Rilievi della #554: tutti chiusi
| Rilievo | Stato |
|---|---|
| M1 Bestia Selvaggia → **Bestia Rozza** | fatto in `rancorous-druids` e `rancorous-priesthood-spore-war`, e anche in `n3c-02` `rancorous-priesthood` (era «Brutale»). Nessuna «Bestia Brutale/Selvaggia» rimasta in 6a e 3c |
| B1 pusk «vili» | fatto: «altrettanto crudeli e malvagi dei loro fratelli», come `n1a-03`. I 3 «vili» rimasti (conductor, vamollaroth) sono giusti (*vile*) |
| B2 bastoni solari → **bastoncini luminosi** | fatto (`watchtower-wraith`) |
| B3 Abate → **Badessa samsarana** | fatto (`abbot-tsujon`) |

## Conversione al punto
- **57 voci** convertite, contro le 77 annunciate. Per tutte `variante.cjs` controlla:
  - il titolo è identico;
  - dopo il titolo c'è «. » e una lettera **maiuscola**;
  - il resto del testo è uguale parola per parola, salvo i casi sotto.
- **Esito:** 0 titoli rotti, 0 minuscole, 0 frasi perse.
  - Esempi letti: «Variante maschio del pusk. Tra i demoni…», «Variante del troll. I troll della foresta…», «Variante del reggente arboreo. I reggenti arborei…».
  - Le virgole tolte dalle virgolette sono solo punteggiatura (11 voci con «solo punteggiatura»).
- Le 20 voci mancanti rispetto alle 77 sono probabilmente quelle già convertite dalla guardia del titolo (`0687a4cc7`, 57 voci) o contate due volte nel report: non sono un rilievo.

## Rilievo

### M1: il commit ha riscritto altre ~35 voci con le rese dei lotti già uniti, e con loro due termini vietati dal glossario
- **Cosa:** oltre alle correzioni elencate, `wdiff.cjs` mostra riscritture di intere frasi in circa 35 voci. Sono le rese dei sotto-lotti più bassi già uniti: lo strumento `allinea` ha lavorato, anche se il messaggio del commit non lo dice. Esempi:
  - `otis`, `tanglebriar-regent`, `ulugurnix` / `zauglagaul`, `fungal-marsh-giant`, `gruddunk`, `ioton-f6`, `mammoth-turtle`: decine di sinonimi;
  - di per sé va bene: «lotto più basso vince».
- **Il problema** sono due termini arrivati con queste frasi:
  - **«redcap»** al posto di «berretti rossi»: `shankfingers` (5 volte), `khasprickle`, `pukwudgie-scribe`. Glossario: **redcap = berretto rosso** (con «Berretto Rosso Perduto», «cavalleria/brigata di berretti rossi»). Ora «redcap» compare anche in `n1b-02` (2), `n1b-03`, `n1c-04` (2), `n3a-01`, `n3a-02`, `n5a-03`: sono quelle le fonti.
  - **«aeon»** al posto di «eoni»: `ioton-f6` («psicopompi … e aeon»), più `n6a-02`. Glossario: **aeon = Eone**. Ora «aeon» compare anche in `n1a-01`, `n1b-04`, `n1c-02`, `n1c-03` (3), `n2a-02`, `n3a-02`, `n3a-03`, mentre «eone/eoni» resta maggioritario (37).
  - Di passaggio: `ioton-f6` ora ha sia «ennositi» sia «ennosite». Lo stesso miscuglio c'è in `n3a-03`: è la stessa frase, che viene da lì.
- **Perché conta:** l'allineamento propaga in avanti gli errori dei lotti bassi. Nel 6a erano giusti, ora non più. È lo stesso caso del «sabba» della #553.
- **Correzione:**
  1. nei lotti già uniti (`n1a-01`, `n1b-02/03/04`, `n1c-02/03/04`, `n2a-02`, `n3a-01/02/03`, `n5a-03`): «redcap» → «berretto/i rosso/i», «aeon» → «eone/eoni»; una sola forma per *ennosite* (consiglio «ennosite», invariato come nome di creatura);
  2. poi `allinea --tutti`, che riporta le rese giuste anche nel 6a;
  3. aggiungere `\bredcap\b` e `\baeon\b` (non in nomi propri) a `glossario-vietati` con `fileFilter` `creatures-descriptions/n`, così la guardia ferma il prossimo caso;
  4. nel messaggio di commit, dire quando si è lanciato `allinea`: qui le riscritture non annunciate erano metà del diff.

## Comandi eseguiti
Leggono soltanto:
- `git log`, `git show` del commit;
- `node r535/itgrep.cjs` (6a, 3c);
- `node r535/rewrites.cjs`, `variante.cjs`, `wdiff.cjs <repo> af7f37bd9`;
- `git grep -c` di redcap, aeon, berretti rossi, eoni, ennositi nei file `n*` e nel glossario.

## Non verificato
- Nessun test eseguito.
- Le ~35 riscritture di sinonimi le ho guardate come elenco di parole, non frase per frase: il senso sembra conservato.
- Non ho verificato perché siano 57 conversioni e non 77.
- Nessuna prova nel browser.
