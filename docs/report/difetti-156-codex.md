# Difetti del banco a 156 PG

## Esito

Corretti 1, 2, 3 e 7. Punto 6 già verde. Ramo `claude/codex-difetti-156`, primo lotto B1930–B1933 in `509309eb8`, ritocco 1 in `6f14ed5c3`, audit in `cc2a64212`. Ritocco 2 senza commit.

## Ritocco 2 · B1942

**Test visti rossi prima del fix.** `featOffers.companion.test.ts` nel piano senza carta. Ranger Wylderheart con Demon-Hunting Companion al 4°, Companion's Cry al 6° e Side by Side al 12°. Ranger con Apocalypse Rider Dedication al 12°, Side by Side al 14°. I talenti comparivano nel selettore ma il requisito «an animal companion» bloccava la conferma. PC pp. 159 e 162, Shining Kingdoms p. 146 «You gain a young animal companion», War of Immortals p. 95 «You gain an apocalypse mount». Riprodotto anche Chorus Companion al 12° senza carta con le due progressioni dedicate (Howl of the Wild p. 65).

**Censimento** delle descrizioni di 6.486 talenti e 882 privilegi di classe, incluse le concessioni per riferimento. Riconoscimento senza carta al livello della scelta, prima → dopo. `COMPANION_SOURCES` copre le quattro classi. Per le altre fonti ho verificato `companionStage` e l'elenco del validatore. Non esiste un registro unico che includa anche gli archetipi.

| Fonte | Riconosciuta | Motivo |
|---|---|---|
| Animal Companion (Druido) | Sì → sì | Compagno giovane |
| Animal Companion (Ranger) | Sì → sì | Compagno giovane che beneficia di Cacciare la Preda |
| Commander's Companion | Sì → sì | Compagno giovane, anche membro della squadra |
| Faithful Steed | Sì → sì | Compagno giovane come cavalcatura |
| Animal Order (privilegio) | Sì → sì | Concede Animal Companion del Druido |
| Beastmaster Dedication | Sì → sì | Compagno giovane, anche come secondo |
| Additional Companion | Sì → sì | Altro compagno giovane, salvo la variante di Undead Master |
| Cavalier Dedication | Sì → sì | Cavalcatura giovane |
| Drake Rider Dedication | Sì → sì | Compagno giovane con tratto drago |
| Unicorn Rider Dedication | Sì → sì | Unicorno giovane |
| Spirit Companion | Sì → sì | Concede un compagno o benedice quello esistente |
| Animal Trainer Dedication | Sì → sì | Animale addestrato, progressione propria |
| Mammoth Lord Dedication | Sì → sì | Megafauna, progressione propria |
| Demon-Hunting Companion | No → sì | Compagno giovane addestrato contro i demoni |
| Apocalypse Rider Dedication | No → sì | Concede una cavalcatura agile o feroce oppure trasforma quella esistente |
| Wylderheart Dedication, Dragon Grip, Rough Rider | No → no | Accesso a un talento o a una specie, oppure capacità di cavalcatura per un lupo già ottenuto |
| Mature, Incredible, Specialized e analoghi, Beast Lord Dedication, Nidalese Horselord Dedication, Undead Companion, Reincarnated Companion | No → no | Presuppongono un compagno o ne cambiano lo stadio, il tipo o le capacità |
| Bonded Animal, Pet, Corgi Mount, Bonded Companion | No → no | Animale legato, animale domestico o famiglio |
| Undead Master Dedication, Prototype Companion, Construct Innovation e altri costrutti | No → no | Compagno non morto o costrutto. Book of the Dead p. 41 applica al non morto solo i talenti aggiuntivi di Undead Master, fra cui Companion's Cry dal 6° |
| Captain, Swarmkeeper, Necrologist | No → no | Seguace, sciame od orda. Lo sciame da solo non dà un compagno animale |
| Blessed Swiftness, Blessing of the Devoted, Handler's Calling | No → no | Benefici per chi cavalca o interagisce con animali |

Altri lettori controllati: `getSlotFeats`, `getPrerequisiteCharacter`, `checkSlotFeatPrerequisites` e `isSlotFeatSelectable` per FeatBrowser. Il validatore usa lo stadio della carta quando presente e la progressione della fonte quando manca. Una carta residua non abilita da sola il requisito. Provate forme Foundry e slug, fonte futura, slot disattivato, Dedizione mancante e concessione da posto personalizzato. Il test di catalogo su Chorus usa anche il talento che concede l'animale, perché il solo avanzamento non lo concede.

## Ritocco 1 · Test visti rossi prima del fix

- **B1934** — `featOffers.companion.test.ts › Chorus Companion`. In entrambi i salvataggi la carta dava adulto e il selettore rifiutava. Ora il validatore usa lo stadio del singolo animale, con fonte e livello. Cavallo addestrato, elefante megafauna, Beastmaster, ID e slug. Resta distinto il talento richiesto da Incredible Companion. Howl of the Wild p. 65, «mature animal companion». Le due progressioni dedicate dicono «becoming a mature animal companion» e «becomes a mature animal companion».
- **B1935** — `barbarianFeatEffects.test.ts › in Ira i limiti di Des`. Con Des +5 al 16° la CA passava da 34 a 32. Ora `sheetStats` passa a `calculateACWithABP` il minimo tra i limiti di equipaggiamento, effetti, posizione e Pelle. La stampa usa anche la stessa Des. PC2 pp. 78–79, 118–119, 122, 126, «Dexterity modifier cap to your AC of +0» e «of +3». Solo la Montagna ha un limite tra le posizioni, +0/+1/+2 con i talenti. Provati abiti e nessuna armatura, limite preesistente +1, Des da −1 a +5, Gru. 62/62.
- **B1936** — `featOffers.companion.test.ts › Fell Rider`. Rifiuto con cavallo di Beastmaster e avvisi per cinque «an animal companion» (Heal Companion, Magic Hide, Companion’s Cry, Enlarge Companion, Side by Side del Ranger). Ora contano anche le fonti d’archetipo. Restano separati «Animal Companion», le alternative e i requisiti sul tipo. Ancestry Guide p. 35 e PC2 pp. 188–189, «You gain the service of a young animal companion». Tolto solo «an animal companion» dalla baseline. 104/104, audit dei prerequisiti 7/7.
- **B1937** — `druidGaps.test.ts › Hierophant's Power`. PC p. 135, «You gain an additional 10th-rank spell slot». Dopo due Guarire spesi e riapertura, 1/1 e una riga. Riutilizzato il rilevatore del Druido che conosce ID, slug migrato e variante storica. Ora 2/2 anche dopo 20→19→20.
- **B1938** — `gunslingerArchetype.test.ts › la fonte dell'impresa` e `investigatorMethodology.test.ts › Empirismo`. Fonte non risolvibile nella finestra del Pistolero e slug errato nei dati di Empirismo. Guns & Gears Remastered p. 127, «You gain the initial deed», PC2 pp. 104–107, «You gain the That's Odd investigator feat». L’impresa e la concessione effettiva funzionavano già.

- **B1939** — `dormantSlots.test.ts › ripristinare la prima preparazione`. Dopo 6→1 e ripristino del primo posto, al 6° risultavano 2 spesi invece di 3. Con soli posti 1 e 4 spesi, al 1° risultavano 2 invece di 1. In `parkSlotUses` bastano gli indici delle preparazioni quando una spesa esce dalla parte visibile o rientra. Provati riapertura e riposo.

### Slug senza apostrofo

Confronto dei letterali nel codice con gli slug dei talenti, 51 candidati. Corretti `hierophants-power` (mantenuta la compatibilità), `slingers-readiness`, `thats-odd`. Gli altri usano convenzioni diverse o hanno già un risolutore.

- Chiavi Foundry, icone, posture, effetti e tiri — `apparitions-enhancement`, `archers-aim`, `assume-earths-mantle`, `benefactors-wings`, `cats-luck`, `crowned-in-tempests-fury`, `deitys-protection`, `dragons-flight`, `dragons-rage-wings`, `duelists-edge`, `duos-aim`, `endure-deaths-touch`, `fortunes-favor`, `giants-stature`, `hunters-aim`, `jesters-gambol`, `jotuns-heart`, `lifes-blood`, `paragons-guard`, `scouts-speed`, `slayers-strike`, `snipers-aim`, `sprites-spark`, `titans-stature`, `vessels-form`, `winters-embrace`, `youre-next`.
- Forme già gestite — `culverts-collapse`, `dragons-rage-breath`, `eidolons-trample`, `guards-fury`, `revelations-focus`, `spirits-wrath`, `patrons-truth`, `syu-tak-nwas-deadly-hair`, `syu-tak-nwas-hexed-locks`, `syu-tak-nwas-skillful-tresses`, `wild-witchs-armaments`, `witchs-armaments`, `witchs-bottle`, `witchs-broom`, `witchs-charge`, `witchs-communion`, `witchs-hut`.
- Migrazioni Foundry escluse dal progetto — `butterflys-sting`, `mountains-stoutness`, `suns-fury`, `thaumaturges-investiture`.

## File e comportamento del primo lotto

Il validatore riconosce le varianti di classe dei talenti. Il ricalcolo applica il grado di difesa e conserva le spese. Il piano espone il terreno al livello del privilegio.

Altri lettori controllati: FeatBrowser e caselle di scelta passano dal validatore, carta e stampa del compagno da companionStage. CA condivisa da scheda, stampa e GM. WizardModal e RangerModal leggono i talenti. Il piano desktop e mobile e Talenti usano la stessa risposta. La stampa dei livelli elenca i privilegi per nome. Nessun nuovo campo di Character.

## Test visti rossi prima del fix del primo lotto

- **B1930** — `featOffers.companion.test.ts`, Mature al 6° e Stealthy al 14°, poi catalogo. Il selettore rifiutava il Ranger anche con Camouflage. Ora verifica le due versioni del talento e tiene separati gli altri requisiti, i livelli futuri e il costrutto. Player Core pp. 125–132, 156–162, «You gain the service of a young animal companion». Verificati 8 «Animal Companion» (Mature ×2, Instinctive Support, Side by Side, Stealthy, Masterful, Apex, Fell Rider), 3 «Mature Animal Companion» (Incredible ×2, Chorus per stadio), 5 «Incredible Companion» (Specialized ×2, Primal Howl, Specialized Spirit e Paragon, «Your construct companion becomes a paragon construct companion»). Tolte le ultime due frasi dalla baseline. Invariati i requisiti composti e «an animal companion».

- **B1931** — `barbarianFeatEffects.test.ts`, esperto al 6° e abiti. PC2 pp. 78–79 del TXT, «Your proficiency in unarmored defense increases to expert». CA 21 → 23 con Des +3. `featProficiencies` applica il grado senza creare una CD. `getAnimalSkinAc` include gli abiti da esploratore. Bonus e limite Des solo in Ira senza armatura. Verificati 5→6, maestro, rimozione, cuoio e cumulo. 53/53 su cinque file, inclusa Classe Doppia.

- **B1932** — `dormantSlots.test.ts`, quattro lanci del Mago di scuola. PC pp. 196–198, «You gain additional spells and spell slots from the curriculum». Alla riapertura il massimo base scartava una spesa. `spellcastingInitializer` ora verifica gli usi sul massimo salvato. Con il comando di SpellRow e PreparedSlotGroup, 6→1→riapertura→6 dà 0/4 anziché 1/4 disponibili. Riposo al 1° e risalita danno 4/4. 221/221 su otto file con seconda classe e Dedizioni.

- **Punto 6, nessun residuo giocabile riprodotto** — `spellSourcesResidui.test.ts` verde già prima (12/12). PC pp. 156–157, 198, 203, «You gain the advanced school spell for your arcane school» e «You gain your choice of one warden spell». Togli/Svuota, riserva piena o esaurita, aggiornamento e riapertura restituiscono l'elenco iniziale in ordine e il massimo iniziale. Energy Absorption e Gravity Weapon assenti da SpellsPanel, SpellRow e stampa. Nessun fix sui focalizzati.

- **B1933** — `levelSections.test.ts`, Giustiziere. War of Immortals p. 64, «either urban or natural terrain, chosen at the time the class feature is gained». Prima zero scelte, ora una al 5° in IT/EN. `featPlanChoices` salva `tracklessTerrain` in `choiceMap` della Dedizione. Provati cambio terreno, 5→4→riapertura→5, seconda classe, cambio di vantaggio a menu aperto.

## Comandi eseguiti

**Ritocco 2.** Vitest mirato con `--poolOptions.forks.maxForks=2 --no-cache`. Selettore e validatore 107/107. Prove per import e nomi dei casi su 116 file, 2.952 passate e 2 saltate in `druidSimpleFeats.featId.test.ts`. Stesse frasi riconosciute e stessa baseline, audit dei prerequisiti non ripetuto. TypeScript mirato sui due file, zero diagnostiche.

`check:delegato -- --base cc2a64212 --no-tsc --allow …` senza audit, 5 file, ESLint senza errori o nuovi avvisi, fixture QA e 2 file vicini verdi.

`ESITO: VERDE`

`test:guardie` verde in 464 s, una sola esecuzione con `--skip-audit`. Principale 106 file, 6.368 prove passate e 33 saltate. Isolati 3 file, 15/15.

**Ritocco 1.** Vitest mirato con due fork al massimo e senza cache. Prove degli slug con seconda classe, concessioni e stampa, 417 passate e 2 saltate. Ricerca per import e nomi in due gruppi da 145 file, tutti verdi. 6.623 prove passate, 5 saltate in `specialistsExtras.test.ts` e `druidSimpleFeats.featId.test.ts`. TypeScript mirato sui 14 file, zero diagnostiche.

`check:delegato -- --base 509309eb8 --no-tsc --allow …` senza audit, 18 file, ESLint senza errori o nuovi avvisi, fixture QA e 13 file vicini verdi.

`ESITO: VERDE`

`test:guardie` verde in 524 s, una sola esecuzione con `--skip-audit`. Principale 106 file, 6.368 prove passate e 33 saltate. Isolati 3 file, 15/15.

Altri lettori controllati: selettore e carta del compagno, scheda, difese per le spunte, anteprima armatura e stampa, classe secondaria, Dedizione e nomi delle fonti. Le righe di SpellRow e la stampa delle preparazioni leggono `expended`. Nessun campo salvato nuovo.

**Primo lotto.**

Vitest mirato con `--poolOptions.forks.maxForks=2 --no-cache`. Selettore e validatore 102/102, solo `prerequisites.audit.test.ts` 7/7. Ricerca per import e nomi, tre gruppi di 103, 105 e 105 file. Tutti i 313 file verdi, 7.389 prove passate, due saltate da `druidSimpleFeats.featId.test.ts` in assenza di ID distinto dallo slug.

`check:delegato -- --base 1c86e252a --no-tsc --allow …` senza audit, 20 file, ESLint senza errori o nuovi avvisi, parità IT/EN, fixture QA e 31 file vicini verdi. TypeScript mirato separato sui 16 file, zero diagnostiche.

`ESITO: VERDE`

`test:guardie` verde in 518 s, una sola esecuzione con `--skip-audit`. Principale 106 file, 6.368 prove passate e 33 saltate. Isolati 3 file, 15/15.

## Checklist

1. Rosso prima del fix sì, punto 6 già verde.
2. IT ed EN sì, menu e risposta.
3. Nessuno slug a schermo, verificati entrambi i terreni.
4. Slug e ID sì, anche dopo riapertura.
5. Livello sì, discesa e risalita.
6. Pannello situazionale n.a.
7. Inventario n.a.
8. Desktop e mobile condividono il piano, browser da verificare.
9. Cumulo sì, CA con Bracciali di Forza.
10. Esiti riportati dai comandi.
11. Regole e casi limite sopra.
12. Critica sì, aggiunta a `spellcastingInitializer.test.ts` la verifica rossa sull'import con 99 usi, ora limitati al massimo precedente.
13. Estensione ai requisiti omonimi elencata in B1930.
14. Prove per import e nomi, vedi comandi.
15. Lettori verificati sopra.
16. Collisioni sì, costrutto e copia della Dedizione.

## Da ricontrollare nel browser

A 1440 e 375 px, senza compilare Compagni, provare le tre scelte del Ranger riportate in B1942 e Chorus Companion al 12° con ciascuna delle due progressioni dedicate. Atteso pulsante di selezione abilitato. Spostare la fonte a un livello futuro e verificare che il requisito torni mancante.

A 1440 e 375 px, Dedizione del Pistolero, via del Cecchino e Slinger's Readiness al 6°. Nella finestra controllare il nome tradotto della fonte dell'impresa iniziale in IT ed EN. Nel selettore del Bardo al 12° controllare Chorus Companion con cavallo addestrato adulto e con megafauna adulta.

A 1440 e 375 px, `Q36-ranger-vindicator-L4.json`, Creazione → 5° → Viaggio Senza Tracce → Terreno. Scegliere Urbano e riaprire. Atteso Urbano, in EN Urban. Cambiare in Natural e tornare in IT, atteso Naturale.

## Non verificato

Nessun browser, suite completa, build, tsc -b o giro del banco. Nessun commit.

## Decisioni richieste

Nessuna.
