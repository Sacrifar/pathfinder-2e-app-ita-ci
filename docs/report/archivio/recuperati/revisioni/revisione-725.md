# Revisione #725: tratti delle cavalcature e coerenza dei testi (claude/fix-tratti-cavalcature, punta e8385f419)

## Ricontrollo dei commit 82898660e e 993587286 (punta 993587286)

**Esito: 0 alte, 0 medie, 0 basse. Approvabile.** `merge-tree` con `origin/lavoro/migliorie-6` è pulito (75c2bf6ca). B1 (corvi) è chiuso da 270136160: in `n2a-03` non c'è più «imperiale».

- **82898660e, stampa della debolezza.** La pagina dei compagni prende `stats.weaknesses` dallo stesso `calculateCompanionStats` della carta e lo scrive con `localizeDefenseType` («Empio 5» / «Unholy 5»).
  - È una riga a sé, sotto «Tratti», con l'etichetta `print.weaknesses` che esiste in IT e EN («Debolezze» / «Weaknesses») ed è già usata per le evocazioni.
  - Senza debolezze `line()` non scrive la riga (monitor, nessun auspicio).
  - Lo spazio della riga entra nel calcolo dell'altezza della carta, che conta tutte le `lines`.
  - Il test copre celestiale, immondo, monitor e le due lingue.
- **993587286, destriero del Campione.** Il test controlla che la stampa del destriero, carta di classe, abbia la stessa debolezza della carta.
  - La fixture AR4 non ha ancora il «Tratto dei servitori», quindi nessuna riga.
  - Con celestiale: Empio 5, sia nei calcoli sia nella stampa.
  - Le ricette 4 e 12 ora dicono di scegliere prima il tratto, ed è giusto, perché la debolezza dipende dal tratto scelto.

Non ho lanciato test. `tsc -b` non è stato rilanciato dopo l'unione della base, come dice il report di U.

---

**Esito: 0 alte, 0 medie, 1 bassa. Da correggere prima dell'unione.**

Revisione in sola lettura:
- il diff rispetto alla base 9a95eb716;
- la description JSON di Auspicious Mount;
- il Player Core (compagni animali);
- tre script sullo scratchpad:
  - contesti delle 187 «Velocità» rese maiuscole;
  - frasi IT nuove delle descrizioni delle creature, confrontate con quelle delle voci che hanno la stessa frase inglese;
  - frasi inglesi con più di una resa italiana.

Non ho lanciato test né `tsc -b`.

**Unione:** `git merge-tree --write-tree origin/lavoro/migliorie-6 e8385f419` è pulito.

## B1 (bassa): la stessa frase inglese del corvo ha ancora due rese
- **Dove:** le due frasi seguenti, che sono identiche in inglese in più schede.
  - «Few birds are as cunning and social as the raven.»
    - Raven e Trained Raven: «…come il corvo.»
    - Raven Swarm (`creatures-descriptions/n2a-03.it.json`): «…come il corvo imperiale.» La PR ha toccato questa frase (socievoli → sociali) ma ha lasciato il nome diverso.
  - «A flock of ravens is known as an unkindness.»
    - Raven Swarm (1-05): «Uno stormo di corvi…».
    - Raven Swarm (`n2a-03`): «Uno stormo di corvi imperiali…».
- **Perché è un rilievo:**
  - È proprio il punto 8: stessa frase inglese, una sola resa.
  - La ragione del report («ogni scheda tiene il suo nome») non regge. La scheda si chiama «Sciame di Corvi» (`creatures-summon.json:1269`, Raven = «Corvo»), e la stessa descrizione dice tre volte «sciame di corvi».
- **Correzione:** in `n2a-03.it.json`, voce `raven-swarm`, «corvi imperiali» → «corvi» e «corvo imperiale» → «corvo». Dopo la correzione, lo script delle frasi inglesi con più rese non trova più casi.

## Punto 1: tratti propri dei compagni
Ho controllato i tratti sul Player Core e sulle description.

| compagno | testo | carta |
|---|---|---|
| Virgulto arboreo | «An arboreal sapling has the plant trait» (Player Core, ~16016) | Pianta |
| Draghetto da sella | «A riding drake has the dragon trait instead of animal» (~16206) | Drago |
| Squalo | «The shark has the aquatic trait» (~16283) | Acquatico |
| Unicorno | Feybound: beast, fey, holy | invariato |
| Mascotte Impareggiabile | Battlecry!: «gains the beast trait» | Bestia, solo con la specializzazione |

- **Censimento:** gli altri 16 tipi di `animalCompanionTemplates` non hanno un tratto proprio nei testi. Nel coccodrillo del Player Core non c'è «amphibious».
- **Implementazione:** i tratti passano da un insieme senza doppioni e da `localizeTrait`.

## Punto 2: debolezza della cavalcatura auspicale
- **Testo** (description di Auspicious Mount): «If the mount has the celestial trait … the mount gains weakness 5 to unholy. If it has the fiend trait … weakness 5 to holy». Per il monitor il testo non dà debolezza.
- **Codice:** celestiale → empio 5, immondo → sacro 5, monitor → nessuna. Vale solo con la specializzazione auspicio e il tratto scelto, cioè dal 16° livello.
- **Dove compare:** nella carta (`PetsPanel`) e nella finestra di classe (`ClassCompanionPanel`), con `localizeDefenseType` in italiano e in inglese.
- **Esito:** giusto. Il dato è calcolato in `calculateCompanionStats` e mai salvato.

## Punti 3-8: cambiano solo le forme indicate
Riepilogo del word-diff sui file di codice e dati:
- 187 «velocità» → «Velocità»;
- 10 «se» → «sé»;
- il resto riguarda le descrizioni delle creature e i nomi elencati qui sotto.

**3. Daemon.** Il tratto è «Daemon» (`traitLabel.ts`). Nei testi di creature e talenti «daimon», «daimonion» e i composti diventano «daemon» (cacodaemon, venedaemon…). Restano:
- l'aggettivo «daimonico/a» (approvato: Patto Daimonico, Energie daimoniche);
- il nome dell'incantesimo «Forma Daimonica».

La regola `daemon-non-daimon` prende solo il sostantivo e i composti, non l'aggettivo.

**4. Catena Sacra e Cero della Santificazione.** Sono i nomi di catalogo (`equipment.it.json`: Holy Chain = Catena Sacra, Taper of Sanctification = Cero della Santificazione), ora usati anche nei loro testi. Le due correzioni vicine sono giuste:
- «resiliente +2»: l'inglese dice resilient;
- «i Colpi»: prima era scritto «i Colpire».

**5. Velocità.** Ho letto tutti i 187 contesti. Sono la statistica:
- con un tipo: «Velocità di volo/nuoto/scalata/scavo», «terrestre», «sul terreno»;
- con un possessivo: «la tua/sua Velocità»;
- «tutte le Velocità», «a piena Velocità», «metà della sua Velocità» (azioni che muovono di metà Velocità);
- le stringhe dell'interfaccia sulle penalità alla Velocità.

Uno è il nome dell'incantesimo Haste («Ottieni Velocità come incantesimo arcano innato», Haste = «Velocità» in `spells.it.json`), che con la maiuscola è più giusto di prima. Restano minuscole la velocità di viaggio, la parola comune («energia e velocità», «scatto di velocità») e la velocità di oggetti e cadute, come dice il glossario. Non ho trovato falsi positivi.

**6. Rune Sacro ed Empio.** I testi del Campione usano i nomi di catalogo (Holy = Sacro, Unholy = Empio). Le descrizioni di `weaponRunes.ts` ora dicono «ai bersagli empi» per la runa Sacro e «ai bersagli sacri» per Empio: giusto, contro chi ha il tratto opposto. Prima dicevano «non santi» e «santi».

**7. Velocità nei commenti e nelle note.** Le modifiche sono solo testo (commento del modello degli schiavi, nota di `ruleCoverage.json`).

**8. Descrizioni delle creature.** Sono cambiate 29 voci, tutte nel solo campo `it`, mai `en`. Per ogni frase italiana nuova ho cercato le altre voci che la contengono: condividono la stessa frase inglese (daemon, demoni, succube, troll, otyugh, glabrezu, goblin).
- Le due famiglie di demoni restano diverse («immondo letale» / «letale immondo», «obiettivi guida» / «dominanti»). Hanno inglesi diversi: Outer Rifts contro Abyss, e il trattino lungo contro quello corto. Questo rispetta il «solo dove l'inglese è identico».
- **Goblin Warrior BB:** la frase doppione è sostituita dalla traduzione della frase inglese che mancava («Goblin warriors delight in wreaking havoc»). È giusto.
- **«Tulipano profano»:** l'inglese dice «a profane tulip», quindi «profano» è giusto. Non è unholy.
- **Unico residuo:** il corvo, descritto in B1.

## Note, non rilievi
- **Due famiglie di demoni:** la frase «Once formed, a demon's driving goals are twofold…» è identica tranne il trattino. Si può allineare anche questa («obiettivi guida»), ma il brief diceva «solo dove identico».
- **Stampa:** la debolezza della cavalcatura nella stampa arriverà dopo l'unione con la #723, come previsto.

## Non verificato
- **Controlli:** test, `tsc -b`, lint e guardie non li ho lanciati io.
- **Browser:** le ricette restano al QA.
