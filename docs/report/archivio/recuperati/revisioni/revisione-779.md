# Revisione PR #779 (giro finale)

Punta 2ed809742, ramo `claude/fix-qa265-e`, diff contro 19f08b2a3. Sola lettura, nessun test eseguito (li fa la CI).

## Esito

Nessun rilievo alto né medio. Due basse e una cosmetica, nessuna già segnalata da Gemini. I rilievi di Gemini che ho ricontrollato sono veri.

## Rilievi

### Bassi

- **B1. `MODULARITY.md:597`**: l'esempio di uscita del validatore mostra ancora `[proficiency] Fighter: light armor reaches expert at level 5 (usually level 7+)`, cioè proprio il messaggio tolto da questa PR. Chi lo legge pensa che quel controllo esista ancora. È un posto diverso dal commento d'intestazione e da QA-PLAYBOOK:382 segnalati da Gemini.
- **B2. `gameRuleValidator.test.ts:23`**: il commento dice «La soglia 7/15 è quella degli aumenti di ABILITÀ». Non è così: la vecchia soglia era esperto al 7° e maestro/leggendario al 15°, mentre per le abilità (Player Core, «Skill Increases») si diventa maestro dal 7° e leggendario dal 15°, e esperto a qualsiasi livello. Quindi la soglia vecchia era spostata di un grado. Il commento JSDoc di `checkRankProgression` e il report invece sono giusti («master from 7th, legendary from 15th»).

### Cosmetici

- **C1.** Con `OFFICIAL_RULES.proficiencyUnlocks` tolto, nessun controllo legge più `spellSlotsPerLevel` né `focusPoolMax` (il report lo dice per il primo). Da segnalare solo come codice morto, non fa parte di questa PR.

## Schede provate sul codice

Validatore:
- Guerriero (esperto al 1°, maestro al 5°): con `checkRankProgression` nessuna segnalazione. Regge.
- Barbaro e Campione: le tabelle del test coincidono con Player Core 2 (Barbaro: Brutalità 5°, armature medie 13°, Maestria nelle armi 13°, Maestria nelle armature 19°; Campione: 5°, 7°, 13°, 17°, pesanti addestrato dal 1°). Regge.
- Dati reali: la ratchet passa da 228 avvisi a 0; il passaggio dei problemi futuri da `warning` a `error` è coperto dalla baseline `errors: 0`, quindi un grado che scende in un dato nuovo fa diventare rossa la CI. Regge (è un miglioramento).
- `devValidation.ts` registra soltanto (nessun throw): un errore non blocca il caricamento in sviluppo. Regge.
- Array sparsi (`[1, , 2]`): `flatMap` salta i buchi senza segnalarli; le serie sono letterali scritti a mano e `validateProficiencyArrays` ne controlla la lunghezza. Irrilevante.

Costrutto a muro (InventorModal):
- Muro + torretta salvati: `turret.active` è falso quando il muro è attivo (`inventorConstruct.ts:288-295`), e ora anche le righe sono nascoste. Regge (testato).
- Livello 14 con `wallMode` salvato: `wallActive` richiede la modifica, che arriva al 15°. Regge (testato).
- Altri lettori di `calculateConstructStats`: `printCompanions.ts` stampa lo stato normale con la riga «Muro», `sessionMinions.ts` manda al GM solo nome e PF, i file in `src/audit` non c'entrano. Nessun altro punto a schermo elenca i Colpi. Regge.
- Runa Infuocata a muro: anche `PersistentStrikeButtons` sta dentro la riga nascosta, quindi nessun tasto resta da solo. Regge.

Ricetta (INV3):
- Il tasto si compone come `name + trigger + formula + icona - fonte` (`PersistentStrikeButtons.tsx:46-66`): «persistente» compare una sola volta (in «Danno persistente»). A 375 accanto all'icona compare il tipo («fuoco»), non «persistente» (`DamageFormula.tsx:58-64`, `desktop.css:5095`). La riga corretta della ricetta è giusta.

## Confronto con il report del delegato

Il report descrive quello che fa il codice: soglie tolte, nuova `checkRankProgression`, baseline 228 → 0, righe dei Colpi nascoste a muro, ricetta corretta, altri lettori del costrutto controllati. Non ho trovato affermazioni che il codice non rispetta né cambiamenti non dichiarati.

## Rilievi di Gemini

Ricontrollati sul codice: sono tutti veri (test che restano verdi senza `validateProficiencyIncreases`, confronto con il grado precedente non valido, test parametrico che conta solo i problemi, savingThrows/perception/classDC non controllati, titolo `%s: %#`, commento d'intestazione e QA-PLAYBOOK:382 superati).
