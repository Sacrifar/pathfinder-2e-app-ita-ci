# Lotto 2P: pantheon e termini del browser (ondata 2, giro 4; cause T29 e T26)

## Esito

Fatto. Branch `claude/fix-2p-pantheon`, base `lavoro/migliorie-6` (600f84b09). Delle 33 voci del browser del lotto (18 di T29, 15 di T26), 25 sono risolte e 8 restano perché sono testi di creature (T22, fuori lotto). Nessun nome nuovo: usati solo i nomi del gruppo 3 e le rese del gruppo 4 di `proposte-nomi-fix.md`.

`docs/audit/lingua-layout-noti.json` non è stato toccato (lo abbassa il coordinatore). Nessun comando del browser lanciato.

## Voci del browser: schermata | voce → esito

Ogni riga vale a 1440 e a 375, salvo dove è indicata una sola larghezza.

| schermata | voce | esito |
|---|---|---|
| divinita | Blooms of the Spreading Weald | risolta: «Fioriture della Selva che si Espande» |
| divinita | Keepers of the Hearth | risolta: «Custodi del Focolare» |
| divinita | Mugura and Nrithu | risolta: «Mugura e Nrithu» |
| divinita | Prophecies of Kalistrade | risolta: «Profezie di Kalistrade» |
| divinita | Srikalis, Sritaming, and Sribaril | risolta: «Srikalis, Sritaming e Sribaril» |
| divinita | The Laborer's Bastion | risolta: «Il Baluardo del Lavoratore» |
| divinita | The Pandemonia | risolta: «Le Pandemonie» |
| divinita | The Perplexing Jest | risolta: «La Burla Sconcertante» |
| divinita | Upion and Warrik | risolta: «Upion e Warrik» (D7: corretto anche «Warrick» nel testo del talento) |
| archetipo-psichico | Psi Cantrips: | risolta già dal lotto 2J (#9671666f7): il codice dice «Trucchetti psi:»; l'elenco noto è più vecchio (29/11). Qui corrette anche le altre etichette del modale |
| archetipo-taumaturgo | …Shield Block, Ring Bell, o Pierce Veil | risolta già dal lotto 2J: «Blocco con lo Scudo, Suonare la Campana o Trafiggere il Velo» (ultimo nome cambiato qui; test `lotto2jDettaglio.dom.test.tsx`) |
| evocazione-scheda (solo 1440) | …(Prodigious Will) | risolta già dal lotto 2I (18643ae2c): «Volontà Prodigiosa»; è il suggerimento del tiro salvezza del PG, non un testo di creatura. Aggiunta una prova |
| sfoglia-talenti (solo 1440) | Hit the Dirt! | **voluta**, corretto il controllo (sotto) |
| sfoglia-talenti (solo 1440) | Topple The Titans | **voluta**, corretto il controllo (sotto) |
| gm-archivio-creatura | Effect The goblin warrior Steps. (2 regole × 2 larghezze) | non risolta: testo di creatura, T22 |
| gm-archivio-creatura | Trigger A goblin ally ends a move action… (2 regole × 2 larghezze) | non risolta: testo di creatura, T22 |

Conteggio per chiave: T29 18 su 18 risolte. T26 15 voci: psichico 2, taumaturgo 2, evocazione 1, sfoglia 2 = 7 chiuse; creature 8 aperte (T22).

**«Pierce Veil»:** scelta dell'utente (riferita dal coordinatore dopo l'apertura della PR): «Trafiggere il Velo», la resa del gruppo 4. «Squarciare il Velo» resta di Tear the Veil e Part the Veil. Cambiati `ThaumaturgeArchetypeModal.tsx`, la prova in `lotto2jDettaglio.dom.test.tsx` (vista rossa prima del cambio) e il glossario (riga 97). In `translations.ts` e nei dizionari non c'è una voce «Pierce Veil».

**«Hit the Dirt!» e «Topple The Titans».** Il punto dell'elenco è `div.content-browser-row-name > span.text-sm.text-muted`. È la riga «nome originale» di `ContentBrowser.tsx`: compare solo in italiano e solo se il nome italiano esiste ed è diverso (qui «A Terra!» e «Abbattere i Titani», in `feats.it.json`), con il suggerimento «Nome originale». Il collegamento che il gruppo 4 dava per mancante c'è. Il controllo segnalava solo i due titoli che contengono «the». Ho aggiunto l'esclusione di quel solo selettore in `scripts/qa/lingua-layout.mjs` (`NON_LINGUA`), con il motivo. Nessuna modifica sotto `src/audit`.

**«junction».** Non è nell'elenco della lingua: è la voce `impulsi-tiri-a-parte@1440|parola-spezzata|div.choice-value.has-value` («junction» su 2 righe, n 3), vista anche in `audit-p4-layout.md`. La riga del pianificatore dei livelli scriveva l'identificativo salvato (`air_gate_aura_junction`) quando la giunzione non era più fra quelle offerte. La schermata QA ci arriva perché la sua variante cambia il cancello in fuoco lasciando le giunzioni dell'aria; nell'app succede con una giunzione salvata di un elemento non più scelto. Ora si legge «Aria: Giunzione aura». La giunzione salvata resta e la lista delle opzioni non cambia.

## File e comportamento

- `src/data/deities.ts`: 14 nomi in `DEITY_NAME_IT`.
- `src/data/i18n/feats.it.json`: «Warrick» → «Warrik» (D7).
- `PsychicArchetypeModal.tsx`, `PsychicModal.tsx`: «Psi Incantesimi» / «Incantesimi Psi» → «Trucchetti psi» (4 etichette) e, nella scheda «Talenti» dell'archetipo, due frasi dove l'inglese dice «psi cantrip» (inglese invariato). Erano italiano sbagliato, non viste dal browser. Cercati i residui in `src/components`, `src/utils`, `src/i18n/it.ts`, `src/data/*.ts` e `classFeatureDescriptionsIt`: resta solo «incantesimi psico unici» nella descrizione di «Conscious Spell Specialization» (`translations.ts:1119`), lasciata: è il testo di un talento e non ho controllato a cosa si riferisca.
- `docs/MAPPA-APP.md`: riga in 2.9 su `valueLabel` e i suoi tre lettori.
- `planChoiceTypes.ts`: campo `valueLabel` (nome di un valore salvato che non è più fra le opzioni).
- `kineticistPlanChoices.ts`: la riga della giunzione lo compila; una sola funzione per l'etichetta.
- `levelSections.ts`, `KineticistModal.tsx`, `PlanChoiceModal.tsx`: leggono `valueLabel` prima di ripiegare sull'identificativo.
- `scripts/qa/lingua-layout.mjs`: esclusione della riga «nome originale».
- `src/data/nomiInglesi.test.ts`: tetto `divinita` 407 → 395 (misurato). `Rivethun` e `Sangpotshi` restano contati perché il nome italiano è uguale all'inglese.
- `lotto2pNomi.dom.test.tsx`: nuovo.

## Chiavi: prima → dopo

| elenco | prima | dopo |
|---|---|---|
| `nomiInglesi.test.ts`, tetto `divinita` | 407 | 395 |
| `lingua-layout-noti.json` | non toccato | il coordinatore: attese risolte le 25 voci sopra e la voce `parola-spezzata` |

Elenchi noti sotto `src/audit`: nessuno toccato (T29 e T26 sono solo nell'elenco del browser). Fotografie riscritte: nessuna.

**Altri lettori controllati:** nome delle divinità: `toDeity` è l'unico punto che usa `DEITY_NAME_IT`, il personaggio salva l'id e non il nome. Etichetta delle scelte (`options.find(...).label`): `levelSections.ts`, `KineticistModal.tsx`, `PlanChoiceModal.tsx` aggiornati; `PlanChoiceSummary.tsx` non riceve le scelte del Cineticista (solo privilegi e talenti); `featChoiceDisplay.ts` legge scelte di talento.

## Comandi eseguiti

- `npm run generate:pf2e-data`: ok.
- 36 file di test delle aree toccate (grep su divinità, modali dello Psichico, scelte del Cineticista, modali delle scelte): 555 verdi e 1 rosso, nel file nuovo (al personaggio di prova mancava la Dedizione). Corretto il test: file nuovo 7 su 7.
- `nomiInglesi.test.ts` e `deities.test.ts` dopo il tetto nuovo: 22 su 22.
- eslint sui file toccati: 0 errori (avviso preesistente `capitalizeFirst` in `PsychicArchetypeModal.tsx`; `scripts/qa` è escluso da eslint, controllato con `node --check`).
- test:guardie: **verde** in 249 s (63 + 12 + 1 file; 3870 test verdi, 11 saltati).
- audit:effects: **verde** in 509 s (64 file; 693 test verdi, 5 saltati). Nessun file riscritto.
- check:delegato (senza `--audit`): **VERDE** (area, `tsc -b` 0 errori, eslint, parità i18n, fixture QA, 6 file di test cambiati).

Dopo il cambio di «Pierce Veil»: `lotto2jDettaglio` e `lotto2pNomi`, `glossarioVietati` e `monsterAbilityGlossary` 87 su 87; eslint 0 errori (stesso avviso preesistente `capitalizeFirst`, in `ThaumaturgeArchetypeModal.tsx`); `tsc -b` pulito. Guardie e audit non rilanciati.

## Checklist

| # | voce | esito |
|---|---|---|
| 1 | Test rosso prima del fix | sì (sotto; la prova su «Volontà Prodigiosa» è nata verde) |
| 2 | Stringhe in entrambe le lingue | sì: nessuna chiave nuova; l'inglese resta com'era |
| 3 | Nomi inglesi nell'interfaccia italiana | sì: è l'oggetto del lotto; restano le creature (T22) |
| 4 | Slug e `_id` | n.a.: nessun rilevatore di talenti o oggetti |
| 5 | Livello | n.a.: cambiano solo etichette |
| 6 | Righe inerti nel pannello situazionale | n.a.: pannello non toccato |
| 7 | Dati calcolati nell'inventario | n.a.: `valueLabel` non si salva |
| 8 | Desktop e mobile | sì: stessi componenti; schermate sotto |
| 9 | Doppia applicazione | n.a. |
| 10 | Il report dice quello che fa il codice | sì |
| 11 | Regola dal manuale | n.a.: nessuna regola di gioco |
| 12 | Advisor | sì, a lavoro committato; vedi «Advisor» |
| 13 | Estensione ad altri oggetti | sì: le altre etichette e frasi «psi cantrip» sono in «File e comportamento», coperte da `lotto2pNomi.dom.test.tsx` (la sezione di `PsychicModal` e il titolo, e le due frasi, dell'archetipo; «Trucchetti psi selezionati / disponibili» non hanno una prova) |
| 14 | Test di tutta l'area | sì (36 file) |
| 15 | Tutte le strade dello stesso dato | sì: i tre lettori dell'etichetta; testo del talento di Upion e Warrik |
| 16 | Collisioni e doppioni | sì: nessuna chiave o riga nuova; id univoci delle divinità coperti da `deities.test.ts` |

## Test visti rossi prima del fix

`src/components/desktop/lotto2pNomi.dom.test.tsx`:
- «i 14 nomi approvati arrivano al selettore delle divinità»
- «nessun pantheon, patto o filosofia resta senza nome italiano» (11 senza nome)
- «scheda di classe: la sezione si chiama «Trucchetti psi»»
- «archetipo: titolo, mente conscia e carte dicono «Trucchetti psi»» (il primo rosso era un errore del test; rifatto rosso rimettendo il vecchio titolo)
- «la riga del pianificatore dei livelli mostra il nome, non l'identificativo»
- «anche il modale del Cineticista mostra il nome»

Non è mai stata rossa «il suggerimento del tiro salvezza del Mago dice «Volontà Prodigiosa»»: la correzione è del lotto 2I.

L'esclusione in `lingua-layout.mjs` non ha un test: si vede solo con il browser.

## Da ricontrollare nel browser

- `divinita`, 1440 e 375: nomi italiani nell'elenco (attese risolte le 18 voci); controllare che «Fioriture della Selva che si Espande» e «Srikalis, Sritaming e Sribaril» stiano nella riga.
- `archetipo-psichico`, 1440 e 375: «Trucchetti psi» nel titolo e nelle carte (attese risolte 2 voci).
- `archetipo-taumaturgo`, 1440 e 375: frase italiana (attese risolte 2 voci).
- `evocazione-scheda`, 1440: suggerimento «Volontà Prodigiosa» (attesa risolta 1 voce).
- `sfoglia-talenti`, 1440: le 2 voci spariscono per la nuova esclusione.
- `impulsi-tiri-a-parte`, 1440: nella colonna dei livelli «Aria: Giunzione …» invece dell'identificativo; attesa risolta la voce `parola-spezzata` su `div.choice-value.has-value`. Il testo nuovo è in più parole: controllare che non nasca un'altra voce.
- Classe Psichico, scheda «Mente Conscia»: titolo «Trucchetti psi».

## Non verificato

- Nessuna schermata vista nel browser.
- «junction» altrove: il controllo della lingua non riconosce una parola inglese isolata; ho cercato solo nei testi di `it.ts` e dei file `*.it.json` e nella schermata dell'elenco.
- Altre scelte con un valore salvato non più offerto (non del Cineticista) ripiegano ancora sul valore grezzo se non è un talento.
- `tsc -b`, suite completa, `test:isolated`, build: al coordinatore (salvo quanto fa `check:delegato`).
- **Giunzione di un elemento non più scelto:** ora si legge come una scelta normale («Aria: Giunzione aura» sotto il cancello del fuoco) e non è segnata come superata. I suoi effetti restano applicati: `classFeatureChoices.ts` mette l'opzione di tiro per ogni `junctionIds` salvato, senza guardare gli elementi attuali. Era così anche prima; non corretto (non è del lotto).
- Dopo `check:delegato` è cambiato solo il testo di due frasi di `PsychicArchetypeModal.tsx`, con la loro prova (file nuovo rilanciato); guardie e audit non rilanciati.

## Decisioni richieste

Chiuse: l'esclusione della riga «nome originale» in `scripts/qa/lingua-layout.mjs` si tiene (risposta del coordinatore); «Pierce Veil» → «Trafiggere il Velo» (scelta dell'utente).

Aperta, non blocca: **giunzione fuori elemento**, segnarla come superata e non applicarne gli effetti è un fix del Cineticista, a parte.

## Advisor

Due consultazioni. La prima, prima di scrivere codice: «temporaneamente sovraccarico», nessun parere. La seconda, a lavoro committato: ha fatto aggiungere «Decisioni richieste», la ricerca dei residui di «Psi Incantesimi» (trovate e corrette due frasi), la nota sugli effetti della giunzione e la riga in `MAPPA-APP.md`.

## Candidato strumento

«Candidato strumento: una giunzione del Cineticista di un elemento non più scelto resta salvata e applicata → un controllo (o la riga «scelta superata» del piano) per le `junctionIds` fuori da `getKineticistElements`».

«Candidato strumento: un lotto corregge voci del browser ma l'elenco noto resta vecchio fino al giro del coordinatore, e il lotto dopo le ricontrolla a mano (qui 5 voci già chiuse da 2I e 2J) → nel report di ogni lotto un file di voci attese risolte che il lotto successivo legge».
