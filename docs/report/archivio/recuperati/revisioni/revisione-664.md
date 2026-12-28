# Revisione #664 — Campione: incantesimo di devozione da seconda classe, riserva = incantesimi; «+» dell'Alchimista (BRIEF T)

Branch `claude/fix-qa2-campione`, 1 commit (b01a92e5c) su 97f2b434a. Fonte: `qa-ricontrollo-97f2b434a.md` (KO 2, KO 3, N-2).

## Esito

**Non approvata: 1 bassa (B1). Il Campione va bene; resta un comando dell'Alchimista disattivato senza spiegazione.**

## Rilievi

### B1 (bassa): nella finestra Alchimista anche il menu «aggiungi oggetto» si disattiva senza dire perché

`AlchemistModal.tsx:504-507`: il `<select>` per aggiungere un oggetto giornaliero ha `disabled={alchemySlots.remaining <= 0}`, la stessa condizione del «+». Non ha però il `title`. Il delegato lo ha notato nel suo report («Non verificato») e lo ha lasciato com'era. Il controllo sta accanto al «+», si disattiva per lo stesso motivo e ha lo stesso difetto per cui il QA ha aperto N-2. Il contatore «8 / 8» sopra aiuta a capire, ma non dice che cosa è finito.
- Ricetta: Alchimista 5°, finestra → Oggetti giornalieri, quantità fino a 8/8: il menu «Aggiungi oggetto» è grigio e, passandoci sopra, non mostra nessun messaggio.
- Rimedio: `title={alchemySlots.remaining <= 0 ? t('crafting.dailyLimitReached') : undefined}` sul `<select>`, più una riga nel test `AlchemistModal.dailyHint.dom.test.tsx`.

Il «+» invece va bene: si disattiva per un solo motivo (slot finiti) e ora mostra il messaggio di Creazione in IT ed EN (`crafting.dailyLimitReached`), verificato dal test DOM. Il «−» si ferma a 1 senza messaggio, ma accanto c'è il tasto per togliere l'oggetto: va bene.

## Punto per punto

### Regola (Player Core 2, Champion)
- «Devotion Spells» (~5562): si sceglie **uno** degli incantesimi, Scudi dello Spirito oppure quello della fonte divina della divinità (Imposizione delle Mani se la divinità concede heal, Tocco del Vuoto se concede harm).
- ~5575: «When you gain your first devotion spell, you also gain a focus pool of 1 Focus Point»; ~5604: il massimo è uguale al numero di incantesimi di focalizzazione, al più 3.
- Quindi il punto arriva con l'incantesimo di devozione, non con la classe. Un Campione senza divinità e senza Scudi dello Spirito scelti non ha incantesimi né punti. Mago (Battaglia) + Campione: 1/1, e 2/2 solo quando il Campione ha davvero il suo incantesimo. Il fix segue la regola.

### Riserva (`focusCalculator.ts`)
- `classHasOwnFocusSpell('Champion')` = `getChampionDevotionSpellNames(character).length > 0`. Scudi scelti → 1; divinità con fonte heal o harm → 1 anche senza scelta, con l'incantesimo della fonte come prima (Desecrazione e Iniquità → harm). Nessuna divinità e nessuna scelta → 0.
- Seconda classe: `calculateMaxFocusPoints` passa la proiezione (`secondaryClassModalView`). Sulla proiezione `classViewOf(…, 'Champion')` restituisce la proiezione stessa, e `championDevotionChoice` e `deityId` sono quelli del personaggio. Il punto della seconda classe si somma a quello della prima, con il massimo di 3 invariato. Coperto dal test del piano (Classe Doppia, Scudi → `max` 1) e dal caso Mago + Campione (1 → 2).
- Schede salvate con un Campione senza divinità e senza scelta: al ricalcolo la riserva scende da 1 a 0. In `updateFocusPool` la fonte non esiste nemmeno al 20°, quindi nessun ricordo (`dormantCurrent`) resta in giro. Corretto per la regola; le 5 fixture QA sono rigenerate di conseguenza (−1 nel salvato).
- Nessun altro chiamante: `classGrantsFocusPoints` ha un solo uso, sempre con il personaggio.

### Piano (`featurePlanChoices.ts`)
- La card `champion-devotion` ora dipende da `classFeatSlotOf(character, 'Champion')`. C'è con il Campione prima classe (riga `class`) e seconda classe a Classe Doppia accesa (riga `secondaryClass`); senza la variante non c'è. Senza divinità ha la sola opzione Scudi dello Spirito; con la divinità si aggiungono le opzioni della fonte, come prima. Scegliere dal piano dà l'incantesimo, la lista di focalizzazione e la riserva: c'è il test.
- L'avviso «divinità mancante» sta nella finestra, non nella card del piano. Nel piano la sola opzione Scudi dello Spirito basta a far capire. Il testo dell'avviso, nella finestra, è giusto per la regola: la divinità è obbligatoria, ma solo l'incantesimo della fonte ne dipende.

### Finestra Campione
- La sezione «Incantesimo di devozione» non dipende più da `deity &&`. Senza divinità mostra l'avviso `champion.noDeityWarning` (IT ed EN, con «Scudi dello Spirito» come nel glossario) e il riepilogo della scelta («Non scelto»). Con una divinità l'avviso non c'è. Test DOM nelle due lingue.

### Note (non rilievi)
- Con una divinità senza fonte (`font` assente o `none`) il motore dà Scudi dello Spirito senza scelta, mentre senza divinità serve la scelta. Comportamento di prima e senza effetti pratici: Scudi è l'unica opzione.
- La card del piano resta «Scelta richiesta» anche quando la divinità concede già l'incantesimo della fonte per default. Anche questo è di prima.

## Test

Significativi. Il delegato ha visto rossi prima del fix 3 test del piano e della riserva e il test del «+». Il test DOM della finestra è stato scritto dopo il fix. I test aggiornati cambiavano «Campione = 1 punto senza incantesimo», che era sbagliato secondo il manuale. Ora mettono Scudi dove serve una riserva e aggiungono i casi «senza scelta = 0». Non ha lanciato `test:guardie`; io non ho lanciato test.

## Comandi eseguiti

`git fetch`, `git diff 97f2b434a...origin/claude/fix-qa2-campione`, `git show` di `championDevotion.ts`, `focusCalculator.ts`, `classFeatureOf.ts`, `AlchemistModal.tsx`, `git grep` dei chiamanti; grep e lettura parziale di Player Core 2 (~5562, ~5575, ~5599-5604).

## Da ricontrollare nel browser

- Guerriero + Campione (Giustizia) 5°, Classe Doppia accesa, nessuna divinità: piano → sotto la seconda classe «Incantesimo di devozione», sola opzione «Scudi dello Spirito»; prima della scelta nessuna riserva, dopo linguetta Incantesimi con Scudi dello Spirito e riserva 1/1. 1440 e 375, IT ed EN.
- Finestra Campione (prima e seconda classe) senza divinità: sezione «Incantesimo di devozione» con «Nessuna divinità scelta…» e «Non scelto»; impostata Sarenrae, l'avviso sparisce e compaiono le opzioni della fonte.
- Mago (Scuola di Battaglia) + Campione seconda classe senza divinità: 1/1 con un incantesimo; Scudi dello Spirito dal piano → 2/2 con 2 incantesimi. Da capo, con Sarenrae e senza scelta: 2/2 con Imposizione delle Mani.
- Fixture Q07 (Campione 16° senza divinità): nessuna riserva finché non si sceglie Scudi dello Spirito; scelto → 1/1.
- Alchimista 5°, finestra → Oggetti giornalieri a 8/8: «+» grigio con «Limite raggiunto: non restano slot di Alchimia Avanzata.» (EN «Limit reached: no Advanced Alchemy slots left.»); dopo B1 lo stesso messaggio sul menu «Aggiungi oggetto».
