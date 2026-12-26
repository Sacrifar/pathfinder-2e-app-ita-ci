# Eldest → «Anziani»

## Esito
Fatto. Branch `claude/fix-eldest-anziani`, PR in bozza #594, base unita fino a `925081faf` (K: i tre Bastoni Fatati dicono «un Anziano»). Revisione #594 B1 (virgola in `l22`) corretta.

## File e comportamento
Il gruppo delle divinità in italiano è «Anziani» (browser delle divinità); i testi italiani non dicono più «Eldest». Regola `eldest-anziani` in `glossario-vietati.json`. Chiavi e testi inglesi invariati.

| File (voce) | Prima → dopo |
|---|---|
| `deityTranslations.ts` (gruppo) | Eldest → Anziani |
| `n1c-02` (gimmerling) | gli Eldest → gli Anziani |
| `n1c-03`, `n5b-04`, `n6c-01` (norne) | gli / altri / degli / agli Eldest → … Anziani; «l'Eldest trina» → «l'Anziana trina» |
| `n2b-04` (ozthoom) | gli / degli Eldest → Anziani |
| `n4a-02` | «dall'Eldest» → «dagli Anziani» (l'inglese è plurale: «by the Eldest») |
| `n4a-03` (corbayrant) | fate chiamate Eldest → Anziani |
| `n5a-02` (ankou, fetch, vilderavn) | gli / degli Eldest → Anziani |
| `n5a-03` (jabberwock, gimmerling, fetch, Nyrissa) | gli / degli / agli altri Eldest → Anziani; «noti come Eldest» → «noti come Anziani» |
| `n5a-03` (Avatar del Re delle Lanterne) | «Eldest del riso, …» → «Anziano del riso, della malizia e della trasformazione»; «all'Eldest capriccioso» → «all'Anziano capriccioso» |
| `creatures-tranche-texts/l22` | uno degli Eldest → uno degli Anziani |
| `equipment-combat` (2 bastoni fatati) | il simbolo di un Eldest → di un Anziano |
| `equipment-combat` (Rovo) | dagli Eldest → dagli Anziani |
| `equipment` (dolcetto modellante) | gli Eldest → gli Anziani |
| `feats` (patto con Ng) | l'Eldest → l'Anziano |

Scelta: per Magdh (femminile, «la Triplice») il singolare è «l'Anziana», accordato alla frase.
«Eldest of the First World» e simili: «gli Anziani del Primo Mondo».

## Comandi eseguiti
- `vitest` (maxForks=2) su glossarioVietati, deityTranslations, seguiti3ItalianResidue, formeTestiIt, scansioneArticoliIt, condizioniAccordateScan: 68/68 verdi.
- `test:guardie`: verde (75 file / 4368 test, 30 saltati; audit 12 / 160; isolata 2 / 7; circa 8 minuti).
- Orfani delle creature (summon, bestiary, descrizioni): 3 file / 5 test verdi.

## Checklist
1 sì. 2 sì (solo testi italiani; l'inglese esisteva). 3 sì. 4 n.a. 5 n.a. 6 n.a. 7 n.a. 8 sì (stessi dati per desktop e mobile). 9 n.a. 10 sì. 11 n.a. (terminologia decisa dall'utente). 12 n.a. (sostituzione di un termine). 13 n.a. 14 sì (grep di «Eldest» nei test: solo un commento, aggiornato). 15 sì (gruppo: `getDeityGroupLabel`, letto da `DeityBrowser`). 16 sì (nessuna chiave cambiata).

## Test visti rossi prima del fix
- `glossarioVietati.test.ts` › nessun termine vietato fuori dalla whitelist (22 voci).
- `deityTranslations.test.ts` › tutti i gruppi hanno la traduzione.

## Da ricontrollare nel browser
- Browser delle divinità in italiano (1440 e 375): il filtro gruppo e la scheda di Ng mostrano «Anziani».

## Non verificato
Browser, `tsc -b`, suite completa.
