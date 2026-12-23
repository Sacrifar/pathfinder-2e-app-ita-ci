# Volo, Lotto 2: impulsi (UI) e velocità situazionali in testata

Brief di Coord-B, 2026-11-17, riserva-b1. Base: `lavoro/k16-3b` (478efddd7). Fonte: `docs/report/analisi-volo-talenti.md` sez. 2, 4-6.

## Esito
Fatto, 3 punti su 3. Commit sul branch del worktree (hash nel messaggio a Coord-B). Nessun push.

## File e comportamento
1. **Caselle Crowned in Tempest's Fury / Furnace Form = spunta del pannello situazionale.**
   - Nuova utility [src/utils/impulseStanceEffects.ts](../../src/utils/impulseStanceEffects.ts): `isImpulseStanceOn` (= `isToggleOn`) e `setImpulseStance` (= `recalculateCharacter(setSituationToggle(...))`) sugli atomi `self:effect:crowned-in-tempests-fury` e `self:effect:furnace-form` (`activeToggles`, quindi la spunta sopravvive al ricarico ed è la stessa del pannello situazionale).
   - [ImpulsePanel.tsx](../../src/components/desktop/ImpulsePanel.tsx): le 4 caselle (card Esplosione e dettaglio, aria e fuoco) sono il nuovo componente esportato `ImpulseStanceCheckbox`; tolti `tempestFury`/`furnaceForm` dallo `useState`; il calcolo del danno dell'Esplosione (+1d12, dado extra) legge `isImpulseStanceOn`. Le altre posture (Ignite the Sun, Rebirth in Living Stone, Alloy Flesh, Consume Power, Living Bonfire) restano locali (fuori dal brief).
   - `ImpulsePanel` ha ora la prop obbligatoria `onCharacterUpdate`; **unica modifica fuori dall'elenco del brief**: [DesktopCharacterLayout.tsx](../../src/components/desktop/DesktopCharacterLayout.tsx) la passa nei 2 punti d'uso (3 righe). Serviva: il pannello non aveva modo di scrivere sul personaggio.
2. **Cyclonic Ascent: bottone «Attiva effetto» / «Disattiva effetto»** sulla card dell'impulso e nel dettaglio (`renderEffectButton`), tabella `IMPULSE_LIBRARY_EFFECTS` in `impulseStanceEffects.ts` (solo Cyclonic Ascent oggi; aggiungere un impulso = una riga). `toggleImpulseLibraryEffect` usa `createActiveEffect`/`activateEffect`/`deactivateEffect` come il pannello effetti e ricalcola; riconosce anche un effetto acceso dal pannello effetti (nessun duplicato). Chiavi i18n nuove `impulse.activateEffect`, `impulse.deactivateEffect`, `impulse.effectHint` in en.ts e it.ts (CRLF mantenuto).
3. **TopBar desktop**: [TopBar.tsx](../../src/components/desktop/TopBar.tsx) mostra in chiaro, dentro il riquadro Velocità, ` · Situazionale: Volo 9 m (Fonte)` (`<small>`, in italiano in metri via `formatDistance`); il riquadro prende la classe già esistente `physical-stat-optional` (si restringe con i puntini come i sensi); il `title` ha ora velocità normali + situazionali. Nessun CSS toccato.

Dipendenza: l'effetto di volo vero (+volo 6 m con la spunta) arriva dalle regole del Lotto 1 (`featSupplementRules.ts`, altro delegato): qui la spunta salvata è quella giusta e viene riletta; non ho toccato quel file.

## Comandi eseguiti
- `git merge lavoro/k16-3b` (ff), `npm install`, `npm run generate:pf2e-data` (worktree nuovo): ok.
- `npx vitest run src/utils/impulseStanceEffects.test.ts src/components/desktop/ImpulsePanel.test.tsx src/components/desktop/TopBarSituationalSpeeds.test.tsx src/utils/impulseEffects.test.ts src/utils/impulseEffectsL3.test.ts`: 5 file, 59 test verdi (17 nuovi: 8 utility, 4 pannello, 5 testata).
- `npx tsc -b`: pulito. `npx eslint` sui 7 file toccati: 0 errori; 1 warning `react-hooks/exhaustive-deps` su `blastAccess` (`useMemo` con `character.feats`) già presente prima, non toccato.
- `npm run check:delegato -- --base lavoro/k16-3b`: ESITO VERDE (residui, stili, i18n, dati, tsc, eslint ok; controllo d'area saltato perché il brief non dava `--allow`; nota «aspetto toccato»: da vedere a 1440 e 375 px).

## Misure CSS
Nessun CSS toccato (il riquadro Velocità riusa `physical-stat-optional`, la `<small>` usa lo stile del browser). Letto `docs/CSS-MAPPA.md`.

## Da ricontrollare nel browser
- **Desktop 1440, Cinetista aria L8 con Cyclonic Ascent**: scheda «Impulsi»: sulla card c'è «Attiva effetto»; il clic accende l'effetto (compare tra gli effetti attivi), la testata mostra «Volo 9 m» e il bottone diventa «Disattiva effetto»; secondo clic lo toglie. Stesso bottone nel dettaglio dell'impulso.
- **Desktop 1440, Cinetista aria L18 con Crowned in Tempest's Fury**: spuntare «Furia della Tempesta» nell'Esplosione: la stessa spunta compare/si accende nel pannello situazionale (quando il Lotto 1 aggiunge la riga) e resta dopo il ricarico della pagina; il danno dell'Esplosione sale di +1d12. Idem Furnace Form (fuoco, +1 dado).
- **Desktop 1440 e ~1280**: testata con una velocità situazionale (es. Arcane Propulsion senza spunta): il riquadro Velocità mostra «· Situazionale: …» e **la barra resta alta 48 px**; con testo lungo si tronca con i puntini senza spingere via i sei punteggi di caratteristica. Controllare anche con volo attivo + situazionale insieme.
- **Mobile 375**: nessuna modifica prevista (la testata desktop non c'è, il mobile ha già «Situazionale: …»); controllo di sola conferma sulla scheda Profilo.
- Il bottone usa la classe esistente `btn-secondary` dentro la card: verificare che non sia troppo largo/stretto sulla card e nel dettaglio.

## Non verificato
Nessun browser aperto (brief senza QA): aspetto del bottone e della riga situazionale, altezza della testata, interazione reale di clic. Il volo con la spunta accesa dipende dal Lotto 1 (altro delegato). Suite completa non lanciata (compito del coordinatore).

## Lezione nuova / Candidato hook / Candidato strumento
- Lezione nuova: docs/lezioni/test-tipi-lint.md — `TopBar` e `ImpulsePanel` si rendono in statico solo dentro `LanguageProvider` + `DiceRollerProvider` (da `hooks/useDiceRoller`), con `localStorage` stubbato per la lingua; i `{' · '}` vanno scritti come espressione JSX, perché «` · {x}`» perde lo spazio dopo il punto.
- Candidato hook: `eslint` con `2>&1` come ultimo argomento (reindirizzamento passato come percorso) → l'hook B4 lo blocca: niente `2>&1` dopo `npx eslint`.
- Candidato strumento: stati «locali» di un pannello che duplicano una spunta del pannello situazionale (come `elementalStanceActive` per Fury/Furnace; restano Ignite the Sun, Rebirth in Living Stone, Alloy Flesh, Living Bonfire) → un test/audit che elenchi gli `useState` di posture con un atomo `self:effect:*` omonimo nei dati.
