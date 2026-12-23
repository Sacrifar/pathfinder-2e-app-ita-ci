# Revisione #560, seconda passata: sotto-lotto 4c a `ea798a04f`

Branch `claude/testi-creature-4c`. Commit nuovi:
- `8b7f31d41`: merge della base, n6 compreso;
- `589a52663`: correzioni della #560;
- `ea798a04f`: Shadow Plane = Piano delle Ombre, Netherworld = Oltretomba.

La revisione è in sola lettura.

## Esito: 0 alte, 1 media, 2 basse

## Rilievi della #560
| Rilievo | Stato a `ea798a04f` |
|---|---|
| M1 Fenditure Esterne | **Chiuso.** 0 occorrenze |
| M2 raccoglitore di cervelli | **Chiuso.** 0 occorrenze. Il report del delegato dice «collezionista di cervelli» |
| M3 fey = folletti | **Chiuso.** 0 «folletti» nelle 7 voci del 4c e nelle 3 propagate (`mandragora-swarm`, `scrit`, `gnagrif`). Ora dicono «fata / fate / fatato» |
| B1 draghi Bianchi | **Chiuso.** `sezelrian-warg` dice «draghi bianchi» |
| B2 Charme | **Aperto**, vedi B1 sotto |
| B3 testi lunghi | **Chiuso per l'urdefhan** («stirpi», «si rapprende»). **Aperto** per naga, skelm e kishi, vedi B1 sotto |
| B4 «di sesso maschile» | **Chiuso.** 0 occorrenze. Resta la forma femminile, vedi B2 sotto |
| DA DIRE | Faceglomph invariato. Scossodrillo nel `names` di `n4c-01` |

## Shadow Plane / Netherworld
- **Fonte:** `translations.ts` riga 4155 `'Netherworld': 'Oltretomba'` e riga 4184 `'Shadow Plane': 'Piano delle Ombre'`. Confermato.
- **Manuale** (`lotti-testi-creature.md`): la riga dice «Shadow Plane = **Piano delle Ombre**, Netherworld = **Oltretomba**». È corretta.
- **Script `r535/shadow.cjs`** su tutti i testi delle creature (descrizioni, tranche, mc, extra):
  - 72 voci hanno in inglese «Shadow Plane» e in italiano «Piano delle Ombre» per lo stesso numero di volte;
  - 0 voci disallineate;
  - nessun «Piano delle Ombre» dove l'inglese non ha Shadow Plane.
- **Le voci riscritte dal commit, compreso `t02`:** riguardano tutte davvero Shadow Plane, compresi i velstrac del 5b, `skull-fairy`, `shadowforged-guardian` e i Mutilati di `t02`.
  - Articoli giusti: «nel / del / sul / verso il Piano delle Ombre», «nativo Piano delle Ombre».
  - Nessun «dell'/nell' Piano» rimasto.
- **«oltretomba» rimasti senza Netherworld:**
  - `n4c-01` `forgotten-dead`, `keribos`, `omorphos`: corretti. L'inglese dice *underworld* (Amneros) ed è minuscolo.
  - `shae` e `leiko`: sono il caso di M1.

## Rilievi

### M1: *Plane of Shadow* reso ancora «Oltretomba» (shae)
- **Dove:**
  - `n2a-04` `shae`: «native **del** Oltretomba», con anche l'articolo sbagliato;
  - `n4b-03` `leiko`: «native dell'Oltretomba», la stessa frase condivisa.
- **Perché sfugge:** l'inglese dice *Plane of Shadow*, la forma lunga dello stesso piano, quindi la ricerca su «Shadow Plane» non la vede.
- **Correzione:** «native del Piano delle Ombre» in `n2a-04`, il lotto sorgente, poi `allinea --tutti`. Così si corregge anche `leiko`.

### B1: B2 e B3 della #560 restano, perché le frasi vengono dai lotti più bassi
- **Cosa:** le frasi sono condivise con voci già unite. Allinea fa vincere il lotto più basso, per cui una correzione fatta solo nel 4c tornerebbe indietro.
- **Correzione**, da fare nei lotti sorgente e poi `allinea --tutti`:

  | Frase | Correzione | Sorgente | Voci copiate |
  |---|---|---|---|
  | «turbante fisiologia dei naga» | «inquietante fisiologia» | `n2c-02` `dark-naga`, `n2c-03` `guardian-naga` | `n4c-03` `jamimpi` e `resolved-jamimpi`; `n5c-03` `voxnia` |
  | «nobili opinioni» | «opinioni altezzose» | skelm in `n3b-01` (`street-skelm`, `shrine-skelm`), `n3b-02` (`palace-skelm`), `n3b-03` (`soul-skelm`) | `reaper-of-reputation`; `transformed-bremix-7-8` e `-9-10` |
  | «rispetto per paura» | «rispetto timoroso» | come sopra | come sopra |
  | «ornati sfarzi» | «abiti sontuosi» | `palace-skelm` | come sopra |
  | «lanciare Charme» | «lanciare Ammaliamento» | `n3b-02` `kishi` | `miavri` |
  | «tagliate fuori dall'aria» | «private dell'aria» | `n3b-02` `kishi` | `miavri` |

- **Fuori dalle creature:** «Charme» resta anche in `lotto-2`, `l75` e `feats.it.json`. Da verificare se si riferisce all'incantesimo.

### B2: «di sesso femminile» nei titoli di variante (16)
- **Cosa:** è la forma speculare di B4, chiusa per il maschile. Oggi convivono «Variante del kishi maschio» e «… di sesso femminile».
- **Dove:**
  - 11 voci nel 4c: `deianire`, `iapholi`, `akki-level-8`, `fallenta`, `emriss`, `the-final-herald`, `augusta-wormwood`, `simandu`, `ghessa`, `asper-hajeri`, `serraleth` / `serraleth-7-8`;
  - 4 megere in `n2b`: `storm-hag`, `winter-hag`, `blood-hag`, `moon-hag`.
- **Correzione:** «femmina» o «Variante femminile di X.», come per il maschile.

## Note
- `lotto-1.it.json` ha ancora `"Shockodile": ""` nel suo `names`, mentre `n4c-01` dice «Scossodrillo». Conviene riempire anche quello, per non dipendere dall'ordine con cui vengono uniti.
- I draghi sono ancora misti: «draghi blu» 10 volte, «draghi Blu» 2. È preesistente e fuori dal 4c.

## Comandi eseguiti
Leggono soltanto:
- `git fetch`, `git log`, `git show`, `git diff --stat`, `git grep`;
- gli script node `r535/chk560.cjs`, `shadow.cjs`, `shadow2.cjs`, `final6.cjs`.

## Non verificato
- Nessun test eseguito: né la guardia del glossario né `allinea`.
- Nessuna prova nel browser.
