import { describe, expect, it } from 'vitest';
import { copiedFromEnglish, creatureTextIssues } from './creatureTextGuards';
import { creatureDescriptionFiles, creatureTextFiles } from './creatureTextSources';
import { loadSummonTexts, summonTextIt } from './summonTexts';

describe('creatureTextIssues: i controlli sui testi tradotti', () => {
    it('unità imperiali nell\'italiano: piedi, «4-foot», libbre, ft, pounds', () => {
        for (const bad of ['Lungo 4 piedi.', 'Un serpente di 4-foot.', 'Pesa 20 libbre.', 'Portata 30 ft.', 'Pesa 2 pounds.', 'Sono 10 lb.', 'La zampa è un foot lungo.']) {
            expect(creatureTextIssues('x', bad).join(' ')).toContain('unità non metriche');
        }
        // decisione utente 2026-12-06: anche pollici, once, galloni, pinte, iarde e gradi Fahrenheit
        for (const bad of ['Lungo 6 pollici.', 'Larga 6 inches.', 'Pesa 4 once.', 'Contiene 2 galloni.', 'Beve 1 pinta di birra.', 'Corre 3 iarde.', 'Fa 70° F.', 'A 90 gradi Fahrenheit.']) {
            expect(creatureTextIssues('x', bad).join(' ')).toContain('unità non metriche');
        }
        expect(creatureTextIssues('x', 'Lungo 1,2 m, pesa 5 kg.')).toEqual([]);
        expect(creatureTextIssues('x', 'Lungo 15 cm, pesa 120 g, contiene 8 L, fa 21 °C.')).toEqual([]);
        // «piede» da solo, parte del corpo, non è una misura
        expect(creatureTextIssues('x', 'Ha un piede palmato.')).toEqual([]);
    });

    it('le misure dell\'originale devono comparire convertite', () => {
        expect(creatureTextIssues('It is 4 feet long.', 'È lungo.')).toHaveLength(1);
        expect(creatureTextIssues('It is 4 feet long.', 'È lungo 1,2 m.')).toEqual([]);
        expect(creatureTextIssues('Weighs 30 pounds.', 'Pesa tanto.')).toHaveLength(1);
        expect(creatureTextIssues('Weighs 30 pounds.', 'Pesa 15 kg.')).toEqual([]);
        expect(creatureTextIssues('Flies for 3 miles.', 'Vola molto.')).toHaveLength(1);
        expect(creatureTextIssues('Flies for 3 miles.', 'Vola per 5 km.')).toEqual([]);
    });

    it('resti di annotazioni e dadi diversi', () => {
        expect(creatureTextIssues('x', 'Danno @Damage[1d6[fire]]')).not.toEqual([]);
        expect(creatureTextIssues('x', '<p>Testo</p>')).not.toEqual([]);
        expect(creatureTextIssues('Deals 1d6 damage.', 'Infligge 1d8 danni.')).toEqual(['i dadi non sono gli stessi dell\'originale']);
        expect(creatureTextIssues('Deals 1d6 damage.', 'Infligge 1d6 danni.')).toEqual([]);
        // dado attaccato al verbo nell'inglese della fonte (tranche 2 l35)
        expect(creatureTextIssues('It deals4d6+13 piercing damage.', 'Infligge 4d6+13 danni perforanti.')).toEqual([]);
        expect(creatureTextIssues('x', '')).toEqual([]);
    });

    it('articolo attaccato al nome dopo l\'etichetta dell\'esito (PR #470: «lacreatura», «ilbersaglio», «lavoce»)', () => {
        // testo vecchio di t04 (Abrikandilu, Ugly Mirror e simili): deve fallire
        for (const bad of ['Successo: lacreatura è Spaventata 1.', 'Fallimento critico: ilbersaglio è Accecato.', 'Successo critico: lavoce non funziona.', 'Fallimento: lospirito fugge.']) {
            expect(creatureTextIssues('x', bad).join(' ')).toContain('articolo attaccato dopo l\'esito');
        }
        // testo corretto: deve passare
        for (const good of ['Successo: la creatura è Spaventata 1.', 'Fallimento critico: il bersaglio è Accecato.', 'Successo critico: la voce non funziona.', 'Fallimento: lo spirito fugge.', 'Successo: l\'effetto termina.']) {
            expect(creatureTextIssues('x', good)).toEqual([]);
        }
    });

    it('maiuscola dopo l\'etichetta dell\'esito (evocati lotti 1-4: «Successo: La creatura…»), condizioni e nomi propri esclusi', () => {
        for (const bad of ['Successo: La creatura è Spaventata 1.', 'Fallimento critico: Il bersaglio è Accecato.', 'Successo critico: Nessun effetto.', 'Fallimento: Come il fallimento, ma 2 round.', 'Successo: L\'effetto termina.']) {
            expect(creatureTextIssues('x', bad).join(' ')).toContain('maiuscola dopo l\'esito');
        }
        for (const good of ['Successo: la creatura è Spaventata 1.', 'Successo critico: nessun effetto.', 'Fallimento: Nauseata 2.', 'Fallimento critico: Impreparato fino al suo prossimo turno.', 'Successo: l\'effetto termina.']) {
            expect(creatureTextIssues('x', good)).toEqual([]);
        }
    });

    it('Retributive Strike è sempre «Colpo Punitivo»; «Colpo Retributivo» è vietato (decisione utente 2026-12-04)', () => {
        expect(creatureTextIssues('Retributive Strike', 'Colpo Retributivo')).toEqual(['resa vietata di Retributive Strike: si scrive «Colpo Punitivo»']);
        expect(creatureTextIssues('x', 'Usa il suo Colpo Retributivo.')).toEqual(['resa vietata di Retributive Strike: si scrive «Colpo Punitivo»']);
        expect(creatureTextIssues('Retributive Strike', 'Colpo Feroce')).toEqual(['Retributive Strike senza «Colpo Punitivo»']);
        expect(creatureTextIssues('Retributive Strike', 'Colpo Punitivo')).toEqual([]);
        expect(creatureTextIssues('Exalted Retributive Strike', 'Colpo Punitivo Esaltato')).toEqual([]);
    });

    it('niente tratti di allineamento nelle liste di tratti fra parentesi (QA n242: Bone Ship «(Divino, Malvagio)»)', () => {
        for (const bad of ['(Divino, Malvagio) La nave d\'ossa non è mossa da una singola mente.', '(Aura, Divino, Buono, Guarigione) 15 m.', '(Malvagio) Effetto.', '(Concentrazione, Legale) Effetto.', '(Caotico, Divino) Effetto.', '(Neutrale) Effetto.',
            // revisione #519: «Male» (Sacrilegious Aura di e07/e10) e le forme flesse nelle liste di almeno due voci
            '(Aura, Divino, Male) 9 m.', '(Bene, Divino) Effetto.', '(Divino, Malvagia) Effetto.', '(Buona, Divino) Effetto.', '(Caotici, Divino) Effetto.']) {
            expect(creatureTextIssues('x', bad).join(' ')).toContain('tratto di allineamento');
        }
        for (const good of ['(Divino) La nave d\'ossa non è mossa da una singola mente.', '(Divino, Sacro, Incapacitazione, Luce) Raggio.', '(Sacrilego) Effetto.', 'Una creatura buona morsa dal segugio.', 'Effetto: Manipolare la Fortuna (Buona)', 'Colpisce i bersagli malvagi (o caotici).', 'Sapienza (Legge) +12', '(Malvagia) Effetto.']) {
            expect(creatureTextIssues('x', good)).toEqual([]);
        }
    });

    it('copiato dall\'inglese', () => {
        expect(copiedFromEnglish('The wolf bites.', 'The wolf bites.')).toBe(true);
        expect(copiedFromEnglish('The wolf bites.', 'Il lupo morde.')).toBe(false);
        expect(copiedFromEnglish('1d6 +2', '1d6 +2')).toBe(false);
    });
});

describe('testi delle creature: tutti i file tradotti', () => {
    it('le descrizioni (creatures-descriptions) non hanno unità non metriche, resti di annotazioni né dadi sbagliati', () => {
        const bad = creatureDescriptionFiles().flatMap(file => file.batch.entries.flatMap(entry => creatureTextIssues(entry.en, entry.it).map(issue => `${file.path} · ${entry.name}: ${issue}`)));
        expect(bad).toEqual([]);
    });

    it('i testi di capacità di tutti i lotti (evocati, bestiario, mc, extra) rispettano gli stessi controlli', () => {
        const bad = creatureTextFiles('all').flatMap(file => file.batch.entries.flatMap(entry => creatureTextIssues(entry.en, entry.it).map(issue => `${file.path} · ${entry.name}: ${issue}`)));
        expect(bad).toEqual([]);
    });

    it('Mindfog Aura del seugathi: la resa che arriva all\'app ha la portata in metri (20 feet = 6 m)', async () => {
        await loadSummonTexts();
        const it = summonTextIt('(Mental) 20 feet. A creature that starts its turn in the aura must succeed at a will save DC 21 or become Confused for 1 round; on a success, that creature is temporarily immune for 1 minute. A seugathi can suppress or activate this aura as a single action with the concentrate trait.');
        expect(it).toMatch(/^\(Mentale\) 6 m\. Una creatura/);
    });

    it('nessuna voce tradotta è identica all\'originale, e nessuna chiave compare in due file dello stesso insieme', () => {
        // (insieme, tetto): i lotti già in uso hanno qualche voce lasciata uguale a posta (nomi propri, formule): il tetto non può crescere
        for (const [files, ceiling] of [[creatureTextFiles('all'), 5], [creatureDescriptionFiles(), 0]] as const) {
            const copied = files.flatMap(file => file.batch.entries.filter(entry => copiedFromEnglish(entry.en, entry.it)).map(entry => `${file.path} · ${entry.name}`));
            expect(copied.length).toBeLessThanOrEqual(ceiling);
        }
        const seen = new Map<string, string>();
        const repeated: string[] = [];
        for (const file of creatureDescriptionFiles()) {
            for (const entry of file.batch.entries) {
                const key = entry.en.replace(/\s+/g, ' ').trim();
                if (seen.has(key) && seen.get(key) !== file.path) repeated.push(`${entry.name}: in ${seen.get(key)} e ${file.path}`);
                seen.set(key, file.path);
            }
        }
        expect(repeated).toEqual([]);
    });
});
