// Layout onshore del campo. Coordenadas coherentes con los YAML de wells
// y con el rango visible del EarthBlock (EX=210, EZ=160).
// La altura Y en el espacio 3D es 0 en superficie; las capas van hacia abajo.

export const FIELD = {
    EX: 210,          // half-extent en X (m, unidades 3D 1:1)
    EZ: 160,          // half-extent en Z
    NX: 70,           // resolución (para shading/future heightmap)
    NZ: 50,
    RESERVOIR_Y0: -98,
    RESERVOIR_Y1: -126,
    RESERVOIR_MID_Y: -112,   // profundidad media del reservorio
    BASE_Y1: -150,           // fondo del bloque
    PLINTH_H: 14,            // altura del plinth de soporte
} as const;

// Capas geológicas (fondo superior → fondo inferior). Solo el reservorio
// tiene shader; las demás son PBR estándar que pasan a x-ray.
export interface LayerSpec {
    id: 'soil' | 'sand' | 'shale' | 'cap' | 'reservoir' | 'base';
    y0: number;
    y1: number;
    color: number;
    isReservoir?: boolean;
    xray?: boolean;
}

export const LAYERS: LayerSpec[] = [
    { id: 'soil',      y0:    0, y1:   -6, color: 0xd9d2bf, xray: false },
    { id: 'sand',      y0:   -6, y1:  -48, color: 0xe8dcc0, xray: true  },
    { id: 'shale',     y0:  -48, y1:  -86, color: 0xcfd1d6, xray: true  },
    { id: 'cap',       y0:  -86, y1:  -98, color: 0xb8bac2, xray: true  },
    { id: 'reservoir', y0:  -98, y1: -126, color: 0xe2b56e, isReservoir: true, xray: false },
    { id: 'base',      y0: -126, y1: -150, color: 0xc9c4bc, xray: false },
];

// Posiciones de facilidades (fijas del layout onshore).
export const FACILITIES = {
    manifold:     { x:  -60, y:  -30 },
    separator:    { x: -110, y:  -40 },
    oil_tank_1:   { x: -160, y:  -95 },
    oil_tank_2:   { x: -120, y: -105 },
    oil_tank_3:   { x:  -80, y: -110 },
    water_tank:   { x:  -60, y:   70 },
    flare:        { x: -170, y:   80 },
    control_room: { x: -120, y:   30 },
    compressor:   { x: -150, y:  -30 },
} as const;

// Inyector: viene de wells/chia.yml, pero aquí definimos el fallback para
// cuando se construya el shader antes de cargar el YAML (test unitario).
export const INJECTOR_FALLBACK = { x: 170, y: 60 } as const;

// Productores: orden fijo para el shader (uP[5])
export const PRODUCER_ORDER = [
    'bochica', 'chibchacum', 'bachue', 'chiminigagua', 'nencatacoa',
] as const;
