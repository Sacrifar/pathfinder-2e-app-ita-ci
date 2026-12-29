# Revisione PR #760: scelte che dipendono dal retaggio

- **Punta:** ac11c3314, ramo `claude/fix-scelte-retaggio`.
- **Diff:** dalla base comune con `origin/lavoro/migliorie-6`, due commit (7654ce0a2, ac11c3314).
- **Report del delegato:** `docs/report/fix-scelte-retaggio.md`.

## Esito
**Approvabile dopo 1 bassa.** 0 bloccanti, 0 alte, 0 medie, 1 bassa (B1), 0 cosmetiche.

## 1. I fatti `self:*`: menu e ricalcolo dicono la stessa cosa
Dopo ac11c3314 il menu legge a parte solo due fatti: `self:heritage:*` e l'oggetto `gte ["self:level", N]`.

- **Retaggio.**
  - Menu: `featChoiceOptions.ts:96-98` confronta con `heritage:${foundrySlug(heritage.name)}` il retaggio di `character.heritageId`.
  - Ricalcolo: `activeRules.ts:1046` fa `heritageSlug: foundrySlug(heritage.name)` e `activeRules.ts:1240` legge `^(?:self:)?heritage:(.+)$` come `facts.heritageSlug === …`.
  - Stessa fonte e stesso slug: i due lati non possono dare risposte diverse.
  - Con un retaggio versatile o senza retaggio nessuno dei due lati trova una voce valida, e il Colpo resta «senza tipo». È la decisione già aperta.
- **Valore mostrato nella casella contro valore usato dal Colpo.**
  - Ho confrontato `featPlanChoices.ts:344-348` con `withHeritageDefault` (`grantedUnarmedStrikes.ts:376`). Coincidono caso per caso:

| Situazione | Casella | Colpo |
|---|---|---|
| Nessuna scelta e una sola voce valida | quella voce | quella voce |
| Nessuna scelta e più voci valide (Foxfire normale) | vuota | nessun tipo, finché il giocatore non sceglie |
| Scelta salvata ancora valida | la scelta | la scelta |
| Scelta salvata non più valida | l'unica voce valida, o vuota, con la nota | l'unica voce valida, o nessun tipo |

  - Anche l'elenco dei talenti (`featChoiceDisplay.ts`) mostra la voce in uso, non quella non valida.
- **`gte self:level`:** c'è solo nel ChoiceSet di Precious Alloys. Prima un oggetto `gte` non gestito valeva «vero», per questo il menu offriva l'adamantio. Ora vale il livello del posto del talento (`halfLevelBasis`, passato da `featPlanChoices.ts:288` come `entry.level`). È coerente con le altre scelte legate al livello, e anche con Foundry, che valuta il ChoiceSet quando il talento viene aggiunto.
- **Atomi non trattati qui:** i `class:` e `feature:` delle opzioni passano dal lettore che c'era già. Il report li dichiara come non verificati, e questa PR non li cambia.

## 2. La scelta salvata non più valida: resta
- **Nel personaggio non si tocca niente:**
  - `featPlanChoices` mette nel valore mostrato la voce in uso;
  - il valore salvato resta in `choiceMap`;
  - `withHeritageDefault` lo scarta solo nella copia per il calcolo («the saved character is left untouched»).
- Tornando al retaggio di prima, la scelta torna valida, senza nota e con il Colpo giusto. Lo prova la ricetta B3 del report, e c'è un test in `featChoiceHeritage.test.ts`.
- La voce unica non si scrive nel personaggio. È giusto: un cambio di retaggio non lascia scelte vecchie.
- L'invariante del builder è rispettata: non si perde niente, né cambiando retaggio né cambiando livello.
- **Nota nuova:** «Salvato: {name}, non valido per questo retaggio» / «Saved: {name}, not valid for this heritage». È presente in tutti e due i dizionari e ha la stessa forma della nota della tradizione che c'era già.

### B1 (bassa): Precious Alloys, un adamantio salvato sotto il 13° resta il valore senza nota
- **Dove:** `featPlanChoices.ts:344`. La nota esiste solo per le scelte decise dal retaggio (`byHeritage`). Per le altre opzioni con prerequisito vale la regola di prima: «Keep saved values visible».
- **Scenario:** un personaggio salvato prima di questa PR, quando l'adamantio era offerto a ogni livello, con Precious Alloys preso al 5° e l'adamantio scelto. La casella continua a dire «Adamantio» senza avviso, anche se la regola («If you are at least 13th level, you can choose adamantine») non lo permette.
  - Non ho verificato se il Colpo applichi davvero il materiale: `AdjustStrike materials` sui colpi senz'armi non passa da `weaponChoiceEffects`. Se lo applica, la regola è sbagliata sul tiro.
  - Il caso è raro: servono salvataggi vecchi o un posto del talento abbassato a mano.
- **Fix consigliato:** quando il predicato `gte self:level` della voce salvata non vale, mostrare la stessa nota di tipo «non valido», senza cancellare la scelta. Il calcolo, se legge il materiale, deve ignorarla. In alternativa basta dichiararlo come voluto. Lo decide il coordinatore.

## 3. Regole
- **Foxfire** (talento kitsune):
  - i dati danno elettricità o fuoco con il predicato `not self:heritage:frozen-wind-kitsune`, e freddo solo con il Vento Gelido;
  - il menu ora offre esattamente questo;
  - è la regola del talento: il kitsune del vento gelido ha la volpe di fuoco fredda.
- **Sprite's Spark** (Feybound):
  - la description elenca 13 retaggi, ciascuno con il suo tipo: Dijiang spirito; Draxie mentale; Firefly e Murxie fuoco; Gandharva sonoro; Kanchil mentale; Kaztili sonoro; Kirakor sonoro; Leungli mentale; Melixie veleno; Nyktera sonoro; Pixie mentale; Veredram perforante;
  - nei dati ci sono 13 voci, una per predicato `self:heritage:*`: coincidono;
  - l'etichetta è il tipo di danno (`PF2E.Damage.<Tipo>` → `damage.*`, già tradotto). Non serve un nome italiano nuovo.
  - «Most sprite heritages not presented in this book also use luminous spark»: per i retaggi non elencati non c'è una voce, come dichiarato.
- **Precious Alloys:** «If you are at least 13th level, you can choose adamantine». Il menu del posto di 5° offre ferro freddo e argento, quello di 13° anche l'adamantio. Il test lo prova.

## 4. «`self:path-to-perfection` non passa da `getChoiceOptions`»: non è un difetto
- Second e Third Path to Perfection sono privilegi di classe del Monaco. L'app non li legge dal ChoiceSet: li gestisce con un campo proprio, `Character.monkPathToPerfection`, e una sua finestra (`CharacterChoiceModal` → `monkPathOptions`, `characterChoices.ts:75`).
- `monkPathOptions` applica gli stessi predicati dei dati:
  - 11° (Second Path, `not self:path-to-perfection:X`): un tiro salvezza diverso dal primo;
  - 15° (Third Path, `self:path-to-perfection:X`): uno dei due già scelti.
- Il ricalcolo (`recalcDefenses.ts:585`) legge lo stesso campo.
- `getChoiceOptions` è chiamata solo dal piano dei talenti (`featPlanChoices.ts:277, 288`) e da due audit. Quindi non è un buco: è una strada diversa e corretta.

## Da ricontrollare nel browser
Le ricette A, B e C del report (Foxfire con il Vento Gelido, Sprite's Spark nel cambio di retaggio, Precious Alloys al 5° e al 13°). A 1440 e 375, IT ed EN.

## Non verificato
- Niente suite e niente browser: ho letto il codice, i dati JSON e i test.
- Non ho verificato se il Colpo applichi il materiale di Precious Alloys (B1).
- Non ho verificato che le seconde copie di Precious Alloys escludano il metallo già scelto (predicati `not precious-alloys:*`): è preesistente, e questa PR non lo cambia.
