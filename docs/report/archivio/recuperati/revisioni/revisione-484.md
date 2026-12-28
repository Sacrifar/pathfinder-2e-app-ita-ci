# Revisione #484 — fix dei testi dal QA n240 (claude/fix-qa-n240-testi)

HEAD `4f1c2779a`, base `59593acde` (`origin/lavoro/migliorie-6`); 28 file. Revisione in sola lettura: le 40 voci di `x04.it.json` lette tutte a fianco dell'inglese, le righe cambiate accoppiate con uno script node (scratchpad `r484/dash.cjs`), `git grep` sullo stato finale.

## Esito: 0 alte, 0 medie, 1 bassa

## Controlli puliti

- **x04, 40 voci.** Sono fedeli e scorrevoli. Dadi, CD, bonus e livelli sono uguali all'inglese. Le distanze sono tutte convertite giuste: 30 ft = 9 m, 5 ft = 1,5 m, 10 ft = 3 m, 20 ft = 6 m, 60 ft = 18 m, 100 ft = 30 m, 1000 ft = 300 m.
  - Tiri salvezza sempre «su» (anche «base su Tempra/Riflessi/Volontà»), minuscola dopo «Successo:» (Ruggito Calamitoso), condizioni maiuscole.
  - Controbilanciare: «prova di controbilanciamento CD 42 (livello 20)».
  - Nessuna prova semplice, nessun incantesimo citato e nessun danno persistente in queste voci.
  - Stritolare e Inglobare hanno la stessa forma degli altri lotti: «tiro salvezza base su Tempra CD N Stritolare» (17 casi) e «Fuggire, Rottura N Inglobare» (10 casi).
  - I nomi degli oggetti di Kanker corrispondono a `equipment.it.json`. Lo stesso vale per i nomi delle capacità (Soffio Scioglianima, Colpo Reattivo, Senso Vitale, Prosciugare la Vita, Progenie del Wight dei Tumuli).
- **Rese approvate.**
  - **Pietra Tonante:** i quattro gradi sono in `equipment.it.json` `names`, e due descrizioni dicono «pietre tonanti». Sullo stato finale nessun «pietra/pietre del tuono» in `src`.
  - **Drain Life:** i 7 rimandi finiscono con «Effetto: Prosciugare la Vita» e nessun testo di creatura dice più «Risucchio Vitale». L'override sta in `effectNamesIt.ts:214`. L'incantesimo resta «Risucchio Vitale» in `spells.it.json`.
  - **To Shreds:** l'override `'To Shreds (AC Penalty)'` combacia con il testo (x04:38, «Effetto: A Brandelli (penalità alla CA)»).
  - **Nomi nuovi:** Impulso Elettrico, oozeshard divino, nodo di oozeshardling scintillante, Caveau della Prosperità e seme dell'apocalisse sono resi come approvato (x04:35, 42, 46, 47, 29). Stanno anche nel glossario.
- **79 trattini.** Lo script ne trova esattamente 79 «-» → «–» e sono tutti numeri negativi:
  - penalità «di –N», anche in metri: «–1,5 m», «–3 m»;
  - «penalità per attacchi multipli di –10 (o –8 …)», «la penalità di circostanza è –3», «Intelligenza di –5».
  - Nessuna sottrazione, intervallo o parola composta.
  - Nelle righe col trattino non cambia nient'altro.
  - Le altre righe cambiate sono i 7 Drain Life, il «;» tolto in x03 e le tre descrizioni Thunderstone.
  - Restano col trattino solo i tre «+9/+4/-1» di e01, dichiarati nel report del delegato.
- **Chiavi.** Le `en` e le chiavi di `names` dei file toccati non cambiano. In x04 le voci rispettano la struttura del lotto.

## Rilievi (bassi)

### B1 — «La Gray Death» maiuscolo in mezzo al testo
`src/data/i18n/creatures-extra-texts/x04.it.json` righe 19, 23, 32, 36 (Tocco Scomposto, Logorare la Vita, Possessione Risentita, Appostato Spettrale). Il testo dice «La Gray Death…» e «della Gray Death», ma l'inglese ha «the gray death», minuscolo come «the oozeshard» e «the ghast». Lo stesso file scrive giustamente «l'oozeshard», «il ghast» e «l'oozeshard divino». Lythazossa, Kanker e «the Scourge» sono maiuscoli anche in inglese, quindi lì va bene.
**Proposta:** «la gray death» (articolo e nome minuscoli; «La gray death» a inizio frase). Fa eccezione la riga 33 (Emorragia dell'Anima), che non nomina la creatura.

## Note (non rilievi)

- **Sanguinamento non persistente (x04:21, 46, Echi Gorumiti).** «1d6/1d8 danni da sanguinamento aggiuntivi» segue l'inglese, che non dice «persistent». Gli altri lotti scrivono «danni persistenti da sanguinamento aggiuntivi» (7 casi), ma lì l'inglese dice «persistent». Va bene fedele. Al tavolo il GM lo tratterà comunque come persistente, perché nelle regole il sanguinamento lo è.
- **Soffio Scioglianima** (x04:34): «fallito il tiro salvezza su Riflessi» con un soffio su Volontà. È fedele al dato, già segnalato dal delegato.
- **Frammenti di Personalità** parla di allineamento: è un testo pre-Remaster tradotto fedele, come dichiarato.
- **Seguito già passato a R1:** il Drain Life dell'eidolon resta «Risucchiare Vita» (`eidolonTemplates.ts:420`).

## Non verificato

- Test, guardie e `tsc` non lanciati. Il delegato dà verdi le guardie mirate e `test:guardie` sul primo commit.
- Nessuna prova nel browser.
- Le chiavi `en` di x04 non le ho confrontate con `collectBestiaryTexts`; il delegato dice di averlo fatto. Soffio Scioglianima e Lythazossa non sono sui manuali .txt.
