# Fix dei fuori lista bassi del QA n245

Branch `claude/fix-qa-n245` da `origin/lavoro/migliorie-6` (2017b25ff).

## 1. «Furia Alle Strette» → «Furia alle Strette», e gli altri nomi con la stessa maiuscola
La regola generale del glossario (`docs/GLOSSARIO-IT.md`, «Maiuscole») vuole articoli e preposizioni minuscoli nei nomi. **Misura:** ho cercato tutte le preposizioni articolate maiuscole a metà nome nei nomi italiani. Fonti: le mappe di `translations.ts` e le sezioni `names` dei `*.it.json`, poi le stesse forme nel resto di `src`. Il caso non era solo dei rattoidi.

| Inglese | Prima | Ora | File |
|---|---|---|---|
| Cornered Fury | Furia Alle Strette | **Furia alle Strette** | `translations.ts` |
| Cloudborne Haven (incantesimo) | Rifugio Nelle Nuvole | **Rifugio nelle Nuvole** | `translations.ts` |
| Tumble Behind (Swashbuckler) | Capriola Alle Spalle (Spadaccino) | **Capriola alle Spalle (Spadaccino)** | `feats.it.json` e l'etichetta del pannello in `strikeActionTicks.ts`; ora come la versione del Ladro, «Capriola alle Spalle (Ladro)» |
| Lost in the Crowd | Perso Nella Folla | **Perso nella Folla** | `feats.it.json` |
| We're on the List | Siamo Nella Lista | **Siamo nella Lista** | `feats.it.json` |
| It Was Me All Along! | Ero Io Fin Dall'Inizio! | **Ero Io Fin dall'Inizio!** | `feats.it.json` |
| Drifting Toxin (capacità di creatura) | Tossina Alla Deriva | **Tossina alla Deriva** | `creatures-bestiary-texts/lotto-1.it.json` |

Stessa forma nei testi:
- Nella descrizione di Lightspeed Assault (`feats.it.json`), 5 volte «Assalto Alla Velocità della Luce» → «Assalto **alla** Velocità della Luce», come il nome del talento.
- Titolo della divinità (`deities/080-159.it.json`): «L'Oscurità Alle Tue Spalle» → «L'Oscurità **alle** Tue Spalle».
- Un oggetto di `equipment.it.json` (`pzUHY3C7JfmUgjuO`) diceva «il retaggio goblin Dalla Coda». Il retaggio Tailed Goblin è «Goblin Codato» (`translations.ts`), quindi ora dice «il retaggio **Goblin Codato**».

**Guardia nuova:** `src/i18n/preposizioniNomiIt.test.ts`, aggiunta a `test:guardie`.
- **Cosa controlla:** nei nomi di `translations.ts` e nelle sezioni `names` dei `*.it.json`, nessuna preposizione articolata maiuscola a metà nome: Al/Alla/Alle…, Dal…, Del…, Nel…, Sul…, e le forme elise All'/Dall'/Dell'/Nell'/Sull'.
- **Cosa lascia fuori:**
  - la preposizione in testa al nome, maiuscola per regola («Nel Fulmine, la Vita», «Sui Carboni Ardenti»);
  - «Dei», che può essere il plurale di dio;
  - le descrizioni, dove una maiuscola dopo un'etichetta («Effetto Dalla superficie…») è l'inizio di una frase.
- **Prove:** frasi di prova giuste e sbagliate nel test.
- **Nota:** l'etichetta di `strikeActionTicks.ts` e il titolo della divinità non sono «nomi» per la guardia; li ho corretti a mano.

Le preposizioni semplici maiuscole a metà nome (Di, Da, In, Con, Su, Per…) nelle mappe di `translations.ts`: un solo caso, «Per Talmandor! Per la Libertà!», che è un grido e va bene così.

## 2. Titano: «Plated Fist» = «Pugno Corazzato»
- Voce `"Plated Fist": "Pugno Corazzato"` nella tabella `strikes` di `creatures-summon.json`, letta da `strikeNameIt`: vale per ogni creatura con quel Colpo, nell'Archivio, nelle evocazioni e nelle forme. Oggi lo usa solo il Juggernaut (Titano, `pathfinder-npc-core`).
- **Da sapere:** la tabella ha già «Armored Fist» = «Pugno Corazzato». I due nomi inglesi hanno la stessa resa italiana. Nessuna creatura ha tutti e due, quindi a schermo non si confondono. Se servono distinti, l'alternativa è «Pugno Placcato».
- Voce aggiunta in `docs/GLOSSARIO-IT.md`.
- Test in `summonLocalization.test.ts`: `strikeNameIt('Plated Fist')` e lo stat block vero del Titano.

## 3. Zovi: «Raffica Vorticante» → «Raffica Stridente»
**Discordanza della fonte:** il testo inglese di Battle-Grapple Innovation (Foundry, Shades of Blood libro 3) nomina «Magitech Propulsion and Whirling Flurry». Zovi però non ha nessuna capacità Whirling Flurry: la sua capacità è **Shrieking Flurry**, «Raffica Stridente» in `creatures-bestiary-texts/lotto-2.it.json`. Nessun'altra creatura ha Whirling Flurry.

Il testo italiano (`creatures-tranche-texts/l57.it.json`) ora dice «Propulsione Magitech e **Raffica Stridente**». Il campo `en` resta quello della fonte. Test in `summonLocalization.test.ts`:
- la fonte dice ancora «Whirling Flurry»;
- Zovi ha Shrieking Flurry;
- il testo italiano nomina «Raffica Stridente» e non «Vorticante».

## 4. Report n244, ricetta 2
Prima, l'atteso di `docs/report/fix-qa-n244.md` diceva «bonus e danni diversi», ed era sbagliato. Ho controllato la fonte di Zovi: i due Colpi hanno lo stesso +17 e 2d6+6 perforanti, e solo uno dei due ha il tratto thrown-20. Ora l'atteso dice: tutte e due +17 e 2d6+6 perforanti, cambia solo il tratto «Da lancio 6 m».

## Nomi DA DIRE
- **Plated Fist** = «Pugno Corazzato» (come Armored Fist; alternativa se li si vuole distinti: «Pugno Placcato»).
- Nomi nuovi in minuscolo, nessuna parola nuova: Furia alle Strette, Rifugio nelle Nuvole, Capriola alle Spalle (Spadaccino), Perso nella Folla, Siamo nella Lista, Ero Io Fin dall'Inizio!, Tossina alla Deriva, L'Oscurità alle Tue Spalle.
- «il retaggio goblin Dalla Coda» → «il retaggio Goblin Codato» (nome già approvato del retaggio).

## Ricette QA (italiano, 1440 e 375)
1. **Furia alle Strette.** Seminare `scripts/qa/fixtures/Q22a-ratfolk-desert-rat-L5.json`, aprire la scheda e lo slot «Talento di stirpe» di livello 5. **Atteso:** nell'elenco «Furia alle Strette», con la «a» minuscola; nessun nome con «Alle».
2. **Capriola alle Spalle (Spadaccino).** Creare uno Spadaccino di livello 2 e aprire lo slot del talento di classe di livello 2. **Atteso:** «Capriola alle Spalle (Spadaccino)». Poi sceglierlo e guardare le spunte sulla carta di un'arma da mischia (scheda Attacchi). **Atteso:** la spunta «Capriola alle Spalle (Spadaccino)», minuscola come «Capriola alle Spalle (Ladro)».
3. **Rifugio nelle Nuvole.** Sfoglia → Incantesimi, cercare «Rifugio». **Atteso:** «Rifugio nelle Nuvole».
4. **Titano.** GM → Archivio creature, cercare «Titano» (Juggernaut) e aprire la scheda. **Atteso:** sotto «Attacchi» la riga «Pugno Corazzato»; in inglese «Plated Fist».
5. **Zovi.** GM → Archivio creature, «Zovi», aprire la capacità «Innovazione del Rampino da Battaglia». **Atteso:** il testo dice «…le sue capacità Propulsione Magitech e Raffica Stridente.», e tra le capacità c'è «Raffica Stridente». Nessun «Vorticante».
6. **Lightspeed Assault.** Sfoglia → Talenti, cercare «Assalto alla Velocità della Luce» e aprire la descrizione. **Atteso:** il nome compare sempre come «Assalto alla Velocità della Luce», mai con «Alla».

## Comandi eseguiti
- `npx vitest --run src/i18n/preposizioniNomiIt.test.ts` prima delle correzioni: rosso con i 7 nomi della tabella; dopo, verde.
- `npx vitest --run src/i18n/preposizioniNomiIt.test.ts src/i18n/glossarioVietati.test.ts src/i18n/formeTestiIt.test.ts src/data/i18n/nomiDuplicati.test.ts src/utils/summonLocalization.test.ts --poolOptions.forks.maxForks=2`: 5 file, 87 test verdi.
- `npx eslint` sui file `.ts` toccati: pulito. `scripts/test-guardie.mjs` è ignorato dalla configurazione di eslint.
- `npm run test:guardie -- --skip-audit`, da solo: verde in 295 s (73 file / 4330 test, 30 saltati, con la guardia nuova; più gli isolati: 1 file / 2 test).

## Non verificato
- Nessuna prova nel browser: le ricette sopra sono per il QA.
- `tsc -b` completo, suite intera, `test:isolated` e audit non lanciati sul PC (regola dei controlli pesanti).
