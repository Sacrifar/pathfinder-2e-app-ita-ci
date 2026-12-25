# Revisione PR #596 — fix QA n258, testi

Branch `claude/fix-qa-n258-testi`, head `c858f87b8`, merge-base `bb842e644` con `lavoro/migliorie-6`.
Revisione in sola lettura del diff. Nessun test lanciato sul PC.

## RIEPILOGO
**0 alte, 1 media, 0 basse.**

## Rilievi

### M1 (media): un test della suite principale resta rosso
- **Dove:** `src/utils/defenseTypeLabel.test.ts:91`.
- **Problema:** il test si aspetta ancora `'Tutti i danni da incantesimi divini e primali'`.
  - La PR cambia `defense.custom.allDamageFromDivineAndPrimalSpells` in `src/i18n/it.ts` (riga 5676) in «… divini e primordiali».
  - Il test legge proprio quel dizionario (`tIt = k => itDict[k] ?? k`), quindi va in rosso.
  - Il test non è tra gli esclusi della suite principale. Il delegato ha lanciato solo i test mirati, e questo non era tra quelli.
- **Correzione:** cambiare l'atteso in `'Tutti i danni da incantesimi divini e primordiali'`.
- **Altri test con le vecchie forme:** ho cercato «primali'», «primale'», «Volume» e «persistent poison» nei `*.test.ts(x)`. Non ce ne sono altri. Le altre righe con «primale» sono solo titoli di `it(...)`, cioè `heritageEffects1ib`, `slugIgnotiResidui`, `spellSources` e `tradizioneDevozione`: non sono attesi e non vanno in rosso.

## Punti richiesti

### 1. Fucile Ragno: corretto
- **`dropSaidPersistentType`** (`pf2eAnnotationParser.ts:330`): toglie « persistent X » dalla fine della formula solo se il testo prima dell'annotazione finisce con «persistent X damage equal to » e il tipo coincide.
- **Si applica solo all'inglese e senza etichetta**, in entrambi i percorsi:
  - nel parser ricco, `processAnnotations`, con il testo intero prima dell'annotazione;
  - in `cleanDamageReferences` del loader, con gli 80 caratteri prima dell'annotazione forniti da `replaceFoundryAnnotation`.
- **Forme coperte dai test** (`weaponDiceAnnotation.test.ts`):
  - con i numeri, «equal to 1d4+2.», e così per le altre rune e per il Major;
  - generica, «equal to (1d4 + 1 per weapon damage die).», sia nel parser sia nella `description` del loader.
  - In italiano il test controlla che «da veleno» non si ripeta.
- **Altri lettori:** il nome «Spider Gun» compare solo nel test di `itemActivations`, che legge la frase «a creature in the webbing», non tocca dalla modifica.

### 2. «Volume» → «Ingombro»: corretto
- **Inglese:** ho letto la `description` inglese di tutti e 10 gli incantesimi. Ognuna dice «Bulk» nel punto corrispondente: Dome of Tranquility, Instant Pottery, Helpful Wood Spirits, Iron Gut, Magnetic Attraction, Sea Surge, Still Life Storage, Rusting Grasp, Magic Mailbox, Ferrous Form.
- **Grammatica:**
  - «3 di Ingombro» segue la forma già usata altrove, per esempio «80 di Ingombro» in t14.
  - «supera 3 di Ingombro» corregge anche il vecchio «supera i 3 Volumi».
  - In Instant Pottery le parti intensificate dicevano già «Ingombro 1/2».
- **Restanti:** gli altri «volume» rimasti nei testi italiani traducono il «volume» inglese (suono, capienza, libri) o «voluminous». Nessuno è «Bulk».

### 3. primale → primordiale: corretto
- **Inglese:** ogni sostituzione corrisponde a «primal», come tratto di tradizione o nella prosa. Ho controllato a campione Wintershot, Satchel of Numberless Seeds e Wandering Pipe, che hanno «primal» nei tratti dell'attivazione. Nei file scritti a mano, il testo inglese accanto dice «primal».
- **Guardia:** `/\bprimal[ei]\b/i` sui JSON di `src/data/i18n`, sulle descrizioni IT scritte a mano e su `it.ts`.
  - Non dà falsi positivi: l'inglese dice «primal», senza vocale finale, e nei testi italiani «primale/i» oggi non resta da nessuna parte.
  - Ho cercato in tutto `src` (esclusi `pf2e` e il blob generato): oltre al test M1, compare solo nei titoli dei test e nel commento di `summonerEidolon.ts:26`, che resta fuori dalla guardia e non è testo per l'utente.
- **Chiavi inglesi:** invariate, comprese le chiavi `defense.custom.*` di `it.ts`.

### 4. Registro dei tiri: corretto, compatibile, Firestore intatto
- **Comportamento:** `renderRollLabel` riceve `resolveNameIt`, usato solo per chi guarda in italiano e solo per le parti `{en, it}` con `it === en`. Il nome viene cercato tra oggetti, poi incantesimi, poi talenti. Se non c'è, resta `part.it` come prima.
- **Dati e Firestore:**
  - Nessun cambiamento ai dati pubblicati: `labelParts` e `label` restano uguali.
  - Il diff non tocca né `services/` né `firestore.rules`, quindi non ci sono campi nuovi che le regole possano rifiutare.
  - I tiri vecchi restano compatibili: senza `labelParts` vale `roll.label`; con le parti, i vecchi tiri ricevono anche loro il nome tradotto.
- **Nome personalizzato:** è pubblicato come `{s}` e non viene toccato (c'è un test).
- **Pugno:** è pubblicato come `{k}` e non viene toccato.
- **Nomi in conflitto tra categorie:** 6 nomi sono sia oggetto sia incantesimo (Bane, Invisibility, Nightmare, Shockwave…). L'italiano coincide in tutti e 6, quindi l'ordine di ricerca non sbaglia.
- **Unico lettore:** `localizedRollLabel` è chiamato solo da `SessionPanel`, cioè dal registro del GM e dei giocatori. Il registro locale del tiratore (`GlobalDiceDisplay`) non cambia, ed è giusto così: il tiratore vede la propria lingua.
- **Effetto collaterale minimo:** parti `{en, it}` uguali che non sono nomi di oggetti, come i nomi degli attacchi dei famigli (`PetAttackRolls`) o le abilità dei mostri, verrebbero tradotte solo se coincidessero esattamente con un nome di oggetto, incantesimo o talento. In quel caso la traduzione sarebbe comunque quella giusta del nome. Non lo conto come rilievo.

## Note
- «Da decidere 3», Dead Vault: lasciato com'è, coerente con la decisione utente del 2026-12-03. Resta una decisione dell'utente, non un rilievo.
- `test:guardie` e il controllo degli orfani delle creature non sono stati lanciati dal delegato. Il test M1 starebbe comunque nella suite principale, non nelle guardie.

## Da ricontrollare nel browser
- Registro (14): GM su 5181 in italiano, giocatore Horatio su 5182 in inglese. Tirare l'attacco con lo Shortbow: il GM legge «Attacco: Arco Corto», il giocatore legge «Attack: Shortbow».
- Fucile Ragno (6): scheda in inglese, Inventario → «Spider Gun» → dettaglio: «they take persistent poison damage equal to 1d4+2.» (con Striking), senza ripetizione. In italiano la frase resta senza «da veleno» doppio.
- Ingombro (8): Sfoglia in italiano → «Magic Mailbox»: «per un totale non superiore a 3 di Ingombro» e «supera 3 di Ingombro».
