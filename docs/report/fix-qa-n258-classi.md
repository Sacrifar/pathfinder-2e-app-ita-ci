# Fix QA n258: Spadaccino, Psichico, rune, elenchi

## Esito
Fatto (medio 2, bassi 5, 7, 10, 11, 12). Branch `claude/fix-qa-n258-classi`, base bb842e644.

## File e comportamento
- Panache: testo corretto (EN/IT) e nuova casella «Fallimento (fino alla fine del turno successivo)» nelle due schede. `gainPanache` ha la durata `end-of-next-turn` (2 fini turno, quello in corso compreso) e un guadagno a tempo non accorcia un Panache più lungo. Il calcolo era sbagliato per mancanza: dalle schede si otteneva solo il Panache da successo.
- Archetipo: «Azioni di Test» → «Gestisci Panache» (i pulsanti servono); stesso titolo nella scheda di classe al posto di «Simula Guadagno Panache».
- Archetipo senza scelte: riga «Stile: Non scelto» (`featPlanChoices.ts`).
- Psichico: capoversi nelle sei descrizioni italiane, «Superficiale» maiuscolo, etichetta della linguetta con `badge-nocase`.- Rune: «• comune» (armi, armature, scudi).
- Elenchi: pallini e numeri solo in `.rich-description-list`.

Regola: Player Core 2, tratto Spavalderia (txt riga 9953) e Panache (9792): successo = Panache; fallimento non critico = solo fino alla fine del turno successivo; a fine incontro si perde; il Finalizzatore lo consuma. `description`: «when an encounter ends, you lose panache».

Altri lettori controllati: `turnEffects.tickPanache`, `situationalToggles` (solo successo e spegnimento), `RestModal`, `swashbucklerArchetype`.

Revisione #597 (bassa): nell'archetipo «Ottieni Panache» si disattiva solo col Panache pieno; col Panache a tempo resta attivo. Test `qaN258Classi.dom.test.tsx` › «Archetipo: «Ottieni Panache» resta attivo…», visto rosso prima del fix.

Aggiunta del coordinatore (decisione utente 2026-12-08): «Dead Vault» = «Cripta dei Morti» in Conoscenze, titolo e testo dell'Incarnazione Planare, descrizioni di Volnagur e Sorvuth-Ka, glossario. Chiavi inglesi invariate. Cambio di soli testi: nessun test nuovo. Da ricontrollare: scheda dello Shade (Dead Vault), Conoscenze e capacità.

## Comandi eseguiti
- `npx tsc -b`: pulito.
- 70 file di test dell'area (maxForks=2): vedi sotto.
- test:guardie: verde in 399 s dopo il merge di origin/lavoro/migliorie-6.
- Orfani delle creature (summon, bestiario, descrizioni): 3 file, 5 test verdi.

## Checklist
1 sì (test nuovo rosso prima). 2 sì. 3 sì. 4 n.a. 5 n.a. 6 n.a. 7 sì (nulla di derivato salvato). 8 no: mobile non provato nel browser. 9 sì (guadagno doppio coperto). 10 sì. 11 sì. 12 sì. 13 n.a. 14 sì. 15 sì. 16 sì.

## Test visti rossi prima del fix
- `qaN258Classi.test.ts` › «dura fino alla fine del turno successivo…» e «capoversi e «Superficiale» maiuscolo». `qaN258Classi.dom.test.tsx` › «Stile: Non scelto» (rosso togliendo la riga del fix). «non accorcia…» (ora con `end-of-turn`) e «Onda Oscillante: più capoversi» scritti dopo il codice, non visti rossi.

## Misure CSS
- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; regola in `desktop.css` accanto a `.rich-description-list`, perché è la regola comune delle descrizioni, non di una classe.
- 1440 e 375: non misurato: nessun browser. Cambiano solo i marcatori, dentro il padding già presente.

## Da ricontrollare nel browser (1440 e 375)
- Spadaccino › Panache: spunta «Fallimento», premi Rotolare Attraverso: «Hai Panache»; il testo della durata cita successo e fallimento.
- Archetipo Spadaccino senza stile: in alto «Stile: Non scelto»; linguetta Panache: «Gestisci Panache».
- Psichico, L'Afferrare a Distanza: etichetta della linguetta senza «A Distanza» maiuscolo; descrizione nel piano a capoversi.
- Scheda rune di un'arma: «• comune».
- Una descrizione con elenco: pallini visibili.

## Non verificato
Browser e mobile. La scheda non dice se il Panache in corso è a tempo; la scadenza cala solo con l'iniziativa della sessione GM (senza sessione si spegne a mano).

## Advisor
1 consultazione: selettore degli elenchi più specifico, capoversi anche per l'Onda Oscillante, test a schermo.
