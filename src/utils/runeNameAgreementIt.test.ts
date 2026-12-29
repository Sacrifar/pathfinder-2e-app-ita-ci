/**
 * Nome composto di armi e armature in italiano, come la wiki del Remaster (pagina delle rune): nome base, rune fondamentali, rune di proprietà,
 * «+N» in fondo. Le rune-aggettivo si accordano col nome: «Mazza Poderosa +1», «Spadone Poderoso Infuocato +1», «Cotta di Maglia Resiliente
 * Superiore Resistente al Fuoco +2».
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { getArmor, getWeapons } from '../data/pf2e-loader';
import { loadContentTranslations } from '../data/i18n';
import { ARMOR_PROPERTY_RUNES } from '../data/armorRunes';
import { PROPERTY_RUNES } from '../data/weaponRunes';
import { getEnhancedArmorName } from './armorName';
import { agreeRuneNameIt, italianNounForm } from './runeNameAgreementIt';
import { getEnhancedWeaponName } from './weaponName';

beforeAll(async () => { await loadContentTranslations(); }, 120_000);

const it_ = { language: 'it' } as const;

describe('esempi della wiki', () => {
    it.each([
        ['Mazza', { potencyRune: 1, strikingRune: 'striking' }, 'Mazza Poderosa +1'],
        ["Spada d'Arme", { potencyRune: 1 }, "Spada d'Arme +1"],
        ['Spadone', { potencyRune: 1, strikingRune: 'striking', propertyRunes: ['flaming'] }, 'Spadone Poderoso Infuocato +1'],
        ["Spada d'Arme", { potencyRune: 2, strikingRune: 'striking', propertyRunes: ['flaming'] }, "Spada d'Arme Poderosa Infuocata +2"],
        ['Martello da Guerra', { potencyRune: 2, strikingRune: 'striking', propertyRunes: ['flaming', 'frost'] }, 'Martello da Guerra Poderoso Infuocato Gelido +2'],
    ] as const)('arma: %s %j → «%s»', (base, runes, name) => {
        expect(getEnhancedWeaponName(base, runes as never, undefined, it_)).toBe(name);
    });

    it('armatura: «Cotta di Maglia Resiliente Superiore Resistente al Fuoco +2»', () => {
        const fire = Object.values(ARMOR_PROPERTY_RUNES).find(r => r.nameIt === 'Resistente al Fuoco')!;
        expect(getEnhancedArmorName('Cotta di Maglia', { potencyRune: 2, resilientRune: 2, propertyRunes: [fire.id] }, undefined, it_))
            .toBe('Cotta di Maglia Resiliente Superiore Resistente al Fuoco +2');
    });

    it('il materiale sta tra parentesi dopo la cifra; senza potenziamento resta il resto', () => {
        expect(getEnhancedWeaponName("Spada d'Arme", { potencyRune: 1, strikingRune: 'striking' }, { material: 'coldIron', materialGrade: 'low' } as never, it_))
            .toMatch(/^Spada d'Arme Poderosa \+1 \(.+ di qualità bassa\)$/);
        expect(getEnhancedWeaponName("Guanti d'Arme", { strikingRune: 'greaterStriking' }, undefined, it_)).toBe("Guanti d'Arme Poderosi Superiori");
    });
});

describe('accordo', () => {
    it('ogni nome di arma e armatura del catalogo ha genere e numero giusti', () => {
        const forms: Record<string, Set<string>> = { ms: new Set(), fs: new Set(), mp: new Set(), fp: new Set() };
        for (const item of [...getWeapons(), ...getArmor()]) {
            const name = item.nameIt ?? item.name;
            const first = name.toLowerCase().split(/[\s(]/)[0];
            // Le finali regolari (-a femminile, -o maschile) non hanno bisogno dell'elenco
            const regular = first.endsWith('a') ? 'fs' : first.endsWith('o') ? 'ms' : '';
            if (italianNounForm(name) !== regular) forms[italianNounForm(name)].add(first);
        }
        const list = (form: string) => [...forms[form]].sort().join(' ');
        expect(list('mp')).toBe('cinturoni cuoi guanti ornamenti racconti vestiti');
        expect(list('fp')).toBe('biglie cesoie fasciature fiamme fibbie lame nocche pellicce piastre pistole placche punte ruote scaglie schegge spire tasche vesti');
        expect(list('fs')).toBe('calamità croce danzatrice eclissi falange falce fame grande incudine iride luce mazza-pungiglione pelle pistola-pugnale pistola-scudo retribuzione sciabola-falcetto spirale trebbiatrice vanga-maglio veste');
        expect(list('ms').split(' ')).toEqual((`aerekostes affettacani aklys ammazzamaghi ankylostar arpione astrum athame azarim bagliore bang bastione bastone
            bastone-pergamena bevitore bipiede boccale boomerang buugeng cacciatore calice callooh camice cannone carapace cercamorte chakram chakri
            chiacchierone cruuk cuore daikyu dandpatta demolitore diamante difensore donchak dorn-dergar erraticannone falchion falcione fauchard feng
            fiore-conchiglia flingflenser forcone frantisogni frantumamorti frantumatore fucile fulmine gada gakgung gi giaccone gilet idrocannone iniettore
            intagliatore jax jezail jian jiu kalis kama karambit katar kestros khakkhara khopesh kithrender kris kukri kusarigama lamellare lamingranaggi
            lanciamaledizioni lanciatore lanciere lungofucile machete macuahuitl mambele marchiotempra martello-picca mietitore mikazuki monarca
            moschetto-ascia niyaháat nodachi nunchaku o-yoroi osservastelle ovinrbaane palstave panabas parasole perforanime perforaombre perforatore
            piccone poi portatore principe propulsore pugnale pulitore rampone re ridill riformatore riparabacchette ripetitore sai sankeit sansetsukon
            scizore seme serithtial sfollagente sfondabarricate shuan shuriken sognatore spaccaterra spadone sparatore spazzacondanne spazzalama spetum
            spezzacatene spezzacolli spezzaincantesimi spezzanefandi spezzascudi squartacarne squartacavalli staffile strappaviscere succhiasangue
            succhiavita sukgung sussurratore tagliaanime tagliaincantesimi tagliapaura talwar tekko-kagi terrore tirapugni tonfa tosasiepi tridente
            trombone umbone urumi vapore visap wakizashi zulfikar`).split(/\s+/));
    });

    it('le rune-aggettivo si accordano, i nomi no, e il grado perde la parentesi', () => {
        const all = (rune: string) => (['ms', 'fs', 'mp', 'fp'] as const).map(form => agreeRuneNameIt(rune, form));
        expect(all('Infuocata (Superiore)')).toEqual(['Infuocato Superiore', 'Infuocata Superiore', 'Infuocati Superiori', 'Infuocate Superiori']);
        expect(all('Demolitrice')).toEqual(['Demolitore', 'Demolitrice', 'Demolitori', 'Demolitrici']);
        expect(all('Emostatico (Supremo)')).toEqual(['Emostatico Supremo', 'Emostatica Suprema', 'Emostatici Supremi', 'Emostatiche Supreme']);
        expect(all('Sacrilega')).toEqual(['Sacrilego', 'Sacrilega', 'Sacrileghi', 'Sacrileghe']);
        expect(all('Assetato di Sangue')).toEqual(['Assetato di Sangue', 'Assetata di Sangue', 'Assetati di Sangue', 'Assetate di Sangue']);
        expect(all("Resistente all'Acido (Superiore)")[2]).toBe("Resistenti all'Acido Superiori");
        for (const rune of ['Tocco Fantasma', 'Radicamento (Supremo)', "Vulnerabilità all'Energia (Superiore)", 'Di Lancio', 'Vorpal']) {
            expect(new Set(all(rune)), rune).toEqual(new Set([rune.replace(/[()]/g, '')]));
        }
    });

    it('ogni runa di proprietà è un aggettivo noto o un nome che resta com\'è', () => {
        const fixed = new Set([...Object.values(PROPERTY_RUNES), ...Object.values(ARMOR_PROPERTY_RUNES)]
            .map(rune => rune.nameIt!).filter(name => agreeRuneNameIt(name, 'mp') === agreeRuneNameIt(name, 'fs')).map(name => name.replace(/ \([^)]*\)$/, '')));
        expect([...fixed].sort().join(', ')).toBe("Anatema, Ancoraggio, Antimagia, Assistenza, Ausilio alla Mira, Avanzamento, Benedizione di Bolka, Bevimorte, "
            + 'Cambia-Taglia, Cavaliere Sinistro, Cercatore, Colpo Fulmineo, Conduzione, Cuore della Caverna, Decadimento, Di Lancio, Eco Ancestrale, Estinzione, '
            + 'Ferimento, Finale, Flagellosangue, Fortificazione, Forza di Trudd, Giuramento di Kols, Impatto, Incubo, Inganno, Invisibilità, Mascheramento, '
            + "Mutamento, Ombra, Ominous, Onda d'Urto, Prontezza, Protezione dei Consanguinei, Punta Ingoiata, Radicamento, Resistenza all'Energia, "
            + 'Riserva di Incantesimi, Rivestimento, Salvaguardia, Scaltrezza, Schivata Laterale, Scoppio Corrosivo, Scoppio Fiammante, Scoppio Ghiacciato, '
            + 'Scoppio Scintillante, Seghettatura, Sigillo del Padre delle Forge, Terrore, Tessuto Lunare, Tessuto Solare, Tocco Fantasma, Trasporto, '
            + "Uccidigiganti, Vigilanza Magica, Vincolo Terrestre, Volo, Vorpal, Vulnerabilità all'Energia");
    });
});
