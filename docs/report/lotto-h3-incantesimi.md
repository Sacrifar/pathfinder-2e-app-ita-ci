# Lotto H3, incantesimi (L10, L12, L13 di triage-251)

## Esito
Fatto. Branch `claude/lotto-h3-incantesimi` (base `origin/lavoro/migliorie-6`), tre commit: `214b93e1e` (L12), `0925e1722` (L10), `db38794c3` (L13) più il commit di mappa e report. PR in bozza verso `lavoro/migliorie-6`, senza CI.

Il worktree è annidato dentro `lotto-g0-bug-mappa` (il sandbox rifiutava un fratello): se quel worktree viene ripulito, questo sparisce con lui. Il branch è pushato a ogni lotto.

Il triage L12 era sbagliato per le Hands: Healing Hands e Harming Hands (d10) erano già implementate in `resolveSpellDamage` → `applyFontHandsDice`. Mancava solo la prova sulla formula tirata e la lettura dell'audit. Il conteggio dell'audit «non coperte nei tipi parziali» parte da **133** (il triage diceva 251, numero di un altro momento): 133 → 127 (L12) → 125 (L10) → 120 (L13).

## File e comportamento
**L12 (dadi)**
- `psychicAmpData.ts`: amp **Dancing Blade** in `STANDARD_AMPS` (The Distant Grasp, d6→d10, Guardia, Spinta; danno `3 + ⌊(rango − 5) / 2⌋` d10: trucchetto di rango minimo 5, 3d6 +1d6 ogni +2 ranghi; corretto dopo la revisione, prima contava `half(r)` da 1; gli altri amp con `half(r)` non sono miei). Prima Parallel Breakthrough aveva tre amp su quattro; il quarto non esisteva. `ampDamageRuleRead` dice all'audit che le `override` di Parallel Breakthrough sono questi numeri.
- `clericDivineFont.ts`: `fontHandsRuleRead` (le `override` d10 di Healing/Harming Hands sono lette da `applyFontHandsDice`).
- `ruleCoverage.ts`: i due lettori in `damageDiceForm`.

**L10 (aree con spunta)**
- Nuovo `spellAreaRules.ts`: `getSpellAreaRules`, `spellAreaWithRules` (upgrade = massimo, add = somma), `spellAreaToggleAtoms`, `spellAreaRuleRead`.
- `spellVariants.ts`: `getSpellVariantArea` (Heal/Harm a 3 azioni = emanazione di 30 piedi; i dati non la portano).
- `spellshapeAreaCell.tsx` (`renderShapedArea`): area di base → plasmaggio → regole a spunta, titolo con le fonti; `SpellRow` e `InnateSpellsTab` passano le azioni.
- Pannello situazionale: un gruppo per atomo (Overwhelming Harm: Harm a 3 azioni da 30 a 60 piedi = 18 m; Folding Drums: +30 piedi = 9 m ai trucchetti di composizione in emanazione, es. Courageous Anthem 18→27 m). Chiavi EN/IT `situational.situation.*` e `situational.kind.damage-alteration-spell-area`.

**L13 (plasmaggi)**
- `spellshapeBarSlugs.ts` (foglia, evita il ciclo di import): 46 slug, con Melodious Spell, Knowledge of Shapes, Mystery Conduit, Consecrate Spell; `spellshapeBar.ts` li riesporta.
- `SPELLSHAPE_EFFECTS`: tratti, area, tipo e costo; `when` con la condizione dei dati (Purifying Spell solo Heal a ≤ 2 azioni; Mystery Conduit solo rango ≤ 5, senza durata, non trucchetto; Knowledge of Shapes con Widen o Reach). Purifying Spell è letto anche dalla barra del Druido.
- Consecrate Spell: armabile, al Lancia costa 1 Punto Focalizzazione (mai sotto zero), danno extra `metà livello` come spunta sul danno, tipo (spirituale o vitale) dalla scelta giornaliera già presente nel pannello. La vecchia riga `spellshape:consecrate-spell` del pannello è sparita (la spunta del danno è la conferma «bersaglio non morto»).
- `spellFlatDamage.ts`: atomo `spellshape:<slug barra>` deciso da `spell.shapeId`.

## Altri lettori controllati
Hands: riga, dettaglio, tiro, innati e browser passano tutti da `spellDamageDisplay` → `resolveSpellDamage`; la stampa non mostra danni di incantesimi. Area: riga, innati (2 righe), dettaglio. Plasmaggi: `buildSpellRollData`, `SpellsPanel`, barra del Druido, `situationalToggleCoverage.audit`. Mobile: usa gli stessi componenti di riga. Mappa aggiornata (2.2, 2.6, 2.13, sezione 4).

## Comandi eseguiti
- Test mirati (maxForks=2): `lottoH3DadiMani`, `lottoH3AmpDancingBlade`, `lottoH3AreaSpunta`, `lottoH3Plasmaggi`, `lottoH3Consacra`, `spellshapeBar`, `spellshapeFrequency`, `spellshapeRuleRead`, `situationalToggleCoverage.audit`, `importCycles`: verdi dopo le correzioni elencate sotto.
- `npm run test:guardie`: esito nella riga in fondo al report (36 file main, 8 audit/isolati verdi; K16 = 120).
- `check:delegato` senza `--audit`: eseguito prima del commit finale.
- Non lanciati: suite completa, `tsc -b` completo, `test:isolated`, audit degli effetti, build (CI/coordinatore).

Errori incontrati e risolti: ciclo di import `situationalEffects → spellshapeBar → druidGaps` (slug spostati in `spellshapeBarSlugs.ts`); riga `KNOWN_MISSING` di overwhelming-harm diventata vecchia (tolta); il test `spellshapeBar` pretendeva una riga per ogni slug (Consecrate esentato: ha già la sua scelta nel pannello).

## Checklist
1. Test rosso prima del fix: sì per Dancing Blade, area di Harm e Folding Drums, i 4 plasmaggi e Consecrate; **no per le Hands** (già funzionanti, test di conferma, vedi sotto).
2. Stringhe EN e IT: sì (3 chiavi in `en.ts` e `it.ts`; testo IT di Dancing Blade con «Guardia»/«Spinta» scelto senza glossario).
3. Nomi inglesi in interfaccia italiana: sì, unità in metri (18 m, 27 m, 9 m).
4. Slug e `_id`: sì per Hands (slug e `_id`), plasmaggi per slug di barra.
5. Livello: sì (Consecrate +5 al 10°, +6 al 12°; Hands sotto soglia).
6. Righe inerti nel pannello: sì, le spunte d'area cambiano l'area mostrata e non esistono altrove; tolta la riga Consecrate duplicata.
7. Dati calcolati non salvati: sì, niente nell'inventario.
8. Desktop e mobile: stessi componenti di riga; da guardare nel browser.
9. Doppia applicazione: sì, Hands solo in `resolveSpellDamage`; `PreparedSlotGroup` la applica al testo di riga (percorso già esistente, non raddoppia il tiro).
10. Il report dice ciò che fa il codice: sì, conteggi letti da `rule-coverage.json`.
11. Regola dal manuale: descrizioni dei talenti lette nei JSON (Overwhelming Harm, Folding Drums, Melodious Spell, Knowledge of Shapes, Mystery Conduit, Consecrate Spell, Purifying Spell, Parallel Breakthrough); manuali .txt non riletti oltre i dati.
12. Advisor: consultato durante il lavoro; consultazione finale vedi sotto.

## Test visti rossi prima del fix
- `lottoH3AmpDancingBlade.test.ts` › amp Dancing Blade presente con d10 (rosso: l'amp mancava).
- `lottoH3AreaSpunta.test.tsx` › area di Harm a 3 azioni, con spunta 18 m, Folding Drums 27 m (rossi: nessuna area / nessuna spunta).
- `lottoH3Plasmaggi.test.ts` › i 4 plasmaggi nella barra e i tratti con `when` (rossi: slug assenti dalla barra).
- `lottoH3Consacra.test.ts` › armato +5, tipo dalla scelta, costo in Focalizzazione, nessuna riga nel pannello (rossi: talento non armabile).
- **Mai rossi**: `lottoH3DadiMani.test.ts` (Hands: già funzionavano; il test prova la formula tirata a 1/2/3 azioni e i negativi: altro talento, Fireball, slug/`_id`, livello).

## Misure CSS
Nessun CSS toccato.

## Da ricontrollare nel browser
A 1440 e 375, in IT e in EN:
- Riga di Harm/Heal a 3 azioni: colonna Area (30 piedi base, con spunta Overwhelming Harm 18 m) e spunta nel pannello situazionale.
- Courageous Anthem con Folding Drums indossato e spunta accesa: 27 m.
- Barra dei plasmaggi: i 4 nuovi (Melodious, Knowledge of Shapes, Mystery Conduit, Consecrate) e Purifying Spell sulla barra del Druido.
- Consecrate armato: spunta sul danno, tipo dalla scelta del pannello, Punto Focalizzazione scalato al Lancia.
- Amp Dancing Blade al 10° nel pannello psichico.

## Non verificato
- Mystery Conduit non toglie lo slot (solo tratto e testo della barra).
- Melodious Spell: il limite sui tratti uditivo/emotivo/sonoro/visivo sta solo nel testo del talento.
- Dettaglio dell'incantesimo senza azioni: l'area di Harm a 3 azioni non c'è.
- Il tipo di Consecrate non è conservato sul chip dopo il Lancia.
- La spunta Folding Drums non si spegne da sola dopo il lancio (promemoria, non automatismo).
- Nomi IT «Guardia» e «Spinta» senza voce nel glossario.
- Cursebound (Oracolo) solo come tratto; il valore si alza a mano nel modale Oracolo.

## Advisor
Consultato durante la pianificazione e per le scelte su Consecrate (tipo dalla scelta giornaliera, nessun selettore duplicato) e sugli slug della barra; consultazione finale prima della chiusura.

## Lezione nuova / Candidato hook / Candidato strumento
- Lezione nuova: `docs/lezioni/` (worktree) — un worktree annidato in un altro worktree sparisce con quello esterno: pushare a ogni lotto.
- Candidato strumento: un controllo che confronta il conteggio K16 prima/dopo dal JSON (oggi letto a mano da `rule-coverage.json`).

test:guardie: esito verde, exit 0 (36 file main + 8 audit + 1 isolato, gli stessi numeri di g0; K16 = 120).
