# SF2 — Guarigione Animale: selettore azioni (1 / 2 azioni)

Branch `lavoro/sf2-heal-animal-azioni` (da `lavoro/sf2-guarigione-animale` + merge di `lavoro/seguiti-finali-2`). Seguito basso dell'osservazione in `docs/report/sf2-guarigione-animale.md`.

## Esito
Fatto. Guarigione Animale (Heal Animal) ha ora il selettore azioni nella riga della tab Incantesimi, nella riga innata e nella riga «Concessi da oggetti», con gli stessi valori nella riga e nel tiro:
- L5 (focus, rango 3): 1 azione = **3d8**; 2 azioni = **3d8+24**.
- L1: 1d8 / 1d8+8; L3 (rango 2): 2d8 / 2d8+16.
- Il selettore offre solo 1 e 2 azioni (Heal Animal non ha la versione a 3 azioni); Guarigione, Infliggere ferite e Dardo di forza restano 1-3.

## Regola (verificata)
Descrizione completa in `src/data/pf2e/spells/focus/heal-animal.json`: 1 azione portata a contatto; 2 azioni (concentrate) portata 30 piedi e «restores an additional 8 Hit Points»; «Heightened (+1) … the additional healing for the 2-action version increases by 8». Stessi numeri di Guarigione (rango 3 → 8 × 3 = 24). Le regole dei focus (si alzano a metà livello per eccesso, Player Core) erano già verificate nel report precedente.

## Modifica
- [spellVariants.ts](../../src/utils/spellVariants.ts): `Heal Animal` entra in `ACTION_VARIANT_SPELLS` e nel ramo Heal/Harm; essendo una cura pura (nessun ramo danno) il +8×rango entra nella formula («3d8+24», senza nota «(+N cura)» a parte come per Guarigione, dove vale solo per i vivi). Nuove funzioni `getVariantMaxActions` (2 per Heal Animal, 3 altrove) e `getVariantCastRank` (rango esplicito → rango alzato → i focus e i trucchetti si alzano da soli col livello).
- Perché `getVariantCastRank`: i tre punti che calcolano la variante passavano `rango esplicito || spell.heightenedLevel || spell.rank`, cioè rango 1 per un focus: con il selettore la riga e il tiro avrebbero ignorato l'alzamento automatico (3d8 → 1d8) e il tiro avrebbe sostituito il danno giusto con quello base. Ora [SpellRow.tsx](../../src/components/desktop/SpellRow.tsx) e i tre punti di [SpellsPanel.tsx](../../src/components/desktop/SpellsPanel.tsx) (tiro, riga innata, riga da oggetto) usano l'helper; per Heal/Harm/Dardo di forza (non focus) il rango resta quello di prima.
- [SpellVariantSelect.tsx](../../src/components/desktop/SpellVariantSelect.tsx): prop `max` (default 3).
- Nota di scelta: i valori non sono letti dalle overlay del dato Foundry (`system.overlays` è tolto dal plugin di slimming, come da AGENTS.md; riabilitarlo gonfierebbe il bundle): la tabella a mano resta, ma con un solo ramo per Heal / Harm / Heal Animal.

## Test
- Nuovo `src/utils/spellVariantHealAnimal.test.ts` (6 test): varianti e massimo azioni, rango dei focus per livello, L5 3d8 / 3d8+24, L1 e L3, chiave della riga innata, Heal/Harm invariati (+8 per rango come nota a parte, dadi senza +8).
- `src/components/desktop/SpellRow.focusRank.test.tsx` (+2 test, 6 totali): riga di Guarigione Animale a L5 con 1 e 2 azioni (3d8 / 3d8+24, selettore 1-2 senza 3), anche fuori dall'elenco dei focus; a L1 2 azioni = 1d8+8; Guarigione con selettore 1-3 e «(+8 healing)».

## Comandi
- `npx vitest run src/utils/spellVariantHealAnimal.test.ts src/components/desktop/SpellRow.focusRank.test.tsx src/utils/spellVariantKey.test.ts src/components/desktop/spellHealingRender.test.tsx src/utils/spellHealingLabel.test.ts src/utils/magusSpellstrikeStrike.test.ts`: verdi (dopo aver corretto due asserzioni dei miei test nuovi, che cercavano i tag HTML già tolti da `rowHtml`).
- `npm run check:delegato -- --base lavoro/seguiti-finali-2`: ESITO VERDE (residui, !important, i18n, dati, tsc -b, eslint su 6 file; area saltata: nessun `--allow`).
- `npm run generate:pf2e-data` (worktree nuovo, richiesto dai test).
- Suite completa non eseguita (la fa il coordinatore).

## Non verificato
- Non provato nel browser (nessun dev server avviato).
- Il tiro dei dadi (`handleOpenDiceBoxForSpell`) usa lo stesso helper e la stessa funzione della riga, ma non c'è un test sul componente intero del pannello per il tiro a 2 azioni.
- La colonna «Portata» della riga resta «varies» (come per Guarigione): il selettore cambia il danno, non il testo della portata.

## Da ricontrollare nel browser
- Chierico (o druido ordine Animale) L5 con Guarigione Animale nei focus: la riga ha il selettore «1 az. / 2 az.» (niente 3); a 1 azione mostra 3d8, a 2 azioni 3d8+24; aprendo il lancio dadi il tiro cura è lo stesso (3d8+24).
- Guarigione e Infliggere ferite: selettore 1-3 invariato, nota «(+8 cura)» a 2 azioni.
