# Seguiti buff 3, Lotto V: impulsi del Cinetista

Branch `claude/buff3-v-265b35` (da `fix/seguiti-buff-3`, 9aa2f01d). Coordinatore: `local_7520f03c-434e-41f4-b9b8-2a63ee4faf55`.

## Esito per punto

### V1. Bonus ai danni sugli impulsi che curano: CORRETTO
- **Causa**: `extractImpulseDamageParts` scartava il tipo `healing`; `buildImpulseDamageFormula` e la card (`getImpulseDamageFormula`) davano il bonus alla prima parte non persistente, cura compresa (Balsamo dell'Oceano, Prodotto Fresco, Pizzico d'Erbe, Albero della Dualità). La spunta dell'Inno Coraggioso "danni" compariva anche sulle cure.
- **Fix**: `ImpulseDamagePart` ha ora il flag `healing` (tipo `healing` nel tag `@Damage`); nuova `isImpulseInitialDamagePart` (né cura, né persistente, né terreno). Il bonus va solo alla prima parte di danno iniziale; la cura resta invariata, anche se scritta per prima. Card, tiro e spunta Inno (`ImpulsePanel.tsx`) usano la stessa regola.
- Descrizione implementata (Balsamo dell'Oceano): "It regains @Damage[…d8[healing]] HP and gains resistance 2 to fire" (cura, non danno).
- **Prove** (`impulseRollModifiers.test.ts`): Balsamo + 1 di stato ai danni → formula senza bonus; `[vitality,healing]` → nessun bonus; danno + cura → bonus solo al danno (`2d6+1 + 1d8`); cura scritta per prima → `1d8 + 2d6+1`; test sui dati reali dei 4 impulsi di cura (solo parti `healing`).

### V2. Riga "Attacco impulso": CORRETTO
- **Causa**: (a) la riga mostrava `Cos | Prof | Oggetto` senza il livello, e `Prof` era `profRank * 2` con `ProficiencyRank` già a valori 2/4/6/8 (Addestrato mostrava +4 invece di +2); (b) "Oggetto +0" era una stringa fissa che ignorava buff/condizioni sull'attacco; (c) le TEML usavano `idx+1 <= rank` con rank 2/4/..: Esperto accendeva tutti e 4 i badge; (d) a 375 px `.stat-breakdown` è `nowrap` e i separatori si sovrapponevano alle cifre.
- **Fix**: nuova `getImpulseAttackBreakdown(character, rank)` (`impulseRollModifiers.ts`) con Cos, Prof (solo grado), Liv (0 con la variante "senza livello"), bonus buff/condizioni e `total`; `getBlastAttackBonus` (card) e la riga usano la stessa funzione, quindi la somma torna. La riga ora è `Con/Cos | Prof | Liv/Lvl | Altri/Other ±N` (chiavi esistenti `abilityAbbr.con`, `ui.profShort`, `ui.levelShort`, `mobileSheet.otherShort`; nessuna stringa nuova). Dopo la revisione (giro 2): "Cos" ora tradotto (en "Con"), e buff/condizioni stanno sotto "Altri/Other", non più sotto "Oggetto/Item". Badge: `profLevel = rank / 2`.
- **CSS**: regola in `src/styles/mobile-character-sheet.css`, dentro `@media (max-width: 767px)`, accanto alle regole gemelle del riquadro incantesimi (`.mobile-sheet-content .spell-stats-header .stat-breakdown` / `.innate-stats-strip`): lì stanno gli override mobile delle strisce `stat-breakdown`; `impulse-panel.css` non ha media query e `desktop.css` non è il posto per il mobile. Nessun `!important`, nessuno `style`.
- **Prove**: L14 Esperto Cos +4 → 4+4+14+0 = 22; buff +1 di stato → item 1, totale 23; Spaventato 2 → item −2, totale 20; variante senza livello → livello 0 e somma = totale; L1 Addestrato Cos +3 → 3+2+1 = 6.

### V3. Danno del terreno / mantenimento / alternative: CORRETTO (giro 2, decisione del coordinatore)
- **Causa**: il tiro sommava tutte le parti `@Damage` non persistenti; la seconda di Pioggia di Rasoi è il danno del **terreno pericoloso** ("A creature that moves through this hazardous terrain takes @Damage[…] damage for every square of the area it moves into"), separato dal danno iniziale. Card 10d6+7 (L14, Consume Power 7) giusta; tiro "+11" sbagliato.
- **Regola (decisione coordinatore)**: terreno / per quadretto / aura / Sustain NON entrano nel tiro iniziale; restano visibili sulla card e tirabili a parte; se un impulso ha SOLO quel danno, quello è il danno principale. Consume Power e buff solo sul danno iniziale.
- **Fix** (`impulseRollModifiers.ts`): `ImpulseDamagePart.secondary` = `terrain | sustain | alternative` (sostituisce il flag `terrain` del giro 1). Riconoscimento per **frase** dentro il **paragrafo** (split su `</p>`, `<br>`, `<li>`, titoli e poi su `. ! ?`, tag HTML tolti), mai oltre: `terrain` = "each time it/a creature moves into", "for every/each square", "this hazardous terrain", "that ends its turn in the area" ("moves through" generico non vale più: Scarica Lampo "Each creature you move through takes…" è danno iniziale); `sustain` = "the first time you Sustain" nella frase o in quella precedente; `alternative` = "instead". Se TUTTE le parti di danno sono terreno/sustain, il flag viene tolto (Rovo di Spine, Argini Frastagliati, Nimbo Termico, come prima; Conduttore Sferico ha un solo danno). Nuove `getImpulseSecondaryDamage`, `cleanImpulseFormula` ("(6)" → "6").
- **Card e tiro uguali**: `ImpulsePanel` costruisce card e finestra dadi con la stessa `getImpulseDamageFormula` (prima la card mostrava solo la prima parte). Hell of 1,000,000 Needles L18 + Consume Power = `13d6+9` su entrambe.
- **Tiri a parte**: bottone `blast-dice-btn damage` sulla card e nel dettaglio, "Danno terreno · 6", "Danno al mantenimento · 3d12", "Cura alternativa · …"; apre la finestra dadi con nome "<Impulso> (Danno terreno)" (bilingue via `{k: …}`), senza bonus ai danni né spunta Inno. Nuove chiavi en+it: `impulse.damageTerrain` (Terrain damage / Danno terreno), `impulse.damageSustain` (Sustain damage / Danno al mantenimento), `impulse.healingAlternative` (Alternative healing / Cura alternativa), `impulse.damageAlternative` (Alternative damage / Danno alternativo). **Terminologia IT nuova** (le prime due date dal coordinatore; le ultime due mie): da confermare.
- **Bloccante 2 (Hell)**: il 3d12 elettrico è `sustain` ("The first time you Sustain it each round, lightning crisscrosses the needles. Each creature in the area takes @Damage[3d12…]"); test rifatto con la description reale al posto del testo inventato.
- **Minore 3**: dedup delle parti anche per tipo (cura vs danno) e per ruolo (`healing`, `secondary`).
- **Minore 4 (Pizzico d'Erbe)**: "If you chose injuries, instead increase the healing dice to…" → la seconda cura è `alternative`: il tiro principale è la cura base (d8+4), l'alternativa per le ferite è un bottone a parte "Cura alternativa". Non si sommano più.
- **Prove** (description reali dai JSON): Pioggia di Rasoi `main,terrain`, L14 = `10d6+7`, terreno a parte `4`; Colonna Rovente `main,terrain`; Hell `main,sustain,terrain`, L18 `13d6+9`, a parte `3d12` e `6`; Mille Frustate `main,sustain`; Scarica Lampo `main` (`4d12` al L10); Pelle Spinosa `main` (non scartato); Rovo di Spine, Argini Frastagliati, Nimbo Termico `main`, nessun tiro a parte; Pizzico d'Erbe `heal,alternative`; test con HTML che non sconfina oltre `</p>`; elenco chiuso: solo 6 impulsi hanno tiri a parte (Scorching Column, Dash of Herbs, Rain of Razors, Hell, Shattered Mountain Weeps, Thousand Lashes); invariante: ogni impulso con `@Damage` ha un tiro iniziale non vuoto.
- **Limite noto**: danni "all'inizio di ogni suo turno" / "a chi entra nella tua aura" (Filo Fuso, Cavaliere di Vapore, Pioggia di Ruggine, Corona della Furia della Tempesta) restano nel tiro come prima (non richiesti; Corona e Pioggia hanno solo quel danno).

## File
`src/utils/impulseRollModifiers.ts`, `src/utils/impulseRollModifiers.test.ts` (60 test), `src/components/desktop/ImpulsePanel.tsx`, `src/styles/mobile-character-sheet.css`, `src/i18n/en.ts`, `src/i18n/it.ts` (4 chiavi), questo report, `docs/LEZIONI-AGENTI.md`. Branch base unito (lotto X incluso, `simplifyFoundryFormula` nuovo): test impulsi riverificati dopo l'unione.

## Comandi e risultati
- `npx vitest run src/utils/impulseRollModifiers.test.ts`: 60/60 verdi (dopo l'unione di `fix/seguiti-buff-3`).
- `npx tsc -b`: pulito. `npx eslint` sui file toccati: 0 errori, 1 warning già presente (`ImpulsePanel.tsx:298`, `useMemo` e `character`).
- `npm run check:delegato -- --base fix/seguiti-buff-3`: VERDE (vedi messaggio di chiusura).

## Non verificato
- Nessun browser: layout a 375 px e i bottoni dei tiri a parte non provati. Suite completa non lanciata (la fa il coordinatore).

## Da ricontrollare nel browser
- Scheda Cineticista, tab Impulsi, 375 px: la riga "Attacco impulso" va a capo senza sovrapposizioni; Cos + Prof + Liv + Oggetto = bonus d'attacco della card Esplosione Elementale.
- Stessa riga a 1440 px: badge T/E/M/L (Addestrato 1 acceso, Esperto 2 accesi, …) e valori invariati nel layout.
- L14 metallo con Consume Power: Pioggia di Rasoi → card `10d6+7` e finestra dadi Danno = `10d6+7` (non +11); accanto, il bottone "Danno terreno · 4" apre una finestra a parte (titolo "Pioggia di Rasoi (Danno terreno)").
- Inferno di 1.000.000 Aghi (L18+): card `13d6(+Consume Power)`, bottoni "Danno al mantenimento · 3d12" e "Danno terreno · 6" a parte; Pizzico d'Erbe: bottone "Cura alternativa" (ferite). Controlla che i tre bottoni sulla card non si sovrappongano a 1440 e a 375 px (usano `.blast-dice-buttons`).
- Riga "Attacco impulso" in inglese: "Con +N | Prof | Lvl | Other ±N".
- Balsamo dell'Oceano / Prodotto Fresco con buff +1 di stato ai danni attivo: card e tiro senza +1, e senza la spunta "danni" dell'Inno Coraggioso.
