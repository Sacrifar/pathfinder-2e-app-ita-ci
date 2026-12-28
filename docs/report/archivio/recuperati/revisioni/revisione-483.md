# Revisione #483 — uniformazioni dei testi (claude/uniformazioni-testi)

HEAD `f2dad3182`, merge-base con `origin/lavoro/migliorie-6` `f476c00dc`; 46 file in `src`. Revisione in sola lettura: `git diff -U0` accoppiato riga per riga con uno script node (922 coppie vecchio/nuovo), `git grep` sullo stato finale, descrizioni inglesi lette dai JSON Foundry con node.

## Esito: 0 alte, 0 medie, 3 basse

## Controlli puliti

- **Spazi persi («lacreatura»).** In nessuna delle 922 coppie una parola nuova è l'unione di due parole vicine della riga vecchia, e nessuna riga cambia solo nel numero di spazi. Sullo stato finale non trovo «Successo: lacreatura», «ilbersaglio», «nessuneffetto», «comeil», «per1» né altre forme incollate dopo gli esiti. I 154 casi sono corretti tutti.
- **Chiavi inglesi intatte.** Nei file `creatures-*` non cambiano mai `name`, `en`, `creatures` né le chiavi di `names`; negli altri JSON nessuna chiave cambia. Nei `.ts` cambiano solo stringhe italiane (`nameIt`, testi IT, commenti); nessun testo inglese toccato. Unica riga tolta: la chiave doppia del Dig-Widget in x03 (resta in e03).
- **Corsivi.** 541 coppie di `<em>` diverse: 363 cambiano solo le maiuscole, 178 sono le rune Striking. Ho controllato nel contesto le parole comuni (Danno, Scudo, Sonno, Silenzio, Oscurità, Luce, Paura, Comando, Messaggio, Vuoto, Massacro, Corruzione, Sigillo, Allarme, Strisciare, Incubo, Ammaliamento, Strazio…), con le descrizioni inglesi dove c'era dubbio: sono tutte nomi di incantesimo (*heal/harm*, *vacuum*, *blight*, *harrowing*, *slither*, *sigil*, *alarm*, *charm*…). Unico caso non incantesimo: `equipment.it.json:7446` «Una runa <em>Incubo</em>» è la runa *nightmare* (il nome dell'oggetto), e la maiuscola va bene lo stesso. Prosa non in corsivo lasciata minuscola (psychic.ts:84 «Quando usi accensione come…»).
- **Esiti minuscoli.** Nessun «Successo:/Fallimento: Il|La|Un|L'…» resta nei JSON italiani; le condizioni restano maiuscole.
- **Engulf/Life Sap/Timberweb/Retributive.** «Inghiottire Fluente» e «Tossina del Timberweb» a 0; «Colpo Retributivo» solo nei test e nella guardia. «Prosciugare la Vita» resta solo per Drain Life (actions:135, creature) come previsto.
- **Danni persistenti.** Le 47 + 10 sostituzioni nei `.ts` letti sono tutte «danni persistenti da <tipo>», nessun numero o tipo cambiato.
- **Guardie.** La regola dei corsivi confronta senza maiuscole con `spells.it.json` e accetta solo la forma esatta; il caso di prova copre minuscolo e maiuscole a metà. «Colpo Retributivo» in `creatureTextGuards.ts` è scritto come `Retributiv[oi]` e non fa scattare la regola di `formeTestiIt` sul modulo. `CAPITAL_AFTER_OUTCOME` guarda solo articoli e parole comuni, quindi le condizioni maiuscole («Fallimento: Nauseata 2») passano. Sui dati attuali non vedo falsi positivi.

## Rilievi (bassi)

### B1 — Striking con «con runa di»: 8 residui, fuori dalla guardia
`src/data/i18n/equipment-combat.it.json` righe 637, 642, 643, 649, 656, 657, 665, 670: «pugnale +1 con runa di colpo potente», «guisarme +2 infuocate con runa di colpo potente superiore», «grande clava +1 con runa di colpo potente», «spade lunghe +2 vitalizzanti con runa di colpo potente superiore», «pugnale +2 con runa di…», «khakkara +1 con runa di…», «punte dello scudo +1 con runa di…». La regola `colpo potente con preposizione` (`\+\d (?:con|di|a|…) (?:la )?(?:runa )?colpo potente`) non li prende per il «di» dopo «runa», né quando tra cifra e «con» c'è un aggettivo («+2 infuocate con runa di»).
**Proposta:** «pugnale +1 colpo potente», «guisarme +2 colpo potente superiore infuocate» (o «+2 infuocate e colpo potente superiore», come le altre forme con più rune); estendere la regola a `\+\d[^.<]{0,30}? (?:con|di|a|del…) (?:la )?(?:runa (?:di )?)?colpo potente`.

### B2 — Engulf reso «avvolto» nello Swallow-Spike
`src/data/i18n/equipment.it.json:9196` (`BKjwg0TEGioiYpz1`, Swallow-Spike) «venendo inghiottito o avvolto» e `:10059` (`ciykvIC4SFFxIfUw`, Swallow-Spike superiore) «venendo avvolto o inghiottito». L'inglese è «being engulfed or swallowed», come in armorRunes.ts dove la PR ha già cambiato «avvolto» in «inglobato».
**Proposta:** «venendo inglobato o inghiottito» in tutte e due.

### B3 — «ingombrato» rimasto in actions
`src/data/i18n/actions.it.json:1105` (Stellar Dance Stance, `…HK0IEDpx`) «Non sei ingombrato né indossi un'armatura media…» (EN «You aren't encumbered»). Il report dice che nei JSON italiani non resta nessun «Ingombrat…»: questo è l'unico. Fuori dalle parti di test e fixture, che non sono testo dell'app.
**Proposta:** «Non sei Sovraccarico né indossi…» (condizione, maiuscola come altrove).

## Note (non rilievi)

- **Maiuscole miste nei nomi d'oggetto in corsivo:** «<em>Guanti Chiodati +3 colpo potente superiore e infuocati superiori</em>», «<em>Mazzafrusto +1 colpo potente e ferente</em>» (prima «del Colpo Potente e Ferente»). È la scelta dichiarata dal report; segnalo solo che i nomi restano metà in Title Case e metà minuscoli.
- **Guardia dei corsivi, rischio futuro:** un corsivo di enfasi che coincide con un nome di incantesimo («<em>luce</em>», «<em>vuoto</em>», «<em>paura</em>») diventerebbe rosso anche se non è l'incantesimo. Oggi nessun caso; se capita, un'eccezione per riga basta.
- **«Colpo Punitivo» per due capacità:** ora rende sia Retributive Strike sia Punishing Strike (decisione dell'utente, già nel report). Le guardie dei nomi doppi sono verdi secondo il report; non l'ho ricontrollato.

## Non verificato

- Test, guardie, `tsc` non lanciati (revisione in sola lettura; il report del delegato dà `test:guardie` verde).
- Nessuna prova nel browser.
- Le 178 rune Striking le ho lette a elenco, non una per una nel contesto della frase.
