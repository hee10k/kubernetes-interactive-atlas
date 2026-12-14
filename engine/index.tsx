import { useMemo, useLayoutEffect, useRef } from "react";
import { createRoot, Root } from "react-dom/client";
import { flushSync } from "react-dom";
import { layout, supports, View, Point } from "./layout";

type State = {
  selected: null | { type: string; key: string };
  step: number;
  live: boolean;
  focus: string[];
  overview: boolean;
};
type Input = {
  v: View;
  compact: boolean;
  items: Record<
    string,
    { name: string; kind: string; desc: string; drill: boolean }
  >;
  relations: { labelKo: string; kindCode: string }[];
};
type Props = Input & State;
const button = (label: string) => ({
  role: "button",
  tabIndex: 0,
  "aria-label": label,
});
function Text({
  x = 0,
  y = 0,
  max,
  value,
  size = 16,
  style = "",
}: {
  x?: number;
  y?: number;
  max: number;
  value: string;
  size?: number;
  style?: string;
}) {
  const ref = useRef<SVGTextElement>(null);
  useLayoutEffect(() => {
    const node = ref.current!;
    node.removeAttribute("textLength");
    if (node.getComputedTextLength() > max)
      node.setAttribute("textLength", String(max));
  }, [value, max, size]);
  return (
    <text
      ref={ref}
      className={style}
      x={x}
      y={y}
      fontSize={size}
      lengthAdjust="spacingAndGlyphs"
    >
      {value}
    </text>
  );
}
function Line({
  path,
  move,
  dash = false,
}: {
  path: Point[];
  move: boolean;
  dash?: boolean;
}) {
  const d = "M" + path.join(" L"),
    [x, y] = path[path.length - 1],
    [u, t] = path[path.length - 2];
  return (
    <>
      <path className="hit" d={d} />
      <path
        className="c4-line"
        d={d}
        strokeDasharray={dash ? "6 5" : undefined}
      />
      <path
        transform={`translate(${x} ${y}) rotate(${(Math.atan2(y - t, x - u) * 180) / Math.PI})`}
        d="M0 0L-11 -5L-11 5Z"
        fill="currentColor"
      />
      {move && (
        <circle key={d} r="5" className="c4-token">
          <animateMotion dur="2.8s" repeatCount="indefinite" path={d} />
        </circle>
      )}
    </>
  );
}
function Context({ v, compact, selected }: Props) {
  const points: Point[] = compact
    ? [
        [220, 67],
        [220, 263],
        [220, 466],
        [220, 663],
      ]
    : [
        [418, 68],
        [418, 267],
        [202, 495],
        [634, 495],
      ];
  const paths: Point[][] = compact
    ? [
        [
          [220, 125],
          [220, 205],
        ],
        [
          [220, 321],
          [220, 408],
        ],
        [
          [67, 263],
          [26, 263],
          [26, 663],
          [67, 663],
        ],
      ]
    : [
        [
          [418, 126],
          [418, 209],
        ],
        [
          [370, 325],
          [370, 375],
          [202, 375],
          [202, 437],
        ],
        [
          [466, 325],
          [466, 375],
          [634, 375],
          [634, 437],
        ],
      ];
  const labels = compact
    ? [
        [220, 169],
        [220, 368],
        [24, 458],
      ]
    : [
        [418, 171],
        [221, 361],
        [631, 361],
      ];
  return (
    <Frame w={compact ? 440 : 836} h={compact ? 733 : 566} v={v}>
      {paths.map((path, i) => {
        const [x, y] = labels[i],
          label = v.edges[i][2];
        return (
          <g
            key={i}
            data-edge={i}
            {...button(label)}
            className={
              selected?.type === "edge" && +selected.key === i ? "lit" : ""
            }
          >
            <Line path={path} move={false} />
            <g
              transform={`translate(${x} ${y}) rotate(${compact && i === 2 ? -90 : 0})`}
            >
              <Text max={245} value={label} style="caption" />
            </g>
          </g>
        );
      })}
      {v.entities!.map(([k, name, kind, desc], i) => (
        <g
          key={k}
          data-node={k}
          {...button(name + " · " + desc)}
          className={selected?.key === k ? "lit" : i === 1 ? "primary" : ""}
          transform={"translate(" + points[i] + ")"}
        >
          <rect x="-153" y="-58" width="306" height="116" rx="8" />
          <Text y={-28} max={280} value={kind} style="category" />
          <Text y={4} size={22} max={280} value={name} style="strong" />
          <Text y={34} max={280} value={desc} />
        </g>
      ))}
    </Frame>
  );
}
function Frame({
  w,
  h,
  v,
  children,
}: {
  w: number;
  h: number;
  v: View;
  children: React.ReactNode;
}) {
  return (
    <svg
      className="c4" data-edition={v.id==="SYS" ? undefined : "atlas-4"}
      data-context-layout="true"
      data-view={v.id}
      aria-label={v.title}
      viewBox={`0 0 ${w} ${h}`}
      width={w}
      height={h}
    >
      {children}
    </svg>
  );
}
function Graph({ v, compact, items, relations, selected, live, focus }: Props) {
  const { width, height, nodes, links, top, bottom } = useMemo(
    () => layout(v, compact),
    [v, compact],
  );
  const chosen = selected?.key,
    component = v.id.startsWith("C3");
  const both = v.edges.some(([a, b]) => focus.includes(a) && focus.includes(b));
  const active = v.edges.map(([a, b], i) =>
    selected?.type === "edge"
      ? i === Number(chosen)
      : selected?.type === "node"
        ? a === chosen || b === chosen
        : both
          ? focus.includes(a) && focus.includes(b)
          : focus.includes(a) || focus.includes(b),
  );
  const keys = new Set(
    v.edges.flatMap(([a, b], i) => (active[i] ? [a, b] : [])),
  );
  const group = Object.keys(v.groups || {})[0]?.split(" (")[0];
  return (
    <Frame w={width} h={height} v={v}>
      {component && (
        <g>
          <rect
            className="boundary"
            x="26"
            y={top}
            width={width - 52}
            height={bottom - top}
            rx="12"
          />
          <Text
            x={width / 2}
            y={top + 21}
            max={width - 90}
            value={group}
            style="caption strong"
          />
        </g>
      )}
      {links.map(({ path, label }, i) => {
        const [a, b, original] = v.edges[i],
          r = relations[i],
          name = r?.labelKo || original;
        const full = items[a].name + " → " + items[b].name + " · " + name;
        const wide =
          path.length === 3 && path[0][0] === path[2][0] && !component;
        return (
          <g
            key={i}
            data-edge={i}
            {...button(full)}
            className={active[i] ? "lit" : active.includes(true) ? "faded" : ""}
          >
            <title>{full}</title>
            <Line
              path={path}
              move={live && active.indexOf(true) === i}
              dash={["O", "L", "P"].includes(r?.kindCode)}
            />
            <g transform={"translate(" + label + ")"}>
              <rect
                x={wide ? -86 : -14}
                y="-13"
                width={wide ? 172 : 28}
                height="26"
                rx="12"
              />
              <Text
                y={5}
                max={wide ? 158 : 22}
                size={15}
                value={String(i + 1) + (wide ? " · " + name : "")}
                style="strong"
              />
            </g>
          </g>
        );
      })}
      {nodes.map(({ k, p, inside }) => {
        const { name, kind, desc, drill } = items[k];
        const lane = component
          ? inside
            ? "내부 기능"
            : "외부 · " + kind
          : Object.entries(v.groups || {})
              .find(([, members]) => members.includes(k))?.[0]
              ?.split(" (")[0] || kind;
        const lit =
          chosen === k || keys.has(k) || (!selected && focus.includes(k));
        return (
          <g
            key={k}
            data-node={k}
            {...button(name + " · " + lane + " · " + desc)}
            transform={"translate(" + p + ")"}
            className={lit ? "lit" : inside ? "internal" : ""}
          >
            <rect x="-102" y="-46" width="204" height="92" rx="7" />
            <Text y={-23} size={14} max={158} style="category" value={lane} />
            {drill && (
              <path
                d="M81 -28h10m-5 -5v10"
                stroke="currentColor"
                strokeWidth="2"
              />
            )}
            <Text y={5} max={188} size={18} style="strong" value={name} />
            <Text y={30} max={187} value={desc} />
          </g>
        );
      })}
    </Frame>
  );
}
// At phone widths keep both endpoints, their responsibilities and the
// relationship visible together. The picker also exposes the complete map.
function Pair({ v, items, relations, selected, live, focus }: Props) {
  const match = (all: boolean) =>
    v.edges.findIndex(([a, b]) =>
      all
        ? focus.includes(a) && focus.includes(b)
        : focus.includes(a) || focus.includes(b),
    );
  const incident = v.edges.findIndex(
    ([a, b]) => a === selected?.key || b === selected?.key,
  );
  const i =
    selected?.type === "edge"
      ? Number(selected.key)
      : [incident, match(true), match(false), 0].find((n) => n >= 0)!;
  const [a, b, l] = v.edges[i],
    label = relations[i]?.labelKo || l;
  const group = Object.keys(v.groups || {})[0]?.split(" (")[0];
  return (
    <Frame w={388} h={352} v={v}>
      {[a, b].map((k, j) => {
        const { name, desc, kind } = items[k];
        const role =
          k.startsWith("C3-") &&
          v.groups &&
          Object.values(v.groups).flat().includes(k)
            ? group + " 내부"
            : kind;
        return (
          <g
            key={k}
            data-node={k}
            transform={"translate(194 " + (j ? 291 : 61) + ")"}
            className={selected?.key === k ? "lit" : "internal"}
            {...button(name + " · " + desc)}
          >
            <rect x="-168" y="-54" width="336" height="108" rx="16" />
            <Text max={318} y={-27} size={17} value={(j ? "02   도착   /   " : "01   출발   /   ")+role} style="category" />
            <Text max={318} y={5} size={23} value={name} style="strong" />
            <Text max={318} y={34} size={19} value={desc} />
          </g>
        );
      })}
      <g data-edge={i} {...button(label)} className="lit">
        <Line
          path={[
            [194, 115],
            [194, 237],
          ]}
          move={live}
        />
        <rect x="45" y="155" width="298" height="42" rx="20" />
        <Text
          x={194}
          y={182}
          size={19}
          max={278}
          style="strong"
          value={i + 1 + " · " + label}
        />
      </g>
    </Frame>
  );
}
function Sequence({ v, compact, step, live, relations, selected }: Props) {
  const x = (i: number) => 100 + 184 * i,
    w = compact ? 440 : x(v.participants.length - 1) + 100,
    h = compact ? 300 : 66 + v.steps.length * 62;
  const [a, b] = v.steps[step];
  const actor = (i: number, cx: number, y: number) => {
    const width = compact ? 320 : 170,
      name = v.participants[i];
    return (
      <g
        data-actor={i}
        {...button(name)}
        className={
          selected?.type === "actor" && +selected.key === i
            ? "lit"
            : [+a, +b].includes(i)
              ? "internal"
              : ""
        }
      >
        <rect x={cx - width / 2} y={y} width={width} height="44" rx="5" />
        <Text x={cx} y={y + 28} max={width - 12} style="strong" value={name} />
      </g>
    );
  };
  const label = (i: number) => relations[i]?.labelKo || v.steps[i][2];
  return (
    <Frame w={w} h={h} v={v}>
      {compact ? (
        <>
          {actor(+a, 220, 10)}
          <g data-step={step} className="lit" {...button(label(step))}>
            <Line
              path={[
                [220, 55],
                [220, 242],
              ]}
              move={live}
            />
            <rect x="16" y="105" width="408" height="83" rx="8" />
            <Text
              x={220}
              y={134}
              max={382}
              value={`${step + 1} / ${v.steps.length}${a === b ? " · 내부 처리" : ""}`}
            />
            <Text
              x={220}
              y={165}
              max={382}
              value={label(step)}
              style="strong"
            />
          </g>
          {actor(+b, 220, 242)}
        </>
      ) : (
        <>
          {v.participants.map((_, i) => (
            <g key={i}>
              <path className="lifeline" d={`M${x(i)} 50V${h - 4}`} />
              {actor(i, x(i), 5)}
            </g>
          ))}
          {v.steps.map(([s, t], i) => {
            const y = 96 + i * 62,
              from = x(+s),
              to = x(+t),
              self = from === to;
            const path: Point[] = self
              ? [
                  [from, y - 12],
                  [from + 54, y - 12],
                  [from + 54, y + 5],
                  [from, y + 5],
                ]
              : [
                  [from, y],
                  [to, y],
                ];
            return (
              <g
                key={i}
                data-step={i}
                className={step === i ? "lit" : ""}
                {...button(label(i))}
              >
                <Line path={path} move={live && i === step} />
                <Text
                  style="caption"
                  x={self ? Math.min(w - 132, from + 46) : (from + to) / 2}
                  y={y - (self ? 21 : 9)}
                  value={i + 1 + ". " + label(i)}
                  max={250}
                />
              </g>
            );
          })}
        </>
      )}
    </Frame>
  );
}
// Keep the same SVG tree across playback ticks and keyboard selection.
function Plate({v, selected, step, live, focus}: Props) {
  const ref = useRef<SVGSVGElement>(null);
  useLayoutEffect(() => {
    const source = new DOMParser().parseFromString(v.svg!, "image/svg+xml").documentElement;
    const svg = ref.current!;
    for (const name of ["width","height","viewBox","aria-label","data-view"]) {
      svg.setAttribute(name, source.getAttribute(name)!);
    }
    svg.replaceChildren(...Array.from(source.children, el => document.importNode(el,true)));
  }, [v]);
  useLayoutEffect(() => {
    const svg = ref.current!;
    const edges = v.edges || [];
    const both = edges.some(([a,b]) => focus.includes(a) && focus.includes(b));
    const active = edges.map(([a,b],i) => {
      if (selected?.type === "edge") return i === +selected.key;
      if (selected?.type === "node") return a === selected.key || b === selected.key;
      return both ? focus.includes(a) && focus.includes(b) : focus.includes(a) || focus.includes(b);
    });
    const nodes = new Set(edges.flatMap(([a,b],i) => active[i] ? [a,b] : []));
    svg.querySelectorAll<SVGGElement>("g").forEach(g => {
      const d = g.dataset;
      const lit = d.node !== undefined ? nodes.has(d.node) || selected?.key === d.node :
        d.actor !== undefined ? v.steps[step].slice(0,2).map(String).includes(d.actor) || (selected?.type === "actor" && selected.key === d.actor) :
        d.step !== undefined ? step === +d.step : active[Number(d.edge ?? d.index)];
      g.classList.toggle("lit", !!lit);
      g.classList.toggle("faded", !!nodes.size && !lit);
    });
    const path = svg.querySelector(".lit[data-step] .thread,.lit[data-edge]:not(.logic) .thread");
    if (!live || !path) return;
    const ns = "http://www.w3.org/2000/svg";
    const token = document.createElementNS(ns,"circle");
    const motion = document.createElementNS(ns,"animateMotion");
    token.setAttribute("r","5");
    token.setAttribute("class","c4-token");
    motion.setAttribute("path",path.getAttribute("d")!);
    motion.setAttribute("dur","1.9s");
    motion.setAttribute("repeatCount","indefinite");
    token.append(motion);
    svg.append(token);
    motion.beginElement();
    return () => token.remove();
  }, [v,selected,step,live,focus]);
  return <svg ref={ref} className={"c4 plate plate-"+v.typ} data-edition="atlas-4" data-context-layout="true" />;
}
let root: Root | null = null,
  model: Input,
  state: State;
function draw() {
  const Diagram =
    model.v.id === "SYS"
      ? Context
      : model.v.svg?.includes('data-edition="atlas-4"') && (!model.compact || state.overview)
        ? Plate
        : model.v.typ === "sequence"
        ? Sequence
        : model.compact && !state.overview
          ? Pair
          : Graph;
  flushSync(() =>
    root?.render(<Diagram key={model.v.id} {...model} {...state} />),
  );
}
Object.assign(window, {
  AtlasC4: {
    supports,
    get active() {
      return !!root;
    },
    get overview() {
      return state.overview;
    },
    get compact() {
      return model?.compact;
    },
    mount(host: HTMLElement, input: Input) {
      root ??= createRoot(host);
      model = input;
      state = {
        selected: null,
        step: 0,
        focus: [],
        live: false,
        overview: false,
      };
      draw();
    },
    update(next: Partial<State>) {
      if (root) {
        Object.assign(state, next);
        draw();
      }
    },
    release() {
      root?.unmount();
      root = null;
    },
  },
});
