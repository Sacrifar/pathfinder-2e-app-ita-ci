# Seguiti del gruppo 4 · scheda

## Esito
Sei interventi sul ramo `claude/codex-s4sch`. Registrati B910–B919, aggiornate MAPPA-APP e la coda dei seguiti. Nessun commit, push o PR.

## File e comportamento
- B910–911. `shieldStats`, `championBlessingChoice`, `characterRecalculator`, `defenseEquip`, `character`, `hardlightBuckler`. Confronto della runa concessa prima e dopo, a parità di materiale e runa propria. Conservati i danni, anche quando il nuovo massimo li porta temporaneamente a zero. Senza storico rispetto i PF salvati entro il massimo. Player Core 2 p. 89, Blessed Shield, «As you go up in level, the shield gains the reinforcing rune of your level». Hardlight Buckler, «has 24 HP, Hardness 6, and BT 12» e «nor can it benefit from runes, talismans, or other enhancements». Non trovato nei manuali locali. Ho seguito il massimo dell'app richiesto nel brief (76 al 7°) anche per il bracciale.

- B912–914. `RestModal` chiama `longRest.endEncounterStatesOnRest` prima del ricalcolo e della cura. Player Core p. 139, le posizioni finiscono con lo scontro. Cascata arcana «While you're in the stance», Stratagemma «before the start of your next turn» (Player Core 2 p. 103), epiteto «immediately after your transcendence action is completely resolved» (War of Immortals p. 34), scudo «until the start of your next turn». Conservati studio, icone, scelte e posizione del Guardiano come richiesto da `CharacterSheetPage.provocazione`.
- B915. Dopo la cura, `mapMinionStates` passa l'id a `restMinionConditions`. Player Core p. 447, Ferito termina a PF pieni dopo almeno 10 minuti di riposo. Uso i PF della carta per compagno e famiglio, quelli condivisi per l'eidolon. Nessuna cura indipendente aggiunta.
- B916–917. `fighterCombatFlexibility`, `featurePlanChoices`, `FighterModal`, `kineticistPlanChoices`. Talenti effettivi al livello della casella, scelta obsoleta conservata e segnalata. Player Core p. 139, «that you meet the prerequisites for and don't already have». Rage of Elements p. 18, «of your level or lower for which you meet the prerequisites».
- B918. `featDailyPicks`, `activeRules`, `errataSystem`. Onda Deviante richiede tipo e spunta, anche nelle vecchie schede col tipo già scelto. Rage of Elements p. 32, «damage from the triggering effect» e «apply the highest resistance, but apply it only once». Il giocatore seleziona il tipo applicabile e spegne la reazione dopo il danno. Il riposo spegne la spunta.
- B919. `oracleExtras`. Player Core 2 p. 142, «If the next action you use is a cursebound ability». Descrizione IT/EN come l'altra risorsa, Divine Effusion, già bilingue.

Altri lettori controllati: `prepareStoredCharacter`, `blessedShieldHp`, `customMaterials`, DefensePanel e scheda del bracciale, `getEffectiveToggles`, danni di Colpo, `turnEffects`, PetsPanel, piano e modale del Guerriero, pannello situazionale, `recalculateResistances`, ResourcesPanel. I quattro pannelli del lavoro parallelo sono rimasti intatti.

## Test visti rossi prima del fix
`CharacterSheetPage.seguitiG4.dom.test.tsx`, scheda vera e pulsanti del giocatore.

- Scudo Benedetto › scelta al 7° (20 invece di 72), variazioni 2°–3° (20/64), 9°–10° (72/84), 7°–6° (5/64 anziché zero), bracciale (24/76 e poi 76/88).
- Riposo lungo › posizione e scudo, Cascata, Stratagemma, epiteti, Monaco, Ferito sui servitori. Restavano gli stati e Ferito anche a PF pieni.
- Prerequisiti nel piano › Guerriero e Cinetista. Mancava il segnale di scelta non valida e il talento futuro sbloccava l'offerta.
- Onda Deviante › resistenza al fuoco 12 già alla scelta del tipo. In `kineticistFeats.test.ts` attivo la reazione prima di provarne i valori, attese numeriche invariate.
- Prevenire la Maledizione › mancava «Una volta al giorno» dopo il riposo.

## Comandi eseguiti
- `node node_modules/vitest/vitest.mjs run --no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` sui file mirati e vicini. Ultimo esito per file, senza contare due volte le ripetizioni, 5.287 prove passate in 70 file, 32 saltate da qaFixtures. Ultimo giro di 14 file, 3.697 verdi incluse le 15 nuove.
- Due altri file bloccati alla raccolta per `fast-check` assente, `ResourcesPanel.usiRicordati.dom.test.tsx` e `RestModal.risorse.dom.test.tsx`. Installazione senza salvataggio bloccata (EACCES), richiesta di autorizzazione fallita.
- `tsc -p` su configurazione temporanea per i 23 file TS/TSX e le loro dipendenze, 0 errori con `--lib ES2022,DOM,DOM.Iterable`. Con le librerie ES2020 nel progetto ridotto mancavano le dichiarazioni per API già usate, fra cui `at` e `replaceAll`. ESLint sugli stessi file, 0 errori e avviso preesistente per `bonus` in `errataSystem.ts:705`. `git diff --check` pulito.
- `check:delegato` verificato per parti, lo script imposta tre fork e omette `--no-cache`. Tipi, lint, test vicini e qaFixtures lanciati separatamente. Nessun audit.
- test:guardie: non eseguito. Altri processi Node pesanti attivi alle verifiche ripetute, impossibile confermare PC libero con CIM. Nessuna PR prevista.

## Checklist
1. Sì. Prove rosse sopra, poi ripetute con le correzioni.
2. Sì. Descrizione bilingue e avviso già tradotto `featChoice.staleUnavailable`.
3. Sì. Riga del piano, selezione del Guerriero e Onda Deviante provate in italiano.
4. Parziale. Apertura con id Foundry e conversione in slug, prove vicine sugli id. Non tutte le combinazioni per ogni effetto.
5. Sì. Soglie 3, 7 e 10, danno superiore al massimo ridotto, riapertura, piano al 9°.
6. Sì. Onda Deviante modifica davvero la resistenza, 6 o 12 al 6°.
7. Sì. Nessuna runa virtuale scritta nell'inventario. Separati grado di riferimento e danni sospesi.
8. Parziale. Logica condivisa e DOM desktop. Mobile non provato.
9. Sì. Confronto tra i due massimi con la stessa runa propria. Una resistenza attiva alla volta.
10. Sì. Ricontrollati diff, file, lettori e risultati.
11. Parziale. Fonti sopra. Il bracciale è il dubbio aperto.
12. Sì. Il primo giro di `qaFixtures` segnalava 30 differenze su 15 PG per `shieldHpBlessing: 0`. Corretto il salvataggio, ripetuto senza cambiare fixture.
13. Parziale. Altri stati chiusi al riposo elencati sotto. Mancano prove singole per alcuni contatori.
14. Parziale. Test vicini e limiti sotto.
15. Sì. Lettori sopra, compresi Colpo, copie riposte e modale di classe.
16. Sì. Riusati id e chiavi, spunta separata dalla scelta, ripristinato il Custom Pack di prova.

## Altri stati al riposo
- Monaco e Cinetista. Posizioni fino a fine scontro, inclusa `crowned-in-tempests-fury` (tratto stance, «+10-foot status bonus to all your Speeds»). `furnace-form` dura «up to 1 minute». Prove su Monaco e `impulseStanceEffects`.
- `trace-rune` dura «until the end of your next turn». Restano le rune incise.
- `drilled-reactions` conta «Once per round». Restano le tattiche.
- `relinquish-control` dura «Until the start of your next turn». `circle-of-spirits` è «once per round». Restano le apparizioni.
- Fatture del round, opzioni di un singolo Colpo (`STRIKE_TRAIT_TOGGLES.singleUse`), azioni degli oggetti a fine turno (`tickItemToggles`) e Supporto del compagno. Riusati i lettori della durata e della scadenza.

## Da ricontrollare nel browser
Nessun CSS toccato. A 1440 e 375 px, `Q07-campione-zelo-L16` con scudo d'acciaio equipaggiato. Scendere al 7°, aprire Classe → Benedizioni → Scudo Benedetto, poi Difesa. Attesi 72/72. Sottrarre 5, salire al 10° e tornare al 7°. Attesi 79/84 e 67/72.

## Non verificato
Nessun browser, suite completa, build, audit o `tsc -b`. Il pannello Risorse non mostra il campo descrizione. Verificato il dato bilingue dopo il riposo. Nessuna simulazione automatica del bersaglio o di danni misti. Nessun test DOM dedicato per ciascun contatore di round, singola arma o impulso.

## Decisioni richieste
- Confermare se mantenere il massimo richiesto per la barriera oppure applicare alla lettera il divieto del JSON (24/24).
- Cinesi Estesa resta disponibile. Impulsi concede già l'azione Cinesi Base al 1° (`impulses.json`, Rage of Elements pp. 15 e 20, `builderFixes.test.ts`). Per isolare il difetto ho usato un talento di prova con prerequisito esplicito di **talento** Cinesi Base al 20°. Bloccare anche Cinesi Estesa contraddirebbe questa concessione.

## Candidato strumento
Controllo delle dipendenze di test risolvibili nel worktree prima di avviare i file DOM.
