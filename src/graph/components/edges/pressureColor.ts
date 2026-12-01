// Pressure colour scale for the hose stroke shown while "show readings" is on.
// A branch wants about 700 kPa for best output and still works a little below
// that, but by 500 kPa it is abysmal. At the other end hose is rated to 1400
// kPa, so approaching or exceeding that is trouble too. Healthy pressure (a pump
// set around 700-1200 kPa) sits in the middle and reads green.
type Stop = {kPa: number; rgb: [number, number, number]};

const STOPS: Stop[] = [
  {kPa: 0, rgb: [127, 0, 0]}, // #7f0000
  {kPa: 500, rgb: [198, 40, 40]}, // #c62828
  {kPa: 600, rgb: [226, 128, 47]}, // #e2802f
  {kPa: 700, rgb: [46, 125, 50]}, // #2e7d32
  {kPa: 1200, rgb: [46, 125, 50]}, // #2e7d32
  {kPa: 1400, rgb: [198, 40, 40]}, // #c62828
  {kPa: 2000, rgb: [127, 0, 0]}, // #7f0000
];

const mix = (a: [number, number, number], b: [number, number, number], t: number): [number, number, number] =>
  [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

const toHex = ([r, g, b]: [number, number, number]): string =>
  `#${[r, g, b].map((value) => Math.round(value).toString(16).padStart(2, "0")).join("")}`;

export const pressureColor = (kPa: number): string => {
  if (kPa <= STOPS[0].kPa) return toHex(STOPS[0].rgb);
  for (let i = 1; i < STOPS.length; i++) {
    const high = STOPS[i];
    if (kPa <= high.kPa) {
      const low = STOPS[i - 1];
      return toHex(mix(low.rgb, high.rgb, (kPa - low.kPa) / (high.kPa - low.kPa)));
    }
  }
  return toHex(STOPS[STOPS.length - 1].rgb);
};

// Reads the inlet/outlet pressures App attaches to the display edge data, or
// null when they are missing (so the stroke keeps its default colour).
export const pressureRange = (data: unknown): {from: number; to: number} | null => {
  const {fromKPa, toKPa} = (data ?? {}) as {fromKPa?: number; toKPa?: number};
  return fromKPa === undefined || toKPa === undefined ? null : {from: fromKPa, to: toKPa};
};
