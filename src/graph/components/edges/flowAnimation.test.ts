import {describe, expect, it} from "vitest";
import {hoseFlowDuration} from "./flowAnimation.ts";

describe("hoseFlowDuration", () => {
  it("draws nothing when there is no flow", () => {
    expect(hoseFlowDuration(0)).toBeNull();
  });

  it("speeds up across the normal working range", () => {
    const conserve = hoseFlowDuration(250) as number;
    const firstWater = hoseFlowDuration(360) as number;
    const secondCrew = hoseFlowDuration(700) as number;
    expect(firstWater).toBeLessThan(conserve);
    expect(secondCrew).toBeLessThan(firstWater);
    // The usual 250 -> 700 range should read as a clear change, not a slight one.
    expect(conserve / secondCrew).toBeGreaterThan(2);
  });

  it("clamps at the minimum cycle for extreme flow", () => {
    expect(hoseFlowDuration(2000)).toBe(hoseFlowDuration(5000));
    expect(hoseFlowDuration(2000)).toBe(0.3);
  });
});
