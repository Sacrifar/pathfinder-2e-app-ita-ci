# Fix U: Sacred Form con l'arma preferita della divinità

## Esito
Implementato sul branch `claude/fix-sacred-form-arma` (base `lavoro/migliorie-6`, 84dc22865) e verificato nel browser col dev server a 1440 e 375, IT ed EN, con un'arma da mischia, una a distanza e una da lancio. PR in bozza verso `lavoro/migliorie-6`, approvata dalla revisione senza rilievi. Dopo il via del coordinatore: base unita (2b185ba39, con #691 e #692), `check:delegato` **verde**, `test:guardie` **tutto verde**.

## Regola
Player Core 2, p. 250, Sacred Form (stesso testo della `description`): «If you have a deity, you can have the weapon take the form of your deity's favored weapon and use its damage die size, damage type, and traits. If the favored weapon is a simple weapon with 1d4 or 1d6 damage die, the weapon damage dice are one size larger than normal, though the spirit damage is unchanged. You can also use your attack modifier with this favored weapon if it's higher than that given by the spell.» Bonus ai danni «+8 (or +6 for a ranged attack)»; all'8° rango «+15 (+12 for a ranged attack)», «your attacks also have 10-foot reach, or 15-foot reach if you're using a favored weapon with reach».
Player Core, forme di battaglia: «Your gear is absorbed into you; the constant abilities of your gear still function».

## Secondo giro: le tre correzioni chieste dal coordinatore
Regola generale (Player Core, forme di battaglia): «Unless otherwise noted, the battle form prevents you from casting spells, speaking, and using most manipulate actions that require hands.»

1. **Modificatore:** l'armamento generico non usa più il Pugno al posto del +21 («Your attack modifier with the sacred armament is +21»; il proprio vale solo «with this favored weapon»). Errata: `ownIfHigher: false` sul Colpo `sacred-armament`; l'arma preferita lo riaccende.
2. **Taglia:** «of the same size as you»: errata che toglie `size: med`; fino al 7° rango la forma mostra la taglia del PG. All'8° diventa Grande solo chi è Medio o più piccolo; chi è già Grande resta com'è e l'armamento generico non prende la portata («If you're Medium or smaller, your battle form is Large, and your attacks also have 10-foot reach»).
3. **Mani e avvertenze**, forma per forma (test: `battleFormHands.test.ts` su tutte le forme e varianti; avvertenze nel test DOM):

| Forma | Prima | Ora | Frase del testo |
|---|---|---|---|
| Sacred Form | senza mani | con mani | «You have hands in this battle form and can use manipulate actions» |
| Elemental Form (fuoco, metallo, acqua) | senza mani | con mani | «You have hands in this battle form and can take manipulate actions» (nessun elemento escluso) |
| Fey Form (berretto rosso) | senza mani | con mani | «Unless you choose elananx or unicorn, you have hands» |
| Element Embodied (sei elementi) | con mani | senza mani | il testo (Impossible Magic p. 134) non le nomina: vale la regola generale |
| Plant Form (arboreo) | «né parlare» | si può parlare | «You can speak in this form, but you still can't Cast a Spell» |
| Rampaging Form (anche venti gelidi) | nessun incantesimo | salvo il trucchetto della forma | «You can cast ignition from the fiery body effect even though you're in a battle form» |

Nomi IT nuovi: «In forma non puoi lanciare incantesimi (puoi però parlare).», «In forma non puoi lanciare incantesimi né parlare, salvo il trucchetto concesso dalla forma.»

Le errata stanno in una tabella a parte, `BATTLE_FORM_BODY_FIXES`, applicata da `fixKnownBattleForm` dopo `BATTLE_FORM_FIXES`: la #691 aggiunge lì chiavi per Sacred, Elemental e Fey Form, e due voci con la stessa chiave si sarebbero cancellate a vicenda. Le regole si correggono sul posto, nessuna aggiunta (K16 le abbina per posizione).

## File e comportamento
- `src/utils/battleFormSacredWeapon.ts` (nuovo): opzioni (armi preferite della divinità e, per il Chierico non di Chiostro, quelle di Sincretismo), scelta salvata, Colpi dell'arma.
- `src/utils/battleFormView.ts`: con la scelta, il Colpo `sacred-armament` prende dado, tipo, tratti e bonus dell'arma; le armi da mischia con `thrown-N` hanno una seconda riga `sacred-armament-thrown`. L'1d6 spirituale resta. Senza scelta la vista cambia solo per le correzioni del secondo giro. Aggiunge anche taglia di Sacred Form e i segnali `canSpeak` / `castsFormCantrip`.
- `src/data/errataSystem.ts`: `BATTLE_FORM_BODY_FIXES` (secondo giro).
- `src/components/desktop/BattleFormTab.tsx`: menu «Armamento» sopra gli Attacchi, in anteprima e a forma attiva; nome dell'arma sulla riga e nel tiro; il mazzo dei critici distingue il Colpo in mischia da quello a distanza.
- `src/styles/battle-form-tab.css`: una regola (`.battle-form-picker + .battle-form-rows`), 8 px tra il menu e le righe dei Colpi (nel browser era 0).
- `src/types/character.ts`: `sacredFormWeapon?: string`. Una scelta che la divinità attuale non permette si ignora e non si cancella (builder).
- `src/i18n/en.ts`, `it.ts`: quattro chiavi `battleForm.armament*` e due `battleForm.warn.noCast*`.
- Test nuovi: `src/utils/battleFormSacredWeapon.test.ts`, `src/utils/battleFormHands.test.ts`, `src/components/desktop/BattleFormTab.sacredForm.dom.test.tsx`. Riscritta sulla regola una riga di `src/data/battleForms.test.ts` (Elemental Form di fuoco ora ha le mani).
- Fixture QA `SF1`-`SF4` (`src/utils/__fixtures__/qaFixturesSacredForm.ts`, `scripts/qa/fixtures/` e README).
- `docs/MAPPA-APP.md`: una frase sul nuovo lettore.

## Scelte fatte (da confermare se non piacciono)
- **Sincretismo:** Sacred Form dice «your deity's favored weapon»; offro anche l'arma della seconda divinità ai Chierici non di Chiostro, perché il talento dice (per il sacerdote guerriero) che la seconda arma preferita «gains the benefits of feats and abilities you have that affect your deity's favored weapon». È un'interpretazione: l'incantesimo non è un talento.
- **Runa di potenza:** «your attack modifier with this favored weapon» conta la copia dell'arma preferita impugnata (o indossata): rune e ritocchi propri. Una copia solo nello zaino non conta. Danno e dadi restano quelli della forma.
- **Semplicità Letale e Arma Divina** non alzano il dado nella forma: le statistiche speciali di una forma si modificano solo con bonus di circostanza, di status e penalità.
- **Pugno** (Irori e simili): offerto, con il dado del pugno del PG (d6 per il Monaco); non è un'«arma semplice», quindi nessuna taglia in più.
- **Non offerte** perché il loader non ha un'arma con un dado: `alchemical-bomb`, `blowgun`, `claw`, `fangs`, `jaws`, `nails`, `shuriken-drone` (elenco verificato da un test su tutte le divinità). Una divinità che ha solo queste non mostra il menu.
- **Nomi IT nuovi:** «Armamento», «Armamento Sacro (generico)», «{arma} (arma preferita)», «da lancio».
- **Element Embodied senza mani** (secondo giro): è l'unica correzione che toglie qualcosa perché il testo tace; si basa sulla regola generale delle forme di battaglia. Se non convince, basta togliere le sei voci da `BATTLE_FORM_BODY_FIXES`.
- **Due avvertenze nuove** (parola in Forma Vegetale arborea, trucchetto in Rampaging Form).

## Sovrapposizioni
La base `lavoro/migliorie-6`, partita da 84dc22865, ha ricevuto la #692 e la #691 (2b185ba39). Unita nel branch senza conflitti (`a265768d2`); i controlli qui sotto «sullo stato unito» sono su quel commit.
- #691 (T, forme di battaglia, ancora aperta): in comune `src/data/errataSystem.ts` e `src/data/battleForms.test.ts`, su righe diverse. Aggiunge `damageType: 'bludgeoning'` all'armamento di Sacred Form: i miei test non asseriscono il tipo dell'armamento generico.
- #692 (ora nella base): in comune `en.ts`, `it.ts`, `errataSystem.ts`. Cambia `getWeaponAttackBonus`, che uso con la stessa firma. I suoi effetti «sull'arma scelta» non entrano nel modificatore proprio nella forma (passo l'arma del loader): nella forma l'equipaggiamento è assorbito.

## Comandi eseguiti
- Primo giro: i 19 file di test delle forme di battaglia (383 verdi) e `qaFixtures.test.ts`.
- Secondo giro, `maxForks=2`: i file delle forme di battaglia con `battleFormHands.test.ts` e `qaFixtures.test.ts` insieme: 21 file, 3084 verdi, 30 saltati, 1 rosso (la riga di `battleForms.test.ts` che si aspettava Elemental Form di fuoco senza mani); riscritta, `battleForms.test.ts`: 45 verdi.
- `npx tsc -b`: nessun errore. `npx eslint` sui file toccati: nessun errore (un avviso preesistente in `errataSystem.ts`, riga 628).
- Dopo la fixture `SF4` e un caso in più sul generico all'8° rango: `qaFixtures.test.ts` 2700 verdi, 30 saltati; `battleFormSacredWeapon` e `battleFormHands` 26 verdi; `tsc -b` e lint puliti.
- Sullo stato unito, `check:delegato --base origin/lavoro/migliorie-6`: primo giro rosso solo per la sezione «Misure CSS» mancante nel report; aggiunta, **verde** (`tsc -b` 0 errori, eslint 0 problemi su 13 file, fixture QA e 13 file di test cambiati verdi).
- Sullo stato unito, `test:guardie` (audit compresi): **tutto verde in 585 s** (principale 90 file, 5041 verdi e 30 saltati; audit 12 file, 160 verdi; isolati 3 file, 14 verdi).
- Sullo stato unito, `compagni.audit.test.ts` da solo (non è tra le guardie, legge le forme di battaglia): 9 verdi.
- Suite completa, `test:isolated`, `audit:effects` intero e build: non lanciati.

## Checklist
1. Test rosso prima del fix: sì per quelli scritti col codice; non per i sei aggiunti a fine lavoro (vedi «Test visti rossi prima del fix»).
2. Stringhe in entrambe le lingue: sì, sei chiavi EN e IT; viste a schermo in entrambe tutte tranne «you can still speak», vista solo in italiano.
3. Nomi inglesi nell'interfaccia italiana: sì; visti «Spada Lunga», «Arco Lungo», «Versatile P», «Letale d10, Raffica 9 m», distanze in metri.
4. Slug e `_id`: sì per le armi (slug di `favoredWeapons` contro il loader, tutte le divinità nel test) e per Sincretismo (slug e `_id` nel test); la forma si riconosce per `family`.
5. Livello: la scelta non dipende dal livello e non si cancella mai; provati 6° e 8° rango e il cambio di divinità.
6. Righe inerti nel pannello situazionale: non applicabile.
7. Dati calcolati non salvati: sì, si salva solo lo slug scelto.
8. Desktop e mobile: sì, stesso `BattleFormTab`; provato a 1440 e 375.
9. Doppia applicazione: sì, il bonus ai danni viene solo dalla forma (niente specializzazione dell'arma, Semplicità Letale o rune di danno); la runa di potenza entra solo nel confronto del modificatore d'attacco.
10. Il report dice quello che fa il codice: sì, elenco delle armi non offerte verificato da test; i limiti sono in «Non verificato».
11. Regola dal manuale: sì, vedi «Regola» e «Secondo giro»; dadi semplici, distanza, lancio, portata, Taglia, mani e modificatore proprio hanno un test.
12. Advisor: vedi «Advisor».
13. Estensione ad altri oggetti: sì, la tabella del «Secondo giro» ha una riga per forma con la frase e il test.
14. Test di tutta l'area: sì, grep su `sacred-armament`, `Sacred Form`, `computeBattleFormView`, `BattleFormTab`; un test riscritto sulla regola (Elemental Form di fuoco).
15. Tutte le strade dello stesso dato: sì, riga, tiro per colpire (tre MAP), tiro dei danni, mazzo dei critici, gittata; anteprima e forma attiva.
16. Collisioni e doppioni: sì, due slug distinti per mischia e lancio (chiavi React e spunte); la scelta entra in `switchKey`.

## Test visti rossi prima del fix
- `src/components/desktop/BattleFormTab.sacredForm.dom.test.tsx` › «a forma attiva: la scelta si salva…» e «in anteprima c'è la stessa scelta…»: rossi prima del codice (il menu non esisteva).
- `src/utils/battleFormSacredWeapon.test.ts`: rosso prima del codice (il modulo non esisteva, il file falliva all'import).
- Mai stati rossi, perché aggiunti a codice finito per coprire rami già scritti: «su tutte le divinità…», «conta anche la copia indossata», «nel Colpo da lancio…», «pugno del Monaco…», i due di Sincretismo.
- Secondo giro, tutti visti rossi (7): `battleFormHands.test.ts` › «tutte le forme e tutte le varianti» (11 differenze); `battleFormSacredWeapon.test.ts` › «l'armamento generico resta a +21…» e i due di «Sacred Form: taglia»; test DOM › «PG Piccolo con un Pugno forte…», «Forma Vegetale (arboreo)…», «Rampaging Form…».

## Altri lettori controllati
`computeBattleFormView`: `BattleFormTab` (unico lettore a schermo, desktop e mobile via `SheetTabContent`), audit `compagniFormeLib` / `compagniPgLib` / `k16OccorrenzeForme`. `battleFormRollModifiers` legge solo TS e CA. Secondo giro: `compagniFormeLib` (`checkOwnIfHigher`) legge `ownIfHigher` dai dati della forma, per questo il blocco del Pugno è nelle errata e non nella vista; `view.size` e `flags` sono letti solo da `BattleFormTab`. `compagni.audit.test.ts` conta quante volte vale il modificatore proprio e quante quello della forma (soglie «> 50») e `ownIfHigher: false` sposta i casi dell'armamento sacro: lanciato sullo stato unito, verde.

## Advisor
Consultato prima del codice di entrambi i giri e a fine lavoro. Nel secondo giro ho seguito il parere su errata a parte e `ownIfHigher`; sulle avvertenze di Plant Form e Rampaging Form proponeva solo di segnalarle: le ho corrette, perché il coordinatore chiede di controllare le avvertenze rispetto ai testi.

## Misure CSS
- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì (riletta a modifica fatta); la regola sta in `battle-form-tab.css`, il file della linguetta «Forma», con il token `--space-2` e senza `!important`.
- Elementi toccati: `.battle-form-picker + .battle-form-rows` (solo `margin-top`), cioè il menu «Armamento» e le righe dei Colpi sotto.
- Misure con `getBoundingClientRect()` su `SF1`, in anteprima, sullo stato unito. «Prima» è ottenuto azzerando il margine nella pagina, non dalla base. Nessuno scorrimento orizzontale a 1440 e 375.

| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| `.battle-form-picker` | 900×84 | 900×84 | 343×93 | 343×93 |
| `.battle-form-rows` | 900×82 | 900×82 | 343×170 | 343×170 |
| spazio tra i due | 0 | 8 | 0 | 8 |

## Da ricontrollare nel browser
Fixture in `scripts/qa/fixtures`, tutte a livello 15; linguetta «Forma» → «Forma Sacra» (rango 6 o 8) → menu «Armamento» sopra gli Attacchi. Tutte a 1440 e 375.

1. `SF1` (Iomedae), IT: il menu offre «Armamento Sacro (generico)» e «Spada Lunga (arma preferita)». Rango 6 con la spada: «Spada Lunga», +26 / +21 / +16, 3d8+8 + 1d6, «Versatile P».
2. `SF1`, rango 8: +28 / +23 / +18, 3d8+15 + 1d6, «Versatile P, Portata 3 m», Taglia Grande. Attivare la forma, ricaricare: la scelta resta; «Danni» tira «Spada Lunga: Tiro danni» con +15.
3. `SF2` (Erastil), IT, rango 6: «Arco Lungo (arma preferita)»: +23 / +18 / +13, 3d8+6 + 1d6, «Letale d10, Raffica 9 m», «Incremento di gittata 30 m (max 180 m)».
4. `SF2`, EN, rango 6: «Longbow», +23, 3d8+6 + 1d6, «Deadly d10, Volley 30 ft», «Range increment 100 ft (max 600 ft)».
5. `SF3` (Pharasma), EN, rango 6: «Dagger» +24 / +20 / +16, 3d6+8 + 1d6, «Agile, Finesse, Thrown 10 ft, Versatile S»; seconda riga «Dagger (thrown)» +23 / +19 / +15, 3d6+6 + 1d6, incremento 10 ft (max 60 ft).
6. `SF1`, rango 6: tornando a «Armamento Sacro (generico)» resta una sola riga, +21 / +16 / +11 (nessuna nota sul proprio bonus), 3d6+8 + 1d6, senza tratti; tra le avvertenze «La forma ha le mani…».
7. `SF1` esportato in JSON, tolto il campo `deityId` e reimportato: in «Forma» → «Forma Sacra» nessun menu «Armamento», stessa riga del punto 6.
8. A 375: nessuno scorrimento orizzontale; tra il menu e la riga del Colpo c'è uno spazio.
9. `SF1` con stirpe cambiata in Halfling (dal piano, livello 1), rango 6: «Taglia Piccola», nessuna avvertenza «La forma è più grande di te»; rango 8: «Taglia Grande», «Portata», avvertenza sullo spazio.
10. `SF4`, linguetta «Forma» → «Forma Vegetale», variante arborea (5° rango): «In forma non puoi lanciare incantesimi (puoi però parlare).» / «you can still speak».
11. `SF4` → «Rampaging Form»: «…salvo il trucchetto concesso dalla forma.» / «except the cantrip the form grants».
12. `SF4` → «Forma Elementale», elemento fuoco: «La forma ha le mani…».

La fixture `SF4` è stata aggiunta dopo la prova nel browser (lì le tre forme erano attivate da console): i passi 10-12 con `SF4` sono controllati dai test della fixture, non a schermo.

## Non verificato
- **Letale, Fatale, due mani, raffica (volley)** dell'arma preferita compaiono come tratti: la linguetta Forma non tira il critico dell'arma né cambia il dado a due mani (per nessuna forma). Seguito proposto.
- Armi preferite personalizzate (Custom Pack) non provate.
- Nel browser non ho provato il PG senza divinità, il pugno né Sincretismo: coperti dai test.
- Fey Form del berretto rosso ed Element Embodied: solo nei test.

## Fuori ambito (visti, non toccati)
- **Linguetta «Forma» assente con il solo talento (preesistente):** `hasBattleFormSource` chiede il tratto metamorfosi **e** «battle form» nel testo. Rampaging Form non ha il tratto, Spirit Guide Form non ha la frase: un PG con solo quel talento non vede la linguetta (per Rampaging Form lo ha mostrato il test della fixture; per Spirit Guide Form è letto dal codice). Da assegnare.
- **Portata senza metri:** all'8° rango l'armamento generico mostra «Portata», l'arma preferita «Portata 3 m».
- **Spirit Guide Form** (talento, Gatewalkers): il testo non dice «battle form» e non parla di mani, parola o incantesimi; restano le mani di Foundry e l'avvertenza «né parlare». Manuale non disponibile: dubbio.
- **Worm Form (ibrido da incantatore):** può lanciare solo incantesimi senza componenti somatiche o materiali; nessuna avvertenza lo dice (nessuna lo contraddice).
