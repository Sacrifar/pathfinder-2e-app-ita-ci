# Resoconto della prova L12 (sensibilità del banco congelato)

Il metodo e l'elenco congelato sono nella versione congelata di [prova-metodo.md](https://github.com/Sacrifar/pathfinder-2e-app-ita/blob/4e6d4088f6948301b1181775dc7945b022da6769/docs/certificazione/prova-metodo.md) (commit `4e6d4088f`, branch `claude/cert-prova`). Nella stessa versione ci sono [campione.txt](https://github.com/Sacrifar/pathfinder-2e-app-ita/blob/4e6d4088f6948301b1181775dc7945b022da6769/docs/certificazione/prova/campione.txt) e le patch. La copia di `prova-metodo.md` in questo branch è più vecchia.

La prova si è svolta fra il 19 e il 20/12/2026.

- **Partenza:** senza patch il banco era verde su tutti i 9 strati e su tutti i 57 PG (run 50415532460).
- **Esecuzione:** 94 patch, una alla volta, ognuna seguita dal banco intero in CI, su due esecutori in parallelo. L'esito di ogni patch è nella tabella in fondo.
- **Pertinenza:** l'ha giudicata Gemini a contesto pulito, in due giri: 17 rossi nel primo e 5 nel secondo. Tutti e 22 i rossi sono pertinenti; c'è un solo dubbio, descritto sotto.

## Quote (§4 del metodo)

| Quota | Valore | Note |
|---|---:|---|
| **A**, 58 voci | **17 su 58, 29,3%** | Previsione: 40–88% con tutti i controlli, 31–48% con il solo B |
| **Campione di N** | **5 su 40, 12,5%** | Intervallo ipergeometrico al 95% sulla quota di N: 5,7–24,1% |
| **Pieno stimato** | **17,4%** | Intervallo 12,6–25,6% |
| Pieno stimato senza W | 19,5% | 55 voci in A e 120 in N, di cui 35 estratte |
| Solo voci reinserite | A 17 su 57, campione 5 su 37 | Escluse le quattro non reinserite (vedi sotto): per il punto 4 contano come verdi |

**La soglia dell'80% non è raggiunta.** Il risultato sta anche sotto il limite inferiore della previsione.

## Per tipo di controllo (colonna «Serve»)

| Serve | A | Campione di N |
|---|---:|---:|
| B: quattro strati e proprietà | 16 su 29 | 4 su 14 |
| S: situazioni | 1 su 9 | 1 su 7 |
| O: ordine delle copie, rimozione e ripresa | 0 su 4 | 0 su 4 |
| N: nomi e prerequisiti | 0 su 5 | 0 su 3 |
| C: comandi a schermo | 0 su 6 | 0 su 7 |
| W: solo browser | 0 su 3 | 0 su 5 |
| nessuno (fuori dalla portata prevista) | 0 su 2 | — |

Sui difetti di tipo B il banco congelato ne ha presi poco più di metà in A (16 su 29) e meno di un terzo nel campione (4 su 14). Sugli altri tipi è stato quasi cieco: 2 rossi su 55 voci fra A e campione, entrambi di situazioni.

In A, gli esiti rispetto alla previsione:
- «sì»: 13 rossi su 23;
- «forse»: 4 su 19;
- «no»: 0 su 7;
- «no in B»: 0 su 9.

### I «sì» rimasti verdi

Sono 10, di cui 9 reinseriti.

| Gruppo | Voci | Strato del registro |
|---|---|---|
| Testo italiano della scheda | B199, B356, B537, B686 | scheda IT |
| Situazioni sui tiri | B041, B299, B302, B352 | numeri o scheda, con S |
| Dedizione dello Psichico: la scelta di chi è già addestrato addestra tutti | B820 | numeri |
| Non reinserita | B439 | — |

### Mancanze notevoli del campione N

- B385: la CA ignora il grado di armatura ottenuto da un talento.
- B331: scendere e risalire di livello cura il PG.
- B243: il caricamento perde il danno persistente.

## Note obbligatorie (punti 4 e 7 del metodo)

**Voci non reinserite.** Contano come verdi e restano nel denominatore.
- **B439 (A):** annullare `fa04b9a48` non basta, il nome resta italiano grazie a `8de098ef9`. Ricreare il sintomo vorrebbe dire costruire un difetto nuovo.
- **B278 (N):** oggi tutti i chiamanti ricostruiscono il conteggio con `reconcileDedicationTracking`. Il testimone è rosso, ma sulla scheda non c'è nessun effetto.
- **B807 (N):** per la coppia congelata, piano e scheda seguono lo stesso ordine. Ricreare lo scarto vorrebbe dire cambiare il criterio introdotto dopo da `0805695d2` (B811).
- **B307 (N):** il sintomo è coperto da `b6e0986e3` e `8a092754a`, correzioni successive su altre righe. Disattivarle reinserirebbe difetti diversi.

**Correzione di definizione dopo il congelamento, con denominatore invariato.** Per B667 il revisore ha precisato il «difetto da reinserire»: «con il piano nascosto l'avviso sbaglia il numero di scelte». La parte sul contatore degli avvisi è stata tolta, perché toccava solo la preparazione dei test.

**Dubbio del giudice su B378, deciso pertinente dal coordinatore.**
- La patch toglie `rebuildBaseSlots` dal ramo Bardo di `recalculateCharacter`.
- Il rosso cade sullo stesso dato, cioè gli slot di un Bardo dopo un ricalcolo: strato salvataggio, bard-02, `spellSlots.10.max` da 2 a 3.
- Il sintomo storico, la discesa da L20 a L1, non emerge. Lo strato proprietà cambia livello passando da `updateSpellSlotsForLevel`.
- Il punto 7 chiede che la differenza riguardi la voce toccata, non che riproduca il sintomo.
- **Buco che ne risulta:** il banco congelato non copre la discesa di livello fatta col solo ricalcolo.

**Da confermare nel browser.** Sono difetti W, con le prove CSS nei testimoni: B361 a 768 px; B358, B081 e B406 a 375 px; B049.

## Cosa resta da misurare

Questa prova misura il banco **congelato**. Le aggiunte fatte dopo, cioè situazioni e testi italiani (#818), oracolo (#819) e regole (#821), **non** contano qui.

Che coprano i «sì» mancati per ora è un'**attesa**, non una misura. Il dato a parte riapplica sul banco di oggi due gruppi:
- i 9 «sì» reinseriti rimasti verdi;
- i 15 «forse» verdi, più B385.

Ogni rosso passa dal giudice prima di contare. Il risultato è nella sezione seguente, separata dalla quota ufficiale.

## Dato a parte: il banco di oggi (2026-12-21)

**Non cambia la quota ufficiale**, che resta quella del banco congelato.

**Come si è svolto:**
- **Base:** `225917bae` (`lavoro/migliorie-6`), con #818, #819, #820, #821 e #822.
- **Controllo senza patch:** sulla stessa base il banco era verde (run 50705912286).
- **Patch:** le stesse del congelamento, riapplicate una alla volta sul codice di oggi, ognuna con un giro intero del banco in CI.
- **Giudice:** Gemini a contesto pulito, con lo stesso brief della prova e la regola di pertinenza invariata.

**B041 non è riapplicabile.** La #821 ha riscritto il danno del Ladro con Infiacchito (`pf2e-math.ts`), quindi la patch non si applica più. Conta come «non misurata».

| Gruppo | Rossi pertinenti | Voci |
|---|---:|---|
| «sì» reinseriti rimasti verdi | 3 su 8 (B041 escluso) | rossi B302, B356, B537; verdi B199, B299, B352, B686, B820 |
| «forse» rimasti verdi | 1 su 15 | rosso B160; verdi B036, B052, B201, B267, B280, B353, B597, B611, B619, B632, B684, B821, B822, B824 |
| B385 (campione) | 0 su 1 | verde |

**Chi ha preso i 4 rossi.** Tutti e quattro sono aggiunte della #818, e Gemini li ha giudicati pertinenti:
- B302: situazioni sui tiri, cioè la CD di classe nei dettagli con le condizioni;
- B356, B537 e B160: controllo dei testi italiani, nella scheda e nella scheda montata.

**Quota di A ricalcolata sul banco di oggi:** 21 su 58, cioè il 36,2% (era 29,3%). Lo è solo se ogni voce non riprovata resta com'era al congelamento: è una stima, non una misura nuova.

**Cosa resta scoperto.** I 19 verdi sono analizzati in [contratti.md](contratti.md):
- i motivi per cui sfuggono;
- i contratti che ne prendono una parte;
- i lotti per gli altri.

Esiti per voce: run in `ci-banco/dato-*` del repo CI. Fascicoli e verdetti del giudice nello scratchpad del coordinatore (`giudice-dato/`).

## Conclusioni per il progetto

1. Il banco del pilota, al congelamento, prendeva poco più di metà dei difetti di tipo B in A e un terzo nel campione. Sugli altri tipi di controllo era quasi cieco.
2. Le aree senza copertura, sommando A e campione:
   - comandi a schermo: 0 su 13;
   - ordine delle copie e ripresa: 0 su 8;
   - nomi e prerequisiti: 0 su 8;
   - situazioni: 2 su 16.
3. I lotti già decisi sono due:
   - i contratti: ordine delle copie, ripresa, discesa e risalita di livello, salvataggio e ricarica;
   - l'oracolo nel giro, con B385 come caso.

   Comandi e nomi richiedono un lotto proprio.

## Esito per patch

| Bug | Insieme | Serve | Previsione | Esito | Run | Pertinenza |
|---|---|---|---|---|---|---|
| B006 | A | O | no | verde | 50420372090 | — |
| B036 | A | S | forse | verde | 50608831972 | — |
| B041 | A | S | sì | verde | 50425208978 | — |
| B052 | A | S | forse | verde | 50429709453 | — |
| B053 | A | S | no in B | verde | 50434034099 | — |
| B160 | A | B | forse | verde | 50517552402 | — |
| B199 | A | B | sì | verde | 50438083499 | — |
| B201 | A | N | forse | verde | 50441836498 | — |
| B214 | A | B | sì | rosso | 50445569639 | pertinente |
| B215 | A | B | sì | rosso | 50449040179 | pertinente |
| B216 | A | B | sì | rosso | 50452781023 | pertinente |
| B217 | A | W | no | verde | 50456732640 | — |
| B222 | A | B | sì | rosso | 50460453809 | pertinente |
| B227 | A | N | no in B | verde | 50464365153 | — |
| B232 | A | B | sì | rosso | 50467608968 | pertinente |
| B244 | A | B | sì | rosso | 50470847825 | pertinente |
| B260 | A | B | sì | rosso | 50474611460 | pertinente |
| B267 | A | N | forse | verde | 50478395505 | — |
| B280 | A | N | forse | verde | 50482262568 | — |
| B299 | A | S | sì | verde | 50486333637 | — |
| B301 | A | S | sì | rosso | 50490121433 | pertinente |
| B302 | A | S | sì | verde | 50494103485 | — |
| B352 | A | S | sì | verde | 50497483626 | — |
| B353 | A | N | forse | verde | 50612499973 | — |
| B356 | A | B | sì | verde | 50501547656 | — |
| B363 | A | C | no in B | verde | 50505422103 | — |
| B378 | A | B | sì | rosso | 50509194979 | pertinente (dubbio, deciso dal coordinatore) |
| B381 | A | S | no in B | verde | 50616408891 | — |
| B406 | A | W | no | verde | 50513378653 | — |
| B439 | A | B | sì | non reinserita (verde) | — | — |
| B537 | A | B | sì | verde | 50620107742 | — |
| B561 | A | W | no | verde | 50521835403 | — |
| B597 | A | B | forse | verde | 50526046615 | — |
| B611 | A | O | forse | verde | 50624593296 | — |
| B618 | A | B | sì | rosso | 50530016640 | pertinente |
| B619 | A | O | forse | verde | 50534093249 | — |
| B632 | A | O | forse | verde | 50538411012 | — |
| B653 | A | C | no in B | verde | 50541823647 | — |
| B664 | A | C | no in B | verde | 50628667160 | — |
| B665 | A | C | no in B | verde | 50545690550 | — |
| B667 | A | C | no in B | verde | 50632372979 | — |
| B675 | A | C | no in B | verde | 50549714751 | — |
| B684 | A | B | forse | verde | 50553441742 | — |
| B686 | A | B | sì | verde | 50557229525 | — |
| B710 | A | (nessuno) | no | verde | 50560708541 | — |
| B713 | A | B | sì | rosso | 50564352577 | pertinente |
| B717 | A | (nessuno) | no | verde | 50567610776 | — |
| B771 | A | B | forse | rosso | 50571437211 | pertinente |
| B780 | A | B | sì | rosso | 50575115999 | pertinente |
| B782 | A | B | forse | rosso | 50578559723 | pertinente |
| B784 | A | B | sì | rosso | 50581882252 | pertinente |
| B786 | A | B | forse | rosso | 50637573567 | pertinente |
| B796 | A | B | forse | rosso | 50585367216 | pertinente |
| B817 | A | B | no | verde | 50588769983 | — |
| B820 | A | B | sì | verde | 50641644178 | — |
| B821 | A | B | forse | verde | 50592259166 | — |
| B822 | A | B | forse | verde | 50595505864 | — |
| B824 | A | B | forse | verde | 50598788160 | — |
| B049 | N | S | — | verde | 50602494512 | — |
| B325 | N | C | — | verde | 50606153640 | — |
| B237 | N | B | — | rosso | 50609614194 | pertinente |
| B320 | N | S | — | verde | 50613244015 | — |
| B278 | N | O | — | non reinserita (verde) | — | — |
| B633 | N | O | — | verde | 50645332133 | — |
| B346 | N | W | — | verde | 50617491982 | — |
| B196 | N | B | — | rosso | 50649494488 | pertinente |
| B091 | N | B | — | verde | 50654697911 | — |
| B718 | N | B | — | verde | 50621812259 | — |
| B494 | N | S | — | verde | 50626103727 | — |
| B673 | N | C | — | verde | 50629764283 | — |
| B319 | N | S | — | verde | 50633872412 | — |
| B682 | N | S | — | verde | 50637969184 | — |
| B385 | N | B | — | verde | 50642232123 | — |
| B603 | N | B | — | verde | 50646646266 | — |
| B257 | N | B | — | rosso | 50651080038 | pertinente |
| B328 | N | N | — | verde | 50658775219 | — |
| B655 | N | C | — | verde | 50655262050 | — |
| B700 | N | W | — | verde | 50538430789 | — |
| B298 | N | S | — | rosso | 50542461795 | pertinente |
| B331 | N | B | — | verde | 50546457259 | — |
| B676 | N | C | — | verde | 50550124049 | — |
| B177 | N | N | — | verde | 50554542545 | — |
| B807 | N | O | — | non reinserita (verde) | — | — |
| B652 | N | C | — | verde | 50558472249 | — |
| B354 | N | B | — | verde | 50562369537 | — |
| B326 | N | B | — | verde | 50566194361 | — |
| B415 | N | N | — | verde | 50570064155 | — |
| B012 | N | B | — | verde | 50573333868 | — |
| B104 | N | C | — | verde | 50576543006 | — |
| B071 | N | S | — | verde | 50579674196 | — |
| B361 | N | W | — | verde | 50583110663 | — |
| B362 | N | C | — | verde | 50586225942 | — |
| B358 | N | W | — | verde | 50589550186 | — |
| B243 | N | B | — | verde | 50593613046 | — |
| B307 | N | B | — | non reinserita (verde) | — | — |
| B634 | N | O | — | verde | 50597070495 | — |
| B220 | N | B | — | rosso | 50600442418 | pertinente |
| B081 | N | W | — | verde | 50605042465 | — |
