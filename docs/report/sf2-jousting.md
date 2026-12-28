# sf2-jousting: tratto Giostra e Jousting Mount

Branch `lavoro/sf2-jousting` (base `lavoro/seguiti-finali-2`), due commit, nessun push.

## Esito

- **Punto 1, tratto Giostra** (7c1bc0b27): `jousting-dN` entra nel calcolo dell'arma. A una mano il dado di danno è quello del tratto (Lancia d8 → d6), sia in `calculateWeaponDamage` che nella scomposizione (`calculateDamageBreakdown`); il tasto 1H/2H compare per ogni arma col tratto; il bonus di circostanza ai danni pari ai dadi dell'arma è una **spunta sul tiro di danno** (`trait-jousting`), mai fissa.
- **Punto 2, Jousting Mount** (482f5bd0f): la spunta del talento aggiunge `jousting-dN` (un passo sotto il dado) alle armi a due mani; da lì valgono dado a una mano e spunta del danno.
- Termini italiani: nessuno nuovo. «Giostra» (tratto), «in sella», «arma a due mani», «cavalcatura apocalittica», «Cavalcatura da Giostra» (nome del talento) esistevano già nei dati.

## Regola verificata sui manuali

Player Core 1, tratti delle armi (p. 282), tratto jousting: l'arma è adatta al combattimento in sella; se sei in sella e ti sei mosso di almeno 10 ft (3 m) con l'azione prima dell'attacco, bonus di circostanza ai danni pari al numero di dadi di danno dell'arma; inoltre in sella puoi impugnarla a una mano, e il dado di danno diventa quello elencato (Lancia: «jousting d6»). Cambiare impugnatura è parte dell'azione di Montare. Coerente con il codice di riferimento Foundry (`PCAttackTraitHelpers.adjustWeapon`: `handsHeld === 1` → dado del tratto) e con la descrizione di tutte le armi con il tratto (lancia, lancia da guerra, lancia d'alicorno, lancia del comandante di cavalleria, lancia del capitano cavaliere, lancia esplosiva, lancia radiosa, lancia del Raggio del Sole): tutte `1d8`, a due mani, `jousting-d6`.
Jousting Mount (War of Immortals): «mentre cavalchi la tua cavalcatura apocalittica, qualsiasi arma a due mani che impugni ottiene il tratto giostra con un dado di un passo inferiore al dado di danno dell'arma». Foundry: ItemAlteration sulle armi `item:usage:hands:2` con la spunta `jousting-mount`: d12 → d10, d10 → d8, d8 → d6, d6 → d4, nulla per un d4.

## Scelte

- **Impugnatura**: riusa il tasto 1H/2H esistente (`wielded.hands`, quello del tratto two-hand). La scheda non sa se sei in sella: l'impugnatura a una mano è la scelta del giocatore, come in Foundry. `hasTwoHandTrait` ora vale anche per `jousting-dN`; `WeaponsPanel` non è stato toccato (legge `hasTwoHand` da `getStrikeLine`).
- **Spunta del danno**: in `weaponTraitTicks.ts` accanto a Vigorosa; bonus = dadi dell'arma (striking, ABP compresi), circostanza, selettore `damage`, mai armata da sola. Promemoria in italiano con «3 m», non «10 ft». Sul critico si raddoppia con il resto; il dado letale resta d8 a una mano (non segue il dado del tratto).
- **Jousting Mount**: «arma a due mani» = `weapon.hands === 2` (uso dell'arma), non l'impugnatura in corso: passando a una mano l'arma tiene il tratto che le consente quella presa. Nessun tratto per un d4 o per un'arma che ha già un jousting (Lancia): niente secondo tratto. Vale per **ogni** arma a due mani, anche a distanza (balestra, arbalest, archibugio: 76 nei dati): il talento dice «qualsiasi arma a due mani» e la regola Foundry non ha predicato di mischia (voce `anyStrike` in `STRIKE_TRAIT_TOGGLES`; di default le spunte di tratto valgono solo in mischia). Non è un'azione singola: la spunta resta accesa tra i Colpi.
- **Presa che non resta bloccata** (`strikeData.ts`): se la spunta si spegne con lo spadone a 1H, il tratto sparisce e il tasto 1H/2H sparirebbe lasciando `wielded.hands = 1` (letto anche da Magus Hybrid Study e da Exemplar). Ora il tasto compare anche per un'arma a due mani per uso che in questo momento è a una mano, e riporta a 2H.
- **Opzioni personalizzate**: il passo di dado (`increaseDiceSteps`) alza anche `jousting-dN`, come già faceva con `two-hand-dN` (il dado del tratto è il dado della presa).
- **Audit** `situationalToggleCoverage.audit.test.ts`: la riga `jousting-mount|jousting-mount` è **tolta** da KNOWN_MISSING, non riscritta come «eccezione: gestito altrove». Il Jousting Mount ora è un gruppo del pannello (voce in `STRIKE_TRAIT_TOGGLES`, come Colpo di ritorno e Danza Ribaltante), quindi è coperto; il test che vieta le righe vecchie lo richiede (una riga «eccezione» su un talento coperto sarebbe rossa).

## File toccati

Codice: `src/utils/weaponJousting.ts` (nuovo, foglia), `strikeTraitToggles.ts`, `strikeData.ts`, `weaponOptionalModifiers.ts`, `components/desktop/WeaponsPanel.tsx`, `weaponTraitTicks.ts`, `pf2e-math.ts`, `damageBreakdown.ts`, `weaponCalculations.ts`, `weaponCustomOptions.ts`, `i18n/en.ts`, `i18n/it.ts`. Test: `sf2Jousting.test.ts` (nuovo, 15), `sf2JoustingMount.test.ts` (nuovo, 12), `sf2JoustingPresa.test.ts` (nuovo, 12), `situationalToggleCoverage.audit.test.ts`. Nessun file del ricalcolo, nessun tipo cambiato.

## Correttivo della revisione (1 media, 2 basse)

- **Media, la presa a una mano vale solo in sella**: la scheda non ha uno stato generale «in sella» (cercato «mounted», «mount» e «riding» in `src/utils`, `src/types` e `src/components`, senza limite sui risultati: restano solo talenti specifici del Campione sulla cavalcatura, compagni animali e cicli di vita React; e tra i RollOption dei talenti solo `jousting-mount`, `heal-mount` e `dismounting-strike`, nessuno è lo stato «in sella»). L'unica spunta «in sella» è quella del Jousting Mount stesso («in sella alla cavalcatura apocalittica»): non l'ho usata come condizione della nota, perché la presa a una mano della Lancia vale con qualsiasi cavalcatura. La presa 1H resta una dichiarazione del giocatore e viene detta chiaramente. Per le armi col tratto Giostra (anche dal Mount), non per le altre: titolo e `aria-label` del tasto 1H/2H = «Impugnatura: a una mano solo in sella» (en «Grip: one hand only while mounted»), e a una mano sotto l'arma una riga «A una mano: solo in sella (tratto Giostra)» (en «One hand: only while mounted (jousting trait)»). `getStrikeLine` espone `gripTitle` e `gripNote`; `WeaponsPanel` li mostra. Chiavi `weapons.joustingGrip` e `weapons.joustingOneHandNote`. Test sull'etichetta in en e it, su Lancia, arma col tratto dal Mount e armi senza il tratto (spada bastarda, spadone, spada lunga: titolo di sempre, nessun avviso).
- **Bassa, test con la presa vera**: `sf2JoustingPresa.test.ts` passa dalla riga del Colpo (`getStrikeLine` con presa 1H e 2H e rune striking/greater/major): stesso numero di dadi con le due prese, d6 a una mano e d8 a due, letale d8 con i suoi dadi, spunta con lo stesso bonus. Mutazione (presa ignorata): rossi 2 test di questo file, oltre agli 8 già noti.
- **Bassa, dado delle spunte critiche del Campione**: `getWeaponOptionalModifiers` ha ora l'opzione `hands` (1 o 2) e passa a `getChampionCriticalDiceModifiers` il dado della presa (nuova `weaponGripDamage` in `weaponJousting.ts`: dado two-hand a due mani, dado jousting a una). `WeaponsPanel` la passa nelle due chiamate (finestra dadi e spunte della scheda). Senza `hands` resta il dado grezzo (comportamento di prima). Test: Campione 20 con Instrument of Zeal, spada bastarda d12 a 2H / d8 a 1H, Lancia d8 a 2H / d6 a 1H, spada lunga invariata, e `weaponGripDamage` uguale al dado di `calculateWeaponDamage` per sei armi e due prese. Limite noto: non entra il dado dello Studio del Magus (`getMagusStudyDamageDie`), come prima.

## Unione con la base

`lavoro/seguiti-finali-2` era avanzato di 10 commit mentre lavoravo. Ho fatto l'unione nel branch (commit `merge: lavoro/seguiti-finali-2 in sf2-jousting`): **un solo conflitto**, la riga `jousting-mount|jousting-mount` di KNOWN_MISSING (la base ne aveva cambiato il motivo in «dipende dal lotto tratto jousting», qui la riga esce dall'elenco). Dopo l'unione: test, tsc, eslint e check rifatti sullo stato combinato.

## Prove

- Test scritti prima: 19 rossi su 25 prima del codice (gli altri 6 erano difetti dei test stessi: modificatore «+4» nella stringa, maiuscola, arma sintetica riletta dal catalogo, corretti).
- Prova di mutazione: tolto il controllo `hands === 2` del Mount → rosso il test «solo le armi a due mani» (1 test); tolto il controllo dell'impugnatura nel dado → rossi 8 test. Ripristinati.
- I due test aggiunti dopo la revisione (Mount su arma a distanza, presa bloccata) erano rossi prima della correzione.
- Casi coperti: dado a 1/2 mani per ogni livello di striking (rune e ABP), scomposizione e riga della scheda concordi, Lancia da Guerra, armi senza il tratto invariate (spada lunga, spadone, spada bastarda con two-hand-d12), dado letale invariato, critico (bonus 1 → 2, 3 → 6, letale non raddoppiato), passo di dado personalizzato, tratto del Mount per ogni dado (d12 d10 d8 d6 d4), arma già con jousting, arma a una mano / arco / spada bastarda a due mani senza tratto, tratto che resta passando a una mano, talento salvato per slug e per `_id` Foundry, sotto il livello del talento, nessuna azione singola, gruppo nel pannello e testi en/it.

## Comandi eseguiti

- `npm install`, `npm run generate:pf2e-data` (i dati generati non erano nel worktree).
- Correttivo: `sf2JoustingPresa.test.ts` 8 rossi su 12 prima del codice (gli altri 4 sono guardie di regressione sulla presa, provate con la mutazione); poi 57 file / 2125 test mirati verdi (sf2*, championBlessings, weaponOptionalModifiers, situational*, damageBreakdown, pf2e-math, strikeData, importCycles, rawFeatsReads, featSlug*, WeaponsPanel, stampa, `__reference__`, champion*), `tsc -b` 0, `eslint` 0.
- Vitest (2 fork), a stato finale dopo l'unione (prima del correttivo): i due file nuovi + audit coperture → 35 verdi; poi 77 file / 2364 test (3 skipped già presenti): damageBreakdown, pf2e-math, weaponCustomOptions*, weaponOptionalModifiers, weaponCriticalDamage, tutti `sf2*`, situational*, strikeMap, strikeData, importCycles, rawFeatsReads, featSlug* (audit), tutta `__reference__`, monk*, fighter*, magus*, featProficiencies, WeaponsPanel e foglio di stampa: tutti verdi.
- `tsc -b` 0 errori; `eslint` sui file cambiati 0 problemi.
- `check:delegato --base lavoro/seguiti-finali-2` con `--allow` dei 17 file di sopra (dopo il correttivo): **VERDE** (area, residui, stili, i18n, dati, tsc, eslint).

## Non verificato

- Il cablaggio del `title` e dell'`aria-label` del tasto 1H/2H in `WeaponsPanel` (la riga del Colpo con `gripTitle`/`gripNote` è provata, il DOM no: nessun test del pannello).
- Suite completa e browser. Il tasto 1H/2H e il testo del danno non sono stati visti sullo schermo.
- La Lancia nei personaggi di riferimento (`__reference__`): nessuno la usa; `readSheet` passa `false` come impugnatura (a una mano) e leggerebbe d6 su una lancia, ma nessuna specifica la contiene.

## Misure CSS

- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; regola messa in `src/styles/desktop.css`, subito sotto `.two-hand-toggle`, perché il pannello armi (`.weapon-card`, `.weapon-controls`, `.two-hand-toggle`) vive lì e `desktop.css` è caricato da `bootstrap.tsx`: nessun file nuovo da importare. Niente `!important`, niente `style={{}}` nuovo (la nota era uno stile in linea con valori fissi, ora è la classe `.weapon-grip-note`); gli stili in linea già presenti nel pannello (promemoria del Ranger e altri) non sono stati toccati. Margine con il token `--space-1` (4 px), stesso valore di prima; `font-size: 0.85em` come prima.
- Elementi toccati: `.weapon-grip-note` (riga sotto il nome dell'arma nella scheda armi, solo con un'arma a tratto Giostra impugnata a una mano).

| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| .weapon-grip-note | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser |

Resa attesa identica a prima (stessi valori, `0.85em` e 4 px verticali, come il promemoria del Ranger accanto); da confermare nel browser a 1440 e a 375 px.

## Da ricontrollare nel browser

1. Equipaggia una Lancia (a due mani di default, `1d8`): compare il tasto 1H/2H; passa a 1H: il danno diventa `1d6` (con striking `2d6`), a 2H torna `1d8`.
2. Apri il tiro di danno della Lancia: c'è la spunta «Giostra» con il promemoria «In sella, dopo esserti mosso di almeno 3 m…» e bonus pari ai dadi (+1, +2 con striking); armandola il critico raddoppia il bonus e aggiunge il dado letale d8.
3. Un personaggio con Cavalcatura da Giostra (Cavaliere dell'Apocalisse 14): nel pannello situazionale c'è la spunta; accesa, uno spadone (1d12) mostra il tratto Giostra (d10) e il tasto 1H/2H; a 1H il danno è `1d10`; una spada lunga o una Lancia restano come prima.
4. Spada bastarda a due mani con la spunta accesa: nessun tratto Giostra (è un'arma a una mano per uso).
5. Spadone con la spunta accesa e presa a 1H, poi spegni la spunta: il tasto 1H/2H resta e riporta a 2H (danno `1d12`).
6. Balestra (2 mani) con la spunta accesa: tratto Giostra d6, tasto 1H/2H presente.
7. Lancia: passando il mouse sul tasto 1H/2H il titolo dice «Impugnatura: a una mano solo in sella»; a 1H compare sotto l'arma la riga «A una mano: solo in sella (tratto Giostra)», a 2H sparisce. Spada bastarda: titolo «Modalità a due mani», nessuna riga.
8. Scheda armi, Lancia a 1H, a **1440 e a 375 px**: la riga `.weapon-grip-note` («A una mano: solo in sella (tratto Giostra)») sta sotto l'arma, a capo se serve, senza scroll orizzontale né sovrapposizioni con i tasti 1H/2H e del tiro; stessa resa dei promemoria del Ranger (carattere piccolo, 4 px sopra e sotto).
9. Campione con Strumento di Zelo: sul tiro di danno critico di una Lancia a 1H la spunta dà 1d6, a 2H 1d8; spada bastarda 1d8 a 1H, 1d12 a 2H.

## Advisor

3 consultazioni.
1. Prima di scrivere: approccio confermato, con quattro trappole poi rispettate (il Mount legge `hands` dell'arma e non l'impugnatura; chiamanti che passano `false`; riga dell'audit da togliere e non da riscrivere come «eccezione»; modulo foglia senza import del calcolo).
2. A lavoro finito e committato: tratto confermato; due correzioni, entrambe applicate: (a) il Mount era solo in mischia mentre il talento dice «qualsiasi arma a due mani» e la regola Foundry non limita (ora vale anche a distanza, test con balestra e arbalest); (b) la presa poteva restare bloccata a 1H se la spunta si spegneva (ora il tasto resta per un'arma a due mani tenuta a una mano, test). Più: riportare nel messaggio l'unione con la base e la riga tolta dall'audit.
3. Dopo il correttivo della revisione: codice giusto; chiesto di non affermare «nessuno stato in sella» senza la ricerca completa (rifatta, vedi sopra), di rilanciare `check:delegato` con i 17 file, di far passare la presa vera al test della spunta (`hands` 1 e 2, fatto) e di segnalare che Vicious Swing e Brutal Finish (`fighterStrikeModifiers.ts`) costruiscono i dadi dal dado grezzo `weapon.damage` (stessa classe del dado del Campione, non toccato).

## Per il coordinatore

- Stessa classe del dado del Campione, **non toccata**: Vicious Swing e Brutal Finish (`fighterStrikeModifiers.ts`) costruiscono i dadi extra dal dado grezzo `weapon.damage`, quindi una Lancia a una mano dà d8 e una spada bastarda a due mani d8. Eventuale lavoro a parte.
- Il talento Jousting Mount è esso stesso la spunta «in sella alla cavalcatura apocalittica»: decidi tu se, quando è accesa, debba zittire la nota «a una mano: solo in sella».
- Il pet «Cavallo» (`src/data/pets.ts`, beneficio di supporto Carica) menziona il tratto giostra («+2 per dado sul bonus del tratto»): non è modellato, è un promemoria descrittivo. Non toccato. Eventuale lavoro a parte: ritoccare il valore della spunta `trait-jousting` quando il beneficio è attivo.

## Lezioni

- `sed -i` è bloccato dall'hook del repo: i file si modificano solo con Edit/Write (vale anche per le sostituzioni ripetute, si usa `replace_all`).
- Una riga di test che passa dal catalogo (`getEquippedStrikeItems`) rilegge l'arma per id: per provare armi sintetiche (dado diverso) si chiama direttamente `getStrikeTraits`.
