# SF2: tab già attiva e slide (difetto F1 del QA SF2-1)

## Esito
Corretto. Toccare la tab già attiva della scheda mobile non rigioca più lo slide di 220 ms né ora né dopo.

## Causa
`chooseTab` ([MobileCharacterSheet.tsx](../../src/components/mobile/MobileCharacterSheet.tsx)) riscriveva `slideDirection.current` (ref letto nel render) anche quando `tab === activeTab`, quindi veniva scritto `'prev'` senza cambio di tab. `setActiveTab` con lo stesso valore non fa ri-renderizzare; al primo ri-render successivo (campo Livello, +) la classe `mobile-slide-prev` compariva sul pannello (o passava da `next` a `prev`) e l'animazione CSS ripartiva.

## Stati limite elencati prima del fix
- Tocco sulla tab attiva (primo render, direzione vuota): era il difetto. Ora la direzione non cambia.
- Tocco sulla tab attiva dopo un cambio vero (direzione `next`): invertiva in `prev` → replay. Ora resta `next` (classe invariata = nessun replay).
- Tasti: `Home` sulla prima tab, `End` sull'ultima, e le frecce con una sola tab visibile (il `%` le fa girare su se stesse) puntano alla tab attiva: stesso difetto, stesso rimedio (passano da `chooseTab`).
- `requestedTab` da modale verso la tab già attiva (Druido «Open the Form tab»): stesso percorso, coperto.
- Cambio tab vero subito dopo un tocco sull'attiva: la direzione si calcola come prima (verificato `next` poi `prev`).
- Swipe: usa `animate=false` e direzione vuota, non toccato; la tab di arrivo è sempre diversa.
- Primo render: nessuna classe di slide (invariato).

## File e comportamento
- [MobileCharacterSheet.tsx](../../src/components/mobile/MobileCharacterSheet.tsx): `if (tab !== activeTab)` davanti all'assegnazione di `slideDirection.current` (+ commento). Il resto di `chooseTab` è invariato di proposito: `rememberTab`, azzeramento dello scroll e `scrollIntoView` della tab attiva continuano a funzionare (toccare la tab attiva riporta in cima al pannello, com'era; se si vuole «non fa assolutamente nulla» è una scelta di prodotto da decidere).
- [MobileCharacterSheet.nav.dom.test.tsx](../../src/components/mobile/MobileCharacterSheet.nav.dom.test.tsx): nuovo `describe('SF2 F1…')`, 4 test DOM (happy-dom): primo render + tocco sull'attiva + digitazione nel Livello; tocco ripetuto sull'attiva dopo cambio vero con ri-render; cambio vero dopo tocco sull'attiva (next poi prev); Home sulla tab attiva e frecce.

## Comandi
- `npx vitest run src/components/mobile/MobileCharacterSheet.nav.dom.test.tsx`: 31/31 verdi.
- Prova di regressione: tolto il fix, 3 dei 4 test nuovi falliscono (`['mobile-slide-prev']` al posto di `[]`/`['mobile-slide-next']`); rimesso il fix tornano verdi. Il quarto (cambio vero) è un controllo di non-regressione.
- `npx vitest run src/components/mobile/`: 61/61 verdi.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2`: vedi sotto.

## Correttivo dopo la revisione (pf2e-reviewer, opus)
Rilievo basso preesistente, corretto (regola «zero rilievi»): quando una tab sparisce o ricompare senza passare da `chooseTab` (ultimo incantesimo tolto → ripiego su Creazione, o ritorno della tab) il pannello nuovo ereditava la direzione dell'ultimo cambio vero e rigiocava lo slide, a volte nel verso sbagliato. Ora un secondo ref `slideTarget` ricorda per quale tab è stata impostata la direzione; nel render, se la tab attiva è un'altra, la direzione si azzera. Test aggiunto (describe «SF2 F1 correttivo»): spells → sparisce → ricompare, nessuno slide; cambio vero dopo: slide `prev`. Resto della revisione: fix completo e senza regressioni, test validi.

## Non verificato
- Nel browser reale (l'animazione CSS non gira in happy-dom: il test controlla la classe, non il movimento). Suite completa, tsc integrato e lint di tutto il progetto: li fa il coordinatore.

## Da ricontrollare nel browser
Mobile 375 px, personaggio con classe: (1) tocca «Creazione» (già attiva), poi scrivi nel campo Livello e premi + : nessuno slide/dissolvenza; (2) vai su «Difesa», tocca ancora «Difesa», poi cambia un valore: nessuno slide; (3) da «Difesa» tocca «Creazione»: slide verso destra come prima; (4) swipe tra tab invariato.

## Misure CSS
Nessun CSS toccato.

## Lezione nuova / Candidato hook / Candidato strumento
- Lezione nuova: docs/lezioni/test-tipi-lint.md — un ref letto nel render e riscritto in un handler senza `setState` che cambia valore non fa ri-renderizzare: il test deve forzare un ri-render (rimontare con `mount` lo stesso personaggio) dopo il tocco, altrimenti passa anche senza fix.
- Candidato hook: nessuno.
- Candidato strumento: nessuno.
