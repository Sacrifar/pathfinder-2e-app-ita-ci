# Report sf2-basse-g — rilievi bassi (monsterTextIt, effectSuggestions, UX-L2 etichette cura)

Branch `lavoro/sf2-basse-g` (da `lavoro/seguiti-finali-2`, dopo `npm run generate:pf2e-data`), worktree `.claude/worktrees/sf2-basse-b`. Nessun push.

## Esito (tutti e tre presenti, tutti chiusi)
1. **`monsterTextIt.ts` — «improved grab or knockdown».** La regex del ramo «A or B» ora accetta il prefisso `improved` (anche con trattino) su ognuno dei due termini. Prove: `improved grab or knockdown` e `improved-grab or knockdown` → «Afferrare Migliorato o Sgambettare»; `knockdown or improved grab` → «Sgambettare o Afferrare Migliorato».
2. **`effectSuggestions.ts` — «Propulsione Arcana».** Il rilievo indicava la riga 126, ma il codice non aveva nessuna esclusione: l'effetto veniva suggerito sempre. Aggiunta una tabella `EFFECT_SUPERSEDED_BY_ENHANCEMENT` (`Arcane Propulsion` → `arcane-propulsion`) e `hasEnhancement` che usa `getEnhancementPicks` (solo talenti entro il livello del personaggio; Lesser Augmentation non conta, la sua lista non contiene il talento di 9°). Prove (Automa L17): con Greater Augmentation `['arcane-propulsion',…]` → non suggerito; senza talento di Potenziamento, con Greater senza scelta, con Lesser, o a L9 con Greater di L17 → suggerito.
3. **UX-L2 etichette cura.**
   - (a) **Harm resta «Danni», per scelta motivata** (descrizione JSON letta: danno di vuoto ai vivi con Tempra base; cura la stessa quantità solo i non morti volontari; manca il tratto `healing`). Il riquadro mostra il tiro verso il bersaglio tipico; il lato cura sta nella descrizione. Motivazione scritta nel commento di `spellHealingLabel.ts`; il test esistente (Harm → false) la fissa.
   - (b) **«senza tipo» tolto dalle cure.** Nuova `stripHealingUntyped(spell, testo)` in `spellHealingLabel.ts`: per gli incantesimi di cura (`isHealingSpell`) toglie «untyped» / «senza tipo» dal testo del danno mostrato (it ed en); un danno untyped di un incantesimo di danno resta. Il premessa è verificata: nel dato esiste un incantesimo di cura con danno untyped (il test lo cerca e fallisce se sparisce). Collegata nei due punti dove il riquadro e la riga si compongono: `SpellsPanel.tsx` (`spellDamageDisplay`) e `SpellRow.tsx` (`showDamage`) — due file fuori dalla lista dei modificabili, ma indispensabili (modifica di una riga ciascuno + import).
   - (c) Aggiunto il caso minuscolo della durata: `1 minute` → «1 minuto», `10 minutes` → «10 minuti», invariato in inglese.

## File cambiati
`src/utils/monsterTextIt.ts` (+test), `src/utils/effectSuggestions.ts` (+test), `src/utils/spellHealingLabel.ts` (+test), `src/components/desktop/SpellsPanel.tsx`, `src/components/desktop/SpellRow.tsx`. Nessuna chiave i18n nuova.

## Comandi
- `npx vitest run effectSuggestions spellHealingLabel monsterTextIt flySpeedEngineCustom`: 43 verdi.
- `npx vitest run SpellsPanel.innateSummon SpellsPanel.rankCollapse.dom`: 13 verdi.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2`: VERDE (tsc -b 0 errori, eslint 0 problemi su 8 file).

## NON verificato
Suite completa (coordinatore). Non toccati altri punti che mostrano il danno con `localizeSpellDamage` (browse, GlobalDiceDisplay, stampa): «senza tipo» nelle cure può comparirvi ancora; segnalo come seguito se serve.

## Da ricontrollare nel browser
1. Scheda → Incantesimi, riga e dettaglio di un incantesimo di cura con danno senza tipo (es. quello usato dal test): niente «senza tipo» accanto alla formula, in italiano e in inglese.
2. Harm: etichetta «Danni» (invariata).
3. Automa L17 con Greater Augmentation (Potenziamento Propulsione Arcana): nessun suggerimento dell'effetto «Propulsione Arcana»; senza il Potenziamento è suggerito.

Lezione nuova: nessuna. Candidato strumento: nessuno.
