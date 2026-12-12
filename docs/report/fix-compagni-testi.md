# Compagni e testi, seguiti

## Esito

Fatto: tutti i punti del brief. Branch `claude/fix-compagni-testi`, da `origin/lavoro/migliorie-6` (fbed85bd0), PR in bozza verso `lavoro/migliorie-6`.

| Commit | Contenuto |
|---|---|
| `66f5b3334` | import inutilizzato in `WerecreatureArchetypeModal` |
| `8373e24ec` | tratti dei compagni personalizzati sulla carta e in stampa |
| `ef1bb3ded` | pulsante «Aggiungi famiglio o compagno» |
| `e0ca90701` | descrizioni dei potenziamenti del Campione |
| `010834f21` | «Velocità sul terreno», «leukodaemon» |
| `d4c941997` | «sé stesso», con regola di glossario |
| `1e57e21f6` | rune «Sacro» ed «Empio» |
| `d64af3d32` | otto paragrafi in più e una frase mancante nelle creature |

## File e comportamento

1. **Tratti dei compagni personalizzati** (`customPets.ts`, `petStats.ts`, `eidolonTemplates.ts`, `PetsPanel.tsx`, `printCompanions.ts`, `docs/MAPPA-APP.md` §2.14): quello che si scrive nel campo «Tratti» del Pacchetto personalizzato compare sulla carta e nella stampa di compagno animale, altro compagno, eidolon e famiglio specifico. Un tratto del gioco scritto in inglese o in italiano diventa lo stesso tratto (tradotto nella lingua della scheda); un testo che non è un tratto resta com'è. Nessun doppione con i tratti delle specializzazioni. Sono solo mostrati: non cambiano numeri.
2. **Descrizioni dei potenziamenti** (`ChampionModal.tsx`, `championBlessingSystem.ts`): sotto ogni potenziamento posseduto c'è la sua descrizione, IT ed EN. Nelle stesse descrizioni: nomi delle rune come nel catalogo; aggiunti «cambiare runa non ripristina le capacità a uso limitato» (Armamento Radiante e Paragone) e lo «Speciale» di Scudo del Giudizio, presenti nel JSON e assenti dal testo.
3. **Pulsante** (`it.ts`, `en.ts`, `testoIt.percorsi.ts`, `scripts/qa/helpers-8.7.0.mjs`): «Aggiungi famiglio o compagno» / «Add familiar or companion».
4. **Testi**:
   - Land Speed → «Velocità sul terreno» (incantesimi, oggetti, talenti, azioni, privilegi, eidolon, eredità, `it.ts`, `translations.ts`, `icons/names.ts`, testi di creature);
   - «leucodaemon» → «leukodaemon» (tre punti);
   - «se stesso/a/i/e» → «sé …» in tutti i testi dove è il pronome; resta senza accento il verbo («come se stessi usando»);
   - «runa sacra/empia» → runa «Sacro»/«Empio» in creature, Arma Castigatrice, Curare Condizione, Forgiatura Mentale Runica Avanzata e nella runa stessa;
   - glossario: due righe nuove (Land Speed, Sé stesso); `glossario-vietati.json`: regole `velocita-sul-terreno` e `se-stesso-accento`.
5. **Import**: tolto `capitalizeFirst`.
6. **Creature** (vedi sotto): otto sciami di vermi senza il paragrafo in più, `metal-scamp` con la frase che mancava; guardia nuova in `creatureDescriptionsShared.test.ts`.

## Campione delle descrizioni non allineabili

Metodo: 20 voci a passo fisso (una ogni 11) dalle 219 non allineabili, lette frase per frase contro l'inglese.

- 19 complete: il numero di frasi differisce per titoli di paragrafo staccati col punto, frasi unite con i due punti o virgolette.
- 1 difettosa (`ice-worm-swarm`): un paragrafo che l'inglese non ha.

Il difetto si vede anche dalla lunghezza, quindi ho controllato così tutte le 3850 voci tradotte: nelle descrizioni di almeno 400 caratteri erano fuori soglia (italiano oltre 1,4 o sotto 0,75 volte l'inglese) **9 voci**, tutte corrette:

- `n3b-01`: sciami di vermi del ghiaccio, della lava, mangiamagie, necrali; `n3b-02`: le quattro imperatrici corrispondenti (il paragrafo «L'umile verme trivellatore…», che l'originale ha solo per il verme base);
- `n4b-04/metal-scamp`: mancava la prima frase della famiglia.

**Stima**: paragrafi interi in più o mancanti nelle descrizioni lunghe: zero rimasti oltre soglia. Una singola frase mancante in una descrizione lunga non si vede dalla lunghezza: nel campione ce n'erano 0 su 20, il che (20 voci) esclude solo frequenze sopra il 15% circa. Dopo le correzioni le non allineabili sono 211.

## Decisioni

- Tratti mostrati per tutti e quattro i tipi (il brief diceva «compagno personalizzato»).
- Pulsante con etichetta unica: si preme prima di scegliere il tipo. «Aggiungi» di conferma invariato.
- «Velocità sul terreno»: il glossario non aveva la voce; è la forma più usata.
- «sé stesso» con l'accento: la forma più usata (circa 320 contro 135), e «Armonizzare Sé Stessi» era già approvato così.
- «leukodaemon»: come nella tabella dei nomi delle creature.
- La regola `se-stesso-accento` non segnala «come se stessi/stesse» né «se stessi» seguito da un gerundio (verbo); non vede quindi un riflessivo scritto in quei contesti.

## Comandi eseguiti (con risultato)

- `npm run generate:pf2e-data`: ok.
- File pertinenti in un solo giro (`src/i18n`, `src/data/i18n`, compagni, Campione, velocità e impulsi, `creatureDescriptionsShared`, `creatureSentences`…), `maxForks=2`: 102 file, 1610 test verdi.
- `npx vitest run --config vitest.audit.config.ts src/audit/testoIt.audit.test.ts`: 10 verdi, 3 saltati (solo nel giro completo); comprende «i percorsi del campione si ripetono ancora», quindi la riga di `testoIt.percorsi.ts` cambiata a mano è valida (il file normalmente si rigenera, non si scrive).
- `creatureDescriptions.orphans` (config isolata): 2 verdi.
- `bestiaryTexts.orphans`, `summonTexts.orphans`, `monsterRowsItScan` (config isolata, dopo il merge della base): 3 file, 10 test verdi.
- `eslint` sui 25 file TS toccati: pulito.
- Unito `origin/lavoro/migliorie-6` (un commit, solo CI) con `git merge`: `1ad0e1120`.
- Seconda unione, con la #730 (`acf45d8a9`), due conflitti risolti tenendo entrambi i lati: import di `printCompanions.ts`; testo del talento Animale Domestico in `feats.it.json` («Velocità sul terreno» di questo ramo, «visione crepuscolare» della #730). Dopo: stampa, compagni, Campione, glossario e traduzioni 81 file, 1103 test verdi; rune e armature 38 file, 494 verdi; `testoIt` 10 verdi, 3 saltati; `eslint` su `printCompanions.ts` pulito.
- grep sui riflessivi convertiti seguiti da un verbo («come sé stess…», gerundio, «per»): solo usi riflessivi.
- `npx vite-node scripts/allinea-creature-lot.mjs -- --verifica`: 0 conflitti.
- test:guardie: non eseguita (vietata dal brief: la CI la lancia il coordinatore). Neanche `check:delegato`, `tsc -b`, build.

## Checklist

1. Test rosso prima del fix: sì, con due eccezioni: la regola `velocita-sul-terreno`, scritta insieme al suo test; la guardia sulla lunghezza, vista rossa solo con uno script sui dati di HEAD.
2. Stringhe in entrambe le lingue: sì (`pets.add`, descrizioni dei potenziamenti, tratti).
3. Nomi inglesi nell'interfaccia italiana: no; un tratto inventato resta come l'utente l'ha scritto; nessuna unità nuova.
4. Slug e `_id`: n.a., nessun rilevatore di talento nuovo (`enhancements` usa quelli di prima).
5. Livello: n.a. per i testi; i potenziamenti compaiono come prima, col talento posseduto.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati: sì, i tratti si leggono dal pacchetto a ogni disegno (`cardTraits`), non si scrivono sul compagno.
8. Desktop e mobile: sì, il telefono usa lo stesso `PetsPanel` (`DesktopCharacterLayout` lo passa a `MobileCharacterSheet`) e la stessa finestra del Campione; nessun CSS toccato, non provato nel browser.
9. Doppia applicazione: sì, tratto scritto e tratto di specializzazione compaiono una volta (test).
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: descrizioni confrontate con la `description` JSON dei talenti del Campione (es. Armamento Radiante: «Changing the rune doesn't restore abilities that can be used only a limited number of times»); non confrontate col .txt né coi numeri di pagina.
12. Advisor: sì (vedi sotto).
13. Estensione ad altri oggetti: tratti → 4 tipi di compagno (compagno animale sì, altro sì, eidolon sì, famiglio sì); testi → tutte le occorrenze trovate con grep in `src/`.
14. Test di tutta l'area: sì, vedi Comandi.
15. Tutte le strade dello stesso dato: tratti → carta e stampa; descrizioni → solo finestra del Campione; testi → catalogo, `translations.ts`, `it.ts`, testi di creature.
16. Collisioni e doppioni: tratti deduplicati; nessuna chiave nuova.

Altri lettori controllati: stampa dei compagni (`printCompanions.ts`), `ClassCompanionPanel` (cavalcatura dell'apocalisse, non personalizzabile).

## Test visti rossi prima del fix

- `PetsPanel.customTraits.test.tsx` › tratti dei compagni personalizzati (5 su 6; il sesto è il caso negativo)
- `PetsPanel.addLabel.test.tsx` › 2 su 2
- `ChampionModal.enhancements.dom.test.tsx` › 5 su 5
- `glossarioVietati.test.ts` › il riflessivo si scrive «sé stesso»…
- `creatureDescriptionsShared.test.ts` › nelle descrizioni lunghe non c'è un paragrafo in più…: la stessa condizione sui dati di HEAD prima della correzione dava 9 voci (script di prova, non il test).

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser

A 1440 e 375, in italiano e in inglese.

1. Home → «Pacchetto personalizzato» → «Compagni» → «Compagni animali» → «Nuovo»: nome `Fern Hound`, Tratti `Plant, Bestia, Servitore di Nethys`, «Salva». Importa `C-ranger-compagno-custom.json` → scheda dei compagni → «+ Aggiungi famiglio o compagno» → Compagno animale → Fern Hound. Atteso: «Tratti: Pianta, Bestia, Servitore di Nethys» (EN «Traits: Plant, Beast, Servitore di Nethys»).
2. Qualunque scheda → compagni: il pulsante dice «+ Aggiungi famiglio o compagno» (EN «+ Add familiar or companion»).
3. Importa `O3S2-campione-armamento-L5.json` → livello 10 → talento di classe «Armamento Radiante» → pulsante «Campione» → «Benedizioni» → «Potenziamenti»: sotto «Armamento Radiante» il testo che inizia «Aggiungi le rune Astrale e Brillante alla lista» e finisce «solo un numero limitato di volte.».
4. Sfoglia → talento «Curare Condizione»: «con la runa *Empio*»; oggetto «Empio»: «Una runa *Empio* infonde potere infernale».
5. Area GM → sfoglia le creature → «Sciame di Vermi di Ghiaccio» → scheda della creatura, descrizione: non contiene «L'umile verme trivellatore» e finisce «a tutto ciò che toccano.».

## Non verificato

- Niente browser (il brief lo ammette solo per riprodurre un layout).
- `tsc -b`, build e suite completa: in CI.
- Le voci delle creature sotto i 400 caratteri e le singole frasi mancanti (vedi stima).
- I nomi composti delle armi nei testi (es. «spada corta … sacra vitalizzante») restano con gli aggettivi: non sono «runa sacra».

## Advisor

Due consultazioni. Dopo l'orientamento: ordine dei punti, deduplica dei tratti, confronto dei testi col JSON, niente sostituzione cieca su «se stesso», modo di scegliere il campione. A lavoro finito: controllo dei riflessivi convertiti senza contesto, riga 8 sul telefono, unione della base, test isolati sugli altri testi, nome del talento e precisazioni nelle righe 1 e 5 delle ricette.

## Visto di passaggio

- «ali gossamer» (`n4a-02`, draghi della gioia) e «ali di gossamer» (`n2a-03`, libellule giganti): corretti in «ali diafane» in un commit a parte, su richiesta del coordinatore. In `n5c-02` la frase era già in italiano («filamenti di ragnatela impalpabili»); «Gossamer» in `n4a-02` come nome di una vetta di Chenlun resta.

Lezione nuova: nessuna.

Candidato hook: `vitest --config vitest.isolated.config.ts … --poolOptions.forks.maxForks=2` senza `minForks=1` (RangeError, nessun test; lezione già in `test-tipi-lint.md`) → aggiungere `--poolOptions.forks.minForks=1` o rifiutare il comando.
