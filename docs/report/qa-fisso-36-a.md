# QA fisso prima del deploy, giro 36, blocco A (QF-01…18)

Codice dell'app provato: `1b46b8f63` (`git diff --stat 1b46b8f63 HEAD -- src` vuoto), ramo `claude/wizardly-antonelli-31e997`. Server di sviluppo sulla porta 5191, Chromium di Playwright, senza login. Data: 2027-01-02.

## Esito

**18 righe: 18 OK, 0 KO, 0 NP, 0 ricette errate.** Per il blocco A niente ferma il deploy.

| Riga | Vista | Esito | Letto a schermo |
|---|---|---|---|
| QF-01 | 1440 IT | OK | For 16, Des 12, Cos 16, Int 12, Sag 10, Car 12; PF 21/21; CA 14; +8/+6/+3; Percezione +5; Atletica +6, Intimidazione +4; Pugno +8/+4/+0 |
| QF-02 | 375 EN | OK | Il PG vuoto si apre su «Creation and levels»; stessi numeri di QF-01; 10 pagine visitate, nessun testo italiano, nessuno scorrimento orizzontale |
| QF-03 | 375 IT | OK | Prima e dopo la ricarica stesse scelte (9/9 aumenti, Atletica) e stessi numeri |
| QF-04 | 1440 IT | OK | «Carica Improvvisa» nel piano e in Talenti; scelte da fare da 6 a 5 |
| QF-05 | 375 EN | OK | Resta solo «Vicious Swing» nel piano, in Feats e nei dati salvati |
| QF-06 | 1440 IT | OK | For 18, Des 14, Cos 18, Sag 12; PF 78/78; CA 19; +13/+11/+10; Percezione +10; Atletica +11, Intimidazione +8 |
| QF-07 | 375 EN | OK | Level 2; HP 34/34; AC 15; +9/+7/+4 |
| QF-08 | 1440 IT | OK | Al 1° i numeri di QF-01; al 5° piano, talenti e aumenti uguali a prima e numeri di QF-06 |
| QF-09 | 375 IT | OK | Al 4°: PF 60/60, CA 21, +11/+9/+8. Al 5°: numeri di G5, armi e abilità comprese |
| QF-10 | 1440 EN | OK | Fino al 20° e ritorno senza errori; al 5° AC 22, HP 78/78, Fort +13 |
| QF-11 | 1440 IT | OK | File scaricato; una sola scheda in più; copia uguale all'originale nei dati salvati (a parte id e date) e nei numeri; originale invariato |
| QF-12 | 375 EN | OK | Si apre una copia nuova: AC 22, HP 78/78, Longsword +13/+8/+3, Chain Mail, Steel Shield; due «QF Guerriero» in elenco |
| QF-13 | 1440 IT | OK | I tre nomi cambiano come atteso; numeri identici; tornando in IT il testo della scheda è uguale a prima |
| QF-14 | 1440 IT | OK | Due Spade d'Arme in Armi, 14 mo, Volume 5/14, CA e tiri invariati |
| QF-15 | 1440 IT | OK | 3 pagine, nessuna vuota; tutti i valori attesi |
| QF-16 | 375 EN | OK | «ARMOR CLASS 22», «Fortitude +13», nessun testo italiano, nessuno scorrimento orizzontale; «Print / Save as PDF» chiama la stampa |
| QF-17 | 1440 EN | OK | 4 pagine, nessuna vuota; in pagina 4 «Attack +14 · DC 24» |
| QF-18 | 1440 IT | OK | «+3 altri» in fondo a Mischia e a Distanza; nessuna riga tagliata o fuori dal bordo |

**Console:** nessun errore e nessun avviso dell'app in tutti i gruppi.

## Rilievi

- **Bloccanti:** nessuno.
- **Non bloccanti:** nessuno.

## Come è stato provato

- Uno script unico in sette gruppi, uno alla volta, con un solo Chromium e un profilo usa e getta: 70 confronti, tutti uguali all'atteso nel giro finale. I passi passano dai comandi dell'app; le fixture sono seminate nel salvataggio locale.
- Alcuni gruppi sono stati rilanciati per errori dello script, non dell'app: selettori sbagliati (finestra degli aumenti di livello, abilità di classe al telefono, voci di «More», pulsante della lingua) e un separatore letto dentro i PF. Nessuna riga ha mostrato un valore sbagliato dell'app.
- QF-03 parte dal personaggio salvato da QF-01, riaperto in un profilo nuovo a 375.
- Stampa (15, 17, 18): aperta dal Menu, poi generato il PDF e contate le pagine. In QF-18 bordi e righe sono misurati nel DOM e la pagina 1 è stata guardata.
- QF-18: la fixture MR stampa 4 pagine, come nel giro 29: la quarta elenca gli incantesimi che dà l'arma Aerekostes.

## Non verificato

- Il dialogo di stampa vero: nel browser automatico la chiamata è intercettata.
- I PDF di QF-15 e QF-17 sono controllati su testo della vista e numero di pagine, non a vista.
- QF-02: non sono state aperte «Rest» e «Class features and choices».
- QF-10: la schermata è stata letta al 20° e al 5°, non a ogni livello intermedio; la console invece è stata seguita per tutto il percorso.
- Telefono vero, altri browser, build di produzione.
- Test, tipi e lint: non lanciati, l'incarico chiede solo prove e report.
