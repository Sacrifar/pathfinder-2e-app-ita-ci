# Revisione PR #777 (giro finale)

Punta `77172c527`, diff contro `19f08b2a3`. Branch reale della PR: `claude/fix-qa265-f` (il worktree si chiama `qa-login-5bf940`). Sola lettura.

## Esito

**Nessun rilievo alto né medio.** 2 basse (una preesistente), 3 cosmetiche. Si può unire.

Test eseguito: `npx vitest run src/utils/fixQaN265F.test.ts --poolOptions.forks.maxForks=2` sulla punta: 21/21 verdi. Suite completa, `tsc -b`, lint, guardie: non lanciati da me (CI / coordinatore).

## Rilievi

### Alte
Nessuno.

### Medie
Nessuno.

### Basse
- **B1 (dichiarata dal delegato).** `featChoiceDisplay.ts:141`: una Conoscenza scelta nella casella di una concessione che non vale più (voce «non attiva», senza casella) passa a `fallbackFeatChoiceLabel` con `isLore = false` (`own[k]` è oltre le domande proprie e `slot` è assente), quindi in IT si legge ancora col nome del tratto («Diavolo»). Caso raro; il report lo elenca in «Non verificato».
- **B2 (preesistente, non introdotta).** `featSkillEffects.ts:474-477`: `isCantrip` vale `filter.level === 0`, ma l'Ammaliatore chiede `item:level:1`, quindi i suoi trucchetti finiscono con `maxUses: 1` (e Captivating Intensity li porta a 2). Oggi è innocuo perché la visualizzazione tratta come illimitato ogni rango 0 (`spellListData.ts:214`), ma ora che la scelta è garantita trucchetto si potrebbe derivare `isCantrip` dai tratti. Da tenere come nota, non blocca.

### Cosmetiche
- **C1.** `errataSystem.ts:1661-1668`: il blocco `captivator-dedication` è stato inserito fra il JSDoc di `marshal-dedication` («imtimidation-trained…») e la sua voce: ora due JSDoc impilati sopra l'Ammaliatore e il Maresciallo senza commento.
- **C2.** `featPlanChoices.ts:13`: manca lo spazio in `LORE_SUBCATEGORY_PROMPT,FAVORED_TERRAINS`.
- **C3.** Report `fix-qa265-f.md`: una riga vuota spezza la tabella dei casi; le ultime due righe (Lama del Leone, Q33) non sono più tabella in Markdown.

## Schede provate sul codice

1. **Ammaliatore, scelta nuova**: errata aggiunge `item:trait:cantrip` → `allTraits` e `traits`; `getChoiceOptions` richiede il tratto con `fitsCantripChoice` e toglie «cantrip» dalle alternative, illusione/mentale restano any-of. Regge.
2. **Ammaliatore, scheda vecchia con Paura (1° rango) salvata come id o slug**: `featPlanChoices` trova lo spell (id o slug), `raw=''`, nota «Salvato: Paura, non valido» col nome localizzato; `featSkillEffects` non lo concede. Regge.
3. **Id di incantesimo non più nei dati**: ramo `storedSpell` assente → stesso comportamento di prima (`''` solo con `slugs`). Regge.
4. **Lancio Base dell'Ammaliatore (1° rango)**: nessun `item:trait:cantrip`, `fitsCantripChoice` vero → invariato. Regge (test di guardia).
5. **Altri ChoiceSet di incantesimo**: grep nei JSON di talenti e privilegi: nessuno ha `item:trait:cantrip` in un ChoiceSet `itemType: spell`; nessun filtro scritto a mano usa `allTraits` per incantesimi. Il cambio tocca solo l'Ammaliatore. Regge.
6. **Livello giù/su, ricarica**: la scelta resta in `feats[].choices`, ricalcolo da zero; nessun dato cancellato (invariante del builder). Regge.
7. **Captivating Intensity**: legge solo `source` e `maxUses` degli innati, invariato. Regge (vedi B2).
8. **Conoscenza Aggiuntiva «Devil»/«devil»/«Dragon» IT**: domanda `text` → ramo Lore prima di tratto/danno → «Diavoli», «Draghi». EN invariato (ramo solo per `it`). Regge.
9. **Valore già «X Lore» o soggetto sconosciuto o in italiano**: `getLoreNameIt` dà sempre un nome; con «Lore» si torna il nome intero, senza si toglie «Conoscenza (…)» (regex golosa regge anche «Conoscenza (Guerra)» digitato). Regge.
10. **Altre domande `text`**: tutte le fonti di `type: 'text'` (Additional Lore, Natural Skill, slot `lore` di `dedicationAnalyzer`, `grantLore` del piano) sono Conoscenze: nessun testo libero non-Lore viene trasformato. Regge.
11. **Spezzainferno (preselectChoices) e fixture Q33**: coperti dai test, verdi. Regge.
12. **Piano: aumento di livello, aumento personalizzato, abilità da Intelligenza con «Warfare Lore»**: `getSkillLabel` → `loreDisplayName` (dichiarazione di funzione nello stesso file, hoisting ok) in IT; abilità normali invariate; valore vuoto invariato. Desktop e mobile condividono `buildLevelSections`. Regge.

## Report del delegato vs codice

- Dichiarazioni del report tutte riscontrate nel diff (errata, `fitsCantripChoice`, opzioni, innati, casella, etichette, piano, MAPPA).
- Il report dice che i Talenti non elencano le scelte di incantesimo salvate come id: confermato (`isReadableFeatChoice` scarta gli id di 16 caratteri).
- Il codice non fa nulla che il report non dica.
- Fuori ambito già segnalato dal delegato: domande dei trucchetti dell'Ammaliatore in inglese anche in IT (testo del JSON); KO-2 e KO-3 del QA n265.

## Da ricontrollare nel browser

Le tre ricette del report (Ammaliatore con O3S2, Diavoli con Q33, Conoscenza nel piano a 375 IT/EN).
