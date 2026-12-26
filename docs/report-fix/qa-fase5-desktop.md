# QA fase 5 — desktop 1440x900

- Sessione: QA fase5 desktop (ex riserva-03); coordinatore Coord-A.
- Branch/punta: lavoro/fase5 `22bcea6e`. Dev server: porta **5181** (avviato da me; vedi stato in fondo).
- Viewport 1440x900, un solo Chromium (Playwright 1.64.1), lingua IT.
- PG: seminati in localStorage da JSON derivati da `scripts/qa/fixtures/F-guerriero-monk-dedication-L16.json` (classId/livello/talenti cambiati, equipaggiamento vuoto): `QA5 p1-mago-campione`, `p2-guerriero-l2`, `p3-animista-l10/l20`, `p4-alchimista-l1/4/12/18`, `p5-alchimista`, `p6-esemplare-l1/l2`, `p8-taumaturgo-l1`. Gli oggetti (armatura, armi) sono aggiunti dall'interfaccia (Regala).
- Script e screenshot: scratchpad della sessione `.../scratchpad/qa/` (`shots/`).

### P1 — B385: Mago + Dedizione del Campione, Cotta di Maglia, CA
- Esito: OK
- Passi: 1) PG Mago L2 con `champion-dedication` (slot di classe L2, scelte interne non fatte); 2) tab Difesa: riga competenze mostra Leggera T +4, Media T +4, Pesante +0; 3) "Equipaggia armatura" → Cotta di Maglia → Regala.
- Atteso / osservato: CA con armatura media addestrata (10 + 4 oggetto + 4 addestrato (livello 2 + 2) = 18) / CA 18 (prima dell'armatura 14); `armorProficiencies` salvato: unarmored/light/medium = trained; "Media T +4" in scheda. Velocità 30→25 ft per penalità armatura (FOR 12 sotto il requisito): coerente.
- Screenshot: shots/p1-dopo-armatura.png
- File sospetto: n.d.
- Gravità: —

### P2 — B386: Guerriero L2, Dedizione del Guerriero non selezionabile
- Esito: OK
- Passi: 1) Guerriero L2 senza talenti; 2) apro lo slot "Talento di classe" del livello 2 (idx 1 dei 11 slot di classe); 3) cerco "Dedica", "Fighter Dedication", "Dedizione del Guerriero", "Guerriero".
- Atteso / osservato: nessuna "Dedizione del Guerriero" (traduzione di Fighter Dedication) / nell'elenco compaiono solo le 4 dedizioni "del Guerriero a Due Armi / Alato / Spirituale / Magico" (altri archetipi); "Fighter Dedication" 0 risultati; nessuna voce esatta "Dedizione del Guerriero" negli slot idx 1..10.
- Screenshot: n.d. (shots/p2-slot1.png)
- File sospetto: n.d.
- Gravità: —

### P3 — Animista L10 / L20: slot da apparizione, Avatar nel 10° rango
- Esito: OK (con nota di scenario)
- Passi: 1) PG Animista L10 e L20 seminati; 2) tab Incantesimi: senza apparizione legata la sezione «Incantesimi delle apparizioni» NON compare (per costruzione: `processApparitionSpellcasting` crea la voce solo se il repertorio ha incantesimi); 3) seminato `animistApparitions.boundApparitions=['crafter-in-the-vault']` e ricaricato; 4) letto `spellcasting.apparitionEntry.spellSlots` e la sezione in scheda.
- Atteso / osservato: L10 = 2,2,2,1,1 (ranghi 1-5) / `{1:2,2:2,3:2,4:1,5:1}`, sezione con ranghi 1-5, «Trucchetti (1/3)». L20 = 2 nei ranghi 1-8, 1 nel 9°, 1 nel 10° / `{1..8:2, 9:1, 10:1}`, «Trucchetti (1/4)», rango 10 con «Avatar» in coda all'elenco (L20 con Avatar già nel repertorio, B396). Prestigio: grado Esperto a L10, Leggendario a L20.
- Screenshot: shots/p3-animista-l10-app.png, p3-animista-l20-app.png
- File sospetto: n.d.
- Gravità: —
- Nota: un Animista L10 senza apparizione legata non mostra nessuna sezione apparizioni né i suoi slot (è voluto dal codice; l'utente vede solo la scelta «Pratica animista — scelta» nel piano livelli).

### P4 — Alchimista L1/4/12/18: bombe, danno e scoppio
- Esito: OK
- Passi: 1) PG Alchimista L1/L4/L12/L18 con INT portata a 18 (+4) da `abilityBoosts` (con INT 10 un «+ Int» sarebbe +0 e non si vedrebbe); 2) clic sul nome classe → modale Alchimista → tab «Bombe alchemiche»; 3) lettura di «Danni» e «Spargimento»; 4) L12 con `expanded-splash` (toggle `alchemist:expanded-splash` spento e acceso), senza Bomber.
- Atteso / osservato: Danni Nd6 senza «+ Int», scoppio 1/2/3/4 / L1 «1d6», scoppio 1 (5 ft); L4 «2d6», 2; L12 «3d6», 3; L18 «4d6», 4 (INT 18: nessun «+ 4»). Expanded Splash spento: scoppio 3 (5 ft); acceso: scoppio 7 (10 ft) = 3 del tipo + 4 Int, come atteso. Intestazione scheda «Bombe alchemiche (Nd6)» coerente.
- Screenshot: shots/p4-L1-int18.png … p4-L12-int18-expanded-on.png
- File sospetto: n.d.
- Gravità: —
- Nota (cosmetica, fuori lista): nella stessa tab compare «Spargimento» per il valore e «Spruzzo Esteso (10 ft, +Int allo spruzzo)» per il toggle del talento: due termini italiani per «splash» nello stesso pannello.

### P5 — Armi: Fiala di Acido (Inferiore/Moderata/Maggiore), Spada Lunga +2, Bastone di Nyctessa
- Esito: OK per il bonus al colpire; 1 anomalia di visualizzazione fuori obiettivo (vedi «Danni 0d0»)
- Passi: 1) Alchimista L5 (FOR +1, DES +0), tab Armi → «+ Aggiungi arma» → Regala per le tre fiale, la Spada Lunga (EN Longsword) e il Bastone di Nyctessa (tutte impugnate, `wielded.hands:1`); 2) letto «Tira attacco: +N» di ogni card; 3) aperta la finestra dadi dal pulsante e premuto «Attacco» (e «Danno»): letto il modificatore in `.dice-box-info`; 4) Opzioni arma della Spada Lunga → Runa Potenza +2 → Regala, riletto card e finestra.
- Atteso / osservato: base Alchimista L5 addestrato = +7 (5 + 2 + 0). Fiala Inferiore +7 (bonus oggetto 0) / card +7, finestra +7 ✓; Moderata +8 / card +8, finestra +8 ✓; Maggiore +10 / card +10, finestra +10 ✓. Spada Lunga senza runa +1 (non addestrata, FOR +1), con Potenza +2 → +3 / card +3, finestra +3 ✓ (nome diventa «+2 Spada Lunga»: `runes.potencyRune:2`). Bastone di Nyctessa (senza runa) +8 = 7 + FOR 1, nessun +2 / card +8, finestra +8 ✓. Nota: in italiano la Longsword si chiama «Spada Lunga» (nel playbook figura «Spadone»).
- Screenshot: shots/p5-armi.png, p5-spada-runa2.png, p5-roll-*.png
- File sospetto: n.d. (per l'anomalia sotto: il rendering del danno della card arma delle bombe, `WeaponCard`/`weapon-card`; non ho cercato il file)
- Gravità: —
- Anomalia fuori lista (media/bassa): sulle card delle tre Fiale di Acido la riga «DANNI:» mostra **«0d0 fisico»**, mentre il tiro dal pulsante «Danno» nella finestra dadi dà «Tiro del danno: Fiala di Acido (…) (acido)» con totale 1 (1 danno flat da acido, `damage.dice:1, die:""` in Foundry). Il tipo e il valore sulla card non coincidono con il tiro. Non ancora nel registro (cercato «0d0»).

### P6 — Esemplare, immanenza di Bande della Prigionia (Bands of Imprisonment): resistenza mentale L1 / L2
- Esito: OK
- Passi: 1) PG Esemplare L1 e L2 seminati con `exemplarIkons = {selectedIkons:[Bands, Lama Scintillante, Cintura del Reggicielo], activeIkon: Bands}` (scintilla nelle Bande, immanenza attiva); 2) tab Difesa → «Resistenze e immunità»; 3) a L1 aperto anche il modale Esemplare (panoramica ikon, «Stato della Scintilla Divina: In Bande della Prigionia»).
- Atteso / osservato: L1 nessuna voce di resistenza (mezzo livello senza minimo = 0), L2 «Mentale 1» / L1 «Nessuna» (`resistances: []`); L2 una voce «Mentale 1» con `value:1`. Il bonus di stato +1 alla Volontà dell'immanenza resta (buff «Bands of Imprisonment (immanence)» +1 will a entrambi i livelli).
- Screenshot: shots/p6-esemplare-l1-difesa.png, p6-esemplare-l2-difesa.png, p6-esemplare-l1-modale.png
- File sospetto: —
- Gravità: —
- Anomalie cosmetiche fuori lista (italiano a schermo): (a) la voce di resistenza mostra «Bands of Imprisonment (immanence)» in inglese con UI italiana (`sourceName` in `exemplarImmanence.ts`; stesso nome inglese nei buff); (b) nel modale Esemplare, sotto ogni ikon, compaiono le chiavi grezze «anklets-bracers-circlet», «sword-knife-slashing-unarmed», «belt» (gruppi/slot dell'ikon non tradotti).

### P7 — B373: interruttore «Forma da battaglia attiva» nel pannello situazionale
- Esito: OK
- Passi: 1) riuso il Mago L2 + Cotta di Maglia di P1 (velocità 25 ft, Furtività −2 per armatura rumorosa/penalità), libro degli incantesimi vuoto: pannello situazionale assente, velocità 25 ft; 2) aggiungo «Animal Form» (id `wp09USMB3GIW1qbp`, tratto polimorfismo) a `wizardSpellbook.spells` e ricarico: compare «Effetti situazionali → Forma da battaglia attiva · spento»; 3) attivo l'interruttore (clic sul checkbox); 4) lo spengo.
- Atteso / osservato: senza fonte di polimorfismo nessun interruttore; con fonte e armatura con penalità compare; da attivo la penalità di armatura sparisce / velocità 25→30 ft, Furtività −2→+0 (Atletica +1 e Acrobazia +0 invariate: la cotta di maglia ha penalità −2 solo dove la prova la riceve); badge «1» e stato «ATTIVO»; `manualBattleForm:true` salvato; da spento torna 25 ft e Furtività −2. **La CA resta 18** (l'effetto della forma da battaglia è solo ignorare penalità di prova e riduzione di velocità dell'armatura: la CA non cambia, coerente con la regola; l'ipotesi «cambia CA/attacco» del brief non si applica).
- Screenshot: shots/p7-A-senza-fonte.png, p7-B-prima.png, p7-C-on.png
- File sospetto: —
- Gravità: —
- Non verificato: la Forma Selvatica del Druido (`isInWildShapeBattleForm`) che nasconde l'interruttore; la comparsa dell'interruttore con armatura SENZA penalità (non deve comparire).

### P8 — Taumaturgo L1: Arcano/Natura/Occultismo/Religione addestrate, finestra addestramento abilità
- Esito: OK
- Passi: 1) PG Taumaturgo L1 (INT 10) seminato; 2) letto il riquadro Abilità e `skills` salvato; 3) aperta la finestra «Addestramento abilità» dal piano livelli (riga «ADDESTRAMENTO ABILITÀ», livello 1).
- Atteso / osservato: le quattro abilità addestrate e nessuno slot libero in più / scheda: Arcano A +3, Natura A +3, Occultismo A +3, Religione A +3 (Società N +0, Acrobazia N +0); salvati Arcana/Nature/Occultism/Religion + «Esoteric Lore» trained, nessun `classSkillChoice`. Finestra: «Slot abilità classe 3, Bonus INT +0, Slot totali 3, Selezionate 0/3», sezione «Abilità dalla Classe: Arcano, Natura, Occultismo, Religione» (fisse) e l'elenco di tutte le abilità per le scelte aggiuntive: nessuno slot gratuito in più (3 = 3 + INT 0).
- Screenshot: shots/p8-scheda.png, shots/p8-finestra.png
- File sospetto: —
- Gravità: —
- Nota: nell'elenco «Scegli abilità aggiuntive» compaiono anche Arcano, Natura, Occultismo e Religione (le quattro già fisse della classe); non ho verificato se siano disabilitate/segnate come già addestrate (possibile cosmetico).

## Console
Nessun `pageerror` né errore dell'app in tutte le sessioni (`console.log` del kit). Solo: warning `[proficiency]` noti dei validatori dev (Taumaturgo/Spadaccino: gradi d'arma a L5/L6/L13/L14 «usually level 7+/15+», ripetuti 27 volte) e il meta `apple-mobile-web-app-capable` deprecato.

## Anomalie fuori lista (non indagate)
1. Card Fiala di Acido: «DANNI: 0d0 fisico» sulla riga arma, mentre il tiro dà 1 acido (P5; media/bassa).
2. Italiano a schermo: «Spruzzo Esteso» vs «Spargimento» nello stesso pannello Bombe (P4); «Bands of Imprisonment (immanence)» in inglese tra le resistenze e le chiavi grezze «anklets-bracers-circlet», «sword-knife-slashing-unarmed», «belt» nel modale Esemplare (P6) (cosmetiche).
3. «Longsword» in italiano è «Spada Lunga» (non «Spadone» come in LEZIONI-AGENTI.md: da correggere la lezione, non l'app).

## Non verificato
- Forma Selvatica del Druido e armatura senza penalità per l'interruttore di P7; Bomber/Calculated Splash per lo scoppio (solo tipo + Expanded Splash come da brief); l'Animista a L10 con più apparizioni legate; sola lettura del modale Animista (le apparizioni sono state legate da JSON, non dall'interfaccia); viewport diversi da 1440x900; mobile (altra sessione).
- Il Mago di P1 ha le scelte interne della Dedizione del Campione (divinità, causa, abilità) non fatte: la CA era già corretta così.

## Stato di chiusura
- Dev server porta 5181: avviato da questa sessione, da fermare a fine report. Chromium chiuso da `done()` in ogni script (nessun Chromium residuo atteso).
- Script/screenshot: `C:\Users\sacri\AppData\Local\Temp\claude\0a40d0c885f121c4\cf175e71-49d5-4035-b13b-513fe662d31b\scratchpad\qa\` (`shots/`, `p1..p8*.mjs`, `gen.mjs`).
