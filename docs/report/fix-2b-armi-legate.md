# Lotto 2B: armi legate e blocco statistiche (N28, N29, N27 solo K9E-01)

## Esito

Fatto. Le sette righe K9E-01…07 sono corrette e l'elenco noto `src/audit/k9Ext.known.ts` è vuoto. Branch `claude/fix-2b-armi-legate`, base `lavoro/migliorie-6` (`8cc4317f0`). La PR va unita dopo il deploy dell'ondata 1.

| chiave | casi prima (normale / completa) | dopo |
|---|---|---|
| K9E-01 | 6 / 33 | 0 (riga tolta) |
| K9E-02 | 3 / 3 | 0 (riga tolta) |
| K9E-03 | 3 / 3 | 0 (riga tolta) |
| K9E-04 | 8 / 8 | 0 (riga tolta) |
| K9E-05 | 5 / 5 | 0 (riga tolta) |
| K9E-06 | 2 / 2 | 0 (riga tolta) |
| K9E-07 | 6 / 6 | 0 (riga tolta) |

Nessun caso è risultato «voluto».

## File e comportamento

- **Blocco statistiche** (`utils/statBlock.ts`, K9E-01): le pile dicono la quantità («• nome (Bulk X) ×N»); un oggetto solo non ha numero.
- **Armi Aristocratiche** (`aristocraticArmsPicks.ts`, `aristocraticArms.ts`, `weaponFamiliarity.ts`, K9E-07): familiarità e specializzazione critica valgono per il TIPO d'arma scelto (arma base), su ogni copia e anche per i lettori senza voce dello zaino (catalogo). La scelta salvata resta una voce dello zaino, con accanto l'arma di quella voce: il tipo resta anche se la copia esce dallo zaino. La seconda scelta deve essere di un tipo diverso dalla prima.
- **Esemplare** (`exemplarSpark.ts`, `exemplarImmanence.ts`, `weaponStrikeView.ts`, `ExemplarModal.tsx`, K9E-02 e K9E-06): il legame ikon → arma è la voce dello zaino (`instanceId`). La tendina offre solo le armi ammesse dall'«Usage», una riga per voce («(2)» per i nomi uguali). Un legame salvato non più ammesso, o un'arma tolta, resta scritto nella tendina come voce disattivata e non dà niente, neppure la spunta facoltativa. Con Stelle Gemelle divise riceve scintilla e `twin` anche un'altra copia della stessa arma.
- **Bende e ikon** (`exemplarSpark.ts`: `isHandwrapsLink`): le Bende dei Colpi Possenti nel catalogo sono un'arma senz'armi, e la tendina vecchia permetteva di legarle a un ikon. Non sono un Colpo, quindi quel legame spegneva l'effetto su tutti i Colpi, senza nemmeno la spunta (succedeva anche prima di questo lotto). Ora la tendina non le offre, e un legame salvato alle bende vale come nessun legame: resta la spunta facoltativa, da accendere sul Pugno. Il valore salvato non si cancella; la tendina lo mostra come «non ammessa da questo ikon».
- **Campione** (`championBlessingSystem.ts`, `strikeData.ts`, `ChampionModal.tsx`, K9E-03): l'Armamento Benedetto è una voce dello zaino; le bende valgono per i pugni.
- **Tendine** (`inventoryData.ts`: `getInventoryEntryOptions`; i due modali; `en.ts`/`it.ts`: `boundWeapon.gone`, `boundWeapon.notAllowed`; K9E-04 e K9E-05): nomi nella lingua dell'interfaccia, ricomposti dalle rune, mai il nome salvato in inglese.
- **Migrazione** (`types/character.ts`: `migrateBoundWeapons`): i valori vecchi (identificativo di catalogo) passano all'`instanceId` della prima voce di quell'arma, impugnata per prima. Se non c'è nessuna voce il valore resta (la scelta non si cancella). Seconda lettura: nessun cambiamento.
- **Anteprima delle opzioni dell'arma** (`WeaponsPanel.tsx`): passava la definizione di catalogo senza `instanceId`, quindi con il legame per voce l'anteprima di un'arma legata a un ikon avrebbe perso gli effetti.
- **Audit** (`src/audit`): `k9Ext.known.ts` con `EXT_KNOWN`, `EXT_EXCEPTIONS` ed `EXT_KNOWN_CASES` vuoti; in `k9InvariantsLib.ts` le voci `ikon-esemplare` e `armamento-benedetto` passano a `saves: 'voce'` (l'audit deve confrontare ciò che l'app ora salva).
- **Fuori area, una riga**: `src/i18n/glossario-whitelist.json`, voce di `championBlessingSystem.ts` da `descriptionIt@75` a `descriptionIt@76`. L'`import` nuovo sposta il testo di una riga; il testo e il difetto C9 («runa Rinforzo minore») restano com'erano, non li ho corretti.
- `docs/MAPPA-APP.md`: tre righe nuove (Armi Aristocratiche, arma legata a un ikon, Armamento Benedetto).
- Non ho toccato i file della catena BG (`originGrants.ts`, `backgroundItemFeats.ts`, `featSlotUsage.ts`, `redundantFeatCopies.ts`), né `lingua-layout-noti.json` o `flussi-noti.json`.

Altri lettori controllati: i lettori del legame ikon (tratti del Colpo, soglia del critico, spunte di immanenza, anteprima delle opzioni, modale), quelli dell'Armamento Benedetto (runa, specializzazione critica) e quelli della familiarità (danno, Spirit Striking, MAP, gittata, catalogo), tutti attraverso le funzioni cambiate e i 123 file di test dell'area. Nelle liste note di `testoIt` non ci sono righe per `ExemplarModal` o `ChampionModal`, quindi non ho tolto niente.

## Regole: fonti

- **Armi Aristocratiche** (descrizione del talento; nei manuali .txt il talento non c'è): «You have familiarity with either one martial weapon of your choice; two simple or martial weapons of your choice from your house's preferred weapons list; or one advanced weapon of your choice». L'applicazione al tipo era già decisa dal coordinatore.
- **Armamento Benedetto** (descrizione): «Select one weapon or handwraps of mighty blows … change the spirit to inhabit a different armament».
- **Ikon**: «Ikons are items or bodily features intrinsically linked to you».
- **«Usage» dei nove ikon d'arma**: War of Immortals, riga del file .txt indicata; coincidono con le descrizioni nei JSON. Test: `ikonWeaponLink.test.ts › «Usage» dei nove ikon d'arma › <ikon>: «<frase>»` (un caso per ikon, con un'arma ammessa e una rifiutata).

| ikon | «Usage» | riga | cosa ammette l'app |
|---|---|---|---|
| Barrow's Edge | melee weapon that deals slashing or piercing damage | 1963 | mischia con danno tagliente o perforante, anche per `versatile-s` / `versatile-p` |
| Gleaming Blade | a weapon in the sword or knife group, or a melee unarmed attack that deals slashing damage | 1997 | gruppo spada o coltello, o senz'armi tagliente |
| Hands of the Wildling | a melee free-hand weapon or a melee unarmed Strike | 2022 | senz'armi, o mischia con `free-hand` |
| Mortal Harvest | a sickle or any weapon from the axe, flail, or polearm group | 2047 | base falcetto, o gruppo ascia / flagello / arma ad asta |
| Noble Branch | a staff, bo staff, fighting stick, khakkara, or any weapon in the spear or polearm weapon group | 2054 | le quattro basi, o gruppo lancia / arma ad asta |
| Shadow Sheath | a holster or sheath shaped for a one-handed thrown weapon of light Bulk or less | 2073 | una mano, ingombro L o meno, tratto da lancio |
| Starshot | a ranged weapon | 2114 | arma con gittata |
| Titan's Breaker | any melee weapon in the club, hammer, or axe group, or any your melee unarmed Strikes that deals bludgeoning damage | 2126 | mischia nei gruppi clava / martello / ascia, o senz'armi contundente |
| Unfailing Bow | a ranged weapon | 2159 | arma con gittata |

## Comandi eseguiti (con risultato)

- Test dell'area (checklist 14): `npx vitest run <123 file> --poolOptions.forks.maxForks=2`: 123 file, 1940 test verdi.
- Audit K9 (`k9Invariants`, `k9Names`, `k9Typed`, `k9ParityLib`, `obsidianEsporta`, config audit, `maxForks=2`): modalità normale 96/96, `AUDIT_FULL=1` 96/96.
- `test:guardie: esito`: tutto verde in 274 s (principale 63 file, 3708 test e 11 saltati; audit 12 file, 159 test; isolati 2 test). Il primo giro era rosso per i 2 test di `glossarioVietati` dovuti allo spostamento di riga descritto sopra.
- `npm run audit:effects` (`maxForks=2`): 61 file verdi, 685 test e 5 saltati, 756 s.
- `npx tsc -b`: exit 0.
- `npm run check:delegato -- --base origin/lavoro/migliorie-6 --allow <i 30 file cambiati>` (senza `--audit`): VERDE (area, `tsc -b` 0 errori, chiavi i18n allineate, dati intatti, 20 file di test cambiati verdi). Nota del controllo: aspetto toccato in 1 file, da guardare a 1440 e 375.
- Lint: eslint, dentro check delegato, 0 problemi su 27 file.

Dopo la correzione delle bende: i 6 file dell'Esemplare (89 test) verdi; secondo giro di `test:guardie` tutto verde in 412 s (3708 test e 11 saltati, audit 159, isolati 2); check delegato di nuovo VERDE (`tsc -b` 0 errori, eslint 0 problemi su 27 file, 20 file di test verdi). `audit:effects` e i 123 file dell'area sono stati lanciati prima di questa correzione, che tocca solo il legame alle bende.

La base `lavoro/migliorie-6` è avanzata di 8 commit (lotto 1J) durante il lavoro: file in comune `MAPPA-APP.md`, `en.ts`, `it.ts`; il merge di prova (`git merge-tree`) non ha conflitti. Il branch non è stato riallineato.

Non lanciati: `qa:lingua-layout`, `qa:flussi` e ogni browser (vietati dal brief); suite completa e build (restano al coordinatore).

## Test riscritti sulla regola nuova

Nessuno snapshot riscritto. Riscritte attese che descrivevano il comportamento vecchio:

- `designatedArms.test.ts`: dalla regola «per copia» a quella «per tipo»; la seconda scelta non offre più lo stesso tipo.
- `championBlessings.test.ts`: Armamento Benedetto per voce invece che per identificativo di catalogo.
- `exemplarImmanence.test.ts`, `exemplarSpark.test.ts`, `rangeSeguiti.test.ts`, `sf2PresaResidui.test.ts`, `sf2AttiviSistemiB.test.ts`: il personaggio di prova ha le voci nello zaino e il Colpo porta l'`instanceId`; dove il vecchio test legava un'arma non ammessa dall'ikon (arco o giavellotto a ikon da mischia) ho messo un'arma ammessa.
- `statBlock.test.ts`: attesa «tutti gli oggetti» con la quantità.

## Checklist

1. Test rosso prima del fix: sì tranne uno, l'anteprima delle opzioni dell'arma (vedi sotto).
2. Stringhe in entrambe le lingue: sì, `boundWeapon.gone` e `boundWeapon.notAllowed` in `en.ts` e `it.ts`.
3. Nomi inglesi nell'interfaccia italiana: sì, le due tendine usano il nome ricomposto in italiano (K9E-04 e K9E-05).
4. Slug e `_id`: sì per Armi Aristocratiche (test «featId slug e Foundry _id»); gli ikon sono identificati dal `_id` già in uso nella scheda.
5. Livello: sì, Armi Aristocratiche non è attivo sotto il suo livello e le scelte restano salvate.
6. Righe inerti nel pannello situazionale: n.a., nessuna riga nuova; le spunte di immanenza compaiono solo senza legame, e con un legame non valido spariscono.
7. Dati calcolati non salvati nell'inventario: sì, si salva solo la scelta (`instanceId`).
8. Desktop e mobile: sì per il motore (lettori comuni); le schermate sono da ricontrollare.
9. Doppia applicazione: sì, con il legame non resta la spunta facoltativa, e la runa dell'Armamento non si aggiunge se c'è già.
10. Il report dice quello che fa il codice: sì, i limiti sono in «Non verificato».
11. Regola dal manuale: sì, tabella sopra; Armi Aristocratiche solo dalla descrizione.
12. Advisor: sì, sezione sotto.
13. Estensione ad altri oggetti: sì, una riga per ognuno dei nove ikon d'arma con il suo caso di test.
14. Test di tutta l'area: sì, 123 file.
15. Tutte le strade dello stesso dato: sì, riga «Altri lettori controllati».
16. Collisioni e doppioni: sì, due copie uguali hanno voci distinte nella tendina e id di spunta separati per voce.

## Test visti rossi prima del fix

- `statBlock.test.ts` › «le pile dicono la quantità, come la riga dello zaino; un oggetto solo non ha numero» (rossi anche due casi «tutti gli oggetti»).
- `designatedArms.test.ts`: 8 test sul tipo, fra cui «designata un'arma sola (marziale): ha l'effetto il suo TIPO, le altre armi no» e «il tipo vale anche per un lettore senza la voce (catalogo: Sfoglia, finestra delle armi)».
- `ikonWeaponLink.test.ts`: 18 rossi su 21 alla prima corsa, fra cui «con due Spade Lunghe il danno spirituale va solo alla voce legata, anche per una copia aggiunta dopo», i nove casi «Usage» e «il legame passa alla prima voce impugnata di quell'arma…». Verdi anche prima (fanno da guardia): «arma legata tolta dallo zaino…», «un legame che l'ikon non ammette non da' niente…», «senza una voce di quell'arma il valore resta com'e'…».
- `championBlessings.test.ts`: 3 rossi (per voce, bende, migrazione).
- `ikonWeaponLink.test.ts` › «le bende non sono un Colpo: la tendina non le offre, e un vecchio legame alle bende lascia la spunta facoltativa sul Pugno»: rosso prima della correzione. Il test vicino «il Colpo da lancio della voce legata tiene la voce…» è nato verde: è una guardia sul Colpo da lancio.
- K9E-04 e K9E-05 (nomi nelle tendine): non hanno un test unitario proprio. Il rosso era nell'audit K9 («le voci sono in italiano», tendine montate), registrato sulla base nelle righe note con 8 e 5 casi; ora le righe sono tolte e l'audit è verde.
- **Anteprima delle opzioni dell'arma** (`WeaponsPanel.tsx`): nessun test visto rosso. La correzione sta in una funzione interna al componente; va guardata nel browser.

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser (1440 e 375)

- Modale dell'Esemplare, scheda della scintilla, «Arma legata agli ikon d'arma»: nomi italiani, due copie con «(2)», solo armi ammesse, voce disattivata per un legame non più valido o per un'arma tolta (il testo lungo non deve uscire dalla tendina a 375).
- Modale del Campione, tendina dell'Armamento Benedetto: stessi controlli.
- Carte delle armi: con due copie, danno spirituale e specializzazione critica solo su quella legata.
- Opzioni di un'arma legata a un ikon: l'anteprima mostra gli effetti.
- «Copia blocco statistiche»: le pile hanno «×N».

Per `qa:flussi` e `qa:lingua-layout`: cambiano i nomi nelle due tendine e il blocco statistiche. Non ho aggiornato nessuna lista.

## Non verificato

- Nessuna prova nel browser.
- Armi Aristocratiche: una seconda scelta salvata con lo stesso tipo della prima ora è ignorata. Se si ripete il talento dalla finestra di scelta (che ricrea la voce del talento), l'arma salvata si riscrive solo per le copie presenti.
- Gli altri Colpi senz'armi (artigli, fauci, posture) non si possono legare a un ikon: la clausola senz'armi di Gleaming Blade (attacco tagliente) non si raggiunge con un legame; senza legame resta la spunta facoltativa.
- Ikon: l'«Usage» si legge dall'arma di catalogo; le opzioni delle armi su misura (per esempio l'innovazione dell'Inventore) non contano, e le armi homebrew non sono offerte.
- Stelle Gemelle: l'altra metà deve essere un'altra voce dello zaino; con tre o più copie se ne sceglie una (prima quella impugnata). Le copie create dalla Guaina d'Ombra non sono modellate.
- Armamento Benedetto con le bende tolte dallo zaino: la benedizione non va più ai pugni.
- Migrazione: con più copie sceglie la prima impugnata; il giocatore può cambiarla dalla tendina.

## Decisioni richieste

Nessuna aperta. Le due che avevo lasciato (Pugno negli ikon senz'armi, tipo di Armi Aristocratiche perso con la copia) sono state decise nella revisione della #374 e corrette: vedi sotto. I limiti sono in «Non verificato».

## Dopo la revisione della #374 (0 alte, 0 medie, 1 bassa, più il seguito sul Pugno)

- **Tipo di Armi Aristocratiche (bassa)**: accanto alla scelta la voce del talento salva l'arma di catalogo della voce scelta (`CharacterFeat.designatedWeapons`, per `instanceId`). Ho salvato l'arma di catalogo e non la sola arma base, perché da lì si ricavano anche categoria e lista della casata, e la scelta si convalida come quando la copia c'è. La scrive `rememberAristocraticArmsWeapons` a ogni ricalcolo (dentro `migrateFeatPlanChoices`), quindi le schede salvate senza il dato lo ricevono dalla voce se c'è ancora. Venduta e ricomprata la spada, familiarità e bonus d'attacco restano. La riga del piano senza la copia dice «Tipo: <arma base>» (chiave nuova `designated.typeOnly`, EN e IT). Una scelta la cui voce era già sparita prima di questa versione resta salvata e non fa nulla.
- **Pugno negli ikon**: la tendina offre «Pugno» (`FIST_WEAPON_ID`) solo agli ikon che ammettono il suo Colpo senz'armi (`ikonAdmitsFist`, stessa funzione dell'«Usage» sul Pugno del personaggio): Hands of the Wildling (War of Immortals, r. 2022: «a melee free-hand weapon or a melee unarmed Strike») e Titan's Breaker (r. 2126, solo senz'armi contundente). Gleaming Blade (r. 1997) no: vuole danni taglienti. Un Colpo si confronta con `strikeKey` (voce dello zaino, oppure il Pugno), quindi il legame vale anche per le imbuizioni (tratto di Hurl at the Horizon sul Pugno). Il 19 naturale di Branched Tree of Pain chiede danni perforanti o taglienti, quindi sul Pugno non si applica. Con Stelle Gemelle divise e Pugno legato, il Pugno riceve `twin`; non c'è una seconda copia.
- File in più rispetto al giro precedente: `featPlanChoices.ts` (riga del piano), `featChoiceMigration.ts` (dove si salva il dato).
- Test visti rossi prima della correzione: `designatedArms.test.ts` › «copia scelta tolta dallo zaino…», «spada venduta e ricomprata…», «la riga del piano dice il tipo anche senza la copia…», «scheda salvata senza il tipo…», «scelta cambiata…»; `ikonWeaponLink.test.ts` › «il Pugno si offre solo agli ikon che lo ammettono» (4 casi) e «ikon legato al Pugno: danno spirituale e tratto dell'imbuizione sul solo Pugno» (rosso nella prima stesura, con in più un'asserzione sul 19 che poi ho tolto perché valeva sempre; il controllo del tratto è stato aggiunto prima della correzione). «il Pugno legato a un ikon che non lo ammette…» era verde anche prima: è una guardia.
- **Dopo il secondo parere dell'advisor**: (a) la riga del piano leggeva l'arma salvata da qualsiasi talento, quindi con la stessa spada scelta anche per Arma Distintiva pure quella riga diceva «Tipo: …»; ora legge solo la propria voce (test visto rosso: «la stessa spada scelta anche per Arma Distintiva…»). (b) «Pugno» è un Colpo solo: test con artigli di stirpe e scudo imbracciato su `getStrikeLine` e sulla carta («Pugno» e' un Colpo solo…); il codice era già giusto, il test è una guardia (il suo primo rosso era un errore del test: il Pugnale ha di suo il tratto da lancio). (c) Un Pugno legato a un ikon che non lo ammette più (Hand of the Lich lo rende da vuoto, lo Spezzatitani lo rifiuta) in tendina dice «non ammessa da questo ikon» (nessun test: è nel componente).
- Test riscritto sulla regola: in `designatedArms.test.ts` le due attese «copia tolta, l'effetto finisce» ora chiedono che il tipo resti.
- Comandi: 98 file di test collegati (1554 test) verdi; audit K9 (9 file, 70 test) verde normale e `AUDIT_FULL=1`; `test:guardie` tutto verde in 236 s (3708 test e 11 saltati, audit 159, isolati 2; il primo giro era rosso su `rawFeatsReads` per le letture di `character.feats` del dato salvato, ora segnate `// feats-grezzo:` con il motivo); check delegato VERDE (32 file, `tsc -b` 0 errori, eslint 0 problemi su 29 file, 34 file di test). `audit:effects` non rilanciato dopo queste correzioni (lo è stato dopo il secondo parere: riga sotto).
- **Giro finale, sul codice consegnato**: `test:guardie` tutto verde in 230 s (3708 test e 11 saltati, audit 159, isolati 2); `audit:effects` 61 file verdi, 685 test e 5 saltati (783 s); check delegato VERDE (`tsc -b` 0 errori, eslint 0 problemi su 29 file, 34 file di test; il primo giro era rosso per un errore di tipo nel test nuovo del Pugno, corretto togliendo una proprietà inutile, poi `ikonWeaponLink` 31/31). Base `lavoro/migliorie-6` avanti di 8 commit: merge di prova senza conflitti.
- **Ricontrollo della #374 (0 alte, 0 medie, 1 bassa)**: il Colpo del Pugno riprende la voce `{ id: 'fist' }` salvata nello zaino, con il suo `instanceId`; `strikeKey` guardava prima quello, e il Pugno legato perdeva il danno dell'ikon sulla riga e sulla carta. Corretto in una riga: l'`id` del Pugno vince sull'`instanceId`. Test visto rosso: `ikonWeaponLink.test.ts` › «un Pugno con una voce salvata nello zaino resta legato…». Dopo la correzione: 33 file di test collegati (679 test) verdi, check delegato VERDE (`tsc -b` 0 errori, eslint 0 problemi). `test:guardie`, `audit:effects` e K9 non rilanciati dopo questa riga. Artigli e posture legati a un ikon: seguito tenuto dal coordinatore.
- Nel browser, in più: tendina dell'Esemplare con la voce «Pugno» (Mani del Selvaggio e Spezzatitani), e riga del piano di Armi Aristocratiche dopo aver tolto l'arma scelta («Tipo: …»), a 1440 e 375.

## Advisor

- Prima del codice: consigliati l'ordine dei fix, lo stato «altra arma» per un legame non più valido, il disegno della migrazione e l'aggiornamento di `saves` nell'audit. Seguito.
- Finale: chiesto di controllare tutti i lettori del legame (anche il Colpo da lancio) e i vecchi legami ai Colpi senz'armi; da qui il caso delle bende, corretto. I lettori passano i dati del Colpo con la voce dello zaino (`getEquippedStrikeItems`, la scheda delle armi, il lancio con `asThrownWeapon`, la stampa); l'anteprima delle opzioni era l'unico corretto in questo lotto. Il Pugno non è mai stato salvabile dalla tendina vecchia (non è nello zaino). Chiesto anche di dichiarare il test mancante dell'anteprima e di portare i due limiti tra le decisioni: fatto.

- Dopo le correzioni della revisione #374: chiesto di provare che «Pugno» indichi un Colpo solo e che «Tipo: …» non passi ad altri talenti (da qui il difetto di Arma Distintiva, corretto), il testo per il Pugno non più ammesso, i limiti qui sopra e un nuovo `audit:effects`. Seguito.

## Lezione nuova / Candidato hook / Candidato strumento

Candidato strumento: `glossario-whitelist.json` individua i testi dal numero di riga, quindi un `import` aggiunto in cima a un file fa diventare rosso `glossarioVietati`; una chiave basata sul nome della costante eviterebbe il falso rosso.
