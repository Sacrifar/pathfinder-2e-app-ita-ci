# Brief Z, lotto 2Q «tipi di danno» (ondata 2, giro 5, causa N35)

## Esito

Fatto. PR in bozza: https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/396. Branch `claude/fix-2q-danni` (base `origin/lavoro/migliorie-6`, 9b4e5348b): fix in `37b97ef83`, poi i commit del report. La base nel frattempo ha un solo commit in più, di documentazione (3ff33e8f2). Le 6 chiavi di `tipiDanno.known.ts` sono sparite.

| chiave | prima → dopo | che cosa è cambiato |
|---|---|---|
| TD-01 | 2 → 0 | «Danno extra» non offre più «sacro» ed «empio» |
| TD-02 | 3 → 0 | «Danno extra» non offre più «non letale» e «fisico»; «precisione» resta, come **eccezione voluta** |
| TD-03 | 3 → 0 | elenco **diviso**: il danno extra degli effetti non ha «tutti» e «fisico»; resistenze e debolezze sì; «precisione» sta in tutti e due (eccezione voluta) |
| TD-05 | 1 → 0 | nessun cambiamento nell'app: «precisione» nell'attacco di una creatura del GM è un'**eccezione voluta** |
| TD-06 | 6 → 0 | «Aggiungi resistenza/immunità» offre anche sonoro, forza, spirituale, vitalità, vuoto e sanguinamento |
| TD-07 | 1 → 0 | il buff di resistenza offre anche il sanguinamento |

`KNOWN_CASES`: `{ TD-01: 2, TD-02: 3, TD-03: 3, TD-05: 1, TD-06: 6, TD-07: 1 }` → `{}`.

### Regola dal manuale (Player Core)

- p. 407, Step 2: la precisione si applica al danno («dealing more damage for hitting a creature in a vulnerable spot»); p. 409: «using the same damage type, rather than tracking a separate pool of damage».
- p. 409: fisici (contundente, perforante, tagliente; sanguinamento «another special type of physical damage»), energia (acido, freddo, elettricità, fuoco, sonoro, vitalità, vuoto), forza, spirituale, mentale, veleno. «Fisico» è il nome collettivo.
- **«Sacro» ed «Empio»** (p. 409, Spirit Damage): «Many effects that deal spirit damage also have the sanctified, holy, or unholy trait». Sono tratti: tolti da «Danno extra». Non erano negli altri elenchi del lotto.
- p. 408: «non letale» è un tratto («attacks and effects with the nonlethal trait»); l'immunità alla precisione esiste (p. 409), quindi la voce resta in resistenze, debolezze e immunità degli editor.

### La precisione (rilievo medio della revisione di #396, corretto)

La prima consegna la toglieva da «Danno extra», dal danno extra degli effetti e dall'editor dei mostri, seguendo il criterio scritto dell'audit TD. La revisione ha trovato che al tavolo serve e le regole non la vietano: p. 409, la precisione si somma al tipo del Colpo, ma «a creature immune to precision damage would ignore the 1d6 precision damage», quindi la riga va tenuta distinta (l'app lo fa già: `partitionExtraFlat`, `damageBreakdown`). Ora è di nuovo nelle tre tendine, e l'audit la dichiara in `ECCEZIONI` con quel motivo.

### Dati salvati

Nessuna migrazione: cambiano solo le voci **offerte**, i lettori sono quelli di prima.

- **Arma** con una riga di danno extra `holy`, `unholy`, `nonlethal`, `physical` (o di prima del Remaster): la riga resta, conta nei danni («fisico» insieme al danno del Colpo, come prima) e ha il nome italiano.
- **Effetto personalizzato** con danno extra `all` o `physical`: passa la lettura del pacchetto e vale ancora. Nell'editor il valore salvato resta scelto nella tendina (la voce c'è solo per quell'effetto): senza, il browser avrebbe mostrato la prima voce («Contundente») con un dato diverso sotto.
- **Mostri** del GM: nessuna voce tolta.
- Resistenze, immunità e buff salvati: nessun tipo è stato tolto, solo aggiunto.

### Nomi italiani

Nessun nome nuovo: le etichette `damage.*` c'erano già in `it.ts` ed `en.ts` (non toccati).

## File e comportamento

- `utils/weaponCustomOptions.ts`: `EXTRA_DAMAGE_TYPES` da 19 a 15 voci.
- `data/damageTypes.ts`: solo il commento di `OTHER_DAMAGE_TYPE_IT`.
- `components/desktop/CustomEffectEditor.tsx`: `DAMAGE_TYPES` resta per resistenze e debolezze; il danno extra usa la tabella dei tipi (`EXTRA_EFFECT_DAMAGE_TYPES`, precisione compresa, senza «tutti» e «fisico»), più il valore salvato se non è in elenco.
- `components/desktop/GMMonsterEditor.tsx`: **invariato** rispetto alla base (le modifiche della prima consegna sono state tolte).
- `components/desktop/DefensePanel.tsx`: 6 opzioni nuove (valori `Sonic`, `Force`, `Spirit`, `Vitality`, `Void`, `Bleed`, salvati in minuscolo come gli altri).
- `utils/customBuff.ts`: `bleed` in `BUFF_RESISTANCE_TYPES`.
- Test: nuovo `damageTypeLists.dom.test.tsx`; una o due prove aggiunte in `GMMonsterEditor.test.ts`, `CustomEffectEditor.test.ts`, `customBuff.test.ts`, `weaponCustomOptions.test.ts`.

### Modifiche sotto `src/audit`

- `tipiDanno.known.ts`: `DIFETTI` e `KNOWN_CASES` vuoti; tolta la costante `EXTRA`; `RESISTENZE` riscritta con le opzioni nuove (la chiave le contiene); **4 eccezioni nuove**: `CustomEffectEditor.tsx#DAMAGE_TYPES`, voci `all physical precision` (elenco di resistenze e debolezze), e la voce `precision` in `weaponCustomOptions.ts#EXTRA_DAMAGE_TYPES`, `CustomEffectEditor.tsx#EXTRA_EFFECT_DAMAGE_TYPES`, `GMMonsterEditor.tsx#DAMAGE_TYPE_OPTIONS` con il motivo «danno di precisione: si somma al tipo del Colpo, ma va tenuto distinto per le creature immuni (PC p. 409)».
- `tipiDanno.audit.test.ts`: la prova «una voce in più sotto un caso in elenco cambia il numero» usava `holy` di «Danno extra», che non è più in elenco: ora raddoppia `physical` in `BUFF_RESISTANCE_TYPES` (stesso cricchetto, su un'eccezione che resta).

### Test riscritti sulla regola

- `weaponCustomOptions.test.ts`: la prova chiedeva 19 voci; ora fissa le 15 voci esatte (audit TD, più la precisione decisa dalla revisione).
- `ShopWindowsIt.dom.test.tsx` (fuori dai «file attesi» del brief; cambiata solo la prima prova del blocco «tipo del danno extra»): chiedeva `holy` e `unholy` in tendina; ora chiede che non ci siano «Sacro», «Empio», «Non letale», «Fisico» né le voci di prima del Remaster, e che «Precisione» ci sia. Se il lotto 2L tocca lo stesso file, le righe sono lontane dalle finestre dei negozi.

### File di fotografia riscritti

Nessuno.

## Comandi eseguiti (con risultato)

### Dopo la correzione della revisione (precisione)

- Test aggiornati prima del fix, 5 file: **4 rossi**, 58 verdi.
- Tutti i 39 file di test che nominano i moduli toccati (ora anche `damageTypes`): 38 della config principale, 625/625; il 39º, `gameDataModuleScan`, è nella config isolata e **non** è stato rilanciato.
- A PC libero: `tipiDanno` + `obsidianEsporta` (config audit) 72/72; `npm run lint` 0 errori, 62 avvisi (il tetto); `check:delegato -- --base origin/lavoro/migliorie-6` (senza `--audit`) **ESITO VERDE** (`tsc -b` 0 errori, eslint 0 problemi su 14 file, fixture QA, 8 file di test cambiati).
- `test:guardie` e `audit:effects` **non rilanciati** dopo la correzione (non richiesti; gli esiti sotto sono della prima consegna).

### Prima consegna

- Prima del fix, 5 file mirati: **11 rossi**, 49 verdi.
- Dopo: 9 file mirati 126/126; altri 14 file dell'area (pacchetti, effetti, oggetti, buff, difese, danni, opzioni arma) 163/163.
- `tipiDanno` + `obsidianEsporta` (config audit): 72/72.
- `npx tsc -b`: pulito. `npm run lint`: 0 errori, 62 avvisi (il tetto).
- test:guardie: esito **verde** in 247 s (63 file 3709 passati e 11 saltati; audit 12 file 160/160; isolata 2/2).
- Tutti i 34 file di test che nominano i moduli toccati: il primo giro ha trovato 1 rosso, `ShopWindowsIt.dom.test.tsx` (chiedeva `holy` e `unholy` in tendina); riscritto sulla regola, 14/14. Gli altri 32 della config principale erano verdi (484 test); il 34º, `gameDataModuleScan`, è nella config isolata ed è passato in `test:guardie`. `test:guardie` è precedente alla riscrittura, che tocca solo quel test.
- `npm run audit:effects` (a PC libero): **verde**, 64 file, 695 passati e 5 saltati, 569 s. Nessun file riscritto.
- `check:delegato -- --base origin/lavoro/migliorie-6` (senza `--audit`, a PC libero): **ESITO VERDE** (area, residui, i18n, dati, `tsc -b` 0 errori, eslint 0 problemi su 14 file, fixture QA, 8 file di test cambiati).

## Checklist

1. Test rosso prima del fix: **sì**, 11 rossi alla prima consegna e 4 per la correzione (elenco sotto).
2. Stringhe in entrambe le lingue: **n.a.**, nessuna stringa nuova; le etichette usate c'erano in `it.ts` ed `en.ts`.
3. Nomi inglesi nell'interfaccia italiana: **sì**, le 6 opzioni nuove sono provate in italiano.
4. Slug e `_id`: **n.a.**, nessun rilevatore di talenti o oggetti.
5. Livello: **n.a.**, nessun effetto legato al livello.
6. Righe inerti nel pannello situazionale: **n.a.**, pannello non toccato.
7. Dati calcolati non salvati nell'inventario: **sì**, cambiano solo le voci offerte; niente di nuovo viene salvato.
8. Desktop e mobile: **sì** per il codice (`DefensePanel` è lo stesso in `DesktopCharacterLayout` e `SheetTabContent`); non visto nel browser, schermate elencate sotto.
9. Doppia applicazione: **n.a.**, nessun lettore cambiato nei calcoli.
10. Il report dice quello che fa il codice: **sì**.
11. Regola dal manuale: **sì**, Player Core pp. 407-409 (sopra).
12. Advisor: **sì** (sotto).
13. Estensione ad altri oggetti: **n.a.**
14. Test di tutta l'area: **sì**, 39 file trovati con grep (sopra); alla prima consegna uno era rosso ed è riscritto sulla regola.
15. Tutte le strade dello stesso dato: **sì**. Letti: etichetta della riga d'arma, `partitionExtraFlat` e `damageBreakdown`; tendina e lettura del pacchetto per l'effetto, `getCustomExtraDamageDice` e i modificatori opzionali (`diceType` invariato); lettura e riscrittura del danno del mostro in italiano e inglese; resistenze e immunità salvate in minuscolo.
16. Collisioni e doppioni: **sì**, la voce salvata si aggiunge alla tendina solo se non c'è già (provato: una sola volta).

## Test visti rossi prima del fix

Prima consegna (i nomi delle prime due righe sono poi cambiati con la correzione):

- TD-01, TD-02: `weaponCustomOptions.test.ts` › «solo tipi di danno del Remaster, in ordine alfabetico (Player Core p. 409)».
- TD-03: `damageTypeLists.dom.test.tsx` › «il danno extra non offre «tutti», «fisico» e «precisione»».
- TD-06: stesso file › le 6 prove «<tipo> si sceglie, ha il nome italiano e si salva come…».
- TD-07: `customBuff.test.ts` › «un buff può dare resistenza al sanguinamento, con il suo nome (Player Core p. 409)».
- Correzione della revisione: `weaponCustomOptions.test.ts` › «i tipi di danno del Remaster più la precisione…»; `damageTypeLists.dom.test.tsx` › «il danno extra non offre «tutti» e «fisico», e offre la precisione» e «un attacco offre il danno di precisione, anche come danno secondario»; `ShopWindowsIt.dom.test.tsx` › «in tendina non ci sono voci di prima del Remaster, né tratti o categorie; restano i tipi e la precisione».
- Non rossi, di proposito: le prove sui **dati salvati** (riga d'arma, effetto nel pacchetto e nella tendina, testo del mostro) passavano già e devono restare verdi: fissano la lettura che il fix non deve rompere.

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser

A 1440 e 375. Voci LL attese risolte: **nessuna**. In `lingua-layout-noti.json` (letto, non toccato) le voci di `arma-opzioni`, `gm-editor`, `gm-scheda-mostro` e `pacchetto*` sono su bersagli piccoli, tagli e «XP», non sulle opzioni delle tendine cambiate.

- Scheda → Difese → «Resistenze e immunità» → «Aggiungi»: la tendina ha 6 voci in più; scegliere «Sanguinamento», aggiungere resistenza e immunità, controllare le righe in italiano.
- Scheda → Armi → opzioni dell'arma → «Danno extra»: 15 tipi, con «Precisione»; un'arma salvata con una riga «sacro» la mostra ancora.
- Pacchetti personalizzati → effetto «danno extra»: niente «Tutto» e «Fisico», c'è «Precisione»; effetto «resistenza»: ci sono tutte e tre.
- Scheda → buff personalizzato → resistenza: c'è «Sanguinamento».

## Non verificato

- Niente nel browser: nessun dev server (regola dei delegati in `DELEGA.md` e brief senza browser). Le tendine sono provate montando i componenti veri in happy-dom, non a schermo: aspetto e larghezze non verificati.
- QA `qa:lingua-layout` e `qa:flussi` (del coordinatore) e `testoIt` in modo completo (non ho tolto righe da `testoIt.known.ts` né `testoItEn.known.ts`).
- Suite completa, `test:isolated`, build.

### Fuori dal lotto, visto lavorando (non corretto)

1. **Editor delle creature del GM, tipo non riconosciuto** (c'era già): un danno con un tipo che l'editor non conosce (per esempio «1d6 sacro») si legge come «Altro / Personalizzato», che non ha un campo per la parola: cambiando i dadi o il tipo principale, `formatFullDamage` riscrive il testo **senza** quella parola.
2. **«Tutto (eccetto mentale)»** (c'era già, regola non verificata a fondo): la voce `All` di Difese e dei buff dice «eccetto mentale»; Player Core p. 408 parla di «resistance to all damage» e non ho trovato lì l'esclusione del mentale.

## Decisioni richieste

Nessuna.

## Advisor

1. Prima di scrivere: lasciare intatti i lettori e togliere solo le voci offerte; tenere visibile il valore salvato nelle tendine (senza, il browser mostra la prima voce); riscrivere la prova dell'audit che usava `holy`; lanciare anche `obsidianEsporta`.
2. A lavoro committato: nessuna modifica al codice. Ha chiesto push con refspec esplicito, il controllo di script del QA, MAPPA-APP, righe del piano e voci di layout, e di separare dai difetti preesistenti l'effetto collaterale di TD-02. Esito dei controlli: negli script di `scripts/qa` (fixture escluse) nessuna ricerca di `resistance-type` né delle voci tolte con il loro nome italiano; in `MAPPA-APP.md` le righe su `partitionExtraFlat` e `splitExtraDamage` descrivono funzioni non cambiate; nel piano la riga di C5 punta solo a N35 (`weaponNotes.test.ts` è della voce C16, accanto).
3. Correzione della revisione: nessuna nuova consultazione (ritocco piccolo e indicato dal revisore).

## Lezione nuova / Candidato hook / Candidato strumento

- Candidato strumento: le prove che fissano le voci di una tendina (`ShopWindowsIt`) non sono in `test:guardie` e non hanno il nome del modulo → il grep dei test per nome di modulo (checklist 14) le trova solo se importano il modulo; un controllo che lanci i test che importano i file cambiati le vedrebbe subito.
