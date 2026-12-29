# Fix dei due rilievi del ricontrollo QA di #305 (report `docs/report/qa-305.md`, PR #306) e della revisione di #307

Branch `claude/fix-qa-305` da `origin/lavoro/migliorie-6` (62dd12d51). PR #307. CSS, più un suggerimento sulla freccetta di apertura (`SessionPanel`) e la forma breve di «PF non impostati» (`CombatantStatsEditor`).

## 1. A 768 le righe senza condizioni su due linee
A 768 l'elenco è largo 582 px (riga 560). La riga col nome lungo senza PF chiedeva circa 677 px: nome 130, PF e CA 235, «Condizione» 107, pulsanti 187, spazi 18.

In `gm-session.css`, sempre sopra 767 px di finestra, oltre a quello che vale sotto 800 px di elenco:
- **sotto 710 px di elenco**: «+ Condizione» mostra solo l'icona (testo nel DOM; `title` e `aria-label` «Condizione: nome» c'erano già); spazio tra gli elementi 4 px; **«PF non impostati» diventa «PF —»**;
- **sotto 620 px di elenco**: nelle righe con la freccetta di apertura le frecce di ordine compaiono solo nella riga aperta, come sul telefono. Le righe dei giocatori le tengono sempre.

### Dopo la revisione di #307
- **M1 (media)**: nel primo commit le frecce sparivano sotto 710 px, quindi anche a 1280 (633 px) e 1366 (683 px), e sono l'unico modo di riordinare. Ora la soglia è **620 px**: sui portatili restano visibili e raggiungibili da tastiera. Sotto la soglia, a riga chiusa, `title` e `aria-label` della freccetta di apertura dicono «Dettagli: commento, salute, rinomina, rimuovi (e frecce per cambiare l'ordine)» (nuova chiave `gm.rowReorderHint`, IT e EN). La soglia sta in due posti (`TRACKER_ARROWS_MIN_WIDTH`, misurata con un `ResizeObserver`, e il container query); un test li tiene uguali. Vale anche sul telefono, dove le frecce erano già solo nella riga aperta.
- **B1 (bassa)**: la barra mostra «PF —»; la frase intera resta nel DOM (nascosta solo alla vista), nel `title` («PF non impostati · …») e nell'`aria-label` («Danno / cura: nome (PF non impostati)»).

**Compromesso rimasto**: sotto 710 px di elenco «Condizione» è un «+» senza scritta (UX-05 chiedeva la parola); sotto 620 px (circa 768–805 px di finestra a una colonna e 1100–1250 a due colonne; il secondo limite è interpolato) per riordinare un mostro serve aprire la riga, che aperta è alta due linee. A 1280 e 1366 le righe **con** una condizione tornano su due linee (come in `lavoro/migliorie-6`), perché le frecce occupano di nuovo la linea.

## 2. «Imposta PF» tagliato a 375
Nella riga con una condizione il riquadro PF era largo 83 px; «Imposta PF» chiedeva 76 px in un pulsante da 62-63 (`scrollWidth`/`clientWidth`). In `gm-mobile.css`: nella riga **con un chip di condizione**, mentre il riquadro PF è aperto, PF e CA prendono tutta la linea e la condizione va a capo sotto. Un minimo sul solo riquadro lo avrebbe fatto uscire di nuovo sopra «CA».

## Come sono state prese le misure
**Pannello GM vero** (`/gm/monsters`, app intera sul dev server): rotte, layout, barra laterale, componenti, CSS e font dell'app. Una modalità locale senza accesso **non esiste** (senza utente la scheda del tavolo mostra solo «Accedi»), quindi ho usato una configurazione Vite temporanea, mai committata, che sostituisce solo `AuthContext` (utente finto) e gli ascoltatori della sessione di `gmSession` (tavolo in memoria). Nessun accesso, nessuna credenziale, nessuna scrittura sul cloud. Limite: i combattenti non sono stati aggiunti a mano e le scritture (PF, turno, ordine) non sono provate.

Combattenti: «Pitborn Adept» (Accecato, turno corrente), «Capitano della Guardia Necromantica di Absalom Settentrionale» (senza PF, senza condizioni), lo stesso «…Meridionale» (PF 120/120, Affaticato), «QA-K Mago» (giocatore), «QA Goblin» (ultima riga).

## Misure CSS
- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; regole nel file di quelle che devono battere, senza `!important`.

Altezza della **linea** della riga in px (la scheda della riga è 14 px di più), **dopo** l'ultima modifica. Nessuna riga trabocca, nessuno scorrimento orizzontale.

| finestra | elenco | Capitano senza PF (nome, px) | QA Goblin | QA-K Mago | Pitborn, Accecato | Capitano, Affaticato | frecce nei mostri chiusi |
|---|---|---|---|---|---|---|---|
| 1440 | 734 | 44 (85) | 44 | 44 | 76 | 88 | sì |
| 1366 | 683 | 44 (161) | 44 | 44 | 76 | 88 | sì |
| 1280 | 633 | 44 (111) | 44 | 44 | 76 | 88 | sì |
| 1140 | 552 | 44 (96) | 44 | 44 | 76 | 88 | no |
| 1100 | 528 | 44 (73) | 44 | 44 | 76 | 88 | no |
| 1024 | 838 | 44 (103) | 44 | 44 | 44 | 88 | sì |
| 806 | 620 | 44 (98) | 44 | 44 | 76 | 88 | sì |
| 768 | 582 | 44 (126) | 44 | 44 | 76 | 88 | no |

Confronto con `lavoro/migliorie-6`: a 768 le due righe senza condizioni erano 88 (ora 44). A 1100–1150 la base **non è stata misurata**. Sul Capitano senza PF: con un CSS intermedio (soglia 709, spazi di 6 px) era 88 a 1150; col primo commit era 44 a 1150 e 88 a 1100; ora è 44 a 1100 e 1140.

«PF —»: a 1440 e 1024 la frase intera (111 px), a 1366, 1280, 1140, 1100, 806 e 768 il segno (14 px) con la frase nascosta alla vista (1 px). A 375 la frase intera.

Suggerimento sulla freccetta: presente a 1140, 1100, 768 e 375; assente a 1440, 1366, 1280, 1024 e 806. A 1366 un pulsante «Sposta giù nell'iniziativa» riceve il focus. Nel pannello del browser di prova la misura arriva solo dopo che la pagina è stata disegnata.

Dal primo commit (non rimisurati, regole invariate): riquadro PF dell'ultima riga davanti a ciò che segue l'elenco, nessun controllo coperto (1440, 1024, 768, 1280, 1150, 1100, 1920); a 1920 tutte le righe su una linea.

A 375 (x in px; tra parentesi `scrollWidth`/`clientWidth`):

| riga | riquadro in `migliorie-6` | «Imposta PF» in `migliorie-6` | riquadro dopo | «Imposta PF» dopo | «CA» dopo |
|---|---|---|---|---|---|
| Pitborn Adept, Accecato | 23–106 | 32–97 (76/63) | 23–269 | (89/89) | 277–352 |
| Capitano, Affaticato | 22–104 | 31–95 (76/62) | 22–270 | (89/89) | 278–353 |
| senza condizioni | 22–224 | (89/89) | 22–224 | (89/89) | 232–307 |

Riga aperta a 375: le frecce compaiono su una linea propria e spariscono richiudendo.

## Da ricontrollare nel browser
- GM 1280×800 e 1366×768 con la sessione vera: frecce visibili in tutte le righe, spostamento con clic e da tastiera; righe senza condizioni 44 px, con condizione 76-88.
- GM 768×900 e 1100×800: righe senza condizioni 44 px («PF —» in quella senza PF); passando sulla freccetta chiusa il suggerimento nomina le frecce; aprendo la riga compaiono, lo spostamento funziona e la riga resta aperta.
- GM 1440 e 1024: come prima («Condizione» scritta, «PF non impostati» per intero).
- GM 375, riga con condizione: aprire il riquadro PF: largo circa 246 px, «Imposta PF» intero, condizione sotto; chiudendo, la condizione torna accanto a «CA».
- Touch su tablet: il «+» è 32×28 px.

## Non verificato
Scritture vere (PF, turno, ordine, condizioni), tocco su un dispositivo, lettore di schermo vero, vista del giocatore (le regole sulle frecce chiedono la freccetta di apertura, che il giocatore non ha: dedotto dal codice). Sulla pagina `/gm` sotto 768 px (senza le classi del GM mobile) le frecce restano nella linea, ma il suggerimento sulla freccetta compare lo stesso perché dipende dalla sola larghezza: superfluo, non dannoso (dedotto dal codice: `usesGMMobileChrome` vale solo per `/gm/monsters`). A 375 «120/120» tocca il bordo della barra dei PF (visto anche prima della modifica, non toccato).

## Test visti rossi prima del fix
`src/components/desktop/SessionPanelNarrow.dom.test.tsx`: rossi prima delle modifiche i casi «suggerimento sotto la soglia», «forma breve e frase intera di PF non impostati» e «soglia del codice uguale al CSS»; verdi anche prima i due casi che chiedono di non mostrare il suggerimento (riga aperta, elenco nascosto). I difetti di sola impaginazione sono provati con le misure, che happy-dom non calcola.

## Checklist
1. **Test rosso prima del fix**: sì per la revisione (vedi sopra); impaginazione riprodotta nelle misure.
2. **Stringhe in entrambe le lingue**: sì (`gm.rowReorderHint`).
3. **Nomi inglesi nell'interfaccia italiana**: n.a.
4. **Slug e `_id`**: n.a.
5. **Livello**: n.a.
6. **Righe inerti nel pannello situazionale**: n.a.
7. **Dati calcolati non salvati**: sì (la larghezza non si salva).
8. **Desktop e mobile**: sì: soglie sopra 767 px, regola del riquadro solo con le classi del GM mobile, suggerimento anche sul telefono.
9. **Doppia applicazione**: n.a.
10. **Il report dice quello che fa il codice**: sì.
11. **Regola dal manuale**: n.a.
12. **Advisor**: sì: nel primo giro le fasce dei compromessi e la variante a due soglie (poi chiesta dalla revisione); nel secondo il confronto con la base e il caso `/gm` sotto 768 px.
13. **Estensione ad altri oggetti**: sì: riquadro PF e «PF —» valgono per tutte le righe dei mostri.
14. **Test di tutta l'area**: sì: `SessionPanel*`, `CombatantStatsEditor*`, `CombatantConditions`, `PlayerConditionsRow`, `GMEffectApplyPopover`, `GMAddCreaturePopover`, `testResetModulesScan` (16 file, 124 verdi), eslint sui tre file `.tsx` cambiati senza errori; `test:guardie` verde (45, 9 e 1 file) e `check:delegato` VERDE (area SALTATA, senza `--allow`).
15. **Tutte le strade dello stesso dato**: sì: l'ordine si cambia dalla linea (da 620 px di elenco), dalla riga aperta e con «Ripristina ordine automatico».
16. **Collisioni e doppioni**: sì: `gm-condition-add-label` e le frecce nascoste hanno regole uguali in `gm-mobile.css` (sotto 768 px; quelle nuove stanno in `@media (min-width: 768px)`). `.gm-stats-none-short` è nascosta di base e compare solo nel container query; `.gm-stats-none` non ha altre regole sul telefono. `.gm-stats-inline` in `gm-mobile.css` ha `flex: 1 1 0`: la regola nuova ha specificità più alta e cambia solo `flex-basis`. Chiave i18n nuova senza doppioni.
