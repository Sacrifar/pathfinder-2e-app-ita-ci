# Revisione PR #698 — `claude/fix-innati-forme` (dc560f420)

## Ricontrollo del delta (1bc16c4cc): **approvabile, 0 alte, 0 medie, 0 basse**

Un commit, 5 file (`innateSpellSources.ts`, `innateSpellSourcesFeats.ts`, `featPlanChoices.ts`, `innateSpellFeatsCoverage.test.ts`, report del delegato). `git merge-tree` con `origin/lavoro/migliorie-6` attuale: pulito.

### B1: risolto
- La voce ora usa `steps([12, 6], [14, 7], [16, 8], [18, 9], [20, 10])`, cioè metà del livello per difetto, minimo 6: al 12° e al 13° rango 6, al 14° rango 7, fino al 20° rango 10.
- Il commento cita «Rounding» del Player Core, e un test nuovo copre 12, 13, 14, 15, 19 e 20.

### B2: risolto
- Merge with the Source ha `traditionChoice: ['divine', 'primal']`, `spellsFollowTradition` e `traditionFromFeat` di Speaker in Training. Questo `traditionFromFeat` è ora una costante condivisa con Speaker's Defense, quindi le due voci leggono la scelta allo stesso modo.
- **Divine:** Angel, Daemon, Demon, Devil Form. Daemon, Demon e Devil sono anche arcane, ma non c'entra. **Primal:** Elemental (anche arcane) e Plant Form. Le liste coincidono con la description e con il filtro di Foundry (tradizioni lette dai JSON dei 6 incantesimi).
- **Con Speaker in Training** la tradizione arriva da `ctx.autoTradition` e non viene chiesta. **Senza** si chiede, come per Speaker's Defense.
- Una forma dell'altra tradizione resta salvata ma non dà nulla (`isPickOnTradition`), come prescrive la regola del builder.
- `traditionBySpell` è stato tolto: non lo usava più nessuno (grep).

### Aggiunta 1: la forma salvata prima resta e dice la tradizione
- **Codice.** In `resolveSourceTradition` c'è un ramo nuovo, attivo solo con `spellsFollowTradition` e `traditionFromFeat` insieme: oggi solo Merge with the Source. Entra in gioco quando non c'è né la tradizione salvata né la tradizione del talento, e la deduce dalla forma già scelta (`id` o slug). Prende la prima opzione che compare fra le tradizioni dell'incantesimo: Elemental → primal, le forme immonde → divine (l'ordine delle opzioni fa vincere divine su arcane), Plant → primal.
- **Precedenza.** Una tradizione scelta dopo vince sulla forma: il test lo verifica scegliendo divine, e la Forma Elementale smette di dare la riga.
- **Coerenza Piano–ricalcolo.** `featPlanChoices` passa la stessa scelta salvata (`choiceMap.spell ?? choices[0]`): Piano e ricalcolo deducono la stessa tradizione. Senza questo ramo, una scheda vecchia con Forma Elementale perderebbe la riga, perché la tradizione di ripiego è la prima opzione, divine. L'aggiunta quindi serve, ed è il comportamento giusto.
- **Effetto collaterale, voluto e non un rilievo.** Su quella scheda vecchia il riquadro della tradizione resta vuoto (`value: ''`), quindi conta come scelta da fare, mentre la riga innata e le opzioni del riquadro della forma sono già primal. È corretto: senza Speaker in Training la regola fa scegliere la tradizione al giocatore, che qui non l'ha mai scelta. Il caso è raro (eredità Budding Speaker senza Speaker in Training, con una scelta fatta prima di questa PR).

### Aggiunta 2: i test adeguati sono giustificati
Tutti e quattro i cambi seguono dal requisito nuovo (B2). Nessuno toglie copertura:
1. **`Merge with the Source … scelta salvata come slug`.** Ora si fa con Speaker in Training (greenspeaker o faithspeaker), perché senza c'è la domanda sulla tradizione. Il filtro per nome serve solo a escludere la riga di Bless / Fleet Step data da Speaker in Training. Il caso «slug senza Speaker» resta coperto dal test nuovo «senza Speaker in Training la forma già salvata resta».
2. **`la scelta fatta nel Piano prende il posto di quella vecchia`.** La scelta nuova passa da Angel Form a Plant Form: con Forma Elementale salvata la tradizione dedotta è primal, quindi Angel Form non è più fra le opzioni. Il test controlla ancora la sostituzione.
3. **`la scelta salvata come slug risulta già fatta`.** I riquadri ora sono due, la tradizione vuota e poi la forma: il test controlla ancora che lo slug salvato diventi l'`_id` di Forma Elementale.
4. **Coerenza delle tradizioni.** Si toglie la condizione su `traditionBySpell`, che non esiste più. Merge ha `traditionChoice`, quindi resta escluso come prima.

Test nuovi: Faithspeaker con 4 forme e Greenspeaker con 2, entrambi senza la domanda sulla tradizione; forma dell'altro Speaker che non dà nulla; tradizione chiesta e filtro senza Speaker in Training; Mortal Herald.

### Da ricontrollare nel browser (delta)
- Ricetta 3: Faithspeaker con 4 forme e Greenspeaker con 2, senza il riquadro della tradizione; senza Speaker in Training il riquadro compare.
- Ricetta 3b: Mortal Herald al 13° con Guarigione (6), al 14° con (7).

### Comandi (delta)
- `git fetch`, `git log` e `git diff dc560f420..1bc16c4cc`.
- `git show` di `innateSpellSources.ts` (`resolveSourceTradition`, `getInnateSpellsFromSource`, `isPickOnTradition`), di `featPlanChoices.ts` e di `levelSections.ts`.
- Tradizioni dei 6 incantesimi dai JSON.
- `git merge-tree` con la base.
- Nessun test lanciato.

---

Merge-base 01d2d02e1. `git merge-tree` con `origin/lavoro/migliorie-6` attuale: pulito. Con la #697 (`fix-oggetti-forme`, non ancora unita) e la #699 (`fix-blasonare-scudo`): nessun conflitto. 14 file.

## Verdetto
**Da correggere: 0 alte, 0 medie, 2 basse (B1, B2).** Il resto è in ordine: le altre 92 concessioni, `getInnateRowSpell`, i due test cambiati, le chiavi e i testi.

## Rilievi

### Alti
Nessuno.

### Medi
Nessuno.

### Bassi
**B1 — Mortal Herald Dedication: rango arrotondato per eccesso invece che per difetto.**
- **Description.** «cast Heal as a 6th-rank innate divine spell … This spell is automatically heightened to a rank equal to half your level». Non dice come arrotondare.
- **Regola.** Player Core, «Rounding»: «Always round down unless otherwise specified».
- **Il codice.** La voce usa `HALF_LEVEL`, che è `Math.ceil` (metà del livello per eccesso): al 13° la riga dà Guarigione di 7° invece di 6°, al 15° di 8° invece di 7°, e così via a ogni livello dispari.
- **Correzione.** Una scaletta per difetto, minimo 6: `steps([12, 6], [14, 7], [16, 8], [18, 9], [20, 10])`.
- **Gli altri usi di `HALF_LEVEL` sono giusti:** Stone Guardian, Unseen Passage, Empathic Calm, Avenging Runelord ed Expanded Runelord Magic dicono «rounded up». Secret Page di Greater Magical Edification segue il rango dei trucchetti, cioè metà del livello per eccesso.

**B2 — Merge with the Source offre tutte e sei le forme a ogni Speaker.**
- **Description.** Un Faithspeaker sceglie fra Angel, Daemon, Demon e Devil Form (divine); un Greenspeaker fra Elemental e Plant Form (primal).
- **Foundry.** Il ChoiceSet filtra già per Speaker (`centaur-speaker:faithspeaker` / `greenspeaker`).
- **Il codice.** La voce `pick(...)` mette le sei opzioni nel Piano. La ricetta 3 del report del delegato lo conferma: «6 opzioni». Un Faithspeaker può quindi prendere Forma Elementale, cosa che la regola non permette.
- **Correzione.** La PR ha già il meccanismo per seguire la scelta di Speaker in Training: è `traditionFromFeat` di Speaker's Defense.
  - Usarlo per leggere lo Speaker e filtrare `spellIds` per tradizione: divine = le quattro forme immonde e angeliche, primal = Elemental e Plant.
  - Senza Speaker in Training (eredità Budding Speaker) va chiesta la tradizione, come per Speaker's Defense.
  - Serve un test per un Faithspeaker e uno per un Greenspeaker.

## Controllato

### Concessioni e description
Ho letto i testi intorno a «innate» per **tutti i 94 talenti**. Le voci con una scelta, cioè ChoiceSet, `pick`, `asked`, varianti e selezioni multiple, le ho viste tutte. Coincidono con la description:
- **Forme:** Form of the Sea, Stone Form e Storm Form (7°, primevo, 1/giorno); Form of the Beloved Mother (5°, occulto); Shape of the Dragon e Shape of the Cloud Dragon (7°, poi 8° al 16° e 9° al 18°); Phoenix's Flight (Monstrosity Form, occulto); Skeletal Transformation (3°-5°: la riga ne mostra 5, limite dichiarato).
- **Ranghi a scaletta:**
  - Dragon Prince: Dragon Breath ha rango base 3 (JSON), poi un rango in più al 12°, 15° e 18°;
  - Gift of the Moon: 5°, poi 6° al 15° e 10° al 20°, come dice il testo;
  - Glass Skin: 6° al 18°;
  - Entities From Afar: 6°, 7° e 8° al 16°, 18° e 20°;
  - Fey Life: 8° al 18° e 9° al 20°;
  - Shadow Power: un rango sotto gli incantesimi di focalizzazione;
  - Lorefinder: 5° al 14°;
  - Colugo's Traversal: 3° al 9°;
  - Primal Proportions: 4° al 12°.
- **Frequenze:**
  - due volte a settimana: Ascendant Blood, Azaersi's Roads, Jotun's Transposition, Pierce the Light;
  - tre volte al giorno: Font of Life or Death;
  - due volte al giorno: Catrina's Presence, Heal di Celestial Rebirth, Ingrandire di 2° di Unfettered Growth;
  - «ogni 10 minuti» = una volta all'ora: Primal Proportions, Azarketi Purification. `once-per-hour` vale 24 usi al giorno, quindi al tavolo non blocca.
- **Tradizioni:**
  - a scelta: Inner Fire e Springsoul (primevo o arcano), No Hands No Problem (arcano o occulto), Time Mage (le quattro), Dracomancer;
  - dal drago: Ascendant Blood (Draconic Exemplar);
  - dallo Speaker: Speaker's Defense (con `traditionFromFeat`);
  - Nodal Regeneration non la dice: primevo, dichiarato.
- **Caratteristica di lancio:** Saggezza per Soul Warden, Dream Magic e Accursed Magic, Intelligenza per Entities From Afar. Lo dicono i testi.
- **Più incantesimi e minimi di livello:** Accursed Magic (Seal Fate al 10°, Inevitable Disaster al 12°), Sound Mirror, Magical Adaptation, Fade Presence, Celestial Rebirth (Raise Dead di 10° col costo in Punto Mitico non contato, dichiarato).
- **Fey Influence e Fey Ascension:** la scelta di Fey Influence è salvata come JSON. Gli slug di Fey Ascension sono risolti dal ramo `isPlayerPick`, perché `spells` è una funzione.

### Chiavi `_id` e slug (AGENTS.md)
- Chiave e `id` sono l'`_id` Foundry del talento, con lo slug nel commento, come `innateSpellSources.ts`. `resolveInnateSourceKey` risolve gli slug. Gli `spellId` sono `_id`, salvo `FEY_ASCENSION`, che usa slug risolti a runtime.
- **Collisioni.** Nessuna chiave dei 94 talenti compare negli altri registri innati, di devozione o di concessione (grep sugli `_id`).
  - Per gli slug: `time-mage-dedication` in `devotionSpellSources.ts` è il suo incantesimo di focalizzazione (Delay Consequence), non Time Sense.
  - `shape-of-the-dragon` e `shape-of-the-cloud-dragon` in `dragonDisciple.ts` servono solo da riepilogo del modale: nessuna riga innata doppia.
- Le scelte salvate dalla vecchia domanda generica (slug, chiavi `<feat>_<flag>_<index>`) restano valide. Lo fanno `getSavedSelection` e la conversione da slug a `_id` in `featSkillEffects.ts` e `featPlanChoices.ts`. Arcane Tattoos e Dragon Spit non creano più due righe.

### `getInnateRowSpell`
- **Innati da oggetto invariati.** Il rango è `row.heightenedRank`, e la copia potenziata si fa se il rango supera quello base, come prima. L'unica differenza è un incantesimo di focalizzazione da oggetto al suo rango base: ora riceve la copia allo stesso rango, quindi gli stessi numeri, e il dettaglio non lo potenzia più col livello.
- **Nessun doppio potenziamento.** `getHeightenedDisplay(base, rank)` parte sempre dalla base, con un rango assoluto. Con un rango esplicito `getDisplayedSpellDamage` legge `spell.damage` della copia senza potenziarla di nuovo. La finestra dei dadi riceve lo stesso `damageRank` (prova: `innateRowRank.test.ts`, 8 casi che erano rossi).
- **I trucchetti** continuano a seguire il livello.

### I due test cambiati: giustificati
- **`innateSpellStats.test.ts`.** Player Core, Innate Spells: «You can't heighten innate spells, but some abilities that grant innate spells might give you the spell at a higher rank than its base rank or change the rank at which you cast the spell».
  - Un focus innato con un rango dato dalla fonte (Dragon Prince) deve usare quello.
  - Senza un rango della fonte segue ancora il livello: la riga del test lo copre.
- **`spellSources.test.ts`.** Player Core: «When you gain an innate spell, you become trained … At 12th level, these proficiencies increase to expert». Time Mage dà davvero un innato (Time Sense), quindi esperto al 12° è corretto.

### Doppioni con il repertorio
Uno stesso incantesimo da due fonti, per esempio Dragon Breath dalla stirpe del Sorcerer e da Dragon Prince, resta su due righe di fonte diversa, come per gli altri innati. Due talenti innati con lo stesso incantesimo (Stone Form + Storm Form) diventano una riga: comportamento preesistente di `processInnateSpells`, dichiarato.

### Testi IT/EN
- `featChoice.innateVariant` / `enlargeRank2` / `enlargeRank4` sono in entrambi i dizionari. «Ingrandire» è il nome del catalogo, con «di 2° rango» come le altre chiavi.
- Le voci del registro tengono i nomi inglesi: i nomi italiani vengono dal catalogo, come negli altri file `innateSpellSources*`.

## Note (nessun rilievo)
- **Limiti dichiarati.** Elemento o forma ammessa (Stone Form, Storm Form, Form of the Sea, Beloved Mother, Cloud Dragon, Phoenix's Flight) e ranghi offerti dalla linguetta Forma oltre quello dell'innato sono passati alla sessione S.
- **Esempio dalla #697.** Dopo l'unione della #697 i limiti di forma potrebbero riusare `ItemFormLimit`: solo un suggerimento per S.

## Da ricontrollare nel browser
- Le 11 ricette del report del delegato, a 1440 e 375, in IT e in EN.
- Dopo B1: Mortal Herald al 13° deve mostrare Guarigione (6).
- Dopo B2: un Faithspeaker vede quattro forme, un Greenspeaker due.

## Comandi eseguiti
- `git fetch`, `git merge-base`, `git diff --stat` e lettura completa del diff del codice (533 righe) e del report del delegato.
- `git merge-tree` con la base, con la #697 e con la #699.
- `git show` delle description dei 94 talenti. Testo completo per Mortal Herald, Dragon Prince, Gift of the Moon, Glass Skin, Entities From Afar, Celestial Rebirth, Soul Warden, Dream Magic, Runelord e Merge with the Source.
- Regole Foundry di Merge with the Source e JSON di Dragon Breath.
- Player Core: Rounding, Innate Spells.
- `git grep` delle chiavi e degli slug negli altri registri, di `once-per-hour` e di `hasShapeOfTheDragon`.
- Nessun test lanciato.
