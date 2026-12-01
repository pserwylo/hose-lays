import {describe, expect, it} from "vitest";
import {addAppliance, addHose, connectAppliances} from "./operations.ts";
import type {Graph} from "./operations.ts";

const emptyGraph: Graph = {nodes: [], edges: []};

// hydrant-0 --hose64-1--> openEnd-1, with the hose selected.
const layFirstHose = (): Graph => {
  const hydrant = addAppliance(emptyGraph, "hydrant", 0);
  if (!hydrant) throw new Error("expected a hydrant");
  const hose = addHose(hydrant.graph, "hose64", 1);
  if (!hose) throw new Error("expected a hose");
  return hose.graph;
};

const selectNode = (graph: Graph, id: string): Graph => ({
  nodes: graph.nodes.map((node) => ({...node, selected: node.id === id})),
  edges: graph.edges.map((edge) => ({...edge, selected: false})),
});

describe("addAppliance", () => {
  it("bootstraps a selected hydrant on a blank canvas", () => {
    const result = addAppliance(emptyGraph, "hydrant", 0);

    expect(result?.graph.nodes).toEqual([
      {id: "hydrant-0", type: "hydrant", position: {x: 0, y: 0}, data: {}, selected: true},
    ]);
    expect(result?.graph.edges).toEqual([]);
  });

  it("refuses to append a non-hydrant appliance on a blank canvas", () => {
    expect(addAppliance(emptyGraph, "pump", 0)).toBeNull();
    expect(addAppliance(emptyGraph, "gatedY", 0)).toBeNull();
    expect(addAppliance(emptyGraph, "branch", 0)).toBeNull();
  });

  it("morphs an open end into a gated Y and rewrites the inbound handle", () => {
    const result = addAppliance(layFirstHose(), "gatedY", 2);

    expect(result?.graph.nodes.map((node) => [node.id, node.type])).toEqual([
      ["hydrant-0", "hydrant"],
      ["openEnd-1", "gatedY"],
    ]);
    expect(result?.graph.nodes[1].selected).toBe(true);
    expect(result?.graph.edges[0]).toMatchObject({target: "openEnd-1", targetHandle: "inlet", selected: false});
  });

  it("uses the first inlet when morphing into a pump", () => {
    const result = addAppliance(layFirstHose(), "pump", 2);

    expect(result?.graph.nodes[1].type).toBe("pump");
    expect(result?.graph.edges[0].targetHandle).toBe("inlet-1");
  });

  it("leaves the inbound handle null when morphing into a branch", () => {
    const result = addAppliance(layFirstHose(), "branch", 2);

    expect(result?.graph.nodes[1].type).toBe("branch");
    expect(result?.graph.edges[0].targetHandle).toBeNull();
  });

  it("appends an appliance to a selected appliance and connects it with a 64mm hose", () => {
    const hydrant = addAppliance(emptyGraph, "hydrant", 0);
    if (!hydrant) throw new Error("expected a hydrant");

    const result = addAppliance(hydrant.graph, "pump", 1);

    expect(result?.graph.nodes.map((node) => [node.id, node.type])).toEqual([
      ["hydrant-0", "hydrant"],
      ["pump-1", "pump"],
    ]);
    expect(result?.graph.nodes[0].selected).toBe(false);
    expect(result?.graph.nodes[1].selected).toBe(true);
    expect(result?.graph.edges[0]).toMatchObject({
      id: "hose64-1",
      type: "hose64",
      source: "hydrant-0",
      sourceHandle: "outlet-1",
      target: "pump-1",
      targetHandle: "inlet-1",
      data: {lengthMeters: 30},
      selected: false,
    });
    expect(result?.focus).toEqual({x: 0, y: 120});
  });

  it("uses the next free outlet when appending to an appliance", () => {
    const first = layFirstHose();
    const withHydrantSelected = selectNode(first, "hydrant-0");

    const result = addAppliance(withHydrantSelected, "pump", 2);

    expect(result?.graph.edges[1]).toMatchObject({
      source: "hydrant-0",
      sourceHandle: "outlet-2",
      target: "pump-2",
      targetHandle: "inlet-1",
    });
  });

  it("does nothing when the anchor appliance has no free outlet", () => {
    const graph: Graph = {
      nodes: [
        {id: "gatedY-0", type: "gatedY", position: {x: 0, y: 0}, data: {}, selected: true},
        {id: "openEnd-1", type: "openEnd", position: {x: -20, y: 120}, data: {}},
        {id: "openEnd-2", type: "openEnd", position: {x: 20, y: 120}, data: {}},
      ],
      edges: [
        {id: "hose64-1", type: "hose64", source: "gatedY-0", sourceHandle: "outlet-1", target: "openEnd-1", targetHandle: null},
        {id: "hose64-2", type: "hose64", source: "gatedY-0", sourceHandle: "outlet-2", target: "openEnd-2", targetHandle: null},
      ],
    };

    expect(addAppliance(graph, "pump", 3)).toBeNull();
  });

  it("does not append an appliance that has no inlet", () => {
    const hydrant = addAppliance(emptyGraph, "hydrant", 0);
    if (!hydrant) throw new Error("expected a hydrant");

    expect(addAppliance(hydrant.graph, "hydrant", 1)).toBeNull();
  });

  it("does not morph an open end into a hydrant", () => {
    expect(addAppliance(layFirstHose(), "hydrant", 2)).toBeNull();
  });
});

describe("addHose", () => {
  it("lays a hose from the selected hydrant to a new open end", () => {
    const withHydrant = addAppliance(emptyGraph, "hydrant", 0);
    if (!withHydrant) throw new Error("expected a hydrant");

    const result = addHose(withHydrant.graph, "hose64", 1);

    expect(result?.graph.nodes.map((node) => node.type)).toEqual(["hydrant", "openEnd"]);
    expect(result?.graph.edges[0]).toMatchObject({
      id: "hose64-1",
      type: "hose64",
      source: "hydrant-0",
      sourceHandle: "outlet-1",
      target: "openEnd-1",
      targetHandle: null,
      data: {lengthMeters: 30},
      selected: true,
    });
    expect(result?.focus).toEqual({x: 0, y: 120});
  });

  it("selects the hose and leaves the open end unselected", () => {
    const withHydrant = addAppliance(emptyGraph, "hydrant", 0);
    if (!withHydrant) throw new Error("expected a hydrant");

    const result = addHose(withHydrant.graph, "hose64", 1);

    expect(result?.graph.edges[0].selected).toBe(true);
    expect(result?.graph.nodes.some((node) => node.selected)).toBe(false);
  });

  it("uses the next free outlet on the anchor", () => {
    const first = layFirstHose();

    const result = addHose(selectNode(first, "hydrant-0"), "hose64", 2);

    expect(result?.graph.edges.map((edge) => edge.sourceHandle)).toEqual(["outlet-1", "outlet-2"]);
  });

  it("extends the run: open end becomes a coupling and a new open end is appended", () => {
    const result = addHose(layFirstHose(), "hose64", 2);

    expect(result?.graph.nodes.map((node) => [node.id, node.type])).toEqual([
      ["hydrant-0", "hydrant"],
      ["openEnd-1", "coupling"],
      ["openEnd-2", "openEnd"],
    ]);
    expect(result?.graph.edges.map((edge) => edge.id)).toEqual(["hose64-1", "hose64-2"]);
    // The inbound hose is untouched and still resolves against the coupling.
    expect(result?.graph.edges[0]).toMatchObject({target: "openEnd-1", targetHandle: null});
    expect(result?.graph.edges[1]).toMatchObject({
      source: "openEnd-1",
      sourceHandle: null,
      target: "openEnd-2",
      targetHandle: null,
      selected: true,
    });
    expect(result?.graph.edges[0].selected).toBe(false);
    expect(result?.graph.nodes.some((node) => node.selected)).toBe(false);
    expect(result?.focus).toEqual(result?.graph.nodes[2].position);
  });

  it("extends from a directly selected open end node", () => {
    const result = addHose(selectNode(layFirstHose(), "openEnd-1"), "hose38", 2);

    expect(result?.graph.nodes.map((node) => node.type)).toEqual(["hydrant", "coupling", "openEnd"]);
    expect(result?.graph.edges[1]).toMatchObject({type: "hose38", source: "openEnd-1", sourceHandle: null});
  });

  it("does nothing without a selected anchor", () => {
    expect(addHose(emptyGraph, "hose64", 0)).toBeNull();
  });

  it("does nothing when the selected hose ends at a real appliance", () => {
    const graph: Graph = {
      nodes: [
        {id: "hydrant-0", type: "hydrant", position: {x: 0, y: 0}, data: {}},
        {id: "pump-1", type: "pump", position: {x: 0, y: 120}, data: {}},
      ],
      edges: [{id: "hose64-1", type: "hose64", source: "hydrant-0", target: "pump-1", selected: true}],
    };

    expect(addHose(graph, "hose64", 2)).toBeNull();
  });
});

describe("connectAppliances", () => {
  // hydrant-0 selected, pump-1 free and unselected.
  const hydrantAndPump = (): Graph => ({
    nodes: [
      {id: "hydrant-0", type: "hydrant", position: {x: 0, y: 0}, data: {}, selected: true},
      {id: "pump-1", type: "pump", position: {x: 0, y: 120}, data: {}},
    ],
    edges: [],
  });

  it("lays a hose from the selected appliance to the tapped appliance", () => {
    const result = connectAppliances(hydrantAndPump(), "pump-1", "hose64", 2);

    expect(result?.graph.edges).toEqual([
      {
        id: "hose64-2",
        type: "hose64",
        source: "hydrant-0",
        sourceHandle: "outlet-1",
        target: "pump-1",
        targetHandle: "inlet-1",
        data: {lengthMeters: 30},
        selected: false,
      },
    ]);
    expect(result?.focus).toBeNull();
  });

  it("selects the tapped appliance so runs can be chained", () => {
    const result = connectAppliances(hydrantAndPump(), "pump-1", "hose64", 2);

    expect(result?.graph.nodes.find((node) => node.id === "pump-1")?.selected).toBe(true);
    expect(result?.graph.nodes.find((node) => node.id === "hydrant-0")?.selected).toBe(false);
  });

  it("uses the next free outlet and inlet", () => {
    const graph: Graph = {
      nodes: [
        {id: "pump-0", type: "pump", position: {x: 0, y: 0}, data: {}, selected: true},
        {id: "pump-1", type: "pump", position: {x: 0, y: 120}, data: {}},
      ],
      edges: [
        {id: "hose64-1", type: "hose64", source: "pump-0", sourceHandle: "outlet-1", target: "x", targetHandle: null},
        {id: "hose64-2", type: "hose64", source: "y", sourceHandle: null, target: "pump-1", targetHandle: "inlet-1"},
      ],
    };

    const result = connectAppliances(graph, "pump-1", "hose64", 3);

    expect(result?.graph.edges[2]).toMatchObject({
      source: "pump-0",
      sourceHandle: "outlet-2",
      target: "pump-1",
      targetHandle: "inlet-2",
    });
  });

  it("does nothing without a selected anchor", () => {
    const graph = hydrantAndPump();
    graph.nodes = graph.nodes.map((node) => ({...node, selected: false}));

    expect(connectAppliances(graph, "pump-1", "hose64", 2)).toBeNull();
  });

  it("does nothing when the tapped node is the anchor", () => {
    expect(connectAppliances(hydrantAndPump(), "hydrant-0", "hose64", 2)).toBeNull();
  });

  it("does nothing when the tapped node is not an appliance", () => {
    const graph: Graph = {
      nodes: [
        {id: "hydrant-0", type: "hydrant", position: {x: 0, y: 0}, data: {}, selected: true},
        {id: "openEnd-1", type: "openEnd", position: {x: 0, y: 120}, data: {}},
      ],
      edges: [],
    };

    expect(connectAppliances(graph, "openEnd-1", "hose64", 2)).toBeNull();
  });

  it("does nothing when the anchor has no free outlet", () => {
    const graph: Graph = {
      nodes: [
        {id: "branch-0", type: "branch", position: {x: 0, y: 0}, data: {}, selected: true},
        {id: "pump-1", type: "pump", position: {x: 0, y: 120}, data: {}},
      ],
      edges: [],
    };

    expect(connectAppliances(graph, "pump-1", "hose64", 2)).toBeNull();
  });

  it("does nothing when the tapped appliance has no free inlet", () => {
    const graph: Graph = {
      nodes: [
        {id: "pump-0", type: "pump", position: {x: 0, y: 0}, data: {}, selected: true},
        {id: "hydrant-1", type: "hydrant", position: {x: 0, y: 120}, data: {}},
      ],
      edges: [],
    };

    expect(connectAppliances(graph, "hydrant-1", "hose64", 2)).toBeNull();
  });
});
