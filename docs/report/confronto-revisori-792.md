# Confronto dei revisori sulla PR #792 (punta a2016d8c6)

Coordinatore, 2026-12-15. Stessa punta, stesso diff (`5613a7a66..a2016d8c6 -- src`).

- **Codex** (`gpt-6.3-astra`, reasoning high, prompt generico «tutti i rilievi»): 49 rilievi (1 alta, 26 media, 21 bassa, 1 cosmetica). Revisione statica: non ha eseguito Vitest (lo dice in testa all'elenco).
- **Claude** (Opus 5.5, prova cieca, brief esaustivo voce per voce + «quale guasto lascia verde ogni test», 7 subagenti per i talenti): 26 rilievi (1 media, 20 bassa, 5 cosmetica) e 5 dubbi non contati. Report: [prova-cieca-revisore-792.md](prova-cieca-revisore-792.md).

## Abbinamento

| Claude | Codex | Tema |
|---|---|---|
| R-ROG-2 | 10 | durata di Master Strike |
| R-ROG-3 | 11 | Bloody: sanguinamento persistente |
| T-ROG-1 | 22 | Sabotage: oggetto trasportato |
| T-DED-1 | 18 | Animist: Lore legate alla sintonia |
| T-2 | 33 | abilità controllate in un solo verso |
| T-3 | 36 | ammessi ed esclusi uniti |
| T-5 | 35, 37 | coppia slug/ID esistente ma della cosa sbagliata |
| T-8 | 40 | repertorio fermo al 9° rango, Magnum Opus |
| T-9 | 42 | focus autoreferenziale (Counter Performance) |
| T-11 | 47 | trucchetti contati una volta |
| G-1, G-2, G-3 | 49 | glossario nei titoli dei test |
| dubbio D-2 | 28 | Deep Lore al 19° |
| dubbio D-3 | 27 | tetto di 3 incantesimi di focalizzazione |

In comune: 13 rilievi di Claude su 26 (più 2 suoi dubbi) corrispondono a 12 rilievi di Codex su 49.

## Solo Claude (13)

R-ROG-1 (Ambushing Knockdown fuori dai talenti del Ruffian), R-BAR-1 (Bardic Lore con due nomi), T-BAR-1 (media: grado fisso scritto come situazionale), T-ROG-2 (flourish di Subtle Shank), T-ROG-3 (Steal Essence), T-DED-2 (Runelord nella Wizard Dedication), T-ROG-4 (divergenza di Inspired Stratagem), T-1, T-4, T-6, T-7, T-10, T-12 (campi che i test non confrontano).

Tipo: coerenza tra tabelle, campi dello schema, ID e livelli contro i dati.

## Solo Codex (37)

1-9, 12-17, 19-21, 23-26, 29-32, 34, 38, 39, 41, 43-46, 48.

Tipo: meccaniche scritte in prosa nelle righe (condizioni, portate, scadenze, chi agisce, minimi), formule calcolate su un caso concreto, test aggirabili.

Tre di questi sono voci che Claude ha controllato e dato **ok**:
- **1 (alta)**: formula dei PF con `classHP` già cumulativo (218 PF invece di 58 al 5°). Claude: «maxHP ok come formula».
- **2 (media)**: penalità di armatura estesa a tutte le prove di For/Des. Claude: «la nota sulla penalità di armatura è giusta».
- **4 (media)**: Necromancer Dedication mancante per l'Eldritch Trickster. Il subagente di Claude: «ne manca nessuna».

## Terza colonna: Fable (aggiunta il 2026-12-15 pomeriggio)

Fable 5.2, effort medium, stesso brief cieco di Opus, in un worktree proprio (senza i report non committati). Report copiato in [prova-cieca-fable-792.md](prova-cieca-fable-792.md) (il worktree della sessione è stato archiviato). 38 rilievi (0 alta, 11 media, 22 bassa, 5 cosmetica), 388 voci su 388, 16 minuti. Rilievi di Fable **non ancora verificati** dal coordinatore.

Differenza di metodo: Fable ha eseguito 49 guasti nelle tabelle con un suo sostituto di Vitest (`node_modules` vuoto nel worktree) e ha visto i test restare verdi; Opus li aveva solo ragionati.

| Abbinamento | Conteggio |
|---|---|
| Fable ∩ Codex | ~20 rilievi di Fable su ~21 di Codex (tra cui 2 penalità di armatura e 6 Step della Canaglia, che Opus non aveva; 9 Double Debilitation, 16 Wellspring) |
| Fable ∩ Opus | ~16 dei 26 di Opus |
| Solo Fable | ~11: 6 dado del Ruffian alterato prima, 8 Deny Advantage e il fiancheggiamento, 10 due righe di Lore dell'Animist, 14 concessioni dei racket non controllate, 15 livello dei talenti imposti dell'Avenger, 23 comune.json senza test, 24 bonus di competenza dei leggendari, 28 chiavi sconosciute, 32-33 valvole `name`/`other`, 34 «primevo», 38 «danni spirit» |

Mancati da Fable: 1 (formula dei PF, alta: «maxHP ok»), 4 (Necromancer Dedication), 5 (Summoner); e i solo-Opus Bardic Lore situazionale, Subtle Shank, Steal Essence, Runelord (tutti dati «ok»).

## Lettura

- Non è solo una questione di quantità: i due revisori hanno punti ciechi diversi e si sovrappongono per circa metà della lista di Claude.
- Il prompt di Claude era più stringente e nessuno dei due ha eseguito test, quindi lo scarto restante non viene dal metodo né da prove eseguite. Restano il modello e il modo di ragionare: Codex calcola un caso concreto per ogni formula o condizione, Claude confronta campi e fonti.
- Il rilievo più grave (PF) lo ha trovato solo Codex, su una voce che Claude aveva controllato.
- Conseguenza pratica: Codex resta il primo revisore delle tabelle (decisione del 2026-12-15 confermata). Un passaggio Claude mirato su coerenza di schema, ID e livelli porta rilievi che Codex non vede.
- Da misurare nel confronto dei tre piani del 2026-12-20: Fable con lo stesso brief cieco, e Opus con l'istruzione esplicita «calcola un caso numerico per ogni formula e condizione».
