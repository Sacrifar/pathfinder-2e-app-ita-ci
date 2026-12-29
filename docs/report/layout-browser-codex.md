# Impaginazione nelle schermate del controllo browser

## Esito

Su `claude/codex-layout`, base `4e800460a`, risolte 63 delle 65 voci iniziali. Nessuna sovrapposizione, nessun taglio e nessun problema di lista o di tocco rimasto fra quelli segnalati. A 768 px il controllo resta rosso per due voci basse. In entrambi i casi ho mantenuto i 10 px dove gli 11 px aggiungevano una riga. Nessun commit.

## File e comportamento

| Bug e schermata | Causa e intervento | Altri lettori controllati |
|---|---|---|
| B1741 · archetipo-psichico | `desktop.css` affianca in flex titolo, grado e slot. Fino a 600 px `psychic-archetype-modal.css` li mette in colonna nella sola finestra dello Psichico. | Il Mago usa anche `.rank-label`, lasciata invariata. |
| B1742 · incantesimi-pulsanti | Il flex su una sola riga riduceva i pulsanti sotto la larghezza della parola più lunga. Spostato il ritorno a capo di `.spell-actions-row` da `mobile-character-sheet.css` alla base in `desktop.css`. | SpellsPanel, ArchetypeSpellEntry e BloodragerSpellBox. I pulsanti esterni a questa riga, per esempio quelli degli slot preparati, non cambiano. |
| B1743 · compagno-animale | Titolo e pulsanti forzati su una riga, con `.btn` senza ritorno a capo. In `class-companion.css`, caricato da PetsPanel, vanno a capo sia il gruppo sia il testo. | Anche famiglio, eidolon ed evocazioni. Nessun altro `.panel-header`. |
| B1744 · scheda-dettagli | Il ritratto fisso da 120 px lasciava il resto ai comandi, che potevano restringersi fino a zero. In `components.css` la sezione avatar da 768 px manda i comandi sotto il ritratto quando non restano 10 rem. | Solo BiographyPanel, anche con Rimuovi e campo URL. |
| B1745 · gm-editor | Il ritorno a capo era limitato a 640 px. In `gm-monsters.css` lo consente anche il layout a più colonne. | I due pulsanti di GMMonsterEditor per il primo danno secondario e per quelli successivi. |
| B1746 · selettore-armi-filtri | In `mobile-character-sheet.css` mancavano le armi fra i selettori con filtri aperti. Il tetto di filtri e dettaglio passa a 30 e 24 dvh, come negli altri selettori. | WeaponsPanel. Gli altri rami della regola sono FeatBrowser, SpellBrowserModal ed EquipmentBrowser. |
| B1747 · pg-classe-cleric | Solo `phone-sheet.css` dava 44 px alle icone attive. La dimensione passa a `mobile-character-sheet.css`, comune alle due schede. Icona centrata, padding verticale ridotto e margine del titolo azzerato solo con slot attivabili. In `desktop.css`, accanto alla regola del gruppo che non si restringe, il limite sul telefono evita che una fila di molti slot esca dalla testata. | RestrictedSlots e ArchetypeSpellEntry. PreparedSlotGroup e SpellsPanel usano anche le icone passive, escluse tramite il ruolo. |
| B1748 · selettore-talenti-filtri | Minimo della label `.filter-checkbox` passato da 36 a 44 px in `desktop.css` nel blocco telefono. | Solo FeatBrowser, entrambe le etichette con la loro casella. |
| B1749 · famiglio-abilita | Il controllo interno di FamiliarAbilitiesModal misurava solo nome e descrizione. Aggiunta la classe `.familiar-ability-option` sul controllo e il minimo a 44 px in `class-companion.css` sotto 768 px. | Solo PetsPanel carica la finestra. Restano separati i controlli delle scelte interne. |
| B1750 · arma-opzioni, armatura-opzioni | In `desktop.css` i tratti delle rune ridefinivano a 10 px la misura di `.trait-tag`. Portati a 11 px solo dentro `.weapon-options-modal .rune-traits`. | WeaponOptionsModal e ArmorOptionsModal. Gli altri cataloghi usano `.trait-tag` senza questo contenitore. |
| B1751 · archetipo-mutaforma, archetipo-pistolero, classe-gunslinger, archetipo-psichico, archetipo-spadaccino, archetipo-taumaturgo | Un elemento `small` dentro 0,75 em scendeva a 10 px. Corpo 11 sul figlio nei file `werecreature-`, `gunslinger-`, `psychic-`, `swashbuckler-` e `thaumaturge-archetype-modal.css`. | La carta della via è identica nella classe e nell'archetipo, il CSS del secondo si carica con la scheda. Gli altri selettori identificano animale e velocità, trucchetti, spavalderia e tipo di implemento. |
| B1752 · classe-exemplar, classe-wizard, punti-ferita, regole-varianti, addestramento-abilita | Etichette fisse da 10 a 11 px. Nei CSS delle finestre `exemplar-modal.css` (tolta una definizione duplicata) e `wizard-modal.css`, in `desktop.css` per PF e attributi e in `components.css` vicino a Chiudi per le varianti. Qui `VariantRulesPanel.tsx` ha dovuto cedere la dimensione in linea alla classe CSS. | Entrambe le viste delle icone dell'Esemplare, tesi del Mago, tre comandi di HPManageModal, sei livelli di VariantRulesPanel, SkillTrainingModal e SkillOverlapBonusModal. |
| B1753 · classe-monk, classe-witch, telefono-skills | Il minimo della scheda desktop non valeva sul telefono. In `monk-modal.css` e `witch-modal.css` corrette le sole etichette interessate. In `desktop.css` la competenza di CombatColumn parte da 11 px. | Le altre finestre mantengono le proprie `.stat-label`. CombatColumn è usata anche nella scheda desktop e nella classica. |
| B1754 · scheda-azioni e scheda-tattiche | In `desktop.css` la fonte delle carte passa da 10 a 11 px. | ActionsPanel serve entrambi i percorsi. Sul telefono la regola da 12 px resta prioritaria. |
| B1755 · equipaggiamento e monete | In `desktop.css` lo stato Indossato passa da 10 a 11 px. | GearPanel resta sullo schermo aprendo CurrencyEditor. La scheda telefono nasconde questa scritta. |
| B1756 · monete | In `desktop.css` da 10 a 11 px per `.convert-btn`. | CurrencyEditor, tre cambi in ciascun verso. |
| B1757 · incantesimi-pulsanti, pg-archetipo-psichico, pg-classe-oracle, pg-classe-psychic, pg-classe-sorcerer, pg-psichico-amp, pg-sapere-profondo, incantesimi-innati, pg-classe-investigator, pg-condividi-qr | H e Lancia ereditavano 10 px dall'intestazione. Portata la base di `.spell-row-header` in `desktop.css` a 11 px come le altre colonne. | SpellsPanel e InnateSpellsTab. Si usa la stessa griglia anche negli slot preparati, riservati e nei rituali. Intestazione nascosta sul telefono. |
| B1758 · sessione-pg-scheda | Numero da 10 a 11 px nella regola del distintivo in `sheet-initiative.css`. | SheetInitiativePanel nel pulsante di apertura. MobileInitiativePanel ha un'altra vista. |

Altri lettori controllati: indicati nella terza colonna. Le misure di base sono in `src/styles/`, salvo `src/components/mobile-nuova/phone-sheet.css`.

## Misure CSS

Letto `docs/CSS-MAPPA.md`, inclusa la lista «Prima di toccare un CSS». La tabella riporta campioni di `getBoundingClientRect()` nel giro mirato, arrotondati al pixel, nel formato larghezza×altezza dell'elemento / larghezza×altezza del contenitore. Una sola misura indica prima = dopo. Il trattino indica un dato assente, per esempio una finestra non aperta a quella larghezza o una colonna nascosta. Per B1750 il campione è il tratto singolo, per B1754 la prima carta di Medicina. A 1440 i gruppi B1741–B1745, B1747 e B1749 hanno mantenuto le misure di partenza. Le regole di B1746 e B1748 valgono solo sul telefono.

| Elemento | 1440 prima → dopo | 768 prima → dopo | 375 prima → dopo |
|---|---|---|---|
| B1741 · grado e numero | 67×149 / 426×196 | — | 39×149 / 319×196 → 287×48 / 319×282 |
| B1742 · Aggiungi incantesimo | 165×36 / 932×61 | 45×77 / 260×102 → 165×34 / 260×187 | 319×44 / 351×217 |
| Preparazione giornaliera | 182×36 / 932×61 | 47×77 / 260×102 → 182×34 / 260×187 | 319×44 / 351×217 |
| Profonda Sapienza | 177×36 / 932×61 | 46×77 / 260×102 → 177×34 / 260×187 | 319×44 / 351×217 |
| B1743 · Aggiungi famiglio o compagno | 236×36 / 932×36 | 156×36 / 260×40 → 236×36 / 260×64 | 268×44 / 351×93 |
| B1744 · Carica immagine | 130×36 / 754×36 | 82×36 / 82×36 → 130×36 / 218×36 | 349×44 / 349×44 |
| B1745 · aggiunta GM | 248×44 / 427×115 | 182×44 / 182×257 → 182×46 / 182×259 | 203×46 / 203×271 |
| B1746 · dettaglio armi | — | — | 375×412 / 375×558 → 375×195 / 375×558 |
| B1747 · singolo slot | 14×21 / 112×21 | — | 14×21 / 112×21 → 44×44 / 262×44 |
| Fila e testata (5/5) | 112×21 / 932×45 | — | 112×21 / 351×57 → 262×44 / 351×68 |
| B1748 · filtri | — | — | 335×36 / 375×272 → 335×44 / 375×288 |
| B1749 · Scurovisione | 424×43 / 450×69 | — | 262×43 / 288×69 → 262×44 / 288×70 |
| B1750 · tratto Magico | 52×23 / 403×23 → 55×25 / 403×25 | 52×23 / 199×23 → 55×25 / 199×25 | 52×23 / 245×23 → 55×25 / 245×25 |
| B1751 · animale | 88×14 / 394×18 → 96×15 / 394×19 | — | 88×14 / 287×18 → 96×15 / 287×19 |
| Impresa | 99×14 / 304×50 → 109×15 / 304×51 | — | 99×14 / 287×50 → 109×15 / 287×51 |
| Trucchetti | 68×14 / 394×18 → 75×15 / 394×19 | — | 68×14 / 287×18 → 75×15 / 287×19 |
| Spavalderia | 296×14 / 394×18 → 326×15 / 394×19 | — | 246×32 / 287×36 → 270×34 / 287×37 |
| Implemento | 62×14 / 394×18 → 68×15 / 394×19 | — | 62×14 / 287×18 → 68×15 / 287×19 |
| B1752 · Corpo | 46×19 / 360×30 → 49×21 / 360×30 | — | 46×19 / 253×30 → 49×21 / 253×30 |
| Tesi | 91×20 / 466×250 → 99×21 / 466×251 | — | 91×20 / 319×317 → 99×21 / 319×318 |
| PF temporanei | 82×15 / 458×37 → 90×17 / 458×37 | — | 82×15 / 341×51 → 90×17 / 341×51 |
| Variante | 60×19 / 552×19 → 64×21 / 552×21 | — | 60×19 / 187×42 → 64×21 / 187×43 |
| Addestramento DES | 17×14 / 160×54 → 19×15 / 159×55 | — | 17×14 / 343×54 → 19×15 / 343×55 |
| B1753 · Attacchi | 54×15 / 129×48 | — | 50×14 / 271×48 → 54×15 / 271×48 |
| Massimo | 60×16 / 79×36 | — | 55×15 / 75×36 → 60×17 / 80×36 |
| Competenza | 16×17 / 52×18 | 16×17 / 52×18 | 14×15 / 35×18 → 14×17 / 35×18 |
| B1754 · Medicina | 52×19 / 295×46 → 56×21 / 295×46 | 52×19 / 250×61 → 56×21 / 250×61 | — |
| Classe | 39×19 / 295×46 → 42×21 / 295×46 | 39×19 / 250×46 → 42×21 / 250×46 | — |
| B1755 · Indossato | 55×18 / 139×44 → 59×19 / 143×44 | 55×18 / 84×76 → 59×19 / 84×76 | — |
| B1756 · cambio | 289×24 / 876×24 → 289×25 / 876×25 | — | — |
| B1757 · H | 100×20 / 932×37 | 92×20 / 260×37 | — |
| Lancia | 172×20 / 932×37 | — | — |
| B1758 · iniziativa | 18×16 / 285×30 → 19×17 / 286×31 | — | — |

- A 375 px «Grado» passa da 29×24 a 48×24 e il valore da 11×48 a 18×48. Il controllo non rileva più i 18×13 px di lettere sovrapposte.
- La lista delle armi a 375 px passa da due a sette righe intere. La seconda voce selezionata resta visibile con il dettaglio aperto. Il controllo con `elementFromPoint` al 10%, 50% e 90% dell'altezza della voce trova sempre la riga o un suo figlio. I cinque slot del chierico guadagnano ciascuno un'area di 44×44 px, con 11 px in più sull'intera testata.
- Per la velocità del mutaforma il giro iniziale rilevava 10 px ma la prima misurazione dei rettangoli saltava le righe con icona iniziale. Dopo, «3 m terra» misura 58×15 px a 11 px, in 394×19 a 1440 e 287×19 a 375. La spavalderia di Lottare su telefono occupava già due righe. Le celle H e Lancia mantengono le dimensioni della griglia.

### Dove restano i 10 px

Ho limitato le due eccezioni alla fascia desktop stretta da 768 a 799 px. La misura di prova è 768 px. Il limite superiore è una stima del margine necessario, non verificata a ogni larghezza.

- B1750, `arma-opzioni`. Con 11 px i gruppi Vegetale/Magico/Legno, Extradimensionale/Magico e Nano/Magico/Saggorak passavano da 199×23 a 199×55. Ripristinati 199×23 per questi esempi. La regola riguarda i soli gruppi con più tratti delle armi (83 etichette su 134 nella prova). I tratti singoli e l'armatura restano a 11 px.
- B1754, `scheda-azioni`. La fonte Diplomazia a 11 px passava da 61×19 a 66×21. Lo spazio per il nome scendeva da 147 a 142 px e la carta con la durata «di solito 2 ore» cresceva da 250×61 a 250×81. Ripristinati 250×61, limitando la regola alle abilità con sottotitolo di durata (8 fonti su 28). Classe e abilità senza durata restano a 11 px.

## Comandi eseguiti

Il comando standard ha incontrato EPERM in `node_modules/.vite-temp`. Il controllo dei processi con CIM è stato negato, perciò ho usato `Get-Process`. L'ambiente non ha autorizzato l'esecuzione fuori dal sandbox. Ho usato il caricatore Vite `runner` e cache esterna nello scratchpad tramite un modulo temporaneo caricato con `NODE_OPTIONS`. Il modulo ha raccolto anche le misure del DOM durante il giro, senza modificare i controlli, gli script QA o l'elenco delle voci note.

```powershell
npm run qa:lingua-layout -- --solo archetipo-psichico,incantesimi-pulsanti,compagno-animale,scheda-dettagli,gm-editor,selettore-armi-filtri,pg-classe-cleric,selettore-talenti-filtri,famiglio-abilita,arma-opzioni,armatura-opzioni,archetipo-mutaforma,archetipo-pistolero,archetipo-spadaccino,archetipo-taumaturgo,classe-gunslinger,classe-exemplar,classe-wizard,punti-ferita,regole-varianti,addestramento-abilita,classe-monk,classe-witch,telefono-skills,scheda-azioni,scheda-tattiche,equipaggiamento,monete,pg-archetipo-psichico,pg-classe-oracle,pg-classe-psychic,pg-classe-sorcerer,pg-psichico-amp,pg-sapere-profondo,incantesimi-innati,pg-classe-investigator,pg-condividi-qr,sessione-pg-scheda --paralleli 1
```

- Prima, uscita 1 in 483 s. Tutte le 80 combinazioni aperte, 14 prove sintetiche su 14 e 65 voci nuove. L'anteprima serviva la build della base per tutto il giro.
- Dopo il primo intervento, uscita 0 in 445 s sulle stesse 80 combinazioni di 38 schermate. Nessuna voce automatica ma due ritorni a capo emersi dalle misure. Ogni giro ha usato una propria cartella `--out` nello scratchpad.
- Dopo le due eccezioni in CSS, `npm run qa:lingua-layout -- --solo arma-opzioni,scheda-azioni --paralleli 1` ha aperto 6 combinazioni su 6 in 79 s, prove sintetiche 14/14, uscita 1 per le sole due voci basse descritte sopra. Nessun errore a 1440 e 375. Il conteggio conclusivo combina questo giro con quello precedente per le schermate non interessate dalle eccezioni.

- Ultimo passaggio dopo la precisazione dei selettori dell'Esemplare, `npm run qa:lingua-layout -- --solo classe-exemplar --paralleli 1`. Uscita 0 in 59 s, quattro schede a 1440 e a 375 px. Confermati i 49×21 px dell'etichetta «Corpo».

Test mirati, un comando per volta, senza cache Vitest.

```powershell
node node_modules/vitest/vitest.mjs run --no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 src/styles/ src/components/desktop/classiCondiviseModali.test.ts src/utils/bugRegistryAreas.test.ts src/utils/remoteCssImport.test.ts src/components/desktop/selectionRow.dom.test.tsx /SpellsPanel. /SpellSlotIcons. /SpellRow. /ArchetypeSpellEntry. /RestrictedSlots. /EquipmentBrowser. /FeatBrowser. /WeaponsPanel. /PetsPanel. /BiographyPanel. /VariantRulesPanel. /HPManageModal. /FamiliarAbilitiesModal. /GearPanel. /ArmorOptionsModal. /WeaponOptionsModal. /SkillTrainingModal. /SkillOverlapBonusModal. /GMMonsterEditor. /ActionsPanel. /SheetInitiativePanel. /CurrencyEditor. /GunslingerModal. /GunslingerArchetypeModal. /PsychicArchetypeModal. /SwashbucklerArchetypeModal. /ThaumaturgeArchetypeModal. /WerecreatureArchetypeModal. /WizardModal. /ExemplarModal. /MonkModal. /WitchModal. /PhoneSheet. /CombatColumn. /BrowserFiltersToggle. /InnateSpellsTab. /MobileCharacterSheet.
node node_modules/vitest/vitest.mjs run --no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 src/styles/ src/components/desktop/classiCondiviseModali.test.ts src/utils/bugRegistryAreas.test.ts src/utils/remoteCssImport.test.ts src/components/desktop/selectionRow.dom.test.tsx /ExemplarModal. --silent
```

- Primo passaggio in 169 s, 114 file su 115 verdi e 1.245 prove su 1.246. La scansione `classiCondiviseModali.test.ts` confronta il numero esatto dei selettori esterni. Unificando due blocchi identici dell'Esemplare erano scesi da 76 a 75. Ho mantenuto un solo blocco di proprietà con due selettori specifici, uno per `.ikon-header` e uno per `.ikon-header-row`. Nessun cambio al test o alla soglia.
- Ripetizione dei test dell'Esemplare e delle scansioni dopo la correzione, 380/380 verdi in 44 file in 53 s.
- `git diff --check` verde.
- `npm run check:delegato -- --no-tsc --base 4e800460a --allow "<21 percorsi del diff, incluso questo report>"` senza audit. Modulo temporaneo nello scratchpad per limitare anche i figli Vitest a due processi e disabilitarne la cache. Area, residui, misure sui 16 CSS, sezioni, import, chiavi, dati e fixture QA verdi. ESLint senza errori né nuovi avvisi sui due TSX, due file di test vicini verdi. Nessuna prova del banco o dell'emulatore fra i file cambiati. Ultima riga del comando `ESITO: VERDE`.
- test:guardie: non eseguito. Nessuna PR, il brief esclude gli audit e limita le verifiche ai test e alle scansioni pertinenti.

## Test visti rossi prima del fix

Controlli di `qa:lingua-layout` sulla build iniziale, come nel [report di partenza](qa-browser-controlli.md). Una sovrapposizione e sei tagli di gravità alta, due voci medie (lista e slot), due basse di tocco e 54 di testo. Nessun test nuovo.

## Checklist

1. Sì, i controlli del browser erano rossi sulla base.
2. N.a., nessun testo nuovo. Giro in italiano.
3. Sì, nessuna nuova chiave o stringa grezza.
4. N.a., nessun identificatore di gioco.
5. N.a., nessun livello modificato.
6. N.a., nessuna voce situazionale.
7. N.a., nessun salvataggio.
8. Sì, misure delle schede desktop e telefono nel giro mirato.
9. N.a., nessun effetto applicato.
10. Sì, confronto delle misure e del diff, limiti indicati sotto.
11. N.a., nessuna regola di gioco.
12. Sì, confronto delle larghezze e dei ritorni a capo. Le due eccezioni sono descritte nelle misure.
13. N.a., nessuna estensione di una regola di gioco.
14. Sì, test dei componenti e scansioni pertinenti. Il conteggio dei selettori dell'Esemplare è tornato verde dopo aver distinto le due intestazioni.
15. Sì, controllati gli usi condivisi dei selettori nella tabella.
16. N.a., nessuna chiave React, traduzione o memorizzazione modificata.

## Da ricontrollare nel browser

Ripetere con Inter disponibile. Il comando sopra riproduce le seguenti ricette da `scripts/qa/lingua-layout-schermate.mjs`, comprese le varianti applicate dal catalogo. Confrontare 1440 e 375 px dove previste, oltre alla fascia tablet indicata.

- `archetipo-psichico`, Guerriero A con dedizione. Aprire Classe → Archetipo Psichico → Incantesimi. «Grado» e 0 devono essere distinti a 375 px.
- `incantesimi-pulsanti`, QFA-27 con la variante del catalogo. Aprire Incantesimi a 768 px e leggere «Aggiungi incantesimo», «Preparazione giornaliera» e «Profonda Sapienza» per intero.
- `C-ranger-compagno-custom.json` → Compagni a 768 px. Verificare «+ Aggiungi famiglio o compagno» completo.
- `A-guerriero-rune-incorporate-L5.json` → Dettagli a 768 px. Verificare «Carica immagine» completo sotto il ritratto.
- `gm-editor` → Mostri → Editor a 768 px. Scorrere ai due attacchi e controllare «Aggiungi danno secondario o effetto» fino a «effetto».
- Guerriero A → Armi → aggiunta → Filtri → seconda arma a 375 px. Il dettaglio deve lasciare interi la riga selezionata e almeno tre elementi in totale.
- `pg-classe-cleric` → Incantesimi a 375 px. Controllare le cinque aree separate da 44×44 e il contatore 5/5.
- Guerriero A → Piano → Talento di classe → Filtri → seconda voce a 375 px. Entrambe le label «Nascondi» devono essere alte almeno 44 px.
- `D-strega-famiglio-L5.json` → Compagni → Modifica a 375 px. Verificare almeno 44 px anche per Scurovisione.
- Per B1750–B1758 aprire le schermate omonime della tabella, scorrendo anche le linguette di classe e archetipo. Controllare 11 px senza nuove righe o tagli sugli elementi misurati, salvo i due casi a 768 px indicati sopra.

## Non verificato

La rete del sandbox ha bloccato Google Fonts. Le misure usano il carattere di riserva. Rispetto al report iniziale il selettore armi partiva da due righe intere con la seconda visibile, anziché una con la seconda coperta. Le abilità del famiglio alte 43 px erano sette anziché cinque. Nessuna modifica alle voci note.

Non eseguiti il giro completo, la suite, gli audit, la build completa, `tsc -b` o un giro separato in inglese. Le build temporanee sono quelle interne al QA mirato. Il confronto usa le misure del DOM e gli scatti prodotti per le segnalazioni di `qa:lingua-layout`. Nessun confronto separato pixel per pixel con `scatti.mjs`.

## Decisioni richieste

Nessuna.

## Candidato strumento

Per il selettore armi contare anche la visibilità della voce selezionata. Oggi il controllo conta le righe intere, che potrebbero essere tre diverse da quella scelta. Per il sandbox sarebbe utile un'opzione del comando QA che passi `configLoader: 'runner'` a Vite.
