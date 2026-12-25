# Revisione #482 — evocazioni E07-E10 (claude/evocazioni-e07-e10)

File: `src/data/i18n/creatures-evoc-texts/e07.it.json`, `e08`, `e09`, `e10` (riga = numero voce + 7).
Metodo: stessi controlli automatici di #480/#481 su tutte le 563 voci (dadi, CD, bonus, annotazioni, piedi→metri, tiri salvezza «su», controbilanciare, Seguire Tracce, residui inglesi, nomi delle creature, maiuscole delle condizioni, esiti) più lettura a mano di 21 voci (e07 #4, 15, 60, 100, 130, 141; e08 #10, 40, 46, 61, 75, 110, 144, 146; e09 #20, 44, 60, 94, 110, 116; e10 #10, 12, 21, 23, 29, 46, 52, 69, 85, 90, 130) e grep mirati.

## Esito: 0 alte, 0 medie, 1 bassa

Controlli puliti: niente unità imperiali, tiri salvezza sempre «su», nessun residuo inglese, dadi/CD/annotazioni intatti. Le differenze numeriche segnalate dallo script sono tutte conversioni corrette (penalità di Velocità –10/–15/–20 ft → –3/–4,5/–6 m, Flight Commander +20 ft → +6 m); Engulf (Swarm Form) e07:13 aggiunge «CD 27» dal manuale, come dichiarato. Le voci lette sono fedeli e scorrevoli. I modi dei soffi usano già la sola iniziale maiuscola («Gas paralizzante», «Gas indebolente», «Gas rallentante»), come la scelta del coordinatore. Glyph of warding → «Trappola Runica» (e08:82) è il nome Remaster corretto.

### B1 — «Tiro salvezza tiro salvezza» raddoppiato in E10
- e10:19 #12 Blinding Sickness
- e10:36 #29 Daemonic Pestilence
- e10:67 #60 Atrophic Plague
- e10:76 #69 Timberweb Toxin
- e10:107 #100 Amnesia Venom

Il report del delegato dice che il doppione segue «i lotti precedenti», ma E1-E9 non lo hanno mai (0 casi; per esempio e07:22 Osyluth Venom «Tiro salvezza su Tempra CD 25», e anche e08 e10:137 hanno la forma semplice). Nei testi già uniti c'è un solo caso isolato (creatures-bestiary-texts/lotto-2). Proposta: «Tiro salvezza su Tempra CD N» come nel resto dei lotti E.

## Note (non rilievi)
- **Maiuscole delle condizioni:** qui il delegato segue l'inglese voce per voce (minuscole dove l'inglese è minuscolo: e08:68, e08:151, e08:153, e09:123, e10:19, e10:28, e10:30, e10:36, e10:76, e10:92 ecc.), coerente con trad-evocati.md §6 «come nell'inglese». In qualche voce mette la maiuscola anche dove l'inglese è minuscolo (e07:22 «Infiacchito 1» allo stadio 2, e10:17 «Rallentata 1»): va bene. Nella #480 avevo proposto la maiuscola anche per condizioni con valore minuscole in inglese (e06:116): se il coordinatore sceglie «come nell'inglese», quel singolo caso della #480 cade.
- **Colpo Potente:** «arma +2 sacra a colpo potente» (e09) segue i lotti T/N; nei testi già uniti la runa compare in almeno sei forme («+1 colpo potente», «con», «di», «a», «del Colpo Potente»…). Nessun rilievo qui; per lo stesso motivo il rilievo B3 della #480 («con colpo potente» → «del Colpo Potente») è facoltativo: serve una regola unica, da decidere una volta.
- **Salty Clutch (e09:101 #94):** «Restrained on a critical success» è anche nel manuale (Lost Omens High Seas): la resa fedele è giusta, non è un errore di estrazione da correggere.
- **Strike as One (e10:59 #52):** «8d8+12» non verificato sui manuali (creatura non trovata nei .txt); lasciato come segnalato dal delegato.
- Minuscola dopo «Successo:» (e07 32, e08 34, e09 50, e10 30; 0 maiuscole): come gli altri lotti E e MC; trad-evocati.md:109 dice maiuscola (nota già data in #480/#481).

## Non verificato
- Lettura a mano solo a campione (circa 30 voci su 563); il resto coperto dai controlli automatici.
- I 30 termini nuovi non li ho rivalutati: sono approvati dall'utente.
- Niente test né controlli nel browser (revisione in sola lettura).
