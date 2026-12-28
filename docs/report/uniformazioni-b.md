# Lotto «uniformazioni B» (terminologia, contenuti di gioco non creature)

## Esito

Fatto. Branch `claude/uniformazioni-b-4c958e`, PR in bozza verso `lavoro/migliorie-6`: https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/524. Solo testi italiani, glossario e 4 regole nuove di `glossario-vietati.json`; nessuna logica cambiata.

## File e comportamento

| Punto | Esito | File |
|---|---|---|
| 6 Retributive Strike = Colpo Punitivo | Già a posto nei file non creature; aggiunta l'etichetta `{Colpo Punitivo}` alle due `@UUID[...Retributive Strike]` senza etichetta | `feats.it.json` (iTdbkP07UFMOo1rI), `classFeatureDescriptionsIt/champion.ts` |
| 10 Esibizione/Intimidazione come abilità | Già a posto (restano solo «tipo di esibizione», nome comune, e i talenti «Esibizione …») | — |
| 10 Conoscenza (Navigazione) | 27 «Conoscenza della Navigazione» → «Conoscenza (Navigazione)»; nelle stesse frasi anche Conoscenza (Pilotaggio), (Guida), (Marineria); glossario riga «Sailing Lore» allineata | `backgrounds`, `equipment`, `equipment-combat`, `feats`, `actions` `.it.json`, `GLOSSARIO-IT.md` |
| 10 Strega delle Zanzare | Già uniforme (classFeatureNamesIt:99, ritualTextsIt:163, witch.ts, witchPatron.ts) | — |
| 15 Ray of Frost | Etichetta nei testi `{Raggio di Gelo}` → `{Morso Gelido}`. La voce legacy a sé `spells.it.json` «Ray of Frost» resta «Raggio di Gelo» (precedente: Acid Splash = Spruzzo Acido; rinominarla creerebbe due incantesimi «Morso Gelido» nel browser) | `equipment-combat.it.json` |
| 16 componente focus | 2 → «componente di focalizzazione» | `feats.it.json` |
| 16 dimension door | Le 4 etichette `@UUID[...Translocate]{Porta Dimensionale}` → `{Trasferire}`; glossario: la riga «dimension door = Porta Dimensionale» ora dice Trasferire, come l'altra riga | `equipment.it.json`, `GLOSSARIO-IT.md` |
| 17 Ratfolk | 3 eredità «uomini-ratto» → rattoidi; in più feats «enclave di uomini ratto» e «Conoscenza degli Uomini Ratto» → rattoidi / Conoscenza dei Rattoidi; glossario: voce ratfolk chiusa (= rattoidi) | `heritageDescriptionsIt.ts`, `feats.it.json`, `GLOSSARIO-IT.md` |
| 17 Summon Ancient Fleshforged | «Evoca Antico Forgiato nella Carne» | `spells.it.json` |
| 21 Faerie Fire | Etichette `{Fuoco delle Fate}` → `{Luce Rivelatrice}` (3); la voce legacy «Faerie Fire» in `spells.it.json` tiene il suo nome (come sopra) | `criticaldeck`, `equipment-combat`, `feats` `.it.json` |
| 25 Secret-Keeper's Mask | (Dita Nere), (Padre Scuoiatore), (Mietitore della Reputazione); chiavi inglesi intatte | `equipment.it.json` |
| 26 Red Mantis | Forma del glossario: «Mantide Rossa». Testi con «Red Mantis» in italiano e «assassini Mantide Rossa» → «della Mantide Rossa»; Red Mantis Magic School = «Scuola di Magia della Mantide Rossa» (era «delle Mantidi Rosse», due file); Master Red Mantis Magic = «Magia Maestra della Mantide Rossa» (era «… Rossa Maestra», ora come Base/Esperta) | `feats`, `equipment`, `equipment-combat` `.it.json`, `classFeatureNamesIt.ts`, `classSpecializations.ts` |
| 27 linee ley | `translations.ts:3553` «per le linee ley» è il plurale corretto di «linea ley»: già conforme | — |
| 27 Arma in Asta / Occhialoni | Solo nei file creature (vedi sotto). Nei miei file: polearm nella prosa «arma/armi ad asta» → «in asta» (era 12 contro 11); anche `it.ts` (gruppo del pannello situazionale «Armi in asta» e descrizione del Guerriero Leggendario) | `actions`, `equipment`, `equipment-combat`, `feats`, `spells` `.it.json`, `it.ts`, `fighterWarriorOfLegend.test.ts` (dizionario locale) |

Glossario: nuova riga «Lotto uniformazioni B» in «Altri termini» con tutte le scelte.

### Aggiunte richieste dal coordinatore (secondo giro, 2026-12-05)

| Punto | Esito | File |
|---|---|---|
| Summon Fiend = «Evoca Immondo» (decisione utente) | nome in `spells.it.json`, 3 etichette + 1 corsivo in equipment-combat; le 3 `@UUID` senza etichetta (equipment 6370, feats 5084/8309) prendono il nome dal dizionario; glossario aggiornato | `spells`, `equipment-combat` `.it.json`, `GLOSSARIO-IT.md` |
| Aggressive Block = «Blocco Aggressivo» | nome + 1 citazione nel testo | `feats.it.json` |
| Warshard = «Frammento di Guerra» | Runa, Dedizione, azione «Chiamare l'Arma Frammento di Guerra», etichette; in feats 10449 «Richiamare l'Arma» → «Chiamare l'Arma», come il nome dell'azione | `feats`, `actions` `.it.json` |
| «Velocità di scalare» → «Velocità di scalata» | 22 + 2 minuscole; negli elenchi «di scalata, di volo e di nuoto» (feats 6709, 8280; equipment 9936 «o di volo»); 2 titoli in `activeEffects.test.ts` | `actions`, `equipment`, `equipment-combat`, `feats`, `spells` `.it.json`, `classFeatureDescriptionsIt/inventor.ts`, `activeEffects.test.ts` |
| Faerie Fire = «Luce Rivelatrice» anche come voce legacy | `spells.it.json`; nuova voce `coppia-legacy-remaster` in `nomi-duplicati-whitelist.json` (stessa via di Force Dart/Force Bolt, Handcuffs/Manacles) | `spells.it.json`, `nomi-duplicati-whitelist.json` |
| «linea di ley» → «linea ley» | 6 in backgrounds + 1 in feats; etichetta di Tap Ley Line «Sfruttare una Linea di Ley» → «Attingere alla Linea Ley» (nome dell'azione in actions.it.json) | `backgrounds`, `feats` `.it.json` |
| polearm | translations.ts non ha una forma: tengo «arma in asta» (glossario + regola `arma-ad-asta`); 2 «arma inastata» → «arma in asta» | `equipment.it.json` |
| Juggernaut = Titano | **non cambiato** per gli oggetti/talenti: `src/audit/testoIt.eccezioni.ts` ammette «juggernaut» come prestito («Mutageno Juggernaut») e `saveRollDegree.test.ts` fissa «Mutageno Juggernaut (Superiore)». Corretto solo `it.ts` «Colossi Gemelli» → «Titani Gemelli», come il privilegio in classFeatureNamesIt | `it.ts` |
| Glossario riga 57 (servitore) | servitore = retainer; minion = Tirapiedi, Toady = Leccapiedi | `GLOSSARIO-IT.md` |
| formeTestiIt | «Percossa Retributiva» tolta dalle forme buone; ora «Percossa Punitiva; Proiezione Punitiva» | `formeTestiIt.test.ts` |

Residui nei file creature (lotto A, non toccati):
- «Evoca Demone»: lotto-1 (4113), t14 (27, 29), l26 (37), l73 (94, 100), l75 (82).
- «Velocità di scalare»: lotto-1, lotto-2, t11, t12, l26, l35, l42, l49.
- «arma inastata»: lotto-1 (4417), l58 (131), l59 (43, 44).
- «Fuoco delle Fate»: lotto-2, l20, l33, l34, l68.
- «Scheggia di Guerra»: lotto-1.
- «Percossa Retributiva»: lotto-2.
- «Mutageno Juggernaut» in l07/l27: resta come negli oggetti (vedi sopra).

Guardie nuove in `src/i18n/glossario-vietati.json` (scansione di `it.ts` e `src/data/i18n/**/*.it.json`): `conoscenza-della-navigazione`, `arma-ad-asta`, `componente-focus`, `mantidi-rosse`.

### Da segnalare al delegato delle creature (file non toccati)

- `creatures-bestiary-texts/lotto-2.it.json`: «Occhialoni da Pedinamento» (Stalk Goggles Specialist) → l'oggetto è «Occhiali da Osservazione» in `equipment.it.json`; «Occhialoni dell'Alchimista» → «Occhiali dell'Alchimista»; «Specializzazione Critica con le Armi in Asta» va bene (forma scelta: «in asta»).
- `creatures-tranche-texts/l14.it.json:125`: «uomini-ratto» → rattoidi.
- `creatures-tranche-texts/l03.it.json:87`: «Porta Dimensionale» (arconte) → Trasferire, come gli oggetti.
- `creatures-tranche-texts/l62.it.json`: i testi di «Red Mantis Assassin/Conspirator» (campo `en` sì, controllare la resa `it`): forma del glossario «Mantide Rossa» («l'assassino della Mantide Rossa»).

## Comandi eseguiti (con risultato)

- `npm install` (worktree nuovo) e `npm run generate:pf2e-data`: ok.
- `npx vitest run` con `maxForks=2` su `glossarioVietati`, `formeTestiIt`, `fighterWarriorOfLegend` e i 42 file di test che citano Mantide Rossa / Red Mantis / Navigazione / Ratfolk / retaggi dei rattoidi / Fleshforged / Secret-Keeper / Faerie Fire / Ray of Frost / polearm / Retributive Strike: 43 file, 4144 test verdi (31 saltati).
- test:guardie: `npm run test:guardie -- --skip-audit`, verde (72 file / 4327 test + 1 file / 2 test), 243 s, lanciato da solo dopo aver aspettato la fine del vitest dell'altro delegato.
- `npx eslint` sui 6 `.ts` toccati: 0 errori. Tutti i `*.it.json` e `glossario-vietati.json` si leggono come JSON.
- Secondo giro: vitest su `formeTestiIt`, `glossarioVietati`, `activeEffects` e 29 file che citano i termini toccati: 31 file, 942 test verdi (40 s). `test:guardie -- --skip-audit` (230 s): 1 rosso, `nomiDuplicati.test.ts` (Luce Rivelatrice ← Faerie Fire / Revealing Light), atteso; aggiunta la voce in whitelist, poi `nomiDuplicati.test.ts` da solo verde (17 test). Il resto delle guardie era già verde nello stesso giro.
- Terzo giro (Ray of Frost legacy = Morso Gelido, poi ritirato dalla revisione #525: la voce legacy resta «Raggio di Gelo»; fixture QA): `npm run test:guardie -- --skip-audit` intero, da solo: verde, 72 file / 4327 test + 1 file / 2 test, 250 s.
- Quarto giro (revisione #524, B1-B5): vitest su `featPlanChoices.weaponGroups` e 5 file collegati: 6 file, 1083 test verdi. `test:guardie -- --skip-audit` intero, da solo (244 s): 71/72 file verdi; 1 rosso atteso, `glossarioVietati` › «nessun termine vietato fuori dalla whitelist», solo per la regola nuova `scheggia-di-guerra` su 3 righe di creature (lotto-1 «Sacrifice Warshard», l74 entries 109 e 111), già corrette nel branch del lotto A (`origin/claude/uniformazioni-a-b83e4e`, verificato con `git show`). Diventa verde unendo #523 prima di #524.
- **Errore mio trovato in B4:** le 4 regole del primo giro erano finite nell'array `chars` di `glossario-vietati.json` invece che in `terms`, quindi non venivano applicate (per questo `it.ts` «Conoscenza della navigazione» non scattava). Spostate in `terms`: ora sono attive e verdi sui file non creature.
- Non eseguiti: `tsc -b` (cambiate solo stringhe), suite completa, `check:delegato` (controlli pesanti in CI / al coordinatore).

## Checklist

1. Test rosso prima del fix: n.a. per i testi; le 4 regole nuove avrebbero trovato le occorrenze sulla base (grep prima delle correzioni: 27 «Conoscenza della Navigazione», 2 «componente focus», 12 «ad asta»); `mantidi-rosse` copre una forma che sulla base era solo nei `.ts` (non scansionati), quindi è solo preventiva.
2. Stringhe in entrambe le lingue: sì, cambiate solo stringhe italiane esistenti.
3. Nomi inglesi nell'interfaccia italiana: sì, tolti «Red Mantis» dai testi italiani e aggiunte due etichette a `@UUID` senza testo.
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Pannello situazionale: n.a. (cambia solo l'etichetta del gruppo «Armi in asta»).
7. Dati salvati: n.a.
8. Desktop e mobile: testi condivisi, nessun componente toccato.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì, conteggi da grep sul diff.
11. Regola dal manuale: n.a. (terminologia).
12. Advisor: consultato prima delle modifiche e prima di chiudere.
13. Estensione ad altri oggetti: la tabella elenca ogni file.
14. Test dell'area: lanciati `glossarioVietati`, `formeTestiIt`, `fighterWarriorOfLegend`, i test con «Mantide Rossa» / «Red Mantis» e dei retaggi (vedi comandi).
15. Tutte le strade del dato: i nomi della scuola cambiano in `classFeatureNamesIt.ts` e `classSpecializations.ts` insieme.
16. Collisioni e doppioni: le voci legacy di `spells.it.json` lasciate apposta per non creare due nomi uguali.

## Test visti rossi prima del fix

Nessun test nuovo sul comportamento; le regole del glossario sono state confrontate con le occorrenze trovate via grep prima delle correzioni (non eseguite sulla base).

## Ricette QA (browser, giocatore, italiano)

1. Browser → Background → «Marinaio» (o un background navale): la descrizione dice «Conoscenza (Navigazione)», mai «Conoscenza della Navigazione».
2. Browser → Talenti → «Dedizione dell'Assassino della Mantide Rossa»: testo senza «Red Mantis»; il collegamento si legge «Scuola di Magia della Mantide Rossa». «Magia Maestra della Mantide Rossa» nell'elenco.
3. Browser → Oggetti → «Maschera del Custode dei Segreti»: varianti (Dita Nere), (Padre Scuoiatore), (Maestro Grigio), (Mietitore della Reputazione).
4. Browser → Retaggi → Rattoide → «Rattoide delle Fogne», «Rattoide delle Profondità», «Rattoide Muso Lungo»: «rattoidi», mai «uomini-ratto».
5. Mazzo dei colpi critici: la carta «Bagliore Magico» dice «Luce Rivelatrice».
6. Browser → Incantesimi → «Evoca Antico Forgiato nella Carne».
7. Scheda di un Campione (Giustizia): privilegio con reazione «Colpo Punitivo» (non «Retributive Strike»).
8. Guerriero con Guerriero Leggendario: descrizione della scelta «lance e armi in asta»; pannello situazionale, selettore gruppo polearm «Armi in asta».

## Da ricontrollare nel browser

Le ricette QA sopra, a 1440 e 375.

## Non verificato

- Resa a schermo delle due `@UUID` a cui ho aggiunto l'etichetta (prima mostravano il nome dell'oggetto risolto).
- «miglia» restano in molti testi di talenti/oggetti (es. equipment 9837 «10 miglia»): non convertite, servirebbe un lotto a parte.
- Le altre Conoscenze con «della/del» (Guerra 31, Giochi 17, Spionaggio 7, …) non sono state portate fra parentesi: fuori dal punto 10.

## DA DIRE (scelte del delegato, opzione consigliata)

- polearm nella prosa = «arma in asta» (anche `it.ts`: «Armi in asta»).
- Master Red Mantis Magic = «Magia Maestra della Mantide Rossa»; Red Mantis Magic School = «Scuola di Magia della Mantide Rossa».
- Ratfolk Lore nel testo = «Conoscenza dei Rattoidi».
- Incantesimi legacy (terzo giro, richiesta del coordinatore): Faerie Fire = «Luce Rivelatrice» anche come voce a sé, con una voce «coppia-legacy-remaster» nella whitelist dei duplicati. **Ray of Frost legacy = «Raggio di Gelo»** (decisione della revisione #525: Frostbite = «Morso Gelido», Ray of Frost legacy = «Raggio di Gelo»; la resa «Morso Gelido» del terzo giro per la voce a sé è stata ritirata). L'anello custom «Anello QA Raggio di Gelo» è un nome libero, resta.
- Juggernaut: oggetti e talenti restano «Juggernaut» (eccezione già scritta); solo la nota dell'eidolon diventa «Titani Gemelli».
- «Chiamare l'Arma Frammento di Guerra» (anche dove il testo diceva «Richiamare»).
- La riga «DA RIVEDERE» del glossario (promemoria utente 2026-11-12, nomi dei retaggi) resta: ho chiuso solo la voce ratfolk della riga sotto.
