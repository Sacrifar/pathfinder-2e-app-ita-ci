# Condizioni maiuscole: incantesimi

## Esito
623 parole maiuscolate in `src/data/i18n/spells.it.json` (583 condizioni + 40 atteggiamenti); 110 condizioni lasciate minuscole, più gli usi descrittivi degli atteggiamenti. Branch `claude/condizioni-maiuscole-spells`.

## Revisione della PR (3 basse, corrette con Edit)
- helpful/unfriendly → «Disponibile»/«Scortesi»; Tame: «da Scortese a Indifferente, da Indifferente ad Amichevole».
- Stupefied reso «Stordito» → «Stupefatto»; Concealed reso «Nascosto» → «Occultato».
- «Rotto» maiuscolo dove è la condizione (nuovo test; sul testo precedente il motivo trovava 11 casi) e «Controllato» in Cordyceps Command (non più tra i dubbi).
- Verifiche: `condizioniMaiuscole.spells.test.ts` e `src/i18n` (25 file, 146 test verdi), eslint pulito; guardie non rilanciate (indicazione del coordinatore).

## File e comportamento
- `spells.it.json`: solo maiuscole iniziali (anche «Privo di Sensi», «In Fuga», «Non Individuato»).
- `src/data/i18n/condizioniMaiuscole.spells.test.ts`: lista chiusa delle eccezioni, contata per voce.
- Altri lettori controllati: le descrizioni italiane degli incantesimi (118 file di test verdi).

## Casi dubbi lasciati minuscoli
- «creatura morente» (rTvNWcKNpOnGklGF ×3, KrtyumXXHtUYbFO1).
- «controllato mentalmente» (NeyyAPwa639WjYGG).
- «stordita dal colpo» (9I8mp7RkjeXbkYfx); «la tua forma invisibile» (WPXzPl7YbMEIGWfi).
- Atteggiamenti: 40 maiuscolati (stato o cambio di atteggiamento di una creatura). L'inglese li scrive quasi sempre in minuscolo anche quando sono la condizione, quindi il criterio «maiuscolo o @UUID in inglese» non è stato usato alla lettera. Minuscoli gli usi descrittivi: «azioni ostili», «creature ostili», «PNG amichevole», «area ostile», «in modo amichevole/ostile», «meno ostili», «animali non ostili».

Le altre eccezioni sono senso comune (ferite come lesioni, oggetti invisibili, cose nascoste, verbi): elenco nel test.

## Comandi eseguiti
- Correzione con uno script Node nello scratchpad (deroga dell'utente per questo lotto). Controllo automatico sul commit: stessa lunghezza, `toLowerCase` uguale, 603 caratteri cambiati, tutti iniziali di parola; diff riletto a campione.
- Test nuovo: rosso prima della correzione, verde dopo.
- vitest mirato (118 file, 2516 test): verdi. eslint sul test: pulito.
- Dopo il merge di `dbf0fd75a`: `tsc -b` pulito. `test:guardie`: 2 rossi, solo in `condizioniAccordateScan.test.ts` (la chiave di una voce della baseline conteneva «spaventata» minuscolo); aggiornata quella riga in `src/i18n/condizioni-accordate-baseline.json`. Isolati verdi. Dopo la riga, rilanciati solo quel test e quello nuovo (6 verdi), non le guardie intere.
- Il test degli atteggiamenti è stato aggiunto dopo la correzione: non è stato visto rosso.

## Checklist
1 sì. 2 n.a. (testi solo italiani). 3 sì. 4-7 n.a. 8 n.a. 9 n.a. 10 sì. 11 sì (GLOSSARIO-IT.md). 12 no. 13 n.a. 14 sì. 15 sì. 16 n.a.

## Test visti rossi prima del fix
`condizioniMaiuscole.spells.test.ts` › minuscole solo nella lista delle eccezioni.

## Da ricontrollare nel browser
- Dettaglio di un incantesimo in italiano (es. Sonno): «Privo di Sensi» maiuscolo.

## Non verificato
Nessuna prova nel browser. Le descrizioni inglesi non sono state confrontate voce per voce: la scelta è dal contesto italiano.
