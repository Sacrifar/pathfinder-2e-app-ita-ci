# Scelte che dipendono dal retaggio (`fix-scelte-retaggio`)

Base: `lavoro/migliorie-6`.

## Esito

Corretto. Le voci ora seguono il retaggio:

| Talento | Prima | Dopo |
|---|---|---|
| Foxfire, Kitsune del Vento Gelido | Elettricità e Fuoco | solo Freddo, già indicato |
| Sprite's Spark, i 13 retaggi del folletto | casella senza voci | una voce col nome del danno, già indicata |
| Precious Alloys sotto il 13° | offriva anche l'adamantio | ferro freddo e argento |

## File cambiati e comportamento

- `featChoiceOptions.ts`: i predicati delle opzioni leggono `self:heritage:<slug>` (stesso slug della scheda) e `gte self:level` (livello del posto del talento). Gli oggetti `gte` non gestiti valevano «vero», da qui l'adamantio.
- `featChoiceParsing.ts`, `featChoiceLabels.ts`: le opzioni a oggetto di Sprite's Spark hanno un'etichetta, il tipo di danno (chiavi `damage.*` già tradotte in IT ed EN). Senza etichetta, una scelta salvata avrebbe anche fatto sbagliare `ownOptionLabel`.
- `featPlanChoices.ts`: per le scelte decise dal retaggio la casella dice quello che fa il Colpo. Una sola voce valida e nessuna scelta: è il valore. Scelta salvata non più valida: valore = l'unica voce valida (o vuoto), più la nota «Salvato: …, non valido per questo retaggio». La scelta salvata non viene toccata e torna col retaggio di prima.
- `planChoiceTypes.ts`, `levelSections.ts`, `en.ts`, `it.ts`: il campo `staleHeritagePick` e la nota.
- `featChoiceDisplay.ts`: nell'elenco dei talenti, al posto della scelta non più valida compare quella in uso.
- `docs/MAPPA-APP.md`: una trappola in §2.9.
- Test nuovo: `src/utils/featChoiceHeritage.test.ts` (18 casi rossi prima della correzione; uno aggiunto dopo, per l'etichetta in italiano).

## Revisione (B1): adamantio salvato sotto il 13°

Il Colpo applicava il materiale (la regola `AdjustStrike` non ha predicati). Ora un'opzione il cui `gte self:level` non vale nel posto del talento:
- nella casella non è il valore, con la nota «Salvato: Adamantio, non valido a questo livello»;
- non è letta dal calcolo (`activeRules`, `pickBelowLevel`);
- resta salvata, e vale se il talento sta in un posto dal 13° in su.

Test: la casella rossa prima della correzione, e il Pugno senza adamantio (non visto rosso da solo: il test si fermava alla riga della casella).

**Ricetta D** (a 1440 e 375, IT ed EN): non si ottiene dall'interfaccia, serve un salvataggio con Precious Alloys in un posto del 5° e `choices: ["adamantine"]` (JSON importato). La casella del 5° dice «scelta richiesta» con la nota; il Pugno non è di adamantio; il menu ha Ferro freddo e Argento.

## Altri `self:*` nelle ChoiceSet

Cercati nei dati. Oltre a `self:heritage` (Foxfire, Sprite's Spark):
- `self:level`: solo Precious Alloys. Corretto.
- `self:path-to-perfection`: Second e Third Path to Perfection. Sono privilegi di classe; `getChoiceOptions` è chiamata solo dalle caselle dei talenti (grep sui chiamanti). Non toccato.

## Comandi eseguiti (con risultato)

- `featChoiceHeritage.test.ts`: rosso prima (18 casi), verde dopo.
- 456 file di test correlati (scelte, piano, etichette, dizionari): tutti verdi.
- `tsc -b`: 0 errori. eslint sui file toccati: 0 errori (2 avvisi).

## Non verificato

- Browser (ricette sotto), suite completa, audit, build.

## Da ricontrollare nel browser

A 1440 e 375, in IT ed EN.

**A. Foxfire** (fixture `Q10k-kitsune-foxfire-L5`, Fuoco salvato):
1. Nel costruttore scegli il retaggio «Kitsune del Vento Gelido» («Frozen Wind Kitsune»).
2. La casella di Foxfire dice «Freddo» («Cold») con la nota «Salvato: Fuoco, non valido per questo retaggio»; il menu ha solo Freddo.
3. Il Colpo «Fuoco Volpino» fa danni da freddo; nella linguetta Talenti Foxfire mostra «Freddo».
4. Torna al retaggio di prima: casella «Fuoco», nessuna nota, Colpo di fuoco.

**B. Sprite's Spark** (fixture `Q10n-folletto-firefly-scintilla-L5`, nessuna scelta salvata):
1. Nel costruttore, 1° livello, la casella di Sprite's Spark indica «Fuoco» («Fire»), mai JSON; il Colpo fa danni da fuoco.
2. Cambia retaggio in «Spiritello Draxie» («Draxie Sprite»): casella «Mentale» («Mental»), nessuna nota, Colpo mentale.
3. Apri il menu della casella e scegli «Mentale», poi torna al retaggio Firefly: casella «Fuoco» con la nota «Salvato: Mentale, non valido per questo retaggio», Colpo di fuoco.

La nota è la riga piccola sotto il valore della casella, nella colonna dei livelli (a 375: nella scheda mobile del costruttore).

**C. Precious Alloys** (nessuna fixture: un Umano con retaggio Talos al 13° livello):
1. Nel costruttore scegli Precious Alloys come talento di stirpe del 5° livello: il menu della sua casella ha «Ferro freddo» e «Argento».
2. Sceglilo nel posto di stirpe del 13° livello: il menu ha anche «Adamantio».

## Visto di passaggio

- Folletto con retaggio versatile o senza retaggio: casella senza voci e Colpo «senza tipo» (decisione già aperta, con test). La description dice che «la maggior parte» dei retaggi non elencati usa luminous spark (fuoco), senza dire quali.

- Anche gli atomi `class:` e `feature:` nei predicati delle opzioni (Dragon Disciple, Swashbuckler Dedication, Second Blessing, innovazioni dell'Inventore) passano dallo stesso lettore: non verificati.

## Decisioni

- Linguetta Talenti: mostra le scelte salvate (o quella che sostituisce una non più valida). Con niente di salvato non mostra la voce unica, che si vede nella casella del costruttore.

- Etichetta di Sprite's Spark: il tipo di danno (come Foxfire), non il nome dell'attacco: nessun nome italiano nuovo.
- Precious Alloys: «at least 13th level» è il livello del posto del talento, come le altre scelte che guardano il livello. Una scelta di adamantio già salvata resta visibile.
- Voce unica: indicata nella casella senza scriverla nel personaggio, così un cambio di retaggio non lascia scelte vecchie.
- Nota nuova: «Salvato: {name}, non valido per questo retaggio» / «Saved: {name}, not valid for this heritage».
