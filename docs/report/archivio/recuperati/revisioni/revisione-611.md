# Revisione PR #611: guarigione (fuori lista 1 e 5 del QA n263)

Branch `claude/fix-qa-n263-guarigione`, head 213ae6ba4, base `origin/lavoro/migliorie-6` af17fb525. 19 file. Report del delegato: `docs/report/fix-qa-n263-guarigione.md`.

## RIEPILOGO

**0 alte, 0 medie, 1 bassa.** Il parser italiano è identico a dopo la #606. La nuova regola inglese ha test sui testi veri. Le traduzioni italiane delle creature si trovano ancora, perché la chiave non cambia. L'aggiunta su «×2»/«metà» è corretta sulle fonti dei 5 oggetti. «Guarigione» come termine unico è coerente col tratto e col glossario.

## Bassa

### B1. `showEnglishHealing` riscrive a schermo anche il testo scritto a mano dal GM

`GMMonsterStatBlock.tsx:487-488` e `:1059` applicano `showEnglishHealing` a `monster.description` e `action.text` di ogni mostro. Quindi lo applicano anche ai mostri creati o modificati dal GM nell'editor (`GMMonsterEditor.tsx:646`), dove il testo non viene da `cleanCreatureText`.

Esempio: se il GM scrive «The shaman regains 2d6 healing» o «heals 3d8 healing to allies», a schermo legge «regains 2d6 Hit Points» o «heals 3d8 to allies». Il testo salvato non cambia ed è solo inglese; l'italiano non è toccato. Il rischio è piccolo, ma la scheda mostra un testo diverso da quello che il GM ha scritto.

**Fix**, a scelta:
- applicarla solo alle creature prese dall'archivio (c'è già `isArchiveCopy` in `summonLocalization.ts`, oppure un campo di origine sul mostro);
- accettarla e scriverlo nel report e in MAPPA-APP §2.11.

## Verificato senza rilievi

- **Parser italiano (dopo la #606).** `italianPlainDamage` usa ora `healingDice`, che fa lo stesso controllo di prima: una sola istanza, tipo `healing`, tipi tradotti e ripuliti dagli spazi.
  - Quando il tipo non chiude il testo, prima si usciva subito. Ora si prosegue nel ciclo dei tipi, che però esce subito anche lui, perché `healing` non è in `PLAIN_DAMAGE_TYPES`. Il risultato è lo stesso.
  - `italianHealing` ha solo la funzione `sentenceBefore` estratta, con lo stesso codice.
- **Regola inglese.**
  - `englishHealing` lascia solo i dadi quando dopo vengono «Hit Points», «HP» o «points of healing», anche «additional» e «temporary».
  - Aggiunge «Hit Points» dopo restore, regain, recover e «heal(s) … for».
  - Lascia solo i dadi se la frase nomina già Hit Points o la guarigione.
  - Altrimenti scrive «X healing».
  - Loader (`cleanDamageReferences`) e parser ricco leggono allo stesso modo.
  - `qaN263Guarigione.test.ts` controlla tutti i talenti, azioni, incantesimi e oggetti veri: nessun «healing Hit Points», e «X healing» resta solo dopo «receiving» (Colpo Vitale).
  - Questo esclude anche il caso che temevo, cioè un tiro [vitality,healing] usato come danno ai non morti che perderebbe «vitality» («2d6 healing damage»). Nei testi veri non c'è.
- **Creature: le traduzioni si trovano ancora.**
  - `cleanCreatureText` passa `keepHealingType`, e la sua uscita (chiave dei testi italiani) è invariata. C'è un test: «It regains 2d8 healing Hit Points.».
  - In italiano il testo tradotto si cerca sempre sul testo grezzo: `creatureDescriptionIt(monster.description)` e `action.textIt`.
  - `showEnglishHealing` agisce solo sul testo mostrato, e come ultima scelta in italiano.
  - Tiene fuori «1d6+2 healing damage» (danno, non Punti Ferita) e toglie «healing» dalle formule scritte a parole («rank healing Hit Points»).
  - Il delegato ha verificato 445 testi uguali al parser ricco, e le scansioni isolate degli orfani (summon, bestiary, descrizioni, monsterRowsItScan) sono verdi.
  - Gli altri lettori di `cleanAndParseDescription` non sono chiavi di traduzione: `familiarCatalog.ts` cerca il testo italiano per slug.
- **Niente «×2»/«metà» accanto alla guarigione.** Ho letto le fonti JSON dei 5 oggetti: Spirit Fan, Ghastly Cauldron, Singing Shortbow normale e superiore, Soulcutter (Heroic).
  - In tutti il danno ai non morti, agli immondi o della Song of Suffering è un'annotazione **separata**, col suo tipo (vitality, void, sonic, spirit) e con il tiro salvezza base. Il tiro di guarigione non ha tiro salvezza.
  - È corretto per le regole: il tiro salvezza base dimezza o raddoppia i danni, non la guarigione. La riga di danno conserva i suoi pulsanti, perché `halvable` vale per ogni singolo tiro.
- **Termine «Guarigione».**
  - È coerente con `traits.healing` e con la regola del glossario «di guarigione».
  - Le chiavi cambiate sono tutte etichette di tiro.
  - «Cura» resta, giustamente, per i pulsanti dei PF (`hp.heal`, `gm.statsHpHeal`) e per i verbi nelle frasi.
  - Non resta nessuna etichetta «Cura» scritta a mano: niente `{ it: 'Cura' }`, sostituito in `GlobalDiceDisplay` da `spellHealingRollParts`.
  - Heal è registrato come «Guarigione» (`spells.it.json:751`), quindi nel registro non compare «Guarigione: Guarigione».
  - «(+8 guarigione)» nella riga dell'incantesimo (`spell.healing`) segue lo stile delle formule («2d6 fuoco»), lo stesso già accettato nella #606.
- **Restorative Teleportation.**
  - `diceWithActorTerms` si attiva solo con «dadi + @actor…» senza etichetta e dice la formula intera in IT e in EN.
  - Prima non c'era nessun calcolo col livello del personaggio da perdere: `simplifyDamageFormula` mostrava solo «1d6».
  - Le formule con @item/ceil non cambiano.

## Note (preesistenti, fuori ambito)

- `src/utils/clericReminders.ts:37-52` chiama l'incantesimo Heal «Cura» («Plasmaggio … su Cura», «Cura o Danno»), mentre il nome registrato è «Guarigione». Forse vale lo stesso per `druidGaps.ts:165` («Cura su una sola creatura vivente… cura ottiene il tratto acqua»). Ora che l'etichetta del tiro è «Guarigione», la discrepanza si nota di più. Lotto di testi a parte.
- `spellHealingRollParts` decide se togliere il prefisso confrontando il nome reso in italiano con la `t` della lingua corrente. Con nomi fatti di sole chiavi e la lingua EN il confronto potrebbe sbagliare. Oggi i nomi degli incantesimi arrivano come `{en, it}`, quindi non ha effetto.

## Da ricontrollare nel browser

1. Sfoglia azioni, EN: «Restorative Teleportation» mostra «(1d6 + your level + your Intelligence modifier)»; in IT «(1d6 + il tuo livello + il tuo modificatore di Intelligenza)».
2. Sfoglia azioni, EN: Rivitalizzazione Sanguigna «is healed for 10d6 Hit Points»; Carica della Valchiria «restore 80 Hit Points».
3. Oggetti, EN: Heartripper Blade «restore 2d8 Hit Points;»; The Midwife «increases to 7d8+28 if…» (senza «healing»).
4. Scheda con Spirit Fan (o Singing Shortbow) attivabile, IT ed EN: sul tiro di guarigione il suggerimento è «Guarigione»/«Healing», senza «Fallimento critico ×2» e «Successo: metà»; sul tiro di danno ai non morti (o della Song of Suffering) i due pulsanti ci sono.
5. Archivio creature, EN: una creatura con «regains Xd8 Hit Points» (Ghoul Inseguitore): niente «healing Hit Points»; in IT il testo tradotto c'è ancora.
6. Chierico con Heal, IT: nel registro dei tiri «Guarigione» (non «Guarigione: Guarigione»); con Soothe «Guarigione: Lenire».
7. Etichette «Guarigione» in IT: impulso di guarigione del Cinetista, Necromante, Fabbro delle Rune («Guarigione» nei valori delle invocazioni), Psichico «Guarigione (2 + doppio livello)»; il pulsante dei PF resta «Cura».
8. (B1) Mostro del GM scritto a mano con «regains 2d6 healing»: vedere cosa mostra la scheda.

## Comandi eseguiti

Solo letture: `git diff/show/grep` sulla head e lettura con Node delle fonti JSON dei 5 oggetti. Nessun test lanciato e nessuna prova nel browser.
