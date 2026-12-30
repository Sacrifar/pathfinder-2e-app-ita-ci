# Fix: descrizioni degli alleati sotto la guardia del glossario

## Esito

- La mappa `ALLY_BUFF_DESCRIPTIONS_IT` è ora nella scansione di `glossarioVietati.test.ts`. Non è emerso nessun termine vietato.
- Vantaggio del Cacciatore condiviso (4 voci, un testo comune): «per Seguire Tracce la preda» → «per Seguire Tracce della preda».

## File cambiati

- `src/i18n/glossarioVietati.test.ts`: raccolta `allyBuffStrings()` aggiunta alla scansione, con il controllo che non sia vuota.
- `src/data/allyBuffDescriptionsIt.ts`: il testo del Vantaggio del Cacciatore.
- `src/data/allyBuffDescriptionsIt.test.ts`: caso sul testo delle 4 voci.

## Comandi

- Caso nuovo: rosso prima della correzione, poi verde.
- Guardia del glossario: con «Negromante» inserito a mano nella mappa 1 rosso su 69; tolto, verde.
- Vitest su `glossarioVietati` e `allyBuffDescriptionsIt`: 73 test verdi. `npx tsc -b` 0; `eslint` sui tre file pulito.

## Cosa NON è verificato

Suite completa, audit, test:guardie, build (CI).

## Da ricontrollare nel browser (1440 e 375, serve la sessione con login)

GM 5181, giocatore 5182. A = Ranger che condivide il Vantaggio del Cacciatore; B riceve. Scheda di B, «Effetti situazionali», «Dagli alleati»: aprire «Descrizione» sull'offerta. Atteso in IT: «…e a Sopravvivenza per Seguire Tracce della preda, e ignori la penalità…». In EN il testo è invariato.

## Visto di passaggio

Niente.

## Decisioni

- «Seguire Tracce», non «Seguire le Tracce»: è il nome dell'azione in `translations.ts`, e il glossario per Track dice «mai Seguire le Tracce».
