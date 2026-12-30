# qa:lingua-layout: situazioni e difetti che prima saltava (2026-12-29)

Ramo `claude/qa-browser-controlli` da `4c0adea81`. Solo `scripts/qa` e documenti, nessuna correzione all'app, nessun push.

**Esito:** i cinque punti sono fatti. Il giro completo dura **1784 s (29 min 44 s, limite 35)** ed è **rosso: 65 voci nuove**, perché l'elenco noto è vuoto e non ho accettato niente. Giro fatto su `4dffbc5e5` con altri 3 processi node pesanti di altre sessioni attivi alla partenza. Provate 431 schermate@larghezza, 592 casi di «avvisi» senza voci.

Una schermata non si è aperta: `pg-talento-del-retaggio@1440`. Era un errore del mio catalogo (quel guerriero non ha incantesimi, quindi a 1440 non ha la linguetta). Corretto dopo il giro e riprovato con `--solo`; il giro completo non è stato ripetuto.

## Che cosa guarda in più

1. **Schede sotto le finestre.** 39 personaggi erano aperti solo per una finestra: ora si apre anche la loro scheda Incantesimi a 1440 e 375 (Difesa per l'unico senza incantesimi). L'elenco si calcola dal catalogo, quindi una finestra nuova ci entra da sola.
2. **Selettori a 375.** Talenti, incantesimi, equipaggiamento e armi con filtri aperti, voce scelta e dettaglio aperto. **Minimo proposto: 3 righe intere.** È la misura già scritta nei commenti del CSS dei selettori e basta a vedere la voce scelta con quella prima e quella dopo. Oggi: talenti 4, equipaggiamento 4, incantesimi 6, armi 1.
3. **Sovrapposizioni e testo piccolo.** Misurati prima su circa 36 schermate:
   - `sovrapposizione` (contenitori): 5 voci in 3 schermate, tutte false (piè e dettagli incollati sopra una lista, un margine senza lettere coperte). Scartata e sostituita da `testo-sovrapposto`, che confronta le lettere.
   - `testo-piccolo`: tenuto, soglia 10,5 px. Tra 10,5 e 11 il valore a schermo si arrotonda a 11. Esclusa la stampa (305 scritte in punti per l'A4).
4. **768** per 29 schermate principali, senza la regola dei 44 px.
5. **Il messaggio nomina il colpevole:** pulsante o riga con il suo testo; un comando senza parole porta il testo della sua riga; fino a 3 esempi per voce.

Le prove sintetiche sono 14, ognuna rossa col difetto e verde senza. Girano all'inizio di ogni giro: se una non torna, il giro si ferma.

## Errori veri dell'app

**Alta**

| Schermata | Larghezza | Difetto |
|---|---|---|
| Finestra Archetipo Psichico, scheda Incantesimi (`archetipo-psichico`) | 375 | lo «0» del grado è stampato sopra «Grado:» |
| Scheda Incantesimi del bardo (`incantesimi-pulsanti`) | 768 | tre pulsanti troncati: «Aggiungi incantesimo» (70 px in 42), «Preparazione giornaliera» (76 in 44), «Profonda Sapienza» (53 in 43) |
| Scheda Compagni (`compagno-animale`) | 768 | «+ Aggiungi famiglio o compagno» troncato ai due lati (217 px in 156) |
| Scheda Dettagli (`scheda-dettagli`) | 768 | «Carica immagine» troncato ai due lati (112 px in 82) |
| Editor mostri del GM (`gm-editor`) | 768 | «Aggiungi danno secondario o effetto» troncato, 2 casi (217 px in 180); la regola che lo manda a capo vale solo fino a 640 px |

**Media**

| Schermata | Larghezza | Difetto |
|---|---|---|
| Selettore armi con filtri e dettaglio (`selettore-armi-filtri`) | 375 | una sola riga intera su 50; il dettaglio copre anche la voce scelta |
| Scheda Incantesimi del chierico (`pg-classe-cleric`) | 375 | pallini degli slot da 14×21 px, 5 casi |

**Bassa**

- Tocco a 375: caselle dei filtri dei talenti alte 36 px (`selettore-talenti-filtri`, 2); abilità del famiglio alte 43 px (`famiglio-abilita`, 5).
- Testo a 10 px, 54 voci:

| Scritta | Schermate | Larghezze |
|---|---|---|
| Tratti delle opzioni | `arma-opzioni` | 1440, 768, 375 |
| Tratti delle opzioni | `armatura-opzioni` | 1440, 375 |
| Righe piccole delle carte | `archetipo-` mutaforma, pistolero, psichico, spadaccino, taumaturgo; `classe-gunslinger` | 1440, 375 |
| Etichette | `classe-exemplar`, `classe-wizard`, `punti-ferita`, `regole-varianti`, `addestramento-abilita` | 1440, 375 |
| Etichette | `classe-monk`, `classe-witch`, `telefono-skills` | 375 |
| Fonte dell'azione | `scheda-azioni` | 1440, 768 |
| Fonte dell'azione | `scheda-tattiche` | 1440 |
| «Indossato» | `equipaggiamento` | 1440, 768 |
| «Indossato» e pulsanti di cambio | `monete` | 1440 |
| «H» | `incantesimi-pulsanti` | 1440, 768 |
| «H» | `pg-` archetipo-psichico, classe-oracle, classe-psychic, classe-sorcerer, psichico-amp, sapere-profondo | 1440 |
| «LANCIA» | `incantesimi-innati`, `pg-classe-investigator`, `pg-condividi-qr` | 1440 |
| Numero dell'iniziativa | `sessione-pg-scheda` | 1440 |

Visti a occhio lo Psichico, i pulsanti incantesimi, Compagni, Dettagli e il selettore armi. L'editor del GM è misurato ma il pulsante non è nello scatto.

## Dopo la revisione (ramo `claude/qa-layout-verifica`)

- **`testo-sovrapposto` guarda anche sotto la piega** dei pannelli e delle finestre che scorrono: prima vedeva solo la parte a schermo. Una coppia di scritte si confronta nello scorrimento che hanno in comune; fuori schermo non contano i riquadri incollati e quelli assoluti con uno sfondo che copre.
- Una velatura quasi trasparente non vale più come sfondo pieno. Una sfumatura con almeno un colore pieno sì (le frecce delle linguette sul telefono).
- Un `<progress>` che esce da un riquadro non fa più perdere le altre voci della schermata.
- **`voce-scelta`** (proposta di Codex): nei selettori a 375 la voce scelta deve essere fra quelle intere.
- Due scritte sovrapposte che a riposo stanno tutte e due sotto un piè o una barra piena ora contano: scorrendo si vedono. Il campione di 148 schermate@larghezza, rilanciato con questa regola, non dà falsi allarmi.
- Le prove sintetiche sono 21: le sette nuove non passano con i controlli di prima.
- **Errore vero trovato (alta):** finestra del Taumaturgo, scheda Talenti, a 375. Il nome «Ritualista Taumaturgo» si riduce a 0 px di larghezza ed è stampato sotto la descrizione del bonus. C'era già prima delle correzioni di impaginazione. Non corretto qui, quindi il giro completo resta rosso (2 voci).
- Accettate nell'elenco noto due voci basse a 768 (`arma-opzioni`, `scheda-azioni`): testo a 10 px voluto, con Inter a 11 px le righe vanno a capo.
- Campione: 199 schermate@larghezza su 420 (90 schermate, 454 s, 0 non aperte), poi 148 con la regola definitiva (440 s), fra cui tutte le finestre di classe e d'archetipo. Tempo medio per schermata 4,7 s, contro 5,0-5,5 prima: il giro completo resta stimato a 26-30 minuti. Non è stato rilanciato intero.

## Limiti

- `testo-sovrapposto` non vede un'etichetta con sfondo pieno che copre un nome, una scritta sopra il valore di una casella, due righe sfasate che si toccano per poco (righe da 16 px a 10 px di distanza).
- Coppie rotte con lo stesso testo e le stesse classi contano 1: una volta accettata la voce, le altre uguali non fanno salire `n`. Oggi nell'elenco non c'è nessuna voce di questo tipo.
- Sotto la piega `testo-sovrapposto` è più largo che a schermo: tace se una delle due scritte sta in un riquadro incollato, anche senza sfondo, o in uno assoluto con sfondo, anche quando è quella che sta sotto.
- Le voci accettate non fissano la misura: la chiave è schermata, larghezza, tipo ed elemento. Se un testo accettato a 10 px scendesse a 8 con lo stesso numero di casi, il giro resterebbe verde.
- Una sfumatura copre per intero anche dove sfuma: una scritta sotto la sua parte trasparente non è segnalata.
- Le prove sintetiche girano sulla prima pagina aperta: se una fallisce, le altre larghezze finiscono comunque le loro schermate prima dell'uscita 1.
- A 768 la scheda Incantesimi sta in 260 px e scorre in orizzontale fino a 427-532 px (le caselle di competenza sono fuori vista). Il comando non lo segnala, perché il contenuto si raggiunge scorrendo.
- Il giro resta rosso finché le voci non sono corrette o accettate con `--aggiorna --solo <schermate>`.

## Verifiche

- `npm run qa:lingua-layout`: uscita 1, 65 voci, 1 non aperta, 0 errori del giro, prove 13 su 13.
- `--solo pg-talento-del-retaggio,selettore-talenti-filtri,archetipo-psichico` dopo le ultime correzioni: tutte aperte, prove 14 su 14, 4 voci (uscita 1, attesa).
- `node --test scripts/caricamento.test.mjs`: 6 su 6.
- Non lanciati: `test:guardie`, `check:delegato`, `tsc -b` (nessun file di `src/` cambia; eslint esclude `scripts/qa`).
- Porta 5310, scelta dal comando; le 5191-5196 non sono servite.
