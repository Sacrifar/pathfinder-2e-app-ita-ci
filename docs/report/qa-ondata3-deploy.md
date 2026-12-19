# QA ondata 3, controllo mirato prima del deploy (PR #458)

Branch `claude/qa-o3-deploy`, base `origin/lavoro/migliorie-6` a `72bfef5d3`. Server 5181 (GM, Fabio Gatti) e 5182 (giocatore, Sacrifar), con login, riavviati su questa base. Browser del pannello (Chromium), 1440×900 e 375×812 (emulazione telefono).

Righe:
- `docs/report/casi-mai-coperti.md`, «Da ricontrollare nel browser», ricette 1-4;
- `docs/report/mazzo-naturali.md`, ricetta 10, solo il 20 naturale di un mostro di livello ≥ dei PG.

## Esito in breve

| Riga | 1440 | 375 | Esito |
|---|---|---|---|
| 1. 1 naturale con fallimento semplice, 20 naturale con CA 40, 19 Affilata | OK | OK (19 Affilata solo a 1440) | OK |
| 2. Testo del pannello delle regole varianti (IT e EN) | OK | OK | OK |
| 3. CD sulla carta del compagno | OK | OK | OK |
| 4. Trick Magic Item sotto il livello del talento | OK | OK | OK |
| 10. GM, 20 naturale di un mostro di livello 8 con PG di livello 8 | OK | n.a. | OK; la parte «grado non critico» non si può impostare lato GM (sotto) |

Nessuna DIF, nessuna NP. Due fuori lista bassi e una nota sulla ricetta 4.

Tiri: in ogni riga ho letto il totale **dopo** che i dadi 3D si erano fermati. Lato giocatore il segnale è la ricomparsa del campo «CA». Lato GM ho atteso 7 s per tiro: il totale mostrato subito è provvisorio (per esempio 38 → 21, oppure 38 → 25, circa 5,5 s dopo il clic).

## 1. 1 naturale e 20 naturale (fixture `O3S1-guerriero-armi-L8.json`)

Passi della ricetta: import, Menu → «Configura regole varianti» → «Mazzo dei critici» acceso, «Armi» (375: «ATTACCO») → «Tira attacco: Spada Lunga +16» → «Attacco» ripetuto.

Il campo «CA» si svuota a ogni nuovo «Attacco» e sparisce mentre i dadi rotolano: la CA va digitata dopo ogni tiro, come dice la ricetta.

**1 naturale, totale 17.** Uscito dopo circa 60 tiri a 1440 e al primo a 375. Esiti uguali alle due larghezze:

| CA | Banner | Esito | Pulsante evidenziato |
|---|---|---|---|
| vuota | «NATURALE 1!» | nessuno | «Pesca la carta del fallimento critico» |
| 15 | nessuno | «Esito: Fallimento» | «Pesca la carta del fallimento critico» (`critical-deck-suggest is-fumble`) |
| 7 | nessuno | «Esito: Successo» | nessuno; la riga «Mazzo dei critici, pesca: Colpo / Fallimento» resta |
| 8 e 17 | nessuno | «Esito: Fallimento» | sì |
| 18 | «NATURALE 1! FALLIMENTO CRITICO» | «Esito: Fallimento critico» | sì |

**20 naturale, totale 36.** Esiti uguali alle due larghezze:

| CA | Banner | Esito | Pulsante evidenziato |
|---|---|---|---|
| vuota | «NATURALE 20!» | nessuno | «Pesca la carta del colpo critico» |
| 40 | nessuno | «Esito: Successo» | «Pesca la carta del colpo critico» (`is-hit`) |
| 36 | «NATURALE 20! SUCCESSO CRITICO» | «Esito: Successo critico» | sì |
| 45 | nessuno | «Esito: Successo» | sì (solo 1440) |
| 46 | nessuno | «Esito: Fallimento» | sì |

- «Niente ×2»: con CA 40, «Danno» tira il danno normale («Tiro del danno: Spada Lunga ()», totale 9, +6), non raddoppiato.
- I tasti «Critico» e «Triplo (×3)» restano visibili. Ci sono a ogni tiro, anche su un 3 senza CA: sono i tasti a mano, non un critico automatico.
- `scrollWidth` 375 in tutti i casi a 375.

**19 con la runa Affilata** (fixture `O3S1-guerriero-affilata-L13.json`, «+2 Colpo Potente (Superiore) Affilata Spada Lunga +26», solo 1440):
- 19, totale 45:
  - senza CA: banner «19 NATURALE!» e pulsante «Pesca la carta del colpo critico»;
  - con CA 45: banner «SUCCESSO CRITICO», «Esito: Successo critico (Affilata)», pulsante presente.
- 18, totale 44, con CA 45: «Esito: Fallimento», nessun banner, nessun pulsante.

## 2. Testo del pannello delle regole varianti

Menu → «Configura regole varianti», sotto «Opzioni del tavolo».

- **Italiano.** Il testo coincide con l'atteso, parola per parola:
  > Usa i mazzi dei colpi critici e dei fallimenti critici: quando un tiro per colpire fa 20 naturale (anche se contro la CA non è un critico; anche 19 naturale che è un colpo critico se l'attacco rende critico il 19, per esempio con la runa Affilata) o fa 1 naturale e non colpisce (anche se è solo un fallimento), la finestra dei dadi propone una carta. Un critico ottenuto superando la CA di 10 non la propone; puoi sempre pescare a mano.
- **Inglese** («Passa a Inglese» dall'intestazione, poi rimesso in italiano). Anche qui coincide:
  > on an attack roll with a natural 20 (even if against the AC it is not a critical hit; also a natural 19 that is a critical hit when the attack makes a 19 critical, such as the Keen rune) or a natural 1 that misses (even if it is only a failure), the dice window offers a card. A critical by 10 over the AC offers none; you can always draw by hand.
- **A 375 il testo va a capo dentro il riquadro**, in IT e in EN:
  - riquadro x 44,8-322,4 (alto 331 in IT, 329 in EN);
  - testo x 125,6-305,6, `white-space: normal`;
  - `scrollWidth` 375.

## 3. CD sulla carta del compagno (fixture `O3S2-ranger-compagno-L16.json`)

Mazzo acceso. Lupo 16°: Fauci +22. CD di classe del Ranger nella scheda: 35.

| Da dove | Larghezza | Carta | Riga con il tiro salvezza |
|---|---|---|---|
| Linguetta «Compagni» (375: «COMPAGNI») → «1° attacco +22» → «Fallimento» | 1440 | 3 | «Devi tentare un Tiro Salvezza Tempra CD 37…» |
| Finestra di classe → «Compagno(Lupo)» → «1° attacco +22» → «Fallimento» | 1440 | 9 | «Tenta un Tiro Salvezza Tempra CD 37…» |
| Linguetta «COMPAGNI» | 375 | 5 | «Devi superare un Tiro Salvezza Volontà CD 37…» |
| Finestra di classe (da «Privilegi e scelte di classe») | 375 | 44 | «Se non superi un Tiro Salvezza Riflessi CD 37, il tuo bersaglio si impossessa della tua arma.» |

- La carta 44 è «Hand it Over», quella che la ricetta cita.
- Sempre CD 37, cioè 35 + 2 (difficile del 16°), mai la CD di classe 35.
- Il mazzo del tavolo si è svuotato: all'ultima carta compare «Ultima carta del mazzo: la prossima pesca lo rimescola».
- `scrollWidth` 375.

## 4. Trick Magic Item sotto il livello del talento (fixture `BP3-ladro-ingannare-oggetti-L5.json`)

Uguale a 375 e a 1440.

- **Passi:** linguetta «Incantesimi», bastone «Bastone del Fuoco (Superiore)», «Cariche (preparato da un altro) 3/3». Riga «Palla di Fuoco» → «Ingannare» (finestra dei dadi: «Ingannare un Oggetto Magico: Palla di Fuoco») → «Successo». Le 6 righe del bastone hanno «Lancia» acceso; bacchetta e pergamena restano «Lancia(off)» con «Ingannare».
- **Al 1°** (4 volte «Diminuisci: Livello», a 1440 «Scendi di livello»):
  - la linguetta «Incantesimi» c'è ancora;
  - tutte e 6 le righe del bastone hanno «Lancia» spento, con il testo «preparato da un altro: senza Ingannare un Oggetto Magico…»;
  - nessun pulsante «Ingannare» su bastone, bacchetta («Sbarramento di Forza · Bacchetta Magica…») e pergamena;
  - cariche ancora «3/3».
- **Al 5°** (4 volte «Aumenta: Livello»): le 6 righe hanno di nuovo «Lancia» acceso, senza una nuova prova. «Fine turno» le richiude tutte («Lancia(off)» + «Ingannare») e sparisce.
- **Nota sulla ricetta** (non è un difetto): il pulsante di esito si chiama «Successo», non «Riuscita» come scritto. «Fine turno» resta visibile anche al 1°, con il successo salvato: è il comportamento documentato nel caso 3 di `casi-mai-coperti.md`.

## 10. GM, 20 naturale di un mostro di livello ≥ dei PG

**Preparazione:**
- GM su 5181, sessione nuova **53736725**.
- Giocatore su 5182 entrato con «QA3 Guerriero armi L8» (livello 8). Per farlo ha lasciato con «Disconnetti» la sessione chiusa F3394477.
- Il GM nel modo «Tavolo di Gioco & Combattimento»:
  - «Mazzo dei critici» acceso (checkbox `checked`);
  - «Variante mortale» spenta (riquadro «Carte rimaste»).
- Mostro: «Two-Headed Troll» (Monster Core 2, livello 8) dall'«Archivio creature» → «Copia nel mio bestiario». Nell'editor l'ho rinominato «QA Troll a Due Teste» (EN «QA Two-Headed Troll»).

**Risultati** («Tira colpire: 1° attacco +18», Club, ripetuto):
- **20 naturale, totale 38:** banner «NATURALE 20!» e pulsante evidenziato «Pesca la carta del colpo critico» (`critical-deck-suggest is-hit`). **OK.**
- In più, l'**1 naturale** (totale 19): banner «NATURALE 1!» e «Pesca la carta del fallimento critico» (`is-fumble`).

**Il «grado non critico» non si può impostare dal lato GM.** La finestra dei dadi dei tiri dei mostri non ha il campo «CA», quindi il grado resta ignoto. Ho verificato quindi il 20 naturale con il grado ignoto. Il caso «20 naturale che contro la CA resta un successo» l'ho verificato solo lato giocatore (ricetta 1, CA 40 e 45). Se il coordinatore vuole quel caso anche lato GM, serve prima un campo CA nella finestra del GM: decisione nuova.

**Nota di metodo** (non è un difetto dell'app). Con la scheda del GM in secondo piano i dadi 3D non si fermano e resta il totale provvisorio. Il primo «20» letto così era 38 provvisorio, poi 21. Ho ripetuto tutto con la scheda del GM in primo piano.

## Fuori lista (bassi)

- **FL-D1, titolo del tiro del compagno con «-» davanti.** Dalla linguetta «Compagni» la finestra dei dadi titola «- Fauci: Tiro per colpire (1° attacco)», e il registro dei tiri recenti « - Fauci: …». Dalla finestra di classe lo stesso attacco è «Lupo - Fauci: …». Nella fixture il compagno non ha nome, quindi manca il ripiego sul nome della specie o su «Compagno animale». 1440 e 375.
- **FL-D2, parentesi vuote nel titolo del danno.** «Danno» della Spada Lunga titola «Tiro del danno: Spada Lunga ()», con le parentesi vuote. 1440, fixture `O3S1-guerriero-armi-L8.json`.

## Console e rete

- `read_console_messages` con solo errori, alla fine, su 5181 e 5182: nessuno.
- I buffer erano già pieni (1896 e 117 messaggi scartati): non è un controllo completo dell'intero giro.

## Dati

Creati dalla UI e cancellati dalla UI alla fine:
- **Giocatore (Sacrifar):** 4 personaggi importati con «Importa da file». Cancellati da «I miei personaggi» → «Elimina» → «Elimina»:
  - «QA3 Guerriero armi L8»;
  - «QA3 Ranger Compagno L16»;
  - «QA3 Guerriero Affilata L13»;
  - «Ladro Oggetti QA L5», rinominato prima «QA Ladro Oggetti L5» dalla scheda («Modifica» → «Salva») per il prefisso «QA».
  Restano Shamal Whitecloud, Horatio e Taren Voss, non toccati.
- **GM:**
  - «QA Troll a Due Teste» cancellato con «Elimina mostro» (bestiario: «Mostri (0)»);
  - sessione 53736725 chiusa con «Chiudi sessione» → «Sì, chiudi». Resta nel cloud chiusa, con i tiri di questo giro e il mazzo del tavolo pescato.
- **Effetti collaterali:**
  - il giocatore non è più collegato alla sessione chiusa F3394477, perché ne è uscito con «Disconnetti»;
  - lingua rimessa in italiano;
  - larghezze del pannello rimesse com'erano.

## Non verificato

- 19 con Affilata a 375: solo 1440.
- Il 20 naturale con grado non critico lato GM: non impostabile (sopra).
- Ricetta 10, parti già coperte in giri precedenti (mostro di livello basso, Variante mortale, GM da solo): fuori dal brief, non ripetute.
- Telefono vero: solo emulazione Chromium. iOS escluso per decisione dell'utente.

## PR

In bozza verso `lavoro/migliorie-6`: https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/462
