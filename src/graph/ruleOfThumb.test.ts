import {describe, expect, it} from "vitest";
import type {Edge, Node} from "@xyflow/react";
import {ruleBracket, ruleOfThumbFor} from "./ruleOfThumb.ts";
import {solve} from "./solver.ts";
import type {Graph} from "./operations.ts";

const n = (id: string, type: string, data: Record<string, unknown> = {}): Node =>
  ({id, type, position: {x: 0, y: 0}, data});

const e = (id: string, type: string, source: string, target: string, extra: Partial<Edge> = {}): Edge =>
  ({id, type, source, target, data: {lengthMeters: 30}, ...extra});

describe("ruleBracket", () => {
  it("picks the narrow bracket a firefighter would use", () => {
    expect(ruleBracket(38, 200).lossPer30mKPa).toBe(100);
    expect(ruleBracket(38, 250).lossPer30mKPa).toBe(100);
    expect(ruleBracket(38, 251).lossPer30mKPa).toBe(250);
    expect(ruleBracket(38, 500).lossPer30mKPa).toBe(250);
  });

  it("picks the wide bracket for 64mm", () => {
    expect(ruleBracket(64, 400).lossPer30mKPa).toBe(50);
    expect(ruleBracket(64, 800).lossPer30mKPa).toBe(100);
  });

  it("caps at the top bracket when the flow runs past it", () => {
    expect(ruleBracket(38, 900).lossPer30mKPa).toBe(250);
    expect(ruleBracket(64, 1400).lossPer30mKPa).toBe(100);
  });
});

describe("ruleOfThumbFor", () => {
  it("works out a single hose's loss from the bracket and its length", () => {
    // A 64mm hose with 480 L/min: the wide bracket's 50 kPa per 30m.
    const graph: Graph = {
      nodes: [n("hydrant", "hydrant", {on: true}), n("branch", "branch", {open: true, flowLpm: 400})],
      edges: [e("h1", "hose64", "hydrant", "branch")],
    };
    const result = ruleOfThumbFor(graph, solve(graph), {edge: graph.edges[0]});

    expect(result?.bands).toEqual([
      {sizeLabel: "64mm", bracketLabel: "up to 500 L/min", perLengthKPa: 50, lengths: 1, totalKPa: 50},
    ]);
    expect(result?.totalKPa).toBe(50);
  });

  it("scales the rule with the number of lengths", () => {
    const graph: Graph = {
      nodes: [
        n("hydrant", "hydrant", {on: true}),
        n("c1", "coupling"),
        n("c2", "coupling"),
        n("branch", "branch", {open: true, flowLpm: 400}),
      ],
      edges: [
        e("h1", "hose64", "hydrant", "c1", {sourceHandle: "outlet-1"}),
        e("h2", "hose64", "c1", "c2"),
        e("h3", "hose64", "c2", "branch"),
      ],
    };
    const result = ruleOfThumbFor(graph, solve(graph), {edge: graph.edges[0]});
    // One length selected, three lengths in the run.
    expect(result?.bands[0].lengths).toBe(1);

    const run = ruleOfThumbFor(graph, solve(graph), {node: graph.nodes[3]});
    expect(run?.bands[0].lengths).toBe(3);
    expect(run?.totalKPa).toBe(150);
  });

  it("charges each diameter in a run its own bracket", () => {
    // pump --64mm--> gatedY --38mm--> branch: two bands at the run's flow.
    const graph: Graph = {
      nodes: [
        n("pump", "pump", {on: true, outletPressureKPa: 700}),
        n("gatedY", "gatedY"),
        n("branch", "branch", {open: true, flowLpm: 115}),
      ],
      edges: [
        e("h64", "hose64", "pump", "gatedY", {sourceHandle: "outlet-1"}),
        e("h38", "hose38", "gatedY", "branch", {sourceHandle: "outlet-1"}),
      ],
    };
    const solved = solve(graph);
    const result = ruleOfThumbFor(graph, solved, {node: graph.nodes[2]});
    const sizes = result?.bands.map((band) => band.sizeLabel);
    expect(sizes).toEqual(["38mm", "64mm"]);
    // The 38mm band is charged the narrow rate, the 64mm the wide rate, both at
    // the run's actual flow (which stays in the lower bracket here).
    expect(solved.nodes.branch.flowLpm).toBeLessThanOrEqual(250);
    expect(result?.bands.find((band) => band.sizeLabel === "38mm")?.perLengthKPa).toBe(100);
    expect(result?.bands.find((band) => band.sizeLabel === "64mm")?.perLengthKPa).toBe(50);
  });

  it("returns null when nothing is flowing", () => {
    const graph: Graph = {
      nodes: [n("hydrant", "hydrant", {on: true}), n("branch", "branch", {open: false, flowLpm: 400})],
      edges: [e("h1", "hose64", "hydrant", "branch")],
    };
    expect(ruleOfThumbFor(graph, solve(graph), {edge: graph.edges[0]})).toBeNull();
  });

  it("flags the rule as conservative inside the transition band", () => {
    // A 38mm branch drawing ~436 L/min: the flat rule charges 250 kPa for the
    // length while the smooth curve charges less, so the rule buys margin.
    const graph: Graph = {
      nodes: [n("hydrant", "hydrant", {on: true, staticPressureKPa: 800}), n("branch", "branch", {open: true, flowLpm: 475})],
      edges: [e("h1", "hose38", "hydrant", "branch")],
    };
    const result = ruleOfThumbFor(graph, solve(graph), {edge: graph.edges[0]});
    expect(result?.comparison).toBe("conservative");
    expect(result!.totalKPa).toBeGreaterThan(result!.actualKPa);
  });

  it("flags the rule as optimistic above the top bracket", () => {
    // ~594 L/min is past the 500 ceiling, which the rule cannot exceed, while
    // the real loss keeps climbing. There the rule undersells the loss.
    const graph: Graph = {
      nodes: [n("hydrant", "hydrant", {on: true, staticPressureKPa: 1400}), n("branch", "branch", {open: true, flowLpm: 475})],
      edges: [e("h1", "hose38", "hydrant", "branch")],
    };
    const result = ruleOfThumbFor(graph, solve(graph), {edge: graph.edges[0]});
    expect(result?.comparison).toBe("optimistic");
    expect(result!.totalKPa).toBeLessThan(result!.actualKPa);
  });

  it("reads as accurate when the flow sits on an anchor", () => {
    const graph: Graph = {
      nodes: [n("hydrant", "hydrant", {on: true, staticPressureKPa: 800}), n("branch", "branch", {open: true, flowLpm: 230})],
      edges: [e("h1", "hose38", "hydrant", "branch")],
    };
    const result = ruleOfThumbFor(graph, solve(graph), {edge: graph.edges[0]});
    expect(result?.comparison).toBe("accurate");
  });
});
