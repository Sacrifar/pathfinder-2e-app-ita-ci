# sf2-icone-danni: icone al posto della parola del tipo di danno

Branch `claude/sf2-icone-danni-fd770c` (commit sul branch, niente push). Il report è cronologico (prima consegna, estensioni, correttivi); lo stato aggiornato è nella sezione «Stato finale» in fondo, che prevale sulle righe «Non fatto» delle sezioni precedenti.

## Esito
Nelle formule di danno della scheda il tipo (tagliente, fuoco, spirituale, vuoto, senza tipo…) è ora l'icona di `DAMAGE_TYPE_ICON`; `title` e `aria-label` portano la parola localizzata (IT/EN, stessa funzione di oggi: `localizeSpellDamage`). Tipo senza icona (es. «sacro», «guarigione») e parole non di danno («Forza» caratteristica, «persistente», dadi) restano testo.

## Come
`src/components/common/DamageFormula.tsx` (nuovo):
- `<DamageFormula text language />`: prende la stringa **già localizzata** (quella che la UI mostrava) e sostituisce le parole di tipo con icone. Scelta voluta: non toccati `strikeData`, `formatResolvedSpellDamage`, `spellHealingLabel`, `situationalEffects`; l'ordine «fuoco persistente» e il testo di titoli/stampa/log/chat restano invariati.
- `<DamageTypeIcon type language />`: una sola icona con `<span title>` + `<Icon label>` (aria-label); senza icona ritorna la parola.
- Abbinamento solo minuscolo, parola intera, frasi lunghe per prime («senza tipo»). Nessun CSS toccato (`Icon` è già 1em, `currentColor`, allineata al testo): niente sezione «Misure CSS».

## Punti applicati (file:riga)
- `WeaponsPanel.tsx:872` danno dei Colpi (`damage-value`, con `title` = testo completo con la parola).
- `WeaponsPanel.tsx:892` rune elementali (toggle sotto la riga danno; qui lo slug è noto).
- `SpellRow.tsx:218` (variante), `:238` (Qi), `:247` cella danno degli incantesimi (`showDamage` invariata).

## Estensione (commit separati, richiesta dall'utente via coordinatore)
`DamageTypeIcon` ha ora la prop `label` (la parola che il pannello già usava, es. `t('damage.x')`, così i nomi accessibili non cambiano). Stringhe di titoli/etichette dei tiri/stampa invariate.
Punti applicati (commit 44301ded8, c7ccb5ecf, 7364ad0a7, 38466518b):
- **ImpulsePanel**: badge del tipo infuso (`:886`), bottone Elemental Blast (`:1089`), bottone impulso (`~:1205`), riquadro dettaglio impulso (`~:1447`). Nota: il testo dei bottoni degli impulsi non contiene quasi mai un tipo (es. «4d6», «5d12 + 1d10»): l'icona compare solo dove il tipo c'è (tipo infuso scelto, formule con tipo).
- **BattleFormTab** (forme di battaglia): danno del Colpo e dadi extra con tipo/precisione/persistente (`extraNode`); resistenze/debolezze/immunità NON toccate (non sono formule).
- **BarbarianBlastCards**, **PsychicBlastsPanel**.
- **ClassCompanionPanel** (attacchi dei compagni), **PetsPanel** (attacchi), **MonkModal** (danno delle posizioni, 2 punti), **WerecreatureArchetypeModal** (tipo dei Colpi), **WeaponOptionsModal** (anteprima danno), **WeaponsPanel** (dettaglio arma nel selettore `:1004`).
- Selettore armi `:985` (`weapon.damage`) è solo dadi: niente da sostituire. `WeaponDetailContent` (DetailModal) non è usato da nessuna parte: non toccato.
Non fatti (stato FINALE, vedi «Stato finale» sotto: Inventore, GM, persistente e finestra dadi sono poi stati fatti nelle estensioni successive): `DragonDiscipleModal`/`GearPanel` (elenchi di tipi, resistenze), liste di rune (`WeaponOptionsModal:769`), `GMMonsterEditor`/`CustomSpellEditor`/`CustomItemModal`/altri editor (campi di input, non formule mostrate), stampa.

Dopo l'advisor: `DamageTypeIcon` ha una guardia per tipo mancante (dati salvati vecchi: niente icona né parola, niente crash); nuovo `ImpulsePanel.damageIcon.dom.test.tsx` (happy-dom: scelta del tipo infuso «slashing» → icona nel bottone e nel badge, title/aria-label «Slashing»); test `label` in `DamageFormula.dom.test.tsx`. Mirati rilanciati sul codice finale: 63 file / 522 test verdi; `tsc -b` 0 errori. `check:delegato --audit` (base `lavoro/seguiti-finali-2`, girato sul commit del report dell'estensione, prima del solo test d'impulso e della guardia): ESITO VERDE, eslint 0 problemi su 20 file, audit 435 test. Nessuno dei test/kit QA cercati (`blast-dice-btn`, `battle-form-strike-damage`, ecc.) legge il testo del tipo di danno oltre a quelli già aggiornati.
Psichico verificato nel browser dopo aver aggiunto `violent-unleash` a Q21d nel localStorage: «7d6» + icona forza nel modale (`psichico-pannello-it.jpg`; la finestra del pannello di prova era circa 800x600, non 1440).
Tema chiaro: il grep `prefers-color-scheme` in `src/styles` e `index.html` non trova nulla (l'app è solo scura).

Test: `BattleFormTab.test.tsx` (aggiornato: `strikeBlock` legge l'aria-label perché le parole sono ora icone; più un test nuovo sull'icona `data-icon`/title/aria-label del veleno), `DamageFormula.pannelli.test.tsx` nuovo (Barbaro Dragon's Rage Breath in EN/IT, Psichico Violent Unleash). Poi aggiunti `ImpulsePanel.damageIcon.dom.test.tsx` e il test dello Scorpione (compagni, «veleno»); nessun test DOM dedicato per Pets (riga animale), Monaco, Licantropo, WeaponOptions, dettaglio arma, Inventore: dichiarato.
Browser (1440, fixture QA Q08 Cinetista, Q16 Druido forma Animal Form, Q04 Barbaro con Dragon's Rage Breath aggiunto a mano nel localStorage): `impulsi-1440-it.jpg` (bottone «4d6» + icona dopo aver scelto «Tagliente» come tipo infuso), `forma-1440-it.jpg` e `forma-375-it.jpg` (Pugno «2d6+1» + icona contundente, scrollWidth 375), `barbaro-1440-it.jpg` («18d6» + icona fuoco, modale Barbaro, tab «Soffi e spettro»).
Non verificati nel browser: impulsi a 375 px (il pulsante «Impulsi» mobile apre un'altra vista), Barbaro a 375 (su mobile il modale di classe si apre da un percorso diverso, non trovato in tempo), Monaco, Licantropo, compagni/animali, anteprima opzioni arma.
Decisione richiesta: InventorModal (righe 489/552, formule con tipo e potenziamento) va fatto dopo che R5 ha chiuso il suo lotto sul file.
Advisor: consultato prima di consegnare l'estensione (guardie, grep di test/QA, test di ImpulsePanel, Psichico, tema chiaro): applicato tutto tranne Monaco nel browser e i due punti a 375 px.

## Rilievi della revisione (media + 2 basse)
1. **MEDIA, innati e oggetti** (`SpellsPanel.tsx` righe ~2275/2277/2375/2377): la colonna Danni usa ora `<DamageFormula>` (4 punti, import aggiunto). Test DOM nuovo `SpellsPanel.innateDamageIcon.dom.test.tsx` (Palla di Fuoco innata, EN «fire» / IT «fuoco»: icona `fire` con title e aria-label). Nota di metodo: l'innato va aggiunto DOPO `recalculateCharacter` (lo ricostruisce dalle sorgenti) e il gruppo del rango 3 va aperto.
2. **BASSA, test:** «guarigione» minuscolo come nella formula vera; test dei falsi positivi dentro altre parole («fireball», «mentalmente», «mentality», «rinforzata», «coldly», «gelosia», «freddoso»); test della riga dei Colpi di WeaponsPanel (`WeaponsPanel.damageIcon.test.tsx`: `damage-value` col title completo e icona `damage-slashing`, IT e EN). In più, `DamageFormula` dà all'icona come title/aria-label la parola così com'è scritta nel testo (`label`), non quella canonica.
3. **Freddo (avviso del coordinatore):** `DamageFormula` riconosce in italiano sia «gelo» sia «freddo» come `cold`; test per entrambi (e «cold» in EN), così funziona prima e dopo il cambio di R2.
4. **BASSA, CSS:** `desktop.css` (dopo `.damage-row`, ~riga 3034): `.damage-row .stat-label { flex-shrink: 0; white-space: nowrap; }`. Letto `docs/CSS-MAPPA.md` («Prima di toccare un CSS»): regola di scheda desktop in `desktop.css`, specificità maggiore di `.stat-label` (11 file), niente `!important`.

### Misure CSS (Colpi, riga «Danni:» della Spada Lunga a 6 tipi, IT)
| | prima | dopo |
|---|---|---|
| 375 px, etichetta | spezzata «DAN / NI:» (`armi-375-it.jpg`) | «DANNI:» su una riga, larghezza 45 px, `flex-shrink: 0`, `white-space: nowrap`; riga del danno alta 39 px (2 righe di formula); `scrollWidth` 375 (`armi-375-dopo-css-it.jpg`) |
| 1440 px | (non misurata prima) | etichetta 41,8 x 16,5 px, riga 395,9 x 20,5 px (una riga, formula con il solo contundente), `scrollWidth` 1440 |
Letto CSS-MAPPA.md: sì. Il «prima» a 375 è lo scatto della prima consegna.

## Estensione 2: area GM e finestra dei dadi (commit 3190054b0, 92395d822, 995a82ec8, f23430be2)
Punti (`DamageFormula` sulla stringa già localizzata; title/aria/log/chat/testo copiato/stampa restano parole):
- **Finestra dei dadi** (`GlobalDiceDisplay.tsx`): etichetta del tiro (`.dice-roll-label`) e storico dei recenti (`.history-label`). Il `label` salvato nel tiro (log, chat GM, copia) resta testuale: lo dimostra il test. Le parole dei nomi (maiuscole: «Longsword») non diventano icone perché si abbina solo il minuscolo.
- **Scheda mostro GM** (`GMMonsterStatBlock.tsx`): riga danno degli attacchi (`.gm-attack-damage`), con `title` = testo con le parole.
- **Danno persistente** (`CombatantConditions.tsx` chip e avviso «prevale», `PersistentDamageReminder.tsx` titolo e totale).
- **Chat/tiri del GM** (`SessionPanel.tsx`, `.gm-roll-what`).
Test DOM: `GlobalDiceDisplay.damageIcon.dom.test.tsx` (EN/IT, etichetta + storico + label testuale), `GMMonsterStatBlock.damageIcon.dom.test.tsx` (bestiario, lesser-shadow-scamp), `SessionPanelRolls.test.tsx` (chat: icona + title testo), `CombatantConditions.outranked.test.tsx` e `PersistentDamageReminder.test.tsx` AGGIORNATI solo perché il tipo è ora un'icona: il mock di `Icon` rende il suo `label` come testo e i confronti non contano gli spazi (il DOM finto separa i nodi); stesse parole attese.
Browser (dev server 5247, fermato): bestiario GM SENZA login (`/gm/monsters?tab=archive`, Red Dragon (Young): «2d12+12 [icona] più 2d6 [fuoco]») a 1440 e 375 (`gm-bestiario-1440-it.jpg`, `gm-bestiario-375-it.jpg`, scrollWidth 375); finestra dei dadi dalla fixture Q01 (Spada Lunga): «Tiro del danno: Spada Lunga (icona tagliente)» a 1440 e 375 (`dadi-1440-it.jpg`, `dadi-375-it.jpg`).
Dopo l'advisor: l'icona si applica solo ai tiri di danno (finestra dadi e storico: `isD20CheckRoll` falso; chat GM: formula senza d20; chip: solo «Danno persistente»): prove, tiri salvezza e testo libero restano parole (test «Fortitude save vs poison» in `SessionPanelRolls.test.tsx`). Il lookbehind della regex di `DamageFormula` (`(?<!...)`) è già usato in produzione in `DegreeOfSuccessText.tsx`, `monsterAdjustments.ts`, `pf2e-loader.ts`: nessun rischio nuovo per Safari vecchi. Nella finestra dei dadi il tipo compare solo nell'etichetta del tiro (parte tipo dell'arma, note dei danni extra tipizzati e suffissi: passano tutti da `label`) e nei `title` dei pulsanti (restano testo); `DamageBreakdown.tsx` non è montato da nessuna parte (nessun `<DamageBreakdown`), quindi nessuna riga «parti» da cambiare. `localizeExtraDamage` di PetsPanel (la parte «danni extra» già localizzata in parole) non è stata letta: la riga animale può mostrare icona del tipo base più parola del danno extra.
NON fatti / non verificati: editor mostri (resta select/testo, voluto); righe «parti» e breakdown del tiro nella finestra dei dadi (non esiste un testo con il tipo oltre all'etichetta e al titolo dei pulsanti, che resta title); titolo dei pulsanti dei danni (title: testo); `ImpulsePanel` dal bottone di gruppo; Persistent, chat GM e chip nel browser (solo test DOM; richiedono una sessione); storico dei tiri nel browser (solo test); inglese nel browser; tema chiaro (non esiste).

## Correttivi della seconda revisione e unione con `lavoro/seguiti-finali-2`
1. **Etichetta nella lingua corrente:** `DamageFormula` usa per title/aria la parola italiana quando il testo contiene lo slug inglese e l'interfaccia è in italiano (dado extra dei compagni «+ 1d4 poison» → «veleno»); test sui dati reali dello Scorpione (Pungiglione) in IT e EN. `PetsPanel` ora usa lo stesso componente anche per il dado extra (uniformato al compagno di classe; rimossa `localizeExtraDamage`).
2. Spazio dopo il punto mediano nelle carte dei blast del Barbaro.
3. `WeaponsPanel.damageIcon.test.tsx`: title ESATTO del contenitore `damage-value` («1d8+N tagliente»/«slashing») e icona dentro di lui, senza parola nuda. `DamageFormula.pannelli.test.tsx`: Psichico in EN e IT con la parola esatta del dizionario `psychic.blast.force`.
4. **Unione** di `lavoro/seguiti-finali-2` (R5: «freddo» ovunque, InventorModal, anteprima arma): conflitti in `SpellRow.tsx`, `SpellsPanel.tsx`, `spellHealingRender.test.tsx`, `SpellRow.focusRank.test.tsx`. Risolti prendendo il refactor di R5 (`damageText`, `innateDamageText`, `itemDamageText`, `damageCellTitle`) e riapplicando `DamageFormula` sul testo; i test leggono le parole dall'aria-label. «Freddo» e «gelo» sono entrambi riconosciuti.
5. **InventorModal** (formule con tipo del mortaio leggero e degli attacchi della costruzione): fatto con `DamageTypeIcon` (label = `runeDamageTypeLabel`); nessun test DOM dedicato (i 133 test esistenti dell'Inventore restano verdi).

## Terza revisione (2 basse)
1. **Criterio positivo:** `isDamageRoll(roll)` (in `DamageFormula.tsx`): icona solo se il tiro porta `weaponData`/`impulseData`/`spellData`/`element` e non è un d20; mai dedotto dal nome. `DamageLabel` trasforma in icone solo le parti tra parentesi (il tipo generato, «(tagliente)», «(+1 fuoco)»): il nome scritto dall'utente fuori dalle parentesi resta testo. Usato in finestra dadi (etichetta e storico) e chat GM. Test: Ricarica del mostro («fire Breath fire - Ricarica») e nome libero («frost cold Claw - Damage») senza icone, in chat GM e nella finestra dadi; tiro d'arma con nome «cold iron Sword (slashing)»: una sola icona (quella tra parentesi). Conseguenza dichiarata: i tiri di danno del GM per i mostri (senza quei dati) restano con la parola.
2. **Mortaio Leggero** (`InventorModal.tsx`, `lightMortar.launchText`): la frase intera passa da `DamageFormula`, quindi anche il tipo base («contundente»/«bludgeoning») è icona, coerente col potenziamento. Test DOM nuovo `InventorModal.mortaio.dom.test.tsx` (IT/EN: icona `hammer`, title/aria = parola, la parola non resta nel testo).

## Quarta revisione: tiri di danno dei mostri del GM
- **Campo esplicito** `DiceRoll.damage?: boolean` (`types/dice.ts`); `isDamageRoll` lo legge. Marcati dove nascono, in `GMMonsterStatBlock.tsx` (`roll(..., { damage: true })`, che avvolge il lanciatore): danni normali e critici degli attacchi, danni extra (persistente, schizzo), critico persistente. NON marcati: Ricarica, prove (Percezione, prova piatta), tiri salvezza, iniziativa.
- **Il tipo nell'etichetta:** le etichette dei danni dei mostri non avevano la parola del tipo, quindi non c'era nulla da trasformare in icona. Ora il danno normale e critico aggiungono « (tipo)» all'etichetta (testo nella lingua corrente) e alle `labelParts` (`{en, it}`), preso dal primo tipo della riga del danno (inglese nel mostro). Per i danni extra (persistente, schizzo) il tiro è marcato ma l'etichetta non ha il tipo: restano testo.
- **Chat GM:** il payload condiviso è l'intero tiro (`sessionRollPayload` fa il clone JSON, incluso `damage`) e `firestore.rules` per `rolls/{id}` non valida le chiavi (solo uid, id, visibility, kind, timestamp): NESSUNA modifica alle regole né al payload; i tiri vecchi senza il campo restano testo.
- **Test:** `GMMonsterStatBlock.damageIcon.dom.test.tsx` (Tira danno → tiro marcato, etichetta e parti col tipo; prova di Percezione non marcata), `GlobalDiceDisplay.damageIcon.dom.test.tsx` (mostro: icona solo da «(tagliente)», «Soffio di fuoco» resta testo; stessa etichetta «Ricarica» senza il campo: nessuna icona), `SessionPanelRolls.test.tsx` (chat: con `damage: true` icona; «Recharge» senza il campo: testo). Mirati 68 file / 893 test verdi.
- Non verificato nel browser (serve una sessione GM per la chat; la finestra dei dadi del mostro non vista dal vivo).

## Stato finale
Fatto: Colpi (formula, rune, dettaglio arma), incantesimi (repertorio, innati, oggetti), impulsi del Cinetista, forme di battaglia, blast di Barbaro e Psichico, compagni, animali, Monaco, licantropo, anteprima opzioni arma, Inventore, finestra dei dadi (etichetta e storico), scheda mostro GM, danno persistente (chip e promemoria), chat dei tiri del GM.
Non fatto di proposito: stampa, `title`/aria/log/testo copiato (restano parole), editor (select/testo), resistenze/debolezze/immunità, liste di rune, `DamageBreakdown.tsx` (non montato da nessuna parte).

## File
Nuovi: `src/components/common/DamageFormula.tsx`, `DamageFormula.dom.test.tsx`, `damageFormulaText.ts` (solo test: icona→parola). Modificati: `WeaponsPanel.tsx`, `SpellRow.tsx` (3 punti JSX + import; R4 lavora su questo file: conflitto possibile ma piccolo), e 4 test.

## Test aggiornati e motivo
Cambiati SOLO perché leggevano la parola nel testo visibile della cella danno (ora è l'aria-label dell'icona), con l'helper `damageFormulaText.ts`: `spellHealingRender.test.tsx`, `SpellRow.focusRank.test.tsx`, `SpellsPanel.castigation.dom.test.tsx`, `SpellsPanel.spellshapeEffects.dom.test.tsx`. Nessuna asserzione indebolita (stesse parole attese).
Nuovi: `DamageFormula.dom.test.tsx` (4 test: icone e title/aria-label IT, EN, «persistente» resta testo, sconosciuto/«Forza»/«Guarigione» invariati).

## Comandi
- `npx tsc -b`: 0 errori.
- vitest mirato (common, spellHealingRender, SpellRow*, SpellsPanel*, GearPanel*, touchTargets, WeaponsPanel*): 50 file, 460 test verdi.
- `npx eslint` sui 9 file toccati: 0 problemi.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2 --allow "<9 file + report>" --audit`: tsc 0, eslint 0, audit 435 test in 32 file verdi, residui/stili/CSS/i18n/dati OK. Unico KO: «area», perché le 3 immagini in `docs/report/sf2-icone-danni/` non erano nell'`--allow` (sono screenshot del report, voluti). Nessun `.css` toccato (nessuna sezione «Misure CSS»).
- Cercati altri test che leggono `damage-value`/`spell-row-damage`: solo i 4 già aggiornati, `SpellsPanel.spellModification.dom.test.tsx` (legge solo i dadi: verde) e `spellRowDamageCss.test.ts` (CSS: verde). Kit QA e `src/audit` non leggono quelle classi.

## Advisor
Consultato prima del codice (forma `DamageFormula` sulla stringa già localizzata, niente CSS, SpellRow solo nei 3 punti JSX) e prima della consegna (test fuori da `desktop`, Colpi a 375, tema, scatti). Applicato tutto tranne i punti elencati in «NON verificato».

## Browser (dev server proprio su 5247, fermato)
Fixture `Q01-guerriero-arsenale-L12` (Spada Lunga con rune fuoco/gelo/folgore/acido/sonoro attive: «2d8+7 tagliente +1d6 fuoco +1d6 gelo +1d6 elettricità +1d6 acido +1d6 sonoro») e `H-necromante-L5` con trucchetti (Spruzzo Acido «3d6 + 2 acido», Arco Elettrico, Morso Gelido, Distorsione del Vuoto), IT. Screenshot salvati:
- `docs/report/sf2-icone-danni/armi-1440-it.jpg`: riga danno a 6 icone + rune elementali, leggibile, nessuno sforamento.
- `docs/report/sf2-icone-danni/incantesimi-1440-it.jpg`: colonna «Danni».
- `docs/report/sf2-icone-danni/incantesimi-375-it.jpg`: carta mobile, nessuno scroll orizzontale (`scrollWidth` 375). Lo scatto è un po' scuro (menu mobile in sovrimpressione); le icone si leggono.
- `docs/report/sf2-icone-danni/armi-375-it.jpg`: Spada Lunga con 6 tipi a 375 px: la formula va a capo in modo pulito su 2 righe, `scrollWidth` 375, rune elementali sotto con icona. Nota: l'etichetta «DANNI:» si spezza in «DAN / NI:» perché la formula è larga (flex della riga `weapon-stat-row`); probabilmente già così prima con la formula lunga in parole, da sistemare in CSS (non toccato qui) se si vuole.
- Il tema chiaro non esiste nell'app (solo scuro): il punto «tema chiaro» del brief non è applicabile.
Fixture modificate solo nel localStorage del browser di prova (rune/slot aggiunti a mano), non nel repo.

## NON verificato
- Inglese nel browser (coperto solo dal test DOM).
- Incantesimi di rango alto / Guarigione+Danni nel browser (il Chierico della fixture ha solo slot preparati senza incantesimi di danno; coperti dai test `spellHealingRender`, `castigation`).
- Scatti 1440 ridotti a 800x500: per la leggibilità reale vale lo scatto a 375 (2x).
- Leggibilità reale di vuoto/senza tipo a 13 px (già segnalata «media» nel report icone).
- Tooltip `title` al passaggio del mouse.

## Da ricontrollare nel browser
- Riga danno dei Colpi con più tipi, IT ed EN, tema chiaro e scuro, 1440 e 375.
- Colonna «Danni» con spirituale/vuoto/senza tipo.
- Tooltip e lettore di schermo: la parola corretta sull'icona.
- Che la riga danno del Colpo non vada a capo male quando le icone sono molte.
