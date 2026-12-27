# Revisione #653: tratti dell'Inventore, fascinazioni del Necromante, riserva di ki (W)

Commit 9a05cd6a0 su `origin/claude/fix-inventore-necromante-ki` (base 52dbf14ec). La rimozione di «Canale Energetico» annunciata non è ancora nel commit: qui c'è solo il giudizio di regola (vedi in fondo).

**Esito: 0 alte, 0 medie, 1 bassa nel delta; 2 basse preesistenti, della stessa classe, fuori dal delta.**

## Cosa ho controllato

### B1 originale (tratti dell'Inventore): corretto
- `InventorModal.tsx:172`: `traitLabel` usa ora `localizeTrait(slug, language, t)`. `localizeTrait`, `language` e `t` sono già in scope (righe 22 e 97).
- Le `option` alle righe 428 e 447 chiamano `traitLabel(t)` dentro un `map` il cui parametro si chiama `t` e copre la funzione `t`. Non è un errore, perché `traitLabel` chiude sulla `t` esterna della riga 172. È però un nome fragile, e chi un giorno scrivesse `localizeTrait(t, language, t)` inline lo romperebbe. Non è un rilievo.
- Il test DOM verifica i nomi italiani di Semplicità Complessa (Demolizione, Versatile C/P/T) e Colpo Letale (Letale d8/d10/d12).

### B2 originale (Fascinazione Macabra): corretto, con una coda (B1 sotto)
- Le quattro fascinazioni sono privilegi di classe veri (`class-features/necromancer/blood|bone|flesh|spirit.json`), quindi le chiavi `Blood/Bone/Flesh/Spirit` in `classFeatureNamesIt` sono legittime, non nomi generici.
- I link senza etichetta `@UUID[Compendium.pf2e.classfeatures.Item.Blood]` di `classFeatureDescriptionsIt/necromancer.ts:14` passano da `pf2eAnnotationParser.ts:793` (`getClassFeatureNameIt(name) || name`) e ora si leggono Sangue/Ossa/Carne/Spirito, gli stessi nomi di `necromancerData.ts:29-32`.
- Collisioni controllate:
  - `localizeSourceName` mette `getClassFeatureNameIt` per primo, e l'indice dei nomi di `useRollAtomFormatter` (riga 60) ora contiene anche gli slug `blood/bone/flesh/spirit`. Un atomo nudo `spirit` passa prima da `knownTrait`, che dà «Spirito» come il tratto, quindi nessun conflitto. Il tipo di danno spirit (= «spirituale») ha una sua tabella e non passa di qui.
  - Nessun'altra entità di talenti, azioni o effetti si chiama esattamente così: grep di `"name": "(Blood|Bone|Flesh|Spirit)"` nelle cartelle feats, actions ed effetti, con risultati solo nel Necromante.

### B3 originale (ki): regola giusta, schede salvate al sicuro
- **Regola.** Player Core 2, righe 7419-7421 del .txt: «qi spells, which are a type of focus spell. It costs 1 Focus Point…», con «a focus pool of 1 Focus Point» e un massimo pari al numero di incantesimi di focalizzazione (al più 3).
  - Il Monaco Remaster non ha una riserva propria e non ha altre risorse giornaliere o per incontro. Raffica di Colpi è una volta per turno, le posizioni non hanno limiti d'uso.
  - Il pannello Risorse non deve quindi offrire niente al Monaco. `MonkModal.tsx:83-85` mostra già la Riserva di Focalizzazione condivisa (`spellcasting.focusPool`).
  - La vecchia formula «Punti Ki = livello» era sbagliata anche nelle regole precedenti al Remaster.
- **Schede salvate che hanno già caricato «Punti Ki».** «Carica risorse di classe» (`ResourcesPanel.tsx:36-60`) copia il modello in `customResources` come risorsa normale (id generato, nome, max, current, frequency), senza riferimenti al modello. Quindi:
  - la scheda si carica come prima; nessuna migrazione la tocca (grep di «Ki Points»/«Punti Ki» in `src`: solo commenti e il test nuovo);
  - la risorsa resta visibile nel pannello, si ricarica col riposo (`RestModal.tsx:138`) e il giocatore la può cancellare a mano. Non si perde niente e nessuno la legge per nome (a differenza delle Fiale Versatili, lette da `alchemistVials.ts:10`);
  - la scelta di non migrarla mi sembra giusta, perché cancellare in silenzio una risorsa che l'utente vede e usa sarebbe peggio. Al massimo si può dire nel changelog che la si può togliere.
  - Il campo legacy `character.monkKiPool` (`types/character.ts:1684`, `utils/monkKiPool.ts`) non è toccato: le schede che lo hanno lo tengono.
- **Le 8 chiavi tolte da `en.ts`/`it.ts`.** Grep sul branch di `monk.ki`, `monk.kiPoints`, `monk.kiPool`, `monk.maxKi`, `monk.currentKi`, `monk.kiDamage`, `monk.kiStrike` e `monk.refocusKi`: nessun lettore. La parità en/it resta, perché sono tolte in coppia. `classIdText.known.ts` perde la voce del Monaco, coerente col modello tolto.
- **Test nuovo `monkSenzaKi.test.ts`.** Copre il modello vuoto per il Monaco e l'assenza di «ki» nelle voci `monk.*`.

## Rilievi

### B1 (bassa): un secondo nome divergente per la stessa fascinazione in `featTranslations`
- **Dove.** `src/data/translations.ts:3209` ha `'Bone': { nameIt: 'Osso' }`, mentre `classFeatureNamesIt` (nuovo, riga 519) e `necromancerData.ts:30` dicono **Ossa**. Nello stesso blocco, alla riga 3215, `'Grim Fascination': { nameIt: 'Fascino Macabro' }`, mentre `classFeatureNamesIt` e il titolo del testo corretto dicono **Fascinazione Macabra** (questa parte è preesistente).
- **Effetto.** Prima del commit `getClassFeatureNameIt('Bone')` non esisteva e `localizeSourceName('Bone')` finiva su `getContentNameIt('feat', 'Bone')` = «Osso». Ora i percorsi che passano da `localizeSourceName` o `getClassFeatureNameIt` dicono «Ossa», ma chi chiama direttamente `getContentNameIt('feat', …)` legge ancora «Osso» / «Fascino Macabro». Nei componenti non ho trovato un percorso visibile che lo faccia oggi: è incoerenza di tabelle, non un testo sbagliato a schermo che ho visto.
- **Correzione proposta.** In `translations.ts`, `'Bone': { nameIt: 'Ossa' }` e `'Grim Fascination': { nameIt: 'Fascinazione Macabra' }`, così le due tabelle coincidono. Se esiste o si aggiunge un test di parità classFeatureNamesIt ↔ featTranslations, includervi le quattro fascinazioni.

### Fuori delta, preesistenti, stessa classe di Channel Energy (basse)
Stanno nello stesso file che W sta ripulendo; li segnalo perché il pannello li offre ancora con regole sbagliate.
- **P1, Stregone: «Punti Focalizzazione» con `Math.max(1, 3)`** (`classResourceTemplates.ts`, voce SORCERER).
  - Offre una risorsa fissa a 3 che duplica la vera Riserva di Focalizzazione (`spellcasting.focusPool`), calcolata dal ricalcolo. Per regola il massimo è il numero di incantesimi di focalizzazione, al più 3 (Player Core 2, righe 5603 e 7421, stesso testo per tutte le classi).
  - Uno Stregone di 1° ne avrebbe due contatori, uno da 1 e uno da 3.
  - Proposta: togliere la voce, come per il ki.
- **P2, Campione: «Reazione» `per-encounter` da 1.**
  - La reazione del Campione non è limitata per incontro: come ogni reazione si recupera all'inizio di ogni turno. Un contatore «1 per incontro» suggerisce una regola che non esiste.
  - Proposta: togliere la voce.
- Le **Fiale Versatili** dell'Alchimista (2 + mod. Int, giornaliere) sono giuste e vanno tenute, perché `alchemistVials.ts` le legge per nome.

### Canale Energetico (rimozione annunciata, non ancora nel commit)
- Il giudizio di regola è a favore della rimozione. «Channel Energy» non esiste in PF2e, né prima né dopo il Remaster: il Chierico ha Divine Font, cioè slot extra di heal/harm. L'app li gestisce già come slot (`RestrictedSlots.tsx`, `PreparedSlotGroup.tsx`, `ClericModal.tsx`).
- Anche la descrizione del modello («energia negativa per curare i vivi») è fuori regola.
- Le schede che l'hanno già caricata si comportano come per i Punti Ki: la copia resta in `customResources` e non si perde nulla.
- Quando arriva il delta controllerò:
  - la voce `EizrWvUPMS67Pahd` di `classIdText.known.ts`, da togliere insieme al modello;
  - il segnaposto `resources.namePlaceholder`: `en.ts:3459` «e.g., Channel Energy, Rage, etc.» e `it.ts:3464` «es. Canale Energetico, Furia, ecc.». Cita come esempi due cose che non sono risorse (Ira non ha limite, vedi il commento nel file dei modelli). Va cambiato insieme alla rimozione, per esempio con «es. Bacchetta, Pergamena, ecc.» o un nome di oggetto con usi giornalieri.

## Comandi eseguiti
- `git show --stat 9a05cd6a0` e `git diff 52dbf14ec origin/claude/fix-inventore-necromante-ki -- src`.
- `git show` di `classResourceTemplates.ts`, `ResourcesPanel.tsx`, `useRollAtomFormatter.ts`, `necromancerData.ts`, `classFeatureDescriptionsIt/necromancer.ts`, `MonkModal.tsx` e `InventorModal.tsx`.
- `git grep` di «Ki Points», «Punti Ki», delle chiavi `monk.*ki*`, di `customResources`, `getClassFeatureNameIt`/`classFeatureNamesIt`, «Osso», «Fascino Macabro» e «Divine Font».
- Grep mirato dei nomi Blood/Bone/Flesh/Spirit in class-features, feats, actions ed effetti.
- Manuale: Player Core 2 (.txt), righe 5575-5603 e 7402-7421.
- Nessun test lanciato (sola lettura).

## Da ricontrollare nel browser (italiano)
1. Inventore di 12° con Innovazione Arma, Semplicità Complessa e Colpo Letale: le tendine mostrano «Demolizione», «Versatile C/P/T» e «Letale d8/d10/d12».
2. Necromante: il testo di Fascinazione Macabra elenca Sangue, Ossa, Carne e Spirito, e i link aprono il privilegio giusto.
3. Monaco nuovo: nel pannello Risorse non c'è il tasto «Carica risorse di classe»; la scheda del Monaco mostra i Punti Focalizzazione.
4. Monaco salvato prima del fix con «Punti Ki» già caricati: la scheda si apre, la risorsa è ancora lì, si cancella dal pannello e il riposo non dà errori.

---

# Delta 9a05cd6a0 → aae752f5b → 8958ff695

**Esito: 0 alte, 0 medie, 0 basse. B1, P1 e P2 risolte; Canale Energetico tolto correttamente.**

## Verifiche
- **B1.** In `translations.ts`, `featTranslations` ha ora `'Bone' = 'Ossa'` e `'Grim Fascination' = 'Fascinazione Macabra'`. Il test `necromancerFascinazioniIt.test.ts` controlla, per le quattro fascinazioni più Grim Fascination, che `featTranslations[name].nameIt === getClassFeatureNameIt(name)`: un ritorno alla divergenza diventa rosso.
- **Canale Energetico, P1 e P2.** In `classResourceTemplates.ts` restano solo le Fiale Versatili dell'Alchimista; i commenti dicono perché Chierico, Campione e Stregone non hanno modelli.
  - Le regole sono quelle già verificate: Divine Font come slot, reazioni che tornano ogni turno, riserva di focalizzazione pari al numero di incantesimi di focalizzazione e al più 3 (Player Core 2, righe 5603 e 7421).
  - Non ci sono lettori per nome delle risorse tolte. Il `git grep` di «Focus Points», «Punti Focalizzazione», «Reazione», «Reaction», «Channel Energy» e «Canale Energetico» fuori dai test trova solo i costi d'azione `reaction` e le schede del Campione, che non leggono `customResources`. L'unico lettore per nome resta `alchemistVials.ts` (Fiale Versatili), e quel modello è rimasto.
- **`classIdText.known.ts`.** Sono tolte le tre voci rimaste (Chierico, Campione, Stregone). È obbligatorio: l'audit (`classIdText.audit.test.ts:86`) fallisce sulle righe note senza più un caso. Resta solo l'Alchimista, che ha ancora il modello.
- **Segnaposto.** «es. Bacchetta, Fiale Versatili, ecc.» / «e.g., Wand, Versatile Vials, etc.», con parità en/it. Sono due esempi di risorse vere con usi limitati, e «Fiale Versatili» combacia col nome che `alchemistVials.ts` riconosce.
- **Schede salvate.** Il test DOM nuovo (`ResourcesPanel.risorseRitirate.dom.test.tsx`) fa passare una scheda per JSON, `migrateCharacter` e `recalculateCharacter`, con ciascuna delle quattro risorse ritirate. Verifica che:
  - la risorsa resti identica;
  - il pannello mostri nome e «1 / 3»;
  - si possa eliminare.

  Controlla anche che il tasto «Carica risorse di classe» sparisca per le quattro classi e resti per l'Alchimista: il caso positivo fa da controprova al test negativo.

## Note, non rilievi
- Uno Stregone salvato che aveva caricato «Punti Focalizzazione» (fissi a 3) li tiene accanto alla Riserva di Focalizzazione vera: due contatori finché il giocatore non cancella il vecchio. Lo stesso vale per la «Reazione» del Campione. È la scelta concordata (nessuna migrazione che cancelli dati dell'utente), e il test lo fissa. Se si vuole, basta una riga nel changelog.

## Comandi eseguiti (delta)
- `git log` e `git diff 9a05cd6a0 8958ff695 -- src`.
- `git grep` a 8958ff695 dei nomi delle risorse tolte, di `alchemistVials.ts` e di `KNOWN_CLASS_ID_TEXT_GAPS`.
- Nessun test lanciato (sola lettura).

## Da ricontrollare nel browser (delta, italiano)
5. Chierico, Campione e Stregone nuovi: il pannello Risorse non ha «Carica risorse di classe»; l'Alchimista sì e carica solo «Fiale Versatili».
6. «Aggiungi risorsa personalizzata»: il campo Nome mostra «es. Bacchetta, Fiale Versatili, ecc.».
7. Uno Stregone salvato con «Punti Focalizzazione» già caricati si apre, mostra la vecchia risorsa accanto alla Riserva di Focalizzazione, e la si cancella dal pannello.
