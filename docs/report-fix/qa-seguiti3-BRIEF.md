# Brief: QA dei seguiti 3 (2026-11-13)

QA, solo report: nessun fix, nessuna modifica a `src/`. Kit e metodo: `docs/QA-PLAYBOOK.md` (leggilo prima), più `docs/LEZIONI-AGENTI.md`. Per fixture e modo di seminare i PG riusa quanto già scritto in `docs/report-fix/qa-seguiti.md` e `docs/report-fix/qa-seguiti-2.md` (non rifare la ricerca). Cosa è cambiato: `docs/report-fix/seguiti3-{a,b,c,d}.md`.

- **Coordinatore** (unico destinatario di report e domande): la sessione che ti ha avviata ("parent"). A budget finito: salva il report parziale e manda subito un messaggio.
- **Stato**: worktree condiviso, branch `fix/seguiti-3` (punta `4bf64759`, l'oggetto del test). Nessuna sessione in scrittura. Niente git che scrive.
- **Ambiente**: dev server sulla porta **5216** (chiudilo alla fine e verifica che la porta sia libera), un solo Chromium, lingua **italiano**. Desktop **1440×900 impostato esplicitamente**; 375×812 solo dove indicato.
- **Personaggi**: seminati in `localStorage` da JSON/fixture modificate via script; i talenti oggetto del test si scelgono dall'interfaccia quando il percorso lo dice.
- **Lista chiusa**: niente esplorazione libera; anomalie di passaggio in "Fuori lista", una riga.
- **Budget**: non indagare le cause; per ogni percorso al massimo due tentativi di preparazione, poi "NON PROVATO" con il motivo e avanti.
- **Report**: `docs/report-fix/qa-seguiti3.md`, scritto percorso per percorso appena concluso (esito OK/KO/NON PROVATO, passi, atteso/osservato, screenshot, file sospetto, gravità), più errori di console.
- **Lista dei passi**: `update_plan` passo per passo (piano completo al primo messaggio).

## Percorsi
- **R1 Chimera Flail, opzioni e danno (desktop).** Scheda → Armi → aggiungi "Flagello della Chimera" → Opzioni arma: i due select dicono "Tipo di danno della testa di drago" e "Testa" (non "Scelta"). Anteprima nel modale con testa Drago = perforante. Testa Drago + Fuoco → riga DANNI della card "perforante"; Leone: perforante; Capra: contundente. Il tiro Danno con testa Drago usa "perforante" nel titolo/colore dei dadi base.
- **R2 Chimera Flail, condizioni.** Stessa arma, tick "+1 Fuoco": Drago "non: Soffio Esplosivo usato"; Leone "non: Piroetta all'Assalto" / "… usata"; Capra "Ultima azione: Muoversi di almeno metà Velocità", "Corna all'Attacco", "non: Corna all'Attacco usate". Nessun termine inglese. A 375×812: solo apertura delle opzioni e scelta della testa.
- **R3 Esecutore Virtuoso.** Bardo con Esecutore Virtuoso: la scelta offre Recitazione, Commedia, Danza, Tastiere, Oratoria, Percussioni, Canto, Archi, Fiati; scelta "Recitazione" → pannello situazionale "(Esecutore Virtuoso; solo se: Azione: Esibirsi: Recitazione)".
- **R4 Perfect Ki.** Slot con Student of Perfection Dedication: menu della scuola = Fiamma Vigile / Onde Indomite / Vento Dispiegato / Ferro Dipanato. Ripeti l'apertura del menu a 375×812.
- **R5 Conoscenza Magica.** Dettaglio nel browser talenti e avviso "Prerequisiti mancanti" con una build che non lo soddisfa: testo tutto in italiano.
- **R6 Riserva focus.** Guerriero di 4° con Blessing of the Sun Gods: spendi il punto focus, scendi a 3°, ricarica la pagina, risali a 4° → resta 0/1; Riposo e Refocus → 1/1. Poi un Champion (focus dal 1°): scendere e risalire non cambia la riserva.
- **R7 Pannello situazionale.** (a) Scheda con Focus Anti-Meccanico (Maresciallo dello Scudo): "Scelte giornaliere" con "Nessuno / Adamantio / Ferro freddo / Oricalco" (Oricalco solo dal 18°); la riga "+2d6" NON compare nel pannello generale. (b) A 375×812: Web Walker, dopo la scelta "Ragnatele" la riga è leggibile e utilizzabile, nessuno scorrimento orizzontale.
- **R8 Testi italiani.** Modale Evocatore, tab Eidolon Bestia/Elementale/Fatato/Pianta/Sciame: "Tradizione: primordiale"; riquadro PF condivisi: "un'unica riserva". Dettaglio di un talento del Necromante (Sifone del Vuoto o Fondere i Resti) e di un incantesimo sepolcrale (Grido Mortale): "schiavo/schiavi", niente "servitore"/"thrall".
