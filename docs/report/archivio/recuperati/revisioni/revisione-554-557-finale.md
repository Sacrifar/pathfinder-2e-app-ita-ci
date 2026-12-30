# Ricontrollo finale: 6a (#554) e 6b (#557)

Versioni controllate:
- **6a:** `claude/testi-creature-6a` a `28d329ab3` (merge della base sopra `0bcbbc893`, «marescialli dello scudo, Isqulugia con Nauseato»);
- **6b:** `claude/testi-creature-6b` a `b57512050` (riallineamento dopo il merge di `023c6eabe`).

Il ricontrollo è in sola lettura.

Ho usato lo script nuovo `r535/final6.cjs` nello scratchpad. Per ogni voce confronta l'inglese con l'italiano:
- *sickened* reso con «infiacchit…»;
- *quickened* reso con «accelerat…»;
- *magic missile* senza «Sbarramento di Forza»;
- *tanglefoot* senza «bomba di colla»;
- «Whispering Tyrant», «shieldmarshal», «redcap», «aeon», «ennositi»;
- «rocca/rocche», «manipolazione della carne», «Città del Fumo» / «City of Smog»;
- parole attaccate: `\brossi(?!cc)[a-z]+` e simili per rossi / rosse / bianchi / neri / morti / vivi seguite da sono / di / che / tra / trov / si.

## Esito: 0 alte, 0 medie, 1 bassa

## Rilievi chiusi
| Rilievo | 6a (file `n6a`) | 6b (file `n6b`) |
|---|---|---|
| #554b: redcap, aeon, ennositi | 0 | 0 |
| #557 M1: Nauseato (anche Isqulugia in `n6a-01`), Velocizzato, Sbarramento di Forza | 0 residui | 0 residui |
| #557 B1: Tiranno Sussurrante | 0 «Whispering Tyrant» | 0 |
| #557 B2: bombe di colla | nessun *tanglefoot* | 0 residui |
| Marescialli dello scudo | 0 «shieldmarshal» | 0 |
| Parole attaccate tipo «rossisono» | 0 | 0 |

- **Lotti uniti:** a `b57512050`, che contiene `023c6eabe`, su tutti i file sono a 0 rocca/rocche, «manipolazione della carne», «Whispering Tyrant», Città del Fumo / City of Smog e i termini della #554b.
- **Parole attaccate:** l'unico riscontro della ricerca larga è «vividi» (8), cioè una parola vera.

## Rilievo

### B1: «manipolazione della carne» rimasta in `n6a-03` `grave-spinosaurus`
- **Dove:** «…gli spinosauri sono stati sottoposti a procedure di manipolazione della carne, incroci con mostri…».
- **Perché `allinea` non la corregge:** la frase inglese è diversa da quella dello spinosauro in `n2b-03`. Lì il 2b dice già «deformazione della carne».
- **Correzione:** «manipolazione» → **«deformazione della carne»**, la resa decisa nella #557.

## Da sapere prima dell'unione
- Il 6a a `28d329ab3` non contiene ancora `023c6eabe`. Il suo ultimo merge è della base precedente, quindi nei lotti bassi vede ancora:
  - «rocca/rocche» in `n1a-01/02`;
  - «Whispering Tyrant» in `n1c-03/04`.
- Non è un problema del 6a: si chiude con il merge della base. Conviene però rilanciare `allinea --verifica` dopo quel merge.
- Fuori da 6a e 6b, nei testi delle avventure già uniti, restano:
  - 3 «accelerato» per *quickened*: `l04` Capuchin's Curse, `l24` Quickened Casting, `l59` Recharge;
  - 2 voci con *tanglefoot* senza «bomba di colla»: `l28` Infused Items e Alchemical Formulas.
- Sono preesistenti e fuori lista, da mettere in un lotto di pulizia.

## Comandi eseguiti
Leggono soltanto:
- `git fetch`, `git log`, `git merge-base --is-ancestor`;
- `node r535/final6.cjs`, `itcount.cjs`, `showLot.cjs`;
- `git show` dei file al commit.

## Non verificato
- Nessun test eseguito.
- Non ho riletto per intero le voci riallineate (21 nel 6a, 1 nel 6b).
- Nessuna prova nel browser.
