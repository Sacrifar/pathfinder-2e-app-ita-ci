# Report SF2 — Basse D (UX-L3 badge e tattiche, UX-L2 contatori slot)

Branch `lavoro/sf2-basse-d` (da `lavoro/seguiti-finali-2`). Prima ho verificato nel codice che tutti e 4 i rilievi fossero ancora presenti: sì, tutti.

## Esito per rilievo
1. **Badge «N scelte da fare» dopo la tendina inline (UX-L3)**: `LevelSidebar` ora conta con un predicato che salta le righe appena risposte con la tendina mentre il piano è ancora vecchio (`planStale` + valore ottimistico); anche il marcatore `data-pending` della riga lo segue. A piano aggiornato i valori ottimistici cadono e conta il piano vero. `countPendingChoices` accetta un terzo argomento opzionale (predicato). Prova: `LevelSidebar.pendingBadge.dom.test.tsx` (DOM reale): 2 scelte → scelta inline + piano vecchio → «1 choice to make» e 1 riga `data-pending`; seconda scelta → badge sparito; piano nuovo con una riga ancora aperta → conta quella; piano vecchio senza scelte → resta 2.
2. **Tattiche del Commander (UX-L3)**: la riga aveva `value: "N tactics"` (sempre non vuoto, quindi sempre «fatta»). Ora porta `currentCount` (tattiche del folio) e `maxValue` (`getTacticsFolioSize(character, livello della riga)`: 5, +2 ai livelli 7/15/19, +2 per Tactical Expansion) e `isChoiceCompleted` tratta anche `tactics` come skill/boost: fatta quando `currentCount >= maxValue`. La riga incompleta mostra «N/M» al posto di «Non selezionato». Prova (`levelSections.test.ts`): Commander L1 senza tattiche → riga pendente e badge +1; con 5 → no; 3 su 5 → pendente; L7 con 5 → riga del 7 pendente (max 7), con 7 → no; a livello 6 la riga del 7 non è contata.
3. **Slot ristretti senza contatore (UX-L2)**: `renderRestrictedSlots` mostra «disponibili/totali» (es. 2/3) con il nuovo `SpellSlotCount` (stesso markup e classe `.slot-count` degli altri slot; esportato da `SpellSlotIcons.tsx`, che lo usa a sua volta). Le icone restano cliccabili una per una; il contatore è un fratello, non spende nulla. Nota: il formato è «disponibili/totali» come negli altri slot (il brief diceva «usati/totali»: ho seguito «come gli altri slot»).
4. **Slot d'archetipo: contatore dentro l'area cliccabile (UX-L2)**: l'area cliccabile è ora solo `<span class="slot-icons-hit">` attorno alle icone (`SpellSlotIcons showCount={false}`); il contatore (`SpellSlotCount`) sta fuori. Prova (`SpellsPanel.slotCounters.dom.test.tsx`): clic sul contatore → `onCharacterUpdate` non chiamato; clic su un'icona → `used` 1. Test dello stesso file per i ristretti (Chierico con Fonte divina: «2/3», clic sul contatore non spende, clic su un'icona sì).

## File cambiati
`LevelSidebar.tsx`, `levelSections.ts`, `SpellsPanel.tsx` (solo i due rendering: ristretti e archetipo + import), `SpellSlotIcons.tsx`, `desktop.css` (una regola), test: `LevelSidebar.pendingBadge.dom.test.tsx` (nuovo), `SpellsPanel.slotCounters.dom.test.tsx` (nuovo), `levelSections.test.ts`. Nessuna chiave i18n nuova.

## Verifiche
- `npx vitest run` su LevelSidebar*, levelSections*, SpellsPanel*, SpellSlotIcons*, components/mobile, utils/commander*, plannerFutureLevelSlots, printLevels → 15 file, 159 test verdi.
- `npx tsc -b` → 0 errori; `npx eslint` sui 7 file toccati → 0 problemi.

## Misure CSS
- Letto docs/CSS-MAPPA.md («Prima di toccare un CSS»): sì. Regola in `desktop.css` accanto a `.slot-icons` (il pannello incantesimi vive lì; la classe `.slot-icons` e `.slot-count` sono già di quel file), senza stile in linea nuovo.
- Regola: `.slot-icons .slot-icons-hit { display: contents; cursor: pointer; }`. `display: contents` non crea riquadro: le icone restano figlie flex di `.slot-icons` come prima, quindi larghezza/altezza della riga non cambiano (non misurato: nessun browser).

| elemento | 1440 prima | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| intestazione rango archetipo (`.spell-level-header`) | icone + contatore nell'area cliccabile | icone + contatore sulla stessa riga, stessa ampiezza attesa (non misurato) | idem | idem (non misurato) |
| gruppo slot ristretto (`.restricted-slot-group .slot-icons`) | solo icone | icone + «2/3» (~+30 px a destra; non misurato) | idem | idem (non misurato) |

## Da ricontrollare nel browser
- Desktop 1440 e mobile 375, tab Incantesimi di un Chierico con Fonte divina: la riga dello slot ristretto mostra le icone e «2/3», senza andare a capo né sforare la larghezza; il clic sul «2/3» non fa nulla, il clic su un'icona spende/ripristina.
- Mago/Bardo con una dedizione da incantatore (slot d'archetipo): icone e contatore sulla stessa riga come prima; il clic sul contatore non spende, il clic sulle icone sì; il cursore a mano compare solo sulle icone.
- Scheda desktop, Commander di livello 1 senza tattiche: il piano mostra «0/5» sulla riga tattiche e il badge include quella scelta; dopo aver scelto 5 tattiche la riga mostra «5 tactics» e il badge scende.
- Personaggio con una scelta inline pendente (tendina in una riga figlia): dopo la scelta il badge scende subito, senza attendere il ricalcolo.

## Non verificato
- Suite completa (compito del coordinatore); nessun browser, quindi nessuna misura CSS reale.
- La scheda mobile ha il proprio conteggio (`countPendingChoices(sections, level)` in `MobileCharacterSheet`) e non ha le tendine inline: il fix 1 riguarda solo la barra desktop. Le tattiche del Commander entrano invece anche nel conteggio mobile (stessa `isChoicePending`).
- La riga delle tattiche mostra «N tactics» in inglese anche in italiano (valore preesistente non tradotto; non toccato).

## Lezione nuova / Candidato hook / Candidato strumento
- Lezione nuova: nessuna.
- Candidato hook: `cat >> file <<EOF` su un `.test.ts` (anche vuoto) → usare Edit (hook B5 già lo blocca).
- Candidato strumento: nessuno.
