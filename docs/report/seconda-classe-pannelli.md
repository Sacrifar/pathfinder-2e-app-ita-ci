# Seconda classe (Dual Class), PR 9: pannelli e lettori davanti alla seconda classe

## Esito
Fatto per il lotto del brief, rifatto sopra la PR 8 (#656). La linguetta Impulsi del Cineticista l'ha fatta la #656 (riga in `DesktopCharacterLayout.tsx`, suo file). Base della PR: `lavoro/migliorie-6` (unita fino a a61929c2c, con la #656 dentro). Il branch non è stato ricreato dal nucleo: il nucleo è stato **unito** nel branch già pubblicato, per non fare un push forzato (contenuto uguale, storia conservata). Regola: Gamemastery Guide p. 192, «add everything from each class [...] class features». Rimedio unico: l'helper `classFeatureOf.ts` al punto d'ingresso; la vista della seconda classe serve solo a leggere, le scritture restano sul personaggio intero.

### Cosa era già verde grazie al nucleo
**Niente.** Tolte le mie correzioni e lasciato il nucleo (46acfeafb), il file di test dà 32 rossi, 14 verdi e 1 saltato su 47. I 14 verdi sono i 6 che erano verdi anche prima del nucleo (le righe «già presente» sotto e i casi «variante spenta») e gli 8 casi «niente doppioni». Col solo 56565a4ee: 33 rossi e 6 verdi su 39, come sulla base di prima. Quindi tutte le correzioni del lotto restano necessarie, e sopra il nucleo non producono doppioni (8 classi al livello 17: azioni, talenti, lingue, buff, resistenze).

Rifatto sull'ultima base (3eb99b0ce): 35 rossi e 15 verdi su 50. L'unico caso diventato verde grazie alla PR 8 è «linguetta Impulsi».

## File e comportamento
Con un Guerriero + X e la Classe Doppia accesa:

| Punto | Prima | Esito | File |
|---|---|---|---|
| Azioni di classe (pannello Azioni e stampa) | solo la prima classe | corretto, tutte e due; vale per ogni classe (anche l'azione Ira del Barbaro seconda classe) | `characterActions.ts` |
| Dondolare il Turibolo, filtro delle azioni dell'Investigatore | letti dal personaggio | sulla vista della loro classe | `characterActions.ts` |
| Cineticista: elementi nel pannello Impulsi, Extract Element | assenti | corretto | `ImpulsePanel.tsx` |
| Cineticista: linguetta Impulsi | assente | corretto dalla #656, con il mio test | `DesktopCharacterLayout.tsx` (non nel mio diff) |
| Cineticista: lo slot della seconda classe elencava gli impulsi di tutti gli elementi; Sovrapposizione Elementale non offriva niente | filtro letto dal personaggio | corretto | `FeatBrowser.tsx`, `featChoiceOptions.ts` |
| Cineticista: impulsi bloccati in forma da battaglia, lingue di Voice of Elements | assenti | corretto | `battleFormView.ts`, `recalcMovementSenses.ts` |
| Taumaturgo: Blocco con lo Scudo, incrementi di abilità 9/17, abilità del Tomo (ricalcolo e riposo), Tomo modello per l'iniziativa | assenti | corretto | `thaumaturgeImplement.ts`, `RestModal.tsx`, `initiativeSkill.ts` |
| Evocatore: linguetta Compagni, tipo di eidolon preselezionato | assenti | corretto | `sheetTabs.ts`, `summonerEidolon.ts` |
| Strega: linguetta Compagni, capacità del patrono e numero di capacità del famiglio, Rifocalizza con Hex Focus | assenti | corretto | `sheetTabs.ts`, `leshyFamiliar.ts`, `runesmithFamiliar.ts`, `RestModal.tsx` |
| Oracolo: mistero, stato della maledizione, bonus e debolezze, Divine Effusion, Revelation's Focus | assenti | corretto | `oracleCurse.ts`, `oracleCurseEffects.ts`, `oracleExtras.ts`, `RestModal.tsx` |
| Oracolo: nome del mistero nel riepilogo della maledizione e incantesimi di rivelazione | col cancello allargato avrebbero letto la specializzazione della prima classe | corretto | `oracleCurse.ts`, `oracleSimpleFeats.ts` |
| Cineticista: impulsi presi nello slot della seconda classe (`slotType: 'secondClass'`) | il pannello li mostrava già (mancava la linguetta) | già presente | - |
| Strega: scelta del primo maleficio nel piano dei livelli | assente; poi sotto la riga della prima classe (rilievo basso della revisione) | corretto, sotto la riga della seconda classe | `featurePlanChoices.ts` |
| Guerriero: gruppo d'armi (5°) e arma leggendaria (13°) nel piano | assenti (l'effetto c'era) | corretto | `levelSections.ts` |
| Guerriero Leggendario come seconda classe: debolezza maledetta e Duro a Morire; scheda nel piano | assenti (i vantaggi su lance e armi in asta c'erano) | corretto | `fighterWarriorOfLegend.ts`, `recalcDefenses.ts`, `levelSections.ts` |
| Monaco: Sentiero della Perfezione (7°, 11°, 15°) nel piano | assente (l'effetto c'era) | corretto | `levelSections.ts` |
| Psichico: mente subconscia nel piano | c'era (`second-psychic-subconscious`) | già presente, ora con test | - |
| Cineticista: cancelli, impulsi del cancello e soglie nel piano | assenti | corretto: le righe della vista della seconda classe, ogni scelta scritta sul personaggio (i cancelli in `secondaryClassSpecializationId`) | `kineticistPlanChoices.ts` |
| Strega: capacità sempre presenti del famiglio (`getFixedFamiliarAbilities`) | non dipendono dalla classe (Glifo e Alchemico); quella del patrono si sceglie dall'elenco, corretto sopra | niente da fare | - |
| Oracolo: slot di Gifted Power e Oracular Providence | passano da `processSecondaryClassSpellcasting` sulla vista | già presente (letto nel codice, senza test nuovo) | - |
| Inventore: innovazione (arma, costrutto, mortaio, armatura), armatura d'innovazione indossata | assenti | corretto | `inventorInnovation.ts`, `classFeatureChoices.ts` |
| Inventore e Alchimista: linguetta Artigianato | c'era | già presente | - |
| Alchimista: schizzo delle bombe col campo di ricerca | valore dell'oggetto | corretto | `bombOwnDamage.ts` |
| Alchimista: oggetti giornalieri nel pannello Artigianato (idoneità e numero di slot) | senza limite | corretto | `CraftingPanel.tsx` |
| Alchimista: slot dell'alchimia avanzata, resistenze del Tossicologo e del Mutante, gittata delle bombe | c'erano | già presente | - |
| Comandante (parti di `WeaponsPanel` e `SheetTabContent`): tattiche giornaliere e pannello Tattiche (l'aggiunta del coordinatore su `SheetTabContent`) | assenti | corretto, con test | `WeaponsPanel.tsx`, `SheetTabContent.tsx` |
| Comandante: scelta del folio nel piano dei livelli | assente (il pannello sarebbe rimasto vuoto senza modo di riempirlo) | corretto, **due file fuori dall'elenco del brief** | `levelSections.ts`, `CharacterSheetPage.tsx` |

`classFeatureChoices.ts` non è nell'elenco dei file dell'altra sessione (e i suoi branch non lo toccano), ma è vicino ad `activeRules`: cambiata una riga sola (`wearsInnovationArmor`).

## Comandi eseguiti (con risultato)
- `npm run generate:pf2e-data`: ok.
- `vitest` mirati con `maxForks=2`: i 97 file di test che importano i moduli del primo gruppo di correzioni + `importCycles`: 98 file, 1803 verdi, 3 saltati.
- `secondClassPanels.dom.test.tsx` con `CraftingPanel*`, `inventor*`, `classFeatureChoices*`, `armorSpecialization*`, `levelSections*`, `WeaponsPanel*`, `ImpulsePanel*`, `oracleCurseEffects`, `importCycles`: verdi.
- `qaFixtures`, `bombOwnDamage`, `CharacterSheetPage.*` (3 file), `rawFeatsReads.audit`: 6 file, 2527 verdi, 30 saltati.
- dopo la revisione dell'advisor: `secondClassPanels` (39 verdi), `oracle*` + `importCycles` + `rawFeatsReads.audit` (8 file verdi).
- **Dopo l'unione del nucleo**: 15 file (`secondClassPanels`, i test `*DualClass` della PR 8, `classSpeedBonus`, `classFeatureOf`, `importCycles`, `qaFixtures`, `initiative*`, `rawFeatsReads.audit`): 2670 verdi, 31 saltati (1 è «linguetta Impulsi»).
- **Dopo l'unione fino a 3b7771859 / 72fc1047d**: 26 file (`secondClassPanels`, `featurePlanChoices*`, `levelSections*`, `witch*`, `*DualClass`, `importCycles`, `classFeatureOf`, `rawFeatsReads.audit`, `qaFixtures`): 2783 verdi, 31 saltati, **1 rosso**.
- `eslint` sui file toccati: 0 errori; restano due avvisi `exhaustive-deps` di `ImpulsePanel.tsx` su codice che c'era già.
- Dopo il filtro degli impulsi: 47 file (`secondClassPanels`, `FeatBrowser*`, `featChoice*`, `featPlanChoice*`, `seguitiR2`, `kineticist*`, `importCycles`, `classFeatureOf`): 561 verdi, 1 saltato.
- **Dopo l'unione di 3eb99b0ce**, in tre giri piccoli: `secondClassPanels` + `DesktopCharacterLayout*` (5 file, 114 verdi); `rawFeatsReads.audit`, `importCycles`, `classFeatureOf`, `*DualClass` (14 file, 108 verdi); `FeatBrowser*`, `featChoice*`, `featPlanChoice*`, `featurePlanChoices*`, `levelSections*`, `SpellsPanel.restrictedRows`, `qaFixtures` (39 file, 2977 verdi, 30 saltati). La guardia `rawFeatsReads`, rossa prima per la PR 8, ora è verde.
- Giro del piano dei livelli, dopo l'unione di 3824559ba: `secondClassPanels`, `kineticist*`, `levelSections*`, `featurePlanChoices*`, `rawFeatsReads.audit`, `importCycles`, `*DualClass`: 26 file, 304 verdi; eslint 0 problemi sui file cambiati.
- Guerriero Leggendario: `secondClassPanels`, `fighterWarriorOfLegend*`, `gunslingerFighter.activeFeats`, `classFeatureGrantedFeats`, `grantsDualClass`, `dragonDiscipleLabels`, `classArchetypeDedication`, `importCycles`, `rawFeatsReads.audit`, `levelSections*`, `*DualClass`: 21 file, 421 verdi; `recalcIdempotent`, `grantedFeatLevels.audit`: 183 verdi.
- Giro finale, dopo l'unione di `lavoro/migliorie-6` (a61929c2c): `test:guardie` verde nelle corse principale (83 file) e isolati (3); in audit un solo rosso, la riga ormai superata di `classIdText.known.ts` (azioni dell'Investigatore), tolta e il file rilanciato verde (le guardie intere non sono state rifatte). `check:delegato --base origin/lavoro/migliorie-6` senza `--audit`: VERDE, con `tsc -b` 0 errori, eslint 0 problemi, 37 file di test verdi.
## Checklist
1. Test rosso prima del fix: sì, 35 dei primi 50 casi rossi sulla base senza le mie correzioni; nel giro del piano visti rossi il `parentId` del maleficio, Guerriero, Monaco, i due dei cancelli (e quello della giunzione di abilità anche togliendo la sola lettura sul personaggio intero). Verde da subito lo Psichico (già presente). Guerriero Leggendario: visti rossi la riga di piano, lo svantaggio e lo scambio con il Campione. Il file ha ora 57 casi.
2. Stringhe in entrambe le lingue: n.a., nessuna stringa nuova.
3. Nomi inglesi nell'interfaccia italiana: n.a., nessun testo nuovo.
4. Slug e `_id`: n.a., nessun rilevatore di talento nuovo.
5. Livello: sì per quanto toccato (soglie invariate); i casi nuovi non provano sopra e sotto soglia.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati nell'inventario: sì, nessun campo derivato nuovo; le concessioni passano da `ensureGrantedFeats`.
8. Desktop e mobile: sì per i componenti condivisi; il browser non è stato aperto.
9. Doppia applicazione: sì, azioni unite per id; Blocco con lo Scudo non si raddoppia se la prima classe lo dà già (`ensureGrantedFeats`).
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: GMG p. 192 (frase sopra); nessuna regola di classe cambiata, solo chi la legge.
12. Advisor: sì, a inizio lavoro e prima della PR (vedi «Advisor»).
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì **prima dell'unione del nucleo** (le prime quattro righe di test sopra, compresi i 97 file); sull'albero unito rilanciati solo i file delle ultime due righe di test.
15. Tutte le strade dello stesso dato: sì per quelle del lotto; le altre sono in «Non verificato».
16. Collisioni e doppioni: sì, nessuna chiave nuova.

## Test visti rossi prima del fix
`src/components/desktop/secondClassPanels.dom.test.tsx`, con i sorgenti della base (3eb99b0ce): 35 rossi, 15 verdi su 50:
- «azioni di classe» (8 classi), «linguetta Compagni» (Evocatore, Strega), «eidolon», «capacità del famiglio del patrono», «innovazione», «maledizione dell'Oracolo», «Blocco con lo Scudo»;
- «Taumaturgo: incremento di abilità…», «Oracolo: Effusione Divina…», «Strega: numero di capacità», «Cineticista: impulsi bloccati…», «armatura d'innovazione», «schizzo del Dinamitardo»;
- «riepilogo della maledizione e rivelazioni», «Dondolare il Turibolo», «azione della metodologia dell'Investigatore», «statistiche del costrutto»;
- pannelli veri: Impulsi, Artigianato, tattiche (Armi e Azioni), folio nel livello, abilità del Tomo nel riposo, Rifocalizza (Revelation's Focus e Hex Focus);
- «il primo maleficio si sceglie nel piano»;
- «lo slot della seconda classe offre solo gli impulsi dei suoi elementi» e «Sovrapposizione Elementale…».

I 15 verdi: linguetta Artigianato (2), slot dell'alchimia avanzata e impulso nello slot della seconda classe (già presenti), i 2 casi «variante spenta», gli 8 casi «niente doppioni» e «linguetta Impulsi» (dalla #656).
Senza un test proprio: Tomo modello per l'iniziativa.

## Da ricontrollare nel browser
Fixture: Guerriero livello 5, Classe Doppia accesa, seconda classe indicata.
1. **Cineticista (Fire Gate)**: c'è la linguetta Impulsi; nel pannello l'Esplosione Elementale di fuoco e Extract Element. Spenta la variante la linguetta sparisce. Nel pannello Azioni c'è l'azione di classe Channel Elements.
2. **Evocatore (Dragon Eidolon)**: linguetta Compagni; «aggiungi eidolon» ha il drago preselezionato.
3. **Oracolo (Flames)**: aprire la finestra dell'Oracolo, alzare la maledizione a 1: il valore resta dopo la chiusura e la scheda resta un Guerriero.
4. **Alchimista (Bomber)**: Artigianato, oggetti giornalieri: il «+» si ferma al numero di slot dell'alchimia avanzata.
5. **Comandante**: nel piano del livello 1 c'è la riga delle tattiche (0/5); scelte le tattiche, in Armi compare «Tattiche giornaliere» e in Azioni il pannello Tattiche.
6. **Taumaturgo (Tome)**: riposo lungo, ci sono le due scelte «abilità del Tomo».
7. **Strega**: nel piano del livello 1 c'è la scelta del primo maleficio; scegliendo Phase Familiar, nella linguetta Incantesimi lo si vede tra quelli di focalizzazione al posto di Patron's Puppet.
8. **Cineticista (Fire Gate)**: slot «talento della seconda classe» di livello 1: c'è Flying Flame e non c'è Four Winds.
9. **Mago + Cineticista di 5°** (italiano, computer e telefono): sotto la riga della seconda classe c'è il cancello (singolo o doppio), poi elemento e impulso; al 5° la soglia. La scuola del Mago resta quella scelta.
10. **Mago + Guerriero / Monaco**: righe «gruppo d'armi» al 5° e al 13°, «Sentiero della Perfezione» al 7°, 11°, 15°; scegliendo, cambiano gradi d'arma e tiri salvezza. Al 1° il Guerriero ha anche «Guerriero Leggendario»: scegliendolo compaiono la debolezza in Difese, Tenace tra i talenti e la Dedizione nello slot di 2° della seconda classe.
11. **Mago + Strega**: il primo maleficio è sotto la riga della seconda classe.

## Non verificato
- Nessuna prova nel browser; suite completa, audit degli effetti e build non lanciati.
- **Altre righe del piano ancora legate alla prima classe** (`getFeaturePlanChoices`, lette nel codice, non provate, da assegnare): Druido (voce della natura, arma verdeggiante), Campione, fonte del Chierico, Investigatore, Mago (tesi, scuola ed extra), Animista, Necromante, Exemplar. Il commento nel codice dice già che Animista e Necromante «non ci sono ancora».
- **Trovato e non toccato** (fuori lotto, stesso rimedio):
  - Comandante: concessioni e specializzazione critica dietro `isCommander`, che la PR 8 ha poi allargato alle due classi (non riverificate);
  - Rifocalizza di Mago (Bonded Focus), Druido e Psichico: i cancelli leggono la prima classe (`wizardBond.ts`, `druidGaps.ts`, `psychicAmps.ts`);
  - Ranger: Snarecrafter Dedication in `sheetTabs.ts` (`requiredClass`);
  - (Rifocalizza, Snarecrafter e Comandante: il coordinatore le ha date alla riserva T.)
  - L'elenco è stato scritto prima dell'unione del nucleo: la PR 8 ha poi toccato tasto dell'Ira, Ladro, Ranger, Monaco, sistemi marziali, Dediche e aure; non ho ricontrollato quali di queste voci restino scoperte.
- `ImpulsePanel` legge gli elementi dai cancelli e dalla Dedizione, non da Fork the Path (`getImpulseElements`): vale anche per la prima classe, non guardato.

## Guerriero Leggendario: perché due lettori
La scelta sta nel campo `fighterWarriorOfLegend`, non nei campi di specializzazione. `getWarriorOfLegendType` resta «questa classe»: lo usano armature pesanti, Blocco con lo Scudo, armi e abilità, che girano già sulla vista di ogni classe. Se leggesse sempre il Guerriero, un Campione con Guerriero Leggendario seconda classe perderebbe armature pesanti e Blocco con lo Scudo (provato: con il lettore cambiato così il test dello scambio diventa rosso su queste due voci). Per ciò che vale una volta sul personaggio (debolezza, Duro a Morire, tipo della debolezza nelle regole) c'è `getCharacterWarriorOfLegendType`.

## Funzioni mancanti trovate (da assegnare)
- **Scelte del Cineticista a variante spenta** (visto con un test, poi tolto perché il rimedio è fuori dai miei file): spenta la Classe Doppia, l'impulso preso dal cancello resta un talento attivo (`getActiveFeats` non distingue lo slot `impulse`) e l'abilità della giunzione resta addestrata (`kineticistJunctions` letto in `recalcAbilitiesSkills.ts` senza guardare se c'è la classe). Dovrebbe succedere lo stesso cambiando la prima classe da Cineticista a un'altra (non provato). Ora il piano permette di fare quelle scelte anche alla seconda classe.

## Advisor
Nel giro del piano: effetto provato oltre alla riga, scrittura dei cancelli nel campo della seconda classe, niente concessioni doppie, abilità della prima classe nella giunzione.

Consultato prima di scrivere: vista solo ai lettori puri (scritture sul personaggio), passi del ricalcolo che restano sul personaggio intero e leggono la vista dentro il lettore, casi «variante spenta» e «classe come prima», niente file della #648 né dell'altra sessione, commit a ogni punto chiuso. Prima della PR: talenti di prova con la forma vera dello slot della seconda classe, lettori della specializzazione dietro i cancelli allargati (corretti quelli dell'Oracolo), test per Turibolo, Investigatore, Hex Focus e costrutto.

## Possibili sovrapposizioni (per chi unisce)
`characterActions.ts` (la correzione è generica: tocca anche le azioni di Barbaro, Ladro e delle altre classi come seconda), `initiativeSkill.ts` (toccato anche dalla PR 8: un conflitto sugli import, risolto tenendo tutti e due), `classFeatureChoices.ts` (una riga), `levelSections.ts` e `CharacterSheetPage.tsx` (fuori dall'elenco del brief). `DesktopCharacterLayout.tsx` non è più nel mio diff.

## Lezione nuova / Candidato hook / Candidato strumento
Nessuna.
