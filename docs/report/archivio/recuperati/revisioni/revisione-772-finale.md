# Revisione 772, giro finale (punta `1742a8791`)

PR #772 (`claude/fix-abilita-divinita-dedizioni`), diff intero `origin/lavoro/migliorie-6...1742a8791`, produzione e test. Elenco chiuso: dopo questo giro si verificano solo le correzioni dei rilievi qui sotto.

## Esito

**0 alte, 0 medie, 2 basse (una preesistente), 1 cosmetica.**

Nessun rilievo nel codice di produzione toccato dalla PR. I 9 promotori nuovi e i loro casi diventano rossi con un guasto vero. Restano scoperti dai test solo i gradi di livello (`after`), che in produzione oggi funzionano.

## Rilievi

### B1 (bassa): nessun test vede i gradi di livello di Dual Studies (7°) e della seconda scelta di Lorekeeper Shisk (5°)

- **Dove:** `featSkillGrants.ts:262` (Dual Studies, `after: [[7, 'expert']]`) e `featSkillGrants.ts:271` (Lorekeeper Shisk, abilità Int/Sag, `after: [[5, 'expert']]`). La guardia nuova `promotes` (`concessioniCoppie.test.ts:88-91`) non legge `after`; il delegato lo dichiara.
- **Guasti, in una copia temporanea:**
  - tolto `after` a Dual Studies: 407/407 verdi in tutti i file di test della PR;
  - tolto `after` alla seconda scelta di Lorekeeper Shisk: 407/407 verdi;
  - tolto `after` alla Lore di Lorekeeper Shisk: rosso solo `dedizioniLoreFisse.test.ts:603`, che guarda solo Fishing Lore;
  - `afterRank` del cammino ignorato del tutto (`featSkillGrantWalk.ts:103`): rosso solo lo stesso test.
- **Produzione oggi è giusta** (sonda):
  - Evocatore con Dual Studies (Arcana): addestrato al 1° e al 6°, esperto al 7° e all'8°; la scelta dell'eidolon (Natura) non tocca il personaggio;
  - Guerriero Shisk con Lorekeeper Shisk (Fishing Lore, Medicina): addestrato e addestrato ai livelli 1-4, esperto ed esperto al 5°.
- **Correzione:** basta un caso per ciascuno (le due sonde sopra, con `expect`). In alternativa la guardia può leggere anche `after` e chiedere un caso per ogni concessione che lo ha.
- **Regola:** Dual Studies «At 7th level, you each become an expert in the chosen skills» (description JSON). Lorekeeper Shisk: «expert at 5th level», come da commento e JSON.

### B2 (bassa, preesistente): le caselle «addestrato, o esperto se lo eri già» offrono anche un'abilità che la scelta non alza

- **Dove:** `featSkillGrantWalk.ts:170`. Senza `untrainedFirst`, `options = listed` non filtra per grado, mentre `extraOptions` (riga 116) toglie le abilità che il passo non alzerebbe. Uguale sul ramo base (`origin/lavoro/migliorie-6`, riga 142): non è una regressione. Ora però tocca anche i promotori nuovi.
- **Scheda** (sonda): Guerriero 10° con Arcana maestro (addestrata + aumenti al 3° e al 7°) e Archetipo Libero, Dedizione presa al 10°:
  - Hedge Mage: Arcana fra le 4 voci; sceltala resta maestro;
  - Magaambyan Attendant: Arcana fra le 2 voci; sceltala resta maestro;
  - Pathfinder Agent: Arcana fra le 17 voci; sceltala resta maestro;
  - Jalmeri Heavenseeker (Acrobazia maestro, Occultismo addestrato): Acrobazia **non** offerta. Qui il filtro c'è perché passa da `untrainedFirst`.
  - Per lettura del codice, anche Oatia Skysage offre Occultismo (`optionRanks` esperto) a chi è già esperto o oltre.
- **Effetto:** il giocatore può spendere la scelta su un'abilità che non cambia. Nessun grado sbagliato.
- **Correzione:** filtrare anche qui con `rankValue(optionRank ?? stepRank, rank(o)) > rank(o)`, come fa `extraOptions`. Un valore già salvato viene rimesso in lista dalla casella, quindi le schede salvate non perdono la scelta.

### C1 (cosmetica): la guardia controlla che ogni promotore abbia il suo grado promesso, non che abbia un caso

- **Dove:** `concessioniCoppie.test.ts:193-199` (guardia) e `:211` (elenco `cases`).
  - La guardia confronta i promotori di `featSkillGrants.ts` con le chiavi di `PROMISED`.
  - Nessun controllo chiede però che ogni chiave di `PROMISED` compaia in `cases`. Oggi ci compaiono tutte e 15.
  - Un promotore futuro aggiunto a `PROMISED` senza caso passerebbe senza essere mai provato.
- **Correzione:** `expect(new Set(cases.map(c => c.feat))).toEqual(new Set(Object.keys(PROMISED)))`, o un controllo equivalente.

## Guasti veri: cosa prendono i test della PR

File: `concessioniCoppie`, `dedizioniAbilita`, `dedizioniGiaAddestrate`, `dedizioniLoreFisse`, `featChoiceDisplay`, `featSkillEffects`, `giaAddestratoPianoScheda`, `classDeitySkill`, `featPlanChoices.rankChoices`, `skillTrainingSorcererDedication.dom`. Senza guasti: 407/407.

| Guasto (copia temporanea, ora rimossa) | Esito |
|---|---|
| Alkenstar Agent, Hedge Mage, Magaambyan, Pathfinder Agent, Undead Slayer, Animal Actor (Lore): `upgrade` → `trained` | rossi i 2 test dei promotori |
| Jalmeri, Nantambu: `ifAllTrained.rank` → `trained` | rossi i 2 test dei promotori |
| Oatia: Occultismo `expert` → `trained` | rossi i 2 test dei promotori |
| cammino: `optionRanks` ignorato | rosso (caso Oatia) |
| cammino: `ifAllTrained` ignorato | 5 rossi (promotori, Edgewatch, Ghost Hunter, Tattooed Historian, Nantambu) |
| Nantambu senza `untrainedFirst` | 2 rossi |
| Pathfinder Agent: PFS Lore `upgrade` → `trained` | rosso |
| Animal Actor: Natura `upgrade` → `trained` | rosso |
| cammino: `after` ignorato, oppure tolto alla Lore di Shisk | 1 rosso (solo Fishing Lore) |
| Dual Studies senza `after`, seconda scelta di Shisk senza `after` | **verdi** → B1 |

I 14 casi nuovi del test dei promotori prendono quindi tutti un guasto vero. Le opzioni del menu ora controllate (`toContain(pick)`, prima del salvataggio) chiudono il buco del valore salvato rimesso in lista.

## Regole verificate

Description completa del JSON, per tutti i promotori nuovi:
- Alkenstar Agent: Underworld o Legal Lore, «if you were already trained, you become an expert instead»;
- Hedge Mage e Magaambyan Attendant: «expert … in which you were already trained»;
- Pathfinder Agent: abilità a scelta e PFS Lore, «trained … or expert»;
- Undead Slayer: due Lore;
- Animal Actor: Natura e una Lore animale, «if you were already trained in either»;
- Oatia Skysage: «either become trained in Astronomy Lore or an expert in Occultism»;
- Jalmeri e Nantambu: «trained in either; if already trained in both, an expert in one of them».

Il cammino fa quanto dicono. **Nantambu:**
- non è nei manuali .txt (Rival Academies e Mwangi Expanse lo citano solo come guardie della città);
- AoN, archetipo 106 (Pathfinder #170, *Spoken on the Song Wind*): stessa frase del JSON, «trained in Arcana or Occultism, or an expert in one of these skills if you are already trained in both»;
- dato curato (`untrainedFirst` + `ifAllTrained` esperto) corretto.

## Rilievi dei giri precedenti, ricontrollati sulla punta

- 772 C1: `whenAny` usa `before()`.
- 772 C2: il Damerino è in `dropRankChoices` (`errataSystem.ts:1657`) e in `character.ts:2497`.
- 772 C3: `SkillTrainingModal` usa `classOnly`.
- 772-b, 772-c e 772-d: chiusi nei giri successivi.
- 772-e: chiuso in 772-f.
- 772-g C1: contatori letti come differenze (`concessioniCoppie.test.ts:131,141-142`).

## Report del delegato (letto alla fine)

- Dichiara il limite di B1: «la guardia non legge i gradi di livello (after)». Non dice però che nessun altro test li copre per Dual Studies e per la seconda scelta di Shisk.
- Dichiara i gradi fissi senza casella fuori dalla guardia. È corretto: non aprono una casella, e i guasti sulla PFS Lore e su Natura di Animal Actor sono presi dai test di `dedizioniLoreFisse`.
- Nantambu verificato solo sul JSON: ora confermato su AoN.

## Non verificato

- Nessun controllo nel browser. Suite completa, `tsc -b`, lint e audit non lanciati (vanno nella CI). Ho eseguito solo i 10 file di test della PR, maxForks=2, uno alla volta.
- B2 su Oatia è dedotto dalla lettura del codice, senza sonda.

## Da ricontrollare nel browser

- Guerriero 10° con Arcana maestro, Archetipo Libero, Hedge Mage al 10°: nella casella della Dedizione c'è Arcana (B2).

ELENCO COMPLETO: 3
