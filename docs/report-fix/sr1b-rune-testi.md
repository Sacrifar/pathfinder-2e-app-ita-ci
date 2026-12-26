# SR1b: correzioni ai testi delle rune del Runefabbro (metri e «Celato»)

Fonte: Impossible Magic, sezione rune (righe ~3640-4130 del .txt). Frasi del manuale parafrasate.

## Punto 1: `src/data/runesmithRunesIt.ts`

| Runa | Correzione | Cosa dice il manuale (parafrasi) |
|---|---|---|
| kojastri | gli 8d4 li subisce la creatura che tiene il portatore inghiottito/afferrato/trattenuto/ingoiato; con un fallimento lo rilascia; «afferrato» al posto di «presa» | chi tiene l'indossatore subisce 8d4, e con un fallimento lo lascia andare |
| jurroz | nemico che ha danneggiato o derubato il portatore nell'ultimo minuto; impreparato fino alla fine del prossimo turno del portatore | vola verso il nemico che l'ha danneggiato o derubato; impreparato fino alla fine del suo turno successivo |
| trolistri | solo i nemici nell'emanazione | ogni nemico nell'emanazione deve superare Volontà |
| rovan | rallentato 1/2 «per 1 round»; con fallimento critico, mentre è trattenuto, anche rallentato 2 (pietrificato se non ne esce entro 3 round) | successo rallentato 1 per 1 round; sotto sfera trattenuto, anche rallentato 2 |
| holtrik | «Alzare uno Scudo» (nome azione di `translations.ts`) | si compie Alzare uno Scudo e il bonus dura fino all'inizio del turno successivo |
| marssyl | limite «prima della fine del prossimo turno di chi impugna l'arma»; dado extra solo sul prossimo Colpo a segno | il prossimo Colpo a segno prima della fine del turno successivo di chi impugna infligge un dado extra |
| oraloq | «non sottile» → «non celato» | incantesimo senza il tratto subtle |
| tutte | distanze da ft a metri (×0,3: 5 ft = 1,5 m, 10 = 3 m, 15 = 4,5 m, 20 = 6 m, 30 = 9 m, 40 = 12 m, 60 = 18 m; +20 ft = +6 m) | n/a |

Extra trovato verificando Rovan: il manuale dice che il portatore diventa immune alle **rune di Rovan** dell'incantatore per 24 ore (non a tutte le tue rune). Corretto in IT («alle tue rune di Rovan») e nel sommario inglese («your Rovan runes»).

## Punto 2: `src/data/runesmithRunes.ts` (sommari inglesi, restano in ft)

Corretti kojastri (a), trolistri (c: «Enemies in a 15-ft emanation»), rovan (d), marssyl (f).

## Punto 3: tratto «Celato»

- `src/utils/traitLabel.ts`: aggiunto `subtle: 'Celato'` a `TRAIT_IT`.
- `src/utils/druidGaps.ts:138`: `reminderIt` «tratto sottile» → «tratto celato».

## Test

- `src/data/runesmithRunesIt.test.ts`: nessuna invocazione IT contiene `/\d\s*ft\b/`; conversioni in metri; oraloq «non celato»; kojastri «afferrato» (senza «presa»); jurroz, trolistri, rovan, holtrik, marssyl.
- `src/utils/traitLabel.test.ts`: `localizeTrait('subtle','it')` = «Celato», in inglese resta `subtle`.
- Risultato: 4 file (runesmithRunesIt, traitLabel, classModalTextsB212, druidGaps), 41 test verdi.

## Da segnalare al coordinatore (fuori dalla mia area)

- `src/data/i18n/feats.it.json:8942` (talento `j4PinERsGdcAnIET`, Mutamento Sottile) usa ancora «tratto sottile»: da portare a «celato» in SR4b o altro lotto sui JSON.
- Il nome IT del talento «Subtle Shift» in `translations.ts:2879` è «Mutamento Sottile» e `translations.ts:3350` «Pugnalata Sottile»: il termine «sottile» come nome di talento non è il tratto; decisione terminologica non mia.

## Da ricontrollare nel browser

- Scheda Runefabbro, modale rune, lingua IT: aprire Kojastri, Jurroz, Trolistri, Rovan, Holtrik, Marssyl, Oraloq e controllare che i testi mostrati siano quelli nuovi, in metri, senza «ft» (1440 e 375 px).
