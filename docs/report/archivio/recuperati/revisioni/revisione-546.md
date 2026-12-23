# Revisione #546: testi delle creature, sotto-lotto 3a (claude/testi-creature-3a)

Commit `284c80024` (testa), base `lavoro/migliorie-6`. Sopra `75a0f4a57` ci sono 5 commit:
- 191 descrizioni in `n3a-01…04`;
- il testo di capacità Isqulugia;
- Universo, Cielo, Grande Aldilà;
- la chiusura di 3a in `lotto-3.json`;
- il report `testi-creature-3a.md`.

La revisione è in sola lettura. Ho usato:
- `chkLot.cjs` su tutte le 192 voci;
- un **campione di 25 voci** sparse, letto per intero;
- `nums.cjs`, `itgrep.cjs`, `terms.cjs`, `shared.cjs`, `keptNames.cjs`;
- `git grep` delle rese del DA DIRE nel glossario, in `translations.ts`, `feats` / `backgrounds` / `equipment` e nelle tabelle `creature-names`.

## Esito: 0 alte, 2 medie, 3 basse

## Controlli
- **Misure:** convertite bene. Esempi:
  - basidirond: 6 ft / 3-4 ft / 300 lb → 1,8 m / 90 cm-1,2 m / 150 kg;
  - gigante dei boschi: 14 ft / 1.200 lb → 4,2 m / 600 kg;
  - behir: 40 ft / 4.000 lb → 12 m / 2.000 kg;
  - verme del gelo: 35 ft / 8.000 lb → 10,5 m / 4.000 kg;
  - gigante della taiga: 20 ft / 10.000 lb → 6 m / 5.000 kg;
  - zomok: 30 tons → 30 tonnellate, giusto con mezzo chilo per libbra;
  - scorpione nero: 60 ft → 18 m.
  
  Le «misure» trovate sono «piedi» del corpo o idiomi.
- **Altri controlli automatici:**
  - 0 «di Tempra», 0 violazioni di `glossario-vietati`;
  - Piano Etereo e Piano Astrale vanno bene;
  - gli «incantesimi» in minuscolo sono prosa (forma umanoide, vapori nocivi, pietra magica…).
- **Termini già decisi:**

  | Termine | In 3a |
  |---|---|
  | Cielo | 4 |
  | Universo | 11, nessun «Piano Materiale» |
  | Grande Aldilà | 2 |
  | Dominion of the Black | resta in inglese 1 volta, vedi M2 |
  | Paradiso, Grande Oltre, scorrerie, geniekin, Primogeniti | 0 |
  
  Unità come negli altri sotto-lotti («m», «kg»).
- **Campione di 25 voci:** traduzione fedele e naturale, nessun errore di senso.
  - I nomi seguono le tabelle: schiavo muschiato giallo, mefit del vapore, camminatori delle paludi, lucertole folgoranti, leshy dionea, mummie di palude, segugi di Tindalos, golem di vetro, troll a due teste, signori vrykolakas, scorpione nero.
  - Fanno eccezione thunderbird, pixie e sprite (B1) e «fey» (M1).
- **Paragrafi di famiglia,** solo il numero di coppie diverse:

  | Coppia di sotto-lotti | Coppie diverse |
  |---|---|
  | 1a/3a | 2 su 2 |
  | 2a/3a | 9 su 13 |
  | 2b/3a | 6 su 6 |
  | 3a/`d…` | 2 su 2 |

## Rilievi

### M1: «fey» lasciato in inglese come sostantivo, 44 volte
- **Dove:** `n3a-01` (assassin-vine, quickling, twigjack ×7, korred), `n3a-02` (grimstalker ×5, lurker-in-light, baobhan-sith, nereid) e `n3a-03` (melixie): «creature fey», «altri fey», «i non fey», «eredità fey», «regno fey».
- **Perché:**
  - `translations.ts:4099` ha `'Fey': 'Fate'`;
  - 1a, 1b, 1c e 2b scrivono «fate», «fatato», «fatate» (`terms.cjs`: 0 «fey» in 1c e 2b).
  - Il GM legge «fey» in 3a e «fate» nel resto dell'archivio.
- **Correzione:**
  - sostantivo → «fata / fate» («altre fate», «i non fate» → «chi non è una fata»);
  - aggettivo → «fatato / fatata» («eredità fatata», «regno fatato», «creature fatate»);
  - aggiungere a `glossario-vietati` una regola che vieti `\bfey\b` nelle descrizioni.
- **Fuori lista:** lo stesso errore c'è in **2a, «fey» 11 volte** (#542, sfuggito alla mia revisione). Va corretto nello stesso giro.

### M2: rese del DA DIRE in conflitto con il glossario o con l'app
| Termine | Resa di 3a | Resa già decisa | Dove è decisa |
|---|---|---|---|
| Earthfall | «Caduta della Terra» | resta **Earthfall** in originale | glossario, `backgrounds`, `equipment`, 1b e 1c |
| Gravelands | «Terre dei Tumuli» | **Terre Tombali** | glossario |
| Cocytus | in originale | **Cocito** | tabelle `creature-names` lotto 3 e 6, `equipment`, glossario |
| Ironfang Invasion | «Invasione dei Denti di Ferro» | Ironfang = **Zannaferro** («Legione Zannaferro») | glossario |
| Dominion of the Black | in inglese (`intellect-devourer`) | **Dominio del Nero** | termine deciso |

- **Correzione:**
  - «Invasione Zannaferro»;
  - le altre quattro con la resa della colonna «Resa già decisa»;
  - correggere le righe del DA DIRE.
- **Altre rese del DA DIRE:** vanno bene.
  - Tiranno Sussurrante e Lega Tecnica sono già in uso in `equipment`, `feats` e `backgrounds`; Bassi Azlanti come 1c.
  - Isola del Terrore, Fuoco Radioso, Pioggia di Stelle, Melisilvano e le varianti del jabberwock in originale sono nuove, senza conflitti.

### B1: nomi nella prosa diversi dalle tabelle
| Voce | Nella prosa | In tabella | Correzione |
|---|---|---|---|
| `thunderbird` | «i thunderbird» | Uccello del Tuono | «gli uccelli del tuono» |
| `solar` | «un pit fiend» | Pit Fiend = **Nessari** (glossario) | «un nessari» |
| `quickling`, `nyktera` | «pixie» (3) | Folletto | «folletti» |
| `nyktera`, `melixie` | «sprite» (8) | Spiritello | «spiritelli»: «spiritelli pipistrello», «spiritelli insetto» |

Grig e brownie non hanno voce in tabella, quindi restano.

### B2: «allineamento» in due descrizioni
- **Dove:**
  - `skulk`: «può essere di qualunque allineamento»;
  - `void-zombie`: «condivida l'allineamento neutrale dell'akata».
- **Perché:**
  - Il Remaster non ha allineamento (glossario, riga «Pre-Remaster»).
  - Nessuna descrizione `d…` e nessun altro sotto-lotto usa la parola: i testi precedenti l'hanno resa con «indole» o «natura».
- **Correzione:**
  - `skulk`: «può avere qualunque indole»;
  - `void-zombie`: «condivida la natura neutrale dell'akata larvale…, anziché quella intrinsecamente malvagia degli altri zombie».

### B3: «Piano dell'Ombra» invece di «Oltretomba» / «Piano delle Ombre»
- **Dove:** 2 occorrenze in 3a (`lurker-in-light`, «invadere il Piano dell'Ombra») e 1 in 2a.
- **Perché:**
  - Netherworld è «Oltretomba» negli altri sotto-lotti;
  - `translations.ts:4182` ha Shadow Plane = «Piano delle Ombre».
- **Correzione:** «Oltretomba» se l'inglese dice Netherworld, «Piano delle Ombre» se dice Shadow Plane.

## Comandi eseguiti
Leggono soltanto:
- `gh pr view 546`, `git log`;
- `node r535/chkLot.cjs <repo> 284c80024 3a [--sample 25]`;
- `nums.cjs`, `itgrep.cjs`, `terms.cjs`, `shared.cjs`, `keptNames.cjs`, `showLot.cjs`;
- `git grep` delle rese.

## Non verificato
- Nessun test eseguito: il delegato riporta guardie e test del manuale verdi.
- Ho letto per intero 25 voci su 192. Le altre le ho controllate con le scansioni.
- Nessuna prova nel browser.
