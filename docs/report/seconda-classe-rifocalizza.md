# Seconda classe (Dual Class), PR 10: Rifocalizzare, Snarecrafter, Comandante, incantesimi di focalizzazione

## Esito
Branch `claude/seconda-classe-rifocalizza`, PR in bozza verso `lavoro/migliorie-6` (unito a 4f2f38eb6, che corregge anche `Reanimator.dom.test.tsx`). `check:delegato` senza `--audit`: tutti i controlli verdi (tsc, eslint, i18n, fixture QA, test dei file cambiati). `test:guardie`: una guardia rossa (`featLevelReaders.audit.test.ts`: due chiamate nuove senza filtro di livello in `spellSources.ts`), corretta nel codice con `getEffectiveFeats` e rilanciata da sola, verde; il resto della corsa era verde (82 file nella principale, audit e isolati).

Secondo giro: le tre funzioni mancanti (Oracolo, Snarecrafter, fonte seguita), da rivedere nell'intervallo `354eb981c..HEAD`.

## File e comportamento
Rifocalizzare e riserva:
- `druidGaps.ts`, `wizardBond.ts`, `psychicAmps.ts`: Primal Focus, Bonded Focus e il recupero dello Psichico valgono con la classe come seconda (`hasClassFeatureOf`).
- `focusCalculator.ts`: i punti della seconda classe si leggono dalla vista di qualunque seconda classe. Il Campione seconda classe ora dà il suo punto (prima 0).
- `RestModal.tsx`: la spunta «solo amp» c'è anche con lo Psichico seconda classe.
- `RestModal.tsx`, `monkSimpleFeats.ts`: Domain, Warden's, Meditative, Conflux e Grave Focus riempiono la riserva (mancavano anche con una classe sola).
- `RestModal.tsx`, `en.ts`, `it.ts`: Conflux Wellspring (3) e Crimson Oath Devotion (2) con la spunta «Ho speso almeno N Punti Focalizzazione dall'ultima Rifocalizzazione», già accesa come quella dello Psichico, visibile solo se mancano almeno N punti.
- `necromancerThralls.ts`: il pulsante Rifocalizza del Negromante usa il massimo della riserva unica, non quello dei soli incantesimi del Negromante (prima con la Classe Doppia recuperava 1 invece di 2).

Incantesimi di focalizzazione di Campione, Monaco e Ranger come seconda classe (richiesta aggiunta dal coordinatore):
- `championDevotion.ts`, `archetypeSpellFeats.ts`: devozione, Hero's Defiance e Vindicator's Mark arrivano anche dalla seconda classe.
- `spellSources.ts`: la seconda classe senza slot ha la sua fonte `secondary-class` (sua tradizione, caratteristica, grado) con gli incantesimi col suo tratto e quelli dati dai suoi talenti (Deity's Domain).
- `recalcSpells.ts`: se la prima classe non ha una fonte propria, il blocco prende tradizione e caratteristica della seconda.
- La riserva resta una, al massimo 3.

Snarecrafter e Artigianato:
- `craftingSlots.ts`: le regole con predicato contano solo se la scheda lo soddisfa. La sostituzione con Sopravvivenza (`class:ranger`) si applicava a chiunque.
- `sheetTabs.ts` `hasCraftingTab`: contano le classi attive (con la variante spenta una seconda classe rimasta sulla scheda non conta più; Alchimista e Inventore seconda classe contano).

Comandante: ricontrollato (CD di classe su Intelligenza ai livelli 1, 9 e 19, folio con Tactical Expansion, talenti nella finestra, Shield Block una volta, iniziativa con Warfare Lore). Era a posto: solo test (`commanderDualClass.test.ts`). Linguetta delle Tattiche, tattiche nelle armi e riga del folio sono già corrette nella #655.

Tre funzioni mancanti trovate nel primo giro e corrette qui (richiesta del coordinatore):
- Oracolo: `RestModal.tsx` il Rifocalizzare del Riposo abbassa «vincolato dalla maledizione» di 1, con l'Oracolo prima o seconda classe; a riserva piena e maledizione attiva il pulsante resta acceso, con una riga che lo dice (`rest.refocusCurse`). `necromancerThralls.ts`: lo stesso nel Rifocalizza del Negromante, anche dalla finestra della seconda classe.
- `OracleModal.tsx`: i due pulsanti «Rifocalizza» diventano «Togli 1» (`oracle.curseCorrection`, `oracle.curseCorrectionHint`): correzione a mano, per non far scendere il valore due volte.
- Snarecrafter: `prereqValidator.ts` per i talenti dell'archetipo il Ranger (prima o seconda classe) usa Sopravvivenza al posto di Artigianato. `errataSystem.ts` toglie «Snare Crafting» dai prerequisiti della Dedica (la dà la Dedica stessa): vale per tutte le schede, non solo con la Classe Doppia. `craftingSlots.ts`, `CraftingPanel.tsx`: la linguetta Creazione mostra la CD di classe da confrontare con quella delle trappole (`snares.classDC`; con due classi la più alta).
- Fonte seguita: `spellSources.ts` la seconda classe incantatrice prende anche gli incantesimi di focalizzazione dati dai suoi talenti (Hymn of Healing del Bardo, Domain Acumen dell'Oracolo prendevano i numeri della prima). Le dediche «la tradizione dei tuoi incantesimi» seguono ancora la prima classe.

## Test cambiati (non solo aggiunti)
- `sheetTabs.test.ts` «accepts Ranger as a secondary class»: ora accende `dualClass` e controlla anche il caso spento (prima si aspettava che contasse con la variante spenta).
- `monkSimpleFeats.featId.test.ts`: i rilevatori passano da 80 a 81 (`hasMeditativeFocus`).
- `focusOnlySecondClass.test.ts` (nuovo) crea il blocco incantesimi come il builder (`initializeSpellcastingForClass`) prima del ricalcolo: col solo ricalcolo un Mago appena creato nel test aveva il blocco su Carisma.

## Regole
- Gamemastery Guide pp. 192-193 (Classe Doppia): si aggiunge tutto di ciascuna classe, privilegi compresi.
- Riserva di Focalizzazione unica, al massimo 3. Con più modi di recupero vale il più grande, non la somma (indicazione del brief).
- Talenti «Focus»: description nei dati, «completely refill your focus pool» o «regain all your Focus Points». Conflux Wellspring e Crimson Oath Devotion chiedono di aver speso almeno 3 o 2 punti.
- Grave Spells: 2 punti distruggendo uno schiavo; lo fa già la finestra del Negromante.
- Maledizione dell'Oracolo (Player Core 2, riga 8153 del .txt, e `oracular-curse.json`): si resta vincolati finché si Rifocalizza, che abbassa il valore di 1; non si toglie in altro modo. Rifocalizzare chiede solo di avere una riserva.
- Snarecrafter Dedication (Player Core 2, riga 13009 del .txt): «Prerequisites trained in Crafting» e «You gain the Snare Crafting feat»; riga 12998: il Ranger usa Sopravvivenza «for all prerequisites and functions of feats from this archetype».

## Checklist
1. Test rosso prima del fix: sì, con le eccezioni dichiarate sotto.
2. Stringhe in entrambe le lingue: sì. Chiavi nuove in EN e IT: `rest.spentFocusRefocus`, `rest.refocusCurse`, `oracle.curseCorrection`, `oracle.curseCorrectionHint`, `snares.classDC`.
3. Nomi inglesi nell'interfaccia italiana: sì. Le stringhe nuove non contengono nomi di talenti.
4. Slug e `_id`: sì. Nel Riposo i test salvano il talento col `_id`; il Negromante con lo slug; i rilevatori riconoscono entrambi.
5. Livello: sì. Devozione ai livelli 1, 9, 19; i cinque talenti «Focus» provati anche sotto il loro livello.
6. Righe inerti nel pannello situazionale: n.a. Il pannello non è toccato; la spunta nuova è nel Riposo e cambia il recupero.
7. Dati calcolati non salvati: sì. La vista della seconda classe non si salva; la spunta del Riposo è solo stato della finestra.
8. Desktop e mobile: sì. `RestModal` è una sola finestra; da guardare a 1440 e 375.
9. Doppia applicazione: sì. I recuperi si confrontano col massimo, mai sommati (test Psichico: 2, non 1 + 2).
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: sì per la Classe Doppia (pagine sopra) e le description dei dati. Pagine del manuale dei singoli talenti «Focus» non riportate: vale la description.
12. Advisor: sì, consultato prima di chiudere (vedi «Advisor»).
13. Estensione ad altri talenti: sì. Ogni talento «Focus» è un caso del test; trovati scorrendo le description di `feats` e `class-features`.
14. Test di tutta l'area: sì. 84 file (fonti, devozione, classi) e 116 file (riposo, focalizzazione, classi) verdi, poi i file ritoccati.
15. Tutte le strade dello stesso dato: sì. Fonte dell'incantesimo seguita in `getFocusSpellSource` → `getFocusSpellStats` (CD e attacco della scheda Incantesimi) e nel blocco salvato.
16. Collisioni e doppioni: sì. La fonte della seconda classe ha l'id `secondary-class` già usato dagli incantatori e non si aggiunge se la seconda classe è già incantatrice; provate le coppie di due classi senza slot nei due ordini.

## Test visti rossi prima del fix
- `rifocalizzaDualClass.test.ts`: Primal Focus, Bonded Focus, Psichico, punto del Campione.
- `RestModal.dualClass.dom.test.tsx`: spunta dello Psichico; i cinque talenti «Focus», Conflux Wellspring, Crimson Oath Devotion. I due casi Primal e Bonded dalla finestra sono stati scritti dopo il fix delle util (rossi nel test delle util). Il caso con una classe sola (Negromante), la variante spenta e il livello sotto soglia sono stati aggiunti dopo il fix: sono controlli di non regressione.
- `necromancerThralls.test.ts` «Refocus in Dual Class»: rosso (1 invece di 2).
- `snarecrafterDualClass.test.ts`: due rossi.
- `focusOnlySecondClass.test.ts`: gli 11 casi iniziali rossi; poi rosso l'incantesimo di dominio di Deity's Domain (numeri del Mago). Le quattro coppie di due classi senza slot erano già verdi.
- `commanderDualClass.test.ts`: mai rosso, il Comandante era già a posto.
- Tre funzioni mancanti: maledizione nel Riposo (Mago + Oracolo e Oracolo + Mago restava 2; a riserva piena niente pulsante), Snarecrafter (prerequisiti rifiutati, nessuna CD), Hymn of Healing e Domain Acumen nella seconda classe (numeri arcani del Mago). Aggiunti dopo il fix, come non regressione: maledizione nel Rifocalizza del Negromante, Ranger + Mago con Initiate Warden, tradizione nella riga dell'incantesimo.

## Comandi eseguiti (con risultato)
- `vitest` mirati (`maxForks=2`): 84 file, 1195 verdi; 116 file, 1562 verdi; file ritoccati dopo l'advisor: verdi.
- `vitest --config vitest.isolated.config.ts gameDataModuleScan`: 2 verdi (`spellSources.ts` ha import nuovi).
- `importCycles`: verde.
- `check:delegato` senza `--audit`: tsc 0 errori, eslint 0 problemi, fixture QA verde.
- `src/audit/*.known.ts`: nessuna voce sui difetti corretti.
- `test:guardie` (turno del PC): 4745 verdi e 1 rosso nella principale (corretto, vedi «Esito»), audit 160 verdi, isolati 14 verdi.
- Per le tre funzioni mancanti: 79 file che importano i moduli toccati, 1522 verdi e 1 rosso (il test del Rianimatore, poi corretto in `lavoro/migliorie-6`); `gameDataModuleScan` e `importCycles` verdi; `check:delegato` senza `--audit`: vedi «Esito».

## Da ricontrollare nel browser
1. Mago + Campione livello 5, Classe Doppia accesa, divinità con fonte di guarigione. Scheda Incantesimi: Imposizione delle Mani ha CD e attacco su Carisma (divini), l'intestazione del Mago resta arcana su Intelligenza, riserva 2.
2. Guerriero + Monaco livello 5 con Qi Spells nello slot della seconda classe: l'incantesimo qi compare, su Saggezza. Variante spenta: sparisce.
3. Mago + Druido livello 12 con Primal Focus, riserva a 0, Riposo → Rifocalizzare: riserva piena.
4. Psichico + Magus livello 18 con Conflux Wellspring, riserva a 0: la spunta «almeno 3» c'è, in italiano, e va a capo bene a 1440 e 375.
5. Guerriero + Campione, Campione come seconda classe: linguetta Incantesimi presente.
6. Guerriero + Oracolo livello 5, maledizione a 2, riserva piena: Riposo → Rifocalizzare è acceso, c'è la riga «Vincolato dalla Maledizione 2…», dopo il clic il valore è 1.
7. Finestra dell'Oracolo (1440 e 375): il pulsante dice «Togli 1» e il suggerimento si legge.
8. Ranger (anche come seconda classe) livello 8 con Snare Specialist e Snarecrafter Dedication, linguetta Creazione: due righe di trappole preparate e una sola riga della CD di classe.

## Non verificato
- Nessuna prova nel browser; suite completa, audit e build non lanciati.
- `test:guardie` non rilanciata per intero dopo la correzione di `spellSources.ts`: solo la guardia rossa e i test delle fonti.

## Trovato e non toccato
- `refocusKi` (`monkKiPool.ts`) e `refocusEsoterica` (`thaumaturgeArchetype.ts`) non hanno chiamanti: codice morto.

## Advisor
Consultato prima di chiudere. Cambiato:
- coppie di due classi senza slot (già a posto, ora provate);
- incantesimo di dominio di Deity's Domain: era un difetto, corretto;
- tradizione del blocco col Vindicator e CD/attacco mostrati dalla scheda: asserzioni aggiunte;
- test dei talenti «Focus» rinominato, con variante spenta, livello sotto soglia e un caso a classe sola;
- `gameDataModuleScan`, `check:delegato` e liste note dell'audit controllati.

Consultato di nuovo per le tre funzioni mancanti: aggiunti il giro del Negromante dalla finestra della seconda classe e la tradizione nella riga dell'incantesimo; cercati gli altri «Rifocalizza» (solo codice senza chiamanti) e gli altri lettori di `followsClassCasting` (solo `spellSources.ts`).

## Lezioni / candidati
Nessuna lezione nuova.
