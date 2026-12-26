# Revisione PR #765: menu delle scelte in ordine italiano (fix-menu-3)

- **Punta:** 1ac9f4994, ramo `claude/fix-menu-3`.
- **Diff:** dalla base comune 2552de740, quattro commit.
- **Report del delegato:** `docs/report/fix-menu-3.md`.

## Esito
**Approvabile.** 0 bloccanti, 0 alte, 0 medie, 0 basse, 1 cosmetica (C1). C'è una decisione sul nome «Produrre Fiamma» da mettere nell'elenco dei nomi per l'utente (D1).

## 1. I valori salvati non cambiano
- `planOptionOrder.ts` riordina solo l'array mostrato (`sortByShownName` su una copia). `value` e `label` di ogni voce restano gli stessi.
- **Valori predefiniti presi dalla prima voce:** li ho cercati tutti (`options[0]` nel codice). Tutti leggono l'ordine dei **dati**, non quello mostrato:
  - forme di battaglia (`BattleFormTab:88`, `TrueShapeshiftPicker:27`, `defaultBattleFormChoices`): `c.options[0]` della forma;
  - effetti (`normalizeEffectChoices`, `effectInstances.ts:233`): `availableOptions` del def;
  - `activeRules.ts:236`;
  - talenti (`featPlanChoices.ts:356`): solo con un'opzione sola.
- **Select senza voce vuota:** il browser mostra la prima voce quando il valore non è in elenco, e quella prima voce ora cambia. Ho controllato che il valore sia sempre legato:
  - `MyAllyOffersSection`: `choices` normalizzate con `normalizeEffectChoices` (righe 163, 166);
  - pannello situazionale con `noPickIsDefault`: valore sempre presente (Rivendicare Domini Cardinali, arma mentale, `DEFAULT_OPTION_PICKS`);
  - `ItemRuleChoices` / `WeaponOptionsModal`: voce vuota solo senza valore predefinito;
  - `DruidModal`: `picks` con `defaultBattleFormChoices`.
  - Quindi non c'è nessun caso in cui la casella mostra una voce e ne salva un'altra.
- **«Produce Flame»:** `raw` diventa vuoto solo per una scelta di incantesimo con `filter.slugs` e uno slug che non esiste nei dati (`featPlanChoices.ts:293`). `choices` del talento resta `['produce-flame']` (c'è un test). La nota passa anche nel pannello dei talenti (`featChoiceDisplay`). Il cambio `if (replaced)` → `if (replaced?.stalePick)` è equivalente, perché `replaced` era già cercato con `stalePick !== undefined`.

## 2. Elenchi che DEVONO restare in ordine di regolamento
- **Il criterio:** si riordina solo se l'elenco **inglese** è alfabetico e ha almeno 3 voci. Restano esclusi gli elenchi con cifre (dadi, portate, gradi numerici, effetti con «Fallimento: -1») e quelli fatti solo di CA e tiri salvezza. «No…/None» va in fondo.
- **Casi a rischio controllati a mano:**
  - **Taglie:** sono l'unico elenco di regolamento che può essere alfabetico per caso in inglese («Large, Medium, Small, Tiny»), ma in italiano si romperebbe (Minuscola prima di Piccola). Nei dati compare solo nella scelta di taglia dell'Animale Risvegliato, che si fa nella TopBar: questa PR non la tocca. Le altre scelte di taglia sono 2 voci (Ingrandire, Automa, Carne Deformata), «Tiny, Small, Large» non alfabetico (Corona dell'Istinto, Stendardo del Titano, Manto della Terra) o miste (Ondata Evolutiva).
  - **Gradi di competenza** (Addestrato → Leggendario) e **gradi degli oggetti** (Inferiore → Superiore): non sono alfabetici in inglese, quindi restano.
  - **Gradi di successo:** quando sono nelle voci hanno i numeri, quindi sono esclusi.
  - **Caratteristiche:** un sottoinsieme in ordine di regolamento che contiene Forza e Intelligenza non è alfabetico in inglese. Gli altri sottoinsiemi alfabetici hanno lo stesso ordine anche in italiano.
  - **CA e tiri salvezza:** esclusi apposta.
- **Riordinati e giusti, perché sono elenchi di nomi:** elementi (Acqua, Aria, Fuoco, Legno, Metallo, Terra), tipi di danno, tradizioni, ordini dei Cavalieri Infernali, cause, tipi di creatura mannara, armi naturali, abilità, Interpretazione, piani, domini. In inglese i dati sono alfabetici solo perché l'elenco inglese è ordinato per nome, non per una regola.
- **Limite noto, non un rilievo:** la guardia (`choiceMenusItalian`) controlla solo il verso «alfabetico in inglese → alfabetico in italiano». Un elenco di regolamento riordinato per errore non la farebbe diventare rossa. La protezione sono le esclusioni del criterio. Il report lo dichiara.

## 3. I 10 test aggiornati sono decisioni, non un verde forzato
- **Attese che diventano l'ordine italiano** (sono vere a mano, con `localeCompare 'it'`):
  - Sputo di Drago;
  - Tradimento Elementale;
  - tipi di danno dell'effetto;
  - creature mannare;
  - terreni;
  - tratti della Forgia Mentale;
  - armi naturali del retaggio;
  - Interpretazione;
  - porte del Cineta;
  - «Estroverso, Misterioso, Rancoroso»;
  - Cavalieri Infernali: la prima voce diventa «Ordine del Cavalletto», con lo spazio prima dell'apostrofo di «dell'».
- **Asserzioni sui valori diventate `.sort()`** (piani, ordini, cause): controllano che ci siano tutti, e l'ordine resta affidato alla guardia. Vedi C1.
- **Titolo di `featPlanChoices.labels`:** «preserving order» → «each list in its language order». È coerente con la decisione.
- **`dragonPrince`:** il caso `produce-flame → fire` è tolto ed è sostituito da un test che dice il contrario («5d6 untyped»). Sono una decisione e una correzione, non un'attesa ammorbidita.
- **Test nuovi:**
  - ordine italiano su Potere Divino Minore;
  - indipendenza dagli altri talenti («Conoscenza» come abilità, mistero e dominio);
  - nomi inglesi degli stendardi;
  - nota di «Produce Flame» in IT ed EN.

## 4. Nome nuovo «Produrre Fiamma»
- Non è nel glossario né in `translations.ts`. È stato scritto a mano in `REMOVED_SPELL_NAMES_IT`, solo per la nota di un vecchio salvataggio.
- La forma all'infinito è coerente con «Produrre Monete d'Oro» (`creatures-bestiary-texts`). Mi risulta che sia il nome della prima edizione italiana, ma non ho potuto verificarlo sui .txt: il delegato dice che non c'è.
- **D1:** è un termine nuovo e va messo nell'elenco dei nomi per l'utente. Non blocca: compare solo su vecchi salvataggi, accanto a «non valido».
- In inglese: «Saved: Produce Flame, not valid». La chiave `featChoice.staleUnavailable` è in tutti e due i dizionari.

## 5. Nomi inglesi degli oggetti
- `englishItemName` vale solo in inglese, dopo `CHOICE_LABEL_EN`, e solo per valori con il trattino che coincidono con lo slug di un oggetto. Altrimenti resta il ripiego di prima.
- La mappa si costruisce dentro la funzione, cioè dopo il caricamento dei dati, quindi non c'è lettura a livello di modulo.
- Un valore con il trattino che coincide per caso con un oggetto prenderebbe il nome dell'oggetto. Ma quello sarebbe proprio il nome giusto del valore.

## C1 (cosmetica): asserzioni d'ordine allentate
In `backgroundTextLores`, `hellknightOrderBenefits` (valori) e nella scelta delle cause, l'attesa sui valori è passata a `.sort()`. Lì l'ordine resta controllato solo dalla guardia generale. Si potrebbe asserire l'ordine delle etichette italiane, come fanno gli altri test. Non blocca.

## Da ricontrollare nel browser
Le quattro ricette del report, più una:
- Tradimento Elementale o le porte del Cineta in italiano, a 375: l'ordine nuovo e la voce selezionata coincidono con il valore salvato.

## Non verificato
- Niente suite, niente guardia e niente browser. Ho letto il diff, tutti i punti che prendono la prima voce come predefinita, le select coinvolte e le scelte di taglia nei dati.
- Non ho fatto girare `choiceMenusItalian` per avere l'elenco completo dei menu riordinati. L'esclusione degli elenchi di regolamento l'ho verificata a campione (taglie, gradi, caratteristiche, gradi di successo).
