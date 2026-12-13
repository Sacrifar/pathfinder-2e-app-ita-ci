# sf2-finalizzatore-it: Finisher = «Finalizzatore» ovunque

## Esito
Fatto. Branch `lavoro/sf2-finalizzatore-it`, niente push. Tutti i nomi e le descrizioni dei talenti dello Spadaccino col tratto finisher usano «Finalizzatore» (decisione del coordinatore; traduzioni non ufficiali).

## Cosa ho cambiato
- `src/data/i18n/feats.it.json`, **12 nomi**: Bleeding = Finalizzatore Sanguinante, Combination = Combinato, Desperate = Disperato, Dual = Doppio, Illimitable = Illimitato, Impaling = Trafiggente, Lethal = Letale, Mobile = Mobile, Stumbling = Barcollante, Stunning = Stordente, Targeting = Mirato, Unbalancing = Sbilanciante (Perfect, Precise, Retreating, Revitalizing erano gia' «Finalizzatore»).
- Stesso file, **8 punti nelle descrizioni** (Illimitable Finisher, Brandishing Draw, Lethal Finisher, Parry and Riposte): «finitore/colpo di grazia» → «finalizzatore».
- Lasciati come espressione generica (killing blow, nessun tratto finisher): Incredible Ferocity («ulteriori colpi di grazia») e Living for the Applause («un colpo di grazia»).
- `src/data/translations.ts`, `actions.it.json`, `classFeatureNamesIt.ts`, `it.ts`: gia' coerenti, nessuna modifica.
- `docs/GLOSSARIO-IT.md`: voce Finisher = Finalizzatore (sezione 6.8).
- Test `src/data/finalizzatoreIt.test.ts` (6): censimento non vuoto (≥14 talenti, ≥2 azioni col tratto), nessun nome IT di talenti/azioni col tratto con «Colpo di Grazia» o «Finitore», nessuna descrizione IT, i 4 nomi del glossario, e i due «colpo di grazia» generici che restano.

## Comandi (3 fork)
`finalizzatoreIt.test.ts` + `src/data/i18n` (incl. nomiDuplicati) + `src/i18n`: 15 file / 96 test verdi; `npx tsc -b` 0 errori; eslint sul test 0 errori. check:delegato: vedi il messaggio al coordinatore.

## Non verificato
- Il test non e' stato visto rosso prima delle modifiche (i dati erano gia' cambiati quando l'ho scritto): la sensibilita' e' per costruzione (regex sui nomi che prima contenevano «Colpo di Grazia»/«Finitore»).
- Non provato nel browser.
- Possibile refuso fuori ambito: `src/i18n/it.ts:3570` ('swashbuckler.useFinisher') ha «finalizatore» (una z sola); non toccato.

## Misure CSS
Nessun CSS toccato.

## Advisor
Nessuna consultazione (lavoro di sola terminologia); dichiarato.

## Lezione nuova / Candidato hook / Candidato strumento
- Lezione nuova: nessuna. Candidato strumento: un controllo generico «un termine del glossario = una sola resa» (Finisher, Subtle, Duskwood…) sui JSON IT.
