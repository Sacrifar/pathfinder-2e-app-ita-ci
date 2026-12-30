# Seguiti buff 3, lotto U2: innati

Branch: `claude/buff3-u2-ffb29a` (da `fix/seguiti-buff-3` 84176b6b). Delegato: sessione U2, coordinatore `local_7520f03c-434e-41f4-b9b8-2a63ee4faf55`.

Regola PF2e applicata (Player Core p.298, incantesimi innati): addestrato in attacco e CD degli incantesimi (esperto dal 12°), Carisma salvo diversa indicazione della fonte; la competenza di attacco/CD degli incantesimi è una sola per il personaggio, la più alta fra le sue fonti.

## Esito per punto

### 1. Competenza degli innati ignorava `archetypeEntries[]` e `apparitionEntry`: FATTO
- Causa: `getInnateSpellProficiency` (`src/utils/innateSpellStats.ts`) considerava solo la classe, `archetypeCasting` e la prima dedica `archetypeEntry`.
- Fix: massimo anche su ogni voce di `archetypeEntries[]` (dediche successive) e su `apparitionEntry` (Animista).
- Test (`innateSpellStats.test.ts`): Guerriero senza slot con Dedica del Mago esperta → innato esperto (attacco `2+(5+4)`, CD 21); seconda dedica maestra in `archetypeEntries[]` → maestro; solo `archetypeEntries` esperta → esperto; Animista esperto → esperto; tutte addestrate → resta addestrato.

### 2. Chiave di stato `innate:<id>` condivisa: FATTO
- Causa: `spellVariantKey(id, 'other')` dava `innate:<id>` a ogni riga non di classe. Due copie dello stesso oggetto personalizzato, la riga innata e la riga "Concessi da oggetti" (che non aveva il selettore ma leggeva comunque la chiave della riga innata) condividevano lo stato delle azioni.
- Fix: `spellVariantKey(id, 'other', sourceKey?)` e `getRowSpellVariant(..., sourceKey?)` (`src/utils/spellVariantKey.ts`). Righe innate da oggetto personalizzato: `sourceKey = itemGrantKey`; riga innata di retaggio/sfondo/talento: nessun suffisso (resta `innate:<id>`, già unica per incantesimo grazie al filtro del memo `innateSpells`); righe "Concessi da oggetti": `item:<itemId>` e ora hanno il proprio selettore azioni (`SpellVariantSelect`) con danno/cura per variante, come la riga innata. `handleOpenDiceBoxForSpell` riceve la chiave come 6° argomento, quindi riga e tiro leggono la stessa variante.
- Test (`spellVariantKey.test.ts`): 5 chiavi distinte (due copie oggetto, riga "Concessi da oggetti", riga innata, riga di classe); Guarigione a 2 azioni su una riga → le altre restano a 1 azione (cura extra +8 solo su quella).
- File: `SpellsPanel.tsx` (righe innate, "Concessi da oggetti", `handleOpenDiceBoxForSpell`).

### 3. Soli incantesimi focus (Monaco, Campione) + innato di retaggio: FATTO
- Causa: nel pannello `hasClassSpellcasting` è falso per chi ha solo incantesimi focus, quindi la sottotab innati mostrava l'intestazione di classe (Sag) e il tiro dell'innato (`innateStats` solo se `hasClassSpellcasting`) e il danno della riga usavano `keyMod` dell'intestazione.
- Fix: (a) il tiro e il modificatore della riga usano sempre `getInnateEntryStats` (Car o la caratteristica della fonte, competenza più alta); (b) nuova `innateStatsMatchHeader(character)` in `innateSpellStats.ts`: l'intestazione degli incantesimi coincide con gli innati solo se `keyAbility === 'cha'` e competenza uguale; il pannello mostra la striscia degli innati quando `hasClassSpellcasting || !innateStatsMatchHeader` e l'intestazione (Sag) solo se non c'è la striscia.
- Test: Monaco livello 5 Sag 18 / Car 12 → innato `keyAbility cha`, mod +1, attacco `1+(5+2)`, CD 18; intestazione ≠ innati (`false`); non incantatore con Car → `true`.
- Nota: la decisione "striscia o intestazione" è un `boolean` calcolato in `SpellsPanel.tsx` (`showInnateStrip`); la sua logica sta nella funzione testata, il rendering è da guardare nel browser.

### 4. Test innato tautologico: FATTO
- Il test "Mago livello 7 con Lancia Divina" chiudeva con `expect(getInnateSpellStats(c, 'divine')).toEqual(st)` dove `st` è `getInnateEntryStats(...)`, che chiama proprio `getInnateSpellStats`. Sostituito con i valori attesi calcolati a mano (Car 14 = +2, livello 7, esperto = +4): `{keyAbility:'cha', proficiency:'expert', keyMod:2, spellAttack:13, spellDC:23}` verificato su entrambe le funzioni.
- `customItemSpells.test.ts` (riga 72, `spellDC` 17 = 10 + Car 0 + 5 + 2 addestrato): rilanciato, passa; il valore è calcolato a mano, non serve modificarlo.

## File cambiati
`src/utils/innateSpellStats.ts`, `src/utils/innateSpellStats.test.ts`, `src/utils/spellVariantKey.ts`, `src/utils/spellVariantKey.test.ts`, `src/components/desktop/SpellsPanel.tsx`, `docs/LEZIONI-AGENTI.md`, questo report.

## Comandi e risultati
- `npx vitest run src/utils/innateSpellStats.test.ts src/utils/spellVariantKey.test.ts src/utils/customItemSpells.test.ts src/utils/classSpells.test.ts`: 4 file, 53 test verdi.
- `npx tsc -b`: pulito.
- `npm run check:delegato -- --base fix/seguiti-buff-3`: vedi sotto.

## Cosa NON è verificato
- Nessun test di componente per `SpellsPanel` (non esiste un harness): il cablaggio di `showInnateStrip`, del selettore azioni delle righe "Concessi da oggetti" e della chiave per fonte è provato solo da `tsc` e dai test delle funzioni pure.
- Una focus-only class (Monaco) usa per gli innati la competenza base (addestrato, esperto dal 12°) più le competenze di entry di archetipo/apparizione: la competenza di incantesimi "propria" dell'intestazione del Monaco non entra nel massimo perché senza slot non conta come "incantatore di classe" (comportamento già esistente, non toccato). Se si vuole che i focus-only contino, serve una decisione di regole.
- Le righe "Concessi da oggetti" (oggetti non personalizzati) continuano a usare `keyMod` dell'intestazione per il danno (non toccato: fuori dal brief).

## Da ricontrollare nel browser
1. Desktop 1440 e mobile 375, scheda con Monaco (Sag alta, Car bassa) con retaggio che dà un innato (es. Lucertoloide Makari: Lancia Divina): tab Incantesimi → Innati: la striscia in cima mostra Car, attacco e CD con Car (non l'intestazione con Sag); clic sull'icona della riga → la finestra dadi mostra lo stesso attacco/CD della striscia.
2. Mago/Chierico con innato di retaggio: striscia e finestra dadi invariate (Car, competenza più alta).
3. Guerriero con Dedica del Mago a competenza esperta (livello alto) + innato: la striscia mostra "Esperto".
4. Personaggio con Guarigione sia in lista di classe sia come innato (o da due copie dello stesso oggetto personalizzato) / "Concessi da oggetti": cambiare le azioni (1/2/3) su una riga non cambia le altre; la riga "Concessi da oggetti" ha ora il selettore e il tiro segue la sua scelta.

## Giro 2 (revisione opus)

### 1. Competenza dei focus-only (Campione, Monaco) negli innati: FATTO (bloccante)
- Regole: PC p.298 (gli innati usano la statistica di attacco/CD degli incantesimi del personaggio, una sola); Champion Expertise 9° (competenza di CD di classe, attacco e CD degli incantesimi a esperto, maestro al 17°); Monk Expertise 9° ("if you have qi spells, your proficiency rank for spell attacks and spell DCs increases to expert").
- Causa: `getInnateSpellProficiency` contava `sc.proficiency` solo con gli slot di classe (`hasClassCasting`); per Campione e Monaco (nessuno slot) il rango di classe restava fuori.
- Verifica: il ricalcolo (`recalculateSpellcastingProficiency`, progressione `spellcasting` della classe) alza `sc.proficiency` a esperto al 9° e maestro al 17° per Monaco, Campione e Ranger anche senza incantesimi qi.
- Fix (`innateSpellStats.ts`): `sc.proficiency` entra nel massimo anche se `hasFocusCasting`: il personaggio ha davvero incantesimi focus (`spellcasting.focusSpells` non vuoto) oppure è un Campione (Expertise incondizionata). Un Monaco senza qi resta addestrato.
- Test (`innateSpellStats.test.ts`, con `recalculateCharacter` reale): Campione L8 addestrato; L9 esperto (attacco `2+(9+4)`, CD 25); L17 maestro; `innateStatsMatchHeader` true a L9 e L17 (nessuna striscia diversa). Monaco L9 con qi → esperto, `innateStatsMatchHeader` false (striscia con Car); Monaco L9 senza qi → addestrato.
- Non verificato: Ranger e le focus provenienti da dediche d'archetipo seguono la stessa regola "ha focus", non c'è un test dedicato.

### 2. "Concessi da oggetti": statistiche dell'intestazione: CHIUSO SENZA MODIFICA (motivo)
- Le righe "Concessi da oggetti" (oggetti ufficiali di `spellGrantingItems*.ts`) non hanno nei dati strutturati né CD né modificatore d'attacco proprio: il valore sta solo in un testo libero della nota (es. Troubadour's Cap "Hypnotize (DC 37)"), e le righe non hanno il campo `keyAbility`. Quindi il testo dei dati non stabilisce una statistica valida in generale (oggetti diversi dichiarano CD fisse o la CD del lanciatore). Cambiare la regola per tutte le righe sarebbe una decisione di regole fuori portata: lasciato il comportamento esistente (intestazione), da decidere insieme alla modellazione di una CD per oggetto.

### 3. Trucchetto da oggetto personalizzato: riga e tiro con lo stesso grado: FATTO
- Causa: il bottone Lancia di una riga innata da oggetto personalizzato passava `heightenedRank` a `handleOpenDiceBoxForSpell`, mentre la riga mostrava il danno con `damageRank` (undefined per trucchetti e incantesimi focus, che salgono col livello): un trucchetto con grado fissato a 3 tirava come grado 3 e la riga mostrava il danno al livello.
- Fix: nuova `getInnateDamageRank(base, heightenedRank)` (`innateSpellStats.ts`), usata dalla riga e dal bottone/finestra dadi (`SpellsPanel.tsx`): stesso valore per entrambi.
- Test: trucchetto o focus con grado 3 → `undefined`; incantesimo di rango 1 con grado 3 → 3.

### Comandi
- `npx vitest run innateSpellStats spellVariantKey customItemSpells classSpells`: verdi (vedi messaggio finale); `check:delegato`: vedi sotto.

### Da ricontrollare nel browser (aggiunte)
5. Campione livello 9 con innato (es. retaggio Lucertoloide Makari): tab Incantesimi → Innati mostra "Esperto" nell'intestazione, Car e attacco/CD coerenti con la finestra dadi; Monaco L9 con qi: striscia degli innati con Esperto; Monaco L9 senza qi: Addestrato.
6. Oggetto personalizzato con trucchetto che infligge danno (es. Ray of Frost) a grado fissato: danno mostrato nella riga = danno nella finestra dadi.
