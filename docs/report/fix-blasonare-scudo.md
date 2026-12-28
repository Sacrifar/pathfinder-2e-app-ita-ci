# Blasonare: le metà sullo scudo

Branch `claude/fix-blasonare-scudo` da `lavoro/migliorie-6` (fcff85406).

## Esito

| Talento | Prima | Ora, con lo scudo blasonato imbracciato |
| --- | --- | --- |
| Blasonare l'Antimagia | si sceglieva solo l'arma | si sceglie «arma o scudo»; **a scudo alzato** il suo bonus di circostanza è una spunta del tiro salvezza «Contro un incantesimo o un effetto magico»; nel riquadro dello scudo «Blocco con lo Scudo anche contro i danni degli incantesimi dei nemici» |
| Blasonare l'Energia | con l'interruttore «scudo» dava solo la resistenza (col dominio) | in più la spunta del tiro salvezza «Danni da fuoco» (o il tipo acceso) col bonus dello scudo, **anche a scudo abbassato** (il testo non lo chiede), e la riga sul Blocco con lo Scudo per quel tipo |

La spunta segue il modello del Rinforziatore Scintillante: il valore è il bonus alla CA dello scudo imbracciato (`getShieldAcBonus`).

**Altri effetti «solo arma» con una metà sullo scudo:** cercati negli effetti con una scelta fra scudi e nei testi con le voci «Shield» / «Weapon»: sono solo i tre «Blasonare» (l'Armamento aveva già la Durezza).
Temprare l'Armamento ha già lo scudo. `spell-effect-precious-metals` non è nella libreria (cambia materiale, non è di questo giro).

**Fuori lista:** `rogue.daily.stratagem` è «Stratagemma Ispirato», come in `translations.ts`. Nelle altre chiavi `rogue.daily.*` non ci sono altri nomi di talento in minuscolo.

**Cambia anche altrove:** le voci nuove dei dizionari danno un'etichetta alla condizione del Rinforziatore Scintillante («Contro un incantesimo o un effetto magico»), e ogni spunta già esistente che mostra `item:damage:type:` acido, freddo, elettricità, fuoco o sonoro ora usa «Danni da …».

## Dopo la revisione (`revisione-699.md`)

### B1: uno scudo rotto non dà niente

Regola (Player Core, «Broken»): «A broken object can't be used for its normal function, nor does it grant bonuses — with the exception of armor».
La prova è `isHeldShieldBroken` in `shieldStats.ts` (la stessa soglia che usava la CA, ora anche la CA passa di lì; il pannello Difesa tiene il suo calcolo, uguale, per disegnare lo scudo). La leggono:

- l'opzione «scudo alzato» (`self:shield:raised`): quindi Antimagia, Rinforziatore Scintillante, il beneficio da adepto dello strumento Scudo del Taumaturgo e ogni altra regola che chiede lo scudo alzato;
- Blasonare l'Energia (spunta, righe del Blocco e della resistenza);
- le regole proprie dello scudo (resistenze di Scudo della Caduta Stellare e Scudo a Foglia Larga, bonus di Scudo del Medico e simili, aure, morso dello Scudo del Leone). Le **penalità** restano (Scudo di Virgulto espanso: −1,5 m);
- le aure da oggetto offerte agli alleati e la riga «Mettersi al Riparo».

### F1: la resistenza di Blasonare l'Energia è dello scudo

Regola (Player Core pag. 117 e description): «**The shield** also gains resistance to that damage type equal to half your level if you have a domain spell with the matching trait».
Prima era una resistenza del personaggio (il Chierico di 14° si toglieva 7 danni da ogni colpo). Ora non c'è più nelle resistenze: nel riquadro dello scudo compare «Resistenza dello scudo: freddo 7. Vale per i danni che subisce lo scudo, non per i tuoi».
È una riga di testo perché l'app non calcola il danno del Blocco: i PF dello scudo si tolgono a mano con −1 e −5.

**Test cambiati:** `clericSupplement.test.ts` aspettava freddo 7 fra le resistenze del personaggio, contro il testo qui sopra; `allyBuffCatalogC1b.test.ts` usava Guardiano della Forgia a 10 PF su 40 e lo Scudo della Legione a 10 su 64, cioè scudi rotti: ora sono interi, e il primo ha anche il caso rotto.

## File

- `src/utils/emblazonShield.ts` (nuovo): regole dei tiri salvezza e righe dello scudo; letto da `activeRules.ts` e `DefensePanel.tsx`.
- `errataSystem.ts` (scelta «arma o scudo» per l'Antimagia), `effectDescribe.ts` (l'effetto acceso dice «Sullo scudo»), `featSupplementRules.ts` (tolta la resistenza), `i18n/it.ts` e `en.ts`.
- Scudo rotto: `shieldStats.ts`, `sheetStats.ts`, `situationalToggles.ts`, `situationalEffects.ts`, `activeRules.ts`, `allyOffers.ts`.
- `championBlessingChoice.ts` (nuovo): scelta delle benedizioni e Scudo Benedetto, spostati senza modifiche da `championBlessingSystem.ts` (che li riesporta) per evitare un ciclo di import.

## Scelte da sapere

- Il Blocco si chiama «Blocco con lo Scudo», come nel resto dell'app.
- Blasonare l'Energia **non** chiede lo scudo alzato: il Player Core scrive «When the wielder has the shield raised» solo per l'Antimagia; per l'Energia dice che chi lo imbraccia ottiene il bonus dello scudo.
- Per l'Energia vale l'interruttore del pannello (lo scudo blasonato è quello imbracciato), come già per la resistenza.

## Parti non modellate

- Blasonare l'Energia vale solo per chi ha il talento: un alleato che imbraccia lo scudo blasonato non ha niente (l'Antimagia invece è un effetto di libreria che chiunque può accendere). Foundry ha `effect-emblazon-energy.json`, che non è in libreria.
- Rinforziatore Scintillante: il suo Blocco contro la magia (con la Durezza aumentata) non ha la riga nel riquadro dello scudo.
- Con lo scudo rotto restano il Colpo di scudo (anche umbone e spuntoni) e la Durezza data da Blasonare o Temprare l'Armamento: sono numeri dello scudo, non bonus al personaggio. La riga della resistenza sparisce insieme a quelle del Blocco.

## Checklist

1. Test rosso prima: nel primo giro no (verificato dopo staccando il collegamento delle regole); per B1 e F1 sì, 8 rossi prima del codice.
2. Stringhe nelle due lingue: sì.
3. Nomi inglesi e slug in italiano: no, la spunta prende il nome del talento dal catalogo (test).
4. Slug e `_id`: Blasonare l'Energia per slug e `_id`.
5. Livello: il talento sopra il livello non dà niente (`effectLevelOnSheet`, `characterHasEffectiveFeatId`).
6. Righe inerti nel pannello situazionale: nessun interruttore né conferma nuovi (test); la spunta sta nell'elenco «per il tiro» come gli altri modificatori facoltativi.
7. Dati calcolati non salvati: sì.
8. Desktop e mobile: **non verificato** (browser solo per riprodurre).
9. Doppia applicazione: due bonus di circostanza non si sommano nel tiro.
10. Report = codice: sì.
11. Regole e casi limite: dalle description complete; scudo abbassato, scudo non imbracciato, scelta sull'arma.
12. Advisor: consultato prima della PR (scudo alzato per l'Energia, report precedente, alleato senza talento) e dopo le correzioni della revisione (test con scudo alzato non coperti, ricetta del QA).
13. Estensione ad altri oggetti: i tre «Blasonare».
14. Test dell'area: sì.
15. Tutte le strade dello stesso dato: tiro salvezza, riquadro dello scudo, carta dell'effetto attivo.
16. Collisioni e doppioni: due scudi uguali restano distinti (test).

## Test visti rossi prima del fix

- `emblazonShield.test.ts` › i due «+2 circumstance…» (Antimagia ed Energia) sono rossi senza la riga di `activeRules.ts` (controllo fatto dopo il codice).
- Per B1 e F1, rossi prima del codice (8): i quattro «a broken shield gives nothing», i due «resistance: of the shield, not of the character», `clericSupplement.test.ts` › Emblazon Energy, `allyBuffCatalogC1b.test.ts` › Guardiano della Forgia.

## Test e comandi

- Nuovo: `src/utils/emblazonShield.test.ts` (14 test).
- Dopo la revisione: giro mirato su scudo, situazionali, effetti, alleati, Difesa, Campione, ricalcolo e cicli di import (229 file, 3207 verdi e 2 rossi in `fortuneEffects.test.ts`, poi corretti: 201/201). eslint: 0 errori.
- **Rossi già sulla base, dalla #694:** `fortuneEffects.test.ts` elencava ancora «Commanding Draw» fra gli esclusi, ma la #694 l'ha messo in libreria. Corretto qui in un commit a parte.
- Mirati: 51 file di effetti, situazionali, pannello Difesa, dizionari e veleni (578 test verdi); `weaponChoiceEffects`, `magusStudies`, `clericSupplement`, `importCycles`, `chunkCycles` (102 verdi). eslint sui file cambiati: 0 errori.

### Controlli sullo stato unito (54ec75682, con la base be8bdde8a: #698 e #696 comprese)

- `check:delegato --base origin/lavoro/migliorie-6`: **verde** (`tsc -b` 0 errori, eslint 0 problemi su 20 file, fixture QA e 15 file di test cambiati verdi). Saltato il controllo d'area (manca `--allow`).
- test:guardie: esito **verde** con gli audit, 489 s (principale 91 file / 5134 test, 30 saltati; audit 12 / 160; isolati 3 / 14, compreso `gameDataModuleScan`).
- Test con lo scudo alzato (Rodomonte, Guardiano, parata, barriera di luce, vendita, livello, famiglio, stampa, cumulo): 34 file, 530 verdi.
- Audit dello scudo (`k9Shield`, `equipment.audit`): 8 verdi.
- **Non lanciati:** suite completa e build.

## Da ricontrollare nel browser

Scheda **K**: Chierico 12 con Blasonare l'Armamento, Blasonare l'Energia e Blasonare l'Antimagia; Scudo d'Acciaio imbracciato, un secondo Scudo d'Acciaio nell'inventario, Spada Lunga.

| Passi (IT e EN, 1440 e 375) | Atteso |
| --- | --- |
| «+Bonus → Effetti» → «Blasonare l'Antimagia», scegliere lo scudo imbracciato | la scelta elenca spada e scudi; effetto acceso «Sullo scudo: … a scudo alzato…» |
| alzare lo scudo, tirare un TS sui Riflessi | spunta «Blasonare l'Antimagia» +2 di circostanza, condizione «Contro un incantesimo o un effetto magico»; spuntata, il totale sale di 2 |
| guardare il riquadro dello scudo nella Difesa | riga «Blocco con lo Scudo anche contro i danni degli incantesimi dei nemici»; a 375 px va a capo senza scorrimento orizzontale |
| abbassare lo scudo e rifare il TS | nessuna spunta |
| spostare l'effetto sull'altro scudo | nessuna spunta e nessuna riga |
| scegliere la Spada, tirare l'attacco con un critico | nota del controbilanciare; nessuna spunta sui TS |
| pannello situazionale → «Blasonare l'Energia (scudo): fuoco», TS a scudo alzato e abbassato | spunta «Blasonare l'Energia» +2 «Danni da fuoco» in entrambi; riga del Blocco «… tipo di danno: fuoco» |
| Ladro con Stratagemma Ispirato → modale del Ladro | titolo «Stratagemma Ispirato» |
| K con Antimagia ed Energia fuoco accese, scudo alzato: −5, −5 sui PF dello scudo (20 → 10, rotto) | CA senza il +2; nessuna spunta sul TS; nessuna riga nel riquadro dello scudo; i cinque interruttori «Blasonare l'Energia (scudo)» spariscono dal pannello. Con «+5» tornano interruttori, spunta dell'Energia e righe; lo scudo però è rimasto abbassato, quindi la spunta dell'Antimagia torna solo dopo «Alza lo Scudo» |
| K con Blasonare l'Energia: scudo «freddo» e interruttore del dominio accesi (livello 14) | nelle resistenze del personaggio non c'è freddo; nel riquadro dello scudo «Resistenza dello scudo: freddo 7…» sotto la riga del Blocco; a 375 px va a capo |
| Magus Rinforziatore Scintillante in Cascata Arcana, scudo alzato e poi rotto | la spunta «Contro un incantesimo o un effetto magico» c'è, poi sparisce |

## Decisioni richieste

1. Blasonare l'Energia per un alleato senza il talento: aggiungere l'effetto di libreria in un lotto a parte? Consiglio di no finché non serve al tavolo.
