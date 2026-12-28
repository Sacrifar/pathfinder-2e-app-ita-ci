# Revisione #480 — evocazioni E04-E06 (claude/evocazioni-e04-e06)

File: `src/data/i18n/creatures-evoc-texts/e04-e06.it.json` (letti come e04/e05/e06; riga = numero voce + 7).
Metodo: controlli automatici su tutte le voci (dadi, CD, bonus, annotazioni, piedi→metri, libbre→kg, tiri salvezza «su», controbilanciare, terreno difficile maggiore, Seguire Tracce, Fabbro delle Rune, residui inglesi, nomi delle creature contro creatures-summon.json/creatures-original.json) più lettura a mano di una ventina di voci per file (e04 #5, 20, 33, 50, 70, 88, 105, 125; e05 #5, 22, 40, 60, 78, 100, 120; e06 #5, 25, 45, 65, 85, 105, 125, 140) e grep mirati.

## Esito: 0 alte, 0 medie, 4 basse

Controlli puliti: nessuna unità imperiale, nessun «tiro salvezza di» o «salvezza X» senza «su», nessun «Fabbro di Rune», nessun residuo inglese; dadi, CD e annotazioni intatti; tutte le differenze numeriche sono conversioni piedi→metri corrette (Capsize e05:59 CD 25 conforme). Le traduzioni lette a mano sono fedeli e scorrevoli.

### B1 — condizioni con valore in minuscolo (trad-evocati.md §6: «come nell'inglese», es. «Stupefatto 2»)
- e05:91 #84 Bog Rot «maldestro 1»
- e05:99 #92 Crystal Corruption «nauseato 1»
- e05:134 #127 Steal Shadow «infiacchito 4»
- e05:141 #134 Spectral Corruption «stupefatto 2»
- e05:149 #142 Money is Pain «rallentato 1»
- e06:8 #1 Fate Drain «stupefatto 4»
- e06:22 #15 Soul Scream «stupefatta 1»
- e06:74 #67 Hellwasp Venom «maldestro 2»
- e06:101 #94 Consume Death «prosciugata 1», «prosciugato 4»
- e06:116 #109 Snapdrake Pollen «abbagliato 1», «nauseato 1» (qui anche l'inglese è minuscolo: maiuscola comunque, è una condizione con valore)
- e06:126 #119 Arrow of Despair «rallentata 1»
- e06:128 #121 Wasting Curse «prosciugato 5»
- e06:141 #134 Drain Life «prosciugato 4»

Proposta: maiuscola (Maldestro 1, Nauseato 1, Prosciugato 4…).

Stesso tipo, senza valore (inglese maiuscolo, italiano minuscolo; da allineare nello stesso passaggio): e04:13, 16, 19, 20, 44, 69, 107, 126; e05:8, 17, 21, 40, 58, 81, 84, 96, 99, 112, 125, 126, 128, 141; e06:43, 76, 79, 86, 97, 120, 126, 138 (Afferrato, Impreparato, Spaventato, Prono ecc.). Minore: e06:32 #25 «sovraccarica» (inglese minuscolo, va bene così).

### B2 — e06:118 #111 Spray Pollen: «polline di snapdrake»
Il nome della creatura è tradotto altrove («Drake Schioccante»): proposta «polline di drake schioccante», coerente anche con la voce gemella #109.

### B3 — e06:112 #105 Forge Warshard Weapon: «tridente +1 con colpo potente»
Glossario e N5 usano «del Colpo Potente» («Bastone +1 del Colpo Potente»): proposta «tridente +1 del Colpo Potente».

### B4 — e05:107 #100 Sneak Attack: «danni di precisione aggiuntivi»
Glossario: «danni extra di precisione alle creature Impreparate». Proposta: allineare la frase al glossario; stessa resa da controllare in e06:119 #112.

### Minore (facoltativo)
- e06:151 #144 «monaci fantasma»: il nome della creatura è «Fantasma Monaco»; al plurale «fantasmi monaci» sarebbe più coerente.

## Note (non rilievi)
- Dopo «Successo:»/«Fallimento:» il file usa la minuscola (e04 51, e05 35, e06 35 casi), come i lotti MC approvati (t01/t08/t15). trad-evocati.md:109 dice maiuscola: divergenza della guida, non del lotto. Da decidere una volta per tutti i file.
- Le 5 incoerenze note dal report di #481 (Drain Life, Retributive Strike, Flytrap Toxin, Kasesh (Stone), bleed) non sono ripetute qui; Drain Life e06:141 compare in B1 solo per la maiuscola.

## Non verificato
- Lettura a mano solo a campione (circa 23 voci su ~430); il resto coperto dai controlli automatici.
- Niente test né controlli nel browser (revisione in sola lettura).
