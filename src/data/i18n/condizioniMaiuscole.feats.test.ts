import { describe, expect, it } from 'vitest';
import feats from './feats.it.json';

// I nomi delle condizioni hanno l'iniziale maiuscola (docs/GLOSSARIO-IT.md).
// Restano minuscoli solo il senso comune, i verbi e i casi dubbi: elenco chiuso e contato.
const LOWERCASE = new RegExp(
    '(?<![\\p{L}@.\\-])(?:(?:impreparat|spaventat|nauseat|maldestr|infiacchit|indebolit|prosciugat|risucchiat|stupefatt|sbigottit|accelerat|ingombrat|pron|afferrat|trattenut'
    + '|immobilizzat|rallentat|velocizzat|stordit|abbagliat|accecat|occultat|nascost|ferit|condannat|affaticat|affascinat'
    + '|confus|paralizzat|pietrificat|assordat|controllat)[oaie]|morent[ei]|invisibil[ei]|sovraccaric(?:o|a|hi|he)'
    + '|[Nn]on [Ii]ndividuat[oaie]|[Pp]riv[oaie] di [Ss]ensi|[Ii]n [Ff]uga)(?![\\p{L}])',
    'gu',
);
const CAPITALISED = /^(?:Non Individuat.|Priv. di Sensi|In Fuga)$/;

// parola → talenti in cui resta minuscola («id» oppure «id*volte»)
const EXCEPTIONS: Record<string, string> = {
    'accelerata': 'fjB514XFJG4V3wMy',
    'accelerato': 'I10dkdvL6kAnqZWA',
    'indebolita': '4bB3N36DmqllGJNx gQKPKSS5KyK3uUfs',
    'indeboliti': 'TUIQBw9miDowhezw',
    'indebolito': 'DjRkD92AyHNMHOK8',
    'risucchiata': '0jJ5FG72lydY3HHR',
    'condannata': 'ztxbGySxIEeWvsAT',
    'condannato': 'iYTHfcZWAnzLgK13 37uOb0iaWCfTCvBZ*4 lknYlp0ekVyBWQK9 SUNLm99CgsS5M3Eq*5 OeUP3ASaS5deBsWw 0xh9ISHFUFHqngK0*5',
    'confusa': 'ctl5zNJC3APlHg9o',
    'confusi': '7IrZIPP5ePtzzKcI',
    'afferrata': 'PKNL4jyUcSARtjyN',
    'afferrato': 'iqUYhZNcixYw0xUW niQY3XR2VWp3GWDx MXCIjS0cnmy3CLvP 3tddWriePr7etTOt',
    'immobilizzata': 'obqFjbH0fciMH5F9',
    'trattenuto': '2HoDwBAmPIAoKUVF',
    'confuso': 'kYA6LkDw4AzKI156 JwosaDYoqfPiFMYa XHy9inDi3oGZNd43',
    'controllata': '3vleeliKpEIo5Bh6 Dwxi1q1OWB1ufFvy SXXyAwe9FGBwhJIW',
    'controllato': '8tS5NzytLmgbq5hF jaAnxfXVmUQy0IKU XHy9inDi3oGZNd43',
    'ferita': '5Jc2ySGLVi053qpz ALbosSUygdq4T1Yk*5 CuVvDrBaVP9nYJlt XJfUj2o4HdL5waZL z2z3UTayfUhcGazv '
        + 'zpeIbe0nQG52YU7a 9p4oFIn791VAmzUn AYXherMu9gFTyXjp siegOEdEpevAJNFw JQoASVxRAVnJL0l3 '
        + 'GZrvQo5FcoP5qocX c5SfaSn6OEHkHxII U3YVN5oOd4mf18ry*6 2oZYzQnrmKCpMH0V 8GJOPesRzytyouAU '
        + 'mnhsG4l53YJkJIeY Ks4CgusuaXn2aE1U xDTjr415ZZM8x2WW f3Aub1qXKPE5nV7o',
    'ferite': '3Y1k2eAMqCdcCGmK 6iDd7CTzxkvMp6lB 85V3vdew0gykEtmu ffjoPXtAoIR2Drwe KGxGE0yv69ND2hct '
        + 'LmdOWCDffhBiyzM3 PlhPpdwIV0rIAJ8K v88bFLoJEF3YfJKb wYerMk6F1RZb0Fwt YCqHaqn0TxdiGxiW '
        + 'QShgLWlfKYJO750P*2 RlFZ648UR0Q0YECL X4T7pO25YgW5lHWJ FhxkU6OftQeecpQW obGGzuPcgO5Xiz6P '
        + 'YgVl3kHqhavaqcEw 1gtWb6lKWMw1Wp1q xhqteilfGucKMGkU lpG7ZXFDZygmkbH4 tz0gvfTwcDq0yEfg '
        + '9p4oFIn791VAmzUn azyp4nQgAPDI6nKv*2 YTT0ItN7JQE1gwda G8iGrx1qBDwLk1HO EW6uZKpD0axk3VTg '
        + 'a3eKpbAQnxGrlnGq pXoDLlV18D0eGhdj ZGT7NLpcvREkJsMd B7VfoCspflTNfmde nMtcYj1DpE2V86Gt '
        + 'YeVDITJplindA27l wAeI18wyWVwfUrIP aBbpdmbMGN5ox0WT bebyS7XJ1Z3S4Ud1 LrPfGV6snjCrZ4h2 '
        + 'dftzUTOrj9dQyN3q SoocjFrWNOpchTVb PlD0eY5fo50Wluva OJxEF5FONTtEdbpP LQ5YW01UD9hGKk0l '
        + 'NQtIhIowH1tVywZI buUSr6Dh9md9WqJx c5SfaSn6OEHkHxII CoVBrlyMToANvt2v ckukkEJj4Lc3ENjr '
        + 'FzUe8oKad59VRDjQ 8z9XkfZalQ5tUjfy LiBVd5hhn6GyoI5X oHRCNciSjIBz4xqe MrBHGo9nmzcVii3k '
        + 'pZUmoCqxBJfZmeqm*2 f5P6TYwCnf56iwX7 C10L7NG6dgsCqKG8*2 xDTjr415ZZM8x2WW A1RcZ9mhYBZKzMUU '
        + 'fwdnRUW6TVwjiAoq csjkzb5dsyZPeOtY e8Nj3C1k5i4K3rHe',
    'feriti': 'yyt2I2lGbRndXjbc OMiIO6BzaXZTKjTt',
    'ferito': 'j20djiiuVwUf8MqL Qy25HbkFgoUn4Vb3 483yvMrNZFV3fiSo 7zFdE4RHd9QJTWig 0JIhsbC919xazONb '
        + 'yFBan5ycDsdT96jN S6X3zFOCLVgRY2gd 1qvN6vznehBjV6ml VXNeR6rmIhPih84h L2rDls7xxJjR9cXs e8Nj3C1k5i4K3rHe',
    'impreparati': 'hPfqQpiq6W8RPCxz',
    'impreparato': 'e9H7w0X6yFEhn3h4',
    'invisibile': 'M8pDuRo6tO0Kok9z lYiRilGM8JUPo6ws fJxIdcg7kWPwlULY zTzReEKvTwtRczlI C3ukUk4Js10o5IBA*2',
    'invisibili': 'fvYwsHM9O1twQa5N gwIgB6bMh0sruyX7 rHV8GUqqt8WLgTJp tnyZHm4yz6JUi2hy DXf3HFtO4EfXBq1A Z8r7U99OSmlxmV1b',
    'morenti': 'HZJqMESaEHTfefz3',
    'nascosta': 'vKzAIJuyr9SU2JzU wsq8nncD25Q1fRn2 zdjPTg6vRwg8r2Lm ZdL8pPPV0QCkBML1 Tlo7Ln13l5wvgVtZ '
        + 'NDbNNMouxnnwBqwm pCck5GgKIiIPGGdy 3xKOqBaPApgsnRtB R8yrfP6GDYT7gb0z yWawboNWFoJMVl0g '
        + 'gQAQRHxpFKEkNQFs f69C05QokaBrDFjn HVP3ZGIOlxlFy0ni q5nSrvVggjSBcc0f*3 cXuycCR29sFLBjbo BFgrPAK2v3GSKQ5e',
    'nascoste': 'HSW3N9pfHhM7upRB IYt6pMqiTocTrixA aJBnBvbwqxQRhNZF 3R9l2t1ycN8iwmdU NJyyxInJ743OotKf '
        + 'AoibfCoLi2FaTvcH ULa46pgES3yWw3NJ qQh8wnslOagixxD1 3QLWe5oS9jGJ0Oq4 FFn6obt0uPkGsLvA OyOpHPOXC08bffVR',
    'nascosti': 'ErKwliHplziJY2BW t3btih0O5RUwWynt wbjTkaKRygpaZS0r BEqXsP6UqARzpEFD cgHpgpUeZdMXyCY4 '
        + 'v2MEJI6jEchstnMN GLHh9MWlcINLC6Q0 TsgW87kYudNr6Bfp Y5ompgSd1JGSHt0C Qe9IUDVo7gsowMHq '
        + 'UyyrFtPWOo0qvXOv DR6vessIpXTLM6Xa xbop3j8WZmCw9cAQ Ruee0G3oZG5n5Auk ncXK0Cc8dZ9TilSC UAFrH5UEDPcxwAhM',
    'nascosto': 't3btih0O5RUwWynt tFgsBRsEo9ZEA5fU jQ8JntOdBFHPw5S4 n4JiVs3f72XS99f6 '
        + 'DTU4jrz9YNr7e62e DBWQQ5L6B8golwEZ L1gD3VMD5X9JNJzE Rgx0AJoX6k6HcC7Q 5jsMIFF9uYekQZpU',
    'occultati': 'xbop3j8WZmCw9cAQ',
    'pietrificata': 'JddrdXv4pfdePsGK',
    'pietrificato': 'JddrdXv4pfdePsGK',
    'privo di sensi': 'PlhPpdwIV0rIAJ8K',
    'prosciugata': 'r3fOPLERrcog5X6J eXv8ZWcASOgs8jLZ stsCnc8hR6db1Get',
    'prosciugato': 'pHBHQaqI77pYtaCU znX4u20IFE7TPi9Y lIzsj8XlcL0tqQcm*2 IUmN2WC55LxPNSBB p4OllLWJ2rV4sjxe',
    'sovraccarica': 'yzBlvtPcjhRHFvp0',
    'sovraccarichi': 'tXNfWDa6P7bCKrCt HKGO65wfxlBnobHN',
    'sovraccarico': 'fMnF8K1o0ow217GP NBvhmNqneeok7ZOr*3 51WYkNw9oSm8vGtp*2 NfWNaSD2rwlQcf06*2 '
        + 'LiBVd5hhn6GyoI5X*2 eYPIM3TIr0CwseSx nnJ7ADx2A0NrMj3D*2',
    'spaventati': 'dZDmWXzZfIoBJ53Q',
    'spaventato': '5s8FqK4YZTVOvP0v',
    'stupefatto': 'BndS11cLoHSIZc49',
};

function expected(list: Record<string, string>): Record<string, number> {
    const out: Record<string, number> = {};
    for (const [word, ids] of Object.entries(list)) {
        for (const item of ids.split(' ')) {
            const [id, times] = item.split('*');
            out[`${id} ${word}`] = Number(times ?? 1);
        }
    }
    return out;
}

// Atteggiamenti: maiuscoli quando indicano lo stato della creatura. «disponibile» (il vecchio nome di Helpful) e «ostile»
// hanno anche un uso comune diffuso, quindi si controllano solo i talenti dove sono lo stato.
const ATTITUDE_FEATS = (
    '467qQoiy6bjWU1G8 fvYwsHM9O1twQa5N 5s8FqK4YZTVOvP0v BVxcuJ5TWfN1px4L naghcKF1jr4dS067 mnHUemd21MtmV9FV '
    + '1MZ4WNoNoJ4jj5Z0 uFxUj8OgX04w5MXp K5pXeeJLmdE8XuvM gyaveZEySC9jqyj4 SNhhx0hPWlERpQRr iCv8KTZ5PcF4GqeV '
    + 'vwBD55BRDOatp4ZV dbbX170jFFMi8sac O5EQnF6Iqs8uD64X VQInlv7phdWErkvE N6NRFuPvlBE1Awc2 PwgiNjYvCM68ZyqS '
    + 'gKoNWXem1ikEqE2d pLjvgeqwHrYdg411 zdjPTg6vRwg8r2Lm dZDmWXzZfIoBJ53Q'
).split(' ');
const ATTITUDE = /(?<!\p{L})(?:disponibil[ei]|amichevol[ei]|indifferent[ei]|scortes[ei]|maldispost[oaie]|collaborativ[oaie]|ostil[ei]|sfavorevol[ei])(?!\p{L})/gu;
// usi comuni negli stessi talenti: «pubblici disponibili», «un legame amichevole»
const ATTITUDE_COMMON = ['467qQoiy6bjWU1G8 disponibili', 'dZDmWXzZfIoBJ53Q amichevole'];

// In tutti i talenti: gli atteggiamenti minuscoli rimasti sono usi descrittivi («azione ostile»).
const DESCRIPTIVE: Record<string, string> = {
    amichevole: 'dZDmWXzZfIoBJ53Q',
    indifferente: 'jSu9h6UvZtUJ7InD',
    sfavorevoli: 'Peyf3L7c9esRTsgR',
    ostile: '7YvOqcdp9Z0RALMp gOHBzx5Rqa6TZcrm Kl1O0WK37KMTumv1 Sc9clbAXe97vlzxM Wx12NUjqTOjFrEoW '
        + 'xgvKXeTxns0gIdAn ie64VAbWnOGg9uad*2 c1QTcMtI9957gQoB 4DbkL74DuVbMcYuG*3 QfyCxRwvOZfstbj7 '
        + 'MS53Ds75BT379ZFm PxBQ4JdaPS2KTAG7 XydqgTE4J119J5JV znX4u20IFE7TPi9Y gltXysTfoyF1Ywoc '
        + 'QRFer8JDgmhb2r7A D7g9z4MuIeS4iRwN IMSpOZZ6goXadYHd 6VWLyjurMGi33XAT JsckmDsQ3Y2J7O8X '
        + 'wuMa6iJyZ83LYJXH BV9k3nmVrWDLv8z6 tBfalnbUZLkG9gs1 UhyoBNQbGP6lKjwE*4 MhPL9hPE9Mwg20zk '
        + 'dBB71rps7dbat4Vo 7HZaOlJ43QxkDrmO hQOCS0lDmbN65KAe',
    ostili: 'Wwr8VilSybQgVtin xgvKXeTxns0gIdAn UhIQ1lgwwtoeHFmf MS53Ds75BT379ZFm XmjvHxW5f7vKFIv7*2 '
        + '29lo48f8TrU5kdwh uhU0KajD09h5bw4e ZGgFrQAQWk0keaFW*2 NIaNTFlPwi2ng1rZ a57EppvkRS1x3OFs '
        + 'D7g9z4MuIeS4iRwN CbCXvxKrGIRtI7jF RhQshUC35MeiNg3h cSI344GrI2K2XMae hQOCS0lDmbN65KAe',
};

describe('condizioni maiuscole nei talenti', () => {
    it('«Rotto» è maiuscolo quando è la condizione', () => {
        const found = Object.entries(feats.descriptions as Record<string, string>)
            .flatMap(([id, text]) => [...text.matchAll(/(?<![\p{L}.])rott[oaie](?!\p{L})/gu)].map(m => `${id} ${m[0]}`));
        // «cambiare rotta», «mettere in rotta», lo specchio infranto e le ossa
        expect(found.sort()).toEqual([
            '7FOxECsqayIulRAh rotta', 'B51a2EwAD84xVX1n rotta', 'Nb8iLgQeuHU73hQM rotto', 'W0JwZEe2uJnSGZRN rotte',
        ]);
    });

    it('nessun atteggiamento minuscolo fuori dagli usi descrittivi', () => {
        const found: Record<string, number> = {};
        for (const [id, text] of Object.entries(feats.descriptions as Record<string, string>)) {
            for (const [word] of text.matchAll(ATTITUDE)) {
                // «disponibile» è quasi sempre l'aggettivo comune: coperto dal test qui sotto
                if (word.startsWith('disponibil')) continue;
                found[`${id} ${word}`] = (found[`${id} ${word}`] ?? 0) + 1;
            }
        }
        expect(found).toEqual(expected(DESCRIPTIVE));
    });

    it('gli atteggiamenti usati come stato sono maiuscoli', () => {
        const descriptions = feats.descriptions as Record<string, string>;
        const found = ATTITUDE_FEATS.flatMap(id => [...descriptions[id].matchAll(ATTITUDE)].map(m => `${id} ${m[0]}`));
        expect(found).toEqual(ATTITUDE_COMMON);
        // «helpful» è l'atteggiamento Collaborativo, non «utile»
        expect(descriptions.pLjvgeqwHrYdg411).toContain('Un animale Collaborativo');
        expect(descriptions['6vwLzzrFfeiR9pm0']).toContain('sono Collaborativi');
    });

    it('nessuna condizione minuscola fuori dalle eccezioni', () => {
        const found: Record<string, number> = {};
        for (const [id, text] of Object.entries(feats.descriptions as Record<string, string>)) {
            // i segnaposto «inflicts:prone» sono identificatori, non testo
            const clean = JSON.stringify(text).replace(/inflicts:[a-z-]+/g, '');
            for (const [match] of clean.matchAll(LOWERCASE)) {
                if (CAPITALISED.test(match)) continue;
                found[`${id} ${match}`] = (found[`${id} ${match}`] ?? 0) + 1;
            }
        }
        expect(found).toEqual(expected(EXCEPTIONS));
    });
});
