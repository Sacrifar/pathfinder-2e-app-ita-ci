# QA lotto R3 (verifica di #253 tiri in attesa e #254 regole K16, con login)

Base: `origin/lavoro/migliorie-6` a 13fcc791d. Branch `claude/qa-lotto-r3`. Porte 5181 (GM «Fabio Gatti») e 5182 (giocatore «Sacrifar»), dati rigenerati (invariati); server riavviati due volte (il primo restava a servire i file del branch precedente: `featGrantedActions.ts` senza `getHeritageGrantedActionNames` finché non li ho fermati e riavviati). IT. Login validi, nessuna credenziale inserita. Sessione di prova esistente E86D9732 (GM dentro, giocatore «QA-K Mago» collegato). Solo report: nessun fix al codice. Pannello nascosto, tutto letto dal DOM. Larghezza: 1440 = pannello a 1024 reali; 375 = emulazione mobile; per alcune righe il pannello era a 664 (layout mobile), vedi note.

## R3a: tiri dopo ricaricamento (giocatore 5182, registro del GM a 5181, «Tiri della sessione»)

Il tiro in attesa dei dadi 3D sta in `sessionStorage['pf2e-pending-rolls']` (non in localStorage). Il registro del GM è letto ogni 4 s.

| # | Riga | Esito | Tempi e valori |
|---|---|---|---|
| 1a | Tiro (Intimidire, scheda `qa0k-mago`) e ricarica subito | OK | Click alle 22:57:37, nello store in attesa «Intimidire, total 19»; ricarica dopo 0,4 s. Il GM aveva 27 tiri alle 22:57:37 e 28 alle 22:57:41 (entro 4 s dalla ricollegazione): «Intimidire · PUBBLICO · = 19 · 1d20+0 [19]», stesso valore. Osservato altri 24 s: resta 28, nessun doppione |
| 1b | Tiro normale senza ricarica | OK | Medicina alle 22:58:15,6: GM da 28 a 29 alle 22:58:19 (≈4 s): «= 23 · 1d20+4 [19]», una volta (osservato 20 s). Anche Atletica e Arcano prima: una volta ciascuno |
| 1c | Due schede del giocatore aperte | OK | Seconda scheda `qa0k-mago` su 5182. Furtività tirata nella seconda (22:59:01,1) e Diplomazia nella prima con ricarica subito (22:59:02,4): GM da 29 a 31 alle 22:59:06, «Furtività = 23 · 1d20+5 [18]» e «Diplomazia = 2 · 1d20+0 [2]», valori uguali ai tirati (Diplomazia 2 era il totale nello store in attesa), una volta ciascuno, nessun cambio nei 20 s dopo |
| 1d | Trappola dei 15 s a pannello nascosto | – | Qui i dadi sono atterrati in ≈4 s anche a pannello nascosto, quindi non ho aspettato di più; i tiri senza ricarica sono arrivati comunque |

## R3b: regole K16

| # | Riga | Esito | Larghezza | Testo / numeri esatti |
|---|---|---|---|---|
| 2a | Nano Cuore Elementale L9 con Energy Blessed | OK | 1440 e 375 | Azioni → «Emanazione di Energia · Talento»: «Infliggi 6d6 danni da fuoco a tutte le creature adiacenti (Tiro Salvezza Riflessi base usando la tua CD di classe o la CD dei tuoi incantesimi…)»; fuoco = scelta del retaggio |
| 2b | Stesso nano senza il talento (L9) | OK | 1440 e 375 | «Infliggi 5d6 danni da fuoco…» |
| 2c | Nano con il talento a livello 11 | OK | 1440 e 375 | «Infliggi 8d6 danni da fuoco…» |
| 2d | Elfo con Elemental Wrath (fuoco), L5 | OK | 1440 e 375 | Incantesimi → Incantesimi innati: «Spruzzo Acido · 9 m · 2d6 + 1 · ∞ · Lancia»; aria-label «Danni: 2d6 fuoco + 1 fuoco», icone «fuoco». Il nome resta «Spruzzo Acido» (danno e tratti di fuoco) |
| 2e | Oracolo con On Borrowed Time (mistero Tempo, L10) | OK | 1440 e 375 | Azioni → «Tempo Preso in Prestito»: Cursebound 1: «subisce 3d6 danni persistenti da mentale…»; Cursebound 2: «subisce 4d6…»; Cursebound 3: «subisce 5d6…» (a 375 con Cursebound 3: 5d6). Il testo statico «aumentano a 4d6 / 5d6» resta nella frase seguente |
| 2f | Alchimista con Artokus's Fire e Fuoco dell'Alchimista (Inferiore) | OK, con una nota | 375 (e 664) | Scheda → Attacco, Colpo «Fuoco dell'Alchimista (Inferiore)» (bomba con `wielded`): pulsanti «Danno persistente 1d4 fuoco - Fuoco di Artokus (+1d4 fuoco persistente)», «Danno persistente critico (×2) (1d4) ×2 fuoco - Fuoco di Artokus…», «Danno persistente triplo (×3) (1d4) ×3 fuoco - Fuoco di Artokus…». Nessuna casella: il persistente è un tiro a parte, non un'aggiunta sempre attiva al totale (il totale resta «DANNI: 1d8»). Cliccato: registra «Danno persistente: Fuoco dell'Alchimista (Inferiore) - Fuoco di Artokus (+1d4 fuoco persistente) · 1d4 fuoco persistente [1] · SOLO GM» nel registro |

## Anomalie fuori lista (una riga l'una, non indagate)
1. Alchimista, bomba: nel Colpo ci sono solo i tre pulsanti del persistente, nessun pulsante per il danno diretto «1d8» (compare solo come testo «DANNI: 1d8»).
2. Nel pannello situazionale e nella casella dei modificatori del Colpo non c'è una spunta «Fuoco di Artokus» come descritto nel report del lotto: il persistente compare come tiro a parte (vedi riga 2f); non l'ho confrontato con l'intenzione del lotto.
3. Il dev server avviato nella sessione precedente serviva ancora i vecchi file dopo il cambio di branch (`featGrantedActions.ts` senza la nuova funzione); riavviarlo ha risolto.
4. Prima del riavvio il nano non mostrava l'azione (stesso motivo): nessuna anomalia dell'app.

## Dati di prova (da cancellare)
Nuovi (localStorage dell'account GM, 5181): `qa0p-nano`, `qa0p-nano-senza`, `qa0p-elfo`, `qa0p-oracolo`, `qa0p-alchimista`. Nella sessione E86D9732: 9 tiri nuovi di «QA-K Mago» (Arcano, Atletica, Intimidire, Medicina, Furtività, Diplomazia, più quelli dei giri precedenti) e un tiro «SOLO GM» del Fuoco di Artokus. Restano quelli dei giri K, L, L-2, L3, L4, R1, R2 (`qa0k-*`, `qa0l-*`, `qa0m-*`, `qa0n-*`, `qa0o-*`, il mostro «QA Goblin»; account giocatore `qa0k-mago`).

## Non verificato
- Pannello situazionale a 1440 per il Mago/alchimista (il pannello era a 664 durante le prove dell'alchimista).
- Tiro dei danni con dadi 3D a pannello nascosto oltre 15 s; ricarica dopo oltre 5 minuti (tiro scaduto); ricarica con sessione diversa.
- Nessun `check:delegato`, nessun test: solo QA nel browser.
