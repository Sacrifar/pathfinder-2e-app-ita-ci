# QA 28 · Ladro · Codex

## Esito

**31 righe** nelle combinazioni richieste. **13 OK · 15 DIF · 3 Ricetta errata · 0 NP**. Le 15 righe DIF condividono cinque difetti. In 14 righe fallisce solo il controllo comune sul layout o sui bersagli. In L12 cambia il modo di mostrare il conteggio. Nessuno scostamento nei valori di gioco verificabili.

Base `88f0fb8ed722a56623c81626a1f9bc0c53261412`, ramo `claude/qa-28-ladro-codex`. Vite locale su 5196, Chromium Playwright 1.64.1, nessun accesso a un account. Riferimento [Blocco 1](qa-28-ricette.md#blocco-1-ladro). Le lettere dei nomi degli scatti in `ladro28/shots/` indicano **a** 1440×900 IT, **b** 1440×900 EN, **c** 375×812 IT e **d** 375×812 EN (scheda Nuova). Le ripetizioni usano nuovi profili. Ogni riga riparte dalla fixture con sostituzione, salvo le continuazioni.

| Riga | Dove | Esito | Osservato |
|---|---|---|---|
| L1 | abcd | DIF | 9 → 10 → 15 → 10 → 15, rispettivamente 2/4/4/4/4 voci e massimo 1/1/2/1/2. Al 10° resta Indebolito, al 15° torna anche la precisione con la frase sulla rimozione doppia. Suggerimento dal 10°. Sul Pugno 0/1/1/1/1 spunte specifiche, spente. Tiro rapido a 375 sotto 44 px (D1). |
| L2 | ad | DIF | Pugno +25/+21/+17, 1d4+9. Con le tre spunte, 3d6 + 2d6 e promemoria Indebolito, modificatore +9. Totali IT 28 / EN 31. Riarmati solo i 2d6 e tolta la scelta in classe, riapertura con la spunta intatta (L1dr-L2-riaperto.png). Una sola aggiunta al primo tiro (16 in entrambe le lingue), nessuna al secondo (10 / 12). D1 a 375 e D2 a 1440. |
| L31 | abcd | DIF | Katana +26, 1d6+10. Scelte critica e sanguinamento, testo completo dei quattro esiti. Sull’arma Tempra CD 35, Rallentato 1/2 o Paralizzato, solo sul critico. Una spunta di precisione, sanguinamento separato 3d6 una volta. Totali del persistente a/b/c/d 13/13/12/8. Nella replica a, (1d6+10+2d6) ×2 + 1d8 = 43. D1, D2. |
| L3 | ad | DIF | Spada Corta +13/+9/+5, 1d6+4 con Des, furtivo 2d6. Critico (1d6+4+2d6) ×2 = 36 / 32. D1, D2 e campo AC 72 × 29 su d (D3). |
| L4 | ac | DIF | Katana +12/+7/+2. A una mano 1d6+3, spunta Attacco Furtivo 2d6. Con 2H 1d10+3, resta solo Attacco Improvviso. Tiri 4 → 6 e 8 → 6. D1, D2. |
| L5 | ad | DIF | Aggiunte da Armi e impugnate una alla volta. Mazza +12 e 1d6+3 con furtivo 2d6, Spada d’Arme +12 e 1d8+3 con la sola voce Attacco Improvviso. Scatti L5ar-danno1-clear.png e L5dr-arma1.png. D1, D2. |
| L6 | abcd | OK | Q06 senza racket. Avviso «Non hai ancora scelto il Racket» e pulsante «Scegli il Racket», che apre le sei opzioni del piano. In EN «You have not chosen a Racket yet» e «Choose the Racket». Furtivo usabile, 3d6. |
| L7 | abcd | OK | Picchiatore → Furfante. Inganno e Diplomazia addestrate +7, Intimidazione non addestrata +0. Panoramica e Racket concordi su «fine del tuo prossimo turno», successo per i propri attacchi in mischia e critico per tutti quelli in mischia, anche in EN («against all melee attacks until the end of your next turn»). |
| L8 | ad | OK | Stratega. Società addestrata +10. Arcano +10 poi +3 non addestrata, Natura +0 poi +7 addestrata. Identificazione con Ricordare Conoscenze e critico per 1 minuto contro i propri attacchi, senza limite alla mischia. |
| L9 | ad | DIF | Prima avviso e nessun furtivo con la Spada d’Arme. Con Iomedae, Orco 0/1 → 1/1 → 0/1. Spada +12, 1d8+3 con furtivo 2d6 contro preda impreparata, Pugno senza vincolo di preda. Testo «devi designarlo come preda solo se l'arma preferita non è già ammessa». Dedizione al 2°, Intimidazione +7, Religione +7 e Furtività +11 addestrate. D1 su d. |
| L10 | ac | Ricetta errata | Solo cinque opzioni più la voce vuota, Mago selezionato. Nessun Bardo. La frase sui prerequisiti è corretta. Vedi fonti sotto. |
| L11 | ad | OK | Q29, Classe su Forza in Aumenti di attributo. For 18 Des 18, CD di classe Canaglia 21 sia sulla scheda sia sulla stampa aperta dal Menu. Tre pagine in entrambi i PDF. Verificato anche c per proseguire con L12. |
| L12 | ac | DIF | Dopo Stratega, il telefono mostra 8/9 → 9/9. A 1440 IT appare un «1» residuo e poi scompare, senza frazione (D4). Entrambe le anteprime offrono DES, Classe 1/1, Des 19. Applicando senza modifiche e riaprendo, Des 19. |
| L13 | abcd | DIF | Altezze delle quattro etichette cliccabili in px, a/b 44,44,44,60 su 726 di larghezza, c 44,44,60,108 e d 44,44,44,84 su 319. Aree contigue senza sovrapposizioni, quadratini e testi distanziati. Quarta leggibile fino ad Andare in Copertura / Take Cover. Katana con la sola voce breve «Debilitazioni Metodiche – scudo e copertura (solo se: Impreparato)» e nessun +2d6. D1. Scatti L13c-copertura.png e L13d-copertura.png. |
| L14 | ad | DIF | CSS1 al 19°, 4d6, Colpo Magistrale / Master Strike CD 40. Tutti e quattro gli esiti leggibili fino all’immunità per 1 giorno. Pugno +30, 1d4+10. D1 su d. |
| L15 | bc | OK | A 16/17/10 la linguetta riporta 3d6/4d6/2d6. Sbloccato / Unlocked solo ai livelli raggiunti fra 1, 5, 11 e 17, anche scendendo. |
| L16 | ad | DIF | Avvelenare Arma 5/5 → 4/5. Katana con +1d4 veleno, tiri 7 e 10. Veleno esaurito, poi Riposo lungo e di nuovo 5/5. D1, D2. |
| L17 | ac | OK | Alleati da 0/5 a 5/5, usati da 0/5 a 5/5. Riducendo gli alleati gli usati scendono insieme fino a 0/0. Più disabilitato al massimo, meno a zero, pulsanti 44 × 44. |
| L18 | ad | DIF | Combustione / Ignition +8, a distanza 3d4 fuoco, +1d6 Attacco Furtivo (incantesimo) / Magical Trickster. Al 3° +7 senza spunta, Imbroglione Magico resta al 4° nel piano ed è assente dai talenti attivi. Scatti L18d-tiro4.png, L18d-tiro3.png e L18d-piano.png. D1, D2. |
| L19 | abcd | OK | Con variante attiva, 1/1 per ciascuno dei gradi 1, 2 e 3. Novizio di Incantesimi da Mago attivo al 4°, solo Dedizione del Mago al 10° segnala «Talento già acquisito. Scegli un altro talento». Spenta, spariscono i tre slot, il 4° e il 10° sono barrati e la concessa del 1° resta attiva (L19c-talentifalse.png). |
| L20 | ac | Ricetta errata | Anche qui cinque opzioni più la voce vuota, Mago selezionato. Nessun Animista con Saggezza +0. Vedi fonti sotto. |
| L21 | ad | OK | Scegliendo Arcano lo si esclude dalla seconda lista. Scelta Società, scompare dalla prima (replica L21dr.log, EXCLUSIVE). Nel dettaglio della reazione «Arcano ↔ Società» / «Arcana ↔ Society». Scatti L21ar-dettagli.png e L21d-dettagli.png. |
| L22 | ac | OK | Tre partenze distinte per ciascuna larghezza. Senza Aldori sparisce Duello, restano Diavoli e Navigazione leggendarie +32 e Robustezza. Togliendo il 13° si perde solo Robustezza, togliendo il 17° solo Navigazione. Le altre Sapienze concesse restano leggendarie +32. |
| L23 | bc | OK | 0/9 → 2/9 → 1/9, riaperto con la sola Natura. Vendicatore include Furtività / Stealth e aggiunge l’arma preferita contro la preda. Truffatore Mistico permette di ignorare solo il requisito di livello. Scatti L23c-avenger.png e L23b-eldritch_005ftrickster.png. |
| L24 | ac | OK | Né Picchiatore né Stratega aggiungono Attributo chiave. CD Guerriero 21 con For 19 (+4), Canaglia 19 con Des 14 (+2). Entrambe in Meccaniche di classe anche dopo il cambio. Scatti L24c-mastermind.png e L24c-meccanichemastermind.png. |
| L25 | ad | DIF | Pugno +14/+10/+6 e 1d4+4, furtivo 2d6 offerto e niente Colpo Debilitante. D1 su d. |
| L26 | abcd | DIF | In tutte e quattro le combinazioni, attacco +13, tre pulsanti del danno disabilitati senza furtivo. Aggiunti 3 fuoco, compare il furtivo 2d6 e i tiri danno 3 e 6. Con Inno di Coraggio / Courageous Anthem +14, 4 e 8. Rimosso l’extra, tre pulsanti disabilitati e niente furtivo. D1, D2. L26br-inno-c-clear.png e L26br-fine.png. |
| L27 | abc | OK | Menu → Stampa. In tutti e tre i PDF 3 pagine con contenuto. Katana +12/+7/+2 e 1d6+3, CD Canaglia 21. Armi semplici, da guerra e senz’armi E, armature leggere e medie A (T in inglese). Anteprime L27ar-stampa.png, L27b-stampa.png e L27c-stampa.png, altezza 1119 px per pagina senza eccedenze. |
| L28 | abcd | DIF | Inganno / Deception +7 sulla riga Abilità e nel tiro, con totali a/b/c/d 16/23/10/18. La finestra riporta titolo e testo di Mentire / Lie nella lingua selezionata, senza ripetere il +7. Fondo raggiunto a 14/0/315/266 px di scorrimento. Su b il testo sta già tutto nella finestra. Intestazioni cliccabili sotto i 44 px su c e d (D5). |
| L29 | ab | OK | Dal + del livello, Maiusc+Tab fino al nome della classe e Invio. Tab da Panoramica e Racket ad Attacco Furtivo, Invio, Tab su Talenti e poi Indebolito 1. Spazio passa da deselezionato a selezionato. Fuoco visibile (bordo 2 px) sempre interno. Esc lascia zero finestre e riporta il fuoco su Canaglia / Rogue. L29ar-spazio.png e L29br-esc.png. |
| L30 | cd | Ricetta errata | Quattro linguette, tutte aperte, 11 sezioni della scheda e Riposo. Titoli e nomi dei sei talenti leggibili. «Attacchi senz'armi agili o accurati» e «Agile or finesse unarmed attacks» (L30c-fine2.png, L30d-fine2.png). Vedi sotto. |

## Difetti per gravità

### Alta secondo L12 · D4 · Contatore degli aumenti, 1440 IT

L11 → L12, scegliere Forza per la classe e applicare. Cambiare in Stratega e aprire il 1° livello. La tessera mostra «1» residuo anziché 8/9. Riaprire e applicare la proposta senza cambiamenti. Il numero sparisce anziché passare a 9/9. Scatti `L11a-prima.png` e `L11a-dopo.png`, replica `L12ar-prima.png` e `L12ar-dopo.png`. La gravità è quella della riga L12. È una differenza di presentazione rispetto all’atteso, senza perdita di aumenti. `src/components/desktop/LevelSidebar.tsx:279-285` mostra la differenza solo se positiva. La frazione richiesta è presente sul telefono in `src/components/mobile/MobileCharacterSheet.tsx:102`.

### Bassa · D1 · Tiro rapido, 375 IT ed EN

Aprire un Colpo, per esempio il Pugno di LV9, e scorrere in fondo ai dadi. Tutti e sei i pulsanti d4–d20 misurano 99,66 × 41 px, anche dopo averli portati completamente in vista (atteso minimo 44 × 44). Ripetuto su profili nuovi. Le azioni dell'arma raggiungono 44 px. Scatti `L1cr-pugno1-quick.png`, `L1dr-L2-tutti-clear.png`. Probabile origine in `src/styles/components.css:3832` e `src/styles/mobile-character-sheet.css:577`, dove il minimo riguarda le azioni dell'arma.

### Bassa · D2 · Testo tagliato nel pulsante di cancellazione, 1440 IT ed EN

LV9 al 15°, aprire Pugno, tirare il danno con le tre spunte di L2. A dadi fermi scorrere il pannello fino al pulsante «Cancella tutti i tiri». Resta visibile solo la parte alta della scritta. Pulsante alto 26 px inclusi i bordi, contenuto 45 in 24 px interni. Ripetuto su profilo nuovo e con la Katana di L31. Scatti `L1ar-L2-tutti-clear.png`, `L31ar-critico-clear.png`, `L31br-critico-clear.png` (Clear All Rolls). Probabile compressione nella colonna flex di `src/styles/components.css:3424` con il padding di `.clear-all-btn` alla riga 4122. Il pulsante mobile nello stesso caso è alto 47 px.

### Bassa · D3 · Campo AC, 375 EN

L3, Q29 con Thief e Shortsword a una mano. Aprire il tiro, premere Attack e attendere il totale. Il campo AC sotto il modificatore +13 misura 72 × 29 px, sotto i 44 px di altezza. Scatti `L3d-attacco.png` e `L3dr-attacco.png`. In `src/styles/components.css:4366` il campo ha 4 px di padding verticale senza altezza minima.

### Bassa · D5 · Intestazioni di Inganno, 375 IT ed EN

Q29 → Furfante → Altro → Abilità → Inganno. Prima del tocco, misurare la riga che apre Mentire / Lie. È un `div.action-header` cliccabile di 313 × 28 px, senza estensione tramite pseudoelementi. Passa a 341 × 56 solo con il puntatore sopra. Anche Fintare e Impersonare sono alte 28 px. Creare un Diversivo è alta 37,5 px in italiano e 28 in inglese. In IT il testo «Impersonare» finisce a 0,25 px dal badge, senza perdere lettere. Scatti `L28cv-elenco.png`, `L28dv-elenco.png`, `L28c-fondo.png`, `L28dv-prova.png`. Misure HEAD nei log. Anche nel tiro di verifica si vedono i pulsanti di D1 e il campo CD / DC compatto, analogo ad AC in D3. Vedi `src/components/desktop/SkillActionsModal.tsx:526-563` e `src/styles/desktop.css:9897-9908,9961-9969`. Il padding di 14 px è applicato al passaggio del mouse.

### Storico dei tiri

Su L2, L3, L31 e L26 le etichette dei tiri precedenti si abbreviano con «…» nell’elenco, per esempio 275 px in 209 su d per il danno della Spada Corta (`L3dr-critico-clear.png` nella replica con 202 px disponibili, `L26c-inno-c-clear.png` per la bomba). Il risultato corrente si legge per intero scorrendo. È un’ellissi esplicita di `.history-label` in `src/styles/components.css:3914-3921`, distinta dal taglio verticale di D2.

## Ricette errate

In L10 e L20, aprire Racket e controllare la tendina del Truffatore Mistico. Il DOM contiene la voce vuota, Magus, Necromante, Psichico, Fattucchiere e Mago, selezionato. Il menu nativo non si vede negli scatti di Chromium. Le opzioni sono registrate in `L10ar.log` e `L20ar.log` (LIST). Il filtro di `src/utils/rogueChoices.ts:25-39` verifica i prerequisiti. La descrizione completa di [Eldritch Trickster](../../src/data/pf2e/class-features/eldritch-trickster.json) consente di ignorare solo il livello.

- **L10**. QFA-06 ha Carisma 10 (+0), visibile in `L10ar-attributi.png`. [Bard Dedication](../../src/data/pf2e/feats/archetype/bard/level-2/bard-dedication.json) richiede Carisma +2, come in *Player Core*, p. 216. Il conteggio e il passaggio a Bardo non sono riproducibili. Non verificabili la persistenza del Bardo e il ripristino della Dedizione del Mago.
- **L20**. QLV-18 ha Saggezza 10 (+0), visibile in `L20ar-attributi.png`. [Animist Dedication](../../src/data/pf2e/feats/archetype/animist/level-2/animist-dedication.json) richiede Saggezza +2, come in *War of Immortals*, p. 56. Non raggiungibili la scelta dell’apparizione, Liana Intralciante, la sintonia e le due Sapienze. Nessuna modifica alle statistiche di partenza per aggirare i requisiti.

**L30**. La ricetta chiede cinque linguette della finestra. [RogueModal.tsx](../../src/components/desktop/RogueModal.tsx#L143-L175) definisce Panoramica, Racket, Attacco Furtivo e Talenti. In entrambe le lingue il DOM espone questi quattro pulsanti. Cinque sono invece le voci della barra della scheda. In Altro, la fixture offre Creazione e livelli, Abilità, Iniziativa, Equipaggiamento, Talenti e Profilo · Note, più Riposo. Scatti `L30cr-tab0.png`, `L30dr-tab0.png`, `L30c-sezione4.png`, `L30c-fine3.png` e `L30d-fine3.png`. Nessuna quinta linguetta di classe da provare.

## Controlli comuni

- Avvio locale con porta vincolata, generazione dei dati eseguita direttamente con i due script Node del comando di progetto, senza npm. Un Chromium alla volta. Per le prove in gruppo ho riutilizzato il profilo per la stessa lingua e larghezza, tornando alla home e sostituendo i personaggi con `seed` prima di riaprire la scheda. Ho eseguito il giro di livello −/+ sopra il 1°, come con `openFixture`. Per le ripetizioni ho usato profili nuovi. Le tre rimozioni L22 sono indipendenti.
- Nessun errore applicativo ripetibile e nessuno scorrimento orizzontale del documento nei passaggi verificati. Esclusi gli accessi esterni bloccati dall’ambiente. In una serie dopo il riavvio di Vite, errori del WebSocket di sviluppo e un errore React aprendo Inganno. Ripetendo con cache separata per avvio, Inganno si apre regolarmente. In L22 avviso di console `Formula variable not found: @item.flags.system.rulesSelections.skill.rank` senza errori o effetti sui gradi verificati.
- Controlli di `scripts/qa` su pagina e finestre, incluse le aree di tocco estese e l’ispezione degli scatti. L’avviso del cambio di livello a volte copre temporaneamente parte del titolo e poi scompare. Nei selettori di L9, L21 e L23 il dettaglio resta fissato sopra la parte bassa dell’elenco scorrevole. In L18 il pulsante di apprendimento rimane in basso, il testo scorre fino all’ultima voce (503/503 px su d).

## Fuori lista

Nessun altro difetto confermato fuori dal blocco.

## Non verificato

Restano irraggiungibili i passi di L10, L20 e la quinta linguetta di L30 indicati sopra. Solo Chromium e le combinazioni del blocco. Nessun dispositivo fisico, servizio remoto, account o stampante reale. Verificati anteprima e PDF generato da Chromium. Nessuna suite di test, guardia, build o controllo statico eseguito per questo incarico di sola QA browser.
