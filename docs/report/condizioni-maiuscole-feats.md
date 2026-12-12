# Condizioni maiuscole nei talenti (2026-12-07)

## Esito
`src/data/i18n/feats.it.json`: 727 nomi di condizione portati all'iniziale maiuscola (402 righe). Il diff cambia solo maiuscole, nessuna dentro `@…[…]`, `[[…]]` o tag HTML.

## Checklist
- [x] Forme di più parole («Privo di Sensi», «Non Individuato», «In Fuga»)
- [x] Segnaposto e HTML invariati (controllo posizione per posizione)
- [x] Nomi dei talenti invariati («Diversivo in Fuga»)
- [x] Casi dubbi lasciati minuscoli ed elencati

## Test visti rossi prima del fix
`src/data/i18n/condizioniMaiuscole.feats.test.ts`: rosso sul file originale, verde dopo. Le eccezioni sono un elenco chiuso e contato (id del talento + parola).

## Casi dubbi lasciati minuscoli
- «nascosto/a/i» di sensazione o di cose (non creature), per esempio dove la condizione non è nominata nell'inglese.
- «prosciugato» riferito a un oggetto prosciugato (due casi).
- «Ingombro di sovraccarico» (BBj6jrdyff7QOgjH, C0Tcelg3BAPhML6J).
- «avversario trattenuto» (2HoDwBAmPIAoKUVF, EN «held»), «afferrato» (niQY3XR2VWp3GWDx, MXCIjS0cnmy3CLvP, EN «grab»; 3tddWriePr7etTOt, EN «grappled»), «preda immobilizzata» (obqFjbH0fciMH5F9, EN «constrained»).
- «è stata afferrata» (PKNL4jyUcSARtjyN), forme in JddrdXv4pfdePsGK («più pietrificato man mano», «forma pietrificata»).
- «condannato» nel senso di sentenziato (Giudizio Severo), «invisibile» e «occultato» di porte o effetti.
- Verbi: «ha confuso o controllato» (XHy9inDi3oGZNd43), «Dopo aver afferrato» (iqUYhZNcixYw0xUW).

## Corretti dopo la revisione
- «Stordito» → «Stupefatto» dove l'inglese dice Stupefied: MMaUL7r99DY7nvds, MSyU208twPGKU16W, 56BMXlQlZtg39SMV.
- «o Sovraccarico» (overburdened, non è la condizione) → «o oltre il limite di Ingombro»: lmAuoHPxzQdaSUmN.
- Maiuscole in 5npovgLMUlvtot2J (Sovraccarico), vcfeHDoaWEZtEcfz (Nascosto).
- jSu9h6UvZtUJ7InD: «indifferente» resta minuscolo (uso descrittivo).
- Confronto una tantum con la partenza (6075f6aa5): in minuscolo il testo è identico, salvo sfavorevole → Scortese, Stupefatto e overburdened. Non è un test permanente: diventerebbe rosso a ogni futura modifica dei testi dei talenti.

## Atteggiamenti
Criterio: il senso (l'inglese li scrive sempre minuscoli). Maiuscoli quando indicano lo stato o il cambio di stato: 39 iniziali. «sfavorevole» (unfriendly) diventa «Scortese» in 11 punti. L'elenco dei 22 talenti è nel test (visto rosso, poi verde).

Restano minuscoli gli usi descrittivi: azioni, effetti, incantesimi e terreni ostili, «soldati non ostili», «residente non ostile», «creatura umanoide intelligente ostile», «legame amichevole», «condizioni sfavorevoli».

## Rotto e secondo controllo
- 21 «rotto/a/i» maiuscoli (condizione Broken). Restano minuscoli «cambiare rotta», «in rotta», lo specchio (Nb8iLgQeuHU73hQM) e le ossa rotte.
- «utile» → «Disponibile» (helpful): pLjvgeqwHrYdg411 (2), 6vwLzzrFfeiR9pm0 (1).
- Coppie Stupefied/Concealed/helpful/unfriendly/Restrained confrontate con l'inglese: nessun altro scambio. «d'aiuto» (cEu8BUS41dlPyPGW) è uso comune.
- `tsc -b` e `npm run test:guardie` (dopo l'unione di dbf0fd75a e queste correzioni): verdi.

## Non coperto
Osservato, Inosservato, Danni Persistenti.

## Comandi
- Test nuovo e 10 test che leggono `feats.it.json`: 174 verdi.
- ESLint sul test: pulito.
- `tsc -b` e `npm run test:guardie`: vedi «Rotto e secondo controllo».

## Da ricontrollare nel browser
Un talento qualsiasi con condizioni in italiano, per esempio Vergata dello Scudo (Prono, Stordito).
