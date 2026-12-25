# Fix dei fuori lista bassi del QA n248

Branch `claude/fix-qa-n248` da `origin/lavoro/migliorie-6` (11b8e3aad).

## 1. Carta dell'eidolon: «Abilità addestrate» con lo slot della classe ancora vuoto
**Causa.** La riga sotto la tradizione elencava sempre le abilità del tipo di eidolon (`template.skills`), mentre l'elenco delle abilità della carta usa i gradi dell'evocatore (`getEidolonSkills`).
- L'evocatore diventa addestrato in quelle abilità solo scegliendo il tipo nel privilegio di classe «Eidolon» (`getSpecializationTrainedSkills` → `getEidolonTrainedSkills`).
- Con la scelta vuota, quindi, la riga diceva «Abilità addestrate: Natura, Sopravvivenza» e l'elenco sotto «Natura +N (Non addestrato)».

**Regole (Impossible Magic, verificate sul manuale txt).**
- «Choose an eidolon type. You become trained in your eidolon's listed skills»: l'addestramento viene dalla scelta del tipo, ed è dell'evocatore.
- «They share your skill proficiencies»: l'eidolon ha i gradi dell'evocatore.

**Resa scelta: la carta non dichiara le abilità finché non sono vere.** L'altra strada, dare all'eidolon i gradi del tipo anche senza la scelta, scarto per tre motivi:
- l'eidolon avrebbe gradi che l'evocatore non ha, contro «They share your skill proficiencies»;
- la scheda dell'evocatore e la carta dell'eidolon direbbero cose diverse;
- salterebbe la regola della sostituzione per le abilità già addestrate.

L'elenco dei gradi era già giusto: sbagliava solo la riga sopra.

**Correzione.**
- **Funzione nuova `eidolonListedSkillsTrained(listed, skills)`** in `src/utils/eidolonSkills.ts`, pura: vera solo se ogni abilità del tipo risulta almeno addestrata nei gradi che la carta mostra.
  - L'intestazione e l'elenco leggono la stessa fonte, quindi non possono più divergere.
  - Copre anche lo slot scelto con un tipo diverso da quello del compagno, gli eidolon personalizzati e Studi Duplici.
- **`EidolonView.tsx`:**
  - mostra «Abilità addestrate: …» solo quando la funzione lo conferma;
  - la tradizione resta sempre visibile;
  - se non c'è nulla da mostrare, la riga sparisce.
- Nessuna stringa nuova.

**Test di regressione.**
- `src/utils/eidolonSkills.test.ts`, nuovo, sul percorso vero: evocatore di 5° livello, `recalculateCharacter`, Eidolon Elementale aggiunto da Compagni, `calculateEidolonStats`.
  - Scelta vuota: Natura e Sopravvivenza «untrained», funzione falsa.
  - Scelta «Elemental Eidolon» (`sZEQCWsq8MxAmEHp`): «trained», funzione vera.
  - Scelta «Angel Eidolon»: funzione falsa.
  - Casi limite della funzione.
- `PetsPanelEidolonCard.test.tsx`: un caso sulla carta disegnata in italiano.
  - Senza addestramento: c'è «Tradizione: Primordiale», non c'è «Abilità addestrate», c'è «Natura … (Non addestrato)».
  - Con Natura e Sopravvivenza addestrate: «Abilità addestrate: Natura, Sopravvivenza» e «Natura … (Addestrato)».
  - Prima della correzione la riga «Abilità addestrate» c'era sempre, quindi la prima parte del caso sarebbe fallita.

## 2. Bastone della Terra: frasi comuni uguali nelle tre versioni
In inglese il primo paragrafo, «Attivazione» ed «Effetto» sono identici nelle tre versioni; in italiano no. Forma scelta: quella del Maggiore, perché:
- segue il glossario: «bonus/penalità di circostanza di +N», righe 192 e seguenti;
- ha le forme più frequenti nei testi: «cariche del bastone» 106 contro 71 per «dal bastone», «ai tiri salvezza su Tempra» 64 contro 2;
- ha il nome dell'oggetto minuscolo in corsivo, come le altre descrizioni (*corazza resiliente superiore +3*).

| Versione | Prima | Ora |
|---|---|---|
| Base `pX3rpVDBLqClcL9M` | «Schemi geometrici… di un *Bastone della Terra*… battuto contro il terreno… bonus di circostanza +1 ai tuoi tiri salvezza su Tempra» | «Motivi geometrici… di un *bastone della terra*… battuto a terra… bonus di circostanza di +1 ai tiri salvezza su Tempra» |
| Superiore `jaM12dWpIozRiIhk` | «incisi nella superficie liscia… che emette un tonfo… bonus di circostanza +1… ti fanno cadere Prono [senza etichetta]… cariche dal bastone» | «incisi sulla liscia superficie… che produce un tonfo… bonus di circostanza di +1… ti fanno cadere {Prono}… cariche del bastone» |
| Maggiore `a8YCTjKnXySKpU5C` | invariato | invariato (è il modello) |

Uno script nello scratchpad conferma che le tre versioni hanno identici, carattere per carattere, il testo prima della lista degli incantesimi e quello dopo.

Nella base gli incantesimi della lista hanno l'etichetta, per esempio «{Disperdere il Detrito}», e nelle altre no. A schermo il nome è lo stesso, quindi non le ho toccate.

**Lo stesso difetto è diffuso.** Uno script nello scratchpad (`n248/famiglie.cjs`) trova **151 famiglie** di oggetti (X, X Superiore, X Maggiore…) con il primo paragrafo inglese identico e quello italiano diverso.
- 31 sono bastoni: Staff of Air, Fire, Metal, Control, Phantasms, Protection, the Dead, the Tempest, Accursed, Animal, Spy, Verdant, Zombie Staff e altri.
- Elencate qui, non corrette: sono un lotto a sé.

## 3. Parole Incoraggianti: la stessa frase resa in due modi
Il paragrafo inglese è identico nel talento e nell'azione. Resa unica: quella del talento (`feats.it.json`, `dUnT3HWMFD3d2eBJ`). L'azione (`actions.it.json`, `e2ePMDa7ixbLRryj`) ora la segue.

| Azione prima | Ora (come il talento) | Perché |
|---|---|---|
| «Effettua una prova», «effettuare una prova» | «Tenta una prova», «tentare una prova» | l'inglese è «attempt»; nei testi 128+152 contro 103+126 |
| «competenza di esperto / di maestro» | «competenza esperta / maestra» | 17+7 contro 8+8 |
| «a CD 20/30/40» | «con CD 20/30/40» | 15 contro 3 |
| «finché non Prende Fiato o non riposa per la giornata» | «finché non Prende Fiato oppure riposa per la giornata» | «until they either Take a Breather or rest»: un solo «non» regge le due azioni, il secondo «non» è di troppo |
| Requisiti senza punto finale | con il punto, come nel talento | |

Lo script conferma che corpo e requisiti sono ora identici nei due testi. Le righe di esito restano diverse, ma solo nel codice dei tiri: l'azione ha i tiri cliccabili, il talento no. A schermo dicono la stessa cosa.

## 4. Nucleo Elementale dell'eidolon: velocità dell'acqua in metri
`src/data/eidolonTemplates.ts`, testo italiano:
- prima: «acqua: anfibio, Velocità a terra 15 e nuoto 25», cioè i piedi dell'inglese senza unità;
- ora: «Velocità a terra 4,5 m e nuoto 7,5 m».

L'inglese resta «land Speed 15 and swim 25».

Gli altri elementi dello stesso testo non hanno distanze: aria salta il doppio, terra +2 alle CD, fuoco resistenza e debolezza, metallo versatile, legno PF. Ho controllato anche le altre stringhe italiane dello stesso template: Scoppio Elementale era già in metri («esplosione di 6 m entro 18 m»). Nessun test o audit fissava «nuoto 25».

## Ricette (atteso esatto)
1. **Carta dell'eidolon, scelta vuota.**
   - Crea un evocatore di 5° livello e lascia vuoto lo slot «Eidolon — Scelta» del privilegio di classe.
   - Scheda → Compagni → aggiungi un eidolon «Elementale». Lingua italiana.
   - Atteso: sotto le statistiche c'è «Tradizione: Primordiale» senza «· Abilità addestrate: …». Nell'elenco delle abilità Natura e Sopravvivenza hanno «(Non addestrato)».
2. **Carta dell'eidolon, scelta fatta.**
   - Sullo stesso personaggio scegli «Eidolon Elementale» nello slot «Eidolon — Scelta».
   - Atteso: «Tradizione: Primordiale · Abilità addestrate: Natura, Sopravvivenza». Nell'elenco Natura e Sopravvivenza hanno «(Addestrato)».
3. **Bastone della Terra.**
   - Sfoglia → Equipaggiamento, apri in successione «Bastone della Terra», «Bastone della Terra (Superiore)», «Bastone della Terra (Maggiore)».
   - Atteso nei tre, parola per parola: «Motivi geometrici sono incisi sulla liscia superficie marrone e grigia di un *bastone della terra*, che produce un tonfo solido e risonante ogni volta che viene battuto a terra. Mentre impugni un *bastone della terra*, ottieni un bonus di circostanza di +1 ai tiri salvezza su Tempra e alla CD contro gli effetti che ti Spingono o ti fanno cadere Prono.»
   - Poi, nei tre: «Effetto: Spendi un numero di cariche del bastone per lanciare un incantesimo dalla sua lista.»
4. **Parole Incoraggianti.**
   - Sfoglia → Talenti, «Parole Incoraggianti»; poi Sfoglia → Azioni, «Parole Incoraggianti».
   - Atteso nei due, uguale: «Tenta una prova di Diplomazia. … Se hai competenza esperta in Diplomazia, puoi invece tentare una prova con CD 20 per aumentare di 5 i Punti Stamina recuperati; se hai competenza maestra, puoi tentare una prova con CD 30 … con CD 40 … l'alleato è temporaneamente immune a Parole Incoraggianti finché non Prende Fiato oppure riposa per la giornata.»
5. **Nucleo Elementale.**
   - Sulla carta dell'eidolon Elementale della ricetta 1, capacità «Nucleo Elementale».
   - Atteso: «… acqua: anfibio, Velocità a terra 4,5 m e nuoto 7,5 m; legno: …».

## Comandi eseguiti
- Con `vitest --run --poolOptions.forks.maxForks=2`, tutti verdi:
  - `eidolonSkills.test.ts` (4);
  - `petStats.test.ts` (30);
  - `PetsPanelEidolonCard.test.tsx` (31, compreso il caso nuovo);
  - `PetsPanel.classCompanion.test.tsx`, `PetsPanelEdit.test.tsx`, `summonerSpells.test.ts`.
- `eslint` sui file di codice toccati: pulito.
- Script di confronto nello scratchpad: le parti comuni sono identiche (punti 2 e 3).
- `npm run test:guardie -- --skip-audit`: verde, con 74 file e 4334 test (30 saltati), più 1 file isolato con 2 test.
- `git diff --word-diff` sui testi: cambiano solo le parole volute.

## Non verificato
- Suite completa, `tsc -b` e audit non eseguiti: CI o coordinatore.
- Le ricette nel browser.

## Da ricontrollare nel browser
- Ricette 1-2 (carta dell'eidolon) e 5.

## Seguiti (non fatti)
- **Testi delle famiglie di oggetti:** le 151 famiglie con l'inglese uguale e l'italiano diverso (punto 2); serve un lotto a sé, magari con una guardia sul primo paragrafo.
- **Aggiunta dell'eidolon:** `PetAddModal` lascia aggiungere un eidolon anche con la scelta della classe vuota o di un tipo diverso. Ora la carta resta coerente, ma un avviso o un filtro al momento dell'aggiunta aiuterebbe.
- **Piedi nei testi delle specializzazioni:** `classSpecializationDescriptionsIt.ts` usa ancora i piedi nei testi italiani, per esempio «Velocità: 25 ft» nell'Eidolon Elementale (già segnalato nel n247).
- **Guardia delle distanze:** `distanzeInMetriIt` non vede le velocità scritte senza unità («Velocità a terra 15»).
