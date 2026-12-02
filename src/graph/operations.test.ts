import {describe, expect, it} from "vitest";
import {addAppliance, addHose, canAddAppliance, canAddHose} from "./operations.ts";
import type {Graph} from "./operations.ts";

const emptyGraph: Graph = {nodes: [], edges: []};

const selectEdge = (graph: Graph, id: string): Graph => ({
  nodes: graph.nodes.map((node) => ({...node, selected: false})),
  edges: graph.edges.map((edge) => ({...edge, selected: edge.id === id})),
});

// hydrant-0 -64-> coupling-1 -64-> coupling-2 -64-> pump-3, with one hose selected.
const relayLay = (selectedHose: string): Graph => ({
  nodes: [
    {id: "hydrant-0", type: "hydrant", position: {x: 0, y: 0}, data: {}},
    {id: "coupling-1", type: "coupling", position: {x: 0, y: 120}, data: {}},
    {id: "coupling-2", type: "coupling", position: {x: 0, y: 240}, data: {}},
    {id: "pump-3", type: "pump", position: {x: 0, y: 360}, data: {}},
  ],
  edges: [
    {id: "hose64-1", type: "hose64", source: "hydrant-0", sourceHandle: "outlet-1", target: "coupling-1", targetHandle: null, selected: selectedHose === "hose64-1"},
    {id: "hose64-2", type: "hose64", source: "coupling-1", sourceHandle: null, target: "coupling-2", targetHandle: null, selected: selectedHose === "hose64-2"},
    {id: "hose64-3", type: "hose64", source: "coupling-2", sourceHandle: null, target: "pump-3", targetHandle: "inlet-1", selected: selectedHose === "hose64-3"},
  ],
});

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
      {id: "hydrant-0", type: "hydrant", position: {x: 0, y: 0}, data: {on: true, staticPressureKPa: 800}, selected: true},
    ]);
    expect(result?.graph.edges).toEqual([]);
  });

  it("bootstraps a pump on a blank canvas, since it carries its own water", () => {
    const result = addAppliance(emptyGraph, "pump", 0);

    expect(result?.graph.nodes).toEqual([
      {
        id: "pump-0",
        type: "pump",
        position: {x: 0, y: 0},
        data: {on: false, mode: "manual", outletPressureKPa: 700, gates: {"outlet-1": true, "outlet-2": true, "outlet-3": true, "outlet-4": true}},
        selected: true,
      },
    ]);
  });

  it("refuses to append a downstream-only appliance on a blank canvas", () => {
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
    expect(result?.graph.nodes[1].data).toEqual({
      on: false,
      mode: "manual",
      outletPressureKPa: 700,
      gates: {"outlet-1": true, "outlet-2": true, "outlet-3": true, "outlet-4": true},
    });
    expect(result?.graph.edges[0].targetHandle).toBe("inlet-1");
  });

  it("leaves the inbound handle null when morphing into a branch", () => {
    const result = addAppliance(layFirstHose(), "branch", 2);

    expect(result?.graph.nodes[1].type).toBe("branch");
    expect(result?.graph.nodes[1].data).toEqual({open: false, flowLpm: 230});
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

  it("fans successive hoses out under a gated Y by outlet", () => {
    const graph: Graph = {
      nodes: [{id: "gatedY-0", type: "gatedY", position: {x: 0, y: 0}, data: {}, selected: true}],
      edges: [],
    };

    const first = addHose(graph, "hose64", 1);
    expect(first?.graph.nodes[1].position).toEqual({x: 0, y: 120});

    const second = addHose(selectNode(first!.graph, "gatedY-0"), "hose64", 2);
    const secondOpenEnd = second?.graph.nodes.find((node) => node.id === "openEnd-2");
    expect(secondOpenEnd?.position).toEqual({x: 40, y: 120});
    expect(second?.graph.edges.map((edge) => edge.sourceHandle)).toEqual(["outlet-1", "outlet-2"]);
  });

  it("extends from a directly selected open end node", () => {
    const result = addHose(selectNode(layFirstHose(), "openEnd-1"), "hose38", 2);

    expect(result?.graph.nodes.map((node) => node.type)).toEqual(["hydrant", "coupling", "openEnd"]);
    expect(result?.graph.edges[1]).toMatchObject({type: "hose38", source: "openEnd-1", sourceHandle: null});
  });

  it("does nothing without a selected anchor", () => {
    expect(addHose(emptyGraph, "hose64", 0)).toBeNull();
  });

  it("extends the run when the selected hose ends at a real appliance", () => {
    const graph: Graph = {
      nodes: [
        {id: "pump-0", type: "pump", position: {x: 0, y: 0}, data: {}},
        {id: "branch-1", type: "branch", position: {x: 0, y: 120}, data: {}},
      ],
      edges: [
        {
          id: "hose64-1",
          type: "hose64",
          source: "pump-0",
          sourceHandle: "outlet-1",
          target: "branch-1",
          targetHandle: null,
          selected: true,
        },
      ],
    };

    const result = addHose(graph, "hose38", 2);

    expect(result?.graph.nodes.map((node) => [node.id, node.type])).toEqual([
      ["pump-0", "pump"],
      ["branch-1", "branch"],
      ["coupling-2", "coupling"],
    ]);
    // The appliance shifts one hose length downstream; the seam sits where it was.
    expect(result?.graph.nodes[1].position).toEqual({x: 0, y: 240});
    expect(result?.graph.nodes[2].position).toEqual({x: 0, y: 120});
    // The selected hose now feeds the coupling, keeping its own diameter.
    expect(result?.graph.edges[0]).toMatchObject({
      id: "hose64-1",
      source: "pump-0",
      sourceHandle: "outlet-1",
      target: "coupling-2",
      targetHandle: null,
      selected: false,
    });
    // A fresh hose runs from the coupling into the appliance's inlet.
    expect(result?.graph.edges[1]).toMatchObject({
      id: "hose38-2",
      type: "hose38",
      source: "coupling-2",
      sourceHandle: null,
      target: "branch-1",
      targetHandle: null,
      data: {lengthMeters: 30},
      selected: true,
    });
    expect(result?.graph.nodes.some((node) => node.selected)).toBe(false);
    expect(result?.focus).toEqual({x: 0, y: 240});
  });

  it("keeps the appliance inlet handle when splicing a coupling", () => {
    const graph: Graph = {
      nodes: [
        {id: "hydrant-0", type: "hydrant", position: {x: 0, y: 0}, data: {}},
        {id: "pump-1", type: "pump", position: {x: 0, y: 120}, data: {}},
      ],
      edges: [
        {
          id: "hose64-1",
          type: "hose64",
          source: "hydrant-0",
          sourceHandle: "outlet-1",
          target: "pump-1",
          targetHandle: "inlet-1",
          selected: true,
        },
      ],
    };

    const result = addHose(graph, "hose64", 2);

    expect(result?.graph.edges[1]).toMatchObject({source: "coupling-2", target: "pump-1", targetHandle: "inlet-1"});
    expect(result?.graph.nodes[1].position).toEqual({x: 0, y: 240});
  });

  it("splices a coupling into the first hose of a relay run and shifts the rest downstream", () => {
    const result = addHose(relayLay("hose64-1"), "hose64", 4);

    expect(result?.graph.nodes.map((node) => [node.id, node.position.y])).toEqual([
      ["hydrant-0", 0],
      ["coupling-1", 240],
      ["coupling-2", 360],
      ["pump-3", 480],
      ["coupling-4", 120],
    ]);
    // The selected hose now feeds the new coupling; a fresh hose continues the run.
    expect(result?.graph.edges.find((edge) => edge.id === "hose64-1")).toMatchObject({
      source: "hydrant-0", target: "coupling-4", targetHandle: null, selected: false,
    });
    expect(result?.graph.edges.find((edge) => edge.id === "hose64-4")).toMatchObject({
      source: "coupling-4", sourceHandle: null, target: "coupling-1", targetHandle: null, selected: true,
    });
  });

  it("splices a coupling into a middle hose without disturbing the hose upstream", () => {
    const result = addHose(relayLay("hose64-2"), "hose64", 4);

    expect(result?.graph.nodes.map((node) => [node.id, node.position.y])).toEqual([
      ["hydrant-0", 0],
      ["coupling-1", 120],
      ["coupling-2", 360],
      ["pump-3", 480],
      ["coupling-4", 240],
    ]);
    // The upstream hose is untouched.
    expect(result?.graph.edges.find((edge) => edge.id === "hose64-1")).toMatchObject({target: "coupling-1"});
    expect(result?.graph.edges.find((edge) => edge.id === "hose64-2")).toMatchObject({target: "coupling-4"});
    expect(result?.graph.edges.find((edge) => edge.id === "hose64-4")).toMatchObject({source: "coupling-4", target: "coupling-2"});
  });

  it("splices the last hose of a relay run at the appliance inlet", () => {
    const result = addHose(relayLay("hose64-3"), "hose64", 4);

    expect(result?.graph.edges.find((edge) => edge.id === "hose64-3")).toMatchObject({target: "coupling-4"});
    expect(result?.graph.edges.find((edge) => edge.id === "hose64-4")).toMatchObject({
      source: "coupling-4", target: "pump-3", targetHandle: "inlet-1",
    });
  });

  it("shifts the whole downstream subtree when splicing before a branch point", () => {
    const graph: Graph = {
      nodes: [
        {id: "pump-0", type: "pump", position: {x: 0, y: 0}, data: {}},
        {id: "gatedY-1", type: "gatedY", position: {x: 0, y: 120}, data: {}},
        {id: "branch-2", type: "branch", position: {x: -20, y: 240}, data: {}},
        {id: "branch-3", type: "branch", position: {x: 20, y: 240}, data: {}},
      ],
      edges: [
        {id: "hose64-1", type: "hose64", source: "pump-0", sourceHandle: "outlet-1", target: "gatedY-1", targetHandle: "inlet", selected: true},
        {id: "hose64-2", type: "hose64", source: "gatedY-1", sourceHandle: "outlet-1", target: "branch-2", targetHandle: null, selected: false},
        {id: "hose64-3", type: "hose64", source: "gatedY-1", sourceHandle: "outlet-2", target: "branch-3", targetHandle: null, selected: false},
      ],
    };

    const result = addHose(graph, "hose64", 4);

    // The gated Y and both branches shift down together, preserving their layout.
    expect(result?.graph.nodes.map((node) => [node.id, node.position])).toEqual([
      ["pump-0", {x: 0, y: 0}],
      ["gatedY-1", {x: 0, y: 240}],
      ["branch-2", {x: -20, y: 360}],
      ["branch-3", {x: 20, y: 360}],
      ["coupling-4", {x: 0, y: 120}],
    ]);
  });

  it("does not splice a hose whose run never reaches an appliance", () => {
    const dangling: Graph = {
      nodes: [
        {id: "hydrant-0", type: "hydrant", position: {x: 0, y: 0}, data: {}},
        {id: "coupling-1", type: "coupling", position: {x: 0, y: 120}, data: {}},
      ],
      edges: [
        {id: "hose64-1", type: "hose64", source: "hydrant-0", sourceHandle: "outlet-1", target: "coupling-1", targetHandle: null, selected: true},
      ],
    };

    expect(addHose(dangling, "hose64", 2)).toBeNull();
    expect(canAddHose(dangling)).toBe(false);
  });
});

describe("canAddAppliance", () => {
  it("offers the water sources (hydrant and pump) on a blank canvas", () => {
    expect(canAddAppliance(emptyGraph, "hydrant")).toBe(true);
    expect(canAddAppliance(emptyGraph, "pump")).toBe(true);
    expect(canAddAppliance(emptyGraph, "gatedY")).toBe(false);
    expect(canAddAppliance(emptyGraph, "branch")).toBe(false);
  });

  it("offers any appliance with an inlet when a pump is selected, but not a hydrant", () => {
    const hydrant = addAppliance(emptyGraph, "hydrant", 0)!.graph;
    const withPump = selectNode(addAppliance(hydrant, "pump", 1)!.graph, "pump-1");

    expect(canAddAppliance(withPump, "pump")).toBe(true);
    expect(canAddAppliance(withPump, "gatedY")).toBe(true);
    expect(canAddAppliance(withPump, "branch")).toBe(true);
    expect(canAddAppliance(withPump, "hydrant")).toBe(false);
  });

  it("offers nothing when a branch is selected", () => {
    const hydrant = addAppliance(emptyGraph, "hydrant", 0)!.graph;
    const withBranch = selectNode(addAppliance(hydrant, "branch", 1)!.graph, "branch-1");

    expect(canAddAppliance(withBranch, "pump")).toBe(false);
    expect(canAddAppliance(withBranch, "gatedY")).toBe(false);
    expect(canAddAppliance(withBranch, "branch")).toBe(false);
  });

  it("offers every inlet appliance when an open end is selected", () => {
    const withOpenEnd = selectNode(layFirstHose(), "openEnd-1");

    expect(canAddAppliance(withOpenEnd, "pump")).toBe(true);
    expect(canAddAppliance(withOpenEnd, "gatedY")).toBe(true);
    expect(canAddAppliance(withOpenEnd, "branch")).toBe(true);
    expect(canAddAppliance(withOpenEnd, "hydrant")).toBe(false);
  });

  it("stops offering appliances once the anchor has no free outlet", () => {
    const full: Graph = {
      nodes: [{id: "gatedY-0", type: "gatedY", position: {x: 0, y: 0}, data: {}, selected: true}],
      edges: [
        {id: "hose64-1", type: "hose64", source: "gatedY-0", sourceHandle: "outlet-1", target: "openEnd-1", targetHandle: null},
        {id: "hose64-2", type: "hose64", source: "gatedY-0", sourceHandle: "outlet-2", target: "openEnd-2", targetHandle: null},
      ],
    };

    expect(canAddAppliance(full, "pump")).toBe(false);
  });
});

describe("canAddHose", () => {
  it("offers no hose without a selection", () => {
    expect(canAddHose(emptyGraph)).toBe(false);
  });

  it("offers a hose from an appliance that has a free outlet", () => {
    const hydrant = addAppliance(emptyGraph, "hydrant", 0)!.graph;

    expect(canAddHose(selectNode(hydrant, "hydrant-0"))).toBe(true);
  });

  it("stops offering a hose once the anchor's outlets are all used", () => {
    const full: Graph = {
      nodes: [{id: "gatedY-0", type: "gatedY", position: {x: 0, y: 0}, data: {}, selected: true}],
      edges: [
        {id: "hose64-1", type: "hose64", source: "gatedY-0", sourceHandle: "outlet-1", target: "openEnd-1", targetHandle: null},
        {id: "hose64-2", type: "hose64", source: "gatedY-0", sourceHandle: "outlet-2", target: "openEnd-2", targetHandle: null},
      ],
    };

    expect(canAddHose(full)).toBe(false);
  });

  it("does not offer a hose from a branch, which has no outlet", () => {
    const hydrant = addAppliance(emptyGraph, "hydrant", 0)!.graph;
    const withBranch = selectNode(addAppliance(hydrant, "branch", 1)!.graph, "branch-1");

    expect(canAddHose(withBranch)).toBe(false);
  });

  it("offers a hose from a selected open end", () => {
    expect(canAddHose(selectNode(layFirstHose(), "openEnd-1"))).toBe(true);
  });

  it("offers a hose for any hose upstream of an appliance in a relay run", () => {
    expect(canAddHose(relayLay("hose64-1"))).toBe(true);
    expect(canAddHose(relayLay("hose64-2"))).toBe(true);
    expect(canAddHose(relayLay("hose64-3"))).toBe(true);
  });

  it("offers a hose when a hose ending at an appliance is selected", () => {
    const graph: Graph = {
      nodes: [
        {id: "pump-0", type: "pump", position: {x: 0, y: 0}, data: {}},
        {id: "branch-1", type: "branch", position: {x: 0, y: 120}, data: {}},
      ],
      edges: [
        {id: "hose64-1", type: "hose64", source: "pump-0", sourceHandle: "outlet-1", target: "branch-1", targetHandle: null},
      ],
    };

    expect(canAddHose(selectEdge(graph, "hose64-1"))).toBe(true);
  });
});
