export type CameraPresetKey = 'field' | 'subsurface' | 'facilities' | 'well';

export interface CameraPreset {
    label: string;
    target: [number, number, number];
    distance: number;
    direction: [number, number, number];   // no necesita normalizar
}

export const CAMERA_PRESETS: Record<CameraPresetKey, CameraPreset> = {
    field: {
        label: 'Campo',
        target: [-10, -30, 0],
        distance: 1100,
        direction: [0.55, 0.48, 0.68],
    },
    subsurface: {
        label: 'Subsuelo',
        target: [60, -112, 60],
        distance: 650,
        direction: [0.35, 0.65, 0.65],
    },
    facilities: {
        label: 'Facilidades',
        target: [-110, 15, -45],
        distance: 540,
        direction: [0.35, 0.55, 0.76],
    },
    well: {
        label: 'Pozo · Chibchacum',
        target: [150, 0, -105],
        distance: 300,
        direction: [0.7, 0.45, 0.55],
    },
};