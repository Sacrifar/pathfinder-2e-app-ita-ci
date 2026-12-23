# Scelte dei talenti e Hindering

## Esito

Cinque correzioni su `claude/codex-g3`, senza commit. Il registro scende da 34 a 27 voci, tolte le cinque `k6-*` e le due `k7-hindering-lamellar-*`.

## File e comportamento

- **Signature Synergy** (Secrets of Magic pp. 77–78). «Your summoner level is equal to your character level - 4.» La lista di UUID ignorava il livello. Il supplemento dichiara lo scarto e `featChoiceOptions` legge il livello del talento dai dati. Vale il posto come per Advanced Kata e Elemental Overlap. Ai posti 14, 16 e 20 ci sono rispettivamente 2, 3 e 4 opzioni. Nessun'altra lista con quel limite nei dati.
- **Through the Gate** (Rage of Elements p. 57). «Your options include impulse feats for your kinetic element». `featChoiceParsing` perdeva la negazione nell'OR e `featChoiceOptions` non risolveva i cancelli. Ora legge la Dedizione al livello del posto. Senza elemento rimangono i talenti senza impulso, fermi gli altri prerequisiti (Base Kinesis per Extended Kinesis). Solo questo filtro usa i due riferimenti. Restano invariati Natural Ambition, Cultural Adaptability, Ancestral Paragon ed Elemental Overlap. Traditional Resistances usa una regola diversa. Advanced Element Control ha una frase analoga ma manca il filtro nel supplemento, causa distinta.
- **Spell Trickster Dedication** (Grand Bazaar p. 122). «Choose up to two … You gain those feats, ignoring their level prerequisite.» Due controlli del livello escludevano tutti e sette i talenti. Il piano deroga solo al livello, incrocia gli incantesimi lanciabili di `prereqValidator` con `SPELL_MODIFICATIONS` (anche Mage Hand → Telekinetic Hand e Dancing Lights → Light). Le concessioni hanno già il livello del posto. Entrambe facoltative e distinte in entrambi gli ordini. «The two feats you gain from taking the dedication don't count toward this total.» Escluse dal conteggio in `archetypeDedication`. Nessun altro caso di questa deroga doppia.
- **Advanced Death Dealing** (Impossible Magic p. 89). «You gain one necromancer feat … half your character level.» Il filtro speciale cercava nell'archetipo. Ora usa il generatore degli altri Advanced con tratto necromancer, stesso flag e metà del posto arrotondata per difetto. Nessun altro Advanced con quel filtro.
- **Hindering** (Treasure Vault Remastered p. 8). «You take a –5 penalty to all your Speeds … separate from and in addition to the armor's Speed penalty». `armorPenalties` mantiene distinto il tratto, `recalcMovementSenses` lo applica una volta dopo le formule, minimo 5, anche alle velocità condizionali. Il test copre ogni armatura col tratto, Lamellar Breastplate, Bastion Plate, Highhelm Stronghold Plate, Bastion of the Inheritor e Immortal Bastion. Glue Bullet contiene solo la parola nel testo.

Altri lettori controllati: `featPlanChoicePreview`, `featPlanCache`, `featChoiceDisplay`, `grantOwnership`, `spellModifications`, `DesktopCharacterLayout` → `TopBar`, `MobileProfileStats` (anche nella nuova scheda), `PhoneVitals` (terra), `printSheet` → `PrintSheet`, `statBlock` (terra). Le scelte pregresse fuori filtro restano visibili e possono continuare a dare effetti. Nessuna riscrittura dei salvataggi.

## Test visti rossi prima del fix

- `grantedFeatChoiceLotA.test.ts` › Signature Synergy limits…, Through the Gate offers…, Spell Trickster checks…, allows B first…, neither slot…, grants do not unlock… . Il secondo giro ha scoperto il salvataggio doppio da una finestra già aperta e il conteggio delle concessioni.
- `advancedMulticlassFeats.test.ts` › Advanced Death Dealing offers… e the choice prompt is localized… . Aggiornate le vecchie aspettative su archetipo, quattro evoluzioni al 14° e prima scelta obbligatoria secondo le descrizioni.
- `recalcMovementSenses.test.ts` › Hindering stacks…, Hindering survives… e `TopBarSituationalSpeeds.test.tsx` › Hindering is a separate speed detail… .
- `PlanChoiceModal.test.tsx` › can clear… e `grantedFeatChoiceLotA.test.ts` › can return… e rejects duplicate… . Aggiunto «Svuota» per le concessioni facoltative già compilate. Ora svuotare A conserva B anche su schede con sole risposte posizionali. `featSelection` rifiuta anche un invio doppio simultaneo con slug e ID.

## Comandi eseguiti

- Vitest mirato, massimo due fork, 154 file in due gruppi (129 + 25). 5.910 superati (5.566 + 344), 32 saltati dagli `skipIf` esistenti di `qaFixtures.test.ts` su aumenti e PF.
- Un fork alla volta. Registro 170/170. Senza giro sui PG, offerta 10/10 e oggetti 29/29. Tolto anche il filtro dei rilievi noti nelle prove sintetiche K7. La prova K6 del catalogo, rossa con entrambe le caselle vuote dal 2° al 20° sul PG senza magie, prepara nel solo `offerta.cert.test.ts` un Mago con Telekinetic Hand per questa Dedizione. Intercetta la scelta della classe, lascia intatti offerta e confronti. Nessun cambiamento a `offerta.ts`.
- `CERT_PARTI=999`, `CERT_PARTE=2`, solo `rogue-03`. Oggetti 80 armature, 80 armi, 24 confronti ciascuno su nuoto e scalata. Offerta 40 posti, 17 sottocaselle. Entrambi senza scarti.
- `npx tsc -b` e `git diff --check` puliti. ESLint sui 24 file TS/TSX, zero errori e tre avvisi preesistenti (due `any` di Surki, Fast Refresh in DesktopCharacterLayout).

## Checklist

1. Sì, rossi elencati sopra.
2. Sì, riuso delle etichette EN/IT e di `feats.clear`.
3. Sì, «Ingombrante -1,5 m» e domanda del Necromante.
4. Sì, slug e ID anche nella stessa coppia.
5. Sì, livello del posto, discesa e risalita.
6. Non applicabile al pannello situazionale.
7. Sì, nessun valore derivato in inventario.
8. Sì, desktop e telefono leggono i valori comuni. Controllo visivo da fare.
9. Sì, il volo derivato perde 5 una volta sola.
10. Sì, conteggi dai test.
11. Sì, manuali e descrizioni sopra.
12. Sì, provati B prima di A, finestra aperta, risposte vecchie e rimozione.
13. Sì, cinque armature individuate dal tratto, tutte nel test.
14. Sì, test pertinenti e contratti richiesti.
15. Sì, lettori elencati sopra.
16. Sì, controllati doppioni e salvataggi.

## Da ricontrollare nel browser

A 1440 e 375 px, dalla scheda aperta in italiano.

- `H-guerriero-signature-synergy-L16.json`, piano del 14°, aprire l'evoluzione. Solo Forma Scavatrice e Stazza Massiccia.
- `Q30-mago-archetipi-incantesimi-L10.json`, piano del 2°, Dedizione del Truffatore Magico, scegliere Spinta Potente nella seconda casella. Riaprire e premere Svuota. La prima resta libera e la Dedizione rimane.
- `H-guerriero-signature-synergy-L16.json`, Equipaggiamento, aggiungere e indossare Corazza a Lamelle. Controllare «Ingombrante -1,5 m» in testata e sul telefono nel profilo. Togliendo la corazza la voce sparisce. La distanza stampata deve coincidere con quella della scheda.

## Non verificato

Nessun browser, suite completa, audit, giro intero, CI o test:guardie (escluso dal brief). Niente `check:delegato` perché lo script imposta tre fork. Verifiche mirate, tipi, lint e fixture eseguiti separatamente. Il banco ha provato i quattro talenti del catalogo, senza scansione completa. Add Element richiede Advanced Element Control, che richiede già Through the Gate. Nessuna estensione al secondo elemento successivo.

## Decisioni richieste

Nessuna. Per un eventuale seguito, verificare separatamente il filtro di Advanced Element Control.
