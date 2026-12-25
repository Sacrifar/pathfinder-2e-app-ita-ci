# Cambio di classe, Guardiano e gestione PF

## Esito

Corretti C1–C4, G1 e P1 sul ramo `claude/codex-z2a`, senza commit, push o PR. Aggiornata `docs/MAPPA-APP.md`.

## File e comportamento

Le prime quattro prove sono in `CharacterSheetPage.cambioClasse.dom.test.tsx`. Al cambio di classe `spellcastingInitializer` passa tutte le voci salvate a `buildDedicationEntries` in `recalcSpells`. Il ricalcolo le ridistribuisce per slug, compresa quella che occupava il blocco principale. Player Core p. 215 riserva gli slot dell'archetipo ai suoi incantesimi.

## Test visti rossi prima del fix

| Difetto | Causa e correzione | Prova sulla scheda |
|---|---|---|
| C1 | Il mago adottava il blocco divino senza `builtForClassId`. `archetypeCasting` identifica la Dedizione anche senza quel campo. | Guerriero → mago → stregone → guerriero. Mago arcano, Guida e Benedizione solo del chierico. |
| C2 | Si copiava solo la prima voce. Si conservano anche le successive. | Seconda Dedizione da bardo con Frastornare e Lenire. |
| C3 | Si scartavano le voci sospese. Restano anche se la nuova classe coincide con la Dedizione. | Mago → chierico → ricarica → mago. |
| C4 | Gli slot ripartivano pieni e si copiava solo il libro. La voce porta preparazioni e spese, comprese quelle dei ranghi sospesi. | Mago → guerriero → ricarica → mago, uno slot 0/1 e Benedizione preparata. |
| G1 | `GuardianModal` confrontava solo lo slug. Risolve gli ID tramite `getFeatById` e verifica il livello delle posizioni con `hasFighterStance`. | `CharacterSheetPage.provocazione.dom.test.tsx` · Posizione Intralciante appena scelta, 2° → 1° → 2° e ricarica, conteggio 1 e attivazione al 2°. |
| P1 | `HPManageModal` inviava zero come cura. Ora solo un numero positivo avvia la cura. | `CharacterSheetPage.finestraPf.dom.test.tsx` · Invio e Applica a 30 PF, zero conserva Privo di sensi anche alla riapertura, +1 sveglia e lascia Prono. |

**Schede salvate.** Formato invariato. Una vecchia scheda del mago senza marcatore mantiene incantesimi e preparazioni, verificato con riapertura. Le scelte già cancellate in passato non sono ricostruibili. Nessuna riassegnazione automatica di incantesimi già mescolati nel libro di una classe.

**Giro di critica.** In `spellcastingInitializer.test.ts` erano rossi anche il cambio con abilità bonus e anello, due Dedizioni con spese e preparazioni diverse ai livelli 1, 3 e 8 e la riapertura con la sola preparazione. Quest'ultima ora basta a tenere il blocco. La prima soluzione trasferiva una spesa anche alla Dedizione sostitutiva (`dormantSlots.test.ts`) e contava il talento omonimo di Knight Vigilant nel Guardiano. Corretto il recupero per fonte e verificato il tratto Guardiano prima del confronto.

La prova sui nomi con punto esclamativo ha dato zero righe anziché quattro. La finestra usa ora `foundrySlug` per ricavare le chiavi della tabella di Not So Fast!, Get Behind Me!, Clang! e Never!. Cambia solo il riconoscimento nell'elenco.

Altri lettori controllati: entrambe le selezioni di classe, `prepareStoredCharacter`, `prepareCharacterUpdate`, `processSpellGrantingItems`, `dormantSlots`, `SpellsPanel`, `getActiveStanceDetails`, `applyHpChange` e `restoreHitPoints`.

Nelle altre finestre nessun altro confronto diretto col solo slug confermato. Animista, Comandante, Cineticista, Necromante e Fabbro delle Rune controllano entrambi i formati. L'Inventore usa anche `featIdMatches`. Il Druido confronta gli ID restituiti dagli elenchi degli ordini, che conservano il formato salvato. Controllati anche gli elenchi di Campione, Esemplare, Tiratore, Canaglia, Convocatore, Spadaccino, Ranger e Oracolo. Il Guerriero legge la scelta temporanea di Flessibilità.

**Riferimenti.** Cleric Dedication, «they are divine cleric spells». Hampering Stance, «While you are in this stance» (l'attivazione resta manuale). Unconscious, «You receive healing, other than the natural healing you get from resting». Player Core p. 412 prevede il risveglio per una cura, a 30 PF inserire zero non equivale a riceverla.

## Comandi eseguiti

- Vitest con `--poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`. Dopo EPERM su `node_modules/.vite/vitest/results.json`, usato `--no-cache`. Ordine dei file variato con semi 42, 1234 e 1. Nel giro di 30 file, 4.368 verdi e 34 saltati preesistenti, un solo rosso sui quattro nomi con «!». Dopo la correzione, 107/107 verdi nei 7 file ripetuti, comprese tutte le prove sulla scheda.
- ESLint sugli otto file TS/TSX e `git diff --check` verdi. `tsc -p <scratchpad>/tsconfig-z2-classe.json --lib ES2022,DOM,DOM.Iterable` verde sui file toccati e dipendenze. Con le sole dichiarazioni ES2020 il controllo mirato segnala nove errori fuori area per `replaceAll`, `Object.hasOwn` e il costruttore di `Error`.

## Checklist

1. Rosso prima del fix — sì per tutti i difetti. Le prove di compatibilità sono controlli aggiuntivi.
2. Stringhe EN/IT — n.a., nessun testo nuovo.
3. Nomi italiani — sì, verificati nella scheda italiana.
4. Slug e ID — sì, scelta e riapertura, inclusi omonimi.
5. Livello — sì, sospensione e ritorno di Dedizioni e posizione.
6. Pannello situazionale — n.a., nessuna riga aggiunta.
7. Inventario — n.a., nessun nuovo valore salvato.
8. Desktop e mobile — parziale, test DOM desktop. La finestra PF è condivisa.
9. Doppia applicazione — sì, innati, rituale, focus e oggetto una volta sola.
10. Report — sì, confrontato con diff e prove.
11. Manuale — sì, riferimenti sopra. Nessun cambio a durata o numeri dei talenti.
12. Critica — sì, casi e regressioni sopra.
13. Estensioni — nessuna nuova regola di gioco.
14. Area — mirati e vicini, escluse le verifiche sotto.
15. Lettori — sì, elencati sopra.
16. Collisioni — sì, libri per fonte e talenti omonimi.

## Non verificato

- `test:guardie` non avviato. La sandbox nega `Get-CimInstance` per il controllo preliminare dei processi e la richiesta di autorizzazione è fallita.
- `check:delegato` non avviato. Lo script impone tre fork ai test vicini, oltre il limite di due del brief. Eseguiti separatamente fixture QA, test vicini, tipi e lint.
- Nessuna suite completa, build, audit, `tsc -b` completo o prova in browser. Le altre finestre di classe sono state controllate nel codice, senza una prova DOM per ciascuna.

## Decisioni richieste

Nessuna. Candidato strumento — rendere configurabili il limite di fork e la cache Vitest in `check:delegato`.
