# QA fisso prima del deploy, giro 29, blocco A (QF-01…18)

Commit provato: `2d0e31f5f88706bb60d7cfd16cf9c3defe1d297f`, ramo `claude/qa-fisso-29-a`. Server di sviluppo sulla porta 5191, Chromium di Playwright, senza login. Data: 2026-12-29.

## Esito

**18 righe: 18 OK, 0 KO, 0 NP, 0 ricette errate.** Per il blocco A niente ferma il deploy.

| Riga | Vista | Esito | Letto a schermo |
|---|---|---|---|
| QF-01 | 1440 IT | OK | For 16, Des 12, Cos 16, Int 12, Sag 10, Car 12; PF 21/21; CA 14; +8/+6/+3; Percezione +5; Atletica +6, Intimidazione +4; Pugno +8/+4/+0 |
| QF-02 | 375 EN | OK | Il PG vuoto si apre su «Creation and levels»; stessi numeri di QF-01; 10 pagine visitate, nessun testo italiano, nessuno scorrimento orizzontale |
| QF-03 | 375 IT | OK | Dopo la ricarica stesse scelte (9/9 aumenti, Atletica) e stessi numeri |
| QF-04 | 1440 IT | OK | «Carica Improvvisa» nel piano e in Talenti; scelte da fare da 6 a 5 |
| QF-05 | 375 EN | OK | Resta solo «Vicious Swing» nel piano, in Feats e nei dati salvati |
| QF-06 | 1440 IT | OK | For 18, Des 14, Cos 18, Sag 12; PF 78/78; CA 19; +13/+11/+10; Percezione +10; Atletica +11, Intimidazione +8 |
| QF-07 | 375 EN | OK | Level 2; HP 34/34; AC 15; +9/+7/+4 |
| QF-08 | 1440 IT | OK | Al 1° i numeri di QF-01; di nuovo al 5° talenti, aumenti e numeri di QF-06 senza rifare nulla |
| QF-09 | 375 IT | OK | Al 4°: PF 60/60, CA 21, +11/+9/+8. Al 5°: numeri di G5, armi comprese |
| QF-10 | 1440 EN | OK | Fino al 20° e ritorno senza errori; al 5° AC 22, HP 78/78, Fort +13 |
| QF-11 | 1440 IT | OK | File scaricato; due schede salvate; copia con stessi numeri, armi, oggetti e monete; originale invariato nei dati salvati |
| QF-12 | 375 EN | OK | Si apre una copia nuova: AC 22, HP 78/78, Longsword, Chain Mail, Steel Shield; due «QF Guerriero» in elenco |
| QF-13 | 1440 IT | OK | I tre nomi cambiano come atteso; numeri identici; tornando in IT il testo della scheda è uguale a prima |
| QF-14 | 1440 IT | OK | Due Spade d'Arme in Armi, 14 mo, Volume 5/14, CA e tiri invariati |
| QF-15 | 1440 IT | OK | 3 pagine, nessuna vuota; tutti i valori attesi, Spada d'Arme +13/+8/+3 |
| QF-16 | 375 EN | OK | «ARMOR CLASS 22», «Fortitude +13», nessun testo italiano, nessuno scorrimento orizzontale, «Print / Save as PDF» chiama la stampa |
| QF-17 | 1440 EN | OK | 4 pagine, nessuna vuota; DC 24, attacco +14 |
| QF-18 | 1440 IT | OK | «+3 altri» in fondo a Mischia e a Distanza; nessuna riga tagliata o fuori dal bordo |

**Console:** nessun errore e nessun avviso dell'app.

## Rilievi

- **Bloccanti:** nessuno.
- **Non bloccanti:** nessuno.

## Come è stato provato

- Uno script unico, con le righe indipendenti in parallelo in un solo Chromium. Passi fatti dai comandi dell'app; le fixture sono state seminate nel salvataggio locale, come dice la ricetta.
- Righe rilanciate. Nel primo giro QF-01 non è partita: nove viste aperte insieme rallentavano il server di sviluppo oltre il minuto di attesa. QF-03, 06 e 08 usano quel personaggio e sono cadute con lei. In QF-02 lo script scambiava per italiano il «per» inglese di «1 min per 5 ft». Con due sole catene aperte e il filtro corretto, QF-01…08 sono tutte OK.
- Errore di console dello script, non dell'app: nel primo giro il codice di preparazione leggeva `localStorage` nella pagina vuota iniziale. Corretto; le righe 01-08, 15 e 18, rilanciate dopo, hanno la console vuota. Le altre avevano solo quell'errore.
- Stampa (15, 17, 18): aperta dal Menu, poi generato il PDF e contate le pagine. In QF-18 bordi e righe sono misurati nel DOM e la pagina 1 è stata guardata.
- QF-18: la fixture MR stampa 4 pagine. È giusto: la quarta elenca gli incantesimi che dà l'arma Aerekostes.

## Non verificato

- Il dialogo di stampa vero: nel browser automatico la chiamata è intercettata.
- I PDF di QF-15 e QF-17 sono controllati su testo e numero di pagine, non a vista.
- Telefono vero, altri browser, build di produzione.
- Test, tipi e lint: non lanciati, il brief non li chiede (CI e banco già verdi su questo commit).
