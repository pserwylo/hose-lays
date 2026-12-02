import {describe, expect, it} from "vitest";
import type {Edge, Node} from "@xyflow/react";
import {frictionLossPer30m, solve, toReadings} from "./solver.ts";
import {branchFlowLpm} from "./constants.ts";
import type {Graph} from "./operations.ts";

const n = (id: string, type: string, data: Record<string, unknown> = {}): Node =>
  ({id, type, position: {x: 0, y: 0}, data});

const e = (id: string, type: string, source: string, target: string, extra: Partial<Edge> = {}): Edge =>
  ({id, type, source, target, data: {lengthMeters: 30}, ...extra});

describe("frictionLossPer30m", () => {
  it("uses the 64mm brackets, lower bound inclusive", () => {
    expect(frictionLossPer30m(64, 0)).toBe(50);
    expect(frictionLossPer30m(64, 500)).toBe(50);
    expect(frictionLossPer30m(64, 501)).toBe(100);
  });

  it("uses the 38mm brackets with a step at 250 L/min", () => {
    expect(frictionLossPer30m(38, 250)).toBe(100);
    expect(frictionLossPer30m(38, 251)).toBe(250);
  });

  it("models 25mm with the 38mm rules", () => {
    expect(frictionLossPer30m(25, 200)).toBe(100);
    expect(frictionLossPer30m(25, 300)).toBe(250);
  });
});

describe("solve", () => {
  it("propagates flow upstream and pressure downstream through a chain", () => {
    const graph: Graph = {
      nodes: [
        n("hydrant", "hydrant", {on: true, staticPressureKPa: 800}),
        n("pump", "pump", {on: true, outletPressureKPa: 700}),
        n("branch", "branch", {open: true, flowLpm: 200}),
      ],
      edges: [e("h1", "hose64", "hydrant", "pump"), e("h2", "hose64", "pump", "branch")],
    };

    const {nodes, edges} = solve(graph);

    // The branch is rated 200 at 700 kPa but only 650 kPa reaches it, so it
    // draws less (and draws the whole trunk with it).
    const flow = branchFlowLpm(200, 650);
    expect(edges.h1).toEqual({flowLpm: flow, lossKPa: 50});
    expect(edges.h2).toEqual({flowLpm: flow, lossKPa: 50});
    expect(nodes.hydrant).toEqual({inputKPa: null, outputKPa: 800, flowLpm: flow});
    expect(nodes.pump).toEqual({inputKPa: 750, outputKPa: 700, flowLpm: flow});
    expect(nodes.branch.inputKPa).toBe(650);
  });

  it("lets a branch draw its rated flow when it receives the rated pressure", () => {
    const graph: Graph = {
      nodes: [
        n("pump", "pump", {on: true, outletPressureKPa: 700}),
        n("branch", "branch", {open: true, flowLpm: 230}),
      ],
      edges: [e("h1", "hose64", "pump", "branch")],
    };

    // 700 kPa arrives via a 64mm hose at 230 L/min (50 kPa loss), so the
    // branch draws its rating almost exactly.
    const {nodes} = solve(graph);
    expect(nodes.branch.inputKPa).toBe(650);
    expect(nodes.branch.flowLpm).toBeCloseTo(branchFlowLpm(230, 650), 6);
  });

  it("passes more than the rated flow when the branch is over-pressured", () => {
    const graph: Graph = {
      nodes: [
        n("pump", "pump", {on: true, outletPressureKPa: 1400}),
        n("branch", "branch", {open: true, flowLpm: 115}),
      ],
      edges: [e("h1", "hose64", "pump", "branch")],
    };

    // Rated 115 at 700 kPa; at 1350 kPa the orifice passes well over that.
    const {nodes} = solve(graph);
    expect(nodes.branch.inputKPa).toBe(1350);
    expect(nodes.branch.flowLpm).toBeCloseTo(branchFlowLpm(115, 1350), 6);
    expect(nodes.branch.flowLpm).toBeGreaterThan(115);
  });

  it("scales loss by hose length", () => {
    const graph: Graph = {
      nodes: [n("hydrant", "hydrant", {on: true}), n("branch", "branch", {open: true, flowLpm: 200})],
      edges: [e("h1", "hose64", "hydrant", "branch", {data: {lengthMeters: 60}})],
    };

    expect(solve(graph).edges.h1.lossKPa).toBe(100);
  });

  it("has no flow or loss when every branch is closed", () => {
    const graph: Graph = {
      nodes: [n("hydrant", "hydrant", {on: true}), n("branch", "branch", {open: false, flowLpm: 200})],
      edges: [e("h1", "hose64", "hydrant", "branch")],
    };

    const {nodes, edges} = solve(graph);

    expect(edges.h1).toEqual({flowLpm: 0, lossKPa: 0});
    expect(nodes.branch.inputKPa).toBe(800);
  });

  it("supplies nothing when the hydrant is off", () => {
    const graph: Graph = {
      nodes: [n("hydrant", "hydrant", {on: false}), n("branch", "branch", {open: true, flowLpm: 200})],
      edges: [e("h1", "hose64", "hydrant", "branch")],
    };

    const {nodes} = solve(graph);

    expect(nodes.hydrant.outputKPa).toBe(0);
    expect(nodes.branch.inputKPa).toBe(0);
  });

  it("passes intake through a stopped pump", () => {
    const graph: Graph = {
      nodes: [
        n("hydrant", "hydrant", {on: true}),
        n("pump", "pump", {on: false, outletPressureKPa: 700}),
        n("branch", "branch", {open: true, flowLpm: 200}),
      ],
      edges: [e("h1", "hose64", "hydrant", "pump"), e("h2", "hose64", "pump", "branch")],
    };

    const {nodes} = solve(graph);

    expect(nodes.pump).toEqual({inputKPa: 750, outputKPa: 750, flowLpm: 200});
    expect(nodes.branch.inputKPa).toBe(700);
  });

  it("lets a running pump supply from its tank with no intake", () => {
    const graph: Graph = {
      nodes: [
        n("pump", "pump", {on: true, outletPressureKPa: 700}),
        n("branch", "branch", {open: true, flowLpm: 200}),
      ],
      edges: [e("h1", "hose64", "pump", "branch")],
    };

    const {nodes} = solve(graph);

    expect(nodes.pump.inputKPa).toBeNull();
    expect(nodes.pump.outputKPa).toBe(700);
    expect(nodes.branch.inputKPa).toBe(650);
  });

  it("clamps a pump to the 1400 kPa hose limit", () => {
    const graph: Graph = {
      nodes: [n("pump", "pump", {on: true, outletPressureKPa: 2000})],
      edges: [],
    };

    expect(solve(graph).nodes.pump.outputKPa).toBe(1400);
  });

  it("stops flow through a closed gated Y port but not the other", () => {
    const graph: Graph = {
      nodes: [
        n("hydrant", "hydrant", {on: true}),
        n("gatedY", "gatedY", {gates: {"outlet-1": false, "outlet-2": true}}),
        n("branchA", "branch", {open: true, flowLpm: 200}),
        n("branchB", "branch", {open: true, flowLpm: 100}),
      ],
      edges: [
        e("h0", "hose64", "hydrant", "gatedY"),
        e("h1", "hose64", "gatedY", "branchA", {sourceHandle: "outlet-1"}),
        e("h2", "hose64", "gatedY", "branchB", {sourceHandle: "outlet-2"}),
      ],
    };

    const {nodes, edges} = solve(graph);

    expect(edges.h1).toEqual({flowLpm: 0, lossKPa: 0});
    expect(edges.h2).toEqual({flowLpm: 100, lossKPa: 50});
    expect(nodes.gatedY.flowLpm).toBe(100);
    expect(nodes.gatedY.inputKPa).toBe(750);
    expect(nodes.branchA.inputKPa).toBe(750);
  });

  it("stops flow through a closed pump outlet but not the others", () => {
    const graph: Graph = {
      nodes: [
        n("pump", "pump", {on: true, outletPressureKPa: 700, gates: {"outlet-1": false, "outlet-2": true}}),
        n("branchA", "branch", {open: true, flowLpm: 200}),
        n("branchB", "branch", {open: true, flowLpm: 100}),
      ],
      edges: [
        e("h1", "hose64", "pump", "branchA", {sourceHandle: "outlet-1"}),
        e("h2", "hose64", "pump", "branchB", {sourceHandle: "outlet-2"}),
      ],
    };

    const {nodes, edges} = solve(graph);

    const flow = branchFlowLpm(100, 650);
    expect(edges.h1).toEqual({flowLpm: 0, lossKPa: 0});
    expect(edges.h2).toEqual({flowLpm: flow, lossKPa: 50});
    expect(nodes.pump.flowLpm).toBeCloseTo(flow, 6);
  });

  it("leaves pump outlets open when no gate is authored", () => {
    const graph: Graph = {
      nodes: [
        n("pump", "pump", {on: true, outletPressureKPa: 700}),
        n("branch", "branch", {open: true, flowLpm: 200}),
      ],
      edges: [e("h1", "hose64", "pump", "branch", {sourceHandle: "outlet-3"})],
    };

    const flow = branchFlowLpm(200, 650);
    expect(solve(graph).edges.h1).toEqual({flowLpm: flow, lossKPa: 50});
  });

  it("treats an open end as a dead end", () => {
    const graph: Graph = {
      nodes: [n("hydrant", "hydrant", {on: true}), n("openEnd", "openEnd")],
      edges: [e("h1", "hose64", "hydrant", "openEnd")],
    };

    const {nodes, edges} = solve(graph);

    expect(edges.h1).toEqual({flowLpm: 0, lossKPa: 0});
    expect(nodes.openEnd).toEqual({inputKPa: 800, outputKPa: 800, flowLpm: 0});
  });

  it("uses the 38mm rules for a 25mm hose", () => {
    const graph: Graph = {
      nodes: [n("hydrant", "hydrant", {on: true}), n("branch", "branch", {open: true, flowLpm: 300})],
      edges: [e("h1", "hose25", "hydrant", "branch")],
    };

    expect(solve(graph).edges.h1.lossKPa).toBe(250);
  });
});

describe("toReadings", () => {
  const graph: Graph = {
    nodes: [
      n("hydrant", "hydrant", {on: true, staticPressureKPa: 800}),
      n("pump", "pump", {on: true, outletPressureKPa: 700}),
      n("branch", "branch", {open: true, flowLpm: 200}),
    ],
    edges: [e("h1", "hose64", "hydrant", "pump"), e("h2", "hose64", "pump", "branch")],
  };

  it("labels a pump's intake, discharge and flow", () => {
    const readings = toReadings(graph, solve(graph));

    const flow = `${Math.round(branchFlowLpm(200, 650))} L/min`;
    expect(readings.pump).toEqual([
      {label: "Inlet pressure", value: "750 kPa"},
      {label: "Outlet pressure", value: "700 kPa"},
      {label: "Flow", value: flow},
    ]);
  });

  it("labels a hose's flow and friction loss", () => {
    const readings = toReadings(graph, solve(graph));

    const flow = `${Math.round(branchFlowLpm(200, 650))} L/min`;
    expect(readings.h1).toEqual([
      {label: "Flow", value: flow},
      {label: "Friction loss", value: "50 kPa"},
    ]);
  });

  it("shows a branch's nozzle pressure and the flow it actually draws", () => {
    const readings = toReadings(graph, solve(graph));

    const flow = `${Math.round(branchFlowLpm(200, 650))} L/min`;
    expect(readings.branch).toEqual([
      {label: "Inlet pressure", value: "650 kPa"},
      {label: "Flow", value: flow},
    ]);
  });

  it("shows a dash for a pump with no supply", () => {
    const lonely: Graph = {nodes: [n("pump", "pump", {on: false})], edges: []};

    expect(toReadings(lonely, solve(lonely)).pump).toEqual([
      {label: "Inlet pressure", value: "—"},
      {label: "Outlet pressure", value: "0 kPa"},
      {label: "Flow", value: "0 L/min"},
    ]);
  });
});
