// Builds the ELK graph for one trace step. See elk-task/elk-plan.md 6.1.
//
// Structure only: no sizes, no DOM. measure.ts fills width/height and port
// positions, then elk.layout() assigns coordinates.
import type { ElkExtendedEdge, ElkNode, ElkPort } from "elkjs/lib/elk-api";
import type { Address, BackendTraceElem, HeapValue, Value } from "./types";
import { asRecord, outgoingRefs, visibleAddresses } from "./reachability";

export type NodeKind =
  | "frame"
  | "current-frame"
  | "list"
  | "tuple"
  | "set"
  | "dict"
  | "instance";

/** One `key | value` line inside a node. `ref` is set when the line holds a reference. */
export type RowModel = {
  key: string;
  value: string;
  ref?: Address;
  /**
   * Set when the *key* is itself a reference, which only dicts can produce
   * (`{(1, 2): "pair"}`). Such a key needs its own arrow, or the key object shows up
   * with nothing pointing at it and ELK lays it out as a root, left of the frames.
   */
  keyRef?: Address;
};

/**
 * A function's return value, shown in its frame's header rather than as a row.
 *
 * A `return` local used to be an ordinary row, which meant returning added a row --
 * and so added height -- to the one frame every reader is looking at right as it
 * returns, which could tip the auto-fit scale onto the next rung of the zoom ladder
 * and resize the whole graph for one line of text (issue #223). The header has fixed
 * height regardless of its content, so showing the value there instead costs nothing.
 */
export type ReturnValueModel = {
  value: string;
  ref?: Address;
};

export type NodeModel = {
  id: string;
  kind: NodeKind;
  header: string;
  /** Python `id()`, drawn on its own line above the header. Only set when IDs are shown. */
  objectId?: string;
  rows: RowModel[];
  /** Absent for a frame whose function has not returned yet, or for a non-frame node. */
  returnValue?: ReturnValueModel;
  /** Heap address, absent for frames. Only object nodes can be collapsed. */
  address?: Address;
  collapsed: boolean;
};

export type VizGraph = {
  /** Handed to elk.layout(). Node content is *not* in here — ELK may drop unknown fields. */
  graph: ElkNode;
  /** Node id -> content, for measure.ts and graph-renderer.ts. */
  nodes: Map<string, NodeModel>;
};

/**
 * Every frame is measured at this width instead of shrinking to its content.
 *
 * Content width moved with the variables on show -- seven widths between 120px and
 * 196px over the 49 steps of the showcase -- so the Frames band resized under the
 * reader's eye. A constant fixes the frames' x as well, for free: ELK centres nodes
 * within their layer, so equal widths mean equal left edges.
 *
 * Only the measurement changes, never the graph ELK is handed, so this cannot move a
 * node into a different layer or reorder anything: it widens one column and shifts the
 * rest right.
 *
 * Rows are `nowrap` with an ellipsis, so a long value is clipped rather than wrapped
 * and node heights stay at one line per row whatever the width.
 */
export const FRAME_WIDTH_PX = 220;

/**
 * Layout options settled by the spike, whose findings are in elk-task/elk-plan.md 7.1:
 * - cycleBreaking stays at its GREEDY default, or the frames' layer constraint throws
 *   as soon as an edge is reversed into a frame (plan 4).
 * - considerModelOrder is deliberately absent: it buys no stability and costs 2.5x
 *   (plan 6.5). Stability comes from emitting nodes in a deterministic order.
 * - semiInteractive is *not* here: it is switched on per step by buildGraph, and only
 *   when there is more than one frame to order. See FRAME_ORDER_OPTIONS (plan 7.10).
 * - separateConnectedComponents is off because a frame need not be connected to
 *   anything: a function whose locals are all primitives, `factorial(n: int)` being the
 *   classic, has no edges at all. ELK would treat each such frame as its own component
 *   and pack the components side by side, which lays the call stack out horizontally
 *   and pushes the Frames band across the Objects band (plan 7.11).
 * - nodePlacement is SIMPLE rather than the BRANDES_KOEPF default. Brandes-Koepf lines
 *   each node up with the nodes it is joined to, which on this shape -- one frame
 *   column fanning out into a heap -- stretches the graph vertically and lets the frame
 *   column float: measured over the 49 steps of the showcase, the gap below the stack
 *   moved by 65 px between steps on average and reached 412 px. SIMPLE packs each layer
 *   instead, and beats the default on every measure that matters here: the gap moves
 *   18 px between steps (-72%) and peaks at 185 px, the graph is 20% shorter so it
 *   fits the panel at a larger zoom, there are marginally fewer crossings (439 vs 445),
 *   layout is 17% quicker, and frame order is still correct on all 20 multi-frame
 *   steps. LINEAR_SEGMENTS, NETWORK_SIMPLEX and INTERACTIVE were measured too and all
 *   land between the two (plan 7.12).
 */
export const LAYOUT_OPTIONS: Record<string, string> = {
  "elk.algorithm": "layered",
  "elk.direction": "RIGHT",
  "elk.edgeRouting": "ORTHOGONAL",
  "elk.spacing.nodeNode": "25",
  "elk.layered.spacing.nodeNodeBetweenLayers": "60",
  "elk.separateConnectedComponents": "false",
  "elk.layered.nodePlacement.strategy": "SIMPLE",
};

/**
 * Makes crossing minimisation honour the elk.position hints on the frame nodes.
 * Without it the frame layer is ordered by barycentre, which lets sibling frames swap
 * places from one step to the next.
 *
 * It is not free: the option is graph-wide, and nodes that carry no hint of their own
 * get an interpolated one, so the heap column loses the unconstrained barycentre
 * heuristic too. On this trace that collateral is worth ~35% more crossings, which is
 * why it is only switched on for the steps that actually need it (plan 7.10).
 */
const FRAME_ORDER_OPTIONS: Record<string, string> = {
  "elk.layered.crossingMinimization.semiInteractive": "true",
};

export const frameNodeId = (index: number): string => `frame:${index}`;
export const objectNodeId = (address: Address): string => `obj:${address}`;
export const rowPortId = (nodeId: string, rowIndex: number): string =>
  `${nodeId}:${rowIndex}`;
/** Second port on a dict row whose key is a reference. */
export const keyPortId = (nodeId: string, rowIndex: number): string =>
  `${nodeId}:${rowIndex}k`;
export const inputPortId = (nodeId: string): string => `${nodeId}:in`;
/**
 * A frame's one return-value port, east side, level with the header (plan 6.1,
 * extended for #223). Never matches `OUTPUT_PORT_ID` below -- it has no row index --
 * so `parsePortId` correctly calls it unparseable rather than mistaking it for a row.
 */
export const returnPortId = (nodeId: string): string => `${nodeId}:return`;

/**
 * Greedy prefix on purpose: a node id contains a colon of its own (`obj:7`), so the
 * row index is the *last* segment, not the second.
 */
const OUTPUT_PORT_ID = /^(.*):(\d+)(k?)$/;

export type PortRef = { nodeId: string; rowIndex: number; isKey: boolean };

/** Inverse of rowPortId/keyPortId. Input ports (`:in`) yield undefined. */
export function parsePortId(portId: string): PortRef | undefined {
  const match = OUTPUT_PORT_ID.exec(portId);
  if (!match) {
    return undefined;
  }
  return { nodeId: match[1], rowIndex: Number(match[2]), isKey: match[3] === "k" };
}

/**
 * A class as CPython spells it, after the tracer has stripped the module: `<class 'Creek'>`.
 *
 * Anchored, so it cannot match a type *expression*, which arrives under the same `type`
 * kind: `list[int]`, `Literal['on', 'off']` and the rest never take this shape.
 */
const CLASS_REPR = /^<class '[^']*'>$/;

/** A function as the tracer renders it, with the ` at 0x...` already removed. */
const FUNCTION_REPR = /^<function .*>$/;

/**
 * Primitive rendering, following html-generator.getCorrectValueOf except for classes
 * and functions.
 *
 * Those two are named twice over. A `def howManySections` puts the name in the key
 * column and `<function howManySections>` in the value column beside it, and the value
 * column is the narrow one, so the half of the row that carries no information is the
 * half that gets the ellipsis. Dropping the name leaves `<function>`, which is all the
 * value column has to say: *what* it is. Which one it is, is the key.
 *
 * Only the two exact shapes are rewritten. A `str` that happens to read `<class 'x'>`
 * is a different kind and is left alone, and so is anything under the `type` kind that
 * is not a bare class, since `Literal['on', 'off']` is the whole point of showing it.
 */
export function formatValue(value: Value): string {
  switch (value.type) {
    case "ref":
      return "";
    case "none":
      return "None";
    case "type":
      return CLASS_REPR.test(value.value) ? "<class>" : value.value;
    case "function":
      return FUNCTION_REPR.test(value.value) ? "<function>" : value.value;
    default:
      return String(value.value);
  }
}

function dictKeyLabel(key: Value | undefined): string {
  if (!key) {
    return "";
  }
  // A reference key has no text of its own; the arrow leaving the key cell says
  // what it is. The bracket keeps the cell from looking empty.
  return key.type === "ref" ? "[key]" : formatValue(key);
}

/**
 * The same bracket on the other side of a dict row. Elsewhere a reference value may
 * leave its cell blank -- the key column already names it -- but in a dict both halves
 * can be references at once, and a row reading `[key] |` makes the empty half look like
 * the row has nothing in it rather than like the other end of the same pair.
 */
function dictValueLabel(value: Value): string {
  return value.type === "ref" ? "[value]" : formatValue(value);
}

function headerOf(heapValue: HeapValue): string {
  return heapValue.type === "instance" ? heapValue.name : heapValue.type;
}

/**
 * Rows of a heap object. list/tuple/set render vertically like dict and instance
 * (plan 5.2), with the index playing the role of the key.
 */
export function rowsOfHeapValue(heapValue: HeapValue): RowModel[] {
  switch (heapValue.type) {
    case "dict": {
      const keys = asRecord<Value>(heapValue.keys);
      const values = asRecord<Value>(heapValue.value);
      return Object.keys(values).map((slot) => {
        const value = values[slot];
        const key = keys[slot];
        return {
          key: dictKeyLabel(key),
          value: dictValueLabel(value),
          ref: value.type === "ref" ? value.value : undefined,
          keyRef: key?.type === "ref" ? key.value : undefined,
        };
      });
    }
    case "instance": {
      const fields = asRecord<Value>(heapValue.value);
      return Object.keys(fields).map((name) => {
        const value = fields[name];
        return {
          key: name,
          value: formatValue(value),
          ref: value.type === "ref" ? value.value : undefined,
        };
      });
    }
    case "set":
      // A set has no index, so the key column stays empty.
      return heapValue.value.map((value) => ({
        key: "",
        value: formatValue(value),
        ref: value.type === "ref" ? value.value : undefined,
      }));
    default:
      return heapValue.value.map((value, index) => ({
        key: `[${index}]`,
        value: formatValue(value),
        ref: value.type === "ref" ? value.value : undefined,
      }));
  }
}

function elkNodeFor(model: NodeModel, extraOptions?: Record<string, string>): ElkNode {
  const ports: ElkPort[] = [];

  // Objects get one west input port so arrowheads always land in the same place
  // (plan 6.1). Frames are never targets, so they do not get one.
  if (model.address !== undefined) {
    ports.push({
      id: inputPortId(model.id),
      width: 0,
      height: 0,
      layoutOptions: { "elk.port.side": "WEST" },
    });
  }

  if (!model.collapsed) {
    model.rows.forEach((row, index) => {
      if (row.keyRef !== undefined) {
        ports.push({
          id: keyPortId(model.id, index),
          width: 0,
          height: 0,
          layoutOptions: { "elk.port.side": "EAST" },
        });
      }
      if (row.ref === undefined) {
        return;
      }
      ports.push({
        id: rowPortId(model.id, index),
        width: 0,
        height: 0,
        layoutOptions: { "elk.port.side": "EAST" },
      });
    });
  }

  // The return value's own port, east side like a row's, but living on the header
  // rather than in the row list -- see ReturnValueModel.
  if (model.returnValue?.ref !== undefined) {
    ports.push({
      id: returnPortId(model.id),
      width: 0,
      height: 0,
      layoutOptions: { "elk.port.side": "EAST" },
    });
  }

  return {
    id: model.id,
    // Filled in by measure.ts; ELK requires them to exist.
    width: 0,
    height: 0,
    ports,
    layoutOptions: {
      "elk.portConstraints": "FIXED_POS",
      ...extraOptions,
    },
  };
}

export function buildGraph(
  elem: BackendTraceElem,
  collapsed: ReadonlySet<Address> = new Set(),
  showObjectIds = false
): VizGraph {
  const heap = asRecord<HeapValue>(elem.heap);
  const visible = visibleAddresses(elem, collapsed);
  const models = new Map<string, NodeModel>();
  const children: ElkNode[] = [];
  const edges: ElkExtendedEdge[] = [];

  const addEdge = (sourcePort: string, target: Address) => {
    edges.push({
      id: `edge:${sourcePort}->${target}`,
      sources: [sourcePort],
      targets: [inputPortId(objectNodeId(target))],
    });
  };

  // Frames, in stack order. The *last* entry is the currently executing frame;
  // html-generator marked index 0 instead, which was the <module> frame (plan 2).
  const lastFrameIndex = elem.stack.length - 1;
  elem.stack.forEach((frame, index) => {
    const id = frameNodeId(index);
    // `return` is pulled out of the locals before the row list is built, and shown
    // in the header instead (ReturnValueModel) -- never as a row, so a function
    // returning cannot change its frame's height (#223).
    const returnLocal = frame.locals.find((local) => local.name === "return");
    const model: NodeModel = {
      id,
      kind: index === lastFrameIndex ? "current-frame" : "frame",
      header: frame.frameName === "<module>" ? "Global" : frame.frameName,
      rows: frame.locals
        .filter((local) => local.name !== "return")
        .map((local) => ({
          key: local.name,
          value: formatValue(local),
          ref: local.type === "ref" ? local.value : undefined,
        })),
      returnValue: returnLocal && {
        value: formatValue(returnLocal),
        ref: returnLocal.type === "ref" ? returnLocal.value : undefined,
      },
      collapsed: false,
    };
    models.set(id, model);
    children.push(
      // FIRST_SEPARATE, not FIRST: frames get a layer of their own, which is what the
      // Frames/Objects bands assume, and it measurably halves layout time (plan 7.7).
      //
      // elk.position is only a ranking hint, read by semiInteractive crossing
      // minimisation; the actual y still comes from node placement. Newest frame on
      // top, oldest at the bottom: the stack grows in one direction either way, and
      // this is the direction the barycentre heuristic already favoured, so pinning it
      // costs a fraction of the crossings that pinning the reverse did (plan 7.10).
      // Only the frames carry a hint; the heap column is left to the heuristic.
      elkNodeFor(model, {
        "elk.layered.layering.layerConstraint": "FIRST_SEPARATE",
        "elk.position": `(0,${lastFrameIndex - index})`,
      })
    );
    model.rows.forEach((row, rowIndex) => {
      if (row.ref !== undefined && visible.has(row.ref)) {
        addEdge(rowPortId(id, rowIndex), row.ref);
      }
    });
    if (model.returnValue?.ref !== undefined && visible.has(model.returnValue.ref)) {
      addEdge(returnPortId(id), model.returnValue.ref);
    }
  });

  // Objects, ascending address, so the order is identical across steps (plan 6.5).
  const addresses = [...visible].sort((a, b) => a - b);
  for (const address of addresses) {
    const heapValue = heap[address];
    if (!heapValue) {
      continue;
    }
    const id = objectNodeId(address);
    const rows = rowsOfHeapValue(heapValue);
    const isCollapsed = collapsed.has(address);
    const model: NodeModel = {
      id,
      kind: heapValue.type,
      header: headerOf(heapValue),
      objectId: showObjectIds ? `#${address}` : undefined,
      rows,
      address,
      collapsed: isCollapsed,
    };
    models.set(id, model);
    children.push(elkNodeFor(model));

    if (isCollapsed) {
      continue;
    }
    rows.forEach((row, rowIndex) => {
      if (row.keyRef !== undefined && visible.has(row.keyRef)) {
        addEdge(keyPortId(id, rowIndex), row.keyRef);
      }
      if (row.ref !== undefined && visible.has(row.ref)) {
        addEdge(rowPortId(id, rowIndex), row.ref);
      }
    });
  }

  return {
    graph: {
      id: "root",
      layoutOptions:
        elem.stack.length > 1
          ? { ...LAYOUT_OPTIONS, ...FRAME_ORDER_OPTIONS }
          : LAYOUT_OPTIONS,
      children,
      edges,
    },
    nodes: models,
  };
}

/** Addresses a heap object points at. Re-exported so callers need one import. */
export { outgoingRefs };
