# Revisione PR #592 (claude/fix-qa-n257-gm, 16f5c9aad)

Base `c37ae8b16`. Sola lettura: niente test, niente browser. Le misure CSS sono quelle del delegato; io ho letto le regole e le loro precedenze.

## RIEPILOGO
**0 alte, 0 medie, 2 basse.** Una decisione per il coordinatore: righe a 800 px con la barra laterale aperta.

## Basse

### B1 — «Aggiungi alla tabella» dopo un tiro Solo GM: l'avviso c'è solo nel `title`
- `SessionPanel.tsx:804-818` (`MonsterRollChoice`), chiavi `gm.sessionAddToTableHint` / `gm.sessionKeepSecretHint`.
- **Il delegato ha ragione su un punto: non c'è una fuga di dati.**
  - Un tiro «Solo GM» resta in `gmRolls`.
  - «Aggiungi alla tabella» è un gesto esplicito che scrive l'entrata in `session.monsters`, lista pubblica. L'abilità resta riservata (`splitMonsterSkills`).
  - L'informazione «Non Individuato da…» nasce solo dopo, dalle entrate già in tabella (`stealthInfo[e.id]`, `SessionPanel.tsx:622`). Il testo dell'app la dichiara «Solo informativo, la tabella non cambia» (`gm.stealthInfoTitle`).
- **Però il `title` non basta.**
  - Non si vede al tocco, e il GM al tavolo usa spesso un tablet.
  - Proprio nel caso del QA (tiro Solo GM su Furtività) il GM sta scegliendo fra pubblicare e nascondere. È l'unico punto in cui l'informazione serve, e lì non c'è niente a schermo.
- **Al tavolo ci si aspetta altro.** Per le regole (Player Core, Furtività per l'iniziativa) la creatura entra nell'ordine di iniziativa, ma chi non la individua non sa né che c'è né quando agisce. Nell'app oggi le strade sono due, nessuna giusta:
  - «Aggiungi»: la creatura è nel tracciato del GM, ma i giocatori la vedono.
  - «Tieni segreto»: è nascosta, ma non è nemmeno nel tracciato del GM, che deve gestirne il turno a mente.
- **Correzione minima, in questa PR:** quando il tiro è segreto (`isSecret`), sotto i due pulsanti una riga visibile, non un `title`. Per esempio: «Aggiungendola, i giocatori vedranno nome e iniziativa». Per il caso Furtività si può anche dire «anche se è Non Individuata». Si passa `isSecret` a `MonsterRollChoice`, con una chiave nuova in it/en. Niente conferma modale: il gesto resta uno solo.
- **Funzione vera, da proporre a parte (decisione utente):** un'entrata «in tabella, nascosta ai giocatori». Resta nel tracciato e nel turno del GM; il giocatore non la vede, e quando tocca a lei vede «turno del GM». Attenzione: il documento della sessione è leggibile dai giocatori. Per un segreto vero l'entrata andrebbe in un documento solo GM, come `gmRolls`/`rollSecrets`, non solo filtrata a schermo. Quindi tocca anche le regole di Firestore.

### B2 — Tavolo del giocatore da 768 px: i nomi numerati vanno a capo, gli altri hanno l'ellissi
- `gm-session.css:687`: la regola nuova vale per `.gm-combatant-name-base:has(> .gm-combatant-name-copy)`, cioè solo per i nomi con il numero di copia. Ha la stessa specificità (0,4,0) della regola #588 `:684` e viene dopo, quindi la vince.
- Effetto al tavolo del giocatore, da 768 px in su: «Arcidrago della Palude (Incantatore) 1» va su due righe intero, mentre «Arcidrago della Palude (Incantatore)» senza numero, o un PG lungo, resta su una riga con «…». Sotto i 768 px, con lo stesso nome, il numerato non ha limite di righe e l'altro si ferma a 2 (`-webkit-line-clamp: 2`, `:679`).
- Al tracciato del GM non succede: nelle righe chiuse il numero è fratello, non figlio, quindi le regole #588 restano intatte.
- Fix: dare al tavolo del giocatore una classe propria, per esempio `gm-combatant-list--player` quando `!gm`, e applicare lì «nome intero, a capo fra le parole» a tutti i nomi. In alternativa, la regola `:687` senza `:has(...)` limitata al tavolo del giocatore. Così ogni nome segue la stessa regola.

## Punto 1 — CSS (verificato sulle regole)
- **Numero attaccato.** `copyNumberOf` restituisce « 1» con lo spazio davanti. Lo `<span class="gm-combatant-name-copy">` ha `white-space: pre` (`:680`) e sta dentro il nome. Lo spazio preservato non è un punto di a capo, e prima di uno spazio non si va a capo (UAX 14, LB7). Quindi «)» e « 1» restano insieme: il numero non può finire da solo su una riga né staccarsi a destra. Combacia con la misura del delegato a 375 (spazio 0).
- **Riga aperta.** `.gm-combatant-expanded .gm-combatant-main { flex: 1 1 100% }` (`:689`) dà al nome tutta la prima riga. Ha la precedenza sul blocco a 2 righe (`line-clamp: unset`, `white-space: normal`). Dentro il nome resta `overflow-wrap: anywhere` (`:679`): con tutta la riga a disposizione si spezza solo una parola più larga della riga intera, quindi «Arcidrag / o» e «)» da sola non si ripetono. Misure del delegato: nome largo 277 px a 1440/800, 180 px a 375.
- **#588 intatta.** Le righe chiuse del GM non cambiano: il numero è fuori dal nome, e da 768 px restano `display: block; nowrap; ellipsis`. Il blocco a 1 riga con «· Furtività» (`:677`) resta. La riga aperta resta intera. La regola nuova dentro `@container gm-tracker (max-width: 499.98px)` scatta solo sotto i 500 px di tracciato da 768 px in su: con la barra laterale chiusa (QA: 58 px a 1440 e 800) non entra in gioco.
- **«A 800 le righe tornano vicine ai 58 px»: no, e non si può.** Con la barra aperta il tracciato è largo circa 398 px. Nome, PF, CA, condizioni e pulsanti su una riga lasciano al nome 54-57 px: è proprio «Arci… 1», il difetto del QA. Il delegato porta nome e pulsanti sulla prima riga e il resto sotto: righe dei mostri 96-98 px (prima 112-188), PG 86-90 (prima 58 con il nome schiacciato). È il compromesso più ragionevole. **Decisione per il coordinatore:** accettare righe da circa 96 px a 800 con la barra aperta, oppure tornare a 58 px con i nomi tagliati.

## Punto 2 — Creatura segreta
Vedi B1: niente fuga di dati, il `title` non basta, correzione minima proposta, funzione vera da decidere.

## Punto 3 — «Nome (italiano)» precompilato
- Ora è il **valore** del campo (`GMMonsterEditor.tsx:564-577`, `fieldValue`), non il segnaposto. Si modifica e si svuota: dal primo tasto `typedNameItFor` passa il campo al GM, e svuotato resta vuoto.
- **Il salvataggio non scrive il nome precompilato, e va bene così.**
  - `writtenMonsterName` (`sessionNames.ts:50-52`) scrive in sessione `nameIt` se il GM è in italiano e `nameIt` c'è. Altrimenti scrive il nome inglese, che ogni giocatore traduce nella propria lingua.
  - Salvare il valore calcolato farebbe vedere il nome italiano anche ai giocatori in inglese: una regressione.
  - Il GM, dopo Salva e alla riapertura, rivede lo stesso valore, perché viene ricalcolato. Quindi agli occhi di chi usa l'app il nome «resta».
  - Se il GM lo cambia anche solo di una lettera, il valore si salva.
- Casi limite letti: se il nome inglese non ha traduzione, `knownNameIt === monster.name` e il campo resta vuoto. Il campo non si compila per le creature fatte a mano (`isArchiveCopy`). Cambiare il nome inglese ricalcola il precompilato. Nessun difetto.

## Punto 4 — Singolare
`gm.encounter.untrackedOne`: «{count} combattente senza livello del bestiario non è contato.» / «{count} combatant … is not counted.» La scelta `untracked === 1` sta in `GMEncounterDifficulty.tsx:237`, e il test è aggiornato. Corretto, in tutte e due le lingue.

## Da ricontrollare nel browser
1. Tavolo del giocatore `/gm/session` a 375 e a 800: «Arcidrago della Palude (Incantatore) 1» con «1» subito dopo «)», mai su una riga da solo. Confronto con un nome lungo senza numero (B2).
2. GM, riga aperta di «Arcidrago della Palude (Incantatore) 1» a 1440 con la barra aperta, e a 375: nessuna parola spezzata, nessuna «)» da sola.
3. GM a 800 con la barra aperta: nome e pulsanti sulla prima riga; PF, CA e condizioni sotto; pulsanti non spinti in seconda riga (la regola dà al nome `calc(100% - 150px)`). Altezza circa 96 px; con «· Furtività» circa 163 px.
4. GM a 1440 e a 800 con la barra chiusa: righe ancora a 58 px (regole #588).
5. Registro tiri, tiro «Solo GM» su Furtività di una copia: «Aggiungi alla tabella» → il giocatore vede nome e iniziativa (comportamento attuale; dopo B1 compare la riga di avviso).
6. Editor Bestiario, copia dell'archivio in italiano: «Nome (italiano)» compilato. Salva e riapri: c'è ancora. Modificato: resta. Svuotato: resta vuoto. Un giocatore in inglese vede il nome inglese.
7. Difficoltà dell'incontro con un solo combattente a mano: «1 combattente … non è contato».

## Non verificato
- Test, `tsc` e guardie non rilanciati (il delegato riporta test:guardie verde e `tsc -b` pulito).
- Altezze e larghezze in px: sono le misure del delegato, non le ho ripetute.
