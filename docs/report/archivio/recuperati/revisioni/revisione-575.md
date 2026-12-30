# Revisione PR #575: fuori lista n252 (incantesimi minuscoli, aiuto PNG, flag dei talenti)

Branch `claude/fuori-lista-n252`, punta `bd8df06bb`, verso `lavoro/migliorie-6` (merge-base `c8fb12827`). `git merge-tree` dà un merge pulito. Revisione in sola lettura, senza test né browser.

**Esito: 0 alte, 0 medie, 4 basse.**

## B1 (bassa): tre minuscole della lista chiusa sono l'incantesimo
`src/data/i18n/equipment.it.json` e `equipmentSpellNamesCase.test.ts:34-40` (`COMMON_NOUNS`).

Ho campionato circa 70 delle 210 voci rimaste: tutte quelle rare, cioè quelle con meno di 5 occorrenze, e 3-4 per ognuna delle frequenti (luce, palla di fuoco, scrutamento, teletrasporto, guarigione, nebbia, oscurità, ragnatela, scudo). Quasi tutte sono davvero nomi comuni:
- il centro della palla di fuoco come area;
- «incantesimo di guarigione/teletrasporto» nel senso di «di quel tipo»;
- «bastone della guarigione», che è il nome di un oggetto;
- «comando» come componente;
- i verbi (rimpicciolire, vedere l'invisibile).

Tre voci invece, confrontate con l'inglese, nominano l'incantesimo:
- **Occhio di Abaddon** (`4LnRc8lZjprPPQ0z`, riga 7881): «subire una suggestione subconscia (potenziata all'8° rango)». L'inglese dice «subconscious suggestion (heightened to 8th level)», cioè l'incantesimo potenziato, che esiste («Suggestione Subconscia», spells.it.json:1503). Correzione: «una <em>Suggestione Subconscia</em> (potenziata all'8° rango)».
- **Cuore della Caverna** (`IA7ySNhJxINR7x2e`, riga 7671): «Si tratta di un muro di pietra, ma il muro è legato…». L'inglese dice «This is a wall of stone, except that…», cioè l'incantesimo con un'eccezione. Correzione: «Si tratta di un <em>Muro di Pietra</em>, ma…». Le altre tre occorrenze, «il muro di pietra viene danneggiato» e simili, sono l'oggetto e possono restare minuscole.
- **Anello dei Desideri Recalcitranti** (`8htAYiRxpAmVn9uK`, riga 7945): «il desiderio non viene lanciato» e «Una volta lanciato il desiderio». In inglese è «the wish isn't cast» / «Once the wish is cast»: per il criterio stesso della PR («cast X» → incantesimo) va *Desiderio*. «ritiene il desiderio sufficientemente disinteressato», «rifiuti il desiderio» e «restituisca il desiderio» sono la richiesta e possono restare minuscole.

Dopo la correzione vanno abbassati i conteggi in `COMMON_NOUNS`: «suggestione» 3→2, «muro di pietra» 4→3, «desiderio» 5→3. La lista chiusa in sé è solida: conta ogni occorrenza e diventa rossa sia sulle nuove sia sulle risolte.

## B2 (bassa): 15 etichette nuove non si vedono mai, e le righe «Da ricontrollare» non sono verificabili
`src/utils/grantedFlagLabel.ts:13-15, 19` e seguenti; `docs/report/fuori-lista-n252.md:35`.

`parseGrantedItems` (`featChoiceParsing.ts:200-207`) salta i GrantItem dinamici il cui ChoiceSet filtra per `item:tag:`. Così FeatBrowser non mostra mai la riga in «Talenti concessi» per questi flag:
- bloodline (Sorcerer Dedication, Crossblooded Evolution), cause, consciousMind, druidicOrder, order;
- elementOne (Kineticist Dedication, Add Element), ikon, implement, innovation, instinct;
- lesson, mystery, patron, swashbucklersStyle, way.

L'ho verificato con uno script sul blob: quei flag finiscono tutti nel ramo «saltato». Le loro etichette (e le chiavi `grantedFlag.*` collegate) sono codice morto. Il test `grantedFlagLabel.test.ts › ogni riferimento dinamico` non le copre, perché scorre proprio `parseGrantedItems`.

La riga «Da ricontrollare» del report cita Sorcerer Dedication («Stirpe Magica») e Kineticist Dedication («Elemento»): nel browser non compare nessuna riga per loro.

Correzione:
- togliere le voci irraggiungibili, oppure lasciarle con un commento «per quando parseGrantedItems le mostrerà»;
- nel report, sostituire gli esempi del browser con talenti che le mostrano davvero: Devout Blessing (Benedizione), Mortal Herald Dedication (Divinità), Scion of Many Planes (Lignaggio), Practiced Reloads (Ricarica del Frombolieri), Verdant Weapon (Arma Verdeante).

## B3 (bassa): la targhetta «Talento» accanto alle etichette nuove
`src/components/desktop/FeatBrowser.tsx:1036` e `src/utils/featChoiceParsing.ts:131`.

`grantedItemType` dà `'feat'` a ogni `{item|…rulesSelections…}`, e FeatBrowser ci mette la targhetta `feats.grantedType.feat` = «Talento». Con le etichette nuove si leggono:
- «Talento · Talento» per il flag `feat` (General Training, Beast Trainer, Pitborn, Molten Wit, Captain Dedication e altri). Questo l'ha introdotto la PR.
- «Retaggio · Talento», «Divinità · Talento», «Arma Verdeante · Talento», «Prima tattica · Talento», «Benedizione · Talento», «Modifica · Talento», «Adepto… · Talento»: un retaggio, una divinità, un'arma, un'azione e dei privilegi etichettati come talento. La targhetta c'era già prima, ma vicino al nome inglese del flag si notava meno.

Correzione:
- non mostrare la targhetta quando l'etichetta coincide con essa;
- in `grantedItemType` (o in `parseGrantedItems`) usare `choices.itemType` del ChoiceSet: `heritage`, `deity`, `weapon` e `action` non sono `feat`. Se l'itemType manca e le scelte sono un array di classfeatures, nessuna targhetta.

## B4 (bassa): due etichette non dicono cosa si ottiene
- `grantedFlagLabel.ts:30`, `it.ts:82`: per `furyInstinct` (Instinct Ability) l'etichetta è «Istinto», ma il talento dà la **capacità** dell'istinto scelto con la Dedica («You gain the instinct ability for the instinct you chose»), non un istinto. Proposta: «Capacità dell'Istinto» (termine nuovo, va approvato). In alternativa, un'etichetta già esistente che renda l'idea.
- `grantedFlagLabel.ts:44`, `it.ts:95`, `en.ts:95`: per `thirdAdept` (Intense Implement) l'etichetta è «Adepto del Terzo Implemento» / «Third Implement Adept». Il talento dà il **beneficio adepto** del terzo implemento, e l'app chiama questi oggetti «Beneficio Adepto (Amuleto)» ecc. (classFeatureNamesIt). La voce accanto `initiateBenefit` dice già «Beneficio Iniziato». Proposta coerente: «Beneficio Adepto» / «Adept Benefit», eventualmente «(terzo implemento)».

## Controllato senza rilievi
- **Glossario:**
  - Stirpe Magica, Retaggio, Lignaggio (tratto `lineage` in traitLabel), Gesta Iniziale e Via corrispondono alle voci esistenti.
  - Mente Cosciente, Beneficio Iniziato, Ikon invariato, Ricarica del Frombolieri (glossario r.108, confermato dall'utente il 2026-11-20) e Causa corrispondono anche loro.
  - «Arma Verdeante» combacia con il nome del talento in translations.ts:3441. Altrove «Verdant» è «Verdeggiante» (oggetti, creature), ma la famiglia di talenti del druido usa «Verdeante» in modo uniforme.
- **«Talento» generico per il flag `feat`:** giusto. Il flag copre talenti generali, di classe, di stirpe e di abilità, quindi un termine più preciso non vale per tutti.
- **Flag col nome del talento** (basicTrickery, multitalented…): il test li esclude esattamente come fa FeatBrowser (`isOwnFlag`).
- **Aiuto PNG nell'editor:**
  - `.gm-fields` è una griglia a 2 colonne. `.gm-panel .gm-npc-field-hint` ha `grid-column: 1 / -1`, quindi resta riga intera a qualsiasi larghezza.
  - La regola sta in `gm-monsters.css` accanto a `.gm-npc-field`, come chiede CSS-MAPPA, e nessuna regola globale su `p` del pannello la batte.
  - Non imposta larghezze, quindi a 375 va a capo senza sforare.
- **Aiuto PNG nel combattente rapido:** usa `.gm-session-hint`, già margin 0 dentro `.gm-add-creature`, sotto la riga dei campi; a 375 aggiunge 2-3 righe al pannello.
- **Accessibilità:** `aria-describedby` punta a id che esistono, il `title` resta, e ogni componente è montato una volta sola, quindi gli id statici non si ripetono. Il testo è una riga visibile, quindi si legge anche al tocco.

## Non verificato
Nessun test eseguito e nessuna misura nel browser a 1440 e 375. Il campione delle minuscole è di circa 70 voci su 210, con tutte le rare comprese.
