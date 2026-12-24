# Riposo del Taumaturgo (Tomo) e testi sulla Focalizzazione (Brief W + fuori lista del QA finale)

## Esito
Fatti: FL1 (abilità del Tomo in italiano), CSS del blocco Tomo, Conoscenze nel menu dell'iniziativa, FL-B1, FL7, FL8. Branch `claude/fix-riposo-tomo-it` da `origin/lavoro/migliorie-6` (b21625187). `test:guardie` verde; PR in bozza verso `lavoro/migliorie-6`.

**Da decidere (trovato dopo la revisione #672, preesistente):** la Dedizione dell'Allievo della Perfezione **non si può scegliere dalla finestra dei talenti**. «Seleziona» resta disattivato con «Manca: Pugno Possente o esperto negli attacchi senz'armi» anche per un Monaco (che ha Pugno Possente) e per un Guerriero (esperto negli attacchi senz'armi). Va corretto in `prereqValidator.ts`, fuori dall'ambito di questa PR.

## Dopo la revisione #672
- **B1:** rimesso lo spazio in `RestModal.tsx`.
- **«PV» → «PF»** in tre voci di `it.ts` (`psychic.amp.strain`, `strainHint`, `hpLost`).
- **Scelta dell'incantesimo qi nella scheda:** compare («Incantesimi del Qi — Incantesimo qi del monaco» / «Qi Spells — Monk qi spell», con Sconvolgimento Interiore e Impeto di Qi) e quello scelto finisce tra gli incantesimi di focalizzazione, con 1 Punto. La dedizione l'ho aggiunta da console con le stesse funzioni della finestra (`applyFeatSelection` e `parseGrantedItems`), perché dalla finestra è bloccata (sopra). Visto:

| Dove | PG | Scelta | Tra gli incantesimi |
|---|---|---|---|
| 1440 IT | Monaco 2° | Impeto di Qi (menu del piano) | sì |
| 375 IT | Guerriero 2° | Sconvolgimento Interiore (finestra di scelta) | sì, «(Occulto)» |
| 375 EN | Guerriero 2° | Qi Rush (finestra di scelta) | sì, «(Occult)» |
| 1440 EN | Guerriero 2° | da Qi Rush a Inner Upheaval (menu del piano) | sì |

## File e comportamento
- **FL1** — `RestModal.tsx`: i due menu del Tomo e il riepilogo mostrano il nome nella lingua scelta (`nameIt` di `data/skills`, Conoscenze con `getLoreLabel`). Il valore salvato resta in inglese.
- **Impaginazione del Tomo** — solo `RestModal.tsx`: il blocco usa le classi che la finestra ha già (`rest-section` per titolo e testi, `rest-form-group` e `rest-select` come in Curare Ferite): etichette sopra i menu, menu a tutta larghezza. Nessuna regola CSS nuova.
- **Iniziativa** — `getLoreNameFromId` (`data/translations.ts`) ridà trattino e apostrofo che l'id dell'opzione perde. Lo usano `getInitiativeSkillName`, `gmRollSecrets` e il pannello situazionale.
  - Correzione a quanto avevo scritto nel follow-up: in italiano «Fortune-Telling Lore» era già giusta (la tabella ha anche la chiave senza trattino); perdeva il trattino solo in inglese. In italiano sbagliavano Hero-God («Conoscenza (Hero God)»), Creation's Forge e Xin-Edasseril.
  - Nella sessione GM il nome serve anche a togliere l'abilità dall'etichetta che vedono i giocatori: `getLoreSpellings` copre la grafia nuova e quella delle versioni precedenti (tiri ancora nella coda di invio, `gmRollSecrets` e `rollLabel`).
- **FL-B1** — sei voci di `it.ts` scrivono «Punto/Punti Focalizzazione»: `wizard.drainBondedItem.curriculum`, `necromancer.refocusNoThrall`, `refocusThrall`, `consumeThrall` (non era nell'elenco del brief), `psychic.amp.button`, `rest.psychicRefocusOnly`. Gli altri «PF» sono Punti Ferita. L'inglese («FP») è invariato.
- **FL7** — il testo di Rifocalizzare e il pulsante usano la stessa funzione (`focusAfterRefocus`): «1 Punto», «{n} Punti» (Psichico, «ho speso almeno N») o «tutti i Punti Focalizzazione». Segue le spunte. Due chiavi nuove in `en.ts` e `it.ts`: `rest.refocusDescSome`, `rest.refocusDescAll`.
- **FL8** — `feats.it.json`: Tuono Celeste dice «incantesimo qi»; i talenti Lightning Qi e Master Qi Spells diventano «Qi del Fulmine» e «Incantesimi Qi del Maestro».
- **Dedizione dell'Allievo della Perfezione** (decisione del coordinatore) — in italiano e in inglese dice la scelta del talento Remaster Incantesimi del Qi (Sconvolgimento Interiore, Impeto di Qi o un altro incantesimo qi da monaco di 1° rango), non più «ki strike», e «incantesimi qi». L'inglese è corretto in `errataSystem.ts` (`FEAT_DESCRIPTION_FIXES`), senza toccare i JSON di Foundry. La scelta nell'app c'era già.
- **Perfect Resistance** (IT): «Student of Perfection» diventa «Allievo della Perfezione», come nel nome della dedizione. Resta «incantesimo ki», contenuto Legacy.
- `qaFixturesTomo.ts`, `scripts/qa/fixtures/TOM1-…json`, `docs/MAPPA-APP.md`: fixture QA del Tomo e nota sui nomi delle abilità.

## Decisioni del coordinatore
- **Nomi nuovi approvati:** «Qi del Fulmine», «Incantesimi Qi del Maestro».
- **«ki» Legacy: restano**, come da glossario («ki spells = incantesimi ki», «ki adept = adepto del ki»). Sono contenuti che anche in inglese dicono «ki»: descrizioni dei talenti Stoked Flame Stance, Wronged Monk's Wrath, Effortless Reach, Endurance of the Rooted Tree, Electric Counter, Perfect Strike, Perfect Resistance, Steal the Sky, Speaking Sky, Cross the Final Horizon; incantesimi Ki Cutting Sight, Untwisting Iron Buffer e Pillar, Wronged Monk's Wrath; i nomi «… del Ki»; il privilegio «Incantesimi Ki» e il prerequisito «incantesimi ki»; i testi delle creature.

## Comandi eseguiti (con risultato)
- `vitest` mirati finali (maxForks=2): 44 file, 504 test verdi (`RestModal*`, iniziativa, etichette dei tiri, sessione GM e `gmRollSecrets`, pannello situazionale, nomi di Focalizzazione e qi, `thaumaturgeFeatRules`).
- `vitest` durante FL-B1 e FL7: `focusPoolLevelChange`, `secondClassPanels`, `modalFocus`, `spellshapeFrequency`: verdi.
- `QA_FIXTURES_WRITE=1 vitest run src/utils/qaFixtures.test.ts -t TOM1`: 11 verdi.
- `vitest` dopo le decisioni del coordinatore (errata, traduzioni, archetipi): 14 file, 283 test verdi.
- `npm run check:delegato -- --base origin/lavoro/migliorie-6` (sulla punta finale): VERDE (22 file; area, `tsc -b`, lint, fixture QA, test dei file cambiati).
- test:guardie: primo giro (su abab75d97) ROSSO, un test (`classiCondiviseModali`: selettori nuovi in `rest-modal.css`); corretto in 836447943 e secondo giro TUTTO VERDE in 591 s (principale 85 file, 4774 test e 30 saltati; audit 12 file, 160 test; isolati 3 file, 14 test).

- Dopo la revisione #672: `vitest` mirati (`nomiFocalizzazione`, `RestModal*`, `i18n`), 56 file e 669 test verdi. `check:delegato --base origin/lavoro/migliorie-6` su fa9e0eb28: VERDE. `test:guardie` non rilanciato (indicazione del coordinatore).

## Checklist
1. Test rosso prima del fix: sì, per ogni fix di comportamento o di testo (il CSS no: misure sotto).
2. Stringhe in entrambe le lingue: sì (due chiavi nuove in en e it).
3. Nomi inglesi nell'interfaccia italiana: sì, tolti, compreso «Student of Perfection» in Perfect Resistance.
4. Slug e `_id`: n.a., nessun rilevatore nuovo.
5. Livello: sì, il testo di Rifocalizzare legge i talenti con gli stessi rilevatori del pulsante.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati: sì, il testo è calcolato a schermo.
8. Desktop e mobile: sì, 1440 e 375 (tabella sotto).
9. Doppia applicazione: sì, il recupero del pulsante non cambia (stessi test di prima verdi).
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: n.a., il recupero non cambia. La frase della scelta ricalca la description del talento Qi Spells nei dati (Player Core 2).
12. Advisor: sì (sotto).
13. Estensione ad altri oggetti: sì, cercati gli altri «PF», «ki» e `split('-')` sulle Conoscenze.
14. Test di tutta l'area: sì (sopra).
15. Tutte le strade dello stesso dato: sì, nome della Conoscenza in menu, tiro, tiro pubblicato e pannello situazionale.
16. Collisioni e doppioni: sì, l'unico id con due scritture è Fortune-Telling / Fortune Telling (vince quella col trattino).

## Test visti rossi prima del fix
- `RestModal.tomoItaliano.test.tsx`: i due test italiani.
- `classiCondiviseModali.test.ts` (primo giro delle guardie): `rest-modal.css` da 23 a 28 selettori fuori contenitore.
- `initiativeSkill.test.ts` › «gives back the hyphen and the apostrophe that the option id loses».
- `nomiFocalizzazione.test.ts` › «nessuna frase sui Punti Focalizzazione li abbrevia in «PF»» (6 chiavi).
- `RestModal.dualClass.dom.test.tsx` › «Rifocalizzare: il testo dice quanto si recupera» (3 test).
- `nomiQi.test.ts`: 2 test (2 nomi e 2 descrizioni).
- `gmSessionLogic.test.ts` › «also strips the Italian skill name from a label without parts»: grafia vecchia «(Hero God Lore)» non tolta.
- `nomiQi.test.ts` › «Allievo della Perfezione in italiano» (2 test) e `errataSystem.test.ts` › «lets you choose the qi spell as the Remaster Qi Spells feat does».

- `nomiFocalizzazione.test.ts` › «nessuna voce scrive «PV» per i Punti Ferita» (3 chiavi). Lo spazio di B1 non ha test (solo formattazione).

## Misure CSS
Letto `docs/CSS-MAPPA.md`. Nessun file `.css` cambiato rispetto alla base (le regole proprie del Tomo, scritte in un primo momento, le ha fermate la guardia `classiCondiviseModali` e sono state tolte); le misure con le classi esistenti coincidono. Blocco Tomo, larghezza × altezza dei menu e delle etichette; nessuno scorrimento orizzontale né prima né dopo (corpo 490/490 e 334/334).

| Dove | Prima | Dopo |
|---|---|---|
| 1440 IT | menu 325×46, disallineati (x 587 e 611); etichette 92×19 e 116×19 accanto | menu 442×40 allineati (x 495); etichette 442×20 sopra |
| 1440 EN | menu 206×46, x 561 e 495; «Second skill» accanto al primo menu, secondo menu a capo | menu 442×40 allineati; etichette sopra |
| 375 IT | menu 286×46; titolo e testo attaccati, pulsante attaccato al secondo menu | menu 286×44; spazi come nel resto della finestra |
| 375 EN | non misurato prima | menu 286×44 |

## Da ricontrollare nel browser
| Dove | Passi | Atteso |
|---|---|---|
| 1440 e 375, IT ed EN | fixture `TOM1-taumaturgo-tomo-L5` → Riposo → Riposo lungo → Prima abilità Atletica | etichette sopra i menu; «Atletica: Esperto» / «Athletics: Expert» |
| 1440 IT / EN | stesso PG con background Studente dell'Apoteosi → Contesto dell'iniziativa «Altra abilità consentita dal GM» → menu Abilità | «Conoscenza (Dei Eroi)» / «Hero-God Lore» |
| 1440 e 375, IT ed EN | Mago + Druido 12° (Classe Doppia) con Focalizzazione Primordiale, riserva 0 → Riposo | «Recupera tutti i Punti Focalizzazione…» / «Regain all your Focus Points…» |
| 1440 e 375 IT | Mago + Psichico 5° → Riposo → togli e rimetti la spunta | «Recupera 2 Punti…» ↔ «Recupera 1 Punto…» |
| 375 IT | Necromante → Privilegi e scelte → Schiavi → Creare Schiavo; Psichico → Amp; Mago con Focalizzazione Collegata → Panoramica | pulsanti con «Punto/Punti Focalizzazione», a capo dentro la finestra |
| 1440 e 375 IT | Sfoglia → Talenti: Tuono Celeste, Qi del Fulmine, Incantesimi Qi del Maestro, Dedizione dell'Allievo della Perfezione | nessun «ki» in quelle quattro schede |

Provati da me (dev server 5207, poi fermato; voce temporanea di `.claude/launch.json` tolta). Visto davvero: Tomo e Mago + Druido in IT ed EN a 1440 e 375; menu dell'iniziativa in IT a 1440 e in EN a 1440 e 375; Mago + Psichico solo in IT (l'inglese è coperto dai test); pulsanti con «Punto/Punti Focalizzazione» a 375 (a 1440 solo quello del Mago); Tuono Celeste, Qi del Fulmine e Incantesimi Qi del Maestro a 1440, la dedizione a 375.

Dopo le decisioni, visti a schermo: dedizione in IT a 1440 e in EN a 1440 e 375; Resistenza Perfetta in IT a 375.

## Non verificato
- Suite completa, build e audit: li fa il coordinatore.
- Nel browser i menu sono stati cambiati con eventi da script, non aprendo il menu nativo.
- Nomi di Conoscenza nei tiri di una sessione GM: solo dai test, nessuna sessione vera.
- L'aggiunta della Dedizione dell'Allievo della Perfezione con un clic nella finestra dei talenti (bloccata dal prerequisito).

## Follow-up (preesistenti, non corretti)
- **Prerequisito misto:** «powerful fist or expert in unarmed attacks» risulta sempre mancante (vedi «Da decidere»). Il pulsante si disattiva per `checkFeatPrereqs(...).met` in `FeatBrowser.tsx`. Causa probabile, non provata: l'alternativa fra privilegio e competenza finisce nel controllo «esperto in <abilità>».
- Monaco con la dedizione: gli incantesimi di focalizzazione risultano «(Divino)», mentre il testo della dedizione dice che sono occulti (per il Guerriero è «(Occulto)»).
- A 375 le righe della finestra di scelta (Sconvolgimento Interiore, Impeto di Qi) sono larghe solo quanto il testo.
- Una Conoscenza scritta dal giocatore con lettere accentate («Città») nel menu dell'iniziativa perde le lettere (l'id tiene solo a-z). Visto nel codice.
- Finestra del Mago: i due pulsanti di Prosciugare l'Oggetto Legato non hanno forma di pulsante (sembrano testo), a 375 e 1440.
- `describeCustomRequirement` (`src/utils/customPack.ts`) compone «Expert in <abilità>» in inglese. Visto nel codice.
- Dalla parte b del QA, non assegnati qui: «solo colpo critico» ripetuto sulla Debilitazione Critica; «Attacco furtivo» e «Bonus ladro» senza le maiuscole del glossario.

## Advisor
4 consultazioni. Le prime due: scartato `getInitiativeSkillName` per il Tomo, caso «Fortune-Telling», fixture QA, follow-up sui talenti personalizzati. La terza: tenere FL8 stretto ai punti col nome Remaster, un calcolo solo per testo e pulsante in FL7, sesta chiave in FL-B1. La quarta: coprire le grafie vecchie dell'abilità nascosta e dire da dove viene «Sconvolgimento Interiore».

## Candidato strumento
Un nome di abilità salvato stampato grezzo non lo vede `testoItComponenti` → una schermata «Riposo lungo con la fixture TOM1» in `qa:lingua-layout`.

## Candidato hook
Modifica di file con il dev server acceso in un worktree sotto `.claude/` → il watcher non la vede (lezione già in `docs/lezioni/dev-server-browser.md`, ripetuta): riavviare il server prima di guardare.
