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
| Chiave di Volta Runica | runa d'arma: dadi sui Colpi con la spunta. Runa d'armatura: vedi la tabella sotto | menu della runa, spunte, tipo di energia, descrizione | nome della runa, dadi sui Colpi se accesi, resistenze, riga del bonus a situazione |

Rune d'armatura (rilievo M1 della revisione):

| Runa | Numero del costrutto | Come |
| --- | --- | --- |
| resistenti (tipo fisso) | resistenze | sempre |
| Resistente e Assorbente di Energia | resistenza 5/10 | menu del tipo di energia |
| Ombra (tre gradi) | Furtività +1/+2/+3 di oggetto | sempre |
| Tessuto Solare (tre gradi) | Percezione +1/+2/+3 di oggetto | sempre |
| Cavaliere Sinistro | Inganno +1 di oggetto, se il costrutto ha Inganno | sempre |
| Volo | volo +10 piedi, se ha già il volo | sempre |
| Scivolosità (tre gradi) | Acrobazia +1/+2/+3 di oggetto per Fuggire e Infilarsi | spunta |
| Antimagia | tiri salvezza +1 di stato contro effetti magici, non la CA; si somma alla Costruzione Antimagica | spunta |
| Persuasivo (tre gradi) | Diplomazia +1/+2/+3 di oggetto, solo con Diplomazia dagli Ingranaggi Miracolosi | spunta |
| Ancorato alla Roccia | CD su Tempra contro lo spostamento forzato, +4 di oggetto | riga con la CD |
| Autosigillante | resistenza 10 ai danni ambientali mentre è sigillata | spunta |

Restano solo nel testo della runa: attivazioni (compresi Salvaguardia e le ali), prove piatte (Fortificazione, Estinzione, Emostatico, Ingannevole), Tessuto Lunare (il costrutto è immune alla guarigione), Mobile (distanza del Passo), Assistenza (Ingombro), penalità a chi attacca (Snervante). Il Sigillo del Padre delle Forge occupa due posti: non si può scegliere nella Chiave di Volta, che tiene una runa.
| Configurazione a Muro | CA −4 (impreparato e −2 di stato), torretta esclusa | spunta e nota | riga «Muro» |

Di ogni modifica scelta (anche le iniziali) la finestra e la stampa scrivono il testo breve. Altri file: `components/desktop/InventorConstructOptions.tsx` (nuovo), `inventorConstruct.ts`, `inventorWeapon.ts` (`addAlterationTrait`, usata anche dall'arma innovazione), `inventorConstructLabels.ts`, `printCompanions.ts`, `audit/testoItComponenti.ts`, `en.ts`, `it.ts`, `MAPPA-APP.md` §2.14.

**Comandi (secondo giro)**, vitest con `maxForks=2`, sullo stato unito: `generate:pf2e-data` invariati; `glossarioVietati`, `i18nParity`, `nomiDuplicati`, `innovationNamesIt`, `nomiModaliParita`, `nomiPrivilegiTalentiParita`, `utils/inventor*`, `classFeatures*`, `printCompanions*`, `PetAttackRolls.*` (22 file): un rosso del glossario («penalità di status», corretto in «di stato»), poi verdi; `importCycles`, `chunkCycles`, `startupClosure`, le tre scansioni di testo (33 test), `gameDataModuleScan` (isolato), `audit/tipiDanno` verdi; `audit/testoIt` rosso una volta (componente nuovo non montato), poi verde (10, 3 saltati: giro completo); eslint pulito; `tsc -b` 0 errori. Poi ripetute le scansioni e le finestre del primo giro (14 file, 3490 test verdi) e, sullo stato finale (dopo rune d'armatura e non letale), 26 file (373 test) verdi, `testoIt` verde, eslint pulito, `tsc -b` 0 errori. I due casi di rune d'armatura e non letale visti rossi prima del codice. Dopo M1 (un caso per runa, 17 visti rossi prima del codice; stampa e finestra aggiunti): 30 file (425 test), `testoIt` e `tipiDanno` verdi dopo aver corretto due attese del test di finestra, eslint pulito, `tsc -b` 0 errori. Non lanciati: suite completa, gli altri audit, build, test:guardie, check:delegato.

**Test**: scritti prima del calcolo ma non eseguiti prima di scriverlo (funzioni nuove: nessun rosso visto, salvo il caso del linguaggio e i due testi di stampa e finestra, rossi per errori del test).

**Da ricontrollare nel browser** (personaggio `DCP12-inventore-lanciatore-L3.json`, portato al 15°, IT ed EN, 1440 e 375):

9. Slot 7: «Arti da Scalata» → Velocità «7,5 m, scalata 3 m» e in fondo al blocco il testo della modifica.
10. Slot 15: «Configurazione a Muro» → la spunta toglie 4 alla CA e spegne la torretta.
11. Slot 7: «Armamento Avanzato» → attacco «Schianto», modifica «Forma Intrappolante»: tratti «Lotta, Sgambetto, Disarmo».
12. Slot 15: «Chiave di Volta Runica» → runa «Infuocata» e spunta: «+ 1d6» sui Colpi e nel «Tiro danni».
13. Pagina 5 della stampa con le spunte accese: numeri normali, righe a parte, testi delle modifiche; controllare che la colonna non esca dalla pagina.
14. Chiave di Volta, runa «Scivolosità»: compare la spunta «per Fuggire e Infilarsi»; accesa, Acrobazia sale di 1; cambiando runa la spunta si spegne.
15. Chiave di Volta, runa «Resistente all'Energia»: menu «Tipo di energia della runa»; con «Fuoco» compare «Resistenza 5: Fuoco».
16. Pagina 5 con la runa «Antimagia» e la spunta accesa: numeri normali, riga «Antimagia: contro gli effetti magici … » con i tiri salvezza +1.

**Non verificato**: niente nel browser; impaginazione della carta con i testi in più; il menu delle rune non filtra quelle che cambiano forma o aspetto, né per requisiti dell'attacco (decide il giocatore con la spunta, come per le rune delle armi del personaggio).

Trovato facendo M1: sul **personaggio** delle rune d'armatura si applicavano solo le resistenze. Corretto al giro sotto.

**Decisioni** (scelte consigliate, da approvare):

- Nomi nuovi: «Costruzione Antimagica», «Arti da Scalata», «Costruzione Resistente», «Ingranaggi Prodigiosi» (Marvelous; «Meravigliosi» è già Wonder Gears), «Telaio da Volo», «Ingranaggi Miracolosi», «Rivestimento Resistente», «Chiave di Volta Runica», «Configurazione a Muro»; «Armamento Avanzato» esisteva.
- Scalata: metà per difetto a multipli di 5 piedi (10, non 12).
- Rune d'armatura a situazione: una spunta nel blocco (un solo stato, azzerato quando si cambia runa), non un modificatore sul tiro: i tiri salvezza e le abilità del costrutto non hanno un tasto di tiro. «Fuggire» e «Infilarsi» sono i nomi delle azioni nell'app.
- Ancorato alla Roccia: niente spunta, una riga con la CD (la spunta non cambierebbe nessun numero in vista). Sigillo del Padre delle Forge escluso dal menu (due posti).
- Contro gli incantesimi con Costruzione Antimagica e runa Antimagia: nella finestra servono entrambe le spunte per vedere +3; la riga di stampa li somma già.
- Armamento Avanzato: esclusa Pesatura Dinamica (chiede un'arma a una mano: un attacco senz'armi non si impugna) e Semplicità Complessa (arma semplice, detto dal testo).
- Antimagica e forma a muro sono stati, spenti di partenza; la stampa li scrive a parte. I dadi della runa d'arma invece si stampano se la spunta è accesa, come i Colpi stampati del personaggio.
- Ingranaggi Miracolosi: tra le abilità anche le Conoscenze del personaggio.

## Rune d'armatura sul personaggio

Richiesta del coordinatore, commit a parte.

**Percorsi che leggevano già le rune d'armatura** (cercato in `src/utils`, `components`, `hooks`, `services`): resistenze di tipo fisso (`recalcDefenses.ts`), Sigillo del Padre delle Forge (`armorAlterations.ts`), Fortificazione solo nella CD di Protezione Perfetta del Guardiano (`guardianTechniques.ts`), incantesimi delle rune attivabili (`itemGrantedSpellList.ts`), nomi, prezzi e vendita. Il ricalcolo prende le regole dall'oggetto armatura (`getActiveRules`), mai dagli id delle rune; le «runes» del pannello situazionale sono quelle dei Colpi; le penalità dell'armatura (`getEffectiveArmorPenalties`) leggevano solo il Sigillo. Nessun bonus era applicato due volte.

**Censimento: le 79 rune di proprietà d'armatura dei dati**

| Rune (quante) | Sul personaggio | Come |
|---|---|---|
| resistenti a tipo fisso (8) | resistenza | c'era già |
| Ombra (3), Tessuto Solare (3), Cavaliere Sinistro (1) | Furtività, Percezione, Inganno, bonus di oggetto | fisso |
| Volo (1) | +10 piedi di oggetto al volo, se c'è | fisso |
| Assistenza (1) | limiti di Ingombro +1 e +1 | fisso |
| Fortificazione (2) | Ingombro dell'armatura +1, Forza richiesta +1 (la CD sul critico resta testo) | fisso |
| Estinzione (4), Emostatico (4) | CD della prova semplice sul danno persistente (acido e fuoco, o sanguinamento), nella condizione attiva | fisso |
| Resistente e Assorbente di Energia (4) | resistenza 5/10 al tipo scelto | menu nuovo nella finestra dell'armatura |
| Sigillo del Padre delle Forge (1) | penalità, CA, resistenza | c'era già |
| Scivolosità (3) | Acrobazia +1/+2/+3 di oggetto, Fuggire o Infilarsi | spunta sul tiro |
| Persuasivo (3) | Diplomazia +1/+2/+3 di oggetto, Fare Buona Impressione o Richiedere | spunta sul tiro |
| Antimagia (1) | tiri salvezza +1 di stato contro la magia | spunta sul tiro |
| Ancorato alla Roccia (1) | CD su Tempra +4 di oggetto contro il movimento forzato | nota per il GM |
| Autosigillante (1) | resistenza 10 ai danni ambientali | voce «situazionale» tra le resistenze |
| le altre 38: Invisibilità (2), Inganno (`glamered`), Adattivo all'Energia, Pronto (2), Alato (2), Planante, Avanzamento (2), Ausilio alla Mira, Amaro, Cuore della Caverna, Immortale, Terrore (3), Etereo, Inamovibile, Implacabile, Magnetizzante, Malleabile, Ingannevole, Mobile, Tessuto Lunare (3), Portatile, Veste, Salvaguardia, Schivata Laterale, Cambio di Taglia, Vigilanza Magica, Punta Ingoiata (3), Snervante | nessun numero della scheda: attivazioni, effetti sugli altri, guarigione ricevuta, Passo | testo |

**File**: `src/data/armorRuneEffects.ts` (nuovo, la tabella del costrutto spostata qui e le regole delle rune), `activeRules.ts`, `armorSuppressionCore.ts` (`getWornArmorRunes`), `recalcDefenses.ts`, `equipmentRules.ts`, `armorAlterations.ts`, `encumbrance.ts`, `sourceNameLabel.ts` e `defenseDCs.ts` (nome italiano della runa come fonte), `printSheet.ts`, `ArmorOptionsModal.tsx`, `armorOptionsItem.ts`, `types/character.ts`, `inventorConstruct.ts`, `en.ts`, `it.ts`.

**Test**: `armorRuneEffects.test.ts`, un caso per runa; 34 visti rossi prima del codice (il caso della forma era già soddisfatto). Aggiunti dopo: il pannello situazionale senza righe inerti, e la scelta del tipo di energia nella finestra (`ArmorOptionsModalEnergy.dom.test.tsx`), mai visti rossi. In `armorFormEffects.test.ts` il caso 5a-bis diceva che Fortificazione non cambiava nulla: ora confronta la Forza richiesta +1 (testo della runa).

**Comandi**, `maxForks=2`: `armorRuneEffects` 36 verdi; 78 file dell'area (situazionale, armatura, ricalcolo, stampa, Inventore, CD difensive, Ingombro, regole, finestre), 922 test con un solo rosso, il caso 5a-bis; poi, corretto, con 24 file di guardia mirati (cicli di import, ricalcolo ripetuto, testi italiani, nomi doppi, i18n) 232 verdi; `audit/testoIt`, `tipiDanno`, `elenchiNoti` verdi; eslint pulito; `tsc -b` 0 errori. Non lanciati: suite completa, gli altri audit, build, test:guardie, check:delegato.

**Da ricontrollare nel browser** (un guerriero con armatura di maglia e potenziamento +3, IT ed EN, 1440 e 375):

17. Finestra dell'armatura: «Ombra» → Furtività +1; «Tessuto Solare» → Percezione +1; in stampa gli stessi numeri.
18. «Scivolosità»: tirando Acrobazia compare la spunta «Scivolosità» con la condizione Fuggire o Infilarsi; il totale non cambia.
19. «Antimagia»: spunta sui tiri salvezza, +1 di stato.
20. «Resistente all'Energia»: nella finestra compare «… tipo di danno»; con «Freddo» tra le resistenze c'è Freddo 5.
21. «Autosigillante»: resistenza «Ambientale 10» segnata come situazionale, a schermo e in stampa.
22. «Estinzione» e la condizione Danno persistente da fuoco: CD 12.
23. «Fortificazione» su una corazza a piastre: Ingombro 5 e Forza richiesta +5.
24. 375: il menu del tipo di energia nella finestra dell'armatura.

**Regole verificate** sulle description di Foundry e sui manuali (GM Core, Treasure Vault). Una differenza: il .txt di GM Core dice che Fortificazione alza la Forza richiesta di 2; Archives of Nethys (GM Core pg. 226) e Foundry dicono 1, ed è quello applicato. Le 38 rune «testo», rilette per intero, non danno bonus, resistenze o Velocità passivi a chi le porta.

**Controlli aggiunti**: ogni runa con regole si legge col suo nome italiano (nessun omonimo lo copre), tipo di energia conservato da esportazione e importazione, Ingombro trasportato con Fortificazione (62 casi verdi); `gameDataModuleScan` (isolato) 2 verdi. Advisor: tre consultazioni (disegno; prima del push: regole da fonti primarie, scansione dei moduli, Ingombro, tipo di energia).

**Non verificato**: niente nel browser. Con un volo ricavato dalla Velocità a terra, un bonus di oggetto già contato a terra e quello di Volo si sommerebbero (la description di Volo lo vieta; vale per ogni bonus di oggetto al volo dell'app).

**Nomi delle azioni nelle rune** (richiesta del coordinatore): nelle `descriptionIt` di `armorRunes.ts` e `weaponRunes.ts` Escape = «Fuggire», Squeeze = «Infilarsi», Dismiss = «Congedare» (glossario). Corrette Scivolosità (3 gradi, «Liberarti e Stringerti»), Amaro, Implacabile e Radicamento (4 gradi, «Sfuggire»), le due Alate, Irremovibile, il travestimento e l'effetto a due mani («Interrompere»). Test `runeActionNamesIt.test.ts`; la stampa non riporta le descrizioni delle rune. Poi il controllo è stato esteso a tutte le azioni di `actionNameTranslations` e `actions.it.json`. Corretti: Stride = «Muoversi» (Avanzante, 2; Giuramento di Kolss, 2), Release = «Rilasciare» (Animata, Kolss), Sense Motive = «Intuire le Intenzioni» (Benedizione di Bolka, 2), Conduct Energy = «Condurre l'Energia» (Conduttrice). Tre testi italiani erano riassunti senza l'azione e ora la nominano: Uccidi Giganti (Superiore), Brillante (Superiore), e Rivestimento (mancava la frase sull'azione Interagire e l'attivazione, ripresa dalla description di Foundry). Revisione: Uccidi Giganti (Superiore) ha ora i quattro gradi del TS in italiano e in inglese (CD 34, verificati su Archives of Nethys, Kingmaker Companion Guide pg. 24; la runa non è nei manuali .txt), e Rivestimento ha in entrambe le lingue l'attivazione e la frase finale sulla fiala espulsa (test `runeTextsComplete.test.ts`).

**Visto di passaggio (non corretto)**: due nomi di rune da rivedere, `glamered` è «Inganno» (come l'abilità) e `swallowSpike` è «Punta Ingoiata».

**Decisioni** (scelte consigliate, da approvare):

- **Stampa**: i bonus condizionati (Scivolosità, Persuasivo, Antimagia) non compaiono sul foglio, e neppure la CD delle prove persistenti: la stampa del personaggio non ha un posto per le spunte sui tiri di nessuna fonte. Il costrutto invece ha la sua riga.
- **Stampa**: le resistenze e debolezze situazionali di ogni fonte comparivano come sempre attive; ora hanno «(situazionale)» (`printSheet.ts`).
- Revisione B1: sulle righe di sole difese (CA e tiri salvezza) la condizione `item:magical` si legge «Contro effetti magici» / «Against magical effects», sui Colpi resta «Oggetto magico». La CA è compresa perché Traditional Resistances applica la stessa condizione a CA e tiri salvezza (test `OptionalModifierTicksMagical.dom.test.tsx`).

- Come le resistenze che c'erano già, le rune valgono con l'armatura indossata, senza chiedere l'investitura.
- Fortificazione: un Ingombro scritto a mano dal giocatore resta quello scritto; la Forza richiesta sale solo se l'armatura ha penalità o un requisito.
- Ancorato alla Roccia va solo al GM (le CD difensive sono del GM).
- Autosigillante è una voce situazionale, senza spunta: la scheda mostra così le altre resistenze che valgono solo a volte.
- Sul costrutto Estinzione ed Emostatico restano testo: non ha una CD delle prove persistenti.
- Stringhe nuove: «{runa}: tipo di danno», tipo di resistenza «Ambientale».
