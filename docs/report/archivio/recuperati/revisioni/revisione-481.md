# Revisione #481 — evocazioni E01-E03 (claude/evocazioni-e01-e03)

File: `src/data/i18n/creatures-evoc-texts/e01-e03.it.json` (letti come e01/e02/e03; riga = numero voce + 7) e `src/data/effectNamesIt.ts` (2 voci).
Metodo: stessi controlli automatici della #480 su tutte le voci, più lettura a mano a campione (e01 #10, 40, 80, 120, 160; e02 #5, 30, 60, 90, 120, 140; e03 #5, 30, 60, 90, 120, 145) e grep mirati.

## Esito: 0 alte, 0 medie, 1 bassa

Controlli puliti: niente unità imperiali, tiri salvezza sempre «su», nessun residuo inglese, dadi/CD/annotazioni intatti, conversioni in metri corrette (e01 #58 «0,75 km» per mezzo miglio, coerente con 1 miglio = 1,5 km). Enshroud (e02:73 #66) aggiunge CD 16/18 presi correttamente dall'annotazione Foundry `[[/act escape dc=…]]`. Le voci lette sono fedeli e ben rese (es. Vargouille Transformation, Seed Spray, Flash of Insight).

### B1 — condizioni in minuscolo (inglese maiuscolo)
- e01:67 #60 Light Hold «afferrato» (EN Grabbed)
- e02:16 #9 Yank «afferrata o trattenuta» (EN Grabbed/Restrained)

Proposta: «Afferrato», «Afferrata o Trattenuta», come gli altri casi del lotto.

## effectNamesIt.ts
- `'Blood Siphon (Critical Failure)'` → «Sifone di Sangue (Fallimento critico)» e `'Feed'` → «Nutrirsi»: corretti. Ho controllato che l'override `Feed` non catturi altro: nei dati pf2e c'è un solo effetto «Effect: Feed» (bestiary-effects/effect-feed.json); gli altri «Feed …» sono capacità o oggetti, non effetti. Nessun rilievo.

## Altre incoerenze dello stesso tipo delle 5 note
Nessuna nuova nel campione e nei grep. Le 5 già elencate dal report (Drain Life, Retributive Strike, Flytrap Toxin, Kasesh (Stone), bleed) non sono ripetute; collegamento con #480: Drain Life (e06:141) lì ha anche «prosciugato 4» minuscolo.

## Note (non rilievi)
- Minuscola dopo «Successo:» (e01 28, e02 31, e03 27 casi, 1 maiuscola), come i lotti MC approvati; trad-evocati.md:109 dice maiuscola: divergenza della guida, da decidere una volta per tutti i file.

## Non verificato
- Lettura a mano solo a campione (16 voci); il resto coperto dai controlli automatici.
- Niente test né controlli nel browser (revisione in sola lettura).
