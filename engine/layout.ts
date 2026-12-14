export type Point = [number, number];
export type Link = [string, string, string];
export interface View {
  svg?: string;
  id: string;
  title: string;
  typ: string;
  nodes: string[];
  edges: Link[];
  groups?: Record<string, string[]>;
  entities?: string[][];
  participants: string[];
  steps: Link[];
}
// Read left to right, then follow the return lane. A dot reserves routing space.
const rows: Record<string, string[]> = {
  "C2-01": [
    "ops cm sched etcd .",
    "dns proxy api felix gwc",
    "reg ct kl metrics gwd",
    ". csic csin store .",
  ],
  "C2-02": ["cm kubectl sched", "etcd api kl"],
  "C2-03": ["api kl ct reg", "kernel runc shim cni"],
  "C2-04": [
    "updns dns api calctrl",
    "web proxy felix cni",
    "app rules kernel ct",
  ],
  "C2-05": ["prov api attach registrar", "csic store csin kl", ". kernel pg ."],
  "C2-06": ["user browser gwd web", ". redis pg app"],
  "C2-07": ["idp cm cloud", "metrics api ccm", "kl obs monitor"],
  "C3-01": ["kubectl . cm", "auth az rest", "storage ad watch", "etcd . ."],
  "C3-02": ["api . .", "rpc raft wal", "back mvcc snap", "backup . ."],
  "C3-03": [". api .", "inf queue dep", "node end rs"],
  "C3-04": ["api .", "obs plan", "status mut"],
  "C3-05": ["api . .", "cache queue filter", "bind reserve score"],
  "C3-06": [
    "api . .",
    "source worker probe",
    "status runtime vol",
    ". ct csin",
  ],
  "C3-07": ["kl . reg", "cri image content", "runtime snap .", "shim cni ."],
  "C3-08": ["api .", "watch cache", "ipt sync", "rules ."],
  "C3-09": ["ct api", "conf ipam", "veth end", "kernel felix"],
  "C3-10": ["web .", "server chain", "cache kube", "forward .", "updns api"],
  "C3-11": ["prov attach", "grpc create", "publish backend", ". store"],
  "C3-12": ["kl registrar", "grpc stage", "mount publish", "store ."],
  "C3-13": [
    "api . .",
    "watch validate translate",
    "status program .",
    ". gwd .",
  ],
  "C3-14": ["api kl", "discover scrape", "serve cache"],
  "C3-15": ["api . .", "target metric calc", "write behavior ."],
};
export const supports = (v: View) =>
  v.id === "SYS" ||
  v.typ === "sequence" ||
  Object.hasOwnProperty.call(rows, v.id);
const key = ([x, y]: Point) => x + "," + y;
const segment = (a: Point, b: Point) => [key(a), key(b)].sort().join("/");
const directions: Point[] = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];
// Odd/odd intersections hold boxes. Route through the gutters, charging for
// turns and occupied segments so edges do not all use the same trunk.
function route(a: Point, b: Point, w: number, h: number, busy: Set<string>) {
  const queue = [{ p: a, dir: -1, cost: 0, path: [a] }],
    seen = new Set<string>();
  while (queue.length) {
    queue.sort((a, b) => b.cost - a.cost);
    const { p, dir, cost, path } = queue.pop()!;
    if (key(p) === key(b)) {
      path.slice(1).forEach((q, i) => busy.add(segment(path[i], q)));
      return path;
    }
    const state = key(p) + "/" + dir;
    if (seen.has(state)) continue;
    seen.add(state);
    directions.forEach(([dx, dy], i) => {
      const x = p[0] + dx,
        y = p[1] + dy,
        q: Point = [x, y];
      if (
        x < 0 ||
        y < 0 ||
        x > w ||
        y > h ||
        (x % 2 && y % 2 && key(q) !== key(b))
      )
        return;
      queue.push({
        p: q,
        dir: i,
        cost:
          cost +
          10 +
          (dir < 0 || dir === i ? 0 : 14) +
          (busy.has(segment(p, q)) ? 19 : 0),
        path: [...path, q],
      });
    });
  }
  throw Error("No route to " + key(b));
}
export function layout(v: View, compact: boolean) {
  const full = rows[v.id].map((row) =>
    row
      .split(" ")
      .map((k) => (v.nodes.includes(v.id + "_" + k) ? v.id + "_" + k : k)),
  );
  const inside = (k: string) =>
    k.startsWith(v.id + "_") &&
    Object.values(v.groups || {})
      .flat()
      .includes(k);
  const grid: string[][] = [];
  if (compact) {
    for (const row of full) {
      const cells = row.filter((k) => k !== ".");
      for (let i = 0; i < cells.length; i += 2)
        grid.push(cells.slice(i, i + 2));
    }
  } else grid.push(...full);
  const cols = Math.max(...grid.map((row) => row.length));
  const points: Record<string, Point> = {};
  grid.forEach((row, y) =>
    row.forEach((k, x) => {
      if (k !== ".") points[k] = [2 * x + 1, 2 * y + 1];
    }),
  );
  if (
    Object.keys(points).length !== v.nodes.length ||
    v.nodes.some((k) => !points[k])
  )
    throw Error("Check C4 layout " + v.id);
  const X = 137,
    Y = 86;
  const pixel = ([x, y]: Point): Point => [x * X + 17, y * Y + 17];
  const nodes = v.nodes.map((k) => ({
    k,
    p: pixel(points[k]),
    inside: inside(k),
  }));
  const members = nodes.filter((n) => n.inside);
  const top = Math.min(...members.map((n) => n.p[1])) - 77;
  const bottom = Math.max(...members.map((n) => n.p[1])) + 66;
  const busy = new Set<string>(),
    labels: Point[] = [];
  const links = v.edges.map(([a, b]) => {
    const path = route(
      points[a],
      points[b],
      2 * cols,
      2 * grid.length,
      busy,
    ).map(pixel);
    for (const i of [0, path.length - 1]) {
      const p = path[i],
        q = path[i === 0 ? 1 : i - 1];
      p[0] += Math.sign(q[0] - p[0]) * 102;
      p[1] += Math.sign(q[1] - p[1]) * 46;
    }
    const candidates = path
      .slice(1)
      .map(([x, y], i): Point => [(x + path[i][0]) / 2, (y + path[i][1]) / 2]);
    candidates.unshift(path[Math.floor(path.length / 2)]);
    const label =
      candidates.find(([x, y]) =>
        labels.every(([u, t]) => Math.hypot(x - u, y - t) > 30),
      ) || candidates[0];
    labels.push(label);
    return { path, label };
  });
  return {
    nodes,
    links,
    top,
    bottom,
    width: 2 * cols * X + 34,
    height: grid.length * 2 * Y + 34,
  };
}
