# Revisione #553: testi delle creature, sotto-lotto 2c, e `allinea --tutti`

Commit `dbebce187`, branch `claude/testi-creature-2c`. Contiene:
- 125 descrizioni e 2 testi di capacità in `n2c-01…04`;
- `0d12e6bc0`: 2c allineato ai file già uniti (`--lotto 2c`, 8 righe in 3 file);
- `06be48c9d`: `allinea --tutti`, che riscrive 21 voci di `n3c-03/04` e `n5a-01/02` con le rese di 2c, il lotto più basso;
- il report.

La revisione è in sola lettura. Ho usato:
- `chkLot.cjs` su tutte le 127 voci;
- un campione di 5 voci lette per intero: Kimenhul, Ravener, Bulette, Storm Giant, Gelatinous Cube;
- `terms.cjs`, `keptNames.cjs`, `itgrep.cjs`, `names542.cjs`, `dragons.cjs`, `sharedInternal.cjs`;
- **`rewrites.cjs`**, nuovo: per ogni voce cambiata da un commit confronta le frasi vecchie e nuove. Segnala:
  - prima frase cambiata;
  - numero di frasi diverso;
  - cifre diverse;
  - `en` / `name` toccati.

## Esito: 0 alte, 1 media, 0 basse

## Riscritture di `allinea --tutti` (`06be48c9d`)
Tutte le **21 voci** lette frase per frase:
- **`en` e `name` intatti** in tutte;
- **numero di frasi invariato** e **cifre invariate** («7,5 km», «1,5 km»…);
- **titoli e prime frasi conservati.** L'unica prima frase cambiata è `annis-hag-1-06`, dove la prima frase *è* quella condivisa («Le megere annis sono brutali torturatrici…»), non un titolo: va bene;
- le frasi sostituite hanno lo stesso senso: sono sinonimi e varianti di stile (coboldi, centauri, orsogufo, giganti delle colline, troll, gargoyle, remorhaz, drago nero).

Lo strumento lavora come atteso. Il problema è il **contenuto** di alcune rese di 2c che hanno vinto (M1).

## Controlli del sotto-lotto 2c
- **Termini ricorrenti:** rispettati.
  - Cielo 9, Inferno, Abisso / Fratture Esterne, Universo 32, Grande Aldilà, Oltretomba, Dominio del Nero.
  - Fate, immondi, necromante, parassiti.
  - **Bestia Rozza** (3), come da decisione.
  - Nessun Paradiso, Piano Materiale, «allineamento», «fey».
  - Unità: «6,3 m, 6.000 kg», «1.100 km²» per 500 miglia quadrate (1 miglio = 1,5 km), giuste.
- **Draghi:** neri, bianchi, verdi, rossi, d'oro, di cenere, come `dragonKinds`. `dragons.cjs` conta solo i singolari, i plurali ci sono.
- **Nomi dalle tabelle:** Cubo Gelatinoso è nella prosa («cubi gelatinosi»); il `[NOME?]` è un falso allarme dovuto al plurale. Ravener in originale (in tabella c'è solo «Guscio di Ravener»). Bulette giusto.
- **Coerenza interna:** 37 frasi ripetute nello stesso file e 87 fra file diversi, **0 diverse**.
- **Campione:** fedele e scorrevole, nessun errore di senso.

## Rilievi

### M1: rese di 2c contro il glossario e i termini decisi, già propagate da `allinea --tutti`
| Resa di 2c | Dove in 2c | Regola | Propagata da `--tutti` in |
|---|---|---|---|
| «si riuniscono in **sabba**», «guida dei **sabba** di megere» (coven) | `n2c-02` `green-hag`, `annis-hag` (3) | **Coven = Congrega** (glossario, riga 230). Lo stesso `n2c-03` `night-hag` dice «congreghe» | `n3c-03` `annis-hag-1-06`; `n5a-01` `jaggedbriar-hag`, `tulvak`; `n5a-02` `the-knurly-witch`: tutte prima dicevano «congreghe» o «circoli» |
| «brulicano di **animali nocivi**, serpenti e **mucillagini**» (vermin, oozes) | `n2c-02` `black-dragon-young-spellcaster` | vermin = **parassiti**, ooze = **melma** (termini del manuale) | `n5a-02` `ilthuliak`, che prima diceva «parassiti, serpenti e melme» |
| «Melme, muffe e altre **gelatine**» (*other oozes*) | `n2c-01` `gelatinous-cube` | ooze = melma | non propagata |

- **Perché:**
  - il lotto più basso vince, quindi una resa sbagliata di 2c sostituisce rese giuste nei lotti già uniti;
  - in `n1a-03` / `n1a-04` c'è già un «sabba» (1 + 1), preesistente: la frase condivisa delle megere ha oggi tre forme nel repo (sabba, congreghe, circoli).
- **Correzione:**
  1. in 2c: «congreghe» / «congreghe di megere» (`green-hag`, `annis-hag`); «parassiti, serpenti e melme» (`black-dragon-young-spellcaster`); «melme gelatinose, muffe e altre melme», o semplicemente «altre melme» (`gelatinous-cube`);
  2. lo stesso «sabba» → «congreghe» in `n1a-03` / `n1a-04`: è il lotto più basso, se resta vince lui;
  3. poi `allinea --tutti` di nuovo: rimette «congreghe» e «melme» nelle 5 voci di 3c e 5a;
  4. volendo, aggiungere `\bsabba\b` e `mucillagin` alle regole di `glossario-vietati` con `fileFilter` `creatures-`.

## Comandi eseguiti
Leggono soltanto:
- `git log --stat` dei tre commit;
- `node r535/rewrites.cjs <repo> 06be48c9d`;
- `node r535/chkLot.cjs <repo> dbebce187 2c`;
- `terms.cjs`, `keptNames.cjs`, `sharedInternal.cjs`, `dragons.cjs`, `names542.cjs`, `itgrep.cjs`, `showLot.cjs`;
- `git grep` di coven / congreghe / sabba / mucillagini e del glossario.

## Non verificato
- Nessun test eseguito: il delegato riporta `allinea --verifica` a 0 conflitti.
- Le 8 righe di `0d12e6bc0` (2c allineato ai file già uniti) non le ho lette una per una: hanno la stessa logica e vanno nella direzione giusta, cioè 2c che si adegua.
- Ho letto per intero 5 voci di 2c su 127.
- Nessuna prova nel browser.
