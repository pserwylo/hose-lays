import {describe, expect, it} from "vitest";
import {addAppliance, addHose} from "./operations.ts";
import type {Graph} from "./operations.ts";

const emptyGraph: Graph = {nodes: [], edges: []};

describe("addAppliance", () => {
  it("adds a selected hydrant to an empty graph", () => {
    const graph = addAppliance(emptyGraph, "hydrant", 0);

    expect(graph.nodes).toHaveLength(1);
    expect(graph.nodes[0]).toMatchObject({id: "hydrant-0", type: "hydrant", selected: true});
    expect(graph.edges).toHaveLength(0);
  });

  it("selects the new appliance and deselects the previous one", () => {
    const withHydrant = addAppliance(emptyGraph, "hydrant", 0);
    const graph = addAppliance(withHydrant, "pump", 1);

    expect(graph.nodes.map((node) => node.id)).toEqual(["hydrant-0", "pump-1"]);
    expect(graph.nodes.filter((node) => node.selected).map((node) => node.id)).toEqual(["pump-1"]);
  });
});

describe("addHose", () => {
  it("lays a hose from the selected hydrant to a new open end", () => {
    const withHydrant = addAppliance(emptyGraph, "hydrant", 0);
    const {graph, focus} = addHose(withHydrant, "hose64", 1);

    expect(graph.nodes.map((node) => node.type)).toEqual(["hydrant", "openEnd"]);
    expect(graph.edges).toHaveLength(1);
    expect(graph.edges[0]).toMatchObject({
      id: "hose64-1",
      type: "hose64",
      source: "hydrant-0",
      sourceHandle: "outlet-1",
      target: "openEnd-1",
      targetHandle: null,
      data: {lengthMeters: 30},
    });
    expect(focus).toEqual({x: 0, y: 120});
  });

  it("selects the hose and leaves the open end unselected", () => {
    const withHydrant = addAppliance(emptyGraph, "hydrant", 0);
    const {graph} = addHose(withHydrant, "hose64", 1);

    expect(graph.edges[0].selected).toBe(true);
    expect(graph.nodes.some((node) => node.selected)).toBe(false);
  });

  it("uses the next free outlet on the anchor", () => {
    const withHydrant = addAppliance(emptyGraph, "hydrant", 0);
    const first = addHose(withHydrant, "hose64", 1).graph;
    // Re-select the hydrant, as laying a hose selects the hose instead.
    const reselected = {
      ...first,
      nodes: first.nodes.map((node) => (node.id === "hydrant-0" ? {...node, selected: true} : node)),
    };

    const {graph} = addHose(reselected, "hose64", 2);

    expect(graph.edges.map((edge) => edge.sourceHandle)).toEqual(["outlet-1", "outlet-2"]);
  });

  it("does nothing without a selected anchor", () => {
    const {graph, focus} = addHose(emptyGraph, "hose64", 0);

    expect(graph).toBe(emptyGraph);
    expect(focus).toBeNull();
  });

  it("extends the run: open end becomes a coupling and a new open end is appended", () => {
    const withHydrant = addAppliance(emptyGraph, "hydrant", 0);
    const first = addHose(withHydrant, "hose64", 1).graph;

    const {graph, focus} = addHose(first, "hose64", 2);

    expect(graph.nodes.map((node) => [node.id, node.type])).toEqual([
      ["hydrant-0", "hydrant"],
      ["openEnd-1", "coupling"],
      ["openEnd-2", "openEnd"],
    ]);
    expect(graph.edges.map((edge) => edge.id)).toEqual(["hose64-1", "hose64-2"]);
    // The inbound hose is untouched and still resolves against the coupling.
    expect(graph.edges[0]).toMatchObject({target: "openEnd-1", targetHandle: null});
    expect(graph.edges[1]).toMatchObject({
      source: "openEnd-1",
      sourceHandle: null,
      target: "openEnd-2",
      targetHandle: null,
      selected: true,
    });
    expect(graph.edges[0].selected).toBe(false);
    expect(graph.nodes.some((node) => node.selected)).toBe(false);
    expect(focus).toEqual(graph.nodes[2].position);
  });

  it("extends from a directly selected open end node", () => {
    const withHydrant = addAppliance(emptyGraph, "hydrant", 0);
    const first = addHose(withHydrant, "hose64", 1).graph;
    const selectOpenEnd: Graph = {
      nodes: first.nodes.map((node) => ({...node, selected: node.id === "openEnd-1"})),
      edges: first.edges.map((edge) => ({...edge, selected: false})),
    };

    const {graph} = addHose(selectOpenEnd, "hose38", 2);

    expect(graph.nodes.map((node) => node.type)).toEqual(["hydrant", "coupling", "openEnd"]);
    expect(graph.edges[1]).toMatchObject({type: "hose38", source: "openEnd-1", sourceHandle: null});
  });

  it("does nothing when the selected hose ends at a real appliance", () => {
    const graph: Graph = {
      nodes: [
        {id: "hydrant-0", type: "hydrant", position: {x: 0, y: 0}, data: {}},
        {id: "pump-1", type: "pump", position: {x: 0, y: 120}, data: {}},
      ],
      edges: [{id: "hose64-1", type: "hose64", source: "hydrant-0", target: "pump-1", selected: true}],
    };

    const result = addHose(graph, "hose64", 2);

    expect(result.graph).toBe(graph);
    expect(result.focus).toBeNull();
  });
});
