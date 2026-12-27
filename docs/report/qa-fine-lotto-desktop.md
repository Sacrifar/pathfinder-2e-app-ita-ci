# QA fine lotto, desktop (solo report)

- Branch: lavoro/effetti-stampa-forme (HEAD 51f3b4a97). Porta 5181 (dev server Vite avviato e poi fermato da me), 1 Chromium (1248, `QA_CHROMIUM_EXE`), 1440x900, lingua IT.
- Cartella di lavoro e screenshot: `C:\Users\sacri\AppData\Local\Temp\claude\0a40d0c885f121c4\e087c112-acb6-4d87-9e31-7e524f515341\scratchpad\qa\run` (shots/, print-out/, print-out1/).
- Fixture: stampa-incantesimi-L9, G-chierico-L5 (modificata a runtime), G-bardo-composizioni-L5, D-strega-famiglio-L5, utente-test1-investigator-L5, ecc. (vedi i percorsi).

### P1 - Stampa `/sheet/<id>/print`, fixture stampa-incantesimi-L9
- Esito: OK
- Passi: 1) `PRINT_MODE=route print-pdf.mjs` su stampa-incantesimi-L9 e G-chierico-L5 (2/2 ok, 4 pagine ciascuno); 2) lettura PDF con PyMuPDF e render pagina 4 a 80 dpi; 3) stesso giro su bardo, strega, investigatore (per Gratuita/Reazione); 4) scansione dei testi di tutti i PDF alla ricerca di parole inglesi.
- Atteso / osservato: 4 pagine / 4 pagine. Pagina 4 a due colonne (Trucchetti e Ranghi 1-2 a sinistra, Ranghi 3-5, Fonte divina, Focus e Rituali a destra), nessuna sovrapposizione visibile. Ranghi: intestazioni «Rango N», potenziati «↑R2/↑R3», focus «R5», rituale «R4». Tempi di lancio: «Gratuita» (strega, Marionetta del Patrono), «Reazione» (bardo Controperformance, investigatore), «1 minuto», «2 ore», «da 1 a 3». Nessuna parola inglese funzionale o di interfaccia (the/of/Spell/Rank/Cast/Free/Reaction/Focus…) in nessun PDF. «+N altri»: NON compare su questa fixture (19 incantesimi entrano tutti: non c'e' traboccamento); non provato qui, la fixture dedicata e' stampa-molte-righe (fuori lista).
- Screenshot: shots/stampa-incantesimi-L9-p4.png
- File sospetto: n.d.
- Gravità: n.d.
- Nota: la fixture stampa-incantesimi-L9 non contiene un incantesimo con «Gratuita»/«Reazione»: li ho verificati sulle fixture strega/bardo/investigatore.

### P2 - Stampa chierico L5: focus R3 e talento gratuito di livello 7 in corsivo
- Esito: OK
- Passi: 1) seed G-chierico-L5 modificato in memoria (script p2.mjs): aggiunto `{featId:'toughness', level:7, source:'bonus', slotType:'class', grantedBy:'doctrine:cloistered'}` e `domain-initiate` con scelta `fire` (la fixture originale non ha dominio, quindi nessun incantesimo focus); 2) aperta `/sheet/<id>/print`; 3) letto DOM e PDF.
- Atteso / osservato: pagina 4: «Raggio di Fuoco ◆◆ R3» (livello 5 -> rango 3) OK. Pagina 2: «Robustezza» ha classe `.ps-slot-planned`, `font-style: italic` e nel PDF font `Arial-ItalicMT` OK. Anche la strega L5 mostra «Marionetta del Patrono Gratuita R3».
- Screenshot: shots/p2-print-1440.png, shots/p2-p2.png
- File sospetto: n.d.
- Gravità: n.d.

(Script e output dei percorsi 3-6: `scratchpad\qa\run\fx1.mjs`, `fx2.mjs`, `fx3.mjs`, `ev1.mjs`, `ev3.mjs`; screenshot in `scratchpad\qa\run\shots\`.)

### P3 - Riga Rigenerazione (Difesa e stampa)
- Esito: OK
- Passi: 1) G-chierico-L5 senza effetti: tab Difesa e `/print`; 2) +Bonus > Effetti > «Rigenerare» (rango 7) > Attiva; 3) Difesa e `/print`.
- Atteso / osservato: senza effetto nessuna riga «Rigenerazione» ne' in Difesa ne' in stampa. Con l'effetto: Difesa «Rigenerazione (disattivata da acido, fuoco) 15 Rigenerare», stampa «Rigenerazione: 15 (disattivata da acido, fuoco)». OK. Non verificato: rimozione dell'effetto (il selettore `[aria-label="Rimuovi effetto"]` non e' stato trovato dallo script; puo' essere solo l'etichetta cambiata).
- Screenshot: shots/fx3-difesa-con.png, shots/fx3-stampa-con.png
- File sospetto: n.d. Cosmetica: nella sezione Resistenze e immunita' la riga Rigenerazione ha un corpo testo visibilmente piu' grande del resto e sta attaccata al pulsante «+ Aggiungi» (src/components/desktop/DefensePanel.tsx ~r.1022, css n.d.).
- Gravita': cosmetica

### P4 - Pannello effetti (suggeriti, picker, Subiti, Mediatore di Patti)
- Esito: OK
- Passi: 1) chierico + Panini alle Nuvole (Cloud Buns, non comune) + dominio fuoco; +Bonus > Effetti; 2) chip Subiti, ricerca «Patti»; 3) Mediatore di Patti > Attiva; 4) pannello Effetti situazionali; 5) Tocco della Tempesta: selettore scelte.
- Atteso / osservato: «Suggeriti per questo personaggio» elenca Panini alle Nuvole (oggetto, non comune) e Protezione. Chip «Subiti» filtra le voci con badge «Subito» (Mediatore di Patti, Tocco della Tempesta, trappole...). Scelte con grado di successo e metri: «Successo: -1,5 m», «Fallimento / Fallimento critico: -3 m»; «Fallimento: -1», «Fallimento critico: -2». Mediatore di Patti attivato: carta con «(situazionale)» e nel pannello situazionale la casella NON spuntata «-1 Stato - Attacchi, Danni (Mediatore di Patti; solo se: Contro chi ha lanciato il maleficio e i suoi alleati)», ripetuta anche sulla card dell'arma. Non verificato: che spuntare la casella cambi davvero il tiro.
- Screenshot: shots/fx2-suggeriti.png, shots/fx2-subiti.png, shots/fx2-situazionali.png
- File sospetto: n.d.
- Gravita': n.d.

### P5 - Evocazioni, famiglio, Riposo
- Esito: OK con riserve (parziale)
- Passi: 1) D-evocatore-eidolon-L5: tab Compagni > «+ Aggiungi evocazione» > Evoca Animale rango 3 > Wolf > Evoca; 2) sulla scheda Wolf tiri: colpire, danno, Tempra, «Tira 1d4» (Pack Attack); 3) strega e evocatore: tab Compagni, Incantesimi, Riposo (breve e lungo), scansione di parole inglesi.
- Atteso / osservato: i 4 tiri funzionano (etichette «Wolf: Jaws - Tira colpire (1° attacco)» totale +9, «Tira danno» +2, «Tempra» +6, «Pack Attack - 1d4»); nessun errore in console. Riposo (breve e lungo) e tab Compagni/Incantesimi di strega ed evocatore: nessuna parola inglese funzionale. Non provato: «Evoca…» sotto «Lancia» (l'evocatore L5 della fixture non ha un incantesimo Evoca preparato nella tab Incantesimi), congedo, ripristino evocazioni al riposo lungo, tiri dell'eidolon.
- Riserve (contenuto non tradotto, gia' noto D3, bassa): la scheda creatura e il picker mostrano nomi e testi dei mostri in inglese («Jaws», «Pack Attack», «The wolf's Strikes deal...», «Knockdown», «Fonte: Pathfinder Monster Core», «Acrobatics +7», tratti «Dinosaur», «Minion», «Leshy»); intestazione «Famigli & Compagni» con «&».
- Screenshot: shots/ev2-card.png, shots/ev2-roll-*.png
- File sospetto: n.d.
- Gravita': bassa

### P6 - Tocco della Tempesta (Fallimento)
- Esito: OK
- Passi: +Bonus > Effetti > ricerca «Tocco della Tempesta» > scelta «Fallimento / Fallimento critico: -3 m» (select) > Attiva.
- Atteso / osservato: carta «-3 m Circostanza tutte le velocità», nessun «all-speeds»; velocita' della scheda da 7,5 m a 4,5 m con l'effetto attivo (testata con il PG chierico, base 7,5 m). Anteprima con «Successo»: «-1,5 m ... tutte le velocità».
- Screenshot: shots/fx1-attivata.png
- File sospetto: n.d.
- Gravita': n.d.

### P7 - Console
- Esito: OK. Nessun errore rosso (`console.error`/pageerror) sui percorsi P1-P6 (handler attivo su tutti gli script di scheda; `done()` non ha segnalato errori nuovi). Il dev server ha comunque segnalato in avvio nulla di bloccante.

## Anomalie fuori lista
- Fixture G-chierico-L5: «Iniziato al Dominio - Scelta richiesta» (nessun dominio scelto, quindi niente incantesimo focus): atteso per la fixture, non un bug.

## Non verificato / residuo
- «+N altri» in pagina 4 (la fixture stampa-incantesimi-L9 non trabocca; usare stampa-molte-righe).
- Casella del Mediatore di Patti: effetto reale sul tiro dopo la spunta.
- «Evoca…» da «Lancia», congedo, riposo lungo con evocazioni attive, eidolon.
- Rimozione di un effetto attivo (selettore non trovato dallo script).
- Sessione interrotta per fine budget dopo P7; nessun giro mobile (non richiesto).
- Stato finale: dev server 5181 fermato, nessun Chromium aperto.
