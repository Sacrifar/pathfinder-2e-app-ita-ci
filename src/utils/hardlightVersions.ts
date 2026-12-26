export interface HardlightVersion {
    /** Foundry `_id` of the bracelet */
    gearId: string;
    /** id of the temporary shield definition (pf2e-loader HARDLIGHT_BARRIER_SHIELDS) */
    shieldId: string;
    /** HP regained per round while below the Broken Threshold (text only) */
    regen: number;
}

export const HARDLIGHT_VERSIONS: readonly HardlightVersion[] = [
    { gearId: 'PXFOaYTT9Bus9uKC', shieldId: 'hardlight-barrier', regen: 3 }, // hardlight-buckler
    { gearId: 'Rmo4WxhwjghNVJTg', shieldId: 'hardlight-barrier-greater', regen: 5 }, // hardlight-buckler-greater
    { gearId: '0MB5XY480pufw1VM', shieldId: 'hardlight-barrier-major', regen: 7 }, // hardlight-buckler-major
];

export const getHardlightVersion = (gearId: string): HardlightVersion | undefined => HARDLIGHT_VERSIONS.find(v => v.gearId === gearId);

export const isHardlightBarrierShield = (shieldId: string | undefined): boolean => !!shieldId && HARDLIGHT_VERSIONS.some(v => v.shieldId === shieldId);
