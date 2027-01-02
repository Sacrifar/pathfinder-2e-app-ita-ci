# Rune, terzo giro: Sacro, Empio, Incisiva

Branch `claude/fix-rune-3`, base `lavoro/migliorie-6` (24d5b7fe9).

## Esito

Fatti i 4 punti, in una PR.

1. **Sacro ed Empio**: il testo del catalogo dice ora l'Infiacchito 2 e l'attivazione, in italiano e in inglese.
2. **Guarigione Sacra**: tasto sulla carta dell'arma sacra. **Cura il doppio del livello della creatura empia, non del portatore**: la scheda non lo conosce, quindi il giocatore lo scrive. Una volta al giorno (l'uso torna col riposo), mai oltre i PF massimi; «Ripristina l'uso» per un clic sbagliato.
3. **Incisiva**: sotto il critico del tiro la spinta a scelta, TS su Tempra CD 27 e 1,5 m (Superiore CD 37 e 3 m); sul costrutto «lontano dal costrutto». La runa **non ha un'attivazione** (nessun blocco «Activate» nella `description`, nessuna frequenza).
4. **Infiacchito 2**: l'app sa chi è sacro o empio, quindi è una **condizione derivata** con la fonte («Sacro (Spada Lunga)»), come quella della Holy Chain: toglie 2 ai tiri di Forza e compagni, non si salva sulla scheda. Vale per Campione, Chierico e Dedizione del Campione.

## Aggiunte decise dal coordinatore (2026-12-13)

**Tolto il tiro di Empia dai Colpi del costrutto** (era stato unito con #753). Vedi «Decisioni», punto 6.

**Santificazione con la sola Dedizione del Campione.** La scheda non aveva il fatto `self:trait:holy|unholy` che i dati leggono (Divine Castigation, Holy Chain…): c'era solo per le classi Campione e Chierico. Ora c'è anche con la Dedizione (`activeRules.ts`, stessa funzione che dà il tratto ai Colpi). La regola: la Dedizione dà «aura and sanctification as described in the champion class» (AoN Feats.aspx?ID=6196, uguale a Foundry; il manuale `.txt`, senza errata, dice «can receive»). Quindi: divinità che **impone** la santificazione → tratto automatico; che la **permette** → lo sceglie il giocatore (il selettore in Biografia c'era già).

## File cambiati e comportamento

| File | Cosa |
|---|---|
| `src/data/weaponRunes.ts` | testi di Sacro, Empio, Incisiva (×2); `outcomeNotes` delle due Incisive, con la variante del costrutto |
| `src/utils/grantedConditions.ts` | Infiacchito 2 per chi porta una runa della santificazione opposta |
| `src/utils/holyHealing.ts`, `src/components/desktop/HolyHealingControl.tsx` (nuovi) | la cura e il suo uso giornaliero |
| `src/components/desktop/WeaponsPanel.tsx` | il tasto sotto il Colpo con la runa sacra (anche data dall'Armamento Benedetto; Pugno con le Fasce; arma mentale) |
| `src/types/character.ts`, `src/utils/itemGrantedSpellList.ts` | `mindWeaponHealingUsed`: l'arma mentale non è una voce d'inventario, il suo uso sta sul personaggio e il riposo lo azzera |
| `src/i18n/it.ts`, `en.ts` | 6 stringhe `holyHealing.*` |
| `src/utils/activeRules.ts` | il fatto `self:trait:holy|unholy` anche con la sola Dedizione del Campione |
| `src/utils/inventorConstruct.ts` | niente più tiro di Spargimento di Sangue Empio sui Colpi del costrutto |
| `docs/MAPPA-APP.md` §2.4 | le due trappole |
| `docs/report/fix-rune-seguiti.md` | nota e ricetta 8 corrette (il tiro sul costrutto non c'è più) |
| Test (nuovi) | `utils/runeSacre.test.ts`, `components/desktop/WeaponsPanel.holyHealing.dom.test.tsx` |

## Regola

| Cosa | Fonte |
|---|---|
| Sacro, Empio, attivazioni, Infiacchito 2 | GM Core (manuale `.txt`) e `description` di Foundry, uguali; Sacro anche Archives of Nethys (pag. 238): la cura usa il livello del bersaglio |
| Incisiva | `description` di Foundry (Impossible Magic): «you can choose to force the target to succeed» a una CD 27 / 37. Il libro non è tra i manuali; AoN non trovata |
| Minion senza reazioni | Player Core, tratto minion; `command-a-construct` rimanda al tratto |

## Comandi eseguiti

| Comando | Esito |
|---|---|
| `npx vitest run` di 476 file (rune, condizioni, pannello Armi, stringhe, glossario, maiuscole, cicli), a otto gruppi | 7859 verdi, 1 saltata |
| `gameDataModuleScan` (config isolata) | verde |
| `npx tsc -b` | pulito |
| `npm run lint` | 0 errori, 60 avvisi preesistenti |
| Dopo dedizione e arma mentale: `runeSacre`, tasto di cura, condizioni concesse, incantesimi degli oggetti, santificazione, cicli (6 file, 68 prove), `gameDataModuleScan`, `tsc -b`, lint | verdi |
| Dopo le aggiunte del coordinatore: 135 file su costrutto, compagni, regole attive, condizioni, santificazione, rune persistenti e cicli (2760 prove), `gameDataModuleScan`, `tsc -b`, lint | verdi; 0 errori, 60 avvisi preesistenti |
| Altri 42 file che leggono la santificazione o la Dedizione (Divine Castigation e Rebuttal, scelte giornaliere, modifiche degli incantesimi, cambio di classe) | 768 verdi |

## Test visti rossi prima del fix

- `runeSacre.test.ts` › «Sacro ed Empio: il testo del catalogo» (2) e «Incisiva: …» (2).
- `runeSacre.test.ts` › «Infiacchito 2 …»: 4 rossi (i tre casi di classe e «anche solo portata»). «stessa santificazione, o un Guerriero…» è verde anche prima: fissa i casi senza condizione.
- `WeaponsPanel.holyHealing.dom.test.tsx` › «senza il livello…» e «non supera i PF massimi…»: 2 rossi. «pugni con le Fasce…» e «…Armamento Benedetto…» aggiunte a codice scritto, mai rosse.
- `runeSacre.test.ts` › «Guarigione Sacra con l'arma mentale» (2: l'uso finiva sulle Fasce) e «Infiacchito 2 con la Dedizione del Campione» (1).
- `runeSacre.test.ts` › «Con la sola Dedizione del Campione…»: 4 rossi («divinità che impone holy», «…unholy», «…permette soltanto», «Holy Chain…»). «senza la dedizione…» è verde anche prima.
- `InventorModal.runaCritico.dom.test.tsx` › «Empia: nessun tiro… sul costrutto»: rosso. **Sostituisce** la prova di #753 che chiedeva il tiro: cambiata per la decisione sul minion (punto 6), non per farla passare.
- La riga sul tiro per colpire («attack −2») non è mai stata vista rossa: la prova rossa si è fermata sulla condizione.

## Checklist

1. Test rosso prima del fix: sì, salvo le due prove di copertura qui sopra.
2. Due lingue: sì.
3. Nomi inglesi in italiano: sì; distanze in metri.
4. Slug e `_id`: n.a., le rune hanno un solo identificativo.
5. Livello: n.a., nessuna soglia nuova.
6. Pannello situazionale: n.a., nessuna riga lì.
7. Dati calcolati non salvati: sì, l'Infiacchito è derivato; si salva solo l'uso giornaliero.
8. Desktop e mobile: il telefono usa lo stesso `WeaponsPanel` (`touchControls`, `DesktopCharacterLayout.tsx:504`); aspetto a 375 non verificato (ricette sotto).
9. Doppia applicazione: sì, l'Infiacchito derivato non si somma a uno messo a mano (vale il più alto).
10. Il report dice quello che fa il codice: sì.
11. Regola: tabella «Regola»; casi limite (stessa santificazione, divinità senza il tratto, arma solo portata, cura oltre i PF massimi) con prova.
12. Advisor: sì.
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì (vedi «Comandi eseguiti»).
15. Tutte le strade: carta e finestra dei dadi (note), stampa (l'Infiacchito entra nei numeri dei Colpi). Il tasto di cura non va in stampa.
16. Collisioni: sì, chiave d'uso propria (`holy-healing`).

## Cosa NON è verificato

- Niente nel browser. Audit, `test:guardie`, suite completa, build e CI non lanciati.
- L'uso di «Spargimento di Sangue Empio» resta scritto sul tiro, non contato.
- L'Infiacchito 2 scatta per ogni arma nell'inventario con la runa, anche nello zaino («carrying»): l'app non ha uno stato «lasciata a casa».
- L'Infiacchito 2 dall'arma mentale vale sempre: l'app non segue se è manifestata (decisione 7).
- Il tasto di cura è solo sulla carta delle armi, non nella finestra dei dadi dopo il critico.

## Decisioni

1. Infiacchito 2 automatico (condizione derivata), non un avviso da accendere: la regola non lascia scelta e la Holy Chain fa già così.
2. «Sacro» o «empio» = il tratto che la scheda dà a Campioni, Chierici e a chi ha la Dedizione del Campione; un Guerriero devoto a una divinità empia senza dedizione non lo ha.
3. Cura: campo per il livello, perché la regola usa quello del bersaglio.
4. Costrutto senza tasto di cura (minion). Nessun Infiacchito al costrutto: non ha il tratto sacro né empio.
5. «Recupera» conta anche se si è già ai PF massimi: l'uso è speso (il giocatore ha premuto); si ripristina col tasto.
6. Costrutto senza Spargimento di Sangue Empio: Player Core, «Minion»: «A minion has only 2 actions and 0 reactions per turn, though certain conditions (such as slowed or quickened) or abilities might give them a reaction that they can use» (riga ricomposta dalle colonne del `.txt`). L'eccezione non vale qui: né la runa né la Chiave di Volta Runica («a weapon property rune grants whatever properties it would normally grant to a weapon») danno al costrutto una reazione: l'attivazione ne chiede una che non ha. Restano le note sotto l'esito, che non sono reazioni. Deciso dal coordinatore il 2026-12-13.
7. Arma mentale: considerata sempre portata ai fini dell'Infiacchito 2, come i suoi Colpi che stanno sempre sulla scheda (consiglio della revisione).

## Visto di passaggio (non toccato)

- La Dedizione del Campione, per la stessa frase di AoN, dà anche l'**aura** del Campione: se l'app la mostri non l'ho controllato.
- La Dedizione del Chierico non dà santificazione in nessun punto dell'app: da controllare sulle regole.
- `equipment.it.json` dice «(concentrare)» nel testo dell'oggetto di Spargimento di Sangue Empio; `traitLabel` (e il testo nuovo delle rune) dice «concentrazione».

## Advisor

Consultato quattro volte: sul piano, prima del tasto, prima della PR (trovati l'uso dell'arma mentale sulle Fasce e due frasi senza prova, corretti con prova) e dopo le aggiunte (selettore della santificazione da verificare, 42 file di test sui lettori del tratto non lanciati, testo della PR vecchio: fatti).

## Dopo la revisione (`revisione-756.md`, 2 basse)

- **B1**: l'Infiacchito 2 conta anche la runa del giorno sull'arma mentale («Sacro (Arma mentale)»). Prova «runa sacra su un personaggio empio…» vista rossa; «runa della propria santificazione, o sotto il livello…» era già verde.
- **B2**: al telefono tasti e campo di «Guarigione Sacra» sono alti 44 px e il campo scrive a 16 px (`situational-effects.css`, classe `holy-healing`; la larghezza del campo è passata dallo stile in linea al CSS). Prova «al telefono tasti e campo…» vista rossa: legge la regola nel foglio, l'aspetto lo guarda il QA.
- Verifiche: 41 file su condizioni, arma mentale, pannello situazionale e cicli (781 verdi), le 25 prove nuove, `gameDataModuleScan`, `tsc -b`, lint (0 errori, 60 avvisi preesistenti).

## CI rossa sulla PR (run 49086798140)

Un solo test: `testoIt.audit.test.ts`, componente nuovo non montato. `HolyHealingControl` ora è in `src/audit/testoItComponenti.ts`, con l'uso libero e già speso. Verificato solo con `tsc -b` e lint (l'audit non si lancia sul PC): l'esito lo dà la CI.

Lezione nuova: `docs/lezioni/test-tipi-lint.md` — un componente `.tsx` nuovo va montato in `testoItComponenti.ts` nello stesso lotto.

## Da ricontrollare nel browser

A 1440 e 375, IT ed EN.

1. **Testi**: opzioni di un'arma, runa Sacro ed Empio: descrizione con Infiacchito 2 e attivazione.
2. **Infiacchito 2**: Campione di livello 12 di una divinità empia, Spada Lunga con Sacro: tra le condizioni «Infiacchito 2» con fonte «Sacro (Spada Lunga)», il tiro per colpire in mischia perde 2. Anche con la spada nello zaino. Togliendo l'arma sparisce. Campione di una divinità sacra: niente. Con l'arma mentale: livello 16, Dedizione del Campione (divinità empia), Mind Smith con i due talenti delle rune, runa del giorno Sacra: «Infiacchito 2», fonte «Sacro (Arma mentale)».
3. **Guarigione Sacra**: Guerriero con la Spada Lunga sacra, PF sotto il massimo. Sotto il Colpo: tasto spento senza livello; scrivere 7, «Recupera 14 PF», i PF salgono; «Già usata oggi» con «Ripristina l'uso». Riposo lungo: torna. A 375 la riga non sfora la carta; «Recupera N PF», «Ripristina l'uso» e il campo del livello sono alti almeno 44 px e toccando il campo su iOS la pagina non si ingrandisce. A 1440 il campo resta stretto come prima.
4. **Dedizione del Campione**: Guerriero di livello 12 con la Dedizione, divinità che impone «empio», Holy Chain indossata: «Prosciugato 2» tra le condizioni; con la Spada Lunga sacra anche «Infiacchito 2». Senza la Dedizione niente. Con una divinità che permette soltanto: compare solo dopo aver scelto la santificazione in Biografia.
5. **Costrutto**: Inventore di livello 15, Chiave di Volta Runica, runa Empia: nessun tiro di sanguinamento sotto i Colpi (finestra Inventore e stampa dei compagni).
6. **Incisiva** e Superiore: tiro per colpire, sotto il critico «Puoi scegliere… CD 27… 1,5 m» (37, 3 m). Sul costrutto con la runa nella Chiave di Volta: «lontano dal costrutto».
