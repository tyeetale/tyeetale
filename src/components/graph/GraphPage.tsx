import { useEffect, useState, useMemo, useCallback, useRef } from "react";
import { ArrowLeft } from "lucide-react";
import {
  buildGraphData,
  filterNodeIds,
  getNeighborhood,
  searchNodes,
  type GraphNode,
  type GraphProject,
} from "@/data/graph";
import { GraphCanvas, type GraphHandle } from "@/components/graph/GraphCanvas";
import { NodeSidebar } from "@/components/graph/NodeSidebar";
import { GraphSearch } from "@/components/graph/GraphSearch";
import { GraphChat } from "@/components/graph/GraphChat";

const FOCUS_ZOOM = 2;
const FOCUS_MS = 600;

export default function GraphPage({ projects }: { projects: GraphProject[] }) {
  const graphData = useMemo(() => buildGraphData(projects), [projects]);
  const graphRef = useRef<GraphHandle | undefined>(undefined);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTopics, setActiveTopics] = useState<Set<string>>(new Set());

  useEffect(() => {
    function updateDimensions() {
      setDimensions({ width: window.innerWidth, height: window.innerHeight });
    }
    updateDimensions();
    window.addEventListener("resize", updateDimensions);
    return () => window.removeEventListener("resize", updateDimensions);
  }, []);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setSelectedNode(null);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const searchResults = useMemo(() => searchNodes(graphData, searchQuery), [graphData, searchQuery]);

  // Hover previews a neighborhood; otherwise search/topic filters win; otherwise the selected node's neighborhood.
  const highlightNodeIds = useMemo(() => {
    if (hoveredNodeId) return getNeighborhood(graphData, hoveredNodeId);
    const filtered = filterNodeIds(graphData, searchQuery, activeTopics);
    if (filtered) return filtered;
    return selectedNode ? getNeighborhood(graphData, selectedNode.id) : null;
  }, [graphData, hoveredNodeId, searchQuery, activeTopics, selectedNode]);

  /** Select a node and pan/zoom the canvas to it (the simulation writes x/y onto the node objects). */
  const focusNode = useCallback(
    (nodeId: string) => {
      const node = graphData.nodes.find((n) => n.id === nodeId);
      if (!node) return;
      setSelectedNode(node);
      const { x, y } = node;
      if (graphRef.current && x !== undefined && y !== undefined) {
        graphRef.current.centerAt(x, y, FOCUS_MS);
        graphRef.current.zoom(FOCUS_ZOOM, FOCUS_MS);
      }
    },
    [graphData]
  );

  const handleNodeHover = useCallback((node: GraphNode | null) => {
    setHoveredNodeId(node ? node.id : null);
  }, []);

  const handleTopicToggle = useCallback((topic: string) => {
    setActiveTopics((prev) => {
      const next = new Set(prev);
      if (next.has(topic)) next.delete(topic);
      else next.add(topic);
      return next;
    });
  }, []);

  const handleClearFilters = useCallback(() => {
    setActiveTopics(new Set());
    setSearchQuery("");
  }, []);

  const isMobile = dimensions.width > 0 && dimensions.width < 768;

  return (
    <div className="fixed inset-0 bg-[#0a0a0a]">
      <div className="absolute top-0 left-0 right-0 z-10 p-4 flex items-center justify-between bg-gradient-to-b from-[#0a0a0a] to-transparent">
        <div className="flex items-center gap-4">
          <a href="/" className="inline-flex items-center gap-1.5 text-[#a3a3a3] text-sm hover:text-[#e5e5e5] transition-colors">
            <ArrowLeft size={14} />
            back
          </a>
          <span className="font-heading font-bold text-sm text-[#e5e5e5] tracking-tight">tyeetale</span>
        </div>
        {!isMobile && <span className="text-[#737373] text-xs">drag to explore · click a node</span>}
      </div>

      {isMobile ? (
        <div className="p-6 overflow-y-auto h-full pt-16">
          <div className="max-w-md mx-auto">
            <h1 className="text-[#e5e5e5] font-heading font-bold text-lg mb-6">Knowledge Graph</h1>
            <p className="text-[#737373] text-xs mb-6">View on desktop for the interactive graph experience.</p>

            <div className="mb-6">
              <h2 className="text-[#737373] text-xs uppercase tracking-wider mb-3">Projects</h2>
              <ul>
                {graphData.nodes
                  .filter((n) => n.type === "project")
                  .map((node) => (
                    <li key={node.id} className="border-b border-[#1a1a1a]">
                      <a
                        href={node.href}
                        {...(node.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                        className="flex items-center gap-2 py-3 min-h-[44px] group"
                      >
                        <span aria-hidden className={`w-2 h-2 shrink-0 rounded-full ${node.current ? "bg-[#4ade80]" : "bg-[#e5e5e5]"}`} />
                        <span className="text-[#e5e5e5] text-sm group-hover:underline underline-offset-2">
                          {node.label}
                          {node.external && <span aria-hidden className="text-[#737373]"> ↗</span>}
                        </span>
                        {node.tagline && <span className="text-[#737373] text-xs ml-auto text-right">{node.tagline}</span>}
                      </a>
                    </li>
                  ))}
              </ul>
            </div>

            <div>
              <h2 className="text-[#737373] text-xs uppercase tracking-wider mb-3">Topics</h2>
              <div className="flex flex-wrap gap-1.5">
                {graphData.nodes
                  .filter((n) => n.type === "topic")
                  .map((node) => (
                    <span key={node.id} className="text-xs px-2 py-0.5 rounded bg-[#1a1a1a] text-[#a3a3a3] border border-[#333]">
                      {node.label}
                    </span>
                  ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <>
          <GraphSearch
            topics={graphData.topics}
            searchQuery={searchQuery}
            results={searchResults}
            onSearchChange={setSearchQuery}
            onResultSelect={(nodeId) => {
              setSearchQuery("");
              focusNode(nodeId);
            }}
            activeTopics={activeTopics}
            onTopicToggle={handleTopicToggle}
            onClearFilters={handleClearFilters}
          />

          {dimensions.width > 0 && (
            <GraphCanvas
              graphRef={graphRef}
              graphData={graphData}
              width={dimensions.width}
              height={dimensions.height}
              highlightNodeIds={highlightNodeIds}
              selectedNodeId={selectedNode?.id ?? null}
              hoveredNodeId={hoveredNodeId}
              onNodeClick={setSelectedNode}
              onNodeHover={handleNodeHover}
              onBackgroundClick={() => setSelectedNode(null)}
            />
          )}

          <NodeSidebar
            data={graphData}
            node={selectedNode}
            onClose={() => setSelectedNode(null)}
            onNodeSelect={focusNode}
          />

          <GraphChat />
        </>
      )}
    </div>
  );
}
