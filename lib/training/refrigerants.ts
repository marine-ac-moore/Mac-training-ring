import type { RefKey } from "./types";

export interface RefrigerantSpec {
  key: RefKey;
  name: string;
  /** High-side gauge full scale (psig) */
  gMax: number;
  /** Discharge-temperature offset vs R-410A (°F) */
  dOff: number;
  /** [°F, psig] saturation table */
  pt: readonly (readonly [number, number])[];
  info: string;
  /** Factory pressure-switch settings (psig): HP opens / closes, LP opens / closes */
  sw: { hpOpen: number; hpClose: number; lpOpen: number; lpClose: number; note: string };
}

export const REFRIGERANTS: Record<RefKey, RefrigerantSpec> = {
  "22": {
    key: "22",
    name: "R-22",
    gMax: 500,
    dOff: 10,
    pt: [[-40, 0.5], [-30, 4.9], [-20, 10.2], [-10, 16.5], [0, 24], [10, 32.8], [20, 43], [30, 54.9], [40, 68.5], [50, 84], [60, 101.6], [70, 121.4], [80, 143.6], [90, 168.4], [100, 195.9], [110, 226.4], [120, 259.9], [130, 296.8], [140, 337.2], [150, 381.5], [160, 429.6]],
    sw: { hpOpen: 425, hpClose: 325, lpOpen: 27, lpClose: 45, note: "Cruisair R-22: HP switch on the discharge line opens 425 psig, resets 325; LP switch opens 27, resets 45 (RM electrical troubleshooting guide)." },
    info: "R-22 is no longer produced in the US. Service it with recovered or reclaimed R-22, or retrofit the unit. Normal running pressures are much lower than R-410A, so know which refrigerant is in the unit before you hook up. Check the data plate and the service-port labels.",
  },
  "410A": {
    key: "410A",
    name: "R-410A",
    gMax: 800,
    dOff: 0,
    pt: [[-40, 10.8], [-30, 17.9], [-20, 26.4], [-10, 36.5], [0, 48.3], [10, 62.2], [20, 78.3], [30, 96.8], [40, 118], [50, 142.2], [60, 169.6], [70, 200.6], [80, 235.4], [90, 274.3], [100, 317.6], [110, 365.6], [120, 418.4], [130, 476.6], [140, 540.1], [150, 609.5], [160, 685]],
    sw: { hpOpen: 575, hpClose: 425, lpOpen: 60, lpClose: 90, note: "Dometic R-410A: HP switch 575 psig; primary LP switch opens 60 psig. Cool-only R-410A chillers add a secondary LP switch that opens 78 (closes 92) for freeze protection (FN 313-G11). Reset values are the TWLC resume points." },
    info: "",
  },
  "454B": {
    key: "454B",
    name: "R-454B",
    gMax: 800,
    dOff: 0,
    pt: [[-40, 8.6], [-30, 15.1], [-20, 23], [-10, 32.4], [0, 43.5], [10, 56.5], [20, 71.6], [30, 89], [40, 108.9], [50, 131.5], [60, 157.1], [70, 185.8], [80, 217.9], [90, 253.6], [100, 293.1], [110, 336.7], [120, 384.6], [130, 437.1], [140, 494.5], [150, 557], [160, 625]],
    sw: { hpOpen: 575, hpClose: 425, lpOpen: 55, lpClose: 85, note: "R-454B runs a little below R-410A; switch settings typical, verify on the unit." },
    info: "R-454B is the A2L (mildly flammable, GWP 466) refrigerant in Dometic's G-series: GT, GTX, GVTX and TX. Pressures run a little below R-410A and there is a small glide, so charge it as liquid, by weight from the plate. A2L-rated recovery machine and tank, electronic leak detector calibrated for A2L, no halide torch, no ignition sources, only factory-specified arcing parts. It is not a retrofit: an R-410A unit stays on R-410A.",
  },
  "32": {
    key: "32",
    name: "R-32",
    gMax: 800,
    dOff: 25,
    pt: [[-40, 11.6], [-30, 18.8], [-20, 27.6], [-10, 38], [0, 50.3], [10, 64.7], [20, 81.4], [30, 100.6], [40, 122.4], [50, 147.2], [60, 175.2], [70, 206.7], [80, 241.8], [90, 280.9], [100, 324.3], [110, 372.2], [120, 425], [130, 483], [140, 546.5], [150, 615.8], [160, 691.4]],
    sw: { hpOpen: 600, hpClose: 440, lpOpen: 60, lpClose: 90, note: "R-32 switch settings typical, verify on the unit." },
    info: "R-32 is an A2L (mildly flammable) refrigerant. Pressures run slightly above R-410A, and discharge temperatures run noticeably hotter. Use A2L-rated tools and recovery equipment, and keep ignition sources away.",
  },
  "134a": {
    key: "134a",
    name: "R-134a",
    gMax: 300,
    dOff: -5,
    pt: [[-40, -7.2], [-30, -2.6], [-20, 1.8], [-10, 7.5], [0, 13.2], [10, 20.2], [20, 28.6], [30, 38.5], [40, 50], [50, 63.6], [60, 79.3], [70, 97.3], [80, 117.8], [90, 141.1], [100, 167.3], [110, 196.7], [120, 229.5], [130, 266], [140, 306.3], [150, 350.9], [160, 400]],
    sw: { hpOpen: 300, hpClose: 200, lpOpen: 10, lpClose: 25, note: "R-134a (small / DC units): HP lock-out relay at 300 psig, contacts close again below 200 (Cuddy manual); LP typical." },
    info: "R-134a: low-pressure refrigerant used in small DC units and refrigeration. Pressures are a fraction of R-410A. Use R-134a gauges and the right PT chart.",
  },
  "407C": {
    key: "407C",
    name: "R-407C",
    gMax: 500,
    dOff: 5,
    pt: [[-40, 1.9], [-30, 6.7], [-20, 12.5], [-10, 19.5], [0, 27.9], [10, 37.9], [20, 49.6], [30, 63.4], [40, 79.5], [50, 98.1], [60, 119.6], [70, 144.2], [80, 172.2], [90, 204.1], [100, 240.1], [110, 280.6], [120, 326], [130, 376.8], [140, 433.5], [150, 496.5], [160, 566.5]],
    sw: { hpOpen: 425, hpClose: 325, lpOpen: 27, lpClose: 45, note: "R-407C uses the R-22 switch settings (TWLC groups R-22 / R-407C / R-417 together: HP 426, LP 30)." },
    info: "R-407C: R-22 drop-in class blend used on some chillers (MTC). It has about 10°F of temperature glide, so bubble and dew points differ. Charge as liquid, and use the dew point for superheat and the bubble point for subcooling.",
  },
};

const ABOVE_SLOPE = 7.6;

/** Saturation pressure (psig) for a temperature (°F), linear between table points. */
export function makeSatP(spec: RefrigerantSpec): (t: number) => number {
  const pt = spec.pt;
  return (t) => {
    if (t <= pt[0][0]) return pt[0][1];
    for (let i = 1; i < pt.length; i++) {
      if (t <= pt[i][0]) {
        const [a, b] = pt[i - 1];
        const [c, d] = pt[i];
        return b + ((d - b) * (t - a)) / (c - a);
      }
    }
    const n = pt.length;
    return pt[n - 1][1] + (t - pt[n - 1][0]) * ABOVE_SLOPE;
  };
}

/** Saturation temperature (°F) for a pressure (psig). */
export function makeSatT(spec: RefrigerantSpec): (p: number) => number {
  const pt = spec.pt;
  return (p) => {
    if (p <= pt[0][1]) return pt[0][0];
    for (let i = 1; i < pt.length; i++) {
      if (p <= pt[i][1]) {
        const [a, b] = pt[i - 1];
        const [c, d] = pt[i];
        return a + ((c - a) * (p - b)) / (d - b);
      }
    }
    const n = pt.length;
    return pt[n - 1][0] + (p - pt[n - 1][1]) / ABOVE_SLOPE;
  };
}
