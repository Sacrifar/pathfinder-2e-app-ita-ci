# Lotto H6, munizioni e rune virtuali (L5, L6 di triage-251)

## Esito
Fatto, in attesa del via del coordinatore per `test:guardie` (esito in fondo alla sezione «Comandi eseguiti»). Branch `claude/lotto-h6-munizioni-rune` da `origin/lavoro/migliorie-6` (con H1, #175). Il worktree è `h6`, annidato dentro il worktree di H3 (il sandbox rifiutava un fratello; un percorso più lungo falliva su Windows con «Filename too long»: vedi «Lezioni»).

## File e comportamento
**L5, Magnetic Shot (Lesser / Moderate / Greater)**
- Decisione di tavolo (consultato l'advisor): **caricare la munizione sulla carta del Colpo a distanza è attivarla**. Il giocatore la sceglie quando la usa, come le altre munizioni caricate; nessuna riga nuova nel pannello.
- `loadedAmmo.ts`: la munizione è offerta nel menu delle munizioni (prima no: nessuna regola `AdjustStrike`); `applyLoadedAmmo` le dà il tratto (`ItemAlteration` deadly-d8 / d10 / d12: tiene il dado più grande, mai due) e i **dadi d'arma extra 2 / 3 / 4** nel campo nuovo **`ammoExtraDice`** del Colpo.
- Perché un campo e non `damage`: con `damage` = «3d6» il rune striking non dava i suoi dadi (`getStrikingDice` non li dà a chi ha più di un dado proprio), quindi Fionda striking + Lesser tirava 3d6 invece di 4d6. `getWeaponDamageParts` ([pf2e-math.ts](src/utils/pf2e-math.ts)) li somma dopo il rune; `baseDice` di `weaponOptionalModifiers` li conta per le spunte «per dado».
- `getLoadedAmmoAttackModifiers` (agganciata in `weaponOptionalModifiers`): spunta d'attacco **+1 / +1 / +2 di circostanza** con la condizione dei dati `target:trait:metal` (in italiano «Metallo» da `rollAtomLabel`), nome italiano della munizione; mai sempre accesa.
- K16: `isAmmoTraitRule`, `isAmmoExtraDiceRule`, `isStrikeBoostAmmo` per le 6 occorrenze.

**L6, rune virtuali con interruttore**
- Gloom Blade e Frost Fair Yanyuedao: `itemAlterationRuneNotRead` lascia passare gli atomi `lighting:` e `environment:` (sono l'interruttore dell'oggetto stesso); `collectSituationalEffects` crea la riga del pannello (gruppo `strike-runes`, testo «L'arma agisce come se avesse: Runa Potenza +2, Runa Colpitore»), e `strikeAlterationRunes` alza le rune a spunta accesa, per massimo, mai la somma. Chiave nuova `situational.situation.environment:severe-cold` (la luce fioca c'era già) e `situational.kind.strike-runes`, EN e IT.
- Berserker's Cloak (e Greater): i Colpi `animal-instinct-*` ricevono il tag `instinct-unarmed-strike` (solo per il lettore delle rune) e prendono +2 greater striking. I Colpi della postura prima NON ricevevano rune virtuali (ramo anticipato di `getEquippedStrikeItems`): ora, se una regola le alza, le rune si risolvono come per gli altri Colpi (Bendaggi prima, poi il massimo voce per voce, flag `runesResolved`).
- Core Cannon: la libreria degli effetti scarta le `ItemAlteration` e salva la scelta come «Compendium…(+2)», non come `weapon-potency-2`: la runa di potenza è letta a mano dalla scelta dell'effetto acceso (`coreCannonRune.ts`, `coreCannonPotency`) e unita per massimo nel ramo finale di `getEquippedStrikeItems`. Nessuna runa scelta = nessuna runa.

## Altri lettori controllati
Carta del Colpo e dado (`getStrikeLine`, `buildWeaponStrikeViews`), spunte (`getWeaponOptionalModifiers`), pannello situazionale, stampa (stesse viste). Mobile: stessi componenti. Il pannello situazionale ha solo la riga delle rune con interruttore (attiva davvero un numero, non esiste altrove). `situationalToggleCoverage.audit` e `importCycles` verdi come file singoli.

## Comandi eseguiti
- `lottoH6MunizioniRune.test.ts` (28 test), `loadedAmmo`, `strikeAlterationRunes`, `strikeResolvedRunes`, `damageDiceOwnRules`, `persistentStrikeRolls`, `persistentDamageBonus`, `damageDiceOverrides`, `sf2ColpiLacune`, `grantedStrikesRange`, `barbarianAnimalInstinct`, `pf2e-math`, `weaponStrikeView`, `specificRunes`, `effectChoiceLabels`, `situationalNoChange`, `situationalToggleCoverage.audit`, `importCycles` (`maxForks=2`): verdi.
- `tsc -b`: 0 errori; ESLint sui file toccati: 0 errori.
- Audit `ruleCoverage` (config audit): «non coperte nei tipi parziali» = **98**; nessuna delle cinque fonti (Magnetic Shot, Gloom Blade, Frost Fair, Berserker's Cloak, Core Cannon) compare più in `uncovered` (17 occorrenze di triage: 6 + 2 + 2 + 4 + 3). Il numero di base di `lavoro/migliorie-6` non l'ho misurato (un secondo worktree non era consentito): atteso 115 = 98 + 17.
- `test:guardie` verde (vedi in fondo); `check:delegato` senza `--audit`: vedi sotto.

## Checklist
1. Test rosso prima del fix: sì per tutto (17 rossi alla prima corsa; striking + Magnetic rosso anche con la prima implementazione, che metteva i dadi in `damage`).
2. Stringhe EN e IT: sì (3 chiavi; nomi italiani delle rune da `FUNDAMENTAL_RUNES`, della munizione da `equipment.it.json`).
3. Nomi inglesi in italiano: la condizione `target:trait:metal` diventa «Metallo» (`rollAtomLabel`); nome della munizione in italiano sulla spunta (`nameIt`/`sourceIt`).
4. Slug e `_id`: la munizione e l'arma si trovano per `id` del catalogo; il Colpo di Core Cannon per prefisso `granted-core-cannon-`; i Colpi dell'istinto per `animal-instinct-`.
5. Livello: il Colpo dell'istinto nasce solo con Furia e istinto animale; i dadi di Magnetic Shot dipendono dal modello (Lesser 2, Moderate 3, Greater 4), non dal livello.
6. Righe inerti del pannello: la nuova riga cambia le rune dell'arma; niente riga per Magnetic Shot né per Core Cannon (la scelta sta sull'effetto).
7. Dati calcolati non salvati: `ammoExtraDice` e le rune virtuali stanno solo sulla copia del Colpo; niente nell'inventario.
8. Desktop e mobile: stessi componenti; da vedere nel browser.
9. Doppia applicazione: i dadi extra di Magnetic Shot non sono anche una spunta del danno (testato: nessuna spunta `damage`); le rune sono sempre per massimo.
10. Il report dice ciò che fa il codice: sì (conteggi dal JSON di K16 e dai test).
11. Regola dal manuale: description dei JSON letta (Magnetic Shot, Gloom Blade, Frost Fair Yanyuedao, Berserker's Cloak, effetto Core Cannon); manuali .txt non riletti.
12. Advisor: consultato dopo la prima implementazione; ha fatto emergere quattro cose, tutte corrette (vedi «Advisor»).

## Test visti rossi prima del fix
- `lottoH6MunizioniRune.test.ts` › tutti i test dei quattro gruppi L5/L6 e dei rilevatori (17 rossi alla prima corsa: munizione non offerta, riga a 1d6, nessuna spunta d'attacco, nessuna riga del pannello, rune senza il tag dell'istinto, Core Cannon senza rune, rilevatori `property:*`).
- `› con una runa striking sull'arma i dadi si sommano (1 + 1 + 2 = 4d6)` e `› la finestra dei dadi tira gli stessi dadi`: aggiunti dopo il consiglio dell'advisor; il primo era rosso con la prima implementazione (3d6: il rune striking spariva), corretto con `ammoExtraDice`.
- Dopo la revisione di #177: `lottoH6DadiUnSoloLettore.test.ts` › «anche con il filtro allargato, la regola senza dado resta fuori da ammoDamageRules»: rosso senza l'esclusione di `isAmmoExtraDiceRule` in `ammoDamageRules` (simula con un mock il filtro allargato di H5), verde con.
- Mai rossi (conferme): `› senza il mantello i Colpi dell'istinto non hanno rune`, `› non caricata: la fionda resta 1d6`, `› nessun'altra arma prende le rune dalla spunta`, `› nessuna runa scelta`, `› con i Bendaggi …` (Mantello + Bendaggi: già giusti grazie alla risoluzione in due tempi), `› la spunta sopravvive al ricalcolo`.
- Test esistente cambiato per requisito: `strikeAlterationRunes.test.ts` › «non coperte»: Gloom Blade, Frost Fair e Berserker's Cloak ora sono lette; restano non coperti formule, oggetti scelti al tavolo e un tag mai dato. Il valore di Frost Fair nel mio test (4d8, non 5d8) l'avevo sbagliato io: glaive d8 + 3 dadi.

## Misure CSS
Nessun CSS toccato.

## Da ricontrollare nel browser
A 1440 e 375, in IT e in EN:
- Carta del Colpo a distanza con Magnetic Shot caricata: dadi (3d6 su Fionda), tratto deadly nei badge, spunta «+1 contro il metallo» sul tiro per colpire (nome italiano), menu delle munizioni.
- Pannello situazionale con Gloom Blade impugnata e Frost Fair Yanyuedao: riga con interruttore e testo delle rune; la carta cambia a interruttore acceso.
- Barbaro dell'istinto animale in Furia con Berserker's Cloak (anche con Bendaggi): rune sulla carta di fauci e artigli.
- Automaton con Core Cannon: scelta della runa sull'effetto e potenza sul Colpo.

## Non verificato
- «Attivata» = caricata: chi carica la munizione e non la attiva (1 azione) vede comunque dadi e deadly sulla riga. Voluto per il tavolo, ma è una scelta.
- Instinct Crown e Animalistic Brutality (tratti con lo stesso tag) restano non letti: il tag è dato solo al lettore delle rune.
- Il Colpo concesso senza il flag di rune risolte (altri Colpi di postura) resta com'era se nessuna regola ne alza le rune.
- Misura del conteggio K16 di base: vedi «Comandi eseguiti».

## Advisor
Una consultazione dopo la prima implementazione. Ha segnalato: (1) rune virtuali nel ramo della postura calcolate prima dei Bendaggi (corretto: risoluzione in due tempi + test dei Bendaggi); (2) la spunta doveva sopravvivere al ricalcolo (test aggiunto, verde); (3) coperture K16 false allargando `STRIKE_TAGS_GIVEN` (tolto: il tag vale solo per il lettore delle rune; grep sui dati: lo usano anche Instinct Crown e Animalistic Brutality, che restano non letti); (4) Magnetic Shot con runa striking (ha rivelato il bug dei dadi: campo `ammoExtraDice`). Confermata la scelta «caricata = attivata».

## Lezione nuova / Candidato hook / Candidato strumento
- Lezione nuova: `docs/lezioni/` — su Windows un worktree annidato due volte fa fallire il checkout («Filename too long» sui bestiari); serve `git config core.longpaths true` e il worktree va tenuto un solo livello dentro quello di partenza. (Ho impostato `core.longpaths true` nella configurazione condivisa del repo.)
- Candidato hook: `cat > file <<EOF` verso `src/` → Write (l'hook l'ha già bloccato una volta in questa sessione).
- File di altri: ho toccato `strikePropertyRules.ts` (area di H5) solo in `itemAlterationRuneNotRead` e nella costante `INSTINCT_UNARMED_STRIKE_TAG`; `grantedStrikeAlterations.ts` non è toccato; `weaponOwnRules.ts` esporta `predicateConditions` e basta.

test:guardie: esito verde, exit 0 in 117 s, dopo il merge con `origin/lavoro/migliorie-6` (con H2): 36 file main + 8 audit + 1 isolato; K16 «non coperte nei tipi parziali» = 68 (nel merge sono entrati anche i lotti H1 e H2, quindi non è confrontabile con il 98 di prima). Il primo tentativo era fallito (script senza `node_modules` nel worktree): collegamento a quello del worktree padre.
