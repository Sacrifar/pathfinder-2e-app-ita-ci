# QA nel browser, blocco 1: Ladro

- Commit: `88f0fb8ed722a56623c81626a1f9bc0c53261412`, ramo `claude/qa-28-ladro`.
- App locale, Vite sulla porta 5191, senza login. Dati rigenerati con `npm run generate:pf2e-data`.
- Larghezze: 1440×900 e 375×812 (scheda Nuova), italiano e inglese secondo la colonna «Dove» delle [ricette](qa-28-ricette.md).

## Tabella

| Riga | Dove | Esito | Osservato |
|---|---|---|---|
| L1 | Tutte | OK | 9°: due voci, massimo 1. 10°: quattro voci. 15°: massimo 2, con la frase sulle due insieme. Al 10° resta solo «Indebolito 1», al 15° tornano tutte e due. Sul Pugno nessuna spunta da 2d6 di Debilitazioni Precise al 9°, una sola e spenta dal 10°. Niente nel pannello situazionale. |
| L2 | 1440 IT, 375 EN | OK | +25/+21/+17, 1d4+9. Con le spunte 1d4+3d6+2d6+9. Tolta la scelta, il primo tiro ha i 2d6 una volta sola, il secondo no. |
| L31 | Tutte | OK | Katana +26, 1d6+10. Etichetta breve con CD 35. Sanguinamento 3d6 a parte, una volta sola, non raddoppiato dal critico. |
| L3 | 1440 IT, 375 EN | OK | +13/+9/+5, 1d6+4, furtivo 2d6. Critico (1d6+2d6+4)×2. |
| L4 | 1440 IT, 375 IT | OK | Una mano 1d6+3 col furtivo. Due mani 1d10+3 senza furtivo. |
| L5 | 1440 IT, 375 EN | OK | Mazza 1d6+3 col furtivo. Spada d'Arme 1d8+3 senza. |
| L6 | Tutte | OK | Avviso e pulsante presenti, la scelta si apre, furtivo 3d6. |
| L7 | Tutte | OK | Inganno e Diplomazia +7, Intimidazione +0. I due testi sono giusti in tutte e due le linguette. |
| L8 | 1440 IT, 375 EN | OK | Società +10. Arcano +10 con Arcano. Con Natura: Natura +7, Arcano +3. |
| L9 | 1440 IT, 375 EN | OK | Senza divinità niente furtivo sulla Spada d'Arme. Con Iomedae +12, 1d8+3 e furtivo 2d6 «solo se: Impreparato, Bersaglio marcato: Preda cacciata». Prede 0/1, 1/1, 0/1. |
| L10 | 1440 IT, 375 IT | Ricetta errata | La tendina ha 5 archetipi più la voce vuota; Bardo non c'è. Vedi «Ricette errate». Il resto della riga, provato con Fattucchiere, torna. |
| L11 | 1440 IT, 375 EN | OK | For 18, Des 18. CD di classe 21 sulla scheda e in stampa. |
| L12 | 1440 IT, 375 IT | OK | Contatore 8/9 (a 1440 il distintivo «1»). Anteprima Des 19, Classe 1/1. Dopo Applica 9/9. |
| L13 | Tutte | OK | Quattro caselle, nessuna sotto i 44 px, non si toccano, testo intero. Altezze in px, dalla prima alla quarta: 1440 IT e EN 44/44/44/60; 375 IT 44/44/60/132; 375 EN 44/44/44/108. Sull'arma l'etichetta è breve e non c'è la spunta da 2d6. |
| L14 | 1440 IT, 375 EN | OK | Furtivo 4d6. Colpo Magistrale con CD 40, testo intero fino a «per 1 giorno». Pugno +30, 1d4+10. |
| L15 | 1440 EN, 375 IT | OK | 16°: 3d6, tre sbloccati. 17°: 4d6, quattro. 10°: 2d6, due. |
| L16 | 1440 IT, 375 EN | OK | 5/5 → 4/5. Danno 1d6+1d4+3. «Veleno esaurito» rende di nuovo disponibile «Applica veleno». Dopo il riposo 5/5. |
| L17 | 1440 IT, 375 IT | OK | 0/5 → 5/5, poi + spento. Gli «usati» non superano gli alleati: scendendo da 5 a 4 alleati scendono anche loro. A zero il − è spento. Il riposo azzera. |
| L18 | 1440 IT, 375 EN | DIF (1440 IT) | I numeri tornano: +8, 3d4, spunta da 1d6; al 3° la spunta non c'è e il talento resta nel piano, spento. In italiano il titolo del tiro ha una parola inglese: D1. In inglese OK. |
| L19 | Tutte | OK | Accesa: uno slot per i gradi 1, 2 e 3, talento del 4° attivo, Dedizione del Mago del 10° segnata «Talento già acquisito». Spenta: slot spariti, la concessa del 1° resta. |
| L20 | 1440 IT, 375 IT | Ricetta errata | Con la fixture così com'è Animista non è fra le scelte. Vedi «Ricette errate». Con Saggezza 14 tutto il resto della riga torna. |
| L21 | 1440 IT, 375 EN | OK | L'abilità presa in una casella manca nell'altra. In Azioni il simbolo della reazione e «Arcano ↔ Società» («Arcana ↔ Society»). |
| L22 | 1440 IT, 375 IT | OK | (a) sparisce solo la Sapienza dei duelli; le altre due restano leggendarie a +32, Robustezza resta. (b) solo Robustezza. (c) solo la Sapienza della navigazione. |
| L23 | 1440 EN, 375 IT | OK | 0/9 → 2/9 → 1/9 con Natura ancora scelta. I riassunti di Vendicatore (con Furtività) e Truffatore Mistico sono giusti nelle due lingue. |
| L24 | 1440 IT, 375 IT | OK | Nessun «Attributo chiave». CD Guerriero 21 e Canaglia 19 con tutti e due i racket. «Meccaniche di classe» elenca le due classi. |
| L25 | 1440 IT, 375 EN | OK | Furtivo 2d6 offerto. Pugno +14, 1d4+4. Nessun Colpo Debilitante nelle quattro linguette. |
| L26 | Tutte | OK | Prima: attacco sì, tre pulsanti del danno spenti, niente furtivo. Con l'extra 3, critico 6, furtivo 2d6. Con l'Inno 4 e 8. Tolto l'extra: di nuovo spenti. |
| L28 | Tutte | OK | Inganno +7, letto sulla riga dell'abilità (la finestra non lo ripete). Testo nella lingua scelta, si scorre fino in fondo. |
| L29 | 1440 IT, 1440 EN | OK | Il fuoco resta nella finestra e si vede sempre. Spazio spunta. Esc chiude solo la finestra e il fuoco torna sul nome della classe. |
| L30 | 375 IT, 375 EN | OK | Nessun testo tagliato nelle linguette della finestra e nelle undici sezioni della scheda. Condizione giusta nelle due lingue. Le linguette sono quattro, non cinque: vedi «Ricette errate». |

Totale: 28 OK, 1 DIF (L18), 2 Ricetta errata (L10, L20), 0 NP. A parte, D2 riguarda l'aspettativa comune sui 44 px e tocca le righe a 375 che aprono il pannello dei dadi; quelle righe restano OK perché il loro risultato scritto torna.

## Differenze

Tutte e due sono di gravità bassa e si ripetono con un profilo nuovo.

### D1. Parola inglese nel titolo del tiro (L18, 1440 IT)

1. Apri `QLV-18-ladro-magical-trickster-L3`, italiano, 1440×900, e sali al 4°.
2. Incantesimi, archetipo Mago: impara e prepara Combustione, poi apri il tiro.
3. Accendi «+1d6 Attacco Furtivo (incantesimo) (solo se: Impreparato)» e premi Danno.

- Atteso: «Attacco Furtivo (incantesimo)» anche nel titolo.
- Osservato: «Tiro del danno: Combustione (+1d6 Attacco Furtivo (spell))».
- Schermata: `L18-1440it-danno-titolo.png`.
- Punto probabile: `src/utils/rogueSneakAttack.ts:332` dà `sourceIt` ma non `nameIt`; `baseLabel` in `src/utils/optionalRollStore.ts:351` usa `sourceIt` solo se il nome coincide con la fonte, e qui la fonte è «Magical Trickster».

### D2. Pulsanti del tiro rapido alti 41 px (375 IT)

1. Apri una scheda a 375×812 e apri il pannello dei dadi da un'arma.
2. Scorri a «Tiro rapido» e misura d4, d6, d8, d10, d12, d20.

- Atteso: almeno 44 px.
- Osservato: 100×41 px ciascuno.
- Schermata: `L26-375it-prima.png`.
- Nello stesso pannello la tendina «Incremento di gittata del bersaglio» è alta 43 px (L26, 375 IT e EN). Questa misura si è ripetuta in più giri, ma non l'ho rifatta con un profilo nuovo.
- Punto probabile: `.manual-dice-btn` in `src/styles/components.css:3035` e `:3832` (padding 10px, testo 14px, nessuna altezza minima).

## Ricette errate

- **L10**: la ricetta aspetta 11 archetipi e Bardo. La fixture ha Carisma 10 e la tendina offre solo gli archetipi di cui il PG soddisfa i prerequisiti (5 più la voce vuota). Fonte: `bard-dedication.json` chiede Carisma +2; `class-features/eldritch-trickster.json` ignora solo il prerequisito di livello. È anche quanto dice il testo del racket citato dalla ricetta stessa. Provato con Fattucchiere: la scelta resta alla riapertura e con Mago torna la sua Dedizione.
- **L20**: la ricetta sceglie Animista, ma la fixture ha Saggezza 10 e `animist-dedication.json` chiede Saggezza +2. Per provare il resto ho alzato la Saggezza a 14 nella sola copia caricata nel browser. Così compare Liana Intralciante, la sintonia addestra le due Sapienze e Nessuno le toglie.
- **L30**: la finestra ha quattro linguette, non cinque (`RogueModal.tsx`: Panoramica, Racket, Attacco Furtivo, Talenti). L'esito della riga non cambia.

## Fuori lista

Visti di passaggio, non indagati.

- Azioni e stampa di una Canaglia del 4° o 5° mostrano Colpo Debilitante, Colpo Magistrale e Stratagemma Ispirato con il distintivo «Talento», anche se il PG non li ha.
- Abilità → Inganno → Mentire, in italiano: «Successo Il bersaglio…» è senza due punti e senza grassetto, mentre «Fallimento:» li ha. Da Azioni lo stesso testo è giusto.
- Finestra di classe: il contorno del fuoco è rosso scuro su quasi nero, circa 1,7:1 secondo il mio calcolo.
- Cronologia dei tiri: le etichette lunghe sono accorciate con i puntini.
- Il mio controllo automatico segnala come tagliati «Chiudi» in Regole varianti (375) e «Cancella tutti i tiri» nel pannello dei dadi. Non li ho guardati da vicino.
- L22 lascia in console un avviso, non un errore: `Formula variable not found: @item.flags.system.rulesSelections.skill.rank`.

## Non verificato

- Nessuna riga saltata. L10 e L20 non sono state provate alla lettera, per i motivi scritti sopra.
- Nel primo giro di L22 il browser si è chiuso da solo al terzo ricaricamento, dopo la lettura dei risultati di (c). Causa non trovata; non è più successo.
- Le altezze a 375 sono misurate in un browser da computer con quella larghezza, non su un telefono vero.
- Controllo a occhio sulle schermate delle finestre principali, non su tutte quelle salvate; per le altre valgono i controlli automatici.
