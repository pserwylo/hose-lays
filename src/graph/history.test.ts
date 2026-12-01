import {describe, expect, it} from "vitest";
import {commit, createHistory, redo, undo} from "./history.ts";
import type {Graph} from "./operations.ts";

const graph = (id: string): Graph => ({
  nodes: [{id, position: {x: 0, y: 0}, data: {}}],
  edges: [],
});

const ids = (history: {present: Graph; past: Graph[]; future: Graph[]}) => ({
  present: history.present.nodes[0].id,
  past: history.past.map((snapshot) => snapshot.nodes[0].id),
  future: history.future.map((snapshot) => snapshot.nodes[0].id),
});

describe("history", () => {
  it("starts with no undo or redo", () => {
    const start = createHistory(graph("a"));

    expect(ids(start)).toEqual({present: "a", past: [], future: []});
    expect(undo(start)).toBe(start);
    expect(redo(start)).toBe(start);
  });

  it("pushes a structural commit onto the undo stack", () => {
    const after = commit(createHistory(graph("a")), graph("b"), true);

    expect(ids(after)).toEqual({present: "b", past: ["a"], future: []});
  });

  it("replaces the present without a step for silent commits", () => {
    const after = commit(createHistory(graph("a")), graph("a-moved"), false);

    expect(ids(after)).toEqual({present: "a-moved", past: [], future: []});
  });

  it("ignores a commit that does not change the present", () => {
    const start = createHistory(graph("a"));

    expect(commit(start, start.present, true)).toBe(start);
  });

  it("drops the redo stack on a new structural commit", () => {
    const undone = undo(commit(createHistory(graph("a")), graph("b"), true));
    const after = commit(undone, graph("c"), true);

    expect(ids(after)).toEqual({present: "c", past: ["a"], future: []});
  });

  it("undoes and redoes structural steps", () => {
    const second = commit(commit(createHistory(graph("a")), graph("b"), true), graph("c"), true);
    const back = undo(second);
    const forward = redo(back);

    expect(ids(back)).toEqual({present: "b", past: ["a"], future: ["c"]});
    expect(ids(forward)).toEqual({present: "c", past: ["a", "b"], future: []});
  });

  it("stops at the ends of the stack", () => {
    const one = commit(createHistory(graph("a")), graph("b"), true);
    const undone = undo(one);

    expect(undo(undone)).toBe(undone);
    expect(redo(one)).toBe(one);
  });
});
