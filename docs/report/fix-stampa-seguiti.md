# Seguiti della stampa dei compagni

## Esito

Fatto: i tre punti, più la scelta delle modifiche del costrutto, che mancava. Branch `claude/fix-stampa-seguiti` da `origin/lavoro/migliorie-6` (7458831fc).

- 42caa8b5c: «Visione crepuscolare» ovunque.
- 8829588ea: la gittata del Lanciatore a schermo ha il suo nome.
- 93c455fbc: Configurazione a Torretta e modifiche del costrutto nel menu.

Nessuna verifica nel browser.

## File e comportamento

| File | Cosa |
|---|---|
| `src/i18n/it.ts`, `src/data/i18n/{backgrounds,feats}.it.json`, `creatures-evoc-texts/e04`, `creatures-tranche-texts/l11` | Low-light vision è «visione crepuscolare» (eidolon, mostri, scheda, testi). «Penombra» come luce fioca è invariata |
| `src/i18n/glossario-vietati.json`, `docs/GLOSSARIO-IT.md` | regola `visione-in-penombra`; la riga dei sensi del glossario allineata |
| `src/components/desktop/InventorModal.tsx` | gittata: «Incremento di gittata 9 m» / «Range Increment 30 ft» (stessa funzione della stampa); spunta «Forma a torretta»; «(Immobilizzato)» accanto alla Velocità |
| `src/data/classFeatures.ts` | le modifiche del costrutto nel menu (al secondo giro la tabella è in `inventorConstructMods.ts`) |
| `src/data/classFeatureNamesIt.ts` | «Configurazione a Torretta» |
| `src/utils/inventorConstruct.ts` | `turretMode`: Lanciatore 1d6 e 60 piedi, `immobilized`; senza Lanciatore o sotto il 7° la spunta salvata non fa nulla |
| `src/utils/printCompanions.ts` | Colpo della forma normale e, sotto, «Torretta (1 azione, tratto Manipolare): Immobilizzato, 1d6+1, Incremento di gittata 18 m» |
| `src/i18n/en.ts`, `it.ts` | tre chiavi `invConstruct.turret*` / `immobilized` |
| `docs/MAPPA-APP.md` §2.14, `docs/lezioni/test-tipi-lint.md` | trappola delle modifiche del costrutto; lezione sul glossario |

**Regola** (Guns & Gears, Breakthrough Construct Modifications; nel .txt e nella description di Breakthrough Innovation, che coincidono): «While it's a turret, your innovation is immobilized, but the damage die from its projectile launcher increases to 1d6 and the range increment increases to 60 feet. You must have the projectile launcher modification to select this modification.» La trasformazione è una singola azione con il tratto manipolazione.

**Perché il menu**: le modifiche del costrutto non hanno un file di privilegio, quindi `getInventorModificationOptions('construct')` restituiva un elenco vuoto: in finestra non si poteva scegliere nemmeno il Lanciaproiettili (fixture e test lo scrivevano a mano). Turret Configuration da sola sarebbe stata irraggiungibile.

## Comandi eseguiti (con risultato)

Tutti con vitest su singoli file, `maxForks=2`:

- `npm run generate:pf2e-data`: invariati;
- glossario, `ContentBrowser`, `GMMonsterStatBlock`, `monsterRowsIt`, `monsterTextIt`, `originChoiceVariants` (6 file, 244 test): verdi;
- `secondClassPanels`, `PetAttackRolls.mazzoTavolo`, `InventorInvestigatorModals`, `OptionsModalsIt`, `classModalTextsB212`, `inventorOffensiveBoost`, `PrintPage5`, `inventorArmor`, `classFeatureStrikes`, `qaFixtures`, `importCycles`, `localizedEntityTextScan`, `spellDamageLocalizeScan`, `glossarioVietati` (14 file): un rosso del glossario («tratto manipolazione» nelle mie stringhe), corretto in «tratto Manipolare»; poi `glossarioVietati` e `printCompanions` verdi (90 test);
- `inventorConstruct`, `classFeatures`, `PetAttackRolls.danni`, `printCompanions` (69 test): verdi;
- `i18nParity`, `dictionaries`, `distanzeInMetriIt`, `itDictionaryEnglishScan`, `condizioniMaiuscoleUi`, `condizioniAccordateScan`, `caratteriSospetti`, `classModalsItalian`, `innovationNamesIt` (44 test): verdi;
- `npx eslint` sui file toccati: pulito;
- dopo la revisione dell'advisor: `glossarioVietati` e `PetAttackRolls.danni` (77 test) verdi; `npx tsc -b`: 0 errori (con il PC libero);
- test:guardie: non lanciato (brief); `check:delegato`: non lanciato (brief).

## Checklist

1. Test rosso prima del fix: sì (sotto).
2. Stringhe in entrambe le lingue: sì, tre chiavi nuove in EN e IT; test nelle due lingue per gittata e stampa.
3. Nomi inglesi nell'interfaccia italiana: sì per le righe nuove; metri.
4. Slug e `_id`: n.a., le modifiche sono salvate per nome come le altre.
5. Livello: sì, torretta a 6 (niente), 7, 14; scendendo e risalendo torna.
6. Righe inerti nel pannello situazionale: n.a., la spunta sta nel blocco del costrutto.
7. Dati calcolati non salvati: sì, si salva solo `turretMode`.
8. Desktop e mobile: la finestra dell'Inventore e la stampa sono uniche; da guardare a 1440 e 375.
9. Doppia applicazione: sì, il dado è scelto in un solo punto (`inventorConstruct.ts`); Potenziamento Offensivo resta a parte.
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: sì (sopra); casi limite nei test.
12. Advisor: sì.
13. Estensione ad altri oggetti: le sette iniziali del menu vengono dalla description di Construct Innovation, lette una a una: Mobilità Accelerata (Velocità 40), Costruzione Anfibia (nuoto 25), Dimensioni Maggiorate (Grande), Lanciaproiettili (Colpo a distanza), Schiera Sensoriale (sensi), Ingranaggi Meravigliosi (abilità) erano già calcolate (`inventorConstruct.test.ts`); Destrezza Manuale non cambia numeri.
14. Test di tutta l'area: sì per i file che nominano costrutto, Inventore, stampa e i testi toccati; la suite completa no.
15. Tutte le strade dello stesso dato: sì (lettori sotto).
16. Collisioni e doppioni: nessuna chiave o spazio condiviso nuovo.

## Test visti rossi prima del fix

- `glossarioVietati.test.ts` › «nessun termine vietato fuori dalla whitelist»: 8 voci.
- `PetAttackRolls.danni.dom.test.tsx` › «la gittata del Lanciatore ha il suo nome (it)» e «(en)».
- `inventorConstruct.test.ts` › «Turret Configuration», i cinque casi.
- `classFeatures.test.ts` › «construct: le sette iniziali al 1°…» (elenco vuoto).
- `PetAttackRolls.danni.dom.test.tsx` › «Configurazione a Torretta: si sceglie nello slot del 7°…».
- `printCompanions.test.ts` › «costrutto con Turret Configuration (it)» e «(en)».
- Mai rosso: «senza il Lanciatore la forma a torretta non compare» (il menu vuoto lo soddisfaceva già).

## Misure CSS

Nessun CSS toccato. La spunta è una `label` semplice nel blocco del costrutto.

## Da ricontrollare nel browser

Fixture `scripts/qa/fixtures/DCP12-inventore-lanciatore-L3.json`.

1. **IT.** Finestra dell'Inventore → Innovazione: la riga è «Lanciatore +8 (Propulsiva, Incremento di gittata 9 m) 1d4+1»; il menu «Modifica iniziale» mostra «Lanciaproiettili» scelto e le altre sei.
2. **IT.** Portare il livello a 7 → stessa finestra → «Innovazione Radicale (liv. 7)»: scegliere «Configurazione a Torretta (liv. 7)»; compare «Forma a torretta (1 azione, tratto Manipolare)», spenta.
3. **IT.** Accenderla: il Lanciatore diventa «Incremento di gittata 18 m) 1d6+1», la riga Velocità finisce con «(Immobilizzato)», «Tiro danni» tira 1d6+1. Schianto e Lama invariati.
4. **IT.** Con la spunta accesa, `/sheet/:id/print`, pagina 5: «Lanciatore» 1d4+1, «Incremento di gittata 9 m» e la riga «Torretta (1 azione, tratto Manipolare): Immobilizzato, 1d6+1, Incremento di gittata 18 m».
5. **EN.** Stessi passi: «Range Increment 30 ft», «Turret form (1 action, manipulate trait)», «(Immobilized)».
6. **1440 e 375.** Il blocco del costrutto con la spunta nuova.
7. **Low-light vision sull'eidolon, IT.** `DCP7-evocatore-bestia-L10.json` (eidolon bestia): scheda Compagni e pagina 5 della stampa, i sensi dell'eidolon dicono «Visione crepuscolare».
8. **Low-light vision del personaggio, IT.** `Q22e-elfo-antico-L1.json` (elfo): barra in alto, scheda a 375 e stampa del personaggio dicono «Visione crepuscolare».

## Non verificato

- Suite completa, `test:isolated`, audit degli effetti, build: li fa la CI.
- Niente nel browser.

## Visto di passaggio (non corretto)

- La forma a torretta non blocca le Velocità nei numeri: resta la scritta «Immobilizzato», e la pagina 5 la riporta solo nella riga della torretta.
- `backgrounds.it.json` (Esperimento Magico) scrive «visione al buio» dove il senso è la Scurovisione.
- La modifica si chiama «Lanciaproiettili», il suo Colpo «Lanciatore».

## Altri lettori controllati

`senses.low-light-vision` (eidolon, mostri, barra in alto, mobile, stampa, forme di battaglia: tutti dal dizionario); `inventorModifications` (`getActiveWeaponModifications` filtra per livello, `getChosenClassFeatures` usa solo il nome, `getClassChoiceFacts` solo le resistenze d'armatura); `calculateConstructStats` (finestra, stampa, `PetAttackRolls` che riceve danno e gittata già giusti).

## Decisioni

- **Nome nuovo**: «Configurazione a Torretta» (Turret Configuration), coerente con «Torretta del Drago». Da approvare.
- Al primo giro il menu offriva solo le modifiche applicate; dal secondo le offre tutte (sotto).
- La forma a torretta è uno stato: spunta spenta di partenza.
- La stampa non riporta stati temporanei: Colpo normale e torretta a fianco, come il Soffio Potenziato.

## Advisor

Due consultazioni. Prima del codice: menu vuoto da verificare, tabella scritta a mano, spunta di stato, casi di livello, regola del glossario da vedere rossa. Prima della consegna: push sul branch giusto, ricetta del senso sull'eidolon sbagliata (DCP9 non ha la visione crepuscolare), `tsc -b`, caso della regola in `glossarioVietati.test.ts`, markup della spunta.

Secondo giro, due consultazioni: disegno (ordine, cancelli sui prerequisiti, rune); prima del push (scansioni del primo giro da ripetere, termini italiani da verificare, rune d'armatura e non letale da applicare, righe del report superate).

La base (con fix-durate-2) è stata riunita al secondo giro.

## Lezione nuova / Candidato hook / Candidato strumento

- Lezione nuova: `docs/lezioni/test-tipi-lint.md` — `glossario-vietati.json` ha `terms` e `chars`: una regola in coda al file non viene applicata.
- Candidato strumento: un test che ogni modifica in `INVENTOR_INNOVATIONS[kind].modifications` sia tra le opzioni di `getInventorModificationOptions(kind)` avrebbe visto il menu del costrutto vuoto.

## Secondo giro: modifiche Breakthrough e Revolutionary del costrutto

Richiesta del coordinatore. Commit 83e7b1eae, a2c8681e1 e quello di rune d'armatura e non letale (più i commit del report); unito `origin/lavoro/migliorie-6` (7a04f9108, senza conflitti). La tabella è ora `src/data/inventorConstructMods.ts` (nome, livello, prerequisito, testo breve IT/EN), al posto di `CONSTRUCT_MODIFICATIONS`. I testi del .txt di Guns & Gears e delle description di Foundry coincidono: Archives of Nethys non è servito.

| Modifica | Sul costrutto | Nella finestra | Sulla stampa |
|---|---|---|---|
| Armamento Avanzato | tratti della modifica iniziale d'arma sull'attacco scelto; non letale a scelta con Strumenti di Pacificazione e Testa Modulare | menu attacco e modifica, spunta | tratti sul Colpo |
| Costruzione Antimagica | +2 a CA e tiri salvezza con la spunta | spunta | riga «Contro gli incantesimi» |
| Arti da Scalata | scalata a metà della Velocità (10 piedi, 20 con Mobilità Accelerata) | riga Velocità | riga Velocità |
| Costruzione Resistente | PF + livello | PF | PF |
| Ingranaggi Prodigiosi | esperto/maestro; maestro/leggendario con l'Innovazione Rivoluzionaria | abilità | abilità |
| Telaio da Volo | volo 25 piedi | riga Velocità | riga Velocità |
| Ingranaggi Miracolosi | Int −2, due abilità leggendarie, una lingua | tre menu | abilità e lingua |
| Rivestimento Resistente | resistenza 5 a tutti i danni tranne adamantio | riga | riga Resistenze |
| Chiave di Volta Runica | runa d'arma: dadi sui Colpi con la spunta. Runa d'armatura: resistenze, Ombra (+1/+2/+3 a Furtività), Volo Elevato (+10 piedi al volo) | menu della runa, spunta, descrizione | nome della runa, dadi sui Colpi se accesi, resistenze |
| Configurazione a Muro | CA −4 (impreparato e −2 di stato), torretta esclusa | spunta e nota | riga «Muro» |

Di ogni modifica scelta (anche le iniziali) la finestra e la stampa scrivono il testo breve. Altri file: `components/desktop/InventorConstructOptions.tsx` (nuovo), `inventorConstruct.ts`, `inventorWeapon.ts` (`addAlterationTrait`, usata anche dall'arma innovazione), `inventorConstructLabels.ts`, `printCompanions.ts`, `audit/testoItComponenti.ts`, `en.ts`, `it.ts`, `MAPPA-APP.md` §2.14.

**Comandi (secondo giro)**, vitest con `maxForks=2`, sullo stato unito: `generate:pf2e-data` invariati; `glossarioVietati`, `i18nParity`, `nomiDuplicati`, `innovationNamesIt`, `nomiModaliParita`, `nomiPrivilegiTalentiParita`, `utils/inventor*`, `classFeatures*`, `printCompanions*`, `PetAttackRolls.*` (22 file): un rosso del glossario («penalità di status», corretto in «di stato»), poi verdi; `importCycles`, `chunkCycles`, `startupClosure`, le tre scansioni di testo (33 test), `gameDataModuleScan` (isolato), `audit/tipiDanno` verdi; `audit/testoIt` rosso una volta (componente nuovo non montato), poi verde (10, 3 saltati: giro completo); eslint pulito; `tsc -b` 0 errori. Poi ripetute le scansioni e le finestre del primo giro (14 file, 3490 test verdi) e, sullo stato finale (dopo rune d'armatura e non letale), 26 file (373 test) verdi, `testoIt` verde, eslint pulito, `tsc -b` 0 errori. I due casi di rune d'armatura e non letale visti rossi prima del codice. Non lanciati: suite completa, gli altri audit, build, test:guardie, check:delegato.

**Test**: scritti prima del calcolo ma non eseguiti prima di scriverlo (funzioni nuove: nessun rosso visto, salvo il caso del linguaggio e i due testi di stampa e finestra, rossi per errori del test).

**Da ricontrollare nel browser** (personaggio `DCP12-inventore-lanciatore-L3.json`, portato al 15°, IT ed EN, 1440 e 375):

9. Slot 7: «Arti da Scalata» → Velocità «7,5 m, scalata 3 m» e in fondo al blocco il testo della modifica.
10. Slot 15: «Configurazione a Muro» → la spunta toglie 4 alla CA e spegne la torretta.
11. Slot 7: «Armamento Avanzato» → attacco «Schianto», modifica «Forma Intrappolante»: tratti «Lotta, Sgambetto, Disarmo».
12. Slot 15: «Chiave di Volta Runica» → runa «Infuocata» e spunta: «+ 1d6» sui Colpi e nel «Tiro danni».
13. Pagina 5 della stampa con le spunte accese: numeri normali, righe a parte, testi delle modifiche; controllare che la colonna non esca dalla pagina.

**Non verificato**: niente nel browser; impaginazione della carta con i testi in più; il menu delle rune non filtra quelle che cambiano forma o aspetto, né per requisiti dell'attacco (decide il giocatore con la spunta, come per le rune delle armi del personaggio). Degli effetti delle rune d'armatura si applicano solo quelli fissi sui numeri (resistenze, Ombra, Volo Elevato); attivazioni, prove piatte e bonus condizionati (Scivoloso) restano nel testo della runa.

**Decisioni** (scelte consigliate, da approvare):

- Nomi nuovi: «Costruzione Antimagica», «Arti da Scalata», «Costruzione Resistente», «Ingranaggi Prodigiosi» (Marvelous; «Meravigliosi» è già Wonder Gears), «Telaio da Volo», «Ingranaggi Miracolosi», «Rivestimento Resistente», «Chiave di Volta Runica», «Configurazione a Muro»; «Armamento Avanzato» esisteva.
- Scalata: metà per difetto a multipli di 5 piedi (10, non 12).
- Armamento Avanzato: esclusa Pesatura Dinamica (chiede un'arma a una mano: un attacco senz'armi non si impugna) e Semplicità Complessa (arma semplice, detto dal testo).
- Antimagica e forma a muro sono stati, spenti di partenza; la stampa li scrive a parte. I dadi della runa d'arma invece si stampano se la spunta è accesa, come i Colpi stampati del personaggio.
- Ingranaggi Miracolosi: tra le abilità anche le Conoscenze del personaggio.
