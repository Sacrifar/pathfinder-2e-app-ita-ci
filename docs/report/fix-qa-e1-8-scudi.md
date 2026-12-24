# QA E1-8: PF dello scudo che esce, e quattro basse nelle stesse finestre

## Esito
Fatte le due parti (codice e test); i controlli di chiusura sono in «Comandi eseguiti». Branch `claude/fix-qa-e1-8-scudi` da `origin/lavoro/migliorie-6` (1e63ef346). Commit: `10ede3bee` (parte 1), `6a7a6ba47` (parte 2), `b93e4f6cb` (richieste del coordinatore dopo la PR), `4d96b088e` (bassa della revisione), `a0a205327` (merge della base con #332). Coordinatore: `local_e3ea4b1e-069b-44fb-88bc-5516cb20e34d`. Fonti: `docs/report/qa-e1-8.md` («Fuori lista» 1 e 6) e «Seguiti» di `fix-qa-e1-7.md`.

## File e comportamento

### Parte 1: i PF dello scudo che esce
**Invariante:** quando lo scudo nello slot cambia, per qualunque strada, i suoi PF attuali restano salvati sulla sua voce nello zaino; se non ha una voce, la riceve. La barriera di Luce Solida non diventa un oggetto.

- `defenseEquip.ts`: `keepEquippedDefenseItem` (spostata qui da `sheetCharacterActions.ts` ed esportata) è chiamata per **prima** da `equipShieldFromInventory` e `equipArmorFromInventory`. Salva i PF sulla voce mostrata **prima** di riordinare le copie: senza copia fissata, quella imbracciata è la prima del suo id e il riordino metterebbe davanti quella che entra. La barriera si riconosce da `temporary` sullo scudo: i PF vanno sulla voce temporanea che c'è, senza crearne.
- `sheetCharacterActions.ts`: `buyDefenseCopy(…, pay = true)`.
- `DefensePanel.tsx`: «Aggiungi gratis» di uno scudo o un'armatura **non posseduti** (nessuna copia e non è quello nello slot) è un «Compra» senza pagare: crea la voce. Con una copia posseduta riusa quella, come prima. «Togli» (×) di scudo e armatura passa da `keepEquippedDefenseItem`: l'etichetta è «Togli», quindi un oggetto senza voce va nello zaino invece di sparire.
- `docs/MAPPA-APP.md` §2.8: l'invariante e le strade.

**Due cose in più rispetto al difetto del QA, trovate leggendo il codice e viste rosse nei test:**
- **Barriera di Luce Solida:** scambiandola con uno scudo vero, il ricalcolo la chiudeva leggendo i PF salvati all'attivazione, quindi il bracciale tornava pieno (24 invece di 17).
- **Stesso scudo senza copia fissata:** i danni non finivano su nessuna voce.

Le due funzioni di `defenseEquip` **non** creano voci per l'oggetto che entra (lo si aspettano `defenseEquip.test.ts` e `baseRunes.test.ts`): la voce per chi entra la crea la strada «Aggiungi gratis».

**Altre strade controllate, invariate:** «Riponi» (salvava già), oggetti concessi (`releaseInactiveShield` salva già; `syncGrantedItems` toglie uno scudo concesso la cui fonte è sparita), attivazione e fine della barriera, vendita (`applySale` vende lo scudo: è voluto che sparisca). Desktop e telefono usano gli stessi `DefensePanel` e `GearPanel`.

### Parte 2: quattro basse
1. **Tipo del danno extra** (`weaponCustomOptions.ts`): `EXTRA_DAMAGE_TYPES` non ha più `evil`, `good`, `negative`, `positive` (da 23 a 19). Un danno extra già salvato con uno di questi resta nella sua etichetta sotto la tendina («1d6 Malvagio»), con la sua ×, e si risalva com'era. In questa finestra la scelta salvata è quell'etichetta, non la tendina (che serve solo ad aggiungere): per questo la tendina non li ripropone nemmeno se una riga salvata li usa.
2. **Suggerimento di «Tipo danno personalizzato»** (`WeaponOptionsModal.tsx`): il tipo dell'arma passa da `localizeSpellDamage` («tagliente»; in inglese «slashing»).
3. **Virgola decimale** (`currency.ts`, nuova `formatAmount(valore, lingua)`; in italiano cambia solo il separatore, nessun arrotondamento). Tutti i pulsanti d'acquisto con un prezzo sono cinque: catalogo equipaggiamento (armature, scudi, equipaggiamento), catalogo armi, opzioni di arma, armatura e scudo; con loro il suggerimento (`title`) e l'avviso «fondi insufficienti». Nelle stesse finestre, per non avere «0,2» sul pulsante e «0.2» di fianco, passano da `formatAmount` anche: riga e dettaglio del catalogo equipaggiamento, «Prezzo» nel catalogo armi e nelle opzioni armatura, voci dei materiali e del grado di un materiale personalizzato (`CustomMaterialGradePicker`). In inglese resta il punto. «Vendi» non scrive un prezzo sul pulsante. `currency.formatPrice` (unità inglesi fisse) non ha chiamanti. Le tabelle delle rune di arma, armatura e scudo non hanno prezzi con decimali (grep): quelle righe non sono state toccate.
4. **Materiali senza prezzo:** in `weaponMaterials.ts` sei voci di `CANONICAL_MATERIALS` (Legno di Pesco, `keepStone`, `siccatite`, `sisterstone`, `sovereignSteel`, `throneglass`) hanno `level: 0, price: 0` e il commento dice che sono **segnaposto non verificati** («not free level-0 weapon valuations»). La tendina scriveva «(Standard)»; ora «(prezzo non indicato)» / «(price not listed)» (nuova chiave `weaponOptions.priceNotListed`; tolta `weaponOptions.standard`, usata solo lì, e la sua riga in `itDictionaryEnglishScan.test.ts`). Nessun altro materiale ha prezzo 0, a parte `none`, che non entra nelle tendine. Calcolo dei costi invariato.

### Dopo la PR (richieste del coordinatore)
**Tipo scritto in «Tipo danno personalizzato».** Il suggerimento in italiano porta a scrivere «tagliente»: quel testo diventava il tipo del Colpo così com'era, e i confronti con i tipi inglesi non lo riconoscevano (con un +2 tagliente extra, per esempio, il +2 restava a parte). Era un difetto introdotto dal punto 2.

- Nuovo `utils/customDamageType.ts`. Al salvataggio (`buildUpdatedItem`, quindi «Salva senza pagare», «Compra» e anteprima) un testo che indica un tipo di danno, senza distinguere maiuscole e spazi ai lati, si salva col nome canonico («Tagliente» → `slashing`). Un altro testo resta com'è; soli spazi = nessun tipo.
- Riaprendo, il tipo si legge nella lingua dell'interfaccia; salvando senza toccare un valore canonico non cambia (provato con `slashing`, `evil`, `holy`, un testo libero). Tenuta la casella libera invece di una tendina (scelta consigliata, confermata con l'advisor).

### Dopo la revisione (1 bassa)
Un tipo già salvato in italiano non era riconosciuto al tiro finché non si risalvava la finestra, e plurali e aggettivi («taglienti», «sonico», «vitale») restavano testo libero.

- **Lettura:** scelta la (a), una sola funzione e nessuna migrazione: `strikeDamageType(testo, tipo dell'arma)` in `data/damageTypes.ts`. Se il testo indica un tipo dà il nome canonico, un altro testo resta com'è, vuoto o soli spazi dà il tipo dell'arma. Non scrive niente nei dati e vale per ogni strada da cui arriva una scheda (`migrateCharacter` ha cinque chiamanti e non è provato che copra tutte le strade).
- **Parole:** `TYPED_DAMAGE_WORDS`, costruita dalla mappa che il file aveva già (`PERSISTENT_WORD_SLUG`: parole della tabella e aggettivi del parser), dai plurali di `DAMAGE_ADJECTIVE_IT`, da «sonici» e «vitali» e dai tipi fuori tabella. Questi ultimi (`OTHER_DAMAGE_TYPE_IT`: sacro, empio, fisico, non letale, buono, malvagio, positivo, negativo) sono spostati qui da `spellText.ts`, che li riusa: stesse traduzioni, una sola fonte.
- **Salvataggio e campo:** `customDamageType.ts` usa la stessa mappa, quindi non importa più `spellText`. Il riconoscimento vale in tutte e due le lingue, anche in inglese («tagliente» → `slashing`).
- **I quattro lettori:** `WeaponsPanel` (tipo passato al tiro), `damageBreakdown` (bonus manuale, arma normale e a danno fisso), `pf2e-math` (`getWeaponDamageParts`, cioè quali bonus tipizzati stanno nel totale), `strikeDamageSources` (danno extra dello stesso tipo). `grep customDamageType`: non ce ne sono altri.

**Tipo pre-Remaster nel danno extra:** nessun codice da cambiare. La tendina serve solo ad aggiungere righe; i due pulsanti salvano le righe esistenti. Ai test montati si aggiunge il caso «Compra»; i due test (salva e compra) sono stati visti rossi rompendo apposta il filtro delle righe salvate, poi ripristinato.

**Test esistenti cambiati (sulla regola, non per avere verde):**
- `weaponCustomOptions.test.ts`: l'elenco ha 19 voci e non contiene le quattro pre-Remaster (richiesta del brief).
- `spellDamageLocalizeScan.test.ts`: le chiamate in `WeaponOptionsModal.tsx` sono 4 (la nuova è il suggerimento: tipo dell'arma, non un incantesimo).
- `RuneDowngradeCost.test.tsx`: l'helper leggeva il costo del pulsante cercando un figlio di tipo numero; ora il costo è scritto da `formatAmount`, quindi legge il pezzo dopo « (» e lo converte. Le attese sui valori sono le stesse.

Altri lettori controllati: `grep equippedShield` (le assegnazioni sono solo in `DefensePanel`, `defenseEquip`, `grantedItems`, `hardlightBuckler`, `sellItems`); `EXTRA_DAMAGE_TYPES` (solo `WeaponOptionsModal`); `splitExtraDamage` legge il tipo della riga salvata, non l'elenco, quindi riga del Colpo e tiri di un valore vecchio non cambiano; `weaponOptions.standard` (solo le tre finestre); `t('actions.buy')` (i cinque pulsanti).

## Comandi eseguiti
- Parte 1, test montati prima del fix: 10 rossi e 2 guardie verdi («Compra» e «Riponi», corretti da #329).
- Parte 1 dopo il fix: `ShieldHpOnSlotChange.dom`, `defenseEquip`, `hardlightBuckler`, `baseRunes`, `customGear`, `customMaterials`, `itemToggleStats`, `__reference__/stacking`, `BuyAddsCopy`, `DefensePanel*`, `GearPanel*`, `grantedItems*`, `sellItems*`, `sheetCharacterActions*`, `situationalRowNames`: 22 file, 317 test verdi (2 fork).
- Parte 2, `ShopWindowsIt.dom.test.tsx` prima del fix: rossi tutti i casi italiani (sotto); verdi la guardia sul valore salvato, quella inglese e quella sulle sei voci della tabella. Dopo il fix: 13/13.
- Area (nomi: finestre delle opzioni, materiali, prezzi, cataloghi, dizionari, glossario, difesa): 59 file; al primo giro 7 rossi nei 3 file di test elencati sopra, poi quei file 46/46 verdi.
- `npx tsc -b`: 0 errori. `npx eslint` sui file toccati: 0 errori, 1 avviso già presente (`WeaponOptionsModal.tsx`, `useMemo` senza `weapon`, riga non toccata).
- test:guardie: **verde** in 161 s (174 s con la generazione dei dati): 63 + 9 + 1 file nelle tre configurazioni.
- `check:delegato -- --base origin/lavoro/migliorie-6 --allow "<file toccati>"` (senza `--audit`): **VERDE** (area, residui, sezioni di consegna, i18n, `tsc -b` 0 errori, eslint 0 problemi su 19 file, `qaFixtures`, 12 file di test cambiati).
- `npm run lint`: 0 errori, 62 avvisi, cioè il tetto (`--max-warnings 62`): nessun avviso in più.
- Dopo le richieste del coordinatore: prima del fix 8 rossi (7 sul tipo scritto e 1 nel test «Compra», che aveva un selettore sbagliato; corretto il test); dopo, area delle opzioni dell'arma 24 file / 212 test verdi, più `damageDiceOwnRules` e `sf2Jousting` (filtro: 4 file, 58 verdi); `WeaponCustomDamageType` 14/14; `tsc -b` 0 errori; `check:delegato` VERDE (24 file, eslint 0 su 21, 13 file di test); `test:guardie` verde (167 s, 182 s con i dati); `npm run lint` 0 errori, 62 avvisi.
- Dopo la revisione, col PC impegnato nei controlli del coordinatore (un file alla volta, `maxForks=1`): prima del fix 19 rossi in `WeaponCustomDamageType.dom` (poi corretto il nome di un campo nel test della scomposizione e rivisto rosso da solo); dopo il fix 37/37. Verdi anche `ShopWindowsIt.dom` 14, `damageTypes` 58, `weaponCustomOptions` 16, `weaponCustomOptionsInactive` 2, `weaponCustomOptionsIntegration` 11, `spellDamageLocalizeScan` 9, `barbarianRageDamageType` 5, `damageBreakdown` 14, `spellText` 9, `spellTextMini3a` 1, `strikeDamageCaratterizzazione` 4. `eslint` sugli 11 file toccati: 0 errori, il solo avviso già presente in `WeaponOptionsModal.tsx`.
- Col PC libero, dopo il merge di `origin/lavoro/migliorie-6` (e5d0a23e1, con #332; commit `a0a205327`, nessun conflitto; i quattro lettori usano ancora `strikeDamageType`): test pertinenti 101 file / 1370 test verdi (2 fork); `check:delegato` senza audit VERDE (30 file, `tsc -b` 0 errori, eslint 0 su 27, 18 file di test); `test:guardie` verde (194 s, 210 s con i dati); `npm run lint` 0 errori, 62 avvisi (tetto). Suite completa, `test:isolated`, audit e build: non eseguiti, li fa il coordinatore.

## Checklist
1. Test rosso prima del fix: **sì**, per ogni difetto (elenco sotto); le guardie nate verdi sono dichiarate.
2. Stringhe in entrambe le lingue: **sì**, l'unica chiave nuova ha EN e IT; provata in italiano.
3. Nomi inglesi nell'interfaccia italiana: **sì** per quanto toccato (suggerimento in italiano). Il «Danno» di base dei cataloghi non è stato toccato.
4. Slug e `_id`: **non applicabile**, nessun rilevatore di talenti o oggetti nuovo; le voci si trovano con id di gioco e `instanceId`.
5. Livello: **non applicabile**, nessun effetto con soglia di livello.
6. Righe inerti nel pannello situazionale: **non applicabile**, pannello non toccato.
7. Dati calcolati non salvati nell'inventario: **sì**. Sulla voce vanno i PF attuali (stato, non valore derivato), nel campo `customization.currentHP` che «Riponi» usava già.
8. Desktop e mobile: **sì** da codice (stessi componenti); non provato nel browser.
9. Doppia applicazione: **sì**. `keepEquippedDefenseItem` con una voce esistente la aggiorna senza crearne; chiamata due volte di fila («Compra» poi equipaggia) non duplica (test «Compra»).
10. Il report dice quello che fa il codice: **sì**, conteggi presi dai comandi.
11. Regola dal manuale: **non applicabile** per la parte 1 (conservazione dello stato dell'inventario). Per i tipi di danno vale la regola del progetto (Remaster: vitalità e vuoto, niente allineamento, AGENTS.md) e l'elenco del brief; il manuale non è stato riaperto.
12. Advisor: **sì** (sezione sotto).
13. Estensione ad altri oggetti: **sì**. Armatura insieme allo scudo nella parte 1 (stesso meccanismo di slot, test «armatura senza voce» e «Aggiungi gratis di un'armatura»); nella parte 2 le tre finestre delle opzioni, una prova per ciascuna.
14. Test di tutta l'area: **sì** (comandi sopra).
15. Tutte le strade dello stesso dato: **sì**, vedi «Altri lettori controllati».
16. Collisioni e doppioni: **sì**. La voce nuova ha un `instanceId` proprio; «Aggiungi gratis» di un oggetto posseduto non ne crea una seconda.

## Test visti rossi prima del fix
`ShieldHpOnSlotChange.dom.test.tsx`:
- «Scambia» dal dettaglio nell'inventario, poi di nuovo con A (16 invece di 11);
- «Equipaggia» su un'altra copia dello stesso scudo (16);
- «Aggiungi gratis» di uno scudo senza copie (nessuna voce creata);
- scudo senza voce a 11 + «Aggiungi gratis» (lo scudo spariva);
- «Togli» su uno scudo senza voce (spariva);
- due copie senza copia fissata (PF non salvati);
- riequipaggiare lo scudo già imbracciato (16);
- barriera scambiata (bracciale a 24 invece di 17);
- armatura senza voce cambiata (spariva);
- «Aggiungi gratis» di un'armatura senza copie (nessuna voce).

Guardie mai rosse: «Compra» poi «Scambia», «Riponi» poi «Equipaggia».

`ShopWindowsIt.dom.test.tsx`:
- tendina del danno extra con «Malvagio»;
- suggerimento senza «tagliente»;
- «Compra (0.2 mo)» nel catalogo equipaggiamento e nel catalogo armi;
- «Compra (100.5 mo)» nelle opzioni di armatura, scudo e arma (al primo lancio questi tre fallivano per un id sbagliato del materiale di prova; corretto il test, rivisti rossi per il punto decimale);
- «Legno di Pesco (Standard)» nelle tre finestre.

Guardie mai rosse: in inglese resta il punto; le sei voci a prezzo 0 della tabella. Il valore pre-Remaster salvato («Salva senza pagare» e «Compra») nasce verde: visto rosso solo rompendo apposta il codice.

`WeaponCustomDamageType.dom.test.tsx` (mazza, contundente), rossi prima del fix:
- «tagliente», «Tagliente», « TAGLIENTE » salvati com'erano invece di `slashing`;
- carta e tiro dalla voce salvata dalla finestra (tipo «Tagliente» invece di `slashing`);
- in inglese «Slashing» non diventava `slashing`;
- campo di soli spazi salvato come tipo;
- riaprendo, `slashing` si leggeva in inglese nell'interfaccia italiana.

Nati verdi: «slashing» scritto in italiano, testo libero invariato, `slashing` letto in inglese, `evil`/`holy`/testo libero salvati senza toccare. L'andata e ritorno su tutti i tipi delle armi del catalogo è nata col codice (la funzione non c'era).

Dopo la revisione, rossi prima del fix (stesso file):
- «taglienti», «Sonico», «sonori», «sonici», «vitale», «vitali», «contundenti», «spirituali» salvati com'erano;
- scheda salvata con «tagliente», «Tagliente», «taglienti», « TAGLIENTI »: carta e tiro diversi da quelli con `slashing`;
- «sonico», «vitale», «fuoco» salvati: il tiro riceveva la parola italiana;
- tipo di soli spazi salvato: il tiro non riceveva il tipo dell'arma;
- scomposizione del danno: bonus manuale di tipo «tagliente»;
- `pf2e-math`: con l'Ira del drago rosso e «fuoco» il bonus usciva dal totale;
- in inglese la parola italiana salvata restava «tagliente».

Nati verdi: «sacro», «Fisico», «constructor», «toString» al salvataggio. I due controlli su `TYPED_DAMAGE_WORDS` in `damageTypes.test.ts` (nessuna parola per due tipi, tutte minuscole) sono nati col codice.

## Misure CSS
Nessun CSS toccato.

## Da ricontrollare nel browser
Tutte a 1440 e 375 px, in italiano.
- Inventario: scudo A imbracciato a 11 PF (dopo un «Riponi» a 16 e di nuovo danni), «Scambia» con B, poi di nuovo A → A a 11.
- Difesa → catalogo scudi → «Aggiungi gratis» di uno scudo mai posseduto → il nuovo è imbracciato, il vecchio è nello zaino coi suoi PF, e il nuovo ha la sua riga.
- Difesa → × («Togli») su scudo e su armatura → l'oggetto resta nello zaino.
- Bracciale di Luce Solida: barriera attiva e danneggiata, scambio con uno scudo vero, poi riattivazione → PF della barriera come erano.
- Arma → Opzioni → «Danno extra»: la tendina non ha le quattro voci vecchie; il suggerimento di «Tipo danno personalizzato» è in italiano.
- Arma contundente → Opzioni → scrivere «Tagliente» e salvare: carta e tiro in tagliente; riaprendo si legge «tagliente».
- Armi → catalogo → Pugnale: «Compra (0,2 mo)» e «Prezzo 0,2 mo»; catalogo equipaggiamento, un oggetto da 0,2 mo.
- Opzioni di arma, armatura, scudo → tendina «Materiale»: «Legno di Pesco (prezzo non indicato)»; a 375 controllare che la voce più lunga non allarghi la finestra.

## Non verificato
- Nessun browser (non autorizzato dal brief).
- Suite completa, `test:isolated`, audit e build: li fa il coordinatore.
- Scudi dati a un compagno dall'inventario: la voce lascia il personaggio, fuori dall'invariante dello slot, non provato.
- I prezzi veri dei sei materiali (non sono nel GM Core, secondo il commento della tabella).

## Seguiti (fuori ambito, non toccati)
- Punto decimale ancora presente fuori dalle finestre di acquisto: «Prezzo» in `GearPanel` (riga e dettaglio), `CurrencyEditor` («Totale: 15.00 mo»), `CraftingPanel` (`toFixed(2)`), frazioni di rame in `GearSellSection`, prezzo in `BrowseItemDetailModal`, tesoro del GM.
- I sei materiali senza prezzo continuano a costare 0 nel conto di «Compra» (per scelta della tabella): chi li sceglie paga solo le rune.
- Per codice, nella scomposizione del danno le altre voci (arma base, rune, caratteristica) usano il tipo dell'arma che ricevono e non il campo personalizzato; era già così, non toccato e non provato nell'app.
- «Sacro» ed «Empio» restano nella tendina del danno extra: il Player Core 1 li chiama tratti («holy trait», p. 456; «unholy trait», p. 462); il brief non li citava.

## Decisioni richieste
Nessuna aperta. Risposte del coordinatore dopo la PR:
1. **Tipo pre-Remaster già salvato:** va bene l'etichetta sotto la tendina, purché salvare senza toccare non lo cambi (non lo cambiava; coperto da test per «Salva senza pagare» e «Compra»).
2. **«prezzo non indicato»** al posto di «Standard»: ok.
3. **Attese dei test esistenti cambiate:** ok.
4. **Tipo scritto in italiano:** da correggere su questo branch; fatto («Dopo la PR»).

## Advisor
4 consultazioni.
1. Prima di scrivere codice (tutte e due le parti): invariante dentro le due funzioni di equipaggiamento, salvataggio prima del riordino delle copie, barriera riconosciuta da `temporary` senza ciclo di import e verifica dei suoi PF (difetto confermato), nessuna voce per la barriera; per la parte 2 una sola funzione per i prezzi, grep di tutti i pulsanti, prova che il valore salvato resta, etichetta dei materiali decisa dopo aver letto la tabella.
2. A lavoro committato: aggiunta la sezione «Decisioni richieste»; fatte controllare con grep le affermazioni sui chiamanti di `formatPrice`, sulle rune e su «Sacro»/«Empio», e il lint completo col tetto; aggiunta la decisione 4 sul testo libero.
3. Prima della correzione del tipo scritto: conversione in un solo punto (`buildUpdatedItem`) e non nei lettori, casella libera invece della tendina, valore rimostrato tradotto riaprendo la finestra, test a catena su un'arma contundente (con la Spada Lunga sarebbe stato vero a vuoto), prova del salvataggio con «Compra» vista rossa rompendo il codice.
4. Prima della bassa della revisione: funzione in lettura invece della migrazione, mappa in `data/damageTypes.ts` (importa solo le icone, niente cicli da `pf2e-math`), plurali presi dagli aggettivi, parametri semplici (senza `tsc`), un test che tocchi anche i due lettori di `damageBreakdown` e quello di `pf2e-math`.

## Lezione nuova
Lezione nuova: `docs/lezioni/test-tipi-lint.md` — un materiale personalizzato di prova senza il prefisso `custom:` viene scartato in silenzio.
