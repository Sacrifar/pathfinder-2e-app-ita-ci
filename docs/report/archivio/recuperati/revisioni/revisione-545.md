# Revisione #545: testi delle creature, sotto-lotto 2b (claude/testi-creature-2b)

Commit `c41811be0` (testa), base `lavoro/migliorie-6`. Sopra `75a0f4a57` ci sono 9 commit:
- 210 descrizioni in `n2b-01…04`;
- la chiusura del sotto-lotto b in `lotto-2.json`;
- l'uniformazione delle frasi condivise;
- Cielo, Universo, scorribanda;
- il report `testi-creature-2b.md`.

La revisione è in sola lettura. Ho usato:
- `chkLot.cjs` su tutte le 210 voci;
- un **campione di 25 voci** sparse, letto per intero;
- `nums.cjs` (cifre inglesi contro italiane);
- `itgrep.cjs` (ricerca solo nel campo `it`);
- `terms.cjs`, `shared.cjs`, `keptNames.cjs`, `names542.cjs`;
- `git grep` delle rese del DA DIRE in `translations.ts`, `deityTranslations.ts`, `feats` / `backgrounds`, `creatures-summon.json` (`dragonKinds`) e nel glossario.

## Esito: 0 alte, 1 media, 0 basse

## Controlli
- **Misure:** convertite bene, con mezzo chilo per libbra. Esempi:
  - iguanodonte ed elasmosauro: 30 ft / 6.000 lb → 9 m / 3.000 kg;
  - witchwyrd: 6-1/2 ft / 300 lb → circa 2 m / 150 kg;
  - gatto infernale: 9 ft / 1.000 lb → 2,7 m / 500 kg;
  - catoblepa: 15 ft / 2.200 lb → 4,5 m / 1.100 chili.
  
  Non ci sono miglia né libbre rimaste. Le «misure» trovate sono «piedi» del corpo e «pollici» della mano.
- **Altri controlli automatici:**
  - 0 «di Tempra / Riflessi / Volontà», 0 violazioni di `glossario-vietati`;
  - «Piano Etereo» va bene.
  - I 9 «incantesimi» segnalati in minuscolo sono prosa: palla di fuoco, forma di sciame, terra consacrata, forma umanoide… Resurrezione, che è il rituale, è scritta in maiuscolo.
- **Termini già decisi:**

  | Termine | In 2b |
  |---|---|
  | Cielo | 7 |
  | Universo | 32, nessun «Piano Materiale» |
  | Eldest in originale | 2, in `ozthoom` |
  | Dominio del Nero | 1 |
  | «Paradiso», «Grande Oltre», «scorrerie», «geniekin», «Primogeniti», «intelligence» | 0 |

  Fratture Esterne, Terre Oscure, Oltretomba, Ossario, Primo Mondo e necromante sono come negli altri sotto-lotti.
- **Nomi:** seguono le tabelle. Esempi:
  - Abitante di Leng, Schiavo Nosferatu, Mago a Orologeria, Custode delle Spade, Ippopotamo Topiario;
  - Non Risorto, Leone Grisantiano, Fiamma Angosciata, Evangelista, Drago Zombie, nati dalla bufera.
  
  `keptNames` trova solo «guide» (mix coatl), che è prosa e non il ruolo.
- **Campione di 25 voci:** traduzione fedele e naturale, nessun errore di senso.
- **Paragrafi di famiglia,** solo il numero di coppie diverse:

  | Coppia di sotto-lotti | Coppie diverse |
  |---|---|
  | 1a/2b | 3 su 3 |
  | 1b/2b | 3 su 3 |
  | 1c/2b | 8 su 8 |
  | 2a/2b | 41 su 41 |
  | 2b/`d…` | 0 |

  Il delegato ha uniformato le frasi con i file già uniti, ma non con gli altri branch.

## Rese del DA DIRE

| Proposta | Esito | Dove è già in uso |
|---|---|---|
| draghi di corallo / della resurrezione / della disperazione / di fase / del requiem | OK | `dragonKinds` |
| **draghi sussurranti / di brace / delle rune; stormcrown in originale** | **no, vedi M1** | `dragonKinds`: del Sussurro / di Cenere / Runico / Corona di Tempesta |
| Grandi Antichi | OK | `deityTranslations.ts` |
| Corona del Mondo | OK | `feats`, `backgrounds` |
| Casata Thrune | OK | Thrune è in originale nell'app |
| Maestro Grigio | OK | glossario |
| Foresta degli Spiriti, Montagne del Margine del Mondo, Impero Jaathoom / Reverient delle Notti Perdute, Loggia Notturna / Caccia Notturna / Loggia del Crepuscolo, Sorgenti dell'Uno, Regina dei Pirati, ombre notturne | OK, rese nuove | nessun conflitto |

## Rilievi

### M1: quattro famiglie di draghi nella prosa diverse da `dragonKinds`
- **Dove e correzione:**

  | Famiglia | Nella prosa di 2b | In `dragonKinds` | Correzione |
  |---|---|---|---|
  | Whisper | «draghi sussurranti» (1) | «del Sussurro» | «draghi del sussurro» |
  | Cinder | «draghi di brace» (4) | «di Cenere» | «draghi di cenere» |
  | Rune | «draghi / drago delle rune» (3) | «Runico» | «draghi runici» / «drago runico» |
  | Stormcrown | «stormcrown dragon» (1, `girtablilu`) | «Corona di Tempesta» | «draghi corona di tempesta» |

  Le voci sono in `n2b-02` e `n2b-03`.
- **Perché:** `creatureNames.ts:64` traduce il nome della creatura con `dragonKinds`. Nella scheda il GM legge quindi «Drago di Cenere», «Drago Runico», «Drago del Sussurro». Il report del delegato invece dice che il nome «resta in originale: non è nelle tabelle». 1b e 1c seguono `dragonKinds` (presagio, cospiratore, cornuto, adamantino, empireo, fortuna, diabolico).
- **Correzione:** seguire `dragonKinds` e correggere la riga del DA DIRE.

## Nota (non conteggiata)
- 2b scrive le unità per esteso: «9 metri», «3.000 kg» / «1.100 chili». 1a, 1b, 1c e 2a scrivono «9 m», «3.000 kg». Il glossario (riga 10: «9 m»; riga 157: «distanze in metri, pesi in chili») non fissa la forma, e nei file `d…` ci sono già tutte e due.
- Se si vuole uniformare, conviene una regola in `creatureTextGuards`; non serve una correzione a mano in un solo sotto-lotto.

## Comandi eseguiti
Leggono soltanto:
- `gh pr view 545`, `git log`;
- `node r535/chkLot.cjs <repo> c41811be0 2b [--sample 25]`;
- `nums.cjs`, `itgrep.cjs`, `terms.cjs`, `shared.cjs`, `keptNames.cjs`, `names542.cjs`;
- `git grep` delle rese.

## Non verificato
- Nessun test eseguito. Il delegato riporta verdi le guardie e `test:guardie` (rosso solo `loadSites`, risolto in #541).
- Ho letto per intero 25 voci su 210. Le altre le ho controllate con le scansioni.
- Nessuna prova nel browser.
