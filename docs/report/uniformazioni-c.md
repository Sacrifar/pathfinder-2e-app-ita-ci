# Uniformazioni C: runa Colpo Potente e nomi di incantesimo in corsivo

Branch `claude/uniformazioni-c`, da `origin/lavoro/migliorie-6` (2fed70c4d). Solo testi italiani e la guardia `src/i18n/formeTestiIt.test.ts`. Le chiavi hash delle creature non cambiano. `foundryCreatureToGMMonster` e il risolutore degli incantesimi non sono toccati.

## Numeri prima / dopo

| Punto | Prima | Dopo | Note |
|---|---|---|---|
| 1. Runa Striking con la preposizione (regola nuova della guardia) | 61 | 0 | 44 in equipment-combat.it.json, 13 in equipment.it.json, 2 in feats.it.json, 1 in it.ts, 1 in creatures-summon.json (fuori dalla guardia, corretta lo stesso) |
| 1. Regola vecchia «+N con/di/a colpo potente» | 0 | 0 | era già a zero dai lotti precedenti |
| 2. Corsivi minuscoli (`<em>` esatto) | 0 | 0 | già portati a zero dal lotto «uniformazioni testi» (914 → 0, commento della guardia) |
| 2. Corsivi fuori dalla vecchia guardia (`<i>`, spazio interno, etichetta @UUID) | 2 | 0 | `<em>vedere l'invisibile </em>` (feats), `{ oggetto illusorio}` (wizard.ts) |

**Perché i numeri del brief sono più alti (~200 e ~900).** Il punto 2 era già fatto: la guardia diceva «prima del passaggio erano 914 corsivi minuscoli» e il controllo `<em>` era già a `toEqual([])`, senza cricchetto da abbassare. Ho controllato anche i 1542 corsivi minuscoli distinti (3137 in tutto): sono nomi di oggetti («forgia dell'essenza», «pietra dell'eone»…). Nessuno è un incantesimo scritto in un altro modo, per esempio con il rango dentro il corsivo.

Per il punto 1, la regola vecchia vedeva solo «+N con colpo potente». Le forme rimaste avevano la cifra dopo: «pugnale a colpo potente +1», «Spada Lunga del Colpo Potente +1». Il conteggio largo del primo censimento (108) includeva anche i discorsi sulla runa («una runa di colpo potente»), che sono legittimi.

## Punto 1: forma scelta

«<arma> [aggettivi] +N colpo potente [superiore/maggiore] [altre rune]». La cifra va prima di «colpo potente», la preposizione si toglie, la maiuscola resta quella del testo:
- «pugnale a colpo potente +1» → «pugnale +1 colpo potente»
- «Spada Lunga del Colpo Potente +1» → «Spada Lunga +1 Colpo Potente»
- «arma di colpo potente superiore +2» → «arma +2 colpo potente superiore» (4 volte, replace_all)
- «Dardo del Colpo Potente del Ritorno +1» → «Dardo +1 Colpo Potente del Ritorno»
- «Rasoio da Guerra del Colpo Potente Superiore Affilato della Mutevolezza Ferente +3» → «Rasoio da Guerra +3 Colpo Potente Superiore Affilato della Mutevolezza Ferente»
- Incudine d'Argento di Torag: «martello meteorico d'argento +3 {Sacro} {Infuocato Superiore} con colpo potente superiore» → «martello meteorico d'argento +3 colpo potente superiore {Sacro} {Infuocato Superiore}»

**Casi senza cifra.**
- feats.it.json: «massimo 4d8 per un'*arma di colpo potente maggiore*» → «per un'arma con una *runa di colpo potente maggiore*». Si parla della runa e non c'è il bonus dell'arma, quindi uso la forma della runa.
- feats.it.json: «le fasce da lotta del colpo potente (handwraps of mighty blows)» → «le fasciature dei colpi potenti». È l'oggetto Handwraps of Mighty Blows, con il nome del dizionario.
- it.ts `weapons.handwrapsRunes`: «Rune delle fasce del colpo potente» → «Rune delle fasciature dei colpi potenti». Stesso oggetto, nome del dizionario.
- creatures-summon.json, valore di «Holy Striking Spear»: «Lancia Sacra del Colpo Potente» → «Lancia Sacra Colpo Potente». Cambia solo il valore, la chiave inglese resta.

**Non toccati, perché giusti.**
- Tutti i discorsi sulla runa: «una runa di colpo potente», «le rune di colpo potente», «gli effetti di una runa di Colpo Potente».
- Il nome dell'oggetto «Fasciature dei Colpi Potenti», anche con la runa: «fasciature dei colpi potenti +1 colpo potente».

## Punto 2

- feats.it.json: `<em>vedere l'invisibile </em>non` → `<em>Vedere l'Invisibile</em> non`. Maiuscole dal dizionario, spazio fuori dal corsivo.
- wizard.ts, curriculum della Scuola delle Ombre: `@UUID[...Illusory Object]{ oggetto illusorio}` → `@UUID[...Illusory Object]`. Tolgo l'etichetta come nelle voci vicine, così il link mostra il nome tradotto del dizionario («Oggetto Illusorio»).

## Guardia (formeTestiIt.test.ts)

- Regola nuova «preposizione davanti a colpo potente»: `(?<!\brun[ae] )\b(?:con|col|di|a|del|della|dei|delle|da) (?:la |una )?colpo potente\b` (i, u).
  - Lascia liberi «runa/rune di/del colpo potente» e le Fasciature dei Colpi Potenti, che sono al plurale.
  - La regola vecchia resta, per «+1 con runa di colpo potente».
  - Le frasi di prova: 4 forme sbagliate nuove (7 colpi della regola nuova) e 10 forme giuste nuove (discorsi sulla runa, fasciature, ordine corretto).
- Test dei corsivi esteso:
  - legge anche `<i>` e le etichette dei link agli incantesimi `@UUID[...spells...]{...}`;
  - confronta il testo senza spazi esterni, così uno spazio dentro il corsivo («`<em>Guarigione </em>`») è rosso;
  - la frase di prova ha 5 casi rossi e 4 verdi, tra cui un'etichetta di equipaggiamento che deve restare libera.

## Ricette per il browser (Da ricontrollare nel browser)

1. Scheda in italiano → Inventario → Aggiungi oggetto → cerca «Spaccacielo» (Skysunder) e poi «Retribuzione» (Retribution). Per Spaccacielo si legge «Questo *Pugnale del Clan +1 Colpo Potente* reca…», con la cifra prima di «colpo potente» e senza «del Colpo Potente +1». Per Retribuzione: «Rasoio da Guerra +3 Colpo Potente Superiore Affilato della Mutevolezza Ferente».
2. Inventario → cerca l'oggetto che nella descrizione nomina «L'Incudine d'Argento di Torag». Si legge «martello meteorico d'argento +3 colpo potente superiore Sacro Infuocato Superiore» (i due link restano link).
3. Scheda di un mago della Scuola delle Ombre (Curriculum, 1°). Il link si legge «Oggetto Illusorio», senza spazio iniziale e con la maiuscola.
4. Talenti → il talento con «Vedere l'Invisibile» in corsivo (feats.it.json, chiave della riga 6402). Si legge «come *Vedere l'Invisibile* non ti rivelano»: maiuscole, spazio dopo il corsivo.
5. Scheda con le Fasciature dei Colpi Potenti investite → Armi → tooltip/aria-label dell'icona delle rune delle fasciature. Si legge «Rune delle fasciature dei colpi potenti».
6. GM → evocazioni → la creatura con la «Holy Striking Spear». Il nome dell'arma è «Lancia Sacra Colpo Potente».

## Comandi

- `npx vitest --run src/i18n/formeTestiIt.test.ts --poolOptions.forks.maxForks=2`: prima delle correzioni 3 rossi, cioè 59 nei JSON, 1 in it.ts e 2 corsivi; la frase di prova era verde.
- `npx vitest --run src/i18n/formeTestiIt.test.ts src/i18n/glossarioVietati.test.ts src/data/i18n/nomiOggettiInDescrizione.test.ts src/data/i18n/nomiDuplicati.test.ts src/data/runeGradeNamesIt.test.ts --poolOptions.forks.maxForks=2`: 5 file, 68 test verdi.
- `npm run test:guardie -- --skip-audit`: tutto verde in 260 s, lanciato quando sul PC non girava nessun altro vitest.
- Script di sola lettura nello scratchpad per il censimento (scan-c*.py). I file del repo li ho cambiati solo con Edit, con replace_all dove la stringa era identica. Dopo le modifiche, i quattro JSON toccati si leggono ancora con `json.load`.

## Revisione #526 (1 media, 2 basse)

**M1: cifra dopo «colpo potente».** 38 casi, ora 0.

Distribuzione:
- equipment-combat.it.json: 32
- equipment.it.json: 2
- spells.it.json: 3, l'incantesimo delle rune temporanee
- creatures-mc-texts/t08.it.json: 1, Infuse Staff dello shoki

C'erano anche 3 nomi con l'ordine confuso:
- equipment-combat 947, falcetto;
- equipment-combat 1056, Fucile Rowan;
- equipment 6724, lunga lancia.

Ordine usato: «<arma con materiale> +N colpo potente [grado] <altre rune>», per esempio:
- «klar +1 colpo potente ferente»
- «bastone di ferro freddo di grado standard +2 colpo potente superiore sacro»
- «spadone +4 colpo potente maggiore empio colpo rapido»
- «falcetto +3 colpo potente superiore tagliente tonante superiore»
- «lunga lancia +2 colpo potente superiore gelida superiore»
- incantesimo: «L'arma diventa *+2 colpo potente superiore*»

Le 61 forme del primo giro restano come sono. In quelle gli aggettivi stavano già prima della cifra («Mazza Leggera Tonante +1 Colpo Potente»).

Guardia: regola nuova «cifra dopo colpo potente», `colpo potente(?: superiore| maggiore)?(?:<\/em>)?\s*\+\d` (giu). Prima delle correzioni trovava solo questi 38 casi, ora 0. Le frasi di prova contano 5 colpi.

**B1.** In equipment.it.json (Spiritsight Crossbow) «balestra +1 colpo potente dello spirito fantasma» → «… tocco spettrale». Nella stessa riga 54 di championBlessingSystem.ts anche «tocco fantasma» → «tocco spettrale».

**B2.** Handwraps of Mighty Blows = «fasciature dei colpi potenti» ovunque:
- feats.it.json: «fasce da mano dei colpi potenti»;
- championBlessingSystem.ts:54: «fasce dei colpi possenti»;
- qaFixturesC.ts:55: «Fasce dei Colpi Potenti»;
- in più, in equipment.it.json: «fasce dei colpi possenti +1 colpo potente», «bende da pugno di colpi possenti» e «guanti da pugno dei colpi possenti».

**Tocco spettrale (richiesta del coordinatore dopo #526).** Ghost Touch = «Tocco Spettrale» (glossario, riga 353); in prosa «tocco spettrale».

- Correzioni: 27 «tocco fantasma» e 3 «tocco fantasmatico», 30 in tutto, ora 0.
- Distribuzione:
  - feats.it.json: 10
  - equipment.it.json: 6, di cui 3 «fantasmatico»
  - equipment-combat.it.json: 4
  - spells.it.json: 3
  - it.ts: 2
  - classSpecializationDescriptionsIt.ts: 2
  - classSpecializations.ts: 1
  - eidolonTemplates.ts: 1
  - titolo di un test in mindSmithRunes.test.ts: 1
  - championBlessingSystem.ts: 1, già fatto nel giro di #526
- equipment-combat 931: «bastone tocco fantasma +2 colpo potente» → «bastone +2 colpo potente tocco spettrale», nell'ordine di M1.
- Nessuna modifica, perché dicevano già «tocco spettrale»: creatures-evoc-texts e08-e10, l04, l18, l45 (riga 39 della #525 intatta), l57, summoner.ts e PetsPanelCompanionFeats.test.tsx.
- Resta «"Phantom Touch": "Tocco Fantasma"» in lotto-1: è un'altra capacità, non la runa.
- Regola nuova «tocco fantasma» nella guardia: `\b(?!Tocco Fantasma\b)[Tt]occo [Ff]antasm\p{L}*` (gu). Esclude solo il nome «Tocco Fantasma» della capacità Phantom Touch. Le frasi di prova contano 3 rossi e 3 verdi.

Distanze in ft: classSpecializationDescriptionsIt.ts e classFeatureDescriptionsIt/*.ts contengono 273 misure in ft, per esempio «più di 60 ft» (Animist/Shaman). Le lascio come sono, perché non è un difetto. Tutti i lettori le passano da `convertFeetInItalianText` (formatDistance.ts) prima di mostrarle:
- classSpecializations.ts:195
- embedResolver.ts:135
- wizardArcaneSchool.ts:164
- wizardArcaneThesis.ts:176
- classFeatureDescriptionsIt/index.ts:78

Nell'app si legge quindi «più di 18 m». Riscriverle a mano nel sorgente renderebbe i file incoerenti con la convenzione «ft nel sorgente, metri a schermo».

Ricetta da browser in più: Inventario → «Balestra Vedispiriti» (Spiritsight Crossbow). Si legge «*balestra +1 colpo potente tocco spettrale*».

## Non verificato

- Le righe «Da ricontrollare nel browser» qui sopra.
- La guardia non legge `creatures-summon.json`, `creatures-summon-abilities.json` e `creatures-original.json`, perché non finiscono in `.it.json`. Il caso trovato lì l'ho corretto a mano, ma i file non sono sotto guardia: lo propongo come seguito.
- Seguiti fuori lotto, perché non riguardano la runa:
  - feats.it.json «fasce da mano dei colpi potenti» → «fasciature dei colpi potenti»;
  - `qaFixturesC.ts` «Fasce dei Colpi Potenti» (fixture);
  - il dizionario UI usa «Runa colpo potente» (`weapons.strikingRune`, senza «di»), mentre i testi dicono «runa di colpo potente». È una scelta da confermare, la guardia del glossario accetta entrambe.
