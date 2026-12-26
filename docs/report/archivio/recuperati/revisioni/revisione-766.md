# Revisione PR #766: tattiche e folio con la sola Dedizione del Comandante

- **Punta:** a589c703b, ramo `claude/feat-dedizione-comandante`.
- **Diff:** dalla base comune e15af1b3f, otto commit propri.
- **Report del delegato:** `docs/report/feat-dedizione-comandante.md`.

## Esito
**Approvabile dopo 2 basse (B1, B2).** 0 bloccanti, 0 alte, 0 medie. B2 chiede anche una decisione.

## 1. Regole (Battlecry! p. 52, description Foundry)
- **Dedizione:** «You gain the tactics class feature like a commander and gain your own folio; this folio contains two common mobility or offensive tactics [...] You can prepare one of these tactics».
  - Il codice ha folio 2 e 1 preparata, senza crescita ai livelli 7, 15 e 19.
  - La crescita della classe resta nel ramo `else`, quindi il Comandante di classe non cambia.
- **Eccellenza Tattica** (4°, .txt): «You add two new mobility or offensive tactics to your folio and increase your maximum number of tactics prepared by 1. Special: You can select this feat a second time at 8th level; when you do, you may choose your new tactics from [...] any of the expert tactics».
  - Il codice fa +2 nel folio e +1 preparata per ogni copia, e le tattiche esperte si aprono solo con la seconda copia.
  - Il massimo di 2 esperte è la lettura giusta: le esperte sono ammesse solo per le «new tactics» di quella copia, che sono 2.
- **Espansione Tattica** (talento del Comandante 2, .txt): «Add two additional tactics you qualify for to your folio». Vale per tutti e due.
  - Con l'archetipo, «qualify for» resta il grado base finché non c'è la seconda Eccellenza. È coerente.
- **Competenza e Maestria dell'Ufficiale** (.txt): il codice segue il testo.
  - Competenza: Conoscenza (Guerra) esperta. Se è già esperta, un'altra Conoscenza: «expert in another Lore skill you're trained in or trained in another Lore» (`upgrade`).
  - Maestria: maestra. Se è già maestra, un grado in più fino a maestro su un'altra Conoscenza (`raise`), che è esattamente l'elenco in tre casi del testo.
  - La CD di classe viene dai subfeatures, come scrive l'audit. Nei dati Foundry i talenti non hanno regole.
- **Tattiche e aura:** la frase che fa scattare l'avviso («aura of your / banner's aura / within the aura») trova le tattiche che segnalano compagni dentro l'aura. Il controllo sui 37 testi l'ha fatto il delegato; io ho guardato l'espressione regolare e un esempio (Insta-Ballista: «must be within the aura of your commander's banner»).

## 2. L'ordine nuovo delle concessioni non cambia le abilità delle fixture
- **Cosa cambia nel codice** (`featSkillEffects.ts`, `featSkillGrantWalk.ts`), in due punti che valgono per **tutte** le circa 30 concessioni con «se già addestrato/esperto», non solo per l'Ufficiale:
  - le concessioni si applicano in ordine di livello;
  - «già» conta anche gli aumenti di abilità spesi **prima** del livello del talento. In quel caso si prende la scelta in più e non si alza il grado.
- **La regola:** è quella giusta, perché si giudica com'è il personaggio quando prende il talento.
- **Effetto su una scheda già salvata:** una Dedizione presa al 4° su un'abilità addestrata con l'aumento del 3° prima dava esperto (concessione + aumento). Ora dà addestrato e una scelta in più da fare.
- **Prova sulle fixture:** worktree temporaneo, dati rigenerati, un file di test temporaneo. Ho calcolato le abilità di **tutte le 353 fixture** di `scripts/qa/fixtures`, alla punta e alla base, con `recalculateCharacter(migrateCharacter(...))`:
  - **0 differenze**, 0 errori;
  - 6035 voci di abilità, 1102 non «untrained»;
  - poi ho rimosso tutto (worktree e file temporanei).
- **Le schede reali degli utenti** possono cambiare nel caso sopra. È una correzione, ma va scritta nelle note del deploy: la scelta in più comparirà come scelta mancante.

## 3. Le attese cambiate sono decisioni
- **`fix3dDefaultOn.test.ts`, `qaFixturesO3S2.ts`, `situationalToggleCoverage`** (riga dello stendardo con la sola Dedizione): la #762 l'aveva tolta perché era inerte. Ora l'interruttore ferma le tattiche che chiedono l'aura, quindi la riga torna, ed è la stessa regola del 2026-11-13.
  - Il test nuovo controlla: nessun valore numerico, nessuna offerta, si spegne e si riaccende, sotto il livello non c'è, e non c'è con la classe Comandante (la riga è quella della classe).
  - Non è un verde forzato, ma vedi B1.
- **`commanderSimpleFeats.test.ts`:** l'elenco dei talenti del Comandante ora serve anche alla Dedizione (Addestramento Base e Avanzato sul Campo danno talenti del Comandante). L'attesa nuova controlla che sia lo stesso elenco della classe, e che le altre classi senza Dedizione non lo abbiano.
- **`TacticsPanel.localized.dom.test.tsx`:** il personaggio `commander()` non aveva una classe. Dargli la classe Comandante non cambia le attese.
- **`featLevelReaders`:** `commanderTactics.ts` passa da 1 a 2 lettori, perché conta i talenti fino a un livello (`countFeat`). È un lettore vero, con il motivo scritto.

## 4. Registro
B751 è chiusa. B754, B755 e B756 sono state rinumerate dopo B752-B753 della #761, quindi lo scontro segnalato nella revisione della #761 è risolto. Testa e conteggi ricontati con uno script: 754 righe, ID unici; fonte 310/285/65/50/44; audit 70/24/660; 10 aperte. Tutto coincide, e la testa dichiara il buco di B752-B753.

## B1 (bassa): riga dello stendardo inerte senza tattiche che chiedono l'aura
- **Dove:** `situationalEffects.ts`, il blocco nuovo della Dedizione. La riga compare appena c'è la Dedizione.
- **Il problema:** con il folio ancora vuoto (subito dopo aver preso il talento), o con sole tattiche che non chiedono l'aura (Double Team, Mountaineering Training, Naval Training, Pincer Attack, Reload!), spegnerla non cambia niente: è il caso inerte della regola del pannello.
- **Fix:** aggiungere alla condizione `getFolioTacticIds(character).some(id => needsBannerAura(getTacticById(id).description))`, più un test con il folio vuoto e uno con il solo Reload!.

## B2 (bassa, con decisione): avviso «stendardo spento» anche per il Comandante di classe
- **La regola della classe** (description di `commanders-banner`): «As long as your banner is visible and in your possession, it provides an aura that gives [...] +1 [...]. You can pause or resume **this effect**».
  - Si mette in pausa il bonus, non lo stendardo. Le tattiche chiedono «within the aura of your commander's banner», cioè l'aura che c'è finché lo stendardo è visibile e in mano.
  - Quindi un Comandante di classe che mette in pausa il +1 contro la paura può ancora usare le tattiche, ma la PR gli mostra l'avviso su 32 tattiche.
- **Per la Dedizione** l'interruttore è proprio l'aura per le tattiche, e lì l'avviso è giusto.
- **Decisione:** (a) per la classe, l'interruttore vuol dire «stendardo riposto», e allora l'avviso va bene, ma la riga va descritta così; oppure (b) l'avviso solo per la Dedizione.
- **Consiglio (b):** segue il testo e lascia la classe com'era prima della PR.

## Seguiti (non sono rilievi)
- **Dadi e offerte delle tattiche:** non consegnati. Mancano anche per la classe, quindi è una funzione da assegnare per tutti e due insieme. Il report lo dice.
- **Il caso dichiarato nel report:** una concessione «esperto se già addestrato» (`up`, senza `already`) presa dopo un aumento di abilità sulla stessa abilità può dare un grado in più. È preesistente, da mettere in lotto.
- `DesktopCharacterLayout.tsx`: il blocco `TacticBrowser` non viene mai aperto. È codice morto preesistente.

## Da ricontrollare nel browser
Le nove ricette del report, più:
- Guerriero con la sola Dedizione e il folio vuoto: la riga dello stendardo non c'è (dopo B1).

## Non verificato
- Niente suite, niente audit e niente browser. Ho fatto girare solo il file temporaneo sulle fixture.
- Ho letto il diff, il .txt di Battlecry! (Dedizione, Eccellenza, Espansione, Ufficiale) e le description dello stendardo e dei talenti.
- I 44 px non sono verificati.

---

## Ricontrollo alla punta a0a3de760 (diff da a589c703b)

Commit: 37d3d83b7, a0a3de760.

**Esito: approvabile.** B1, B2 e i punti 1, 4 e 5 di Gemini sono chiusi. 0 alte, 0 medie, 0 basse. C'è 1 cosmetica (C1).

### B1 e B2
- **B1:** la riga della Dedizione compare solo se `getFolioTacticIds(character).some(needsBannerAura)`.
  - I test coprono il folio vuoto, le sole tattiche senza aura e il caso con Colpire Forte!.
  - La fixture O3S2 ora controlla la riga dando al personaggio una tattica con aura.
  - L'eccezione di `situationalToggleCoverage` dice il motivo.
- **B2:** `bannerStopsTactic` chiede `hasDedicationTactics`, e la nota in testa a `tacticBannerAura.ts` cita «pause or resume this effect». Il test controlla che il Comandante di classe non abbia l'avviso.

### Folio per livello: in salita, in discesa, senza doppioni
- **Come funziona `getFolioTacticIds(character, level)`:** filtra `known` per i gradi aperti a quel livello (le esperte dalla seconda Eccellenza, con un tetto di 2), poi taglia alla misura del folio di quel livello.
  - Le righe del piano (`levelSections`) e il selettore (`CharacterSheetPage`) chiedono il proprio livello. Quindi una riga futura conta il folio di quel livello e non quello attuale: è la causa del punto 1, ora corretta.
- **`addTacticToFolio`:**
  - **in salita**, con una tattica scelta in una riga futura: il nuovo `known` è `[...folio del livello, nuova, ...resto]`. La tattica nuova sta subito dopo quelle del suo livello, quindi i tagli dei livelli più bassi non la spostano.
  - **Folio pieno a quel livello:** ritorna lo stesso personaggio, senza scrivere niente. Questo toglie l'accumulo di doppioni del punto 1. Il ramo della classe non è toccato, perché il suo folio non si taglia.
  - **Doppioni:** in `known` c'è il `Set`. La preparata entra solo se non è già in `prepared`, se è nel folio di **adesso** e se c'è posto **adesso**. Una tattica scelta per l'8° non si prepara al 5°.
  - Nota tecnica: `prepared.push` avviene dopo aver creato `updated`, ma è lo stesso array nuovo, quindi entra. Funziona, anche se la lettura è un po' sottile.
- **In discesa:** niente viene cancellato. `known` resta com'è e i tagli nascondono quello che non c'entra più. Risalendo torna nello stesso ordine.
- **`togglePreparedTacticOnCharacter`:** riscrive `prepared` da `getPreparedTacticIds`, cioè le preparate visibili. Togliendone una, quelle nascoste dal massimo non ricompaiono (punto 4), e aggiungendone una non ci sono doppioni (`usable` non la contiene).
  - Le preparate nascoste si perdono quando si tocca una preparazione a un livello più basso. È accettabile: la preparazione è stato del giorno, non una scelta del piano, quindi non viola la regola «mai cancellare per il livello».
- **Esperte all'8° per la Dedizione** (punto 5): coerente con «a second time at 8th level». Etichetta «Esperto (livello 8+)» solo per la Dedizione, e nota sul tetto di 2 nel selettore. Le chiavi sono in tutti e due i dizionari.

### Attese cambiate: sono decisioni
- `fix3dDefaultOn`, `qaFixturesO3S2`, `situationalToggleCoverage`: il personaggio di prova riceve una tattica con aura, per la regola di B1.
- `sheetCharacterActions.test.ts`: per preparare serve avere il folio, quindi il personaggio di prova diventa Comandante. È la conseguenza voluta del punto 4 (si prepara solo dal folio).
- Test nuovi in `CommanderArchetype.test.tsx`:
  - riga futura;
  - preparate nascoste;
  - esperte all'8° e al 7°;
  - classe senza avviso;
  - riga con il folio vuoto.

### Registro
B757-B761 sono stati aggiunti. Ho ricontato con lo script: 759 righe, ID unici (B752-B753 assenti e dichiarati), fonte 315/285/65/50/44, audit 70/24/665, classi e 10 aperte. Tutto coincide con la testa. Nessun altro ramo aperto usa B757-B761.

### C1 (cosmetica)
In `situationalToggleCoverage.audit.test.ts` la riga `'megaton-strike|unstable-state':'eccezione…'` ha perso lo spazio dopo i due punti. È la stessa svista di `replace_all` della #762.

### Appunto (non un rilievo)
- **Comandante di classe:** `getPreparedTacticIds` restituisce tutte le preparate, senza taglio al massimo. Scendendo dal 7° al 5° con 4 preparate, il pannello potrebbe mostrare «4/3». Non è cambiato con questa PR e non l'ho verificato: è da controllare nel QA della ricetta 6.
- **Import nuovi:** `situationalEffects.ts` ora importa `commanderTactics` e `tacticBannerAura`. `data/tactics.ts` legge le azioni solo dentro le funzioni (`getActions`), quindi non dovrebbe pesare sul blocco di avvio. Comunque `gameDataModuleScan` e `importCycles` vanno lanciati in CI.

### Non verificato
Niente suite e niente browser. Ho letto il diff, le funzioni del folio e delle preparate e i test nuovi, e ho ricontato il registro.
