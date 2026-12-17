export type MaterialKey =
    | 'steel' | 'steel2' | 'dark' | 'yellow' | 'red' | 'concrete'
    | 'pipe' | 'tank' | 'glass' | 'solar' | 'hi'
    | 'metal_gray' | 'metal_gray_light' | 'metal_gray_dark'
    | 'accent_teal' | 'cable_black'
    | 'water' | 'oil' | 'oil_dark' | 'gas' | 'blue_pump'
    | 'tank_water' | 'concrete_building' | 'green_enclosure';

export interface KpiDef {
    id: string;
    unit: string;
    label: string;
}

export interface AiRule {
    when: string;
    state: 'ok' | 'info' | 'warning' | 'failed' | 'fixed';
    text: string;
}

export interface PartConfig {
    id: string;
    name: string;
    description: string;
    material: MaterialKey;
    explode_dir: [number, number, number];
    downhole?: boolean;
}

export interface EquipmentType {
    id: string;
    category: 'equipment_type';
    name: string;
    name_en?: string;
    model_key: string;
    lift_type: string;
    physical: Record<string, number | number[] | string>;
    kpis: KpiDef[];
    ai_rules: AiRule[];
    parts: PartConfig[];
}

export interface FacilityType {
    id: string;
    category: 'facility_type';
    name: string;
    name_en?: string;
    model_key: string;
    physical: Record<string, number | number[] | string>;
    parts: PartConfig[];
}

export interface AnomalyConfig {
    type: string;
    onset_year: number;
    failure_year_without_optimization: number;
    ai_detection_year: number;
    vibration_in_s: { initial: number; peak: number };
    motor_temp_c: { initial: number; peak: number };
    optimization: {
        action: string;
        effect: string;
        oil_uplift_pct: number;
    };
}

export interface WellConfig {
    id: string;
    name: string;
    god: string;
    god_meaning: string;
    asset_id: string;
    position_rel: { x: number; y: number; z: number };
    equipment_type: string;
    lift_type: string;
    physical: Record<string, number | number[] | string>;
    anomaly?: AnomalyConfig | null;
}