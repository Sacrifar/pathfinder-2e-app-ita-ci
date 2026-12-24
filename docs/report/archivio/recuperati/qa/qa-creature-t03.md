# QA n237: creature T3 (testi delle capacità MC fino a Zephyr Hawk) e fix dei fuori lista n234-n236

Base `lavoro/migliorie-6` a `6073353ed`, worktree `qa-login-k-435400` (branch locale `claude/qa-creature-n234`, fast-forward, nessun commit). Server 5181 riavviato su quella testa. Archivio del GM (`/gm/monsters?tab=archive`), in italiano, a 1440×900 e a 375×812. L'archivio non chiede login e non ho scritto nulla nel cloud.

## Esito

**0 DIF, 0 NP.** Righe fatte: 14 su 14 (6 di A, 7 di B, 1 di campione), tutte a 1440 e a 375. A ogni larghezza: `document.scrollWidth` uguale alla viewport (1432 o 375), nessun elemento della scheda oltre il bordo destro, nessun `scrollWidth > clientWidth` con overflow non visibile.

### A. `creature-t03.md`, «Da ricontrollare nel browser»

| # | Ricetta | 1440 | 375 | Esito |
|---|---|---|---|---|
| A1 | **Ratto di Cenere** (MC, riga 0). Esalazioni Fetide è uguale al testo atteso, carattere per carattere: «(Aura, Fuoco) 1,5 m. Una creatura che entra nell'aura o vi inizia il suo turno deve riuscire in un tiro salvezza di Tempra CD 22 o diventare Nauseata 1. Tutto ciò che si trova nell'aura, compreso il ratto di cenere, è Occultato dal fumo.» Visione nel Fumo: «La creatura ignora la condizione Occultato causata dal fumo.» **Sensi, immunità e debolezze sono a schermo in italiano**: Percezione «(scurovisione; visione nel fumo)»; «Immunità: sanguinamento, fuoco, paralizzato, veleno, effetti di sonno»; «Debolezze e valori: freddo 5, acqua 5». La descrizione (sezione DESCRIZIONE, da aprire) resta in inglese, «These oversized rodents are made of smoldering charcoal…»: è nota (lotti D) e non è un DIF | OK | OK | OK |
| A2 | **Megera del Mare** (MC). Congrega: «(Mentale, Occulto) Una megera del mare aggiunge Forma Umanoide, Maledizione del Marinaio e Camminare sull'Acqua agli incantesimi della propria congrega. La sua CD degli incantesimi quando guida una congrega è 20. Congrega» (testo identico) | OK | OK | OK |
| A3 | **Ratto Mannaro** (MC). Cambiare Forma inizia con «(Concentrazione, Polimorfismo, Primordiale) Umano Mischia pugno +10 Danni 1d4+2 contundenti Ratto Taglia Piccola Velocità 9 m, scalare 3 m Il licantropo assume la sua forma umanoide, ibrida o animale.» Il dado 1d4+2 è cliccabile (43×18 px a 1440, 55×40 px a 375): apre la finestra «Ratto Mannaro: Cambiare Forma - 1d4+2» con un totale | OK | OK | OK |
| A4 | **Sciame di Fate dei Denti** (MC). Fare Leva contiene «deve riuscire in una prova semplice CD 5 per Lanciare un Incantesimo, a meno che l'incantesimo non abbia il tratto Celato» e finisce con «Effetto: Strappo di Denti» | OK | OK | OK |
| A5 | **Driade** (MC, riga 0). Dipendente dall'Albero: «Una driade è legata a un grande albero. Se resta a più di 90 m da esso per 24 ore o più, ottiene gli aggiustamenti Debole finché non vi fa ritorno. Può eseguire un rituale di 24 ore per legarsi a un nuovo grande albero.» (identico) | OK | OK | OK |
| A6 | **Falco Zefiro** (MC). La riga Monster Core è la seconda: la prima è «Falco Zefiro Debole (PFS 1-24)». Attacco Rotante inizia con «Il falco zefiro Vola fino a metà della sua Velocità, effettua due Colpi d'ala» | OK | OK | OK |

### B. `fix-fl-creature.md`, «Da ricontrollare nel browser»

| # | Ricetta | 1440 | 375 | Esito |
|---|---|---|---|---|
| B1 | **Verme Bentonico**. Nella capacità del veleno: «Stadio 1 3d6 danni da veleno e Maldestro 2 (1 round) Stadio 2 4d6 danni da veleno e Maldestro 2 (1 round) Stadio 3 6d6 danni da veleno e Maldestro 2 (1 round)». Nessun «maldestro» minuscolo nella scheda | OK | OK | OK |
| B2 | **Kappa** (MC). Ciotola sulla Testa contiene «Se un kappa è Afferrato, Trattenuto o Stordito, un'altra creatura può tentare di rovesciare l'acqua» | OK | OK | OK |
| B3 | **Guerriero Coboldo** (MC, riga 0, senza parentesi). Zampettare: «Requisiti Il guerriero coboldo è adiacente ad almeno un nemico Effetto Il guerriero coboldo si Muove fino alla sua Velocità più 1,5 m e ottiene un bonus di circostanza di +2 alla CA contro le reazioni…». Attacco Furtivo: «La creatura infligge 1d4 danni extra di precisione alle creature Impreparate.» | OK | OK | OK |
| B4 | **Guerriero Coboldo (BB)** (riga 2). Attacco Furtivo: «La creatura infligge 1d4 danni extra alle creature che hanno la condizione Impreparato.», senza «di precisione» | OK | OK | OK |
| B5 | **Jinkin di Pathfinder #196**. Cerca «jinkin», poi filtro «Fonte» = «Pathfinder #196: The Summer That Never Was» (l'opzione si chiama così): 2 risultati. Riga «Jinkin» (liv. 1). Attacco Furtivo: «La creatura infligge 1d6 danni extra di precisione alle creature Impreparate. Attacco Furtivo». Filtro azzerato dopo la prova | OK | OK | OK |
| B6 | **Drago Diabolico (Adulto)** (riga 3). I danni dei Colpi, letti dal `title` della riga di danno (a schermo il tipo è un'icona con `title` e `aria-label` in italiano): Fauci «3d12+11 perforante più 2d6 fuoco»; Artigli «3d8+11 perforante più 2d6 fuoco più Afferrare»; Coda «3d8+11 contundente più 2d6 fuoco più Sgambettare». Barra «Aggiustamento» → «Élite»: l'anteprima mostra «Danno: Fauci 3d12+11 perforante più 2d6 fuoco → 3d12+13 perforante più 2d6 fuoco» (Artigli e Coda passano a 3d8+13). Chiusa con «Annulla», senza salvare. Noti e non DIF: «8d6 mental damage» e «16d6 fire damage» nell'anteprima, testi di Pungiglione dell'Inferno e Soffio di Fuoco Infernale | OK | OK: anteprima senza tagli | OK |
| B7 | **Nomi dell'elenco**. «veterano» → «Veterano Biloko», «Veterano Biloko (1-16)». «predone» → «Predone Biloko». «bambola» → «Bambola Vincolata all'Anima (Caotico Malvagio)», «(Caotico Buono)», «(Caotico Neutrale)», «(Legale Buono)», «(Legale Neutrale)», «(Legale Malvagio)», «(Neutrale Buono)», «(Neutrale Malvagio)», «(Neutrale)». «(Neutrale)» è in fondo alla lista virtualizzata: 24 risultati, si vede dopo lo scroll. Qualificatori di carattere al femminile: «(Gentile)», «(Coraggiosa)», «(Buona)», «(Timida)»… «arcidrago cornuto» → «Arcidrago Cornuto», «Arcidrago Cornuto (Incantatore)». «arcidrago adamantino» → «Arcidrago Adamantino» (più «(Incantatore)»). «armatura di cuoio» → «Armatura di Cuoio Animata», «Armatura di Cuoio Animata (4-99)». «sciame di ragni» → «Sciame di Ragni Debole», «Sciame di Ragni». «essiccata» → «Mano Strisciante Gigante Essiccata». «coccodrillo» → «Coccodrillo», «Coccodrillo Mannaro», «Coccodrillo Ghoul», «Coccodrillo Scheletrico» | OK | OK: pagina 375 | OK |

### C. Campione

| # | Ricetta | 1440 | 375 | Esito |
|---|---|---|---|---|
| C1 | **Campione T3** (righe MC, liv. 2-3): Mago Bambola (MC2), Wight, Unicorno, Vespa Gigante, Vipera Gigante e Uomo Serpente Zyss. Più le 6 creature di A. Su ogni scheda, per tutti i `p.gm-action-text`, ho cercato due cose. (a) Parole inglesi: Trigger, Effect, Requirements, the, and, feet, damage, save, DC, Strike… (b) Condizioni minuscole: 34 forme, da accecato/a a sbilanciato/a. Trovata una sola occorrenza: Wight, Rancore Corruttore, «…si rialza come wight dopo 1d4 round, controllato dal wight che…». È un participio descrittivo: anche l'inglese dice «controlled by the wight», minuscolo. Nessuna distanza in ft, feet o piedi; nessun taglio | OK | OK | OK |

## Fuori lista (bassi, da valutare)

- FL-1: **Ratto di Cenere, descrizione in inglese.** Passi: cerca «Ratto di Cenere», apri la riga Monster Core, clicca «DESCRIZIONE». Atteso: testo italiano. A schermo: «These oversized rodents are made of smoldering charcoal…». È noto, lotti D: lo riporto solo per completezza.
- FL-2: **Very Drunken Jinkin (Pathfinder #196), testo e nome in inglese.** Passi: cerca «jinkin», filtro Fonte su #196, apri «Very Drunken Jinkin» (liv. −1). Atteso: nome e capacità in italiano. A schermo una capacità dice «The jinkins are inefficient with their actions and always spend one action each round to cackle, stumble in place, or otherwise perform ineffective antics.». Creatura di avventura, fuori dal Monster Core.
- FL-3: **Bambola Vincolata all'Anima (Sky King's Tomb)** (Pathfinder #193). Passi: cerca «bambola». Atteso: qualificatore tradotto (es. «(Tomba del Re del Cielo)», da approvare). A schermo «(Sky King's Tomb)».
- FL-4: **Soul-bound, due rese diverse.** Passi: cerca «Soulbound». Atteso: una sola resa. A schermo «Homunculus Legato all'Anima» (MC) e «Bambola Vincolata all'Anima». Forse è voluto: da confermare col glossario.
- FL-5: **Drago Diabolico (Adulto), anteprima Élite.** «8d6 mental damage» e «16d6 fire damage» sono in inglese. Sono noti (Hell's Sting, Hellfire Breath, lotti T successivi): li riporto solo per tracciarli.

## Dati e pulizia

- Nessun dato creato o cancellato. L'anteprima Élite è stata chiusa con «Annulla», senza salvare nel bestiario; nessuna sessione, nessuna scrittura nel cloud.
- Filtri azzerati, viewport tornata «desktop», lingua italiana su 5181. Nessun codice modificato; questo report non è committato.
