export interface GraphNode {
  id: string;
  label: string;
  type: "project" | "topic";
  current?: boolean;
  connectionCount?: number;
  tagline?: string;
  href?: string;
  external?: boolean;
  /** Written by the force simulation once the graph renders. */
  x?: number;
  y?: number;
}

export interface GraphLink {
  source: string;
  target: string;
  type: "connection" | "topic";
}

export interface GraphData {
  nodes: GraphNode[];
  links: GraphLink[];
  /** Sorted topic labels, for the filter pills. */
  topics: string[];
  /** Undirected neighbor ids per node id. Kept separate from `links`, which the force graph mutates. */
  adjacency: Record<string, string[]>;
}

/** One project node plus the edges it declares. MDX projects get this from frontmatter. */
export interface GraphProject {
  id: string;
  label: string;
  tagline?: string;
  href?: string;
  external?: boolean;
  current?: boolean;
  topics: string[];
  connections: string[];
}

/** Project nodes with no MDX detail page. MDX projects are read from `src/content/projects` frontmatter. */
export const extraProjects: GraphProject[] = [
  {
    id: "blue-origin",
    label: "Blue Origin",
    current: true,
    tagline: "Data infrastructure for New Glenn FP&A",
    href: "https://www.blueorigin.com/new-glenn",
    external: true,
    topics: ["Data", "Finance", "AI"],
    connections: ["nyu-shanghai"],
  },
  {
    id: "onsite",
    label: "Onsite",
    tagline: "AI business brain for contractors",
    href: "https://getonsiteai.com",
    external: true,
    topics: ["AI", "Startups", "Product Design"],
    connections: ["blue-origin", "tildenn"],
  },
  {
    id: "mosslayer",
    label: "Mosslayer",
    tagline: "Agentic payments & intent mapping",
    href: "https://mosslayer.com",
    external: true,
    topics: ["AI", "Payments", "Consumer"],
    connections: ["fibes", "onsite"],
  },
  {
    id: "nyu-shanghai",
    label: "NYU Shanghai",
    tagline: "BS Finance, Data Analysis",
    href: "https://shanghai.nyu.edu/",
    external: true,
    topics: ["Finance", "Data"],
    connections: ["coopsight"],
  },
];

export function topicId(topic: string): string {
  return `topic-${topic.toLowerCase().replace(/\s+/g, "-")}`;
}

export function buildGraphData(projects: GraphProject[]): GraphData {
  const projectIds = new Set(projects.map((p) => p.id));
  const links: GraphLink[] = [];
  const neighbors = new Map<string, Set<string>>();
  const topicLabels = new Map<string, string>();
  const seen = new Set<string>();

  function connect(a: string, b: string, type: GraphLink["type"]) {
    const key = a < b ? `${a}|${b}` : `${b}|${a}`;
    if (seen.has(key)) return;
    seen.add(key);
    links.push({ source: a, target: b, type });
    if (!neighbors.has(a)) neighbors.set(a, new Set());
    if (!neighbors.has(b)) neighbors.set(b, new Set());
    neighbors.get(a)!.add(b);
    neighbors.get(b)!.add(a);
  }

  for (const project of projects) {
    for (const topic of project.topics) {
      const id = topicId(topic);
      topicLabels.set(id, topic);
      connect(project.id, id, "topic");
    }
  }

  for (const project of projects) {
    for (const target of project.connections) {
      if (!projectIds.has(target)) {
        throw new Error(`Graph: "${project.id}" connects to unknown project "${target}"`);
      }
      connect(project.id, target, "connection");
    }
  }

  const adjacency: Record<string, string[]> = {};
  for (const [id, set] of neighbors) adjacency[id] = Array.from(set);

  const projectNodes: GraphNode[] = projects.map(({ topics: _t, connections: _c, ...node }) => ({
    ...node,
    type: "project",
    connectionCount: adjacency[node.id]?.length ?? 0,
  }));
  const topicNodes: GraphNode[] = Array.from(topicLabels, ([id, label]) => ({
    id,
    label,
    type: "topic",
    connectionCount: adjacency[id]?.length ?? 0,
  }));

  return {
    nodes: [...projectNodes, ...topicNodes],
    links,
    topics: Array.from(topicLabels.values()).sort(),
    adjacency,
  };
}

/** Projects and topics directly linked to a node, for the sidebar. */
export function getNodeConnections(
  data: GraphData,
  nodeId: string
): { projects: GraphNode[]; topics: GraphNode[] } {
  const ids = new Set(data.adjacency[nodeId] ?? []);
  const linked = data.nodes.filter((n) => ids.has(n.id));
  return {
    projects: linked.filter((n) => n.type === "project"),
    topics: linked.filter((n) => n.type === "topic"),
  };
}

/** The node itself plus its direct neighbors. */
export function getNeighborhood(data: GraphData, nodeId: string): Set<string> {
  return new Set([nodeId, ...(data.adjacency[nodeId] ?? [])]);
}

/** Nodes whose label contains the query (case-insensitive), projects first. */
export function searchNodes(data: GraphData, query: string): GraphNode[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return data.nodes
    .filter((n) => n.label.toLowerCase().includes(q))
    .sort((a, b) => (a.type === b.type ? a.label.localeCompare(b.label) : a.type === "project" ? -1 : 1));
}

/**
 * Ids to keep at full opacity for the current search + topic filter, or null when no filter is active.
 * Topic filter keeps each selected topic plus every project linked to ANY selected topic; search narrows that set.
 * An empty set means nothing matched, so the whole graph dims.
 */
export function filterNodeIds(
  data: GraphData,
  query: string,
  activeTopics: ReadonlySet<string>
): Set<string> | null {
  const hasSearch = query.trim().length > 0;
  if (!hasSearch && activeTopics.size === 0) return null;

  let ids: Set<string>;
  if (activeTopics.size > 0) {
    ids = new Set();
    for (const topic of activeTopics) {
      for (const id of getNeighborhood(data, topicId(topic))) ids.add(id);
    }
  } else {
    ids = new Set(data.nodes.map((n) => n.id));
  }

  if (hasSearch) {
    const matches = new Set(searchNodes(data, query).map((n) => n.id));
    for (const id of ids) if (!matches.has(id)) ids.delete(id);
  }
  return ids;
}
