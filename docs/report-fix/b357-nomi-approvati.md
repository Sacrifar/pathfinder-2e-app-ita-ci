# B357: nomi italiani approvati (decisione utente 2026-11-14)

Fonte dei 28 gruppi: voci `"stato":"bug-candidato"` di `src/data/i18n/nomi-duplicati-whitelist.json`. Il nome attuale resta al talento indicato in "Resta"; l'altro prende il nome nuovo.

## Rinomine

| EN | Nome IT nuovo | (resta col nome attuale) |
|---|---|---|
| Ride On | Continua a Cavalcare | Ride = Cavalcare |
| Felling Shot | Tiro Abbattente | Felling Strike = Colpo Abbattente |
| Bond Companion | Legame col Compagno | Bonded Companion = Compagno Legato |
| Catfolk Dance | Danza dei Catfolk (usare il nome IT dell'ascendenza Catfolk già in uso nell'app) | Feline Dance = Danza Felina |
| Become as Shadow | Divenire come Ombra | Become Shadow = Diventare Ombra |
| Dragon Shape | Forma di Drago | Form of the Dragon = Forma del Drago |
| Shape of the Dragon | Sembianze del Drago | |
| Cleansing Spell | Incantesimo Mondante | Purifying Spell = Incantesimo Purificante |
| Friendly Fling | Proiezione Amichevole | Friendly Toss = Lancio Amichevole |
| Fiendish Magic | Magia Immonda | Infernal Magic = Magia Infernale |
| Swift Swimmer | Nuotatore Rapido | Fast Swimmer = Nuotatore Veloce |
| Sure Feet | Piedi Sicuri | Sure-Footed = Passo Sicuro |
| Scar-Thick Skin | Pelle Spessa Cicatrizzata | Scarred Hide = Pelle Cicatrizzata |
| Animal Fleetness | Velocità Animale | Animal Swiftness = Rapidità Animale |
| Quick Recovery | Ripresa Veloce | Fast Recovery = Recupero Rapido |
| Desperate Revival | Risveglio Disperato | Desperate Resuscitation = Rianimazione Disperata |
| Running Recharge | Riattivazione in Corsa | Running Reload = Ricarica in Corsa |
| Mesmerizing Gaze | Sguardo Ammaliante | Hypnotic Gaze = Sguardo Ipnotico |
| Fading | Dissolvenza | Fade Away = Svanire |
| One with the Land | Uno con il Territorio | One with Earth = Uno con la Terra |
| Voice of Elements | Voce Elementale | Voice of the Elements = Voce degli Elementi |
| Deckhand (background) | Mozzo | Sailor = Marinaio |
| Fleet | Piè Veloce | Swift = Rapido |
| Debilitating Shot | Tiro Debilitante | (Debilitating Strike: chiave morta) |

## Chiavi morte da togliere (nessun talento nei dati)

- `Debilitating Strike`, `Wild Magic` (Wildborn Magic tiene «Magia Selvaggia»), `Blood And Spirit` (maiuscola sbagliata; Blood and Spirit tiene «Sangue e Spirito»). Verificare prima con grep che non abbiano un'entità nei dati.

## Da verificare sul testo prima di toccare

Se sono lo stesso talento (variante di grafia o legacy/remaster dello stesso): nome unico invariato e voce whitelist da bug-candidato a voluto. Se sono diversi: rinomina indicata.
- Fumesoul / Smokesoul → altrimenti Fumesoul = «Anima di Fumi»
- Hybrid Form / Hybrid Shape → altrimenti Hybrid Shape = «Sembianze Ibride»
- Skilled Climber / Skillful Climber → altrimenti Skillful Climber = «Scalatore Esperto»
