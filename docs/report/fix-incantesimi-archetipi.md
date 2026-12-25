# Incantesimi di focalizzazione dati dagli archetipi

Coordinatore: `local_e3ea4b1e-069b-44fb-88bc-5516cb20e34d`. Brief: F1, F2, F3 della revisione della #676, più gli altri talenti di archetipo con lo stesso buco.

## Esito

Fatto, comprese le correzioni della revisione (sezione «Dopo la revisione»). Branch `claude/fix-incantesimi-archetipi` da `origin/lavoro/migliorie-6`, allineato alla base dopo l'unione di #676 e #679 (`0561cddd3`): il diff contiene solo questo lavoro. Nell'ultimo merge un conflitto in `archetypeSpellFeats.ts` sulla riga dei malefici della Strega (tenuta la forma `archetype: 'witch'`).

Commit propri: `e47a36bf2` (F1, F2 e archetipi multiclasse), `c160b230f` (F3), `ddf48d60d` (altri talenti), più «niente secondo incantesimo se la classe lo ha già», `072da2dd4` (F-a), `91213bed0` (merge della nuova punta della #679) e l'ultimo commit (fonte della classe per Campione e Oracolo, scheda IA4).

## File e comportamento

- `archetypeSpellFeats.ts`: i talenti di classe presi con un archetipo multiclasse danno incantesimo e Punto a chi non è della classe (`classFeatSpell`): legame (Evocatore), Order Magic, conflux (Magus), tomba e Thrall Charger (Necromante), stirpe e rivelazione avanzate e maggiori, Advanced School Spell. `ArchetypeFocusGrant.archetype` e `getArchetypeCasting` danno alla fonte tradizione e caratteristica dell'archetipo. Dodici talenti fissi e tre a scelta di altri archetipi (tabella sotto). Lo stesso incantesimo da due talenti vale un Punto.
- `druidOrderSystem.ts`, `druidGaps.ts`: l'ordine della Dedizione del Druido conta per Advanced Elemental Spell e Order Explorer; Order Explorer concede il talento d'ordine anche all'archetipo.
- `sorcererBloodlineSpells.ts`: `getBloodlineFocusSpellId` per i gradi avanzato e maggiore.
- `spellSources.ts`: fonte `focus-feat:archetype:<slug>` (prima solo la Strega).
- `spellListData.ts`, `printSpellPage.ts` (F3): è un trucchetto solo chi ha il tratto `cantrip`; «composition» da solo non basta (scheda e stampa).
- `SpellRow.tsx`: «Lancia» su un trucchetto di focalizzazione non spende più 1 Punto e non si disabilita a Riserva vuota (difetto preesistente).
- `devotionSpellSources.ts`: la Dedizione Wildspell dà il Punto di Spellsurge (prima nessuno).
- `archetypeSpellPicks.ts`: scelta dell'incantesimo per Night's Glow, Night's Shine, Special Sentinel Technique.
- `archetypeSpellFeats.ts` (`getClassFocusSpellIds`) e `recalcSpells.ts`: se la classe (prima o seconda) ha già quell'incantesimo (dominio del Chierico, ordine del Druido, stirpe o mistero), il talento d'archetipo non ne dà un secondo né un secondo Punto; la copia resta quella della classe anche quando arriva dopo il talento (prima il ricalcolo la toglieva).
- `qaFixturesArchetipiFocus.ts` e `scripts/qa/fixtures/IA1-IA3`: schede per il QA.
- `featLevelReaders.audit.test.ts`: conteggio dei lettori aggiornato (`archetypeSpellFeats` 6→7, `druidOrderSystem` 2→3); le due letture nuove filtrano per livello.
- `docs/MAPPA-APP.md`: riga della Riserva di Focalizzazione.
- Nessun `.css` toccato e nessuna stringa nuova in `en.ts`/`it.ts` per questo lavoro.

### Estensione ad altri talenti (una riga per talento)

Test: `src/utils/archetypeFeatFocusSpells.test.ts` (slug e `_id`).

| Talento | Incantesimo | Frase della description | Numeri |
|---|---|---|---|
| Heal Animal | Heal Animal | «Increase the number of Focus Points in your focus pool by 1.» | primeva, Carisma (Dedizione) |
| Wings of the Dragon | Dragon Wings | «a focus pool of 1 Focus Point. If you already have a focus pool, increase your number of Focus Points by 1.» | arcana e Carisma (Dedizione); per uno Stregone quelli della stirpe |
| Positive Luminance | Vital Luminance | «This feat grants a focus pool of 1 Focus Point» | quelli di classe; senza, divina e Carisma (come la Dedizione) |
| Disciple of Shade | Inscrutable Mask | «Increase the number of Focus Points in your focus pool by 1.» | come sopra |
| Unending Emptiness | Darklight | «Increase the number of Focus Points in your focus pool by 1.» | come sopra |
| Manifold Conduit | Entreat the Many | «You gain the Entreat the Many focus spell.» | divina, Saggezza (Dedizione) |
| Dance of the Guiding Lights | Zenith Star | «If you don't have one, you gain a focus pool of 1 Focus Point» | primeva, Carisma |
| Figure of the Burning Star | Asterism | «You learn the Asterism domain spell» | primeva, Carisma |
| Mana Detonation | Arcane Explosion | «You gain the Arcane Explosion focus spell.» | quelli di classe; senza, arcana e Intelligenza (come Spellsurge) |
| Wildspell Dedication | Spellsurge | «You gain the Spellsurge focus spell.» | già presente, mancava il Punto |
| Crystal Ward Spells | Electrified Crystal Ward | «you start with a focus pool of 1 Focus Point» | arcana, Intelligenza |
| Rites of Liberation | Unimpeded Stride, Word of Freedom | «granting you a focus pool of 2 Focus Points or expanding that pool» | tradizione non scritta: nessuna fonte propria |
| Thrall Charger | Thrall Charge (trucchetto) | «You gain the Thrall Charge grave cantrip» | nessun Punto; numeri del Necromante d'archetipo |
| Night's Glow | Moonbeam o Zenith Star | «your choice of the Moonbeam or Zenith Star domain spell», due volte | occulta, Intelligenza |
| Night's Shine | Asterism o Touch of the Moon | «your choice of the Asterism or Touch of the Moon domain spell», due volte | occulta, Intelligenza |
| Special Sentinel Technique | Luminous Stardust Healing o Shining Starlight Attack | «either the Luminous Stardust Healing or Shining Starlight Attack focus spell», due volte | arcana, Carisma |

I talenti multiclasse sono coperti uno a uno da `src/utils/archetypeClassFeatSpells.test.ts`.

## Regola

- Player Core p. 298: la Riserva di Focalizzazione è pari al numero di incantesimi di focalizzazione, al massimo 3.
- Impossible Magic p. 91 (Dedizione dell'Evocatore, Basic e Advanced Synergy): i talenti da Evocatore presi così danno il loro incantesimo di legame; i trucchetti di legame non costano né danno Punti.
- War of Immortals (Wildspell): Spellsurge e Arcane Explosion sono incantesimi di focalizzazione (intestazione «FOCUS 6» e «FOCUS 9»).

## Decisioni prese (da confermare se non piacciono)

1. Order Spell, Arcane School Spell, Basic Bloodline Spell, First Revelation e Hybrid Study Spell usano tradizione e caratteristica dell'archetipo anche accanto a una classe incantatrice: cambiano numeri visibili.
2. Superata dalla 3: la regola vale per tutte le voci.
3. Ogni incantesimo di focalizzazione dà un Punto (Player Core p. 298), anche dove il testo dice solo «if you don't have one» o non dice nulla.
4. L'ordine scelto con la Dedizione vale come ordine del personaggio per prerequisiti e appartenenze del Druido.
5. Rites of Liberation non scrive una tradizione: nessuna inventata.
6. La Dedizione Wildspell passa a `grantsFocusPoint: true`: il testo dice «You gain the Spellsurge focus spell» e Player Core p. 298 dà 1 Punto per incantesimo.
7. Ali del Drago è arcana (la Dedizione addestra nella CD arcana) anche per Chierico o Druido; solo lo Stregone usa i numeri della propria stirpe.

## Dopo la revisione (docs/report/revisione-680.md)

- **B1:** spazio rimesso nell'import di `spellSources.ts`.
- **F-a:** le voci `ifNone` ora sono `add`. Resta `ifNone` solo Psi Development, che dà una Riserva senza un incantesimo nuovo («gain a focus pool … to amp your psi cantrips»). Stesso difetto in Holy Flower, Archdiabolic Usurpation e Claim Cardinal Domains (erano `none`): corretti anche quelli. Tolta la logica `growing`, ormai inutile.
- **F-b:** il Punto non raddoppiava (Dominio della Divinità e Acume del Dominio passano dallo stesso conteggio per incantesimo), ma il talento d'archetipo cambiava i numeri dell'incantesimo della classe (Campione: da divino a primevo; Oracolo: da divino su Carisma a occulto su Intelligenza). Ora vince la fonte della classe (`CLASS_DOMAIN_FEATS`).
- Cinque test vecchi scrivevano la regola sbagliata e sono riscritti su p. 298: «'ifNone' feats give a point only without another pool» (`archetypeSpellFeats.test.ts`), secondo Holy Bloom e Holy Flower senza Punto (`seguitiR2.test.ts`, ora 2), Wyldsinger più Primal Guardian e Immortal Lightness con una Riserva già presente (`archetypeSpellPicks.test.ts`).

| Talento | Frase della description | Prima → ora accanto a un altro incantesimo |
|---|---|---|
| Arcane School Spell, Basic Bloodline Spell | «If you don't already have one, you … gain a focus pool of 1» | 1 → 2 Punti |
| First Revelation, Red Mantis School Spell, Hybrid Study Spell, Shadow Magic, Necrotic Bomber, Mantis Form, Transcribe Moment, Achaekek's Grip, Wyldsinger, Holy Bloom | «If you don't (already) have one, you gain a focus pool of 1» | 1 → 2 |
| Spirit of the Beast, Magic Warrior Aspect, Magic Warrior Transformation, Pin the Spears in the Lamb, Glimpse the Netherworld, Shielding Formation, Vindicator's Judgment, Primal Guardian | «You gain/learn the … focus spell» | 1 → 2 |
| Chronomancer's Secrets, Immortal Lightness | «You gain … focus spell / domain spell as a focus spell» | 1 → 2 |
| Waking Dream | «You gain a pool of Focus Points with 1 Focus Point» | 1 → 2 |
| Seeker of Truths | «You gain the cleric's Domain Initiate feat» | 1 → 2 |
| Holy Flower, Archdiabolic Usurpation | «You gain (the/an) advanced domain spell» | 1 → 2 |
| Claim Cardinal Domains | «You learn the advanced domain spell for any domain that you have claimed» | 1 → quanti gli incantesimi, al massimo 3 |

Test: `archetypeFeatFocusSpells.test.ts`, uno per talento.

Poi merge della nuova punta della #679 (`732f6f479`). Un conflitto in `archetypeSpellFeats.ts`: tenute le voci di entrambi i rami; tenuto un solo filtro per il Chierico (`getClassFocusSpellIds` comprende quello della #679); tolto il ramo che ridava il Punto alle voci `none` sullo stesso incantesimo di Dominio Avanzato, perché nessuna è più `none`. Seeker of Truths, segnalato dal coordinatore, è `add`: sesto test vecchio riscritto (`domainInitiateGrants.test.ts`, due copie: 2 Punti).

## Comandi eseguiti (con risultato)

- Vitest (`maxForks=2`) sui 147 file di test che leggono incantesimi di focalizzazione, registri e moduli toccati (dopo le correzioni della revisione): 146 verdi e 2 test vecchi rossi, riscritti e rilanciati verdi.
- `npm run check:delegato -- --base origin/lavoro/migliorie-6` (senza `--audit`): verde (tsc -b, eslint, i18n, fixture QA, test dei file cambiati).
- test:guardie (col via del coordinatore, audit compreso): tutto verde in 504 s sulla punta 157463487, prima di F-a e dei merge. Rilanciato col secondo via sulla punta `d90462aa5`: tutto verde in 462 s (principale 89 file e 4954 test, 30 saltati; audit 12 file e 160 test; isolati 3 file e 14 test). Dopo quella punta cambia solo questo report.
- Dopo il merge: 154 file di test dell'area, 6253 verdi (30 saltati). Dopo l'ultima correzione: i 5 file di focalizzazione e domini (140 verdi) e `qaFixtures.test.ts`.
- Sulla punta finale, dopo il merge della base `0561cddd3`: 154 file di test dell'area, 6264 verdi (30 saltati); `check:delegato` verde (tsc -b, eslint, fixture QA, 14 file di test).
- Audit che leggono la Riserva o gli incantesimi di focalizzazione (`archetype-testmatrix`, `archetype`, `class`, `sweep`, `ordineRicalcolo`, `k16ConcessioniPossessori`), dopo F-a e il merge: 6 file, 26 test verdi.
- Audit degli effetti, suite completa e build: non lanciati (spettano alla CI o al coordinatore).

## Test visti rossi prima del fix

- `src/utils/archetypeClassFeatSpells.test.ts`: 18 su 22 rossi prima del fix (incantesimo mancante, Riserva a 0 o a 1), 22 verdi dopo.
- `src/components/desktop/FocusCompositions.dom.test.tsx`: 4 su 4 rossi (Controesibizione fra i trucchetti, trucchetto che spende il Punto).
- `src/utils/archetypeFeatFocusSpells.test.ts`: 27 su 28 rossi; il ventottesimo (numeri del Mago per Positive Luminance) passava a vuoto ed è stato stretto aggiungendo l'attesa sull'incantesimo.

- Stesso file, «Niente doppi con la classe»: 4 rossi (Riserva 3 invece di 2 e 2 invece di 1, Ali del Drago divina), poi 2 rossi (la copia della classe tolta dal ricalcolo); 35 verdi dopo.
- Stesso file, F-a: 27 rossi (1 Punto invece di 2 o 3), 64 verdi dopo. I due test di F-b passavano sul conteggio; aggiunta l'attesa sui numeri, sono diventati rossi tutti e due (primevo e occulto invece di divino), verdi dopo.

## Checklist

1. Test rosso prima del fix: sì (sezione sopra).
2. Stringhe in entrambe le lingue: non applicabile, nessuna stringa nuova; schermate provate in italiano e inglese.
3. Nomi inglesi nell'interfaccia italiana: sì, nomi italiani e metri nelle schermate provate.
4. Slug e `_id`: sì, i due file di test dei talenti provano entrambi.
5. Livello: sì, sotto la soglia l'incantesimo non c'è e risalendo torna; niente cancellazioni.
6. Righe inerti nel pannello situazionale: non applicabile.
7. Dati calcolati nell'inventario: non applicabile; `archetypeFocusSpells` è ricostruito a ogni ricalcolo.
8. Desktop e mobile: sì, provato a 1440 e 375.
9. Doppia applicazione: sì. Moduli dedicati: domini, stirpi/misteri, Order Magic e legami in `focusCalculator`, qi, `witchSpells`, riserve di Magus e Necromante. Test di non raddoppio per Evocatore, Druido, Stregone draconico, Chierico, Campione e Oracolo di classe.
10. Il report dice quello che fa il codice: sì; ciò che manca è in «Non verificato».
11. Regola dal manuale: sì (sezione «Regola» e tabella).
12. Advisor: sì.
13. Estensione ad altri oggetti: sì, una riga per talento nella tabella.
14. Test di tutta l'area: sì (sezione «Comandi eseguiti»).
15. Tutte le strade dello stesso dato: sì. Lettori seguiti: `recalcSpells`, `focusCalculator`, `spellSources` (intestazione della scheda), `splitFocusSpells` (scheda), `SpellRow` («Lancia»), `printSpellPage`.
16. Collisioni e doppioni: sì; un incantesimo da due vie è elencato una volta e vale un Punto, fonte `focus-feat:archetype:<slug>`; per Campione e Oracolo vale la fonte del talento di classe.

## Da ricontrollare nel browser

Provate da me su un server di sviluppo senza accesso, a 1440 e 375, in italiano e in inglese (IA1 e IA2 in entrambe le lingue; IA3 italiano a 1440, inglese a 375). Console senza errori.

1. **IA1-guerriero-bardo-controesibizione-L8.** Linguetta Incantesimi → Incantesimi di focalizzazione. Atteso: «Inno Coraggioso» sotto «Trucchetti di focalizzazione», «Controesibizione» sotto «Incantesimi di focalizzazione»; 1 Punto; «Occulto, Car +2, attacco +12, CD 22».
2. **IA1.** «Lancia» su Inno Coraggioso: il Punto resta. «Lancia» su Controesibizione: va a 0 e il pulsante si spegne («Nessun Punto Focalizzazione disponibile»); «Lancia» di Inno Coraggioso resta acceso.
3. **IA2-guerriero-evocatore-druido-L10.** Stessa linguetta. Atteso: 3 Punti; «Cornucopia», «Prolungare il Potenziamento», «Ondata della Tempesta»; «Primordiale, Sag +3, +15, CD 25» e «Divino, Car +3, +15, CD 25».
4. **IA3-guerriero-skysage-L8.** Piano, livello 6, riga «Bagliore Notturno — incantesimo di focalizzazione»: scegliere «Raggio di Luna». Atteso: linguetta Incantesimi → Incantesimi di focalizzazione con «Raggio di Luna», 36 m, 5d6, 1 Punto, «Occulto, Int +3, +13, CD 23».
5. **IA1, stampa.** Dalla scheda, Stampa → pagina incantesimi: Controesibizione fra gli incantesimi di focalizzazione e non fra i trucchetti (coperto da test, non provato nel browser).
6. **IA4-guerriero-mago-domatore-L10** (provata a 1440 in italiano). Linguetta Incantesimi → Incantesimi di focalizzazione. Atteso: 2 Punti; «Dardo di Forza» (9 m, 3d4+3) e «Guarigione Animale» (5d8); «Arcano, Int +4, +16, CD 26» e «Primordiale, Car +0, +12, CD 22».

## Non verificato

- Stampa nel browser (riga 5).
- Rites of Liberation senza altra magia: l'incantesimo non ha una tradizione propria.
- Widespread Fascination (chiede una scelta che l'archetipo non ha) e Parallel Breakthrough (trucchetto psichico): non toccati.

## Lezione nuova / Candidato hook / Candidato strumento

- Candidato strumento: talenti che dicono «You gain the X focus spell» senza voce in nessun registro → un test che scandisce le description dei talenti d'archetipo e confronta con `ARCHETYPE_SPELL_FEATS`, `DEVOTION_SPELL_SOURCES` e `classFeatSpell`, con lista chiusa dei falsi positivi.

## Advisor

Tre consultazioni. La prima ha allargato il lavoro agli archetipi con incantesimo fisso e al pulsante «Lancia» (F3). La seconda ha trovato il doppio con la classe e i numeri di Ali del Drago su un non Stregone. La terza ha chiesto di controllare i numeri di Campione e Oracolo (erano sbagliati), la scheda IA4 e gli audit dopo il merge.
