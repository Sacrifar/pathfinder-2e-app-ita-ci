# Confronto Opus / Codex sulle correzioni (21-23 dicembre 2026)

Dieci correzioni (nove del secondo lotto di [rilievi-l2.md](rilievi-l2.md) e una sui suoi seguiti) e i lotti dei [contratti](../certificazione/contratti.md), fatti in doppio da Opus 5.6 (effort alto) e da Codex (`gpt-6.3-astra`). Stesso brief, stessa base, nessuno vedeva l'altro.

## Metodo

- Prove 1 e 2: voto di un giudice esterno (Gemini) su diff anonimi, su 8 punti. Poi abbandonato (utente).
- Prove 3-10: test di accettazione scritti prima e congelati, CI, banco e revisione cieca di una sessione Opus su copie A/B. Correttivi, poi verifica. Si unisce la soluzione scelta solo con CI e banco verdi e zero rilievi.
- Dalla prova 5 il brief chiede in più di correggere i dubbi invece di segnalarli e di provare a rompere la propria soluzione.

## Esiti

Rilievi = quelli della prima revisione. Tempi della prima consegna.

| Prova | Compito | Opus | Codex | Unita |
|---|---|---|---|---|
| 1 (15) | Addestramento del Guerriero Leggendario | voto 2,2-3,3 | voto 7,7-8,8 | **Codex** |
| 2 (8) | Aumento dello Psichico | voto 3-3,3 | voto 6-8, CI rossa poi corretta | **Codex** |
| 3 (20) | Gruppi di armi del Guerriero Leggendario | 1 medio, 1 basso | 2 bassi | **Codex** |
| 4 (21) | Potenziamenti di abilità non più validi | 1 basso | 1 basso, più 1 di sola documentazione | **Codex** |
| 5 (16) | Conoscenze speciali | 1 medio annullato, 5 bassi; 29 min | 2 medi, 2 bassi; 37 min | **Opus** |
| 6 (5, 6, parte del 7) | Background con aumento vincolato | 2 bassi; 20 min | 1 medio, 1 basso; 26 min | **Codex**, dopo il correttivo |
| 7 (17) | Conoscenza nuova con un aumento | 4 bassi | 2 medi, 2 bassi; 19 min | **Opus** |
| 8 (22, 23) | Lingue e scelte di origine | 4 rilievi, 5 correttivi; 33 min | 4 rilievi, fermo a 3 correttivi; 27 min | **Opus** |
| 9 (resto del 7) | Sign Bound, Harrow-Chosen, Harrow-Led | 1 medio, 1 basso, CI rossa; 30 min | 1 basso; 24 min | **Codex** |
| 10 (seguiti) | Addestramenti nascosti, piano e finestra d'accordo, testi delle armature | 2 bassi, zero dopo il correttivo | 1 medio, 1 medio-basso, 1 basso; dopo il correttivo altri 4, di cui 3 nuovi; 25 min | **Opus** |

| 11 (contratti C1) | Rimozione e scenari (K1, K2) | 1 alto, 3 medi | 1 alto, 5 medi, 2 bassi | **Opus**, dopo il correttivo |
| 12 (contratti C3) | PG speso e offerta (K5, K6) | 1 alto, 3 medi, 3 bassi | 2 alti, 5 medi, 4 bassi | **Opus**, dopo il correttivo |
| 13 (contratti C2) | Apertura, copie a mano, annullare su un PG speso (K3, K4, K1) | 4 rilievi; circa 124 min | 5 rilievi; 56 min | **Opus**, dopo i correttivi |

Totale: Opus 7, Codex 6. Con il brief migliorato (prove 5-12): Opus 6, Codex 2.

**Lotto C2 (prova 13), brief diverso** (utente, 2026-12-22): Codex riceve il brief nello stile delle prove 1-4, corto, con i dettagli tecnici in un foglio a parte; Opus tiene quello attuale. Richieste, test congelati e revisione sono gli stessi.

La prova 13 è a tre, con Sonnet 5.6. Prima consegna di ciascuno:

| | Tempo | Prove nascoste | Scarti sui PG | Rilievi | Difetti di prova visti |
|---|---|---|---|---|---|
| Opus 5.6 alto | circa 124 min | 17/19 | 10 | 4 | 0 |
| Codex alto | 56 min | 16/19 | 119 | 5 | 1 |
| Sonnet 5.6 alto | 69 min | 14/19 | 77 | 9 | 0 |

Unito il lavoro di Opus. Dopo i correttivi: 19/19, CI e banco verdi, zero rilievi, e vede anche il difetto che prima gli sfuggiva.

## Cosa si è visto

- **Il brief conta più del modello.** Nelle prime quattro prove Opus segnalava i dubbi invece di correggerli; con le due righe nuove il distacco sparisce.
- **Codex** segue tutti i lettori dello stesso dato e i casi delle schede vecchie: va bene sulle correzioni con regola chiara. Quando sbaglia, tende a farlo sulle schede già salvate o con gesti comuni (prove 5, 7, 8).
- **Opus** regge meglio lo stato a più passi e le interfacce nuove (prove 7 e 8), e i suoi difetti sono in genere più rari.
- **Nessuno dei due consegna pulito al primo colpo:** la prima revisione ha trovato almeno un rilievo per ciascuno in tutte le prove 3-10, con test congelati verdi per entrambi. La revisione cieca con sonde proprie è il controllo che ha reso di più.
- Limite: dieci prove sono poche e il revisore è un Opus. Le differenze piccole non sono una classifica.

## Decisione dell'utente (2026-12-23)

**Il doppio finisce qui.** I difetti dell'app trovati dai contratti li corregge solo Codex, un gruppo per volta. Tutto il resto, C4 compreso, lo fa solo Opus. Sonnet resta fuori. Il criterio «simili» qui sotto non serve più. Supera la decisione seguente.

## Decisione dell'utente (2026-12-22, superata)

**In doppio fino a K7, poi si decide.** Opus e Codex fanno entrambi lo stesso lavoro, correzioni e lotti C1-C4 di [contratti.md](../certificazione/contratti.md) (K1-K7), e si unisce la migliore. Se alla fine i due restano più o meno simili, i lavori successivi si **dividono** tra loro, uno per ciascuno. Restano i test di accettazione congelati prima di partire e la revisione cieca fino a zero rilievi. Questa decisione supera quella dello stesso giorno («sempre entrambi»).

Come si giudica «simili» (criterio del coordinatore, fissato prima di vedere i risultati), sulle prove dalla 5 in poi, cioè col brief migliorato, contratti compresi:
- le unioni vinte differiscono al massimo di due;
- nessuno dei due ha più del doppio dei rilievi medi o alti dell'altro alla prima revisione.

Se sono simili si divide. Altrimenti si portano i numeri all'utente e decide lui.
