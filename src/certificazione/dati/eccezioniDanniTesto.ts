/**
 * Registro nominale degli scarti noti dei danni scritti solo nel testo (`danniTesto.test.ts`), con le stesse regole di `eccezioni.ts`: una voce
 * per incantesimo, firma esatta, `eccezione` = l'app è giusta, `difetto` = errore vero non ancora corretto (docs/report/banco-dati.md).
 */
import type { Noto } from './eccezioni';

const noto = (tipo: Noto['tipo'], scarto: string, motivo: string): Noto => ({ scarto: [scarto], tipo, motivo });

export const SCARTI_DANNI_TESTO: Record<string, Noto> = {
    'spells/M6HsK7W6JMkJXeog Ideal Mimicry': noto('eccezione', '3 ranghi, dal 8°: atteso «10d6 mental + 4d6 mental», mostrato «3d6 mental + 9d6 mental»',
        'rituale: «+1d6 per componente» e «+3d6 ai celebranti sul fallimento critico» non sono un aumento unico, l\'atteso di questo controllo non vale. L\'app comunque non li aumenta: vedi il report'),
    'spells/Cpj05laa7ogqGwS3 Elemental Confluence': noto('eccezione', '5 ranghi, dal 6°: atteso «2d6 slashing + 4d4 electricity + 4d6 bludgeoning», mostrato «»',
        'un danno per ogni elementale evocato: l\'app li scrive in nota, da tirare a mano (SPELLS_NO_DESCRIPTION_DAMAGE)'),
};
