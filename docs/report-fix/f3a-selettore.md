# F3-A: selettore talenti (FeatBrowser)

Esito: i 3 punti sono implementati e provati con test.

## File
- `src/components/desktop/FeatBrowser.tsx`
- `src/components/desktop/FeatBrowserSourceAndAll.test.tsx` (nuovo)
- `src/i18n/en.ts`, `src/i18n/it.ts` (`feats.kind.all`: "All" / "Tutti")

Nessun CSS toccato: la scheda riusa `type-tab` / `feat-kind-tabs`; la riga fonte è un `div.detail-source` senza stile dedicato.

## Punti
1. **Fonte nel dettaglio**: `div.detail-source` con `browser.source` + `LoadedFeat.source` sotto `detail-meta`; non compare se `source` è vuoto. Test: talento con source → riga presente; senza source → nessuna riga.
2. **Filtro livello**: `availableLevels` ora deriva da `slotFeats` (spostato dopo la sua definizione), senza il vecchio tetto "≤ livello slot" perché lo slot può mostrare talenti di livello alto per pianificare (vincolo di dedica). Test: slot con un talento di livello 1 e uno di livello 3 → opzioni `[1, 3]` (prima 0..5); slot di classe livello 2 → ogni livello offerto è ≤ 2 e ha almeno un talento in lista.
3. **Scheda "Tutti"**: ultima scheda (dopo classe/dedica/archetipo/archetipi di classe), presente solo quando le schede ci sono già (≥ 2 tipi). Non tocca `FeatKind`; `initialKindTab` accetta anche `'all'`. Il contatore è la somma delle altre. Elenca insieme tutti i tipi dello slot; i non selezionabili restano in grigio (`prereq-unmet` / `level-too-high`), apribili, con "Seleziona" disabilitato. Il suggerimento "altre schede" e il salto automatico della ricerca non agiscono sulla scheda Tutti (già contiene tutto). Test: è l'ultima e ha il conteggio somma; elenca insieme un talento di classe e una Dedizione; un talento con prerequisiti non soddisfatti si apre e il pulsante primario è disabilitato.

Interpretazione adottata: "tutti i tipi" = tutti i tipi di scheda dello slot (classe, dedica, archetipo, archetipi di classe), come da analisi ("lista unita delle altre"), NON i talenti di altre categorie (ascendenza, generali), che non sono validi per lo slot.

## Giro 2 (revisione opus)
- File aggiunto: `src/components/desktop/featBrowserLogic.ts` (funzioni pure `nextTabForSearch`, `resolveLevelFilter`, tipo `FeatKindTab`; fuori da FeatBrowser.tsx per poterle provare senza DOM e per non violare `react-refresh/only-export-components`). Nuova prop `initialLevelFilter` di FeatBrowser (solo per aprire il selettore già filtrato; serve ai test).
1. **Salto della ricerca su Tutti**: ora `jumpedForQuery` si assegna anche con la scheda Tutti aperta, quindi il clic a mano su una scheda con 0 risultati non fa più scattare il salto. Test: Tutti + ricerca → nessun salto; poi clic su Classe (0 risultati) → nessun salto; controllo: da Classe con 0 risultati una ricerca nuova salta ancora; svuotare la ricerca azzera la memoria.
2. **levelFilter obsoleto**: il livello scelto vale solo se è ancora tra `availableLevels`, altrimenti conta come "tutti i livelli" (derivato, non effetto). Test: `initialLevelFilter={19}` su uno slot che non lo offre → la lista mostra risultati e il select è su "Tutti i livelli".
3. **"Seleziona" per level-too-high**: disabilitato come per prereq-unmet. Test: talento di livello 5 in slot di livello 1 → riga `level-too-high`, dettaglio aperto, pulsante disabilitato; controllo: talento di livello 1 in slot 5 → abilitato.
4. **Test**: il filtro livello ora prova che, scegliendo ogni livello offerto, la lista non è vuota, contiene solo talenti di quel livello e non è troncata dal limite; il caso "senza fonte" usa un talento fittizio (copia di un reale con `source: ''`, via mock di `getFeatById`) senza uscite anticipate; tolto il `.replace` inutile.
- Verifiche giro 2: 7 file FeatBrowser* = 53 test verdi, `tsc -b` pulito.

## Comandi
- `npx vitest run src/components/desktop/FeatBrowser` → 7 file, 47 test verdi.
- `npx tsc -b` pulito; `npx eslint` sui due file toccati pulito.

## Non verificato
- Nessun controllo nel browser; suite completa non lanciata.
- Il test del dettaglio usa un render statico con effetti eseguiti in sincrono (no DOM nel repo): non copre il click reale.

## Da ricontrollare nel browser (1440 e 375 px)
- Slot talento di classe con più tipi (es. Ladro con dedica): compare la scheda "Tutti" in fondo, con conteggio; i talenti grigi si aprono e "Seleziona" è disabilitato.
- Tab "Tutti" su mobile: la riga delle schede (5 etichette) non va a capo male né viene tagliata.
- Dettaglio di un talento: riga "Fonte: …" sotto tratti/meta, anche su mobile.
- Filtro livello in uno slot di classe di livello 2: solo livelli 1-2 con risultati.
- Ricerca nella scheda Tutti: nessun suggerimento "altre schede".
