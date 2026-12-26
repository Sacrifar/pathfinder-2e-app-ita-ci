# Test primo utente — principiante — guerriero dal livello 3 al 12 — 2026-11-18

**REPORT PARZIALE (budget di sessione finito al livello 8).** Percorsi 2-5 non eseguiti.
Obiettivo provato: portare un guerriero umano dal L3 al L12, un livello alla volta, annotando cosa non si capisce.
Profilo: principiante (mai giocato PF2e). Viewport: pane reale 1024×768 (vedi «Non verificato»: 1440 non testabile). Build: branch `qa/test-principiante-2` (da `lavoro/strumenti-test`, HEAD 3163d3c69), dev server porta 5184. UI in inglese di default.

## Esito in breve
Il guerriero è stato portato da L1 a L8 (livelli 1-8 compilati; L9-L12 non provati). Ogni salita di livello funziona e le scelte si fanno, ma un principiante non è mai guidato: dopo il «+» non succede nulla di visibile, le scelte nuove compaiono solo come «Not Selected» in una barra lunga 20 livelli che non scorre da sola. Nessun errore bloccante incontrato; console non controllata (percorso 5 non eseguito).

Stato lasciato: personaggio «Unknown Adventurer», guerriero umano (Skilled Human/Warrior), L8, nel localStorage del browser integrato su origin `localhost:5184`; L8 ha class feat e skill feat ancora vuoti, L7 skill increase e general feat vuoti.

## Problemi (ordinati per gravità)

- **UX-01 — fastidio/grave — nessun segnale dopo «Level Up»**. Dove: scheda, «+» accanto a LEVEL. Passi: dal L3 premere «+». Atteso: indicazione di cosa c'è da scegliere (messaggio, scroll, badge). Osservato: nessun toast, la barra livelli non scorre ai nuovi slot (scrollTop invariato 344 dopo L3→L4), nessun contatore globale «N scelte da fare»; i PF salgono (47→60) senza spiegazione. Perché si perde: non sa che ci sono talenti/abilità da scegliere né dove. Suggerimento: dopo il Level Up, scorrere al livello nuovo e mostrare «N scelte da fare al livello X».
- **UX-02 — fastidio — la finestra «Class Feat» / «Feats» non dice per quale livello si sceglie**. Il titolo è solo «Class Feat» (invece «Skill Increase - Level 3» e «Level-Up Boosts - Level 5 (0/4)» lo dicono). Si apre con un filtro «All Levels» e mostra talenti di tutti i livelli, anche quelli oltre il proprio. Suggerimento: titolo «Class Feat — Livello 4» e filtro predefinito sul livello massimo consentito.
- **UX-03 — fastidio — tab della finestra talento di classe senza spiegazione**. Da L4 compaiono i tab «Class 40 / Dedications 204 / Archetype feats 3 / Class archetypes 13 / All 260». Un principiante non sa cosa siano dedications/archetipi e che «Dedications» (204 voci) è un'altra strada (multiclasse). Icone azione (rombo, frecce, freccia curva) e tag «Legacy», «Uncommon» senza legenda.
- **UX-04 — fastidio — talenti con prerequisiti non soddisfatti sembrano normali**. Nella lista abilità (L8) «Intimidating Prowess» ha solo un ⚠ davanti e un bordo arancione; il motivo («Missing prerequisites: expert in Intimidation», in rosso) si vede solo aprendo il dettaglio. Si può comunque selezionare? Non provato (il pulsante Select è rimasto non cliccato). Suggerimento: motivo breve già nella riga e blocco/avviso chiaro alla conferma.
- **UX-05 — fastidio — etichette fuorvianti sulle scelte figlie**. Dopo Assurance compare «ASSURANCE — SKILL TRAINING» (in realtà: per quale abilità vale Assurance). Dopo General Training «GENERAL TRAINING — FEAT». Dopo Natural Ambition «NATURAL AMBITION — FEAT»: non è chiaro che sono scelte collegate al talento sopra. Al momento della scelta il badge arancione «Choice required» è l'unico indizio.
- **UX-06 — cosmetico/fastidio — gergo del piano di crescita**. Testi come «Choose the granted options in the child slots of the build plan» (eredità, background, formazione abilità) usano «child slots» e «build plan», che l'utente non conosce.
- **UX-07 — fastidio — la lista Heritage mescola eredità umane e di altre ascendenze** (Aiuvarin, Ardande, Beastkin, Changeling…) e usa il suffisso «(BB)» non spiegato (es. «Battle-Trained Human (BB)»).
- **UX-08 — fastidio — «Weapon Mastery group» senza spiegazione operativa**. Testo: «you become a master with its simple and martial weapons (expert with advanced)». Nel menu 17 gruppi (Axe…Sword) senza esempi di armi; il personaggio non ha ancora armi (percorso 2 non provato), quindi non sa quale gruppo gli serve. Dopo la scelta i riquadri «Simple / Martial» restano a E (+12) senza segno visibile del gruppo scelto.
- **UX-09 — cosmetico — sigle senza legenda** (già noto, conferma): T/E/M/L, «U», «FIGHTER DC 14», «HP 10», «DEX or STR».
- **UX-10 — fastidio — «Choice required» silenzioso su più slot dopo la creazione**: «SKILL TRAINING 3» e «LANGUAGES 1» restano «incomplete» a L1 senza avviso (già noto: scelte nuove in silenzio); confermato.

Possibile bug (da riverificare, non certo): nella finestra «Level-Up Boosts - Level 5» i clic con il mouse sulle caselle DEX e WIS non hanno registrato la selezione (STR e CON sì), mentre `click()` da script sì. Possibile effetto del ritardo degli screenshot del browser integrato (vedi sotto); non riportato come difetto dell'app finché non riprovato a mano.

## Cosa non è chiaro
- «Boost» (aumento caratteristica) non è spiegato in generale; la finestra «Level-Up Boosts» invece spiega bene la regola (+2 sotto 18, +1 da 18).
- «Situational effects» (Vicious Swing, Bravery: «success → one degree better – Will», «only if: Effect with trait: Fear») usano «degree» e «trait» senza spiegazione; appare un riquadro di effetti situazionali che non si sa se vada attivato.
- «Hero points», «Initiative context», «Dueling subsystem»: non chiari per chi non conosce il gioco.
- «Warrior of Legend (alternate feature) — Standard Fighter» nella barra livelli: non si capisce cosa sia né se serva sceglierlo.

## Cosa ha funzionato bene
- «Skill Increase - Level N» è chiara: mostra rango attuale → rango nuovo (Trained → Expert) e «Max rank at level 5: Expert»; esclude automaticamente le abilità già al massimo.
- «Level-Up Boosts» mostra l'anteprima del punteggio (16 → 18) e il contatore 0/4.
- La ricerca per vecchio nome funziona: «Power Attack» trova «Vicious Swing».
- La finestra «Formazione abilità» mostra slot, bonus INT e abilità già addestrate in grigio.
- Un clic sul nome di un'abilità apre «Skill Actions (N)» con le azioni e il rango necessario (utile, scoperto per caso).
- Le scelte obbligatorie dopo un talento (Assurance, Natural Ambition) compaiono subito come slot con «Choice required» e vengono azzerate a scelta fatta.
- Salita di livello 1→8: nessun errore visibile, PF/CA/abilità si aggiornano subito.

## Non verificato
- Livelli 9-12 (budget finito), percorsi 2 (equipaggiamento, rune, oro), 3 (scendere a 8 e risalire a 12: scelte e talenti tornano?), 4 (ricarica e tasto indietro), 5 (console del browser).
- Viewport 1440: il browser integrato con emulazione 1440×900 mostra uno screenshot ritagliato (solo l'angolo in alto a sinistra), quindi il test visivo è a 1024×768 (dimensione reale del pannello). Il layout a 1440 non è stato osservato.
- Lingua italiana: tutto il test in inglese (UI di default); il tasto «Switch to Italian» non è stato provato.
- Tutte le osservazioni sono dal browser integrato con screenshot ritardati di ~1 s: le conferme sono state fatte via lettura del DOM.

## Profilo: cosa ha cambiato
Il profilo principiante ha fatto emergere soprattutto problemi di **guida e gergo** che un giocatore esperto non vede: l'assenza di un segnale dopo il Level Up (UX-01), le finestre che non dicono il livello di cui si sta scegliendo (UX-02), i tab «Dedications/Archetype» (UX-03) e le etichette «child slots/build plan» (UX-06). Un giocatore esperto riconosce subito T/E/M/L e sa che «Assurance — skill training» significa scegliere l'abilità; il principiante no. Le finestre di scelta ben fatte (Skill Increase, Level-Up Boosts) sono quelle che spiegano la regola nel testo.

## Lezioni / strumenti (per il coordinatore)
- Lezione nuova: docs/lezioni/browser.md — il browser integrato restituisce screenshot in ritardo di ~1 s: dopo un clic attendere 2-3 s (o leggere il DOM) prima di decidere se il clic ha funzionato; clic ripetuti per «sicurezza» possono invece annullare una selezione toggle.
- Lezione nuova: docs/lezioni/browser.md — `resize_window` a 1440×900 in un pannello da 1024×768 ritaglia lo screenshot invece di scalarlo: usare il preset desktop (1024×768 reale) o ridurre.
- Lezione nuova: docs/lezioni/test.md — gli elementi della barra livelli sono `.level-section-new` / `.choice-card` (etichetta di una scelta figlia = «NOME — FEAT»); un test automatico può selezionarli per livello invece che per ordine di ricerca (un indice sbagliato mi ha sovrascritto il talento di classe del L1).
- Candidato strumento: helper di test per la barra livelli (aprire slot per livello+etichetta, cercare un talento, confermare) in `scripts/qa` per evitare di cliccare per coordinate.
