import {describe, expect, it} from "vitest";
import type {Edge, Node} from "@xyflow/react";
import {hasAutoPump, stepRuntimes, toThrottles, type PumpRuntimes} from "./autoThrottle.ts";
import {PUMP_AUTO_RATE_KPA_PER_SECOND} from "./constants.ts";
import {solve} from "./solver.ts";
import type {Graph} from "./operations.ts";

const n = (id: string, type: string, data: Record<string, unknown> = {}): Node =>
  ({id, type, position: {x: 0, y: 0}, data});

const e = (id: string, type: string, source: string, target: string, extra: Partial<Edge> = {}): Edge =>
  ({id, type, source, target, data: {lengthMeters: 30}, ...extra});

// One pump feeding one open branch: the pump is loaded, so its discharge sags
// below shutoff and the auto loop has a gap to close.
const loaded = (mode: string, target = 700): Graph => ({
  nodes: [
    n("pump", "pump", {on: true, mode, outletPressureKPa: target}),
    n("branch", "branch", {open: true, flowLpm: 360}),
  ],
  edges: [e("h1", "hose64", "pump", "branch")],
});

// Runs the loop to settlement, returning the throttle and how many ticks it took.
const settle = (graph: Graph, maxTicks = 2000): {throttle: number; ticks: number} => {
  let runtimes: PumpRuntimes = {};
  let ticks = 0;
  for (; ticks < maxTicks; ticks++) {
    const result = stepRuntimes(graph, runtimes, 1 / 60);
    runtimes = result.runtimes;
    if (!result.moving) break;
  }
  return {throttle: runtimes.pump?.throttleKPa ?? NaN, ticks};
};

describe("hasAutoPump", () => {
  it("is false when no pump is running in auto", () => {
    expect(hasAutoPump(loaded("manual"))).toBe(false);
    expect(hasAutoPump(loaded("auto"))).toBe(true);
    expect(hasAutoPump({nodes: [n("pump", "pump", {on: false, mode: "auto"})], edges: []})).toBe(false);
  });
});

describe("toThrottles", () => {
  it("projects runtime state to the solver's throttle map", () => {
    expect(toThrottles({pump: {throttleKPa: 812, observedKPa: 700}})).toEqual({pump: 812});
  });
});

describe("stepRuntimes", () => {
  it("raises the throttle toward the target when the pump is sagging", () => {
    const graph = loaded("auto", 700);
    const first = stepRuntimes(graph, {}, 1 / 60);
    // Discharge under load is below the 700 target, so the throttle climbs.
    expect(first.runtimes.pump.throttleKPa).toBeGreaterThan(700);
    expect(first.moving).toBe(true);
  });

  it("moves no faster than the configured rate", () => {
    const graph = loaded("auto", 700);
    const result = stepRuntimes(graph, {}, 1 / 60);
    const maxStep = PUMP_AUTO_RATE_KPA_PER_SECOND / 60;
    expect(result.runtimes.pump.throttleKPa - 700).toBeLessThanOrEqual(maxStep + 1e-9);
  });

  it("settles with discharge matching the target", () => {
    const graph = loaded("auto", 700);
    const {throttle, ticks} = settle(graph);

    // A converged, finite result, reached in a sensible time.
    expect(Number.isFinite(throttle)).toBe(true);
    expect(ticks).toBeGreaterThan(1);
    expect(ticks).toBeLessThan(600);

    // At settlement the pump's discharge is where the operator asked for it,
    // to within a percent or so: a proportional governor leaves a small offset.
    const discharge = solve(graph, {pump: throttle}).nodes.pump.outputKPa;
    expect(Math.abs(discharge - 700)).toBeLessThan(7);
  });

  it("leaves manual pumps untouched", () => {
    const graph = loaded("manual");
    const result = stepRuntimes(graph, {}, 1 / 60);
    expect(result.runtimes).toEqual({});
    expect(result.moving).toBe(false);
  });

  it("leaves stopped pumps untouched", () => {
    const graph: Graph = {
      nodes: [
        n("pump", "pump", {on: false, mode: "auto", outletPressureKPa: 700}),
        n("branch", "branch", {open: true, flowLpm: 360}),
      ],
      edges: [e("h1", "hose64", "pump", "branch")],
    };
    expect(stepRuntimes(graph, {}, 1 / 60).runtimes).toEqual({});
  });
});
