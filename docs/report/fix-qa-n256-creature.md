# Fix QA n256: testi creature e parser (R1, fuori lista 6 e 10)

## Esito
Fatto. Branch `claude/fix-qa-n256-creature` da `origin/lavoro/migliorie-6` (dacbb1711).

## File e comportamento
- `trailingAbilityName.ts`: cade anche «Effetto dell'incantesimo: …» in coda; cade un nome del glossario (lista chiusa di 18 nomi italiani) incollato in coda dopo punto, parentesi, «;» o numero, senza punteggiatura finale.
  - Il brief chiedeva i nomi delle capacità della stessa creatura: provato, copre solo 2 casi (Servant, Fanteria Scheletrica), perché i nomi incollati di solito non sono tra le azioni della creatura. Da qui la lista chiusa.
- `creatures-tranche-texts/l01, l28, l48, l56`: tolte le 5 «Effetto: …» in mezzo, solo nel campo `it`; `en` (chiave) invariato.
- `pf2eAnnotationParser.ts`: solo in italiano, cade il paragrafo che contiene soltanto un collegamento al diario (non se è tutto il testo).
- `foundryFormulaText.ts`: solo in italiano, «(5 + floor((@actor.level - 4)/2))d6» → «5d6 (+1d6 ogni 2 livelli oltre il 4°)». Scelta mia al posto della frase proposta nel brief: «5 più metà del livello meno 4» ha la precedenza ambigua. Manuale: Draconic Codex, Essence Overflow, «take 6d6 damage» (talento di 6°) e «At 8th level and every 2 levels thereafter, the damage increases by 1d6».
- Con un livello noto (del personaggio o del talento) la stessa formula dà il numero: `subiscono 6d6` al 6°, 8d6 al 10°.
- Paragrafi con solo un collegamento al diario nei file italiani: 234 (il QA ne nominava quattro).
- Chiavi inglesi: il percorso inglese non è toccato (test in `qaN256Creature.test.ts`; i test degli orfani delle creature sono nella config isolata).
- Altri lettori controllati: `stripTrailingAbilityName` ha un solo chiamante (`GMMonsterStatBlock`).
- Advisor: 1 consultazione; ha portato la misura contro la base, i test sui testi veri e il numero di dadi col livello.
- Misura contro la base su tutto il catalogo: 43 testi diversi (i 42 del QA più Kanya), letti tutti; elenco con prima e dopo in `fix-qa-n256-creature-tagli.md`.
- Protezione: un nome a fine frase seguito da punto resta (anche dopo punto o numero).
## Dopo la revisione 589 (sostituisce quanto sopra su diario e dadi)
- M1: il paragrafo del diario resta se segue un titolo con «:», o se ha un'àncora e nel testo ce n'è più d'uno (le emozioni del Mago Catartico). Sui 234 paragrafi italiani restano solo le 10 emozioni.
- B1: senza livello, Traboccare dell'Essenza dice «6d6 (+1d6 all’8° e poi ogni 2 livelli)». È un caso a sé (unica voce con quella formula): la regola generale dall'8° sarebbe sbagliata per Trick Shot.
- 10 file di test pertinenti: 255 verdi; `tsc -b` ed eslint puliti. `test:guardie` non rilanciato (modifica stretta del parser).

## Comandi eseguiti
- Scansione di tutto il catalogo (28.646 azioni, sonde temporanee poi cancellate).
- 28 file di test pertinenti: 476 verdi; dopo l'ultima modifica al parser rilanciati parser, formule e i due file nuovi: 208 verdi. `tsc -b` ed eslint: puliti.
- Test sui testi veri: `qaN256CreatureReali.test.ts`.
- test:guardie: tutto verde in 329 s.
- Orfani delle creature (config isolata, 3 file): 5 test verdi. I due file `qaN256*`: 28 verdi.

## Checklist
1. Test rosso prima: sì. 2. Due lingue: n.a. (nessuna stringa UI). 3. Nomi inglesi: n.a. 4. Slug/_id: n.a. 5. Livello: n.a. (con il livello del personaggio il numero resta calcolato). 6. Pannello situazionale: n.a. 7. Dati nell'inventario: n.a. 8. Desktop/mobile: sì, solo testo. 9. Doppia applicazione: n.a. 10. Report/codice: sì. 11. Regola dal manuale: sì. 12. Advisor: sì. 13. Estensione: la forma a scaglioni vale per ogni formula identica; il paragrafo del diario per ogni descrizione italiana. 14. Test dell'area: sì. 15. Lettori: `cleanAndParseDescription`, `parsePF2EAnnotations`, loader, `richDescription` (tutti passano da `dropEffectOnlyParagraphs`), `GMMonsterStatBlock`. 16. Collisioni: sì, chiavi invariate.

## Test visti rossi prima del fix
`src/utils/qaN256Creature.test.ts`: 9 rossi con il codice della base (Kanya, i 5 nomi incollati, le 5 «Effetto:», il diario, i dadi). Gli 8 di protezione sono verdi anche prima, per costruzione.

## Da ricontrollare nel browser
- GM, blocco statistiche in italiano: Kanya (Coraggio della Musa finisce con «invece di +1.»), Golem Alchemico (Generare Bomba senza «Effetto: Fiala di Gelo»), Rukh (Velo Inquietante), Picchiatore di Ciottoli e Fanteria Scheletrica (nessun nome in coda).
- Sfoglia talenti, Dedizione del Taumaturgo: non finisce con «Taumaturgo». Oggetti, Scheggia Gelida: nessun nome in coda.
- Sfoglia talenti, Traboccare dell'Essenza: «5d6 (+1d6 ogni 2 livelli oltre il 4°) danni».

## Non verificato
Nessuna prova nel browser; suite completa, gli altri test isolati, audit e build no. La lista dei nomi è chiusa: un nome incollato nuovo e fuori lista resterebbe.
