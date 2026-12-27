# Fix QA giro H, parte C (residui del secondo giro, docs/report/qa-giro-h-2.md)

## Esito

Branch `claude/fix-qa-h-c` da `origin/lavoro/migliorie-6` (008c56bc4). Nessuna prova nel browser. Test nuovi in `src/utils/h7SeguitiColpi.test.ts` e `src/components/desktop/FeatsPanel.frequencyDetail.dom.test.tsx`.

| Riga QA | Esito |
|---|---|
| 8f Potent Nectar senza scelta | **Corretto**: senza la scelta nessuno dei due; opzioni con nome leggibile |
| nome «Nectar» in italiano | **Corretto**: «Nettare» |
| 8c Disarm con bravado | **Non è un difetto**: Disarm è un'azione da addestrati e il personaggio del QA non era addestrato in Atletica; passi con Atletica addestrata sotto; nessuna modifica al codice |
| 8b Unbelievable Luck e Ancillary Motes | Raggiungibili dall'interfaccia (scheda «Talenti»); passi sotto; test |
| 8d fiala versatile con Firework Technician | Test sul risultato finale già presente; passi sotto |

## 1. Potent Nectar (riga 8f)

- Description (Ardande, Potent Nectar): «Select one of the following benefits when you gain this feat»: schizzo **o** persistente (1d4 acido), non tutti e due, e non cambiabile («This choice is permanent»).
- Difetto: senza la scelta fatta, i due predicati `potent-nectar:persistent` e `potent-nectar:splash` restavano «non decisi» e il Colpo mostrava sia il persistente sia lo schizzo. Correzione: `potent-nectar:` tra i prefissi di scelta chiusa (`CLOSED_CHOICE_PREFIXES`, activeRules.ts): senza la scelta sono falsi. Test: nessun pulsante senza scelta (rosso prima), solo lo schizzo con «splash», solo il persistente con «persistent».
- La scelta si fa dal talento: è un `ChoiceSet` del talento (`rollOption: potent-nectar`), quindi compare nella scelta del talento quando lo si prende (slot dei talenti) e si cambia riaprendolo dalla barra dei livelli (clic sul talento: selettore dello slot). **Non provato nel browser.** Le due opzioni prima mostravano la chiave Foundry grezza: ora «Danno da schizzo» / «Danno persistente» (en «Splash damage» / «Persistent damage»); test sulle etichette (rosso prima).

## 2. Nome «Nectar»

- Il Colpo granted dal Caustic Nectar si chiamava «Nectar» anche in italiano (la tabella dei nomi dei Colpi concessi non aveva la voce). Ora `nameIt: 'Nettare'`, coerente con i nomi dei talenti già esistenti «Nettare Caustico» e «Nettare Potente» (translations.ts): nessun termine nuovo. Test: `getRuleGrantedStrikes` (rosso prima: «Nectar»).

## 3. Disarm con bravado (riga 8c)

- Dove sta: la carta «Disarm» è tra le Azioni, categoria «Abilità», come le altre manovre di Atletica; il tratto bravado di Disarming Flair è aggiunto da `getActionTraits` al dettaglio.
- **Non è un difetto: il personaggio del QA non era addestrato in Atletica.** Disarm è un'azione da addestrati: nel Player Core 1 DISARM [one-action] sta sotto «Athletics Trained Action»; i requisiti «una mano libera, taglia» sono in più rispetto all'addestramento, non lo sostituiscono. `SKILL_ACTION_REQUIREMENTS` (characterActions.ts, e la copia in `SkillActionsModal.tsx`) è giusta com'è: **nessuna modifica** (una mia prima modifica che toglieva il requisito è stata annullata dopo la revisione).
- Test (`h7SeguitiColpi.test.ts`): con Atletica non addestrata la carta «Disarm» non c'è; con Atletica addestrata c'è e, con Disarming Flair, ha il tratto bravado; senza il talento niente bravado.
- Passi per il browser: scheda nuova → classe Spadaccino (Swashbuckler), livello 1 → talento di classe Disarming Flair → **Atletica addestrata** (competenza «Addestrato» nella scheda delle abilità, ad esempio come abilità extra o tra le abilità di classe) → scheda → «Azioni» → filtro «Abilità» (o cerca «Disarm»): la carta «Disarm» c'è; aprila: i tratti includono «bravado». Con Atletica non addestrata la carta non compare (voluto).

## 4. Righe non provate dal QA: passi esatti

Il clic su un talento dalla **barra dei livelli** apre il selettore dello slot (modifica): è lì che il QA si è fermato. Dalla **scheda «Talenti»** (`detailFirst`) lo stesso clic apre il **dettaglio** con la riga della frequenza: il percorso esiste (test DOM `FeatsPanel.frequencyDetail.dom.test.tsx`: verde, il clic non apre il selettore).

- **Ancillary Motes (frequenza di Crystalline Dust)**: scheda nuova → Umano (o altra stirpe), retaggio versatile Nephilim → livello 9 → talenti di stirpe: Extraplanar Haze (5°) e Ancillary Motes (9°) → scheda → tab «Talenti» → clic su **Extraplanar Haze** (non su Ancillary Motes: la frequenza cambiata si scrive nel talento che dà l'azione) → il dettaglio dice «Frequency: 2 times per day (Ancillary Motes)»; con una seconda copia di Ancillary Motes al 11°: 3 volte.
- **Unbelievable Luck (Accidental Shot una volta all'ora)**: scheda nuova → Guerriero (o altra classe), livello 8 → talento di classe al 2° livello: Unexpected Sharpshooter Dedication, poi al 8° Unbelievable Luck (talento di archetipo) → scheda → tab «Talenti» → clic su **Unbelievable Luck** → il dettaglio nomina Accidental Shot e «once per hour».
- **Fiala versatile con Firework Technician Dedication**: scheda nuova → qualunque classe, livello 4, Crafting addestrato → talento di archetipo Firework Technician Dedication (2°) → Inventario: aggiungi l'arma «Versatile Vial» e impugnala → scheda Armi → riga della fiala: danno «… fire» e tratto «fire», non «acid» (senza la Dedizione: acido). Test sul risultato finale già presente: `lottoH4Varie.test.ts` («Firework Technician Dedication: le fiale versatili sono di fuoco»).
- Nessuno dei tre percorsi è irraggiungibile dall'interfaccia: nessun difetto da correggere per questi.

## Comandi eseguiti

- Test mirati: `h7SeguitiColpi` (14), `FeatsPanel.frequencyDetail.dom` (2), giro `featChoice translations i18n` (27 file), `characterActions SkillActions ActionsPanel`: verdi; `tsc -b` pulito.
- `test:guardie` e i quattro file chiesti: dopo il via del coordinatore (sezione «Controlli pesanti»).

## Test visti rossi prima del fix

- Potent Nectar senza scelta (due pulsanti invece di nessuno); etichette delle due opzioni (chiave grezza); nome del Colpo «Nectar».
- Disarm: nessun rosso (il codice era giusto): il test fissa il comportamento corretto (assente senza addestramento, presente con bravado da addestrati).
- `FeatsPanel.frequencyDetail`: nessun rosso (il percorso già esiste: il test lo prova).

## Da ricontrollare nel browser

1. Potent Nectar: PG Ardande con Caustic Nectar; prendi Potent Nectar a 17°: la scelta offre «Danno da schizzo» / «Danno persistente»; senza scelta il Colpo «Nettare» non ha né l'uno né l'altro; con la scelta uno solo.
2. Elenco armi in italiano: «Nettare».
3. Disarm: passi della sezione 3.
4. Frequenze e fiala: passi della sezione 4 (dopo un riavvio di Vite).

## Checklist

1. Test rosso prima del fix: **sì** (vedi sopra).
2. Stringhe en/it: **sì** (etichette della scelta di Potent Nectar in entrambe le lingue; nome del Colpo).
3. Nomi inglesi nell'interfaccia italiana: **sì**: «Nettare», «Danno da schizzo», «Danno persistente» dal glossario.
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati nell'inventario: **sì**.
8. Desktop e mobile: da ricontrollare (sopra).
9. Doppia applicazione: **sì** (Potent Nectar: una sola opzione).
10. Il report dice quello che fa il codice: **sì**; la scelta di Potent Nectar nell'interfaccia è dichiarata non provata nel browser.
11. Regola dal manuale: **sì** (Disarm: Player Core 1, «Athletics Trained Action»; Potent Nectar, description del talento).
12. Advisor: nessuna consultazione (correzioni piccole e indipendenti).

## Controlli pesanti

- `test:guardie`: esito **verde** (100 s). `allyExtraRules`, `effectSuggestions`, `featOptionPicks`, `damageDiceOwnRules`: 4 file verdi. `check:delegato --base origin/lavoro/migliorie-6`: eseguito dopo questo commit (esito nel messaggio al coordinatore).

## Decisioni richieste

- Nessuna: «Nettare» e le due etichette riusano termini già esistenti.

## Advisor

- Nessuna.

## Lezione nuova / Candidato hook / Candidato strumento

- Nessuna.
