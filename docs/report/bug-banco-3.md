# Banco 3 — Scelte di tre talenti

## Esito

Tre lacune chiuse su `claude/bug-banco-3`, base `d4bb720cd`. Registro da 16 a 0. Seme 1 con riapertura al 20° per 35 Ladri su 35 e 20 Bardi su 20, nessun nuovo rifiuto. Nessun commit, push o cambio di branch.

Durante i controlli `origin/claude/cert-l6` è avanzato a `c4033cf51`. Modifica anche `featPlanChoices.ts`, `sessione.ts` e `sessione.cert.test.ts` per le pulizie delle scelte dipendenti e la sintonia. Spostate le costanti locali lontano dalla nuova tabella remota. Non integrato il commit altrui, verifiche sulla base del brief.

## File e comportamento

- **Secret Speech** (*Pathfinder #147, Tomorrow Must Burn*, pagina non disponibile nei manuali locali). «Choose a secret society (such as the Lacunafex or the Bellflower Network).» «You learn the secret speech of a different society each time.» Elenco chiuso ai due esempi come da brief. Il piano controlla le altre copie anche al salvataggio, comprese quelle future.
- **Pet** (*Player Core* p. 259). «A Tiny animal of a type you choose», «You can choose to instead have an aquatic pet», «When you gain your pet, choose two of the following abilities.» Tipo libero con i tre esempi, ambiente e due capacità diverse fra dieci. Le capacità naturali obbligatorie dipendono dalla specie dichiarata e restano al tavolo. Il .txt concorda sulle scelte. Sugli attacchi, fuori perimetro, il .txt vieta i Colpi e Foundry limita le azioni di attacco a Escape e Force Open. Nessuna modifica a questa regola o consultazione esterna.
- `featPlanChoices.ts` salva le scelte sulla voce del talento. `featChoiceDisplay.ts` ne mostra le etichette del piano. Testi in `en.ts` e `it.ts`. In `choiceMenusItalian.test.ts` Lacunafex è un nome proprio identico nelle due lingue, come nella traduzione esistente.
- Il produttore del piano passa il nome della specie in `valueLabel`. La funzione pura `buildLevelSections` in `src/components/desktop/levelSections.ts` usa il valore fornito anche per un testo libero, prima della formattazione delle Conoscenze. Nessuna regola di talento nei componenti React.
- Il Pet ordinario si sceglie direttamente o tramite una scelta libera di talento. Le concessioni fisse di Pet hanno regole proprie e restano fuori da queste quattro caselle. Ad esempio *Familiar* (`familiar`, «You gain a familiar.») usa internamente GrantItem Pet. Verificato con slug e ID nel test «il Pet interno di … non chiede un secondo animale».
- **Quah Bond** (*Lost Omens Character Guide* p. 12, confermato nel .txt). «You gain the trained proficiency rank in the skill listed for your quah (or another skill of your choice, if you're already trained in that skill).» «You gain the @UUID[Compendium.pf2e.feats-srd.Item.Assurance] skill feat in that skill». Le sette associazioni sono in `featSkillGrantWalk.ts`. `featSkillGrants.ts` usa la sostitutiva libera e `recalcAbilitiesSkills.ts` lega la copia concessa all'abilità ottenuta. Nessun secondo menu per quella copia. La scelta sostitutiva resta salvata se si modifica l'addestramento precedente e torna attiva ripristinandolo.
- In `src/certificazione/banco/sessione.ts` il copione risponde alle caselle effettive e verifica la concessione legata. In `sessione.cert.test.ts` le tre attese di assenza sui 16 personaggi diventano prove di scelta e riapertura. Rimossi i 16 casi in `eccezioni.json` e portato `NUMERO_VOCI` a zero in `eccezioni.test.ts`.

Altri lettori controllati: `featPlanChoicePreview`, `featPlanCache`, `PlanChoiceModal`, `levelSections`, `FeatsPanel` condiviso con mobile, `grantOwnership`, `dedicationAnalyzer`, `featSkillEffects`, `MobileCharacterSheet`, `campiSalvati` e `verificaPiano`. Aggiunte le due righe in `docs/MAPPA-APP.md` §2.9.

## Test visti rossi prima del fix

`src/utils/featPlanChoices.test.ts` › Scelte dal testo dei talenti. Cinque rossi su cinque in 21,68 s, tutte le offerte vuote. Secret Speech con due copie, Pet e Quah Bond ciascuno con slug e ID Foundry.

Altri quattro rossi in 20,86 s nello stesso gruppo, prima dei rispettivi correttivi.

- «il piano mostra la specie del Pet senza trasformarla in una Conoscenza» riceveva «Conoscenza (Cat)» e «Conoscenza (Cavalluccio Marino)».
- «il Pet interno di … non chiede un secondo animale» riceveva quattro caselle, sia con `familiar` sia con `bcxIg7wi8ZAhvhOD`.
- «svuotare il quah toglie la sola Assurance concessa e lascia intatte le altre copie» conservava Medicina oltre a Furtività.

Le tre prove di sessione riscritte avevano già documentato il difetto. Non ripetuto il giro rosso del seme precedente.

## Comandi eseguiti

Comandi in sequenza. Vitest con `--poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`.

- `npm run generate:pf2e-data` riuscito. Vitest mirato su Secret Speech e Pet, 3/3 in 21,63 s. Primo giro su piano, concessioni di abilità, menu italiani, limite dei famigli e cicli di importazione, 87/87 in 37,97 s.
- `npx vitest run --config vitest.cert.config.ts src/certificazione/banco/sessione.cert.test.ts` ha superato 65/65 in 702,44 s, inclusi 560,92 s per il seme 1. Successivi correttivi limitati a presentazione della specie, concessioni fisse di Pet e svuotamento esplicito del quah, casi assenti nel copione.
- `npx vitest run` con i filtri `src/utils/featPlanChoices`, `featChoiceDisplay.test.ts`, `FeatsPanel.choices.test.tsx`, `levelSections`, `featSkillGrantWalk.test.ts`, `choiceMenusItalian.test.ts`, `familiarAbilityLimit.test.ts`, `importCycles.test.ts`, `banco/piano.test.ts` ed `eccezioni.test.ts` ha superato 594/594 in 27 file in 73,10 s. Inclusi 165 controlli del registro e 8 sui cicli.
- Primo `npm run test:guardie` rosso in 631 s. In `itDictionaryEnglishScan.test.ts` documentato il nome proprio Lacunafex come nel controllo dei menu. Dopo il rilievo di `featLevelReaders` i due lettori di Quah Bond usano `getEffectiveFeats`. Per `featSlugConstants` l'elenco delle società sembrava un elenco di talenti. Ora ogni opzione dichiara valore e chiave di traduzione. Nessun cambio alle liste dei lettori o degli slug ammessi.
- `npx tsc -b --noEmit` e `npx eslint` sui 14 file TypeScript modificati superati. `git diff --check` pulito.
- Ripetuto il giro mirato dopo le correzioni con `itDictionaryEnglishScan.test.ts` e `featLevelReaders.audit.test.ts` aggiunti ai filtri precedenti, 607/607 in 29 file in 67,98 s.
- test:guardie: verde al secondo giro, 622 s. Configurazione principale 6.047 verdi e 32 saltati nelle fixture QA, audit 195 verdi e 3 saltati nel campione del testo italiano, isolati 14 verdi. Totale 6.256 prove eseguite e superate su 113 file, 35 saltate.
- Ripetuta la sessione con `vitest.cert.config.ts` sul codice finale, 65/65 in 749,20 s. Seme 1 in 603,47 s, 55/55 al 20° con riapertura, nessun rifiuto.
- Totale **6.736 prove distinte eseguite e superate**, 35 saltate. Da 6.256 + 607 + 65 si sottraggono i quattro file comuni alle guardie e ai test mirati, cioè `piano.test.ts` (171), `featLevelReaders.audit.test.ts` (9), `importCycles.test.ts` (8) e `itDictionaryEnglishScan.test.ts` (4).

## Checklist

1. **Rossi** — Sì, nove casi unitari prima dei rispettivi fix.
2. **Stringhe bilingui** — Sì, 22 chiavi in entrambe le lingue, menu e riepiloghi italiani verificati.
3. **Italiano** — Sì, etichette tradotte e nomi propri ripresi dalle descrizioni italiane.
4. **Identificativi** — Sì, slug e ID per tutti e tre i talenti.
5. **Livello** — Sì, discesa e risalita per i tre talenti. La sostitutiva viene rivalutata sul livello dello slot.
6. **Pannello situazionale** — N.a., scelte permanenti.
7. **Inventario** — N.a., nessun dato sugli oggetti.
8. **Desktop e mobile** — Sì per i lettori condivisi. Nessuna prova visiva.
9. **Doppia applicazione** — Sì, il grado arriva solo dal percorso delle concessioni e il marcatore dalla copia di Assurance. Verificata anche una copia indipendente.
10. **Report** — Sì, conteggi dai risultati di Vitest.
11. **Manuali** — Sì per Pet e Quah Bond. Per Secret Speech disponibile solo il JSON. Nessun tiro o durata modificato.
12. **Advisor** — N.a., assente.
13. **Altri oggetti** — N.a., nessuna estensione delle regole ad altri talenti.
14. **Test dell'area** — Sì, ricerca per nome e ID, incluse le prove del piano e del limite del famiglio.
15. **Lettori** — Sì, vedi elenco sopra.
16. **Collisioni** — Sì, società fra copie, capacità fra caselle, concessione distinta da Assurance indipendente e Pet interno del famiglio.

## Advisor

Nessuna consultazione, strumento assente.

## Da ricontrollare nel browser

Nessuna modifica di layout. I valori mostrati sono coperti sui dati delle righe condivise del piano e della linguetta Talenti. Nessuna nuova fixture o sessione browser.

## Non verificato

Nessun altro seme completo, suite generale, build, CI o deploy. `check:delegato` non eseguito perché `scripts/check-delegato.mjs:202` impone tre fork. Le verifiche mirate e le guardie usano due fork. Non modificato lo script.

## Decisioni richieste

Nessuna per il perimetro del brief. Pet resta sulla riga del talento. Per una scheda con PF, velocità, sensi e comandi servirebbero un tipo separato in `types/character.ts`, calcolo delle statistiche, gestione in `PetAddModal`, `PetsPanel` e stampa. Non implementati i casi speciali concessi da altri talenti, né capacità aggiunte dal GM.

## Lezione nuova / Candidato strumento

Lezione nuova: `docs/lezioni/shell-comandi.md` — `Get-CimInstance` negato in sandbox può produrre un falso zero. Controllati CPU e memoria dei processi Node con `Get-Process` prima delle guardie. L'unico processo rimasto era inattivo dal 13 dicembre.

Candidato strumento: una prova del piano che confronti il valore in una casella di testo con il riepilogo mostrato in entrambe le lingue rileverebbe un nome libero convertito in Conoscenza.
