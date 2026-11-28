import { describe, expect, test } from "bun:test";
import {
  buildGraphData,
  extraProjects,
  filterNodeIds,
  getNeighborhood,
  getNodeConnections,
  searchNodes,
  topicId,
  type GraphProject,
} from "./graph";

const projects: GraphProject[] = [
  { id: "a", label: "Alpha", topics: ["AI", "Data"], connections: ["b"] },
  { id: "b", label: "Beta", topics: ["AI"], connections: ["a"] },
  { id: "c", label: "Gamma", topics: ["Product Design"], connections: [] },
];
const data = buildGraphData(projects);

describe("buildGraphData", () => {
  test("creates one topic node per distinct topic and dedupes mutual connections", () => {
    expect(data.topics).toEqual(["AI", "Data", "Product Design"]);
    expect(data.nodes.filter((n) => n.type === "topic").map((n) => n.id)).toContain("topic-product-design");
    expect(data.links.filter((l) => l.type === "connection")).toHaveLength(1);
  });

  test("connectionCount equals unique neighbors", () => {
    const count = (id: string) => data.nodes.find((n) => n.id === id)?.connectionCount;
    expect(count("a")).toBe(3); // AI, Data, Beta
    expect(count(topicId("AI"))).toBe(2);
    expect(count("c")).toBe(1);
  });

  test("rejects a connection to an unknown project", () => {
    expect(() => buildGraphData([{ id: "x", label: "X", topics: [], connections: ["nope"] }])).toThrow(/unknown project "nope"/);
  });

  test("extra (non-MDX) projects only reference each other or MDX slugs that exist", () => {
    const mdxSlugs = ["tildenn", "coopsight", "metaphor3d", "fibes"];
    const known = new Set([...extraProjects.map((p) => p.id), ...mdxSlugs]);
    for (const p of extraProjects) for (const c of p.connections) expect(known.has(c)).toBe(true);
  });
});

describe("queries", () => {
  test("getNodeConnections splits neighbors into projects and topics", () => {
    const conn = getNodeConnections(data, "a");
    expect(conn.projects.map((n) => n.id)).toEqual(["b"]);
    expect(conn.topics.map((n) => n.label).sort()).toEqual(["AI", "Data"]);
    expect(getNodeConnections(data, topicId("AI")).projects.map((n) => n.id).sort()).toEqual(["a", "b"]);
  });

  test("getNeighborhood includes the node itself", () => {
    expect([...getNeighborhood(data, "c")].sort()).toEqual(["c", "topic-product-design"]);
  });

  test("searchNodes is case-insensitive and lists projects first", () => {
    expect(searchNodes(data, "  a ").map((n) => n.label)).toEqual(["Alpha", "Beta", "Gamma", "AI", "Data"]);
    expect(searchNodes(data, "")).toEqual([]);
  });

  test("filterNodeIds: null without filters, empty set when nothing matches", () => {
    expect(filterNodeIds(data, "", new Set())).toBeNull();
    expect(filterNodeIds(data, "zzz", new Set())?.size).toBe(0);
  });

  test("filterNodeIds: topic filter is a union, search narrows it", () => {
    expect([...(filterNodeIds(data, "", new Set(["Data", "Product Design"])) ?? [])].sort()).toEqual(
      ["a", "c", "topic-data", "topic-product-design"]
    );
    expect([...(filterNodeIds(data, "gam", new Set(["Data", "Product Design"])) ?? [])]).toEqual(["c"]);
  });
});
