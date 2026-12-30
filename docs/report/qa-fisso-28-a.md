# QA fisso prima del deploy, blocco A (QF-01…18)

Commit provato: `875614c5c4dc38b432d4392dc3cd58fcef813b8c`, ramo `claude/qa-fisso-28-a`. Server di sviluppo sulla porta 5191, Chromium di Playwright, senza login. Data: 2026-12-27.

## Esito

**18 righe: 18 OK, 0 KO, 0 NP, 0 ricette errate.** Una ricetta precisata (QF-14). Nessun rilievo fuori lista di gravità media o superiore.

| Riga | Larghezza e lingua | Esito | Letto a schermo |
|---|---|---|---|
| QF-01 | 1440 IT | OK | For 16, Des 12, Cos 16, Int 12, Sag 10, Car 12; PF 21/21; CA 14; +8/+6/+3; Percezione +5; Atletica +6, Intimidazione +4; Pugno +8/+4/+0 |
| QF-02 | 375 EN | OK | Il PG vuoto si apre su «Creation and levels»; stessi numeri di QF-01; 10 pagine visitate, nessun testo italiano, larghezza 375 su 375 |
| QF-03 | 375 IT | OK | Dopo la ricarica: stesse scelte (9/9 aumenti, Atletica) e stessi numeri |
| QF-04 | 1440 IT | OK | «Carica Improvvisa» nel piano e in Talenti; scelte da fare da 6 a 5 |
| QF-05 | 375 EN | OK | Resta solo «Vicious Swing» nel piano, in Feats e nei dati salvati |
| QF-06 | 1440 IT | OK | For 18, Des 14, Cos 18, Sag 12; PF 78; CA 19; +13/+11/+10; Percezione +10; Atletica +11, Intimidazione +8 |
| QF-07 | 375 EN | OK | Level 2; HP 34/34; AC 15; +9/+7/+4 |
| QF-08 | 1440 IT | OK | Al 1° i numeri di QF-01; di nuovo al 5° talento, aumenti e numeri di QF-06 senza rifare nulla |
| QF-09 | 375 IT | OK | Al 4°: PF 60/60, CA 21, +11/+9/+8. Al 5°: numeri di G5, armi comprese |
| QF-10 | 1440 EN | OK | Fino al 20° e ritorno senza errori; al 20° «+» è disattivato e tutte le linguette si aprono; al 5° AC 22, HP 78/78, Fort +13 |
| QF-11 | 1440 IT | OK | File scaricato; due schede in elenco; copia con stessi numeri, oggetti e 15 mo; originale identico byte per byte nei dati salvati |
| QF-12 | 375 EN | OK | Si apre una copia con id nuovo: AC 22, HP 78/78, Longsword, Chain Mail, Steel Shield; due «QF Guerriero» in elenco |
| QF-13 | 1440 IT | OK | I tre nomi cambiano come atteso in EN e tornano in IT; numeri identici |
| QF-14 | 1440 IT | OK | Due Spade d'Arme in Armi, 14 mo, CA 22 e tiri invariati |
| QF-15 | 1440 IT | OK | 3 pagine A4, nessuna vuota; tutti i valori attesi, Spada d'Arme +13/+8/+3 |
| QF-16 | 375 EN | OK | «ARMOR CLASS 22», «Fortitude +13», nessun testo italiano, 375 su 375, pulsante «Print / Save as PDF» funzionante |
| QF-17 | 1440 EN | OK | 4 pagine A4, nessuna vuota; DC 24, attacco +14 |
| QF-18 | 1440 IT | OK | I Colpi chiudono con «+3 altri» in Mischia e «+3 altri» in Distanza; nessuna riga tagliata o fuori dal bordo |

Console: in tutto il giro solo l'avviso del browser su `apple-mobile-web-app-capable` deprecato. Nessun errore.

## Come è stato provato

- Passi fatti dai comandi dell'app; le fixture sono state seminate nel salvataggio locale, come dice la ricetta.
- Stampa (15, 17, 18): aperta dal Menu, controllato che la vista chiami una volta la stampa del browser, poi generato il PDF, contate le pagine e guardate tutte. Bordi e riquadri misurati anche nel DOM.
- Schermate guardate per le righe di layout e per i risultati principali, a 1440 e a 375.

## Ricetta precisata

- **QF-14:** l'arma comprata va in mano e si vede in Armi, non in Equipaggiamento. L'atteso ora dice dove guardare e aggiunge il Volume 5/14. Il comportamento dell'app non è cambiato.

I nomi e le linguette della scheda «Nuova» a 375 scritti nella ricetta corrispondono a quelli a schermo.

## Fuori lista

Nessuno blocca il deploy.

- **Cosmetico.** Finestra «Attribute Boosts» in inglese: «(Cannot be the selected ability above)» accanto a «Attribute» nel resto della finestra. Nella scelta della classe si legge anche «KEY ABILITY».
- **Osservazione, non un difetto accertato.** In QF-14 la seconda spada risulta impugnata con spada e scudo già in mano, senza avviso. Non ho cercato se è voluto.
- **Fixture, non app.** `stampa-incantesimi-L9.json` ha Iniziato del Dominio senza divinità né dominio scelti: all'apertura i punti focus salvati (1/2) diventano 0/0, e in stampa «Focus Points» resta senza caselle. Non tocca l'atteso di QF-17, ma la fixture non prova le caselle dei punti focus.

## Non verificato

- Il dialogo di stampa vero: nel browser automatico non esiste, la chiamata è stata intercettata.
- Telefono vero e altri browser.
- Test, tipi e lint: non lanciati, non erano nel brief.
