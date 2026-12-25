# sf2-presa-residui: i residui del dado della presa

Branch `lavoro/sf2-presa-residui` (base `lavoro/seguiti-finali-2`), nessun push. I punti 1 e 2 stanno nello stesso commit perché toccano le stesse righe di `weaponOptionalModifiers.ts` (`gripWeapon` serve a entrambi) e non si separano senza un commit intermedio rotto; i punti 3 e 4 hanno un commit ciascuno.

**Cambio di comportamento visibile (Rissoso):** una Katana (e ogni arma marziale con dado di catalogo d6 e dado two-hand maggiore) impugnata a due mani perde la spunta Furtivo del Ladro Rissoso che aveva con il dado di catalogo. Lettura semplice della descrizione («apply any abilities that alter the damage die size first»).

## Esito

1. **Passi di dado** (585256a89): nuova `getGripWeaponDamage` in `weaponCalculations.ts` (non in `weaponJousting.ts`: è una foglia che `pf2e-math.ts` importa, e il passo vuole `calculateWeaponDamage`: sarebbe un ciclo). Il dado si ricava dalla STESSA `calculateWeaponDamage` del danno base, quindi include tutto ciò che quella applica: tratto two-hand / Giostra, Humble Strikes, Studio del Magus (Albero Contorto), Shield Warfare, Everstand Stance. I dadi sono quelli dell'arma (`weapon.damage`), non quelli con le rune striking (che `getWeaponDamageDiceCount` aggiunge già); un danno senza dado torna invariato. `weaponOptionalModifiers.ts` costruisce `gripWeapon` con quel danno e lo dà a Vicious Swing, Brutal Finish, Pugno da un Pollice / Fendente della Tigre, Megaton Strike, ikon dell'Esemplare, Strumento di Zelo/Strage.
2. **Rissoso** (stesso commit): il requisito è sul dado come impugni l'arma (vedi sotto). `getSneakAttackStrikeModifiers` e `getRogueCriticalSpecializationModifiers` ricevono `gripWeapon`; `rogueRacket.ts` e `rogueSneakAttack.ts` non hanno avuto bisogno di modifiche.
3. **Mated Birds con arma legata** (8faac756f): in `WeaponsPanel.tsx` `strikeWeapon.damage` è il dado della presa (`getGripWeaponDamage`), per i dadi sempre attivi `classStrike.dice`: nel percorso del pannello li legge solo Mated Birds con arma legata (Megaton Strike è una spunta opzionale e passa già da `weaponOptionalModifiers.ts`, punto 1).
4. **Spunta armata che resta con i dadi vecchi** (3b4bb6195): **era vero**. Provato con il percorso vero (finestra dadi, `DiceRollerProvider.openDiceBoxWithWeapon`): Vicious Swing armato a 2H (`2d12`), cambiata la presa e riaperta la finestra, restava armato l'oggetto vecchio (`2d12`) e il tiro del danno lo usava. Correzione in `beginWeaponWindow` (`optionalRollStore.ts`): le spunte armate di quell'arma sono sostituite per intero da quelle appena mostrate (stesso id; nessun confronto campo per campo, perché un tiro legge anche MAP, tipo, dimezzamento sul mancato e regole di grado); quelle che l'elenco non mostra più restano disarmate come prima. Nessun'altra lettura delle spunte dell'arma fuori dalla finestra (le spunte armate dell'arma le legge solo `GlobalDiceDisplay`), quindi non serve ricalcolare al tasto della presa.

## Rissoso: dado dell'arma come la usi, non di catalogo

Descrizione (class feature Ruffian, Player Core): «This benefit doesn't apply to a simple weapon with a damage die greater than d8 or a martial or advanced weapon with a damage die greater than d6. (Apply any abilities that alter the damage die size first.)» Il dado che conta è quello dopo le capacità che ne cambiano la taglia, cioè il dado con cui usi l'arma: con la presa a due mani una Katana (marziale, d6 di catalogo, two-hand d10) non è più valida; a una mano sì. Una Lancia (marziale, d8 di catalogo, Giostra d6) è valida a una mano e non a due. Le armi agili e finesse restano valide con qualsiasi dado (regola standard, non del Rissoso); le armi senza tratti di presa non cambiano. Senza la presa data resta il dado di catalogo (come prima).

Chiamanti: `canSneakAttackWithWeapon` ha un solo chiamante di produzione (via `getSneakAttackStrikeModifiers` e `getRogueCriticalSpecializationModifiers`, entrambi da `weaponOptionalModifiers.ts`); `calculateSneakAttackDamage` e il suo wrapper non hanno chiamanti fuori dai test.

## Passi di dado: dove stanno (grep `stepDamageDie|stepDieSize|dice-faces|DICE_FACES` su `src`)

- **Dentro `calculateWeaponDamage`** (quindi dentro `getGripWeaponDamage`): tratto two-hand, Giostra, Studio del Magus (`getMagusStudyDamageDie`), Shield Warfare ed Everstand Stance (Scudo: Boss/Punte), Humble Strikes (`stepDamageDie`).
- **Già in `weapon.damage` a monte** (`getEquippedStrikeItems`: innovazione dell'Inventore con i suoi passi e il dado two-hand dinamico, Deadly Simplicity del Chierico, alterazioni del Monaco, passi di dado delle opzioni personalizzate, Presa Agile dello Scudo): la `weapon` che arriva a `weaponOptionalModifiers` li ha già, e `getGripWeaponDamage` parte da lì.
- **Applicati dopo, non sul dado dell'arma**: `impulseDieStep.ts` e la riga situazionale `dice-faces` (impulsi del Cineta, danno degli impulsi, non dei Colpi): non c'entrano con il dado dell'arma.

## Discrepanza trovata, NON corretta (file fuori elenco)

`damageBreakdown.ts` (la riga del danno sulla scheda e la stampa) non applica Shield Warfare né Everstand Stance, che `calculateWeaponDamage` (il tiro) applica: per il Boss dello scudo di un Guerriero 1 con Shield Warfare in Everstand Stance il tiro dà `1d10 + 1` e la scheda mostra `1d6`. Provato con un probe temporaneo (rimosso). I dadi dei talenti seguono il TIRO (`calculateWeaponDamage`), quindi coincidono con il dado tirato, non con quello scritto sulla scheda in questo caso. Da correggere in `damageBreakdown.ts` (non mio): vedi la domanda al coordinatore.

## Resto di codice da decidere

Con questo lavoro `getFighterStrikeModifiers` non riceve più `hands` dal chiamante di produzione (riceve l'arma già col dado della presa) e `weaponGripDamage` (la versione pura, solo tratto) non ha chiamanti di produzione: restano solo per i test del lavoro precedente. Non li ho tolti: `fighterStrikeModifiers.ts` non è nell'elenco. Pulizia a parte: togliere il parametro `hands` e la copia della logica del dado, lasciando la presa a `getGripWeaponDamage`.

## File toccati

`src/utils/weaponCalculations.ts`, `weaponOptionalModifiers.ts`, `optionalRollStore.ts`, `components/desktop/WeaponsPanel.tsx`; test: `sf2PresaResidui.test.ts` (nuovo, 13), `sf2PresaResidui.dom.test.tsx` (nuovo, 6); questo report. `getGripStrikeWeapon` (in `weaponCalculations.ts`) è la riga che il pannello usa per costruire l'arma dei dadi di classe (punto 3), estratta per poterla testare.

## Correzioni della revisione (4 basse, tutte nei test)

1. **Eccezione agile/finesse**: il caso Rapier (d6 marziale) rientrava comunque nel limite. Sostituito con l'Elven Curve Blade (marziale, finesse, d8, oltre il limite d6 delle marziali): valida con entrambe le prese e senza presa, quindi prova davvero la regola standard.
2. **Test tautologico** (coincidenza del dado con `calculateWeaponDamage`): tolto. I test su Humble Strikes, Studio del Magus e Shield Warfare + Everstand hanno valori letterali e coprono già il comportamento.
3. **Collegamento del pannello**: non c'è un test del pannello che arrivi a quel punto; ho estratto la riga in una funzione pura, `getGripStrikeWeapon`, usata da `WeaponsPanel.tsx` (`handleOpenWeaponDiceBox`), e il test di Mated Birds passa da quella (arma con `damage` `1d6`, poi dadi di classe `1d6` contro `1d4` grezzo).
4. **Spunta senza ambito**: nuovo test nel DOM (id senza prefisso `weapon:`, come in `sf2ToggleBasse1.dom`): dopo la riapertura della finestra resta armata e identica (stesso oggetto), mentre quella dell'arma si aggiorna. Nessun tipo, nessun file del ricalcolo, nessun CSS.

## Prove

- Test scritti prima: 12 rossi su 19 (funzione mancante, Vicious Swing col Boss in Everstand d6 invece di d8, Rissoso Lancia/Katana, le due spunte armate con i dadi vecchi; gli altri 7 sono le guardie «invariato»). Un test per punto: 1) `getGripWeaponDamage` per tratto di presa, Humble Strikes, Studio del Magus, Shield Warfare + Everstand, coincidenza col dado di `calculateWeaponDamage`, end to end Vicious Swing sul Boss; 2) Rissoso Lancia/Katana/arme semplici e agili/senza presa; 3) Mated Birds con Humble Strikes: `1d6` con il dado della presa, `1d4` con il grezzo; 4) il percorso vero della finestra (due prese, stessa presa, altra arma, spunta non più mostrata).
- Regressioni: nessuna rossa nei 117 file / 2923 test mirati.

## Comandi eseguiti

`npm install`, `npm run generate:pf2e-data`; vitest (3 fork), un comando alla volta: i due file nuovi (19), poi 117 file / 2923 test (3 skipped già presenti): fighter*, monk*, exemplar*, sf2*, weaponOptionalModifiers, championBlessings, inventor*, classFeatureStrikes, importCycles, rawFeatsReads, featSlug*, WeaponsPanel e stampa, `__reference__`, strikeData, situational*, rogue*, optionalRoll*, guardian*, magus*, weaponCalc*, damageBreakdown, pf2e-math, hooks; `tsc -b` 0 errori; `eslint` 0 problemi sui 6 file; dopo la correzione di `beginWeaponWindow`: file nuovi + optionalRoll* + sf2* (18 file, 209 test) verdi; `check:delegato --base lavoro/seguiti-finali-2 --allow` dei 7 file (4 sorgenti, 2 test, report): VERDE (esito nel messaggio al coordinatore).

## Non verificato

- Il cablaggio in `WeaponsPanel` (punto 3) non ha un test del DOM: è provato sotto il pannello (helper + dadi di classe), non il pannello. Browser e suite completa non eseguiti.
- Gli ikon dell'Esemplare diversi da Mated Birds passano dalla stessa arma ma non hanno un test proprio.

## Da ricontrollare nel browser

1. Ladro Rissoso 5, Katana: a 1H la spunta Furtivo compare nella finestra dadi; a 2H no. Lancia: a 1H sì, a 2H no.
2. Guerriero in Everstand Stance con Boss dello scudo e Vicious Swing: la spunta dà i dadi del dado mostrato nel tiro (d8; d10 con Shield Warfare).
3. Spunta Vicious Swing armata dalla scheda a 2H, poi cambio a 1H e apertura della finestra: la spunta resta armata e il tiro del danno usa i dadi d8 (non d12).
4. Boss dello scudo con Shield Warfare + Everstand: la riga del danno sulla scheda mostra `1d6` mentre il tiro dà `1d10` (discrepanza nota, da `damageBreakdown.ts`).

## Advisor

2 consultazioni.
1. Prima di scrivere: approccio (helper in `weaponCalculations.ts` perché `weaponJousting.ts` è una foglia importata da `pf2e-math.ts`; dado da `calculateWeaponDamage` con i dadi dell'arma, non quelli con le rune; `fighterStrikeModifiers.ts` senza `hands`; Rissoso dalla presa; prova della spunta ferma con i dadi, poi fix in `beginWeaponWindow`; confronto dei due calcolatori del danno, che ha trovato la discrepanza di `damageBreakdown.ts`).
2. In chiusura (lavoro già committato): corretto `sameTick` (confrontava solo cinque campi: un tiro legge anche MAP, tipo, dimezzamento, grado; ora si prende l'oggetto mostrato per intero, con un'asserzione sul test), segnalato il cambio di comportamento del Rissoso in testa, corretti due refusi del report (Megaton, commit condiviso) e messe in testa al messaggio le due domande (`damageBreakdown.ts`, `hands` e `weaponGripDamage` senza chiamanti).
