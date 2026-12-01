import {describe, expect, it} from "vitest";
import {pressureColor, pressureRange} from "./pressureColor.ts";

describe("pressureColor", () => {
  it("hits the anchor colours", () => {
    expect(pressureColor(500)).toBe("#c62828");
    expect(pressureColor(600)).toBe("#e2802f");
    expect(pressureColor(700)).toBe("#2e7d32");
    expect(pressureColor(900)).toBe("#2e7d32");
    expect(pressureColor(1400)).toBe("#c62828");
  });

  it("interpolates between anchors", () => {
    const low = pressureColor(600);
    const mid = pressureColor(650);
    const high = pressureColor(700);
    expect(mid).not.toBe(low);
    expect(mid).not.toBe(high);
  });

  it("clamps beyond the ends of the scale", () => {
    expect(pressureColor(0)).toBe("#7f0000");
    expect(pressureColor(-100)).toBe("#7f0000");
    expect(pressureColor(5000)).toBe("#7f0000");
  });
});

describe("pressureRange", () => {
  it("reads the pressures off edge data", () => {
    expect(pressureRange({fromKPa: 800, toKPa: 650})).toEqual({from: 800, to: 650});
  });

  it("returns null when either pressure is missing", () => {
    expect(pressureRange(undefined)).toBeNull();
    expect(pressureRange({flowLpm: 200})).toBeNull();
    expect(pressureRange({fromKPa: 800})).toBeNull();
  });
});
