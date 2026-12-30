# QA mobile del lotto (375x812, italiano)

Porta 5212, Chromium headless con touch, profilo persistente. Fixture: `F-guerriero-monk-dedication-L16.json` (P1). Screenshot in `C:\Users\sacri\AppData\Local\Temp\claude\0a40d0c885f121c4\d037041e-3797-413a-9d20-a71dce645032\scratchpad\qa\shots\`.

### P1 — Selettore talenti: avviso "Altri risultati in un'altra scheda"
- Esito: OK (con una nota cosmetica)
- Passi: 1) fixture F, scheda a 375 px 2) ultimo slot "Talento di classe" 3) cerca "Avanzat" 4) tocco su "Talenti di archetipo (1)" 5) ricerca "Armi".
- Atteso / osservato: l'avviso è leggibile e va a capo; il link è un `button` e il tocco porta alla scheda giusta (da Classe a Talenti di archetipo, con "Kata Avanzato"; poi l'avviso rimanda a "Classe (1)"). Con "Armi" l'avviso offre "Dedizioni (2)". Nessun overflow orizzontale (scrollWidth 375). Nessun errore in console. Nella ricerca c'è un solo link per volta, quindi "più link in una riga" non provato.
- Osservazioni: (a) tra l'avviso e la prima riga dei risultati resta un vuoto di circa 130 px (cosmetico); (b) la quinta scheda dei filtri esce dal bordo destro, è una striscia con scorrimento orizzontale (voluto, non riportato come overflow).
- Screenshot: shots/p1-lista.png, shots/p1-armi.png
- File sospetto: n.d. (selettore talenti, stile del blocco avviso)
- Gravità: cosmetica

### P2 — Dettaglio divinità (PROFILO > "+ Seleziona")
- Esito: OK per il layout; KO parziale per l'inglese residuo
- Passi: 1) fixture F, tab PROFILO 2) "+ Seleziona" 3) cerca e apri Abadar, Asmodeo, Pharasma 4) scorro il dettaglio fino in fondo con la rotella. Il selettore è raggiungibile da qualunque classe, non serve un chierico.
- Atteso / osservato: Fonte, Santificazione, Attributo, Arma, Domini, Sfere di influenza, Simbolo, Animale sacro, Colori sacri, Editti, Anatema stanno nella larghezza e vanno a capo (scrollWidth 375, nessun elemento oltre il bordo). Etichette in italiano. Inglese residuo: (a) il testo descrittivo in fondo (es. "Abadar is worshipped among most...", Asmodeo, Pharasma); (b) "Incantesimi del chierico" con i nomi in inglese ("Illusory Object, Creation, Planar Palace"; "Charm, Suggestion, Mislead"; "Mindlink, Ghostly Weapon, Vision of Death"); (c) nell'elenco compare "Atheists and Free Agents"; (d) il sottotitolo riporta "Pathfinder Lost Omens Divine Mysteries" (nome del libro, accettabile).
- Altro: sotto il modale si vede un secondo "+ Seleziona" semi-oscurato (è il pulsante della pagina dietro, il modale non copre tutta l'altezza); l'etichetta "Domini" resta schiacciata a sinistra nei box con i tag a capo. Nessun errore in console.
- Screenshot: shots/p2b-Pharasma-3.png, shots/p2c-Abadar-1.png, shots/p2c-Abadar-2.png
- File sospetto: src/components/desktop/DeityBrowser.tsx (descrizioni e incantesimi non tradotti), src/data/deities.ts
- Gravità: bassa (inglese), cosmetica (resto)

### P3 — Signature Synergy (Summoner Dedication, L14)
- Esito: OK
- Passi: 1) fixture nuova `H-guerriero-signature-synergy-L16.json` (Summoner Dedication L2, Basic Synergy L4, Advanced Synergy L6, Signature Synergy L14) 2) riga "SINERGIA DISTINTIVA — SCEGLI UN TALENTO DI EVOLUZIONE" 3) scelgo Forma Aerea e Accetta 4) ricarico la pagina e riapro la scheda.
- Atteso / osservato: il modale elenca 4 opzioni in italiano (Forma Aerea, Forma Scavatrice, Sensi Sempre Vigili, Stazza Massiccia). Dopo la scelta la riga mostra "Forma Aerea" e compare il talento concesso "Forma Aerea" (slot "Talento libero"). Dopo il reload la scelta è ancora lì (salvato `signature-synergy.choices` e il talento `airborne-form` concesso). Nessun overflow, nessun errore.
- Screenshot: shots/p3-modale.png, shots/p3-reload.png
- File sospetto: n.d.
- Gravità: n.d.

### P4 — Spell Trickster Dedication (due scelte)
- Esito: KO parziale (etichetta)
- Passi: 1) fixture nuova `H-guerriero-spell-trickster-L16.json` 2) riga "... SPELL TRICKSTER 1": 7 opzioni, scelgo Armi Splendenti 3) apro la riga 2, poi Annulla.
- Atteso / osservato: la seconda scelta non offre Armi Splendenti (OK, restano 6 opzioni) e si può lasciare vuota senza blocchi né avvisi globali (OK). Però la riga della seconda scelta mostra "Scelta richiesta" come quelle obbligatorie, anche se è facoltativa ("fino a due"): contrasta con "nessun avviso".
- Screenshot: shots/p4-modale1.png, shots/p4-modale2.png
- File sospetto: src/components/ (riga di scelta dello slot nella creazione mobile; la label "Scelta richiesta" non tiene conto di `optional` da featSupplementRules.ts:404)
- Gravità: bassa

### P5 — Effetti situazionali: "Opzioni dei talenti" (Web Walker)
- Esito: OK, con inglese residuo
- Passi: 1) fixture nuova `H-guerriero-web-walker-L16.json` (Web Walker nello slot stirpe) 2) tab DIFESA, pannello "Effetti situazionali" (già aperto) 3) select "Camminatore sulla Ragnatela" con le tre voci 4) per ciascuna voce rileggo i modificatori offerti.
- Atteso / osservato: titolo del gruppo, testo d'aiuto e select (329x48 px, tutta la larghezza) non sono troncati e non sforano; la scelta cambia ciò che il pannello offre: "— nessuna —" e "Altri effetti che intrappolano" danno "+1 Circostanza – CA, Tutti i tiri salvezza" (con "nessuna" resta solo il +1 base, senza la modifica del grado), "Ragnatele" dà "+2 Circostanza – CA, Tutti i tiri salvezza" e "Modifica del grado di successo: Successo → successo critico – Tiri salvezza (Camminatore sulla Ragnatela)". Il tutto si ripristina tornando a "nessuna".
- Inglese residuo: nel pannello "+2 Circostanza – Initiative Perception" (etichetta del bersaglio non tradotta) e, con "nessuna", "solo se: Webbing" nella modifica del grado.
- Screenshot: shots/p5-opt2.png
- File sospetto: src/utils/situationalEffects.ts (etichette dei bersagli e dei predicati)
- Gravità: bassa
- Non provato: Do You Know Who I Am? (scelto Web Walker, come da lista "oppure").

### P6 — Dettaglio oggetto con modalità (Pharasmin Visor, Shawl of Seasons)
- Esito: OK per la funzione; KO parziale per l'inglese
- Passi: 1) fixture nuova `H-guerriero-oggetti-con-modalita-L16.json` (Visor e Shawl indossati e investiti, nessuna modalità) 2) tab EQUIPAGGIAMENTO, tocco sul nome 3) select della modalità (44 px di altezza, larghezza piena) 4) scelgo ogni voce e leggo Sensi / Velocità in PROFILO.
- Atteso / osservato: Visor: "Pierce the night" → Sensi "Scurovisione"; "Reveal the unseen" → "Vedere l'Invisibile"; "See through death" → "—" (nessun senso, coerente con l'oggetto); senza scelta "—". Shawl: "Spring" → Velocità 35 ft, "Summer" → 30 ft. Overflow nessuno, nessun errore in console.
- Inglese residuo: le voci della select non sono tradotte ("Pierce the night / Reveal the unseen / See through death", "Spring / Summer / Fall / Winter"); nella descrizione della Visiera "12d6 spirit danni". Provato con `selectOption` (la tendina nativa non si apre in headless): non verificato il tocco reale sul popup.
- Screenshot: shots/p6-visor-1.png, shots/p6-scialle.png
- File sospetto: src/data/translations.ts / etichette delle scelte oggetto (n.d.)
- Gravità: bassa

### P7 — Devout Magic (dedizione da campione) e cambio di divinità
- Esito: OK, con una nota sull'inglese
- Passi: 1) fixture nuova `H-guerriero-devout-magic-L16.json` (Champion Dedication L2, Devout Magic L4) 2) PROFILO: divinità Pharasma (cura) 3) CREAZIONE, riga "MAGIA DEVOTA — INCANTESIMO FOCUS": scelgo Lay on Hands 4) cambio divinità in Asmodeo (solo danno) 5) torno a Pharasma.
- Atteso / osservato: con Pharasma l'incantesimo "Imposizione delle Mani" compare tra gli "Incantesimi di focalizzazione" (tab INCANTESIMI, 1 punto focus). Con Asmodeo la tab INCANTESIMI sparisce (nessun focus) mentre la scelta resta salvata (`devoutMagicSpell: Lay on Hands`) e la riga continua a mostrare "Lay on Hands". Tornando a Pharasma l'incantesimo riappare. Nessun errore in console.
- Note: (a) il modale di scelta mostra i nomi in inglese ("Shields of the Spirit", "Lay on Hands") mentre il focus li mostra in italiano; (b) con Asmodeo la riga non dice che la scelta è inattiva (cosmetica/bassa).
- Screenshot: shots/p7-modale-pharasma.png
- File sospetto: src/utils/archetypeSpellFeats.ts (etichette dei valori nel modale di scelta)
- Gravità: bassa

### P8 — Testi: Necromante, retaggi "Custode" e "Addestrato in Battaglia", Hellknight Preferment
- Esito: OK, con inglese residuo
- Passi: 1) fixture nuova `H-necromante-L5.json` (classe Necromante; in realtà livello 16): intestazione, "Privilegi e scelte di classe", tessera "Metodo fatale" 2) fixture F: riga RETAGGIO (umano) 3) fixture nuova `H-guerriero-hellknight-preferment-L16.json` (Hellknight Dedication L2, Preferment L6, Intimidazione esperta, Atletica addestrata): riga "FAVORE DEI CAVALIERI INFERNALI — ABILITÀ A TUA SCELTA".
- Atteso / osservato: (a) intestazione e modale della classe dicono "Necromante", mai "Negromante" (cercato sul testo di tutta la pagina e dei modali: 0 occorrenze). (b) nel selettore retaggi compaiono "Umano Addestrato in Battaglia" e "Umano Custode", senza "(BB)". (c) la scelta di Hellknight Preferment offre solo "Atletica" (addestrata), non "Intimidire" (esperta); con un solo trained in scheda, senza altre abilità addestrate dice "Nessuna opzione disponibile." (corretto). Nomi italiani.
- Inglese residuo: modale classe Necromante: tab "Thrall", "Incantesimi grave", "Necrotic Bomb" (mista con "8d12 del vuoto"); descrizione del retaggio "Umano Ambizioso" in inglese (testo del Beginner Box).
- Non verificato: l'esclusione di un'abilità già esperta diversa da Intimidire (il fixture non è riuscito a dare Atletica esperta: l'incremento del livello 7 non risulta applicato); il tocco su tutte le tessere della classe.
- Screenshot: shots/p8-necro-priv.png, shots/p8-retaggi.png, shots/p8-hellknight2.png
- File sospetto: src/components/desktop/NecromancerModal.tsx e src/i18n/it.ts (etichette Thrall, "grave")
- Gravità: bassa

## Anomalie fuori lista
- La tab INCANTESIMI sparisce quando Devout Magic non è più concessa (voluto, coerente con "nessun focus").
- Nell'elenco divinità c'è "Atheists and Free Agents" in inglese (già in P2).
- Una striscia di filtri/tab sporge dal bordo destro per scorrimento orizzontale in più modali (nessun overflow di pagina).

## Non verificato
- Il tocco reale sulle `select` native (headless: `selectOption`).
- "Do You Know Who I Am?" (P5, provato solo Web Walker) e più link nell'avviso di P1.
- Console: nessun `error` né `pageerror` in tutti gli script. Solo warning: (a) del validatore di sviluppo `[proficiency] <classe>: weapon:... reaches expert/master at level ...` (Thaumaturge, Swashbuckler, ... 28 volte ciascuno, rumore noto del dev mode, non legato ai percorsi); (b) meta `apple-mobile-web-app-capable` deprecato.

## Chiusura
Porta 5212. Fixture aggiunte (con riga nel README): `H-guerriero-signature-synergy-L16`, `H-guerriero-spell-trickster-L16`, `H-guerriero-web-walker-L16`, `H-guerriero-oggetti-con-modalita-L16`, `H-guerriero-devout-magic-L16`, `H-guerriero-hellknight-preferment-L16`, `H-necromante-L5`.
