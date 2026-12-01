# Proposal: rework "Add node"

Status: the core is implemented — the `openEnd` node, anchor resolution, hose
extension (`openEnd` -> `coupling`), appliance morphing, viewport panning, the shared
port spec (`src/graph/components/nodes/ports.ts`), and the vitest suite. This doc now
tracks what is left.

## Remaining

### Context-sensitive add menu

The menu (`src/components/AddMenu.tsx`) shows every item unconditionally; invalid taps
are silent no-ops. It should offer only what the anchor accepts:

- Anchor is an `openEnd` — hoses and `Pump` / `Gated Y` / `Branch`.
- Anchor is an appliance with a free outlet — hoses only.
- Anchor is terminal (`branch`) or has no free outlet — nothing downstream.
- Blank canvas — `Hydrant` only.

### Anchor fallback

Resolution today: a selected node, or the `openEnd` targeted by a selected edge.
Still to do:

- Nothing selected (blank canvas / after deselect) — the downstream-most `openEnd`,
  else the last node.
- Selected edge whose target is a real appliance — the rule is still loose ("use the
  run tail"); currently a no-op.

### Branching from a multi-outlet appliance

Selection is the anchor, so after `Add Branch` the branch is selected, and branching
the gated Y's *other* outlet needs the gated Y re-selected first. Scenario 4 below
assumes this happens without re-selecting. Decide whether re-selecting is acceptable
or the anchor rule needs to be smarter.

### Spawn placement and panning for the hydrant bootstrap

Hose adds place the new `openEnd` downstream of the anchor (`+120px` in `y`,
`PIXELS_PER_METER * HOSE_LENGTH_METERS`, small `x` jitter) and pan to it with
`setCenter` at the current zoom. The appliance path is inconsistent:

- A bootstrapped `Hydrant` still drops at the legacy `{ x: index * 40, y: index * 40 }`
  diagonal, which is often off-screen, and does not pan.
- A morph happens in place, so it needs no pan.

Give the bootstrap the same downstream placement and `setCenter` treatment.

### Force-layout pinning

`useHoseForceLayout` is currently disabled (commented out in `src/App.tsx`). When
re-enabled, a lone `openEnd` will be pushed around by `forceManyBody(-180)` and
`forceCollide(45)`, while `forceHoseTether` only pulls past 30m.

- Pin the `openEnd` (`fx`/`fy`) while it is open; release it when it morphs, same idea
  as `isFixed` (`src/graph/components/nodes/utils.ts`).

### Editing an existing edge (diameter and length)

The "diameter is cheap to change later" premise assumes this exists; it does not yet.
Worth building before the explicit-diameter-at-tap choice feels safe. Selecting a hose
should allow changing its size (see `TODO.md`).

### Delete semantics

Not designed at all: what happens to couplings / `openEnd`s when an upstream node or
hose is deleted, and how deletion is triggered on mobile (React Flow's
`deleteKeyCode` is keyboard-only). Deletion must keep the invariants:

- Never two `openEnd`s in a row.
- An `openEnd` has exactly one incoming edge.
- No orphaned `openEnd` after a delete.
- A `coupling` has exactly one in and one out.

### Reducers

A run changing diameter away from an appliance (e.g. 64 -> 38 with no gated Y). For
now, force a diameter change to happen at an appliance.

### Cleanup

The `.selection-overlay` debug aid (`src/App.css`, `src/App.tsx`) is temporary and
should go once the flows settle.

## Open questions

1. **Delete semantics** (above) — not designed.
2. **Does an `openEnd` affect the friction / pressure calculation?** Confirm the solver
   ignores unconnected runs rather than treating them as a dead end.
3. **Anchor fallback for a selected edge whose target is a real appliance** — exact
   rule still loose.
4. **Port picker** for multi-outlet anchors when the default-first-empty is wrong.
   Tabled in favour of default + re-drag; revisit if re-drags turn out to be common.

## Known issue

Node selection colouring: every node rendered blue regardless of selection in the
browser, not reproduced in a server render (the `selected` class was only present on
the selected node), so the cause is not confirmed. `--selection-color: #1976d2`
(`src/App.css`) is shared by the node outline and the hose stroke; a selected edge
used React Flow's default `#555` and read as "deselected", now overridden by
`.react-flow__edge.selected .react-flow__edge-path.hose`. Root cause not confirmed.

## Constraints (already decided)

- Diameter is chosen explicitly at tap time; never inferred or remembered.
- Couplings are derived, never placed — not an add-menu item.
- Adding an appliance never creates a hose; hose must be laid first.
- Node ids stay stable across a morph; only `type` changes.
- A hose add selects the new hose (not the `openEnd`); an appliance morph selects the
  appliance.
- `Hydrant` is the only blank-canvas bootstrap.

## Rejected / not planned

- **Hose-as-node.** Hose is a connection; making it a node inverts the model and
  rewrites the edge types and friction model.
- **Auto-collapse of couplings.** If coupling seams ever feel like noise, the edge can
  carry a length count instead. Not now.

## Scenarios

### 1. Fresh lay: hydrant -> pump -> 2x64 -> gated Y -> 38 -> branch

```
select hydrant
  Add Hose 64   -> hydrant -hose64-> openEnd         (hose selected)
  Add Pump      -> openEnd becomes pump              (pump selected)
  Add Hose 64   -> pump.outlet-1 -hose64-> openEnd   (hose selected)
  Add Hose 64   -> openEnd becomes coupling,
                   coupling -hose64-> new openEnd    (new hose selected)
  Add Gated Y   -> openEnd becomes gatedY            (gatedY selected)
  Add Hose 38   -> gatedY.outlet-1 -hose38-> openEnd (hose selected)
  Add Branch    -> openEnd becomes branch
```

Result:

```
nodes: hydrant, pump, coupling (openEnd-1), gatedY, branch
edges: hydrant->pump        hose64
       pump->coupling       hose64
       coupling->gatedY     hose64
       gatedY->branch       hose38
```

Eight taps, no coupling ever named by the user, one coupling per seam.

### 2. Laying hose before deciding what goes on the end

```
select pump
  Add Hose 64   -> pump -hose64-> openEnd
  Add Hose 64   -> ... coupling ... -> openEnd
  (walk away, come back)
  Add Branch    -> tail openEnd becomes branch
```

The half-laid run is representable at every step, and the tail is always resolvable.

### 3. Relay pumping

Same as scenario 1, except the far terminal is `Add Pump` instead of `Add Branch` —
an appliance added to an `openEnd`. No special handling.

### 4. Gated Y to two branches

Needs the gated Y re-selected between branches (see "Branching from a multi-outlet
appliance" above).

```
select gatedY
  Add Hose 38   -> outlet-1 -hose38-> openEnd     (first empty outlet)
  Add Branch    -> branch
select gatedY
  Add Hose 38   -> outlet-2 -hose38-> openEnd     (only empty outlet left)
  Add Branch    -> branch
```

Or add the hose to `outlet-2` first and re-drag to `outlet-1` if the default was
wrong.

## Verification

- `npm test` — vitest (`src/graph/operations.test.ts`, `src/graph/ports.test.ts`).
- `npm run typecheck` and `npm run build` (`tsc -b && vite build`).
- `npm run lint` is broken — `eslint` is not in `devDependencies`.
