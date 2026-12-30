# Difetti del banco a 156 PG

## Esito

Corretti 1, 2, 3 e 7. Punto 6 già verde. Ramo `claude/codex-difetti-156`, base `1c86e252a`, senza commit.

## File e comportamento

Il validatore riconosce le varianti di classe dei talenti. Il ricalcolo applica il grado di difesa e conserva le spese. Il piano espone il terreno al livello del privilegio.

Altri lettori controllati: FeatBrowser e caselle di scelta passano dal validatore, carta e stampa del compagno da companionStage. CA condivisa da scheda, stampa e GM. WizardModal e RangerModal leggono i talenti. Il piano desktop e mobile e Talenti usano la stessa risposta. La stampa dei livelli elenca i privilegi per nome. Nessun nuovo campo di Character.

## Test visti rossi prima del fix

- **B1930** — `featOffers.companion.test.ts`, Mature al 6° e Stealthy al 14°, poi catalogo. Il selettore rifiutava il Ranger anche con Camouflage. Ora verifica le due versioni del talento e tiene separati gli altri requisiti, i livelli futuri e il costrutto. Player Core pp. 125–132, 156–162, «You gain the service of a young animal companion». Verificati 8 «Animal Companion» (Mature ×2, Instinctive Support, Side by Side, Stealthy, Masterful, Apex, Fell Rider), 3 «Mature Animal Companion» (Incredible ×2, Chorus per stadio), 5 «Incredible Companion» (Specialized ×2, Primal Howl, Specialized Spirit e Paragon, «Your construct companion becomes a paragon construct companion»). Tolte le ultime due frasi dalla baseline. Invariati i requisiti composti e «an animal companion».

- **B1931** — `barbarianFeatEffects.test.ts`, esperto al 6° e abiti. PC2 pp. 78–79 del TXT, «Your proficiency in unarmored defense increases to expert». CA 21 → 23 con Des +3. `featProficiencies` applica il grado senza creare una CD. `getAnimalSkinAc` include gli abiti da esploratore. Bonus e limite Des solo in Ira senza armatura. Verificati 5→6, maestro, rimozione, cuoio e cumulo. 53/53 su cinque file, inclusa Classe Doppia.

- **B1932** — `dormantSlots.test.ts`, quattro lanci del Mago di scuola. PC pp. 196–198, «You gain additional spells and spell slots from the curriculum». Alla riapertura il massimo base scartava una spesa. `spellcastingInitializer` ora verifica gli usi sul massimo salvato. Con il comando di SpellRow e PreparedSlotGroup, 6→1→riapertura→6 dà 0/4 anziché 1/4 disponibili. Riposo al 1° e risalita danno 4/4. 221/221 su otto file con seconda classe e Dedizioni.

- **Punto 6, nessun residuo giocabile riprodotto** — `spellSourcesResidui.test.ts` verde già prima (12/12). PC pp. 156–157, 198, 203, «You gain the advanced school spell for your arcane school» e «You gain your choice of one warden spell». Togli/Svuota, riserva piena o esaurita, aggiornamento e riapertura restituiscono l'elenco iniziale in ordine e il massimo iniziale. Energy Absorption e Gravity Weapon assenti da SpellsPanel, SpellRow e stampa. Nessun fix sui focalizzati.

- **B1933** — `levelSections.test.ts`, Giustiziere. War of Immortals p. 64, «either urban or natural terrain, chosen at the time the class feature is gained». Prima zero scelte, ora una al 5° in IT/EN. `featPlanChoices` salva `tracklessTerrain` in `choiceMap` della Dedizione. Provati cambio terreno, 5→4→riapertura→5, seconda classe, cambio di vantaggio a menu aperto.

## Comandi eseguiti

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

A 1440 e 375 px, `Q36-ranger-vindicator-L4.json`, Creazione → 5° → Viaggio Senza Tracce → Terreno. Scegliere Urbano e riaprire. Atteso Urbano, in EN Urban. Cambiare in Natural e tornare in IT, atteso Naturale.

## Non verificato

Nessun browser, suite completa, build, tsc -b o giro del banco. Nessun commit.

## Decisioni richieste

Nessuna.
