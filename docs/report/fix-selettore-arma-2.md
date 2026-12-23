# Effetti sull'arma scelta, secondo giro: Arma Avvelenata e i «lasciati fuori»

Branch `claude/fix-selettore-arma-2` da `lavoro/migliorie-6` (11489d0c2), PR #694.

## Esito

1. **Arma Avvelenata** (c29a30f58): Migliorata e Letale davano 1d4. Ora 2d4 e 4d4 (`rogueDailyResources.ts` `getPoisonWeaponDice`), con nome della spunta e testi del modale aggiornati. Il 2d4 è
   confermato dal Player Core; la Letale non è nei manuali .txt ed è verificata sulla sola description.
2. **Lasciati fuori**: dodici voci nuove in libreria, più la nota del critico di Armamenti Celesti e la Durezza di Blasonare l'Armamento.
3. **CD di Armamenti Celesti** calcolata nella nota: la description dice «CD di classe o degli incantesimi», la più alta (`classOrSpellDc.ts`, la stessa funzione del Soffio del Draghetto).
4. **Veleni**:
   - La scorta **non cambia numero**. Per un Ladro (prima classe o Classe Doppia) il «livello da Ladro» è il livello del personaggio; la metà del livello del multiclasse nel Player Core vale solo per i
     prerequisiti, e Foundry usa `@actor.level`.
   - Il difetto vero: chi aveva Arma Avvelenata senza essere Ladro (Assassino, Avvelenatore, Assassino della Mantide Rossa, multiclasse) non aveva né contatore né modo di applicare il veleno. Ora lo apre da
     «Meccaniche di classe → Risorse giornaliere» (`RogueDailyModal.tsx`; anche Inspired Stratagem).
   - Bastoni e Pietre Avvelenati (Guerriglia 6) dava gli stessi veleni e la scheda lo ignorava: ora ha contatore e spunta su fionde e cerbottane; con Arma Avvelenata vale su tutte le armi, senza veleni in più.

| Effetto | Cosa fa sulla scheda |
| --- | --- |
| Arma Conduttiva | arma scelta +1 e 1d6 elettricità; spunta 1d12 «bersaglio di metallo» che **prende il posto** dell'1d6; nota del critico della runa Scossa. Con la runa Scossa (anche Superiore) già sull'arma l'1d6 non si raddoppia: vale quello della runa, che si accende come sempre sulla carta dell'arma |
| Estrarre Veleno | si sceglie il livello del veleno (1–25): spunta Xd6 veleno, un tiro solo, poi l'effetto si spegne |
| Estrazione Autorevole | spunta «tira due volte, tieni il più alto» sull'attacco dell'arma scelta, poi si spegne |
| Arma Mutata | solo gli attacchi senz'armi di Arma Vivente: dado di un gradino, e portata di 3 m oppure +1 di stato al colpire |
| Goccia di Acque Convergenti | attacco senz'armi scelto (anche il Pugno): magico, con portata, acqua; nota «rune fondamentali sì, di proprietà no, niente penalità sott'acqua» |
| Trasformazione Stellare | +1 di stato al danno dell'arma; spunta «Dardo di luce stellare»: d4, forza, senza Forza |
| Temprare l'Armamento | arma +1 di circostanza al danno, oppure scudo +1 Durezza (lo riceve un PG dal Fabbro Nano: filtro «Subiti») |
| Consumare Energia (Colpo potenziato) | 1d6 del tipo scelto sul Colpo dell'arma o attacco scelto |
| Armeggiare Utile | 1d6 del tipo scelto sull'arma dell'alleato (filtro «Subiti») |
| Maniglia Fantasmagorica (Arma) | nota del critico: Abbagliato; Superiore e Maggiore: Accecato, poi immunità temporanea di 24 ore |
| Blasonare l'Antimagia | nota del critico: controbilanciare un incantesimo, rango = metà del livello per eccesso |
| Armi Splendenti | solo armi da mischia; nota del critico: Congedare Luce come reazione, nemico Abbagliato 1 round |
| Armamenti Celesti | nota del critico: TS su Tempra o Accecato 1d4 round, con la CD se la scheda ha il talento; senza, «la CD … di chi ha benedetto l'arma» |
| Blasonare l'Armamento | ora anche sullo scudo: +1 di stato alla Durezza |

## Meccanismi nuovi

- La scelta può essere uno scudo (`instanceId`) o un attacco senz'armi senza voce d'inventario (`strike:<id>`: Pugno e attacchi concessi).
- Spunte: `replacesDice` (il dado che prendono il posto esce dal tiro e dai titoli dei pulsanti), tiro doppio e danno una tantum che spengono l'effetto.
- `StrikeNote`: nota sull'esito del tiro, scritta in `errataSystem.ts` (le `Note` di Foundry vengono tolte dalla libreria); `{dc}` e `{rank}` li riempie `getWeaponEffectNotes` con i numeri della scheda.
- Durezza dagli effetti: `effectShieldHardness.ts`, letta da `getShieldDisplayStats` (pannello Difesa, opzioni, stampa).
- Anteprima del selettore: per uno scudo «Sullo scudo: … (+1 alla Durezza)».
- Effetto collaterale: Potenziamento dell'Apparizione, Arma dell'Araldo e Disarmare (successo), che valgono per «attacchi», ora propongono anche gli attacchi senz'armi.

## Lasciati fuori

| Voce | Motivo |
| --- | --- |
| Invoke Rune | vale per spadone, lancia lunga e masso del gigante delle rune: non sono oggetti che un PG possiede, e nessun PG la riceve |
| Hand of the Apprentice | è un tiro per colpire con incantesimo, non un Colpo |
| Crash Against Me | non sceglie un'arma: dà resistenza a sé e un effetto al nemico |
| Phasing Trine | ignora copertura e scudo nella CA del bersaglio, che gestisce il GM |
| Walking the Cardinal Paths | contenuto d'avventura (deciso dal coordinatore) |

Non ho aggiunto nulla per quelli già modellati altrove (elenco nel report del primo giro).

## Parti non modellate delle voci nuove

- Blasonare l'Antimagia, metà sullo scudo: **fatta dopo**, in `docs/report/fix-blasonare-scudo.md` (il selettore ora chiede arma o scudo).
- Armi Splendenti e Maniglia Fantasmagorica: attese di 10 minuti e 24 ore scritte nella nota, non contate.
- Temprare l'Armamento: la metà sull'armatura (la scheda non ha la Durezza dell'armatura).
- Goccia di Acque Convergenti: le rune di proprietà non si tolgono da sole (nota); il raddoppio della gittata sott'acqua non c'è; resta accesa finché il giocatore non la toglie.
- Arma Mutata: dura fino a fine turno, si toglie a mano.
- Dardo di luce stellare: gittata e tratti sono scritti nel nome della spunta; nessuna penalità di gittata.
- Estrarre Veleno: la perdita del veleno col fallimento critico si fa a mano.

## Nomi in italiano

Approvati dal coordinatore (vanno nell'elenco per l'utente): «Temprare l'Armamento», «Consumare Energia (Colpo potenziato)», «Dardo di luce stellare»; etichette «Arma o scudo», «Attacco senz'armi»,
«Livello del veleno», «Beneficio aggiuntivo». Coerenti con «Consumare Energia» e «Blasonare l'Armamento» del catalogo. I nomi del secondo passaggio vengono dal catalogo («Maniglia Fantasmagorica»,
«Blasonare l'Antimagia», «Armi Splendenti», «Bastoni e Pietre Avvelenati») e le note usano «controbilanciare», «rango di controbilanciamento», «Congedare».

## Checklist

1. Test rosso prima: sì per l'Arma Avvelenata e per tutto il secondo passaggio; no per le voci del primo (sotto).
2. Stringhe nelle due lingue: sì (`effects.choiceLabel.*`, `effects.choiceValue.reach|accuracy`, `effects.onShield`, `situational.situation.target:metal`, `rogue.daily.sticks`, `rogue.daily.sticksHint`).
3. Nomi inglesi e slug in italiano: le voci nuove hanno un nome italiano; l'anteprima del selettore non mostra id (test).
4. Slug e `_id`: l'arma è identificata dalla voce d'inventario o dall'id del Colpo; i talenti del veleno e Armamenti Celesti per slug e `_id`.
5. Livello: i talenti sopra il livello non danno niente; il rango di controbilanciamento e la CD seguono il livello.
6. Righe inerti nel pannello situazionale: nessuna riga.
7. Dati calcolati non salvati: si salvano solo le scelte.
8. Desktop e mobile: **non verificato** (niente browser, regola del coordinatore).
9. Doppia applicazione: la runa Scossa vera e quella di Arma Conduttiva non si sommano; due bonus di stato alla Durezza non si sommano; Bastoni e Pietre più Arma Avvelenata non raddoppiano i veleni.
10. Report = codice: sì.
11. Regole e casi limite: dalle description; manuali consultati per l'Arma Avvelenata e per la scorta (Player Core).
12. Advisor: consultato sul meccanismo, a lavoro finito e prima del secondo passaggio.
13. Estensione ad altri oggetti: le tre voci «solo note», Consumare Energia e Armeggiare Utile; i due talenti che danno veleni giornalieri.
14. Test dell'area: sì (sotto).
15. Tutte le strade dello stesso dato: carta, tiro e titoli dei pulsanti, note dell'esito; Durezza da un solo lettore; la sezione dei veleni è un solo componente per il modale del Ladro e quello nuovo.
16. Collisioni e doppioni: due armi uguali restano distinte (test).

## Test visti rossi prima del fix

- `rogueDailyResources.test.ts`: dadi di Migliorata e Letale; Bastoni e Pietre Avvelenati.
- `weaponChoiceEffects.lasciatiFuori.test.ts`, secondo passaggio: 11 rossi (tre note, tre nomi, CD di un marziale, di un incantatore, senza talento).
- `RogueDailyModal.dom.test.tsx`: rosso (il modale non c'era).
- La prima parte di `weaponChoiceEffects.lasciatiFuori.test.ts` è scritta dopo il codice. Alla prima corsa era rossa su un solo difetto vero (Trasformazione Stellare senza nome italiano).

## Test e comandi

- Nuovi: `weaponChoiceEffects.lasciatiFuori.test.ts`, `RogueDailyModal.dom.test.tsx`.
- Aggiornati: `weaponChoiceEffects.test.ts` (Goccia e Arma Mutata provate a parte; la firma del Colpo conta le note), `rogueDailyResources.test.ts`, `activeEffects.test.ts` (55 subiti),
  `effectSuggestions.test.ts` (conteggi), `__fixtures__/effectsWithoutSource.ts` (+2).
- Audit: `loader.fidelity` (due regole della Goccia ignorate con motivo), `rangeRules.known.ts`, `ruleCoverage`, `ruleFields.known.ts` (conteggi delle voci della scelta dell'arma, primo e secondo giro: solo
  campi di presentazione, ordine di Foundry ed effetti sui tiri altrui).
- `ruleFields` resta rosso per `GrantItem.allowDuplicate`, che non è di questo lavoro (viene dalla PR 687; la correzione è nel branch `claude/fix-avviso-375`, non ancora unito).
- Sullo stato unito con `lavoro/migliorie-6` (01d2d02e1):
  - test:guardie: esito verde con gli audit, circa 9 minuti (90 file / 5041 test e 30 saltati; audit 12 file / 160; isolati 3 file / 14).
  - `check:delegato --base origin/lavoro/migliorie-6`: residui, stili, i18n, dati intatti, `tsc -b` 0 errori, eslint 0 problemi, fixture QA e 55 file di test dei file cambiati verdi.
- **Non lanciati**: suite completa, `audit:effects` intero, build.

## Da ricontrollare nel browser

Schede di partenza. **G**: Guerriero 12, Forza +4, Spada Lunga, Pugnale, Scudo d'Acciaio imbracciato. **C**: personaggio Carnedeforme col talento Arma Vivente (artigli). **L**: Ladro 16 con un pugnale.
Gli effetti si accendono da «+Bonus → Effetti».

| Scheda | Passi | Atteso |
| --- | --- | --- |
| L con Arma Avvelenata, senza Migliorata né Letale | applicare un veleno, aprire il Colpo del pugnale | spunta del veleno con 1d4 |
| L con Arma Avvelenata Migliorata | come sopra | spunta con 2d4; il tiro con la spunta aggiunge 2d4 veleno |
| L con Arma Avvelenata Letale | come sopra | spunta con 4d4 |
| Guerriero 8 con Dedizione dell'Assassino e Arma Avvelenata (IT e EN, 1440 e 375: il modale è nuovo) | «Meccaniche di classe» | si sceglie tra «Guerriero» e «Risorse giornaliere»; lì «veleni rimasti 8/8»; «Applica veleno» → 7/8 e spunta 1d4 sul Colpo della Spada |
| Guerriero 6 con Dedizione della Guerriglia e Bastoni e Pietre Avvelenati, Fionda, Cerbottana e Pugnale | «Meccaniche di classe → Risorse giornaliere», applicare, aprire i tre Colpi (IT e EN, 1440 e 375) | etichetta «Bastoni e Pietre Avvelenati: veleni rimasti» 6/6 → 5/6; spunta 1d4 sulla Fionda e sulla Cerbottana, non sul Pugnale |
| G | «Arma Conduttiva» sulla Spada | Spada: attacco +1, danno con +1d6 elettricità; Pugnale invariato; dopo un critico la nota della runa Scossa |
| G, effetto sopra | spuntare «bersaglio con armatura di metallo o fatto di metallo», tirare il danno | nel titolo del pulsante e nel tiro c'è 1d12 elettricità e **non** c'è l'1d6 |
| G | «Estrarre Veleno» sulla Spada, livello 3 | spunta 3d6 veleno; dopo il tiro del danno con la spunta l'effetto non c'è più |
| G | «Estrazione Autorevole» sulla Spada, spuntare, tirare l'attacco | due d20, tiene il più alto; l'effetto si spegne |
| C | «Arma Mutata», «+1 di stato ai tiri per colpire» | il selettore propone solo gli artigli; dado 1d4 → 1d6, attacco +1; Pugno invariato |
| C | «Arma Mutata», «Portata di 3 m» | artigli con portata, attacco invariato |
| G | «Goccia di Acque Convergenti» sul Pugno, tirare l'attacco | Pugno con magico, portata, acqua; nota sulle rune; Spada invariata |
| G | «Trasformazione Stellare» sulla Spada | danno +1; spunta «Dardo di luce stellare (18 m, arcano, forza)»: con la spunta il danno è d4 forza senza il +4 di Forza |
| G | «Temprare l'Armamento» (Subiti) sullo Scudo d'Acciaio | pannello Difesa: Durezza 5 → 6; effetto acceso «Sullo scudo: Scudo d'Acciaio (+1 alla Durezza)» |
| G | «Blasonare l'Armamento» sullo Scudo, poi anche «Temprare l'Armamento» sullo Scudo | Durezza 6, poi 7 |
| G | «Temprare l'Armamento» sulla Spada | danno Spada +1; Durezza invariata |
| G | «Maniglia Fantasmagorica (Arma)», versione base, sulla Spada; tirare l'attacco con un critico; poi versione Superiore | nota «Abbagliato»; con la Superiore «Accecato … 24 ore»; niente sul Pugnale |
| G (livello 12) | «Blasonare l'Antimagia» sulla Spada, critico | nota con «rango di controbilanciamento 6»; il selettore chiede arma o scudo (`fix-blasonare-scudo.md`) |
| G con un arco | «Armi Splendenti» | il selettore non propone l'arco; sull'arma scelta, col critico, nota «Congedare … Abbagliato» |
| Guerriero 16 col talento Armamenti Celesti | «Armamenti Celesti» sulla Spada, critico (IT e EN, 1440 e 375) | nota «tiro salvezza su Tempra contro la CD N», con N uguale alla CD di classe della scheda |
| G (senza il talento) | come sopra | la nota dice «di chi ha benedetto l'arma», senza numero e senza graffe |
| G | «Consumare Energia (Colpo potenziato)», tipo Fuoco, sulla Spada | +1d6 fuoco solo sulla Spada |
| G | «Armeggiare Utile» (Subiti), tipo Freddo, sul Pugnale | +1d6 freddo solo sul Pugnale |
| G con la runa Scossa sulla Spada, accesa sulla carta | «Arma Conduttiva» sulla Spada; poi spuntare «bersaglio … di metallo» e tirare il danno | un solo +1d6 elettricità (non due); con la spunta 1d12 elettricità al posto dell'1d6 |
| G | «Arma Conduttiva» e «Consumare Energia (Colpo potenziato)» (Fuoco) sulla Spada, spuntare il metallo, tirare il danno | restano 1d6 fuoco e 1d12 elettricità; l'1d6 elettricità non c'è; il dado 3D del fuoco ha il colore del fuoco |
| G | «Temprare l'Armamento» sullo Scudo, guardare tutti i Colpi | nessun Colpo cambia (neanche un colpo con lo scudo, se c'è) |
| G | aprire il selettore di «Arma dell'Araldo», «Potenziamento dell'Apparizione», «Disarmare (successo)» | oltre alle armi c'è il Pugno |
| G a 375 px e in inglese | aprire il selettore di «Temprare l'Armamento» e di «Estrarre Veleno» | etichette «Arma o scudo» / «Weapon or shield», «Livello del veleno» / «Level of the poison»; nessuno scorrimento orizzontale |

## Decisioni richieste

1. **Scorta dei veleni, diversa dalla richiesta**: chiesto «livello da Ladro», il numero è rimasto il livello del personaggio. Per un Ladro i due coincidono. Per chi non è Ladro i testi letti non definiscono un
   livello da Ladro (la metà vale solo per i prerequisiti, Foundry usa `@actor.level`): usare il livello del personaggio è una mia interpretazione. Consiglio di tenerla.
2. Metà sullo scudo di Blasonare l'Antimagia: modellarla (bonus ai tiri salvezza contro la magia a scudo alzato)? Consiglio sì, in un lotto a parte.

## Seguiti non miei

- Nessuno.
