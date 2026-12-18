# fix-oggetti-forme: gli oggetti che lanciano una forma di battaglia

## Esito

Fatto. Branch `claude/fix-oggetti-forme` (base `01d2d02e1`, `lavoro/migliorie-6`), commit `b858fb44c` (dati e logica), `9ff477b31` (interfaccia, guardia, schede QA), `5cf325d0a` (report). PR in bozza: https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/697

Prima: chi aveva questi oggetti non vedeva né l'incantesimo né la linguetta Forma. Ora la linguetta c'è, con la fonte «Oggetto», la famiglia, il rango e il limite dell'oggetto.

## File e comportamento

- `src/data/spellGrantingItemsForms.ts` (nuovo): 28 oggetti nel registro degli oggetti che concedono incantesimi. Tutti `listOnly`: l'incantesimo è dell'oggetto e non entra mai tra quelli del personaggio.
- `src/data/spellGrantingItems.ts`, `src/utils/recalcSpells.ts`, `itemGrantedSpellList.ts`, `spellListData.ts`: limite dell'oggetto (`form`), rango da metà livello (The Tyrant), consumabili (una copia per uso), `needsSpellcasting` per i cuori di incantesimo (spellheart).
- `src/utils/itemBattleForms.ts` (nuovo): unico lettore «quali forme danno i miei oggetti» (registro, bacchette, pergamene, bastoni).
- `src/utils/battleFormTab.ts`, `battleFormState.ts`: fonte `item` (famiglie, ranghi, PF temporanei dell'oggetto, nessun tetto di rango del personaggio).
- `src/components/desktop/BattleFormTab.tsx` (anche mobile): menu «Quale oggetto», opzioni ristrette, nota dell'oggetto, tasto del d10 (Riserva Martellosangue), pergamene e consumabili usati all'attivazione.
- `src/components/desktop/spells/InnateSpellsTab.tsx`: le righe che si consumano dicono «si usa dalla linguetta Forma» al posto di «Lancia».
- `src/data/errataSystem.ts` (`fixKnownStaffList`), `src/utils/staves.ts`: il Fluid Form Staff (Major) cita Plant Form con un collegamento a `familiar-abilities`; corretto in lettura (GM Core: «6th cursed metamorphosis, dragon form, plant form»).
- `src/i18n/en.ts`, `it.ts`: 7 chiavi `battleForm.*`.
- Guardia `src/data/spellGrantingItemsForms.census.test.ts`, aggiunta a `scripts/test-guardie.mjs`.
- Fixture QA `OF1`, `OF2` (`src/utils/__fixtures__/qaFixturesOggettiForme.ts`; il costruttore ha il campo `grantChoice`).
- `docs/MAPPA-APP.md`: riga sugli oggetti con forma.

### Gli oggetti registrati (regola dalla description)

| Oggetto | Cosa dà | Frase della description | Condizione |
|---|---|---|---|
| Bag of Cats | Animal Form 3, solo gatto, 1/giorno | «3rd-rank Animal Form but must use the cat battle form» | in inventario |
| Cloak of the Bat / Greater | Pest Form 4, 1/giorno / senza limite | «casting a 4th-rank Pest Form spell on you» | investito |
| Curious Teardrop | Elemental Form 7, metallo, 1/giorno | «7th-rank Elemental Form (metal elemental only)» | investito |
| Robe of Stone | Elemental Form 5, terra, 1/giorno | «transforming you into an earth elemental» | investito |
| Scarab Cuirass | Pest Form 1 | «You can only become a scarab beetle» | investito |
| The Tyrant | Dragon Form a metà livello (min. 6), 1/giorno | «half your level, rounded down (minimum 6th level)» | investito |
| Wyrm's Wingspan Greater / Major | Dragon Form 6 / 8, 1/giorno | «into the type of dragon represented by the tattoo» | investito |
| Tooth and Claw Tattoo ×3 | Animal Form 3 / 4 / 5, l'animale scelto sull'oggetto | «the animal that matches your tattoo» | investito |
| Golden Blade of Mzali | Elemental Form 7, fuoco, 1/giorno | «choosing fire as the form's trait» | in inventario |
| Pistol of Wonder | Dinosaur Form 4, triceratopo | solo il risultato 58 della tabella d% | in inventario |
| Saurian Spike ×3 | Dinosaur Form 4 / 5 / 7, 1/giorno | «You cast … Dinosaur Form» («Cast a Spell») | incantatore (o Ingannare Oggetto Magico) |
| Clay Sphere (Major) | Plant Form 5, 1/giorno | «You cast Plant Form» («Cast a Spell») | incantatore (o Ingannare Oggetto Magico) |
| Elemental Fragment ×3 | Elemental Form 5 / 6 / 7, elemento scelto sull'oggetto | sei varietà, una per piano | consumabile |
| Spirit Bulb ×3 | Plant Form 5 / 6 / 7 | «eat it to have it cast a … Plant Form spell affecting you» | consumabile |
| Bloodhammer Reserve | Animal Form 2 a caso (d10) | «you transform into a random animal battle form» | consumabile |
| Bloodhammer Reserve Select / Black Label | Animal Form 2 / 4 a scelta, 10 / 20 PF temporanei | «you can choose which battle form you take» | consumabile |
| Tea Fancies | Pest Form 1 | «with the effects of Pest Form» | consumabile |

Bastoni (letti dalla loro lista, nessuna voce nel registro): Animal, Arboreal, Atmospheric, Beast, Cythbikian, Dragonprism, Fluid Form, Hell Staff (Devil Form), Lini's Leafstick, Lyrakien, Spore Shephard's, Nature's Cunning, Desert Winds, Fey, Verdant, Wyrm Drinker. Limiti dalle note: «air only», «air or fire only», «arboreal type only» (`STAFF_FORM_LIMITS`).

Il censimento trova 64 oggetti, gli stessi contando i file JSON e i dati caricati dall'app (confronto fatto una volta).

### Esclusi (lista chiusa nella guardia)

| Oggetto | Motivo |
|---|---|
| Collar of Inconspicuousness | la forma va sul compagno animale che lo indossa; la linguetta Forma è del PG |
| Fanged (Greater) / (Major) | effetto di metamorfosi proprio, non lancia l'incantesimo |
| Feral Linguist / (Greater) | catalizzatore usato lanciando Animal Form da un'altra fonte |
| Pyrite Rat, Wondrous Figurine (Golden Lions, Jade Serpent, Onyx Dog, Rubber Bear) | «in animal form» detto della creatura, nessun incantesimo |

## Comandi eseguiti (con risultato)

- Test dell'area (89 file: forme, oggetti con incantesimi, bastoni, bacchette, pergamene, pannello incantesimi, errata, parità IT/EN, glossario, distanze): 1033 verdi, 1 rosso. Il rosso era `staves.catalogo.test.ts` («13 elencati, 14 risolti»): leggeva la lista del Fluid Form Staff (Major) senza l'errata; ora la legge come `staves.ts` e passa.
- `qaFixtures`, `strikeDamageCaratterizzazione`, `recalcIdempotent`, stampa e catalogo bastoni: 8 file, 2782 verdi, 30 saltati.
- `BattleFormTab.itemSources.dom`, `itemBattleForms`, censimento: verdi.
- `formeTestiIt`, `itDictionaryEnglishScan`, `nomiIncantesimiNelleDescrizioni`, `featPlanCache.recalc`, visibilità della scheda Incantesimi, stampa degli incantesimi, fonti delle evocazioni: 10 file, 114 verdi.
- `npx tsc -b`: pulito. `eslint` sui file toccati: 0 errori (1 avviso già presente in `errataSystem.ts`, `test-guardie.mjs` ignorato dal lint).
- `__snapshots__/strikeDamage.json`: solo righe aggiunte. Oltre a OF1 e OF2 sono entrate SF1-SF4, schede già nella base e assenti dall'istantanea (il test sarebbe stato rosso anche senza questo lavoro).

Dopo l'unione con la #695:
- Test delle forme (24 file: linguetta Forma, forme di battaglia, oggetti, censimento): 342, verdi dopo aver compilato `NO_RANK_IN_TEXT`.
- `npm run check:delegato -- --base origin/lavoro/migliorie-6`: **VERDE** (29 file; tsc, eslint, parità IT/EN, fixture QA, 18 file di test dei file cambiati; controllo d'area saltato per mancanza di `--allow`).
- `npm run test:guardie` con l'audit: **tutto verde** in 445 s.

## Checklist

1. Test rosso prima del fix: sì, vedi sotto.
2. Stringhe in entrambe le lingue: sì (en.ts, it.ts, `noteIt` per ogni oggetto); i test DOM leggono le righe in italiano.
3. Nomi inglesi nell'interfaccia italiana: nessuno nelle stringhe nuove; metri (9 m) nella nota della Robe of Stone.
4. Slug e `_id`: n.a. per il formato; il registro è per `_id` dell'oggetto, che è l'id del caricatore (la guardia lo prova su ogni oggetto).
5. Livello: sì per The Tyrant (rango da metà livello, minimo 6).
6. Righe inerti nel pannello situazionale: n.a., il pannello non è toccato.
7. Dati calcolati non salvati: sì; si salvano solo usi (`grantedSpellCasts`), quantità e stato della forma.
8. Desktop e mobile: sì; `BattleFormTab` e `SpellsPanel` (che monta gli Innati) sono usati sia dal layout desktop sia da `SheetTabContent`; ricette sotto a 1440 e 375.
9. Doppia applicazione: sì; gli incantesimi di questi oggetti non entrano in `knownSpells` (`listOnly`), quindi non si lanciano anche con gli slot.
10. Il report dice quello che fa il codice: sì; i limiti sono in «Non verificato».
11. Regola dal manuale: GM Core, attivazione «Cast a Spell» («You must have a spellcasting class feature to Activate an Item with this activation»), pergamene («If no rank is listed…»), Fluid Form Staff; per gli oggetti la frase in tabella.
12. Advisor: consultato prima di implementare e prima della consegna.
13. Estensione ad altri oggetti: sì, una riga per oggetto in tabella; la guardia prova ognuno.
14. Test di tutta l'area: sì (vedi comandi).
15. Tutte le strade dello stesso dato: lettori di `getItemGrantedSpellEntries` controllati: Innati, stampa (`printSpells`, le righe con quantità come le pergamene), visibilità della scheda Incantesimi, evocazioni (`summonSources`, nessuna evocazione aggiunta), `itemBattleForms`.
16. Collisioni: la riga di un consumabile non è nascosta da un innato dello stesso incantesimo; una voce nella linguetta per copia, incantesimo e limite.

`check:delegato` e `test:guardie`: lanciati dopo l'unione con la #695, al via del coordinatore (esito in fondo a «Comandi eseguiti»).

## Test visti rossi prima del fix

- `src/utils/itemBattleForms.test.ts`: 21 rossi su 22 contro un lettore vuoto.
- `src/components/desktop/BattleFormTab.itemSources.dom.test.tsx`: 5 rossi su 6 prima dell'interfaccia (il sesto, «Lancia» sul Sacco di Gatti, passava già con la sola parte dati).
- `src/data/spellGrantingItemsForms.census.test.ts` › «ogni oggetto dà la forma…»: togliendo il registro, rosso con 28 oggetti.

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser

A 1440 e a 375, in italiano e in inglese. Fixture da `scripts/qa/fixtures`.

1. **OF1-guerriero-oggetti-forme-L12**, linguetta «Forma»: c'è. Menu «Forma»: Forma Animale e Forma Elementale (nessuna Forma di Parassita: il Mantello non è investito).
2. OF1, Forma Animale, variante «Forma Animale (Gatto)»: «Quale oggetto» ha Sacco di Gatti, Riserva Martellosangue, Riserva Martellosangue Selezione. Col Sacco di Gatti: rango 3, nota «solo la forma da gatto» e «Segna l'uso con «Lancia» nella scheda Incantesimi.». Con una variante diversa dal gatto il Sacco non è tra gli oggetti.
3. OF1, Riserva Martellosangue: tasto «Tira 1d10» che apre i dadi; «Attivando la forma l'oggetto si consuma».
4. OF1, Riserva Martellosangue Selezione: riquadro PF temporanei 10 prima di attivare; «Attiva forma»: PF temporanei 10, l'intestazione dice «Oggetto», l'oggetto sparisce dall'inventario e la forma resta. «Termina»: PF temporanei tolti.
5. OF1, Forma Elementale: «Elemento» ha solo Acqua; attivando, i Frammenti in inventario passano da 2 a 1.
6. OF1, Inventario: investi il Mantello del Pipistrello. La linguetta Forma offre anche Forma di Parassita, rango 4.
7. OF1, Incantesimi › Innati: la riga del Sacco di Gatti ha «Lancia» (1/1 → 0/1, torna col riposo); le righe di Frammento e Riserve dicono «si usa dalla linguetta Forma» e non hanno «Lancia». A 375 la scritta non deve uscire dalla riga.
8. **OF2-druido-bastoni-forme-L12**, linguetta «Forma»: Forma Animale («Bastone Animale (Maggiore)», ranghi 3 e 5), Forma Elementale solo Aria («Bastone Atmosferico (Superiore)», rango 5), Forma di Dinosauro («Punta Saurica (Superiore)», rango 5).
9. In inglese: «Which item», «Switching the form on uses the item up.», «Mark the use with “Cast” in the Spells tab.», «used from the Form tab».

Le voci di menu delle ricette 2, 5 e 8 sono lette da un test sulle due schede (`BattleFormTab.itemSources.dom.test.tsx`).

## Non verificato

- Nessuna prova nel browser (il brief la vuole solo per riprodurre un difetto): layout a 375 del menu in più e della scritta sulla riga.
- Suite completa, build, audit degli effetti fuori da quello di `test:guardie` (anche gli scanner di `src/audit` che leggono le schede nuove, `k9ParityLib` e `testoItScenari`).
- Oggetti impugnati, cuori di incantesimo e consumabili contano appena sono in inventario: l'app non ha lo stato «fissato» per i cuori di incantesimo.
- Gli oggetti personalizzati restano come prima (fonte «Incantesimo»).
- Un personaggio che prende una forma da un oggetto non ha più l'elenco di ripiego con tutte le forme.

## Unione con la #695 (dopo la revisione)

`lavoro/migliorie-6` (`ee0b55146`) unita nel branch.

- Conflitti in `BattleFormTab.tsx`, `battleFormTab.ts`, `battleFormState.ts`, `qaFixtures.ts`: tenute le due fonti (`tempHp` e rango libero per gli oggetti, durata senza scadenza e ranghi dei talenti). Le scelte offerte vengono da `getBattleFormChoices` (talenti), ristrette dall'oggetto.
- U1: i due filtri `sources.join()` sono diventati `coveredVariants`: senza incantesimo, Forma Indomabile o talento con la forma propria, si offre una variante se almeno una fonte la copre. Test `['feat','item']` in `itemBattleForms.test.ts` (Animal Shape più Sacco di Gatti, e il caso di due fonti entrambe limitate, che coi dati di oggi non esiste ed è provato sulla funzione).
- Fuori lista: «Wonder Shot» → «Colpo della Meraviglia» in `equipment-combat.it.json`.
- Guardia: rango e frequenza di ogni oggetto del registro confrontati con la sua description. Tutti coincidono. Gli oggetti senza rango nel testo (valgono il minimo) sono nella lista chiusa `NO_RANK_IN_TEXT` (8). Provata con Sacco di Gatti a rango 4 e settimanale: rossa su entrambi. Bastoni, bacchette e pergamene non hanno rango scritto a mano e restano fuori.

## Sovrapposizioni

- **S** (#695): unita, vedi sopra.
- **V** (`innateSpellSources*`): non toccato.
- `src/utils/__snapshots__/strikeDamage.json` e `__fixtures__/qaFixtures.ts`: ogni ramo che aggiunge schede QA può andare in conflitto lì (si rigenera con `-u`).

## Decisioni (opzione consigliata, da confermare)

1. Testi italiani nuovi: «Quale oggetto», «si usa dalla linguetta Forma», «Colpo della Meraviglia» (Wonder Shot, come «Pistola della Meraviglia»), e le note degli oggetti.
2. Dalla linguetta si consumano solo pergamene e consumabili; per gli altri l'uso si segna con «Lancia», come per ogni incantesimo.
3. Il tipo di drago del Wyrm's Wingspan si sceglie nella linguetta, non è bloccato sull'oggetto.
4. Pistol of Wonder inclusa anche se la forma esce solo con 58 sul d%.

## Lezione nuova / Candidato hook / Candidato strumento

Nessuna.

## Seguiti proposti (fuori da questo lavoro)

Gli altri incantesimi degli stessi oggetti non sono registrati: Summon Animal (Bag of Cats), Summon Elemental (frammenti), Summon Plant or Fungus (bulbi), Gouging Claw e Cursed Metamorphosis (cuori di incantesimo), Ferrous Form e Curse of Lost Time (Curious Teardrop), le ali del Wyrm's Wingspan e del Mantello del Pipistrello.
