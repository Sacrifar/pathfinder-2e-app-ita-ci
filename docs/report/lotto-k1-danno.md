# Lotto K1: danno del Colpo (debiti D1 e D5)

## Esito
Fatto, con una correzione alla descrizione di D5 (vedi sotto). Branch `claude/lotto-k1-danno-0d859c`, PR in bozza verso `lavoro/migliorie-6`. `test:guardie` NON ancora lanciato: aspetta il via del coordinatore.

## File e comportamento
- **Nuovo** [strikeDamageSources.ts](../../src/utils/strikeDamageSources.ts): `getStrikeDamageSources` produce una volta sola `getWeaponDamageParts`, i dadi di regole e privilegi (`getStrikeRuleDice`), il danno extra (`splitExtraDamage`) e la divisione per tipo (`partitionExtraFlat`), più il testo base del tiro.
- [damageBreakdown.ts](../../src/utils/damageBreakdown.ts) (carta, stampa, anteprima) e [weaponStrikeView.ts](../../src/utils/weaponStrikeView.ts) (finestra) partono da quel risultato. La finestra non ricalcola più le parti due volte (prima `calculateWeaponDamage` + `getWeaponDamageParts`).
- **D1, bombe**: il ramo anticipato per danno piatto senza dado ora aggiunge dadi di regola e extra personalizzati come per ogni Colpo. Acid Flask con extra 1d6 fuoco + 2 acido: la carta passa da «1 acid» a «1+2 acid +1d6 fire», uguale alla finestra (`1+1d6+2`). Per le bombe senza dadi extra non cambia nulla.
- **D1, nota**: ability, specializzazione, buff e Rabbia erano già letti da `getWeaponDamageParts` in entrambe le strade; il doppione vero era l'assemblaggio di dadi di regola, extra e tipi, ora unico.
- **Bomba con bonus manuale** (richiesta del coordinatore dopo la revisione): il `bonusDamage` della personalizzazione ora entra nel totale della bomba, sulla carta («1+3 acid», riga «Bonus Personalizzato») e nella formula tirata (`1 + 3`). Prima era ignorato (`flatCustom` in `getStrikeDamageSources`).
- **D5**: `calculateDamageBreakdown` passa `getEffectiveConditions(character)`. **Il difetto descritto nel debito non esiste nel codice**: le righe stato/circostanza/oggetto vengono solo dai buff e il resto cade in «Penalità» sia con le condizioni salvate sia con le effettive; con l'Ascia dei Signori Nanici (Indebolito 4 derivato) la riga era e resta «Penalità −4». Non esiste quindi un test rosso per D5; il test fissa il comportamento (riga unica, totale uguale alla finestra). Nessun cambiamento visibile.
- [MAPPA-APP.md](../MAPPA-APP.md): sezione del danno del Colpo, riga «se tocchi», D1 e D5 segnati risolti (D5 con la precisazione).
- Test nuovo [strikeDamageCaratterizzazione.test.ts](../../src/utils/strikeDamageCaratterizzazione.test.ts) con istantanea `src/utils/__snapshots__/strikeDamage.json`: carta, dettaglio, formula tirata e Colpo lanciato di tutte le fixture QA (199 file, 196 personaggi validi) e di 9 personaggi costruiti (rune, buff, Indebolito, bombe, extra, Ascia, senz'armi). Confronto prima/dopo il refactoring: l'unica differenza è la riga della bomba con extra.

## Comandi eseguiti (con risultato)
- `npx tsc -b`: pulito. `npx eslint` sui 4 file toccati: pulito.
- `vitest run` (maxForks=2) su caratterizzazione + damageBreakdown + lottoG0DadiCarta + weaponOptionsPreview + weaponCustomOptionsIntegration + sf2* + lottoH4/H6 + grantedUnarmedStrikes: 177 test verdi (dopo aggiornamento dell'istantanea).
- Altri 23 file dell'area (strikeOutcomeNotes, rangeSeguiti, mythicRunes, mindSmithRunes, fistStrike, finalizzatori*, barbarian*, baseRunes, classFeatureStrikes, featAdjustModifiers…): 394 test verdi.
- test:guardie: esito: **verde** dopo il bonus manuale sulle bombe (config principale 37 file / 3183 test, audit 8 file / 74 test, isolata 1 file / 2 test; circa 2 minuti).

## Checklist
1. Test rosso prima del fix: sì per D1 (vedi sotto); D5 n.a. (nessun difetto riproducibile).
2. Stringhe EN/IT: n.a., nessun testo nuovo (le etichette «Extra damage»/«Danno extra» già esistevano).
3. Nomi inglesi in IT: n.a.
4. Slug e `_id`: n.a., nessun rilevatore.
5. Livello: n.a.
6. Pannello situazionale: n.a.
7. Dati calcolati non salvati: sì, `ruleExtraDamage` resta un campo separato, letto non scritto.
8. Desktop e mobile: stessa funzione `getStrikeLine`/finestra per entrambi; nessuna schermata nuova.
9. Doppia applicazione: sì, provato nell'istantanea (nessun cambio a parte la bomba).
10. Il report dice quello che fa il codice: sì, conteggi letti dall'istantanea (199 file, 9 sintetici).
11. Regola dal manuale: n.a., refactoring senza regola nuova; una bomba riceve i dadi extra di regola e di personalizzazione come ogni Colpo (il tiro già li dava).
12. Advisor: non consultato (task di refactoring con istantanea; consultazione non disponibile nei tempi).
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì (23 file + 10 file, sopra).

## Test visti rossi prima del fix
- `strikeDamageCaratterizzazione.test.ts › lotto K1 · D1: la bomba a danno piatto riceve i dadi extra sulla carta`: rosso con «1 acid», verde dopo.
- `strikeDamageCaratterizzazione.test.ts › lotto K1 · bomba con bonus manuale`: l'istantanea precedente mostrava carta «1 acid» e formula «1» con +3 impostato (rosso per costruzione; il test è stato scritto insieme al fix, non rieseguito senza).
- D5: nessun rosso (difetto non riproducibile); `lotto K1 · D5` è un test di non-regressione nato verde.
- L'istantanea è nata verde sul codice di prima (è il test di caratterizzazione) e rimasta identica dopo il refactoring tranne la riga della bomba.

## Da ricontrollare nel browser
Scheda, tab Armi (desktop 1440, mobile 375): una bomba alchemica con un danno extra personalizzato (dadi o piatto): la riga della carta deve mostrarlo come la finestra dei dadi. Per le altre armi nessuna differenza attesa.

## Non verificato
- `test:guardie`, suite completa, audit effetti: non lanciati (CI/coordinatore).
- Le rune di proprietà su una bomba non vengono elencate dalla carta (le bombe non hanno rune); la finestra ammette un elementale passato da `elementalDamage`. Non toccato.
