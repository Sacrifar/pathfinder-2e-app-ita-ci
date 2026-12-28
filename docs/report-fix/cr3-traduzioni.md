# CR3: traduzioni B415 + B143

Esito: B415 corretto; B143 già risolto nel codice (nessuna modifica necessaria).

## B415: «spargimento» → «schizzo» (tratto splash)

Convenzione dell'app: `traits.splash` / `damage.splash` = «Schizzo» (`src/i18n/it.ts`); nei JSON i18n esistenti si usa già «danni a schizzo» / «danni da schizzo» (173 occorrenze), quindi ho mantenuto la preposizione già presente in ciascuna frase e cambiato solo il sostantivo (maschile singolare, nessun cambio di accordo).

Occorrenze sostituite (9 frasi, 5 file-riga):
- `equipment.it.json` (riga 8202, Sifone d'arma): «danni a spargimento» → «danni a schizzo».
- `feats.it.json` (riga 6044, Bombe fissate, 2×): «danni da spargimento delle bombe» → «danni da schizzo delle bombe».
- `spells.it.json` riga 2715 (3×): «danni contundenti a spargimento» → «… a schizzo»; «quelli a spargimento» → «quelli a schizzo»; «danni a spargimento aumentano» → «danni a schizzo aumentano».
- `spells.it.json` riga 2928: «danni ad area e da spargimento» → «… e da schizzo».
- `spells.it.json` riga 3288: «danni ad area o a spargimento» → «… o da schizzo».

Lasciate volutamente: «spargimento di sangue» (blood-letting, significato corretto) in `equipment.it.json` 6420 (Attivazione—Spargimento di Sangue Empio), `equipment-combat.it.json` 516, `feats.it.json` 9522, `spells.it.json` 3771, deità (`deities/*.it.json`). Nessuna è il tratto splash.

Prova: `grep -ri spargiment src/data/i18n` restituisce solo i casi «… di sangue» elencati sopra. I tre JSON si parsano (`JSON.parse` ok). Test eseguiti: `src/data/i18n`, `src/i18n`, `src/components/browse`, `necromanteTerminology.it.test.ts`: 10 file, 76 test verdi.

Nota: in Italiano il testo è non ufficiale; nessuna terminologia nuova introdotta.

## B143: liste /browse ordinate per nome inglese

Già risolto prima di questo lotto (commit 32a8c769): `ContentBrowser` ordina il risultato filtrato con `sortByDisplayName(items, language)` (nome italiano quando lingua it e `nameIt` presente, altrimenti inglese; `localeCompare` con locale `it`/`en`), riga 268. Gli `.sort((a, b) => a.name.localeCompare(b.name))` dentro `build()` (righe 96-206) sono solo un pre-ordinamento che viene sempre riordinato a render: non influiscono sull'ordine mostrato. Il test esiste già: `ContentBrowser.test.ts`, «ordinamento per nome mostrato» (it: `Beta`(Alfa), `Gamma`, `Alpha`(Zeta); en: Alpha, Beta, Gamma).
Non ho cambiato codice. L'esempio del brief (Fireball/Palla di Fuoco vs Shield/Scudo) non distingue i due ordini (stesso ordine in en e it): il test esistente è più discriminante, quindi non ne ho aggiunto un altro.
Decisione per il coordinatore: B143 in `docs/BUG-REGISTRO.md` va portato a «corretto» (stato «aperto» obsoleto). Seguito minore opzionale: togliere i `.sort(...localeCompare)` ridondanti in `build()` (nessun effetto visibile).

## Verifiche
- Test mirati: vedi sopra, verdi.
- `npx tsc -b`: 0 errori. `npx eslint src/components/browse/ContentBrowser.tsx`: 0 errori (6 warning preesistenti react-refresh). `npm run check:delegato -- --shared --allow …`: ESITO VERDE.
- Suite completa non lanciata (compito del coordinatore).

## Da ricontrollare nel browser
- /browse/spells (lingua it): cercare «Exploding Earth» (id `v89KwyaBd6g5rWVS`, nome italiano dall'app) e leggere che il testo parli di «danni contundenti a schizzo» e non «spargimento».
- /browse/feats (lingua it): talento «Bombe Fissate» (KCwXj3y7Nm4e3NbI): «danni da schizzo delle bombe».
- /browse/equipment (lingua it): «Sifone d'Arma»: «danni a schizzo».
- /browse/spells, /browse/feats (lingua it): l'elenco è in ordine alfabetico per nome italiano (es. nomi italiani che iniziano per lettera diversa dall'inglese compaiono nella posizione italiana).
