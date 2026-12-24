# Revisione #524: uniformazioni B fuori dalle creature (claude/uniformazioni-b-4c958e)

Commit `e61065dba`, `59caef054`, `926e4ffae`, `3c017a44f`. Base `f1d9c7b88`. Report del delegato: `docs/report/uniformazioni-b.md`. Va unita insieme alla #523 (testa `63576047e`).

La revisione è in sola lettura: `git show`, `git grep` e lo script `r523/diff.cjs`, che confronta i JSON chiave per chiave (uscita in `r524/diff.txt`, nello scratchpad).
- **Diff:** 22 file, 92 valori cambiati nei JSON, più i `.ts`.
- **Correzione al messaggio del coordinatore:** `translations.ts` non è nel diff. Il delegato dice che `translations.ts:3553` («linee ley») era già giusto.

## Esito: 0 alte, 0 medie, 5 basse

## Controlli
- **Chiavi e id:** nessuna chiave cambiata nei JSON. Cambiano solo i valori; le due liste (`nomi-duplicati-whitelist.json`, `glossario-vietati.json`) crescono di 2 e 4 voci. Nei `.ts` cambiano solo stringhe e commenti. Restano intatte le chiavi inglesi (Secret-Keeper's Mask, Red Mantis Magic School) e gli `@UUID`.
- **Ogni sostituzione corrisponde all'inglese della frase:**
  - **Sailing Lore = Conoscenza (Navigazione):** tutti i 27 casi dicono Navigazione. Nelle stesse frasi, Piloting / Driving Lore = (Pilotaggio) / (Guida).
  - **Velocità di scalata:** solo dove l'inglese ha «climb Speed». Negli elenchi «di scalata, di volo e di nuoto».
  - **arma in asta:** solo su polearm, compresi i due «arma inasta» e i due «inastata».
  - **Trasferire, Luce Rivelatrice, Morso Gelido:** etichette di `@UUID` di Translocate, Faerie Fire e Ray of Frost.
  - **Evoca Immondo:** solo su Summon Fiend.
  - **Blocco Aggressivo:** solo su Aggressive Block.
  - **Frammento di Guerra:** solo su Warshard (B1 per i resti).
  - **rattoidi:** solo su ratfolk.
  - **Mantide Rossa:** solo su Red Mantis.
  - **Colpo Punitivo:** l'etichetta va solo sugli `@UUID` di Retributive Strike.
  - **componente di focalizzazione:** solo su focus component.
- **Norgorber e Fleshforged:** Dita Nere, Padre Scuoiatore, Mietitore della Reputazione e Maestro Grigio coincidono con le righe del glossario della tranche 2 e con i testi delle creature. «Antico Forgiato nella Carne» segue «Conformatore Forgiato nella Carne».
- **Whitelist nuove: giustificate.**
  - Faerie Fire / Revealing Light e Ray of Frost / Frostbite sono rinomine del Remaster: stesso rango, stesso incantesimo.
  - Hanno lo stato `coppia-legacy-remaster`, come Force Dart / Force Bolt e Handcuffs / Manacles.
  - Nessun codice ricava l'inglese dal nome italiano degli incantesimi, quindi due voci con lo stesso nome non rompono nessuna ricerca.
- **Regole vietate nuove:**
  - `conoscenza-della-navigazione`, `arma-ad-asta`, `componente-focus` e `mantidi-rosse` sono strette e non hanno falsi positivi: la guardia è verde.
  - `mantidi-rosse` non vede i `.ts` (B3).
- **Test aggiornati: giustificati.**
  - In `activeEffects.test.ts` cambiano solo due titoli.
  - `fighterWarriorOfLegend.test.ts` usa un dizionario locale con la nuova etichetta.
  - In `formeTestiIt.test.ts` «Percossa Retributiva» diventa «Percossa Punitiva; Proiezione Punitiva», come i nomi della #523.
  - Nelle fixture O3S1 e O3S4 cambiano solo note e messaggi; «Anello QA Raggio di Gelo» è un nome libero.

## Le domande del coordinatore
- **«Conoscenza (Navigazione)» è coerente.** Le parentesi sono la forma prevalente in tutta l'app (725 casi) e la usano anche i testi delle creature (la guardia `creatureSkillNamesItScan` lo impone). Restano circa 150 Conoscenze nella forma con «della/dei» (Guerra 31, Giochi 17, Non Morti 9…), fuori dal punto 10, come dice il delegato. La PR ne introduce una nuova nella forma vecchia: B4.
- **«Chiamare l'Arma Frammento di Guerra» va bene.** Era già il nome dell'azione («Chiamare l'Arma Scheggia di Guerra»): la PR cambia solo Scheggia in Frammento, e porta il talento da «Richiamare» a «Chiamare» per farlo coincidere. Facoltativo: la descrizione dell'azione dice «richiamarla», e «Richiamare l'Arma…» suonerebbe più naturale per un'arma che torna in mano. Sarebbe però un nome diverso da approvare: non è un rilievo.
- **«Scuola di Magia della Mantide Rossa» è sensato.** Il singolare segue «assassini della Mantide Rossa» (glossario), e la Magia Base, Esperta e Maestra della Mantide Rossa ora hanno tutte la stessa forma. Cambia insieme in `classFeatureNamesIt.ts` e `classSpecializations.ts`.

## Coerenza con la #523: le due PR non si contraddicono
- **Unione senza conflitti:** `git merge-tree 63576047e 3c017a44f` non dà conflitti. La #523 tocca solo i file delle creature e il proprio report.
- **Termini:**
  - **Tirapiedi:** glossario riga 57 «minion = Tirapiedi». Vedi però B5 per «servitore».
  - **Mantide Rossa, Trasferire, arma in asta, Evoca Immondo, Velocità di scalata, linea ley, Frammento di Guerra, rattoidi, Conoscenza (…):** stessa forma nelle due PR.
  - **Luce Rivelatrice e Morso Gelido:** anche come voci legacy di `spells.it.json`. Nei file delle creature della #523 non resta nessun «Raggio di Gelo» né «Fuoco delle Fate».
  - **Juggernaut:** tutte e due tengono «Mutageno Juggernaut» negli oggetti (eccezione `testoIt`) e «Titano» nelle capacità.
- **Forme vecchie:** con le due PR unite, i file delle creature non hanno più nessuna delle forme vecchie. Quelle rimaste fuori dalle creature sono i rilievi qui sotto.

## Rilievi

### B1: la descrizione di Warshard dice ancora «scheggia di guerra», mentre il nome è «Frammento di Guerra»
- **Dove:**
  - `actions.it.json:1018`, la descrizione di Call Warshard Weapon, 5 volte «arma scheggia di guerra»;
  - `actions.it.json:1019`, 3 volte;
  - `feats.it.json:9869`, la descrizione di Warshard Warrior Dedication, circa 12 volte («la scheggia di guerra che ti ha potenziato», «arma scheggia di guerra»);
  - `equipment.it.json:10147` e `10368`, «una scheggia di una scheggia di guerra»;
  - `spells.it.json:2979`, «La scheggia di guerra infligge…».
- **Perché è un problema:** nella stessa scheda il nome dice «Chiamare l'Arma Frammento di Guerra» e il testo «la tua arma scheggia di guerra».
- **Correzione:** «frammento di guerra» / «arma frammento di guerra». Nelle munizioni: «una scheggia luminosa di un frammento di guerra», dove la prima «scheggia» è il pezzo e resta. Per tenerlo fermo, una regola `scheggia-di-guerra` in `glossario-vietati.json`.

### B2: «porta dimensionale» e «fuoco delle fate» restano in sei testi
- **Dove:**
  - `equipment.it.json:7669`, `7791`, `7890`, `7990`: «lanciando <em>porta dimensionale</em>»;
  - `spells.it.json:2566`: «usando <em>porta dimensionale</em>» ×2;
  - `championAuraSystem.ts:207`: «Impedisce il teletrasporto, porta dimensionale, …»;
  - `spells.it.json:2718`: «influenzate da fuoco delle fate» ×2.
- **Perché è un problema:** la PR rinomina i nomi Remaster solo nelle etichette `{…}` degli `@UUID`, e lascia le citazioni in corsivo o nella prosa.
- **Correzione:** «Trasferire» e «Luce Rivelatrice», con la maiuscola come nomi di incantesimo. Per esempio «lanciando <em>Trasferire</em>», «mentre sono influenzate da Luce Rivelatrice».

### B3: polearm ha ancora due forme nell'interfaccia, e «Mantidi Rosse» resta in un `.ts`
- **Dove:**
  - `src/utils/characterChoices.ts:21`, `polearm: 'Armi Inastate'`, l'etichetta del gruppo d'armi nelle scelte dei talenti (fissata da `featPlanChoices.weaponGroups.test.ts:42`). Il pannello situazionale invece ora dice «Armi in asta»;
  - `src/icons/names.ts:147`, «Arma ad asta»;
  - `src/data/classFeatureDescriptionsIt/wizard.ts:55`, «gli assassini delle **Mantidi Rosse**»: la regola `mantidi-rosse` non scansiona i `.ts`.
  - Solo commento, facoltativo: `fighterWarriorOfLegend.ts:7`.
- **Correzione:**
  - «Armi in asta» in `characterChoices.ts`, aggiornando il test;
  - «Arma in asta» in `icons/names.ts`;
  - «gli assassini della Mantide Rossa» in `wizard.ts`.

### B4: due Conoscenze nuove o vicine senza parentesi
- **Dove:**
  - `feats.it.json`, XphnZlPp7jEqeyeo: la PR scrive «come Conoscenza dei Nani o Conoscenza **dei Rattoidi**», mentre la stessa PR porta le Conoscenze fra parentesi;
  - `it.ts:4743` (`intBonusModal.loreHint`): «es. Conoscenza del terreno, Conoscenza della navigazione». È un testo d'aiuto dell'interfaccia. La regola nuova `conoscenza-della-navigazione` (flag `i`, `it.ts` scansionato) dovrebbe vederlo, eppure `glossarioVietati` è verde. Non ho verificato perché: forse un conteggio di partenza delle violazioni note. Vale la pena capirlo, perché la regola potrebbe non proteggere quanto sembra.
- **Correzione:** «Conoscenza (Nani) o Conoscenza (Rattoidi)»; «es. Conoscenza (Terreno), Conoscenza (Navigazione)».

### B5: la riga 57 del glossario dice ora «servitore traduce retainer», ma la #523 tiene «servitore» per servant e servitor
- **Dove:** `GLOSSARIO-IT.md:57`.
- **Perché è un problema:** la #523 lascia «servitore» per Servant e Servitor (`uniformazioni-a.md`, punto 11), e Summon Lesser Servitor è «Evoca Servitore Inferiore». La riga nuova sembra limitare «servitore» a retainer.
- **Correzione:** «(mai "servitore", che traduce retainer, servant e servitor; minion = Tirapiedi, Toady = Leccapiedi…)».

## Test eseguiti
Nel worktree del delegato (`uniformazioni-b-4c958e`, fermo su `3c017a44f`, pulito), con `maxForks=2`:
- `nomiDuplicati`, `creatureSkillNamesItScan`, `formeTestiIt`, `glossarioVietati`, `fighterWarriorOfLegend`, `activeEffects`;
- 6 file, **183 verdi**.

## Non verificato
- Suite completa, `tsc -b`, lint, `test:isolated` e le due PR unite insieme. `test:guardie` l'ha lanciato il delegato al terzo giro: verde.
- B4, `it.ts:4743`: non ho capito perché la regola `conoscenza-della-navigazione` non la segnala.
- Nessuna prova nel browser: valgono le ricette del report del delegato.
