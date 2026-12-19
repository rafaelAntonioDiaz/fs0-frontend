import type { WellConfig } from '../catalog/types';

const D = 0.12;            // declinación anual (Arps exponencial)
const FRONT_SPEED = 20;    // m/año (frente de agua)

function smooth(a: number, b: number, x: number): number {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
}
function clamp(v: number, a: number, b: number): number {
    return Math.min(b, Math.max(a, v));
}

export interface WellState {
    oil: number;        // bbl/d
    wc: number;         // 0..1
    gross: number;      // bbl/d (aceite + agua)
    vib: number;        // in/s (solo ESP)
    espHealth: number;  // 1 = sano, 0 = fallado
    motorTempC: number;
    down: boolean;
    yearsToFailure: number | null;
}

export interface FieldState {
    oil: number;
    wc: number;
    liq: number;
}

export class PhysicsModel {
    private readonly inj: { x: number; y: number } | null;
    private readonly producers: WellConfig[];
    private optimised = false;
    private optAt = 0;

    constructor(wells: WellConfig[]) {
        const injWell = wells.find(w => w.lift_type === 'water_injector');
        this.inj = injWell ? { x: injWell.position_rel.x, y: injWell.position_rel.y } : null;
        this.producers = wells.filter(w => w.lift_type !== 'water_injector');
    }

    isOptimised(): boolean { return this.optimised; }
    getOptAt(): number { return this.optAt; }

    setOptimised(on: boolean, atYear?: number): void {
        this.optimised = on;
        this.optAt = on ? Math.min(atYear ?? this.optAt ?? 8.5, 15) : 0;
    }

    wellState(w: WellConfig, t: number): WellState {
        const q0 = Number(w.physical.initial_oil_bopd ?? 800);
        const initialWc = Number(w.physical.initial_wc ?? 0.30);

        // Distancia al inyector → año de llegada del frente
        let arrival = Infinity;
        if (this.inj) {
            const dist = Math.hypot(w.position_rel.x - this.inj.x, w.position_rel.y - this.inj.y);
            arrival = dist / FRONT_SPEED;
        }

        // Water cut: initialWc → ~initialWc+0.6 cuando el frente llega
        const wc = initialWc + 0.60 * smooth(arrival - 0.5, arrival + 4.5, t);

        // Soporte de presión por inyección
        const support = 1 + 0.35 * smooth(arrival - 1, arrival + 2, t);

        // Declinación exponencial
        let gross = q0 * Math.exp(-D * t) * support / Math.max(0.01, 1 - initialWc);

        // Anomalía
        let vib = 0.08;
        let motorTempC = 65;
        let espHealth = 1;
        let down = false;
        let yearsToFailure: number | null = null;

        if (w.anomaly) {
            const onset = w.anomaly.onset_year;
            const fail = w.anomaly.failure_year_without_optimization;
            const wear = Math.pow(clamp((t - onset) / (fail - onset), 0, 1), 2.4);
            vib = w.anomaly.vibration_in_s.initial
                + (w.anomaly.vibration_in_s.peak - w.anomaly.vibration_in_s.initial) * wear;
            motorTempC = w.anomaly.motor_temp_c.initial
                + (w.anomaly.motor_temp_c.peak - w.anomaly.motor_temp_c.initial) * wear;
            espHealth = 1 - wear;

            if (!this.optimised || this.optAt > t) {
                if (t > fail) { gross = 0; down = true; yearsToFailure = 0; }
                else { yearsToFailure = Math.max(0, fail - t); }
            } else {
                // Optimización aplicada: el desgaste se congela en el punto de intervención
                const wearOpt = Math.pow(clamp((this.optAt - onset) / (fail - onset), 0, 1), 2.4);
                vib = w.anomaly.vibration_in_s.initial
                    + (w.anomaly.vibration_in_s.peak - w.anomaly.vibration_in_s.initial) * wearOpt * 0.6;
                motorTempC = w.anomaly.motor_temp_c.initial
                    + (w.anomaly.motor_temp_c.peak - w.anomaly.motor_temp_c.initial) * wearOpt * 0.6;
                yearsToFailure = null;
            }
        }

        // Uplift de optimización
        let uplift = 1;
        if (this.optimised && t >= this.optAt) {
            uplift = wc < 0.5 ? 1.09 : 0.97;
            if (w.anomaly) uplift *= 0.90;
        }

        const oil = gross * (1 - wc) * uplift;
        return { oil, wc, gross: gross * uplift, vib, espHealth, motorTempC,
            down, yearsToFailure };
    }

    fieldAt(t: number): FieldState {
        let oil = 0, liq = 0;
        for (const w of this.producers) {
            const s = this.wellState(w, t);
            oil += s.oil;
            liq += s.gross;
        }
        return { oil, wc: liq > 0 ? 1 - oil / liq : 0, liq };
    }

    /** Snapshot con optimización en un instante concreto (para chart) */
    fieldAtWithOptimisation(t: number, on: boolean, atYear?: number): FieldState {
        const was = this.optimised;
        const wasAt = this.optAt;
        this.optimised = on;
        if (on) this.optAt = Math.min(atYear ?? Math.min(wasAt || 8.5, t), t);
        const f = this.fieldAt(t);
        this.optimised = was;
        this.optAt = wasAt;
        return f;
    }
    /**
     * Clasifica el estado del pozo para feedback visual (beacon).
     * - ok: producción normal
     * - warning: anomalía creciente o water cut alto
     * - failed: bomba caída (sin optimizar)
     * - fixed: anomalía optimizada (el ESP fue rescatado)
     */
    classifyWell(well: WellConfig, t: number): 'ok' | 'warning' | 'failed' | 'fixed' {
        const s = this.wellState(well, t);
        if (s.down) return 'failed';

        if (well.anomaly) {
            if (this.optimised && t >= this.optAt && s.vib < 0.25) return 'fixed';
            if (s.vib > 0.16) return 'warning';
        }

        if (s.wc > 0.70) return 'warning';
        return 'ok';
    }
}

/** Utilidad: construcción desde el catálogo (todos los pozos productores, sin inyector) */
export function buildModelFromCatalog(wells: WellConfig[]): PhysicsModel {
    return new PhysicsModel(wells);
}