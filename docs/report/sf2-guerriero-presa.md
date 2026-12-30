# sf2-guerriero-presa: dado della presa per Vicious Swing, Brutal Finish e gli altri dadi dell'arma

Branch `lavoro/sf2-guerriero-presa` (base `lavoro/seguiti-finali-2`), nessun push.

## Esito

- **Vicious Swing e Brutal Finish** (`fighterStrikeModifiers.ts`) contano ora il dado dell'arma nella presa del Colpo (`weaponGripDamage`: two-hand-dN a due mani, Giostra a una mano, tratto del Jousting Mount), non il dado grezzo del catalogo. La presa è quella che `WeaponsPanel` passa già a `getWeaponOptionalModifiers` (opzione `hands`); `WeaponsPanel` non è stato toccato in questo lavoro.
- **Stessa classe, stessa area, corretti** (tutti passano da `getWeaponOptionalModifiers`, che ora dà alle letture del dado un'arma con `damage` della presa, `gripWeapon`): Pugno da un Pollice e Fendente della Tigre (Monaco, `monkStrikeAlterations.ts`), Megaton Strike (Inventore, `classFeatureStrikes.ts`) e i dadi opzionali degli ikon dell'Esemplare (`exemplarImmanence.ts`). Provati: Fighter, Monaco, Inventore. Gli ikon dell'Esemplare passano dalla stessa arma ma non hanno un test proprio (vedi «Non verificato»).

## Cosa dicono i talenti sul dado (testi in inglese, dal data Foundry)

- **Vicious Swing** (Guerriero 1): «If this Strike hits, you deal an extra die of weapon damage», due dadi dal 10° livello, tre dal 18°.
- **Brutal Finish** (Guerriero 12): requisito «You are wielding a melee weapon in two hands»; «The Strike deals one additional weapon damage die», due dal 18°; sul fallimento «damage equal to one weapon damage die of the required weapon».

Il numero di dadi extra non dipende dalle rune striking (cambia solo la taglia con la presa): i test lo confermano con nessuna runa, striking e greater striking.

## Scelta da dichiarare (Brutal Finish)

Brutal Finish richiede l'arma a due mani. Ho seguito la presa dichiarata sulla scheda, come da brief e come deciso per Giostra (la presa è una dichiarazione del giocatore): spada bastarda 2H d12, a 1H d8; Lancia 2H d8, a 1H d6. Così il dado extra coincide sempre con il dado del danno base mostrato (nessun tiro misto). Il requisito «a due mani» resta al giocatore, che imposta 2H prima di spuntare Brutal Finish. Una prima versione usava sempre il dado a due mani anche con la scheda a 1H (rispettava il requisito ma dava un tiro misto d8 + d12): scartata.

## Altri calcoli che leggono il dado di `weapon.damage` (grep su `src`, esclusi i dati Foundry)

Corretti (vedi sopra): fighterStrikeModifiers.ts (Vicious Swing, Brutal Finish), monkStrikeAlterations.ts (One-Inch Punch, Tiger Slash), classFeatureStrikes.ts (Megaton Strike, anche la funzione instabile), exemplarImmanence.ts (Mated Birds, dado opzionale). Già corretti prima: Strumento di Zelo/Strage del Campione (`championFeatEffects.ts`, task precedente).

**Non corretti, stessa classe** (altri file o chiamanti, da decidere):
- `exemplarImmanence.ts` `dieOf` per **Mated Birds con arma legata**: il dado entra come dado sempre attivo (`classStrike.dice`) nella finestra dadi di `WeaponsPanel` (`getClassFeatureStrikeDamage(character, strikeWeapon)`), che legge ancora il dado grezzo. Colpisce solo armi da lancio con tratto di presa: pratica­mente nessuna. Non toccato (WeaponsPanel solo se serve).
- `rogueRacket.ts:314` **Rissoso**, `canSneakAttackWithWeapon`: «non semplici con dado > d8 né marziali/avanzate con dado > d6» legge il dado grezzo (`weapon.damage`) anche da `rogueSneakAttack.ts:289,310`. Con la presa a due mani il dado cambia e il consenso al furtivo potrebbe cambiare. Non corretto: è un requisito di classe (non un dado extra) e tocca file del Ladro.
- `situationalEffects.ts` `readDamageDice` / `d(arma)`: le regole Foundry `DamageDice` senza `dieSize` usano `weaponDie`; nel pannello generale restano un segnaposto `d(arma)`, nelle finestre dell'arma `getAppliedDamageDice` riceve già il dado della presa (`baseDamage`). Nessuna differenza da correggere trovata.
- `clericDomainSystem.ts:843` (`deityFavoredWeaponIsSmallSimple`): dado dell'arma preferita della divinità nel catalogo, non di un Colpo: la presa non c'entra.
- Conteggi senza taglia (`getWeaponDamageDiceCount`, dadi di Forceful, Jousting, Energy Shot, strikeActionTicks): contano i dadi, non la taglia, quindi la presa non li cambia.

Limite noto di `weaponGripDamage`: non include i passi di dado di Humble Strikes, Studio del Magus e Shield Warfare (li applicano `calculateWeaponDamage` e `damageBreakdown`); un dado extra letto qui su un'arma semplice di un Esemplare con Humble Strikes resta un passo più basso.

Possibile spunta ferma (non verificata in browser): le spunte armate restano nello store con l'oggetto armato; se il giocatore arma Vicious Swing a 2H e poi cambia presa senza riaprire la finestra, l'oggetto armato potrebbe portare ancora i dadi vecchi. Stessa natura di ogni spunta che dipende dai dadi (Vigorosa con le rune); non toccata.

## File toccati

`src/utils/fighterStrikeModifiers.ts` (parametro `hands`), `src/utils/weaponOptionalModifiers.ts` (`gripWeapon`, `hands` al Guerriero), `src/utils/sf2GuerrieroPresa.test.ts` (nuovo, 15 test), questo report. Nessun tipo, nessun file del ricalcolo, nessun CSS.

## Prove

- Test scritti prima: 9 rossi su 14 prima del codice (Vicious Swing, Brutal Finish, funzione del Guerriero, Pugno da un Pollice; i 5 verdi erano le guardie «senza la presa resta il dado grezzo» e il livello). Poi il test di Megaton aggiunto dopo la revisione dell'advisor.
- Casi: spada bastarda a 2H e a 1H, Lancia a 2H e a 1H, spada lunga (nessun tratto di presa, invariata), nessuna runa / striking / greater striking, livelli 1, 10 e 18, Jousting Mount (spadone con il tratto dal talento, a 1H d10), bastone con Pugno da un Pollice (two-hand-d8), Megaton Strike su arma con innovazione, «senza la presa data resta il dado grezzo».
- Mutazione: `gripWeapon` disattivato → rossi Megaton e Pugno da un Pollice. Ripristinato.

## Comandi eseguiti

- `npm install`, `npm run generate:pf2e-data`.
- Vitest (3 fork), un comando alla volta: `sf2GuerrieroPresa` 15 verdi; poi 84 file / 2514 test (3 skipped già presenti): fighter*, monk*, exemplar*, sf2*, weaponOptionalModifiers, championBlessings, inventor*, classFeatureStrikes, importCycles, rawFeatsReads, featSlug*, WeaponsPanel e stampa, `__reference__`, strikeData, situational*: tutti verdi.
- `tsc -b` 0 errori; `eslint` 0 problemi sui file cambiati; `check:delegato` (vedi il messaggio al coordinatore).

## Non verificato

- Gli ikon dell'Esemplare (Mated Birds opzionale) passano da `gripWeapon` ma non hanno un test proprio.
- Il cablaggio in `WeaponsPanel` (la presa già passata a `getWeaponOptionalModifiers` dal lavoro precedente) non ha test del DOM; browser e suite completa non eseguiti.

## Da ricontrollare nel browser

1. Guerriero 12 con Vicious Swing e Brutal Finish, spada bastarda a 2H: nella finestra dadi le spunte danno 2d12 (10°+) e 1d12; a 1H 2d8 e 1d8. Lancia: 1H 2d6 / 1d6, 2H 2d8 / 1d8.
2. Monaco 10 con Pugno da un Pollice e un bastone: a 2H 2d8 e 4d8, a 1H 2d4 e 4d4.

## Advisor

1 consultazione, a lavoro già committato (non prima di scrivere, come chiede DELEGA.md: lacuna dichiarata).
1. Esito: approccio sano, ma da decidere Brutal Finish (seguire la presa del brief, deciso: sì), niente modifica a `WeaponsPanel` senza test (tolta), Megaton e ikon non testati (Megaton testato, ikon dichiarati), elenco degli altri completato su tutto `src` e su `d(arma)`/`weaponDie`, spunta ferma e limiti di `weaponGripDamage` da dichiarare (dichiarati).
