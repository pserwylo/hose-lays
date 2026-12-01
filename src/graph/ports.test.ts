import {describe, expect, it} from "vitest";
import type {Edge, Node} from "@xyflow/react";
import {firstInlet, getFreeInlet, getFreeOutlet, isAppliance, nodePorts} from "./components/nodes/ports.ts";

describe("nodePorts", () => {
  it("declares the inlets and outlets for each node type", () => {
    expect(nodePorts.hydrant).toEqual({inlets: [], outlets: ["outlet-1", "outlet-2"]});
    expect(nodePorts.pump.inlets).toEqual(["inlet-1", "inlet-2", "inlet-3", "inlet-4"]);
    expect(nodePorts.pump.outlets).toEqual(["outlet-1", "outlet-2", "outlet-3", "outlet-4"]);
    expect(nodePorts.gatedY).toEqual({inlets: ["inlet"], outlets: ["outlet-1", "outlet-2"]});
    expect(nodePorts.branch).toEqual({inlets: [null], outlets: []});
    expect(nodePorts.coupling).toEqual({inlets: [null], outlets: [null]});
    expect(nodePorts.openEnd).toEqual({inlets: [null], outlets: [null]});
  });
});

describe("firstInlet", () => {
  it("returns the inlet an open end morphs onto", () => {
    expect(firstInlet("gatedY")).toBe("inlet");
    expect(firstInlet("pump")).toBe("inlet-1");
    expect(firstInlet("branch")).toBeNull();
  });

  it("is undefined for types that cannot be morphed into", () => {
    expect(firstInlet("hydrant")).toBeUndefined();
    expect(firstInlet("unknown")).toBeUndefined();
  });
});

describe("getFreeOutlet", () => {
  const hydrant: Node = {id: "hydrant-0", type: "hydrant", position: {x: 0, y: 0}, data: {}};

  it("returns the first outlet not already used by an edge", () => {
    expect(getFreeOutlet(hydrant, [])).toBe("outlet-1");

    const edges: Edge[] = [{id: "hose64-1", source: "hydrant-0", sourceHandle: "outlet-1", target: "openEnd-1"}];
    expect(getFreeOutlet(hydrant, edges)).toBe("outlet-2");
  });

  it("returns undefined when every outlet is used or the type is unknown", () => {
    const edges: Edge[] = [
      {id: "a", source: "hydrant-0", sourceHandle: "outlet-1", target: "x"},
      {id: "b", source: "hydrant-0", sourceHandle: "outlet-2", target: "y"},
    ];
    expect(getFreeOutlet(hydrant, edges)).toBeUndefined();
    expect(getFreeOutlet({...hydrant, type: "unknown"}, [])).toBeUndefined();
  });
});

describe("getFreeInlet", () => {
  const pump: Node = {id: "pump-0", type: "pump", position: {x: 0, y: 0}, data: {}};

  it("returns the first inlet not already used by an edge", () => {
    expect(getFreeInlet(pump, [])).toBe("inlet-1");

    const edges: Edge[] = [{id: "hose64-1", source: "hydrant-0", target: "pump-0", targetHandle: "inlet-1"}];
    expect(getFreeInlet(pump, edges)).toBe("inlet-2");
  });

  it("matches a null-handle inlet on terminal nodes", () => {
    const branch: Node = {id: "branch-0", type: "branch", position: {x: 0, y: 0}, data: {}};
    expect(getFreeInlet(branch, [])).toBeNull();

    const edges: Edge[] = [{id: "hose64-1", source: "pump-0", target: "branch-0", targetHandle: null}];
    expect(getFreeInlet(branch, edges)).toBeUndefined();
  });

  it("returns undefined when every inlet is used or the type is unknown", () => {
    const edges: Edge[] = [1, 2, 3, 4].map((n) => ({
      id: `hose64-${n}`,
      source: "x",
      target: "pump-0",
      targetHandle: `inlet-${n}`,
    }));
    expect(getFreeInlet(pump, edges)).toBeUndefined();
    expect(getFreeInlet({...pump, type: "unknown"}, [])).toBeUndefined();
  });
});

describe("isAppliance", () => {
  it("distinguishes appliances from placeholder and seam nodes", () => {
    const node = (type: string): Node => ({id: `${type}-0`, type, position: {x: 0, y: 0}, data: {}});

    expect(isAppliance(node("hydrant"))).toBe(true);
    expect(isAppliance(node("pump"))).toBe(true);
    expect(isAppliance(node("gatedY"))).toBe(true);
    expect(isAppliance(node("branch"))).toBe(true);
    expect(isAppliance(node("openEnd"))).toBe(false);
    expect(isAppliance(node("coupling"))).toBe(false);
    expect(isAppliance(node("unknown"))).toBe(false);
  });
});
