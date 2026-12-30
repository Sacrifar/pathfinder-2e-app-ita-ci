# Proposta: nomi italiani duplicati su voci distinte

Sessione delegata (coordinatore "Coordinamento progetto illimitato"). **Nessun nome è stato applicato**: serve l'approvazione dell'utente (terminologia italiana nuova). Le traduzioni sono non ufficiali; i nomi proposti sono nuovi e coerenti con `translations.ts`/`*.it.json`.

Origine: `src/data/i18n/nomi-duplicati-whitelist.json`, 23 voci `bug-candidato` + B007 (Longsword/Greatsword). Escluse le 5 coppie `coppia-legacy-remaster` (Manette ×2, Spinta Potente, Continuare la Buona Battaglia, Patto Demoniaco).

## Criteri

- Per ogni gruppo **una voce tiene il nome attuale** (di norma la più usata: remaster, livello basso, parte di una famiglia con varianti o con derivati già tradotti); l'altra riceve il nome nuovo.
- Prima di inventare ho cercato nei `names` di tutti i `*.it.json` che il nome proposto sia **libero** (verificato) e quali termini la stessa famiglia usa già (es. «Munizioni Flagello», «Lancia da Guerra», «Carica di Balzo», «Spinta Demolitrice», «Colpo d'Avvertimento»).
- Livelli, tratti e testo vengono dai JSON Foundry (8.6.1).
- Una volta approvata la tabella, per ogni riga: cambiare la voce nella sezione `names` del `<categoria>.it.json`, togliere il gruppo da `nomi-duplicati-whitelist.json`, cercare con grep le descrizioni che citano il vecchio nome italiano (`{Nome vecchio}` nei `@UUID`) per le voci rinominate.

## Equipaggiamento (B007 + 5 gruppi)

| Categoria | Nome inglese | Italiano attuale | Proposto | Motivo |
|---|---|---|---|---|
| equipment | Greatsword (liv. 0) | Spadone | **Spadone** (resta) | Spadone = Greatsword, due mani, d12. |
| equipment | Longsword (liv. 0) | Spadone | **Spada Lunga** | B007: arma distinta (d8, una mano); «spada lunga» è il termine corrente, nessun'altra voce lo usa. |
| equipment | Alarm Snare (liv. 1, remaster) | Trappola d'Allarme | **Trappola d'Allarme** (resta) | Gemella dell'incantesimo «Allarme». |
| equipment | Warning Snare (liv. 4, legacy) | Trappola d'Allarme | **Trappola d'Avvertimento** | Il testo dice che è come l'alarm snare ma con suono discreto; «Avvertimento» è già usato per Warning Shot/Warning Stripes. |
| equipment | Bane (rune, liv. 4) | Flagello | **Flagello** (resta) | Famiglia già coerente: Munizioni Flagello, Olio Flagello, Flagello dei Maghi, Flagello del Cacciatore. |
| equipment | Flail (arma, liv. 0) | Flagello | **Flagello** (resta) | Termine d'uso per l'arma; derivati già tradotti: Flagello a Lanterna Benedetto, Flagello della Chimera. |
| equipment | Scourge (arma, liv. 0) | Flagello | **Gatto a Nove Code** | Il testo la descrive come «cat-o'-nine-tails»; evita il terzo «Flagello» (resta «Flagello Ceruleo» per la Cerulean Scourge, voce diversa). |
| equipment | Blink Blade (liv. 12, legacy) | Lama Lampo | **Lama del Balzo** | Blink = «Balzo» (già in «Carica di Balzo»); il pugnale teletrasporta. |
| equipment | Flashblade (liv. 6, remaster) | Lama Lampo | **Lama Lampo** (resta) | Ha le varianti Superiore/Maggiore già tradotte, e «lampo» rende «flash»/fulmini incisi sulla lama. |
| equipment | Demolishing (rune, liv. 6, legacy) | Demolitore | **Demolitrice** | Le rune d'arma usano l'aggettivo femminile («Incisiva», «Straziante»); già «Spinta Demolitrice» per Demolishing Knockback. |
| equipment | Wrecker (arma combinata nanica, liv. 0) | Demolitore | **Demolitore** (resta) | Nome di un'arma (sostantivo). |
| equipment | Lance (arma, liv. 0) | Lancia | **Lancia da Cavaliere** | Arma da cavalleria con tratti jousting/reach; evita il conflitto con Spear e con «Lancia da Guerra» (War Lance), «Lancia da Duello» (Dueling Spear). |
| equipment | Spear (arma, liv. 0) | Lancia | **Lancia** (resta) | Arma semplice di base; molte voci derivate («Lancia della Fiamma…») la usano. |

## Talenti (15 gruppi)

| Categoria | Nome inglese (liv.) | Italiano attuale | Proposto | Motivo |
|---|---|---|---|---|
| feats | Assurance (1, generale) | Sicurezza | **Sicurezza** (resta) | Talento di abilità molto usato (risultato 10). |
| feats | Security (4, Campione) | Sicurezza | **Protezione Duratura** | Il testo parla di «lasting protection» e scudo spirituale che accompagna l'alleato. |
| feats | Beating Wings (5, Gremlin) | Ali Battenti | **Ali Battenti** (resta) | Aumenta la velocità di volo: battere le ali. |
| feats | Battering Wings (4, Guerriero Alato) | Ali Battenti | **Ali Percuotenti** | Attacco con le ali che infligge contundente. |
| feats | Called Shot (10, Pistolero) | Colpo Mirato | **Colpo Mirato** (resta) | È il colpo che bersaglia una parte del corpo. |
| feats | Targeting Strike (10, Comandante) | Colpo Mirato | **Colpo di Puntamento** | Crea un varco per gli alleati sul bersaglio; il nome richiama «targeting». |
| feats | Careful Explorer (4, legacy, Pathfinder Agent) | Esploratore Cauto | **Esploratore Accorto** | «Esploratore Attento» è già di Observant Explorer; «Accorto» rende «careful» (senso per le trappole). |
| feats | Cautious Delver (10, legacy, Scrollmaster) | Esploratore Cauto | **Esploratore Cauto** (resta) | Cautious = cauto. |
| feats | Cast Down (6, Chierico) | Abbattere | **Abbattere** (resta) | Il bersaglio viene gettato a terra (prono). |
| feats | Slay (12, Vendicatore) | Abbattere | **Trucidare** | Colpo letale che può uccidere; il glossario usa «Uccisore/Ammazza…» per slayer, qui serve un verbo diverso da «Abbattere». |
| feats | Intimidating Spell (6, Mago da Guerra) | Incantesimo Intimidatorio | **Incantesimo Intimidatorio** (resta) | Più basso di livello, frightened sulle aree. |
| feats | Daunting Spell (16, mitico) | Incantesimo Intimidatorio | **Incantesimo Scoraggiante** | Daunting = scoraggiante; il testo parla di sconfitta inevitabile. |
| feats | Dazing Blow (6, Guerriero) | Colpo Stordente | **Colpo Stordente** (resta) | Talento di classe base, attacco contro bersaglio afferrato. |
| feats | Staggering Blow (10, legacy, Mammoth Lord) | Colpo Stordente | **Colpo Barcollante** | Staggering = barcollare. |
| feats | Deflecting Shot (10, Pistolero) | Colpo Deviante | **Colpo Deviante** (resta) | Devia un'arma/attacco. |
| feats | Redirecting Shot (10, Pistolero) | Colpo Deviante | **Colpo Reindirizzante** | Rende «redirect»: l'alleato rilancia l'attacco. |
| feats | Faithful Steed (1, Campione) | Destriero Fedele | **Destriero Fedele** (resta) | Primo talento della catena. |
| feats | Loyal Warhorse (6, Campione) | Destriero Fedele | **Destriero da Guerra Leale** | Warhorse = destriero da guerra; Loyal = leale. |
| feats | Guarded Mind (6, Ulfen Guard) | Mente Protetta | **Mente Protetta** (resta) | Remaster, livello basso. |
| feats | Ward Mind (16, legacy, Scrollmaster) | Mente Protetta | **Mente Custodita** | Ward = custodire/proteggere con una difesa magica. |
| feats | Improvised Repair (3, generale) | Riparazione Improvvisata | **Riparazione Improvvisata** (resta) | Improvised = improvvisata. |
| feats | Haphazard Repair (1, Inventore) | Riparazione Improvvisata | **Riparazione Approssimativa** | Haphazard = approssimativo, riparazione rapida ma instabile. |
| feats | Shrink Down (4, Evocatore) | Rimpicciolire | **Rimpicciolire** (resta) | Rimpicciolisce l'eidolon fino a Piccola. |
| feats | Miniaturize (8, Evocatore) | Rimpicciolire | **Miniaturizzare** | Porta l'eidolon a taglia Minuscola; «Modulo di Miniaturizzazione» usa già la radice. |
| feats | Swift Leap (4, legacy, Ghoul) | Balzo Rapido | **Balzo Rapido** (resta) | Salto veloce. |
| feats | Quick Spring (13, legacy, Acrobata) | Balzo Rapido | **Slancio Rapido** | Spring = slancio, Stride gratuito dopo un'Acrobazia. |
| feats | Swipe (4, Barbaro/Guerriero) | Sferzata | **Sferzata** (resta) | Talento condiviso, più usato. |
| feats | Thrash (8, Barbaro) | Sferzata | **Scossone** | Scuote il nemico afferrato; danno contundente. |
| feats | Terrifying Countenance (18, legacy, Gray Gardener) | Aspetto Terrificante | **Aspetto Terrificante** (resta) | Countenance = aspetto. |
| feats | Terrifying Mien (16, mitico, Eternal Legend) | Aspetto Terrificante | **Portamento Terrificante** | Mien = portamento/contegno. |

## Incantesimi (3 gruppi)

| Categoria | Nome inglese (rango) | Italiano attuale | Proposto | Motivo |
|---|---|---|---|---|
| spells | Calm (2) | Calmare | **Calmare** (resta) | Calma creature in area (tiro Volontà). |
| spells | Soothe (1) | Calmare | **Lenire** | Soothe cura e dà bonus ai tiri mentali: «lenire». |
| spells | Gust of Wind (1) | Raffica di Vento | **Raffica di Vento** (resta) | Traduzione corrente di Gust of Wind. |
| spells | Gale Blast (trucchetto) | Raffica di Vento | **Turbine di Vento** | Emanazione di 1,5 m (5 piedi) di vento che vortica attorno al lanciatore. |
| spells | Soft Landing (4) | Atterraggio Morbido | **Atterraggio Morbido** (resta) | Campo che attutisce la caduta. |
| spells | Gentle Landing (1, reazione) | Atterraggio Morbido | **Atterraggio Dolce** | Rallenta una caduta con una corrente ascensionale. |

## Note

- In totale **24 rinomine**: B007 (Longsword) più una per ciascuno dei 23 gruppi (6 di equipaggiamento con Longsword, 15 talenti, 3 incantesimi); le righe «resta» non cambiano. Gruppo Bane/Flail/Scourge ha tre voci: due restano «Flagello», solo Scourge cambia.
- Se l'utente preferisce tenere un altro nome in un gruppo, basta invertire la riga (vale soprattutto per Dazing/Staggering Blow, Swipe/Thrash e Scourge/Flail, dove la scelta è di gusto).
- «Esploratore Accorto», «Gatto a Nove Code» e «Spada Lunga» sono termini italiani correnti; «Lenire», «Trucidare», «Turbine di Vento» e «Portamento Terrificante» sono scelte mie senza fonte ufficiale (non esistono libri PF2e Remaster in italiano).
- Non verificato: se codice o test (non solo i JSON) citano per nome italiano le voci rinominate; il grep va fatto al momento dell'applicazione.
