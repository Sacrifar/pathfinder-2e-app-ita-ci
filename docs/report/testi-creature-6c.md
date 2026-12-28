# Testi creature, sotto-lotto 6c (PNG, PFS e raccolte simili del lotto 6)

## Esito

Tradotte **258 descrizioni su 258** del sotto-lotto (28.581 parole inglesi; 256 nuove, 2 erano già tradotte altrove) in quattro file nuovi: `creatures-descriptions/n6c-01.it.json` (105), `n6c-02.it.json` (70), `n6c-03.it.json` (68), `n6c-04.it.json` (13). Il **testo di capacità** del sotto-lotto (`creatures-tranche-texts/n6c-01.it.json`: Isqulugia del isqulug languido) è tradotto sulla base della resa già presente per l'isqulug (`n3a`); il nome della capacità resta «Isqulugia». Mancanti: **0**. `creature-text-lots/lotto-6.json`: aggiunta la lettera `"c"` a `chiusi`.

## Come sono state fatte

1. Branch `claude/testi-creature-6c` da `origin/lavoro/migliorie-6`, `npm run generate:pf2e-data`, estrazione con `npx vite-node scripts/extract-creature-lot.mjs -- --lotto 6c`.
2. **Prefill** con `scripts/allinea-creature-lot.mjs --prefill`: le frasi inglesi già rese altrove (i file già uniti) sono state precompilate, così i traduttori hanno ripreso la resa identica (frase per frase) e hanno tradotto solo le frasi nuove.
3. Una traduzione per file affidata a un subagente (sonnet), con il brief unico del sotto-lotto più i termini ricorrenti del manuale, Rough Beast = Bestia Rozza, sunrod = bastoncino luminoso, «Variante del X.» col punto e **una frase italiana per frase inglese** (il titolo breve col punto conta come frase in più, tollerata dalla guardia).
4. Revisione mia dopo l'unione: controllo automatico dei residui (parole inglesi, `piedi/feet/lb`, «di Tempra», energia positiva/negativa, allineamento, «segno di status», «negromante», virgolette ASCII); controllo dei termini ricorrenti (Heaven = Cielo, Great Beyond = Grande Aldilà, Material Plane = Universo, Shadow Plane = Oltretomba, rampage = scorribanda, Dominion of the Black = Dominio del Nero, coven = congrega/congreghe, vermin = parassiti, oozes = melme, famiglie di draghi solo come `dragonKinds`, unità abbreviate); controllo dei nomi di creatura contro le tabelle `creature-names`/`creatures-summon.json` (23 segnalazioni, tutte parole comuni inglesi o rese al plurale: nessun nome sbagliato; «Vampire Mastermind» → «Vampiro Stratega» è proprio la resa in tabella).
5. **Allineamento**: `git merge origin/lavoro/migliorie-6` (2b e 4a già dentro), `npx vite-node scripts/allinea-creature-lot.mjs -- --lotto 6c` (12 voci di 6c riscritte sulle rese già unite) e `-- --verifica`: **0 frasi in conflitto**.

## DA DIRE (inglese → proposta, si procede con la proposta)

| Inglese | Proposta | Note |
|---|---|---|
| imugi, yeongno | imugi, yeongno (invariati) | «Variante dell'imugi» |
| couatl | coatl | come Mix Coatl / Xiuh Coatl nelle tabelle |
| Pangender human nephilim pirate | Pirata nefilim umano pangender | «pangender» in originale |
| yellowjackets | vespe gialle | |
| primal enchanters | ammaliatori primevi | |
| beast gunner ritual | rituale arcadiano del cannoniere bestiale | dalla tabella dei talenti «Cannoniere Bestiale» |
| hellwasp | vespe infernali | dalla tabella |
| haunt (debased-relic) | infestazione | |
| deadly spark / death gaze | scintilla letale / sguardo di morte | nessuna resa ufficiale trovata: da verificare |
| grindylow witch | strega grindylow | |
| tinkers (jinkin) | armeggiatori | |
| cavaliers and knights | cavalieri e cavalieri d'arme | |
| ship's boatswain, or bosun | nostromo | sinonimi: una sola parola |
| weak Shuln | «Shuln debole.» (titolo) | alternativa: «Variante debole dello shuln.» |
| dragonkin | discendenti dei draghi | «Monaci discendenti dei draghi» |
| necrograft | necroinnesto | |
| fleshwarp | carnedeforme | «Guerriero carnedeforme», come «Amalgama di Carnedeformi» |
| sinsludge | melma del peccato | sei melme: superbia luccicante, accidia incrostata, avidità scintillante, lussuria strisciante, ira vorace, gola rancida |
| divine warden | custode divino | |
| Splinter Officer | ufficiale delle schegge | dalla tabella nomi |
| Lord of Rust | Signore della Ruggine | |
| Glyph of the Open Road | Glifo della Strada Aperta | |
| Knights of Lastwall | Cavalieri di Lastwall | |
| scutes (glyptodon) | scudi | |
| forms (lagofir, tane di lepre) | giacigli | |
| rune lords, «Sorshen» | signori delle rune, la signora delle rune Sorshen | |

Nomi lasciati in originale perché senza resa nelle tabelle: pakalchi, ahvothian, pairaka, algea, slurk, draxie, sahkil, shuln, wihsaak, velstrac, isqulug, cu sith, shanrigol, kadlaka, lagofir, roru, tallusian, mirmicette, stelemora, engerra, garrholdion, thoqqua, vargouille, grick, dretch, glabrezu, shemhazian, baatamidar, lusca, loreavor, ioton, ennosite, strigoi, moroi, nosferatu, dero, hyakume, herexen, cythnigot, vloriak, svirfneblin, morlock, boggard, xulgath, dhampir, kayal, d'ziriak, krooth, nilith, peryton, abrikandilu, duergar. Luoghi e divinità in originale (Arcadia, Tian Xia, Sutaki, Edasseril, Thassilon, Azlant, Eurythnia, Fallowdeep, Urgathoa, Zura, Xar-Azmak, Vlorus, Abaddon, Brevoy, Dis…).

## Dubbi

- **Prefill «gelo»**: `demonic-river-drake` («drake di fiamma e del gelo») e le voci di `gruasha` / `pitborn-fire-giant-cavalry` («gigante del gelo») hanno «gelo» che viene dal prefill, cioè dalla resa già in uso (Frost Giant = gigante del gelo nelle tabelle): non è il danno freddo, lasciato.
- **`carvey`** (golem di carne): la frase 2 già unita dice «quando viene ferita… le conferisce» (femminile): per accordarla la frase 1 dice «una creatura di carne». Se si preferisce «golem» si cambia anche il prefill negli altri file.
- **Maschio/femmina** nelle etichette brevi dei PNG: «Strega umana maschio», «Pairaka femmina», «Leshy fungo non binario», «Agente d'argento dell'Aspis halfling femmina», come in `n1c-04` e `n3c-04`.
- **«Melme, muffe e altre gelatine»** (`congealed-magic`, `concentrated-congealed-magic`): la base di questo branch ha ancora «gelatine» (n1a); la correzione «altre melme» è nella #553 (2c). Dopo l'unione della #553 serve un `allinea --tutti` (le due voci di 6c vengono riscritte da sole).
- Refusi nel testo inglese: «Pharoah» (`khisisi-7-8`), «snoutfland» (`sparkles-*`, letto come «snout and»): tradotto il senso.
- Unità: 3 ft → 90 cm, 30 lb → 15 kg, 2 ft → 60 cm (altezze e pesi); nessuna misura per esteso dopo una cifra.

## Comandi eseguiti (con risultato)

- `git merge origin/lavoro/migliorie-6` (2b e 4a già dentro): nessun conflitto.
- `npm run generate:pf2e-data`: invariato.
- `npx vite-node scripts/extract-creature-lot.mjs -- --lotto 6c`: 258 descrizioni, 1 testo di capacità.
- `node scripts/merge-creature-lot.mjs --file n6c-01…04 --from …`: 105+70+68+13 voci, 0 vuote.
- `npx vite-node scripts/allinea-creature-lot.mjs -- --lotto 6c`: 12 voci riscritte; `-- --verifica`: **0 frasi in conflitto**.
- Test pertinenti e `npm run test:guardie -- --skip-audit`: vedi la descrizione della PR.
