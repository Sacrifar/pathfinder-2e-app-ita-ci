# SR12 — B271, residui LOW dell'interfaccia

Branch: quello del worktree `busy-fermi-a8fcf6` (base `lavoro/seguiti-registro`). Il punto «slot-occupante» NON è incluso (va con i prerequisiti).

## 1. Nav in basso a 360 px: «Personaggi» troncato — CORRETTO

- Causa (misure del QA R5-F2): a 360 px la barra ha `padding: 0 var(--space-2)` (8+8) e ogni voce `padding: 2px` laterale: restano ~53 px di contenuto per un'etichetta di 58 px (IT) / 56 px (EN), tagliata dall'`text-overflow: ellipsis`.
- Correzione, solo CSS, senza `!important`, in due blocchi `@media (max-width: 380px)` (360 incluso, 390 escluso):
  - `src/styles/layout.css` (dopo il blocco mobile `.mobile-nav`, stesso file che definisce `.mobile-nav`): `padding-left/right: 0` sulla barra → ogni voce ha 60 px.
  - `src/styles/components.css` (accanto a `.mobile-nav-item`, dove c'era già il blocco `max-width: 420px`): `padding-left/right: 0` e `letter-spacing: -0.02em` sulla voce → contenuto 60 px contro ~56 px di testo («Personaggi») e ~54 («Characters»).
- Perché lì: `.mobile-nav` vive in `layout.css`, `.mobile-nav-item` in `components.css` (CSS-MAPPA, tabella sez. 1); selettori a classe singola come le regole esistenti, il blocco nuovo viene dopo e a parità di specificità vince.
- Non provato nel browser (brief: niente browser).

## 2. Filtro livello del selettore talenti con voci a 0 — CORRETTO

- Componente: `src/components/desktop/FeatBrowser.tsx`. Causa: `availableLevels` si calcolava su tutti i talenti dello slot, ma la lista mostra una tab per volta (base / dedizioni / archetipo / archetipo di classe). Guerriero L8: i livelli 3, 5, 7 li hanno solo talenti di archetipo, quindi nella tab «base» davano lista vuota.
- Scelta: **nascondere** le voci senza risultati (come già faceva il filtro per la categoria dello slot, e come i livelli oltre lo slot): i livelli offerti sono quelli della tab aperta (su «Tutti» e senza tab, tutti). Un livello scelto che la nuova tab non offre torna a «tutti i livelli» (`resolveLevelFilter`, già esistente). Non si considerano ricerca/«Nascondi non disponibili» per evitare che il menu cambi a ogni tasto.
- Codice: nuova funzione pura `offeredLevels` in `featBrowserLogic.ts`; `availableLevels`/`levelFilter` spostati in `FeatBrowser.tsx` dopo il calcolo di `activeKind`.
- Prova: `src/components/desktop/featBrowserLogic.test.ts` (4 test). Ingresso: talenti base ai livelli 1,2,4,6,8 + dedizione 2 + archetipo 3,5,7; con tab `base` il risultato è `[1,2,4,6,8]` (3/5/7 assenti), con `archetype` `[3,5,7]`, con `all`/nessuna tab 1–8; un livello 3 scelto con la tab base torna `null`. `FeatBrowserSourceAndAll.test.tsx` (incl. «level filter») resta verde.

## 3. Apertura a freddo ~450 ms — SOLO ANALISI (nessun codice)

Misura in un test usa-e-getta (poi cancellato, Node/vitest, non il browser): `getFeats()` 1ª chiamata 1765 ms (poi 0 ms), `characterAtLevel` ~0 ms, `checkPrerequisites` su 1200 talenti: **691 ms la 1ª tornata, 64–222 ms le successive**. Il costo a freddo non è nel render ma nella prima valutazione dei prerequisiti: `FeatBrowser` valuta l'ordinamento («soddisfatti per primi») chiamando `checkFeatPrereqs` su ogni talento dello slot (centinaia), e `prereqValidator.ts` costruisce al primo uso i suoi indici pigri (`rawIdToSlug`, `featsByPrereqName`, `bySlug`, cache per personaggio) e le funzioni non sono ancora ottimizzate dal JIT. Dalla seconda apertura (stesso personaggio) restano solo cache calde: coerente con 449 → 268 → 175 ms del QA R4-V4.

Proposta (non implementata: `prereqValidator.ts` è escluso dal brief, e il guadagno non è misurabile in un test deterministico): precostruire gli indici di `prereqValidator` in idle (`requestIdleCallback`) all'apertura della scheda, oppure valutare i prerequisiti solo per le righe visibili (`FEAT_LIST_LIMIT`) lasciando l'ordinamento «soddisfatti per primi» a un secondo passaggio. Da decidere col coordinatore; il QA R4-V4 stesso lo classifica LOW (solo 1ª apertura, macchina carica).

## Verifiche
- `npx vitest run src/components/desktop/featBrowserLogic.test.ts src/components/desktop/FeatBrowserSourceAndAll.test.tsx`: 17/17 verdi.
- `npx tsc -b` pulito; `npx eslint` sui file TS toccati pulito.
- Non verificato: aspetto della nav nel browser; suite completa (spetta al coordinatore).

## Da ricontrollare nel browser
- Nav in basso, 360x640, IT ed EN (`/browse/feats`): «Personaggi»/«Characters» interi su una riga, senza ellissi; le altre 5 voci invariate («Sessione remota»/«Pannello GM» possono andare a capo per parole intere).
- Nav in basso, 390x844 e 1440 (a 1440 la barra non c'è, resta la sidebar): nessun cambiamento rispetto a prima.
- Picker talenti, Guerriero L8, slot di classe (desktop 1440 e mobile 375): nella tab «base» il filtro livello non offre 3, 5, 7; passando a «Tutti» riappaiono; con livello 4 scelto e passaggio a una tab che non l'ha, la lista torna a «tutti i livelli».
