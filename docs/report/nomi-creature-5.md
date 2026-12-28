# Nomi italiani delle creature, lotto 5 (n-r)

## Esito
Fatto. Branch `claude/nomi-creature-5`, ribasato su `a2bd5e4f5`; PR in bozza #537. Conteggio del lotto **0**.
- 407 nomi base nell'elenco del lotto:
  - **217 rese** in `names`;
  - **185 in `original.names`**;
  - 5 nomi «Elite …» si risolvono da soli dalla base tradotta.
- File toccati: `src/data/i18n/creature-names/lotto-5.json` e questo report. Nessun codice.

## Correzioni della revisione #537
- **A1 (organizzazioni in originale, glossario righe 178/188/189/203):**
  - Agente / Teppista della Ninth Army;
  - Avvelenatore della Scarlet Triad;
  - Ufficiale dell'Onyx Alliance;
  - Pirata dell'Iron Ring;
  - Necromante / Sacerdote dello Screaming Grub;
  - Teppista dei Bloody Barber;
  - Novizio dei Dispatch Disciple;
  - già così: Recluta Hungry Blade.
- **M1:** Risen Runelord = «Signore delle Rune Risorto» (maschile).
  - La tabella ha una sola chiave per le 7 schede: le chiavi sono nomi base, quindi non posso dare il femminile solo alle schede con il blurb «female».
  - Le schede con «Variant female risen runelord» nella descrizione Foundry sono 6 su 7.
  - Per mostrarle al femminile servirebbe una chiave per scheda (nome completo con qualificatore): è un cambio di codice o di regola, fuori dal mio file. **Decisione richiesta.**
- **M2:** Burning Mammoth Reaver = «Predone dei Mammut Ardenti».
  - Uso Predone come da glossario e non Incursore: il lotto 2 usa «Incursore dei Mammut Ardenti» per Burning Mammoth **Commando**, che è un ruolo diverso.
  - La famiglia «dei Mammut Ardenti» è la stessa.
- **M3:** Determined Rhenei = «Rhenei Tenace».
- **M4:** Lord Nar in originale.
- **B1:** Pups in originale.
- **B2:** Bugbear Raider = «Predone Bugbear», Dero Punk = «Teppistello Dero».
- **B3:** report riallineato alla tabella (questa versione).

## Confronto con i testi IT già tradotti (`confronta-nomi-lotto.cjs . 5 --genere`)
**Allineati ai testi:**
- Blackfrost Prophet = Profeta del Gelo Nero;
- Blisterwell Oathrisen = Risorto del Giuramento del Pozzo delle Vesciche;
- Corrupted Retainer = Servitore Corrotto;
- Daemonic Rumormonger = Rumormonger Daimonico;
- Dragon Forest Rot = Marciume della Foresta Draconico (anche la versione Insidioso);
- Elder Thing Researcher = Cosa Antica Ricercatrice;
- Fleshforge Prototype = Prototipo Forgiacarne;
- Ghoul Razorclaw = Artigliorasoio Ghoul;
- Hungry Blade Recruit = Recluta Hungry Blade;
- Naiad Raider = Predona Naiade;
- One Eye Phantom = Fantasma dell'Occhio Unico;
- Rage Rider = Cavaliere della Furia, Roc Rider = Cavaliere del Roc (e per coerenza Wingripper Wyvern Rider = Cavaliere di Viverne Squarciali);
- Rai Sho Postulant = Postulante di Rai Sho;
- Rampaging Roast = Arrosto Devastante;
- Reaper Skull Puffball = Vescia Teschio Mietitore;
- Rust Ooze = Melma della Ruggine;
- Storm Warrior-Priest = Sacerdote Guerriero della Tempesta;
- Summer Hora Queen = Regina Hora dell'Estate;
- Tar Zombie Predator = Zombie Predatore di Catrame;
- The Shadow Prince = Il Principe delle Ombre.

**Tradotti anche se i testi li lasciano in inglese (tipi comuni):**
- Necrohusk = Necroguscio;
- Oozeshard = Scheggia di Melma, Divine Oozeshard = Scheggia di Melma Divina;
- Putrifer = Putrefattore.

**Testi da cambiare (non toccati):**
- «necrohusk», «oozeshard», «putrifer»: da tradurre come nella tabella;
- Grave Robber: nei testi è «predatore di tombe», che è la resa di Tomb Raider (tabella «Profanatore di Tombe»);
- Rigger: nei testi è «manovratore di sartie» (tabella «Gabbiere», come Goblin Rigger);
- Bugbear Raider: nei testi è «razziatore bugbear» (tabella «Predone Bugbear»);
- Dero Punk: nei testi è «teppista dero» (tabella «Teppistello Dero»);
- Determined Rhenei: genere non verificabile, nome neutro «Tenace».

**Genere** (she/he nella descrizione Foundry):
- donne: Doatara («l'Avvelenatrice», «la Sacerdotessa»), Verthok («la Mietitrice»), Naiad Raider («Predona»);
- donne con resa già femminile o invariabile: Formian Queen, Spore Queen Quilindra, Kepgeda, Transformed Narcela, Kendley Nathrael, Hala, Grace Owano, Battle Leader Rekarek;
- uomini: Pesgahi, Captain Pitros, Ghodrak, Pokmit e la chiave base di Risen Runelord (vedi M1).

## Nomi DA DIRE (inglese → proposta)
Il resto segue le rese già in uso:
- Ooze = Melma, Priest = Sacerdote, Robber = Rapinatore, Rogue = Ladro;
- Ruffian = Teppista (Furfante per gli Azarketi), Raider = Predone;
- Nightmare = Incubo, Pixie = Folletto, Prophet = Profeta, Pirate = Pirata, Pudding = Budino;
- Rigger = Gabbiere, Retriever = Recuperatore, Researcher = Ricercatore, Necromancer = Necromante;
- Queen = Regina, Officer = Ufficiale, Raven = Corvo, Osprey = Falco Pescatore, Python = Pitone;
- Skeletal = Scheletrico, Daemonic = Daimonico, Hellknight = Cavaliere Infernale, Elder Thing = Cosa Antica.

| inglese | proposta |
|---|---|
| Naga (Dark/Guardian/Lunar/Spirit) | Naga Oscura / Guardiana / Lunare / Spirituale (femminile come nei testi: «la naga») |
| Oozelet | Melmetta |
| Oozeshard | Scheggia di Melma |
| Redeemer | Redentore |
| Poisoner | Avvelenatore |
| Recruit | Recluta |
| Rebel | Ribelle |
| Rager | Furioso |
| Rider | Cavaliere (come nei testi); Roughrider = Cavaliere Selvaggio |
| Reveler | Festaiolo |
| Puffball | Vescia |
| Rot | Marciume |
| Living Rune | Runa Vivente |
| Retainer | Servitore |
| Plunderer | Saccheggiatore |
| Protector | Protettore |
| Prefect | Prefetto |
| Paravicar | Paravicario |
| Philomath | Filomate |
| Pragmatist | Pragmatico |
| Prankster | Burlone |
| Postulant | Postulante |
| Prodigy | Prodigio |
| Pontifex | Pontefice |
| Patroller | Pattugliatore |
| Prototype | Prototipo |
| Nullifier | Annullatore |
| Rifler | Fuciliere |
| Punk (Dero Punk) | Teppistello |
| Porter | Portatore |
| Outlaw | Fuorilegge |
| Grave Robber | Profanatore di Tombe |
| High Roller | Giocatore d'Alto Bordo |
| Ancient One | Antico |
| Necrohusk | Necroguscio |
| Putrifer | Putrefattore |
| Nemesis | Nemesi |
| Runelord | Signore delle Rune |
| Gray Queen | Regina Grigia |
| Assassins' Guild | Gilda degli Assassini |
| Burning Sun / Scorched Earth (orchi) | Sole Ardente / Terra Bruciata |
| Fleshforge | Forgiacarne |
| Waterworks | Acquedotto |
| Id Ooze | Melma dell'Es |
| Facetbound | Vincolato alle Faccette |
| Scaleseed | Semedisquame |
| Ripclaw | Squarciartigli |
| Wingripper | Squarciali |
| Razorclaw | Artigliorasoio |
| Blackfrost | Gelo Nero |
| Heartwood | Durame |
| Unshadowed | Senz'Ombra |
| Soaring | Librante |
| Hag-Nailed | dalle Unghie di Megera |
| Determined | Tenace |

## Casi dubbi
- Nightmare Rook = «Corvo Incubo» (rook come uccello). Se è il pezzo degli scacchi: «Torre dell'Incubo».
- Enraged The Heartwood Rots = «Marciume del Durame Infuriato»: creatura unica, resa per significato.
- Mischievous Plaguetooth: Plaguetooth resta in originale (nome unico), l'aggettivo si traduce.
- Joyful Planar Nixie e Transformed Narcela al femminile; per Nixie il genere non è verificato.
- I luoghi senza resa nota restano in originale con «di»: Mordant Spire, Tanglebriar, Chernasardo, Rull.

## Scelte di originale (gruppi)
- **PNG con nome proprio o creature uniche:**
  - nomi propri, per esempio Aller Rosk, Nualia, Oleg, Nyrissa, Ruby, Roxy, Penumbra, Razorbones, Clouded Quartz, Pruana Two-punch, Lord Nar, Pups;
  - nei nomi con titolo si traduce solo il titolo (Capitano, Re, Capo di Battaglia, «il Rapido»).
- **Tipi di creatura di Golarion o del folklore senza resa italiana in uso**, coerenti con Nosoi, Otyugh e Pugwampi:
  - Peryton, Remorhaz, Roper, Neothelid, Nyogoth, Quickling, Planetar, Olethrodaemon, Purrodaemon, Mugrisant Qlippoth;
  - Ōmukade, Onryo, Orochi, Rokurokubi, Kasa-/Chouchin-Obake, Kuchisake-Onna, Pixiu, Nue, Polong, Popobawa, Rompo, Bugul Noz, Pyrogeist, Quintessivore e altri.
- **Organizzazioni** (dentro i nomi tradotti): Ninth Army, Scarlet Triad, Onyx Alliance, Iron Ring, Screaming Grub, Bloody Barber, Dispatch Disciple, Hungry Blade.
- **Red Queen:** titolo solo. **Berserker Ordulf:** «berserker» è un prestito.

## Comandi eseguiti
- Test dei nomi (`creatureNameLots`, `creatureNames.unique`, `creatureOriginal`, `summonLocalization`, `--maxForks=2`):
  - verdi a ogni giro;
  - un rosso al primo giro (Nyktera e Ostovite doppi), corretto;
  - lotto 5 = 0.
- test:guardie (`--skip-audit`, con `aspetta-pc-libero.sh`):
  - prima giro: verde in 345 s;
  - dopo la revisione (commit 1c4de5ac7): verde in 302 s.

## Checklist
Lavoro di soli dati di traduzione. Righe 1, 4-7, 9, 11, 13 e 15: n.a. (nessun codice né regola di gioco).
- **2 sì**: nomi in IT, chiavi EN.
- **3 sì**: niente slug a schermo.
- **8 n.a.**: stessa funzione di resa su desktop e mobile.
- **10 sì**: i conteggi vengono dal test e da `Object.keys`.
- **12 no**: advisor non consultato.
- **14 sì**: test dei nomi lanciati.
- **16 sì**: guardia dei doppioni verde.

## Test visti rossi prima del fix
Nessun codice cambiato. Il test del lotto contava 407 nomi prima e 0 dopo.

## Non verificato
- Resa a schermo nel browser (archivio GM, evocazioni): non aperta.
- Genere di Nixie Gioiosa.
