# Revisione #488 — schede delle creature dal QA n241 (claude/fix-qa-n241-creature)

HEAD `89203a8ea`, base del branch `867888065`, diff contro `origin/lavoro/migliorie-6`: 15 file. La revisione è in sola lettura.

Ho anche eseguito il codice, su due copie estratte con `git archive` nello scratchpad: `r488/base` e `r488/tree`. Entrambe usano i dati generati e `src/data/pf2e` del mio worktree.

Lo script `r488/rows.ts` lavora su **tutte le 6121 creature** dell'indice. Per ognuna:
- converte la creatura com'è salvata (`foundryCreatureToGMMonster`) e la localizza in italiano (`localizeMonsterForDisplay`);
- scrive le righe che lo statblock mostra in italiano: abilità, velocità, sensi, note di CA, PF e TS, difese, danni dei Colpi;
- scrive i tratti mostrati della creatura e dei Colpi, e il nome italiano di ogni Colpo.

Su 68.434 righe, quelle diverse tra base e branch sono 2730. Le ho classificate tutte.

I nomi che aspettano l'approvazione dell'utente (Vermlek Centaur, incantesimi legacy, le 32 frasi di `WHILE_STATE_IT`) non li ho giudicati, come chiesto.

## Esito: 0 alte, 0 medie, 1 bassa

## Rilievi

### B1 — «(volare 30 feet in dim light)»: dettaglio della velocità mezzo tradotto (nuovo, 1 creatura)
Il problema è in `src/utils/monsterTextIt.ts:474`, la regola «Un'altra velocità dentro i dettagli» di `speedDetailIt`.
- Sulla base lo Shadowforged Guardian mostrava «30 ft (fly 30 feet in dim light)», tutto in inglese.
- Ora mostra «(volare 30 feet in dim light)», che a schermo diventa «volare 9 m in dim light».
- La regola manda a `speedPartIt` ogni voce che comincia con un tipo di movimento e una distanza. `speedPartIt` traduce «fly», ma la coda «in dim light» resta in inglese.
- Il commento di `conditionPhraseIt` promette «mai mezza tradotta». Questa regola invece non lo garantisce.

È l'unico caso in tutto il bestiario.

**Proposta:**
- applicare la regola solo se dopo la distanza c'è al massimo una parentesi;
- oppure tradurre «in dim light» con un dettaglio della tabella (per esempio «in luce fioca»), aggiungendolo alle frasi da approvare.

## Controlli puliti

### 1. Filtro dell'allineamento
- **Tratti tolti:** 2506 creature e 127 Colpi perdono solo **good ×223, chaotic ×1118, evil ×2010, lawful ×570**.
- **Nessun altro tratto sparisce** e nessuno si aggiunge (0 anomalie). Sacro ed empio (holy, unholy) restano.
- **Dove si applica il filtro:** solo agli elenchi dei tratti (`visibleCreatureTraits`), nello statblock, nella riga del selettore delle evocazioni e nelle forme di battaglia.
  - Nomi di incantesimi e capacità, testi e danni non passano dal filtro.
  - «Detect Alignment» e i danni «evil» restano come prima.
  - L'editor della creatura (`GMMonsterEditor`) mostra ancora l'elenco salvato intero, e per un campo da modificare è giusto così.
  - I calcoli (agile, critico, colonne del mazzo) leggono la stringa salvata.
- **Guardia:** copre le tre viste delle creature e vieta `monsterTraitLabel(` senza filtro. Nelle altre viste di componenti e pagine non ci sono tratti di creature.

### 2. Helper while/when
- **Righe diverse fuori dai tratti:** 49 abilità, 5 velocità e 2 note dei TS, controllate una per una. In 54 casi un frammento inglese diventa italiano e il resto della riga non cambia: nessuna parola italiana sparisce dalla resa precedente.
- **Due rese già italiane cambiano solo nella forma**, senza diventare sbagliate:
  - Driver: «+6 di stato a tutte le difese durante la guida» → «… mentre guida»;
  - Fey Table Hound: «30 ft (movimento libero nella foresta)» → «(movimento libero mentre è nella foresta)».
- **Le note della CA e dei PF non cambiano** in nessuna creatura. Le rese di QA n240 (Bestia Intagliata, Vermlek, Yoh Souran) sono identiche.
- **Lo stato «not»** dà «mentre non abita un corpo di centauro». Le parentesi doppie del trono danno «(25 feet quando non è attaccato al trono)».

### 3. Eccezione in `tipiDanno.known.ts`
È stretta: un solo elenco (`monsterDisplay.ts#ALIGNMENT_TRAITS`), con le quattro parole. Il motivo è giusto: l'audit legge come tipi di danno offerti le parole di un filtro che le *toglie* dallo schermo. Lo stesso schema c'è già per `OTHER_DAMAGE_TYPE_IT`.

### 4. Alias degli incantesimi
Gli alias puntano a nomi Remaster che esistono, e la resa viene da `known.nameIt`, quindi coincide per costruzione con `spells.it.json`:
- Truesight = Vista Verace;
- Untamed Form = Forma Selvaggia;
- Untamed Shift = Mutamento Selvaggio;
- Protective Wards = Protezioni Difensive;
- Planar Servitor = Servitore Planare;
- Diabolic Pact = Patto Diabolico;
- Demonic Pact = Patto Demoniaco.

I nomi vecchi non sono già in `spells.it.json`, quindi l'alias non ne copre nessuno. «Individuazione dell'Allineamento» è la resa già approvata dei sensi, con le maiuscole dei nomi di incantesimo.

### 5. Colpi-oggetto con il grado
Cambiano 41 Colpi, 18 nomi diversi, tutti oggetti alchemici o consumabili con il grado davanti: «Greater Alchemist's Fire» → «Fuoco dell'Alchimista (Superiore)», «Greater Thunderstone» → «Pietra Tonante (Superiore)», … La tabella dei Colpi vince sempre, e non ci sono falsi positivi.

### Anteprima Élite
`adjustmentFragmentIt` è «tutto o niente»: cambia il frammento solo se ogni parola è un tipo di danno noto, e usa `damageIt` come il resto dell'app.

## Note (fuori ambito)

- Con questa PR «Fiala del Terrore (Moderato)» compare nei Colpi delle creature. La resa è sbagliata già in `equipment.it.json:1567`: «Dread Ampoule (Moderate)» dovrebbe dare «(Moderata)», perché «fiala» è femminile. È preesistente, ma va corretta nei nomi degli oggetti.
- Restano in inglese «Conoscenza (Theatre)», «(Storytelling)» e «(Axis)». È preesistente e fuori lotto.

## Non verificato

- Test, guardie, `tsc` e browser non li ho usati. Il CSS dei tasti delle abilità a 375 px l'ho letto solo nel codice.

---

# Ricontrollo (delta `89203a8ea..fe6eee054`)

Il delta tocca 12 file. Lo stato è in sola lettura come prima, più una copia estratta `r488/tree3` su cui ho rilanciato `rows.ts`.

## Esito: 0 alte, 0 medie, 0 basse

B1 è risolto, e la nota fuori ambito sulla «Fiala del Terrore» è corretta.

### Gradi degli oggetti (`equipment.it.json`, circa 60 voci)
- Ho controllato ogni voce cambiata: nessun nome maschile è diventato femminile per errore.
  - **Femminile singolare → Moderata/Suprema:** Fiala, Runa, Estinzione, Bomba…
  - **Plurali:** Piastre, Munizioni e Foglie → Superiori/Moderate/Supreme; Guanti e Sali → Superiori/Moderati/Supremi.
- Ho poi passato con uno script tutti i gradi rimasti. Le parole in -e dubbie sono tutte giuste, e quindi falsi positivi:
  - femminili: Catarsi, Luce, Veste, Polvere, Radice, Fornace (Moderata/Suprema);
  - maschili: Sangue, Bastone, Tridente.

### Rune composte nei nomi
- **Scudi.** Il nome dello scudo usa ancora `gradeIt`, rimasto maschile: «Scudo d'Acciaio (Rinforzo Moderato)». Si accorda con «Rinforzo».
  - L'oggetto della tendina usa `nameIt`, «Runa di Rinforzo (Moderata)», uguale al catalogo.
  - Il test di `shieldName` copre tutti e due.
- **Armature.** `getEnhancedArmorName` mette il `nameIt` della runa davanti al nome base, quindi si legge per esempio «+3 Resiliente (Maggiore) Estinzione (Suprema) Armatura a Piastre Complete».
  - La runa accorda il grado con il proprio nome, come già fanno le altre rune: «Terrore (Moderato)», «Emostatico (Supremo)».
  - `nameIt` coincide con il catalogo (`Quenching (True)` = «Estinzione (Suprema)»).

### Velocità
Ho rilanciato `rows.ts` su tutte le 6121 creature e confrontato il risultato con `89203a8ea`. Cambiano solo **2 righe**:
- Shadowforged Guardian: «30 ft (volare 30 feet in luce fioca)», che a schermo diventa «volare 9 m in luce fioca»;
- Bone Warrior: Colpo «Fiala del Terrore (Moderata)».

**Frasi a metà.** La regola nuova manda a `speedPartIt` solo se la coda è vuota, oppure se è una parentesi o una frase tradotta. Se no, lascia la voce com'è, tutta in inglese.

**Dettagli ancora in inglese.** Ne restano 19, tutti preesistenti e tutti interamente in inglese, nessuno mezzo tradotto:
- «climb on ice only», «Swim in lava only», «(20 feet with armor)», …

«25 feet quando non è attaccato al trono» era già così prima del delta, e a schermo diventa «7,5 m quando…».

Le parentesi doppie di Kinzaruk e di Rival Corpsekiller sono preesistenti e fuori ambito.

### Non verificato (delta)
- I test nuovi (`equipmentGradeAgreementIt`, `creatureQaN241`) e le guardie non li ho lanciati. Non ho fatto prove nel browser.
- I 9 nomi legacy e «Vermlek Centauro» non li ho giudicati: sono nomi approvati.
- Il nome dell'incantesimo nello statblock (`findSpell` con alias, `legacySpellNameIt`) l'ho controllato solo leggendo il codice, non rendendo il componente.
