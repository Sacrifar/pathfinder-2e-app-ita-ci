# Seguiti L3 — Incantesimi innati

## Esito
Ramo `claude/codex-seguiti-l3`, senza commit né PR. Chiuse L3.1, L3.2 e L3.8–12. L3.6 e L3.7 già funzionanti per la regola generale sugli innati. L3.3–5 registrate e provate, integrazione parziale, vedi decisioni richieste.

## File e comportamento
- L3.1 · B1360 · `innateSpellSources.ts` e `innateSpellSourcesAncestry.ts`. Bone Magic («whether your innate spells are primal or occult», Player Core 2 p. 26) aveva una tradizione fissa. Scelta separata dalla lista del trucchetto, ereditata da Bone Caller («once per day each») e Bone Investiture («5th-rank innate spell once per day», p. 27). Restano il primale dei salvataggi senza risposta e la precedenza divina del Makari («is divine instead of its normal tradition»).
- L3.2 · B1361 · `innateSpellSources.ts`. Elementally Infused («as a primal innate spell at will», Rage of Elements p. 45) non era registrato. Il primo campo della Sapienza determina il trucchetto, nessuna seconda domanda. Senza piano valido nessuna riga.
- L3.11 · B1370 · `innateSpellSourcesFeats.ts`. Axuma’s Awakening («Choose two cantrips», «one 1st-rank spell and one 2nd-rank spell», #191, assente dai manuali locali). Mancavano sia regole sia fonte. Quattro caselle arcane, due trucchetti a volontà e due lanci giornalieri distinti. Come nelle altre caselle con accesso possibile, la disponibilità degli incantesimi non comuni si verifica al tavolo.

### Oggetti in `spellGrantingItems.ts`
- L3.3 · B1362 · Luck Blade (Wishing), Core Rulebook («while wielding», «no more than one wish»). Desiderio arcano di 10°, solo impugnata, un uso non recuperato al riposo. Ricarica manuale dopo 4 giorni, 8.000 mo e nuovo lancio. Usato l'ID del Desiderio del catalogo, come per Ring Of Recalcitrant Wishes. Nel catalogo Remaster il dettaglio è quello del rituale.
- L3.4 · B1363 · Orb of Dragonkind, #150 («10th-rank arcane innate spell», «each individual power only once per day»). La scelta «Globo impugnato» indica quello in mano, svuotarla lo ripone. CD 40, a volontà per colore, una volta al giorno per magia per l'oro. Alias Remaster per Miraggio, Scoppio di Risa e Flora Intralciante. L'argento richiede Detect Alignment (solo spirito), assente dal catalogo Remaster. Istruzione bilingue nella scelta, gestione al tavolo anche per l'oro. Nessun incantesimo sostitutivo. Le attivazioni separate dal conferimento innato sono fuori voce.
- L3.5 · B1364 · Pact of the Herald and Host, Draconic Codex p. 226 («fear as an innate spell once per day»). Dopo l'investitura si sceglie la tradizione del drago. Paura di 1°, cambiare la tradizione conserva la spesa. La tradizione degli oggetti è indicata nella nota della riga. Le tre fonti mancavano tutte dal registro. `listOnly` evita che entrino nel repertorio.

### Ricercatore e pirata
- L3.6 e L3.7 non riprodotte, nessuna correzione. Words of Unraveling e Entities From Afar («increases to expert», #164). Player Core pp. 298–299 concede già esperto dal 12° a chi ha innati. `getSpellBaseProficiency` applica il grado anche all'altra fonte. Guerriero con Dedizione del Bardo e del Ricercatore, prima addestrato, poi esperto sia per la dedica sia per gli innati al 12° e al 14° rispettivamente. Sotto soglia torna addestrato. Entrambi gli ID, salvataggio e riapertura provati.
- L3.12 · B1371 · Pirate's Pet («targets your familiar», «once per hour», «it's not a focus spell for you», High Seas pp. 92–93). Prima escluso da `innateSpellSourcesArchetype2.ts`. Un'unica scelta per l'animale del pirata. Tra le magie comuni di 1° e 2° che nominano un famiglio come bersaglio, i dati ne contengono tre di 2° e nessuna di 1° (Familiar's Resurrection, Floating Harness e Timely Tutor). Qualunque lista di origine, lancio primale 1/giorno. In alternativa Phase Familiar primale di 1° ogni ora, senza il tratto focus sulla riga. Il bersaglio al tavolo è l'animale del pirata.

### Gradi inferiori
Il filtro generico dei ChoiceSet Foundry imponeva un grado esatto. Le tre fonti in `innateSpellSourcesAncestry.ts` conservano le chiavi originarie e l'ordine delle domande. Il filtro `maxRank` in `innateSpellSources.ts` ammette dal primo grado al massimo incluso ed esclude trucchetti, rituali e focus. La guardia `incantesimiPrimoRango.test.ts` verifica gli stessi sette talenti di prima includendo la domanda di 1° del registro.
- L3.8 · B1367 · Core Attunement («2nd-rank or lower», «5th-rank or lower», «6th-rank or lower», Guns & Gears p. 42). Grado proprio, un uso al giorno per magia. Le due caselle di potenziamento restano visibili come prima.
- L3.9 · B1368 · Transcendent Realization («a lower-rank spell heightened to 3rd», Impossible Lands p. 45). Occulto, lancio giornaliero al 3°.
- L3.10 · B1369 · Virtue-Forged Tattoos («a lower-rank spell heightened to 3rd», Character Guide p. 14). Arcano, lancio giornaliero al 3°. Il vincolo di scuola del testo legacy resta al tavolo.

## Test visti rossi prima del fix
`src/data/innateSpellSources.seguiti.test.ts`
- L3.1 › la scelta vale anche per Caller e Investiture. Quattro primali anziché occulti.
- L3.2 › segue la Sapienza. Zero righe per tutti e sei i piani.
- L3.11 › quattro domande e quattro innati. Zero domande con entrambi gli identificatori.
- L3.6 e L3.7 › al livello minimo anche la Dedizione del Bardo arriva a esperto. Già verdi prima del lavoro sul pirata.
- L3.12 › solo magie per il famiglio. Casella assente con slug e ID, poi verde con tutte e quattro le scelte.
- L3.8–10 › dal primo grado al limite della casella. Prima solo [2] o [3]. Nella prova con quattro vecchie chiavi mancava il nuovo lancio di Force Barrage. Verdi dopo il cambio del registro.
- Giro di critica › una scelta di tradizione non cancella il trucchetto, cambiando la seconda risposta di una scheda con il solo array restano le altre tre, ignora le risposte di lista o grado errati. Riprodotti la perdita delle risposte posizionali al primo cambiamento e tre concessioni indebite su una scheda alterata.
- `spellGrantingItems.seguiti.test.ts` › L3.3 Luck Blade (Wishing), L3.4 Orb of Dragonkind, L3.5 Pact of the Herald and Host. Nessuna riga a oggetto pronto in tutti e tre i casi.

## Comandi eseguiti
TypeScript 5.6.3, API del compilatore con le opzioni del progetto, `tipi.mjs` su 8 file, zero errori. `test:guardie` non eseguito. Nessuna PR prevista, impossibile verificare l'assenza di altri processi pesanti sul PC (accesso a Get-CimInstance negato).
Vitest mirato con `--no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`. Primo gruppo 10 rossi, poi 10 verdi.
Oggetti 3 rossi, poi 34 verdi compresi `spellGrantingItems`, `itemGrantedSpellList` e `usoDopoLaScelta.dom`.
Ricercatore e pirata, 2 verdi iniziali e 2 rossi, poi 31 verdi inclusi `innateSpellSourcesArchetype2` e `innateAbilityIfNotCasting`.
Gradi inferiori 4 rossi, poi 94/95 con il censimento di 1° da aggiornare. Secondo giro su 18 file 350/351, incluso `importCycles.test.ts` 9/9 e censimento di 1° verde. Il censimento nel test DOM delle statistiche degli oggetti è rimasto rosso.

Sul codice finale, `npm run check:delegato -- --base HEAD --no-tsc --allow …` senza audit ha superato area, ESLint sugli 8 file, parità i18n e presenza del report. Ha segnalato errori nei due gruppi Vitest, con diagnostica troncata. Il sistema di approvazione ha respinto sia la verifica dei processi sia la ripetizione del controllo fuori dal sandbox (`approval request failed`, senza dettagli). Possibile causa da verificare, i permessi sulla cache di Vite. Rilancio diretto senza cache e con un solo fork, `qaFixtures.test.ts` 3.511 superati e 32 saltati, i sei file pertinenti più `importCycles.test.ts` 118/118, inclusi i tre casi del giro di critica. `git diff --check` superato. Il test DOM rosso del giro più ampio è separato da questi gruppi.

## Da ricontrollare nel browser
Su mobile si entra da Magia nel menu inferiore. Il giro browser verifica le righe della scheda e la discesa e risalita di livello. I cambi di scelta e i consumi indicati sotto sono ricette di ripetizione delle prove automatiche.
Fixture `BP4-guerriero-senza-talento-L5.json` con ricetta riproducibile in `qa-codex/seguiti-l3/sonda.mjs`, variante pronta `L3-qa.json`. È uno scenario sintetico di livello 17 con posti personalizzati per confrontare nella stessa scheda più stirpi. Aprire la scheda, fare 17 → 16 → 17, poi Incantesimi → Incantesimi innati (Spells → Innate Spells). Per le risposte aprire Creazione, riga figlia del talento, selezionare e confermare.

| Voce | Passi e atteso |
|---|---|
| L3.1 | Magia delle Ossa → Tradizione → Occulto. Frastornare, Animale Messaggero, Cavalcatura Meravigliosa e Forma di Dinosauro (5) occulti. Selezionare Lucertoloide Makari, tutti e quattro divini. |
| L3.2 | Infuso Elementale, piano del legno. Lettura delle Radici ∞. Cambiare in aria, terra, fuoco, metallo, acqua. In EN attendere rispettivamente Gale Blast, Scatter Scree, Ignition, Needle Darts, Spout. |
| L3.3 | In Concessi da oggetti, Desiderio 1/1, Una volta sola. Lancia, poi riposo lungo. Resta 0/1 finché non viene ricaricata la lama. Riporre la lama fa sparire la riga. |
| L3.4 | Muro di Fuoco (10), CD 40, ∞. In equipaggiamento aprire il globo e scegliere Oro in Globo impugnato. Otto magie 1/1, lanciare Oscurità lascia sette altre righe a 1/1. Argento mostra solo l'indicazione di risoluzione al tavolo. |
| L3.5 | Patto investito, tradizione occulta. Paura 1/1, attacco +21 e CD 31. Lanciare, passare ad arcana nell'oggetto, resta 0/1. Al riposo torna 1/1. |
| L3.6–7 | Aprire separatamente `L3.6.json` e `L3.7.json` nella cartella delle sonde. Sono varianti di BP4 con Bard Dedication al 2°, Eldritch Researcher Dedication al 4° e Words of Unraveling al 12° oppure Entities From Afar al 14°. In Incantesimi scendere di un livello e risalire. A 11/13 la fonte della Dedizione è addestrata. A 12/14 sia la Dedizione sia gli innati sono esperti. Verificato in Vitest, le due schede sono predisposte per il QA manuale. |
| L3.8 | Sintonia del Nucleo. Controllare le risposte Raffica di Forza, Allarme, Palla di Fuoco, Muro di Pietra, una volta al giorno ciascuna. Le ultime tre caselle elencano i gradi 1–2, 1–5, 1–6. |
| L3.9 | Realizzazione Trascendente → Comando. Tra gli innati compare Comando (3) 1/1. |
| L3.10 | Tatuaggi Forgiati dalla Virtù → Raffica di Forza. Due righe, quella dei Tatuaggi indica (3), quella del Nucleo resta di base, 1/1 ciascuna. |
| L3.11 | Risveglio di Axuma. Controllare Combustione e Figmento ∞, Respirare Fuoco e Invisibilità 1/1 separati. Scendere al 10°, spariscono le quattro righe. All'11° ritornano. |
| L3.12 | Animale da Compagnia del Pirata → Famiglio in Fase (1), Una volta all’ora, 1/1. In EN cambiare in Timely Tutor, 1/1 giornaliero senza la dicitura oraria. |

## Checklist
1. Sì, riproduzioni prima dei fix, vedi sopra.
2. Sì, etichette e note EN e IT nel formato dei registri. Nessuna nuova chiave UI.
3. Sì, nomi italiani nelle righe osservate.
4. Sì, slug con apostrofo e ID Foundry, oggetti per ID.
5. Sì, discesa, risalita e ricarica.
6. Non applicabile, nessuna nuova spunta.
7. Sì, nessun valore derivato scritto nell'inventario.
8. Sì, 19 righe per ciascuna combinazione 1440 e 375, IT ed EN. Nessun CSS toccato.
9. Sì, la precedenza del registro in `parseFeatChoices` evita la seconda concessione.
10. Sì, controllati nomi e limiti sulle righe e nei test.
11. Sì per i volumi disponibili, altre fonti dai JSON integrali. Core Rulebook e volumi #150, #164, #191 assenti dalla raccolta locale.
12. Sì, provati salvataggi precedenti, cambio di scelta, livello e ricarica.
13. Sì, fonti e riferimenti descritti per voce. Heartstone esclusa.
14. Test mirati dell'area e controllo dei riferimenti con ricerca per titolo, slug e ID.
15. Altri lettori controllati: `featChoiceParsing`, `featPlanChoices`, `featSkillEffects`, `recalcSpells`, `innateRows`, `getSpellSources`, `spellPanelStats`, `getItemGrantedSpellEntries`, `getItemSpellList`, `getInnateSpellList`, `InnateSpellsTab`, `SpellGrantingConfig`.
16. Provati usi separati e cambio di selezione. Se il PG ha già Paura innata, `src/utils/spellListData.ts:getItemSpellList` nasconde la riga dello stesso incantesimo dell'oggetto. Riprodotto con `L3.json`, Axuma → Paura e Patto investito. Lettore esterno al lotto.

## Non verificato
Nessuna suite completa, build o audit locale. Nessuna verifica su app pubblicata. Controllo nel browser a 1440×900 e 375×812, sessione finta su localhost:5196. Larghezza della pagina pari alla finestra in tutti e quattro i casi, 16 righe innate e 3 da oggetti. Scatti `shots/{1440,375}-{it,en}-{innati,oggetti}.png`. Le immagini con suffisso `errore` documentano tentativi precedenti. Risorse esterne bloccate dalla sonda, messaggi di rete nel log. Il pulsante mobile si chiama Magia / Magic. Server arrestato per PID.

## Decisioni richieste
Il perimetro del brief non include `src/data/itemSpells/innateText.ts` e `src/components/desktop/spells/innateItemStats.dom.test.tsx`. L3.3, `readInnateCast` richiede il nome e «innate» nella stessa frase, mentre la lama dice «this spell» dopo aver nominato Wish. L3.4, la CD stampata 40 prevale correttamente, come per lo Scudo del Drago con CD 35. L3.5, Paura ha le statistiche innate e va aggiunta al censimento. Il test DOM fallisce attualmente sul primo confronto, per lama e globo. Non ho modificato le sue aspettative. Altro seguito fuori perimetro, la collisione di Paura al punto 16.

## Candidato strumento
Incantesimi presenti solo in prosa senza collegamento UUID → estendere il controllo di copertura alle descrizioni con «innate» che non nominano alcun incantesimo tramite UUID.
