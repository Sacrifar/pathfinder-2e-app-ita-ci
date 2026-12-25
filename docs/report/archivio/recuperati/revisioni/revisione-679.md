# Revisione #679: benefici d'ordine dei Cavalieri Infernali ed eidolon della Dedizione dell'Evocatore (claude/fix-archetipi-scelte)

Base 7429a2f42 (merge-base con `origin/lavoro/migliorie-6`), punta f8ad4432b, 7 commit (2 merge), 46 file. Report del delegato: `docs/report/fix-archetipi-scelte.md`.

**Verdetto: da correggere. 0 alte, 1 media (M1), 0 basse.**

## 1. Benefici d'ordine: confronto con il manuale (LO Hellfire Dispatches, `PF2e_LO 22 Hellfire Dispatches.txt`)
- **Talenti che danno i benefici:**
  - Order Training (~1528, 8°): «the lesser order benefit … to which you belong»;
  - Advanced Order Training (~1564, 12°): il beneficio maggiore;
  - Order Cross-Training (~1620, 12°): il beneficio minore di «a Hellknight order other than the one to which you belong», con «Special … a different order each time».

  Il codice fa esattamente questo. Le scelte incrociate escludono il proprio ordine (`featChoiceOptions`); una scelta diventata il proprio ordine non dà nulla, e i doppioni dello stesso ordine si eliminano per slug.
- **Coppie di benefici** (~1672-1810): `HELLKNIGHT_ORDER_BENEFITS` coincide con tutte e 7 le coppie (Catena: Shackles of Law / Sturdy Bindings; Cancello: Locate Lawbreakers / Devil Allies; Artiglio Divino: Dedication to the Five / Blessing of the Five; Chiodo: Trailblazing Stride / Reveal Beasts; Pira: Righteous Resistance / Spiritual Disruption; Cavalletto: Disillusionment / Silence Heresy; Flagello: Fear No Law / Seek Injustice).
- **Ordini minori** (barra laterale ~1737-1760): ognuno usa i benefici di un ordine maggiore (Glyph→Pira, Pike→Chiodo, Scar→Catena, Torrent→Flagello, Wall→Cavalletto). La scelta del maggiore copre questi casi, e nessun ordine minore usa il Cancello, quindi l'aumento di rango di Locate non è toccato.
- **Testi controllati:**
  - Locate: innato di una tradizione a scelta, 1/giorno, rango 5 al 14° «if you're a member of the Order of the Gate». La condizione è sull'ordine della dedizione: giusto, anche con l'addestramento incrociato;
  - Devil Allies: Summon Fiend di 6° rango, tradizione a scelta, solo diavoli, +1 rango al 14° e ogni 2 livelli fino al 10° (14→7 … 20→10);
  - Righteous Resistance: Resist Energy divino 2/giorno, solo su di sé, fuoco = massimo fra 5 e il livello;
  - Trailblazing Stride: +10 piedi di circostanza dopo un Ricordare Conoscenza riuscito. È una spunta, giusto perché è situazionale;
  - Blessing of the Five: Heal a 3 azioni di rango `ceil(livello/2) − 1`, 1d8 per rango (al 14°: rango 6, 6d8);
  - Dedication to the Five: PF temporanei pari al doppio del rango dell'incantesimo di focalizzazione (`ceil(livello/2)`).
- **«Order of the X» come prerequisito:** lo hanno solo i 14 talenti di beneficio (tutti `category: bonus`). Che l'addestramento incrociato soddisfi il prerequisito del proprio beneficio minore è quindi giusto.
- **La scelta dell'ordine diventa obbligatoria** quando c'è Order Training o Advanced Order Training (`needsHellknightOrder`): giusto.

### M1 (media): Dedication to the Five toglie il talento Domain Initiate che il libro concede
Manuale ~1707: «You gain the cleric's Domain Initiate feat (Player Core 113) but must select duty, might, perfection, or protection as your domain». Il JSON fa lo stesso (GrantItem di Domain Initiate). La PR **scarta** il GrantItem (`errataSystem.ts`, `'dedication-to-the-five'`) e rifà a mano l'incantesimo di focalizzazione e il Punto Focalizzazione (`archetypeDomainFeats`, `archetypeSpellFeats`).

Il dominio e l'incantesimo funzionano, ma il personaggio **non ha il talento Domain Initiate**. Il delegato stesso lo scrive fra i «Non verificato»:
- il prerequisito «Domain Initiate» non è soddisfatto: Advanced Domain, raggiungibile da un Cavaliere dell'Artiglio Divino con la Dedizione del Chierico e i talenti di classe dell'archetipo, resta bloccato a torto;
- Advanced Domain non vede quel dominio.

Per le regole dell'utente una funzione mancante trovata durante un fix va corretta subito.

Rimedio, a scelta:
- (a) tenere una voce concessa di Domain Initiate (`grantedBy: dedication-to-the-five`) con il dominio già preso dalla scelta `dedicationFiveDomain`, senza un secondo Punto Focalizzazione e senza un secondo menu di domini;
- (b) far contare Dedication to the Five come Domain Initiate nel validatore, e fare in modo che i lettori dei domini (Advanced Domain) vedano `dedicationFiveDomain`.

In entrambi i casi serve un test: Artiglio Divino + Dedizione del Chierico → Advanced Domain sceglibile, con il dominio di Dedication to the Five fra quelli validi.

## 2. Dedizione dell'Evocatore: confronto con il manuale (Impossible Magic ~6213-6300; Secrets of Magic ~8206 nella versione vecchia)
- «You gain an eidolon (page 65) as well as the Manifest Eidolon activity. … you can't gain or use tandem actions. Because you don't have Act Together …»: la PR ha Manifestare l'Eidolon, nessuna azione in tandem, niente Agire Insieme. Advanced Synergy esclude il tratto `tandem` (`ADVANCED_MULTICLASS_EXCLUDED_TRAITS`).
- **Condividere i Sensi:** nella sezione dell'eidolon (p. 64-65, ~4357-4375: «You also gain the Share Senses action») fa parte di ciò che dà «an eidolon (page 65)». Tenerla è giusto.
- «trained in unarmed attacks and unarmored defense, and shares your proficiency rank for Perception, saving throws, and skill checks»: `getArchetypeEidolon` usa addestrato in attacchi e difesa e i gradi del padrone per Percezione e TS.
- «Choose an eidolon type. You become trained in your eidolon's listed skills», con un'abilità sostitutiva se già addestrata: c'è la scelta del tipo (15 tipi, gli stessi della classe), e per il drago anche della tradizione; i due passi di `featSkillGrants` hanno la sostituzione. Le scelte salvate si leggono per flag (`grantPick_N`) quando la tradizione del drago, nascosta, sposta le posizioni.
- «+3 … and +2 … At 5th level … increases to +4 … four attribute boosts at 5, 10, 15, 20»: come nel report.
- **Talenti:**
  - Initial Eidolon Ability: «the initial ability for an eidolon of their type». Solo con il talento, senza simbiosi né trascendenza: giusto;
  - Expert Combat Eidolon: attacchi esperti, difesa esperta solo se il padrone lo è, specializzazione nelle armi se il padrone ce l'ha. Il +2 è quello dell'esperto: giusto;
  - Basic Summoner Spellcasting: «summoner spells of your eidolon's tradition». La tradizione viene da `getDedicationEidolon`, e i prerequisiti «eidolon's tradition» ora la leggono (niente più avviso quando il tipo è scelto).
- Niente privilegi di classe sulla carta dell'eidolon dell'archetipo (Titani Gemelli, Potenzia Eidolon, trascendenza…): giusto.

## Invariante del builder (livelli)
- Benefici d'ordine: rigenerati a ogni ricalcolo sulla lista completa, al livello del talento che li concede. Sotto quel livello la voce resta salvata e non conta. Se cambia l'ordine o si toglie il talento, la voce viene sostituita o tolta (tag `grantedBy`). Nessuna cancellazione per livello.
- Evocatore: `ownFeat` filtra per `getActiveFeats` e per il livello della voce, così come Initial Eidolon Ability ed Expert Combat Eidolon. Sotto il livello l'eidolon dell'archetipo sparisce; risalendo torna.

## Doppio conteggio
- `ensureGrantedFeats` non concede un beneficio se c'è già una copia propria attiva al livello della concessione, e non tocca le voci manuali. I benefici sono `bonus` e non si scelgono a mano.
- Due Cross-Training sullo stesso ordine danno una sola voce. Uno che punta al proprio ordine non dà nulla, e il piano lo segna come doppione.
- La Dedizione dell'Evocatore non agisce se la classe è Evocatore (anche come seconda classe).
- Dedication to the Five: il GrantItem scartato evita il secondo menu di domini, ma toglie anche il talento (M1).
- Non verificato dal delegato, e nemmeno da me: lo stesso incantesimo innato da due fonti (per esempio Summon Fiend anche da un altro talento).

## Slug e `_id`
- `entriesOf` (benefici) e `DEDICATION_IDS` / `INITIAL_ABILITY_IDS` / `EXPERT_COMBAT_IDS` (Evocatore) accettano sia lo slug sia il `_id`.
- Gli innati dei benefici hanno come chiave il `_id`, con `// slug` nel commento, come vuole la convenzione. Le voci concesse sono salvate con lo slug e la risoluzione slug → `_id` di `innateSpellSources` le trova (test «Locate Lawbreakers…», «Devil Allies…»).
- `rankWithFeatChoice.featIds` comprende il `_id` e lo slug della Dedizione.

## Nomi italiani nuovi
- «Tipo di eidolon», «Ordine dell'addestramento incrociato», «Dedizione ai Cinque: {amount} PF temporanei per 1 round», «Questa fonte può evocare solo creature con il tratto {trait}.»: chiari, coerenti con il resto. «PF» è la sigla usata nell'app.
- I 15 tipi di eidolon riprendono i nomi di `summonerEidolon.ts`. Le tradizioni del drago: Arcano, Divino, Occulto, Primordiale (come `traditions.*`).
- Testi: «l'Artiglio Divino» al posto di «The Godclaw» (nome già approvato); il dominio «potenza» come nel menu.
- I nomi dei 14 benefici (Individuare i Fuorilegge, Alleati Diavoli, Passo del Pioniere, Resistenza Virtuosa, Dedizione/Benedizione dei Cinque…) esistevano già, la PR non li cambia.

## Note
- `sf2Qa1eTestiIt.test.ts` è rosso già sulla base (commento «Dedicazione:» in `reanimator.ts`). Fuori area, ma va corretto prima del giro completo.
- In Compagni il tasto dice «Aggiungi famiglio» anche per l'eidolon, ed è preesistente. Domain Initiate dà il Punto Focalizzazione solo al Chierico di classe: anche questo preesistente, si sistema con M1 (a).
- `test:guardie` non è ancora stato lanciato. `check:delegato` è verde.

## Comandi eseguiti
- `git fetch`, `git merge-base`, `git log`, `git diff --stat`.
- `git diff` di `hellknightOrders.ts`, `characterRecalculator.ts`, `featSupplementRules.ts`, `errataSystem.ts`, `archetypeDomainFeats.ts`, `archetypeSpellFeats.ts`, `featChoiceOptions.ts`, `innateSpellSources*.ts`, `featSkillGrants.ts`, `featChoiceParsing.ts`, `featSkillEffects.ts`, `featPlanChoices.ts`, `prereqValidator.ts`, `petStats.ts`, della matrice degli archetipi e dei testi (`translations.ts`, `i18n`, `feats.it.json`, `featChoiceLabels.ts`).
- `git show` di `hellknightOrderBenefits.ts`, `summonerDedication.ts`, `ensureGrantedFeat.ts:35-66`.
- JSON: categoria, livello, prerequisiti e regole di shackles-of-law, order-training, order-cross-training, dedication-to-the-five; tutti i talenti con il prerequisito «Order of the …».
- Manuali: Hellfire Dispatches ~1528-1640, 1672-1810; Impossible Magic ~4330-4375, 6213-6300.
- Nessun test lanciato (solo lettura).

## Da ricontrollare nel browser
| Dove | Passi | Atteso |
|---|---|---|
| 1440 IT e 375 | Guerriero 14, Dedizione del Cavaliere Infernale (Cancello), Order Training 8°, Advanced 12°, Cross-Training 14° (Chiodo) | nel piano Individuare i Fuorilegge, Alleati Diavoli, Passo del Pioniere; innati «Localizzare (5)» ed «Evoca Immondo (7)»; selettore solo diavoli |
| 1440 IT | stesso personaggio portato al 10°, poi di nuovo al 14° | sotto il livello i benefici non contano e tornano risalendo; nessuna voce persa |
| 1440 IT | Cross-Training sull'ordine proprio | nessun beneficio, segnato come doppione; cambiando l'ordine della dedizione il beneficio concesso cambia |
| 1440 IT | Artiglio Divino, dominio Potenza | 1 Punto Focalizzazione, Slancio Atletico, «14 PF temporanei» al lancio; Benedizione dei Cinque «rango 6: 6d8» |
| 1440 IT | Artiglio Divino + Dedizione del Chierico → Advanced Domain | dopo M1: sceglibile, con il dominio di Dedication to the Five |
| 1440 IT e 375 EN | Guerriero 12, Dedizione dell'Evocatore (Drago, Occulto), Initial Eidolon Ability | Intimidire e Occultismo addestrati (o sostituti); eidolon con +3/+2 (+4 al 5°), Soffio del Drago, niente Titani Gemelli; Azioni senza Agire Insieme, con Condividere i Sensi |
| 1440 IT | stesso personaggio al 1° livello, poi di nuovo al 12° | l'eidolon dell'archetipo sparisce e torna |
| 375 | selettore «Evoca» degli Alleati Diavoli | nota sul tratto Diavolo leggibile, nessuno scorrimento laterale |

## Delta f8ad4432b..94b8b06bc
Commit: 90ec8c8e4 (commento di `reanimator.ts`), 7a6ce283c (merge della base), 010cc58e7 (report), ad87b4a8e (M1), 766c08265 (domini senza la classe Chierico), 94b8b06bc (report).

**Verdetto del delta: da correggere. 0 alte, 1 media (M2), 0 basse. M1 è risolto.**

### M1: risolto
- `ensureFiveDomainInitiate` (`hellknightOrderBenefits.ts`) crea una voce `domain-initiate` con `grantedBy: 'dedication-to-the-five'`, al livello e nello slot del beneficio. Il dominio viene da `dedicationFiveDomain` (`choices[0]` e `choiceMap.domain`). Se si toglie il beneficio, la voce sparisce. La voce si ricostruisce sulla lista completa e `getSelectedDomains` la filtra per livello, quindi l'invariante del builder è rispettato.
- Il GrantItem resta scartato (`errataSystem`). Nel piano non c'è un secondo menu: `featPlanChoices` salta la scelta su quella copia. L'incantesimo e il Punto non sono più ricostruiti a mano: la voce `Dedication to the Five` è uscita da `ARCHETYPE_SPELL_FEATS`.
- Domain Initiate è ripetibile («a different domain each time»). Nel menu di Dedication to the Five non compaiono i domini già presi con un'altra copia (`held`). Al Chierico il riepilogo mostra il dominio.
- Advanced Domain (Player Core ~9281, «an advanced domain spell from one of your domains for which you have an initial domain spell») ora vede il dominio dei Cinque: `getAdvancedDomainPicks` legge `getSelectedDomains`, che contiene la voce concessa.

### Domini senza la classe Chierico (766c08265)
- Dedizione del Chierico (Player Core ~16859): «Your key spellcasting attribute for cleric archetype spells is Wisdom, and they are divine cleric spells». Domain Initiate e Advanced Domain presi da un non Chierico vengono letti da `getDomainSpells`: incantesimo divino, Saggezza, un Punto ciascuno, deduplicati per incantesimo.
- Per il Chierico, anche come seconda classe, il ramo non gira (`hasClassFeatureOf`). C'è un test «nessun Punto in doppio». Sotto il livello del talento l'incantesimo non c'è (test).

### M2 (media): con Diabolic Usurpation e Liberty's Promise un non Chierico può avere un dominio in più, fuori dalla lista e con un Punto in più
- Le due description dicono, come per i Cinque: «You gain the cleric's Domain Initiate feat but must select fire, trickery, or tyranny» (freedom, truth, zeal per Liberty's Promise). Il JSON di entrambe ha ancora `{"key":"GrantItem","uuid":"…Domain Initiate"}`. In `errataSystem` è scartato solo quello di `dedication-to-the-five`.
- Quindi la scheda ha due voci:
  - il talento, con il dominio dalla lista (`diabolicDomain` / `libertyDomain`), che dà incantesimo e Punto da `ARCHETYPE_SPELL_FEATS` (`pool: 'add'`);
  - un Domain Initiate concesso, con il suo menu di domini senza restrizioni. Nel piano è ancora chiesto: il salto di `featPlanChoices` vale solo per `grantedBy === 'dedication-to-the-five'`.
- Prima del delta quel Domain Initiate concesso, per un non Chierico, non dava nulla. Con 766c08265 `getDomainSpells` lo legge: se nel suo menu si sceglie un dominio diverso da quello del talento (anche uno fuori lista), arrivano un secondo incantesimo iniziale e un secondo Punto. Se il dominio è lo stesso, la deduplica per incantesimo regge; se il menu resta vuoto, non arriva nulla, ma resta una scelta inutile nel piano.
- Per il Chierico di classe il doppio c'era già prima: la voce del talento (`pool: 'add'`) più il sistema dei domini di classe.
- Rimedio: trattarle come i Cinque. Scartare il GrantItem e concedere Domain Initiate con il dominio del talento, senza menu (si può generalizzare `ensureFiveDomainInitiate`); oppure scartare solo il GrantItem e lasciare la voce di `ARCHETYPE_SPELL_FEATS`. In ogni caso Advanced Domain deve vedere quel dominio, come per i Cinque. Archdiabolic Usurpation e Liberty's Devotion ne dipendono: da verificare che leggano ancora il dominio. Serve un test: Guerriero con Diabolic Usurpation (tyranny) → un solo incantesimo, un Punto, nessun menu di Domain Initiate; stessa prova per un Chierico.
- Gli altri talenti del «Lotto B» non sono toccati: Blessing of the Sun Gods, Listener's Boon e Holy Bloom non hanno il GrantItem nel JSON.

### Comandi del delta
- `git fetch`, `git log f8ad4432b..94b8b06bc`, `git diff` del codice (`ClericModal.tsx`, `archetypeDomainFeats.ts`, `archetypeSpellFeats.ts`, `featPlanChoices.ts`, `hellknightOrderBenefits.ts`) e dei test nuovi di `archetypeSpellFeats.test.ts`.
- `git show` di `clericDomainSystem.ts` (`getSelectedDomains`, `getAdvancedDomainPicks`, `getDomainSpells`), `featChoiceParsing.ts` (`parseGrantedItems`) e delle regole e description JSON di Diabolic Usurpation e Liberty's Promise.
- Manuali: Player Core ~9281 (Advanced Domain), ~16859 (Cleric Dedication).
- Nessun test lanciato.

### Da ricontrollare nel browser (delta)
| Dove | Passi | Atteso |
|---|---|---|
| 1440 IT | Guerriero 16, Artiglio Divino (Potenza), Dedizione del Chierico, Basic Dogma → Domain Initiate (Fuoco), Advanced Domain su Potenza | 3 incantesimi di dominio, 3 Punti; nessun secondo menu sotto Dedication to the Five |
| 375 IT | stesso personaggio al 7° | niente Domain Initiate dai Cinque né Advanced Domain; risalendo tornano |
| 1440 IT | Chierico 8 Artiglio Divino con Domain Initiate (Potenza) | il menu dei Cinque non offre Potenza; riepilogo del Chierico con entrambi i domini |
| 1440 IT | dopo M2: Guerriero con Diabolic Usurpation (Tirannia) | un incantesimo, un Punto, nessun menu di Domain Initiate |

## Delta 2: 94b8b06bc..732f6f479
Il codice è fermo a dffe328fc. Commit: 0f87e127b (M2), 32b8bff4b (riepilogo del Chierico e vecchie voci col `_id`), dffe328fc (test), 9693b6cce e 732f6f479 (report).

**Verdetto del delta: approvata. 0 alte, 0 medie, 0 basse. M2 è risolto.**

### I cinque talenti dell'elenco allargato (description JSON)
| Talento | Testo | Nel JSON | Nel codice |
|---|---|---|---|
| Diabolic Usurpation | «You gain the cleric's Domain Initiate feat but must select fire, trickery, or tyranny» | GrantItem di Domain Initiate | GrantItem scartato, Domain Initiate concesso col dominio del talento |
| Liberty's Promise | «… must select freedom, truth, or zeal» | GrantItem | come sopra |
| Seeker of Truths | «… must select knowledge, secrecy, or truth», tradizione del trucchetto di Eldritch Researcher, fino a 3 volte | GrantItem | come sopra; il dominio è quello dell'incantesimo scelto (`seekerDomain`) |
| Unholy Pact | «… must select fire, trickery, or tyranny … Charisma, and they are divine spells»; dà anche tratti, debolezza e azioni | GrantItem più altre regole | scartato solo il GrantItem di Domain Initiate (`dropDomainInitiateGrant` controlla l'uuid); voce in `ARCHETYPE_SPELL_FEATS`, divina, Carisma |
| Listener's Boon | «You gain the Domain Initiate feat for the domain of fire, knowledge, protection, or travel», ripetibile | nessun GrantItem | ora concede Domain Initiate col suo dominio |

Tutte e cinque, come Dedication to the Five, danno il talento Domain Initiate con un dominio ristretto. L'elenco `DOMAIN_INITIATE_FEATS` coincide con quello che dicono i testi.

### Concessioni, migrazione, doppi
- `ensureDomainInitiateGrants` (dopo i benefici d'ordine, in `characterRecalculator`) crea una voce `domain-initiate` per ogni copia del talento, con il livello e lo slot della copia. Il dominio è preso solo se è nella lista del talento. Le voci si ricostruiscono sulla lista completa e i lettori filtrano per livello: l'invariante del builder è rispettato. Se nulla cambia, restituisce lo stesso oggetto.
- **Migrazione delle schede salvate.** Le copie create prima dal GrantItem hanno `grantedBy: feat.id` (`featSelection.ts:126`). `isDomainInitiateFromFeat` le riconosce sia per slug sia per `_id` del talento, e la voce Domain Initiate sia per `domain-initiate` sia per `rawId`: vengono sostituite, e il dominio scelto prima nel menu libero lascia il posto a quello del talento. Le vecchie voci dei Cinque (`grantedBy: 'dedication-to-the-five'`) coincidono con lo slug e passano allo stesso giro. C'è un test con il `_id`.
- Dogma di Base accanto ai Cinque: in `applyGrantedFeats` un Domain Initiate legato a un altro talento non conta più come «già posseduto», quindi Basic Dogma concede di nuovo il suo.
- Menu: nel piano non c'è menu sulle copie concesse (`isDomainInitiateFromFeat`). Il menu del talento esclude i domini tenuti da altri Domain Initiate, non quelli delle proprie copie.
- Non Chierico: il dominio dato dalla voce concessa e quello della voce del talento sono lo stesso incantesimo, quindi un solo punto. Archdiabolic Usurpation (`pool: 'none'`) più Advanced Domain sullo stesso dominio: il punto di Advanced Domain resta, uno solo.
- Chierico di classe: le concessioni d'archetipo il cui incantesimo è già fra i domini vengono tolte, quindi niente punto doppio (era il doppio preesistente segnalato in M2).
- Riepilogo di Gestione Chierico: gli slug sono costruiti dal nome (`liberty's-promise`, `listener's-boon`) e conservano l'apostrofo come gli slug dei talenti.

### Nota (non è un rilievo del delta)
Seeker of Truths resta `pool: 'ifNone'` in `ARCHETYPE_SPELL_FEATS`. Nella deduplica per incantesimo vince la sua voce, non quella di Domain Initiate, quindi con un altro incantesimo di focalizzazione il personaggio ha un punto in meno. È lo stesso caso del fuori lista F-a della revisione #680 (le voci `ifNone` contro Player Core p. 298), da correggere insieme a quello.

### Comandi del delta 2
- `git fetch`, `git log 94b8b06bc..732f6f479`, `git diff --stat` e `git diff` del codice (`errataSystem.ts`, `archetypeDomainFeats.ts`, `archetypeSpellFeats.ts`, `characterRecalculator.ts`, `featPlanChoices.ts`, `featSelection.ts`, `hellknightOrderBenefits.ts`, `ClericModal.tsx`).
- Description e regole JSON di Seeker of Truths, Unholy Pact, Listener's Boon e Hellbound Aspirant Dedication (Diabolic Usurpation e Liberty's Promise già lette nel delta 1); `grantedBy` in `featSelection.ts`.
- Nessun test lanciato.

### Da ricontrollare nel browser (delta 2)
| Dove | Passi | Atteso |
|---|---|---|
| 1440 IT | Q23a, oppure una scheda vecchia con Diabolic Usurpation e un Domain Initiate scelto nel menu libero (es. Sole) | dopo il caricamento il Domain Initiate ha il dominio del talento; il dominio Sole sparisce; nessun menu sotto la copia concessa |
| 375 IT | Guerriero con Listener's Boon (Fuoco) due volte, la seconda su Viaggio | due incantesimi di dominio, due Punti; il menu della seconda copia non offre Fuoco |
| 1440 EN | Chierico con Unholy Pact (Tirannia) | un solo incantesimo di Tirannia, nessun Punto doppio; il riepilogo di Gestione Chierico mostra il dominio |
