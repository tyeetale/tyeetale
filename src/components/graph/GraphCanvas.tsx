import { useCallback, type MutableRefObject } from "react";
import ForceGraph2D, { type ForceGraphMethods, type LinkObject, type NodeObject } from "react-force-graph-2d";
import { type GraphNode, type GraphData, type GraphLink } from "@/data/graph";

type Node = NodeObject<GraphNode>;
type Link = LinkObject<GraphNode, GraphLink>;
export type GraphHandle = ForceGraphMethods<Node, Link>;

interface GraphCanvasProps {
  graphRef: MutableRefObject<GraphHandle | undefined>;
  graphData: GraphData;
  width: number;
  height: number;
  highlightNodeIds: Set<string> | null;
  selectedNodeId: string | null;
  hoveredNodeId: string | null;
  onNodeClick: (node: GraphNode) => void;
  onNodeHover: (node: GraphNode | null) => void;
  onBackgroundClick: () => void;
}

function nodeRadius(node: GraphNode): number {
  const isProject = node.type === "project";
  return (isProject ? 5 : 3) + (node.connectionCount || 0) * (isProject ? 1.5 : 1);
}

/** The force graph replaces link endpoint ids with node objects once the simulation starts. */
function endpointId(end: unknown): string {
  if (typeof end === "object" && end !== null && "id" in end) return String(end.id);
  return String(end);
}

export function GraphCanvas({
  graphRef,
  graphData,
  width,
  height,
  highlightNodeIds,
  selectedNodeId,
  hoveredNodeId,
  onNodeClick,
  onNodeHover,
  onBackgroundClick,
}: GraphCanvasProps) {
  const nodeCanvasObject = useCallback(
    (graphNode: Node, ctx: CanvasRenderingContext2D, globalScale: number) => {
      const x = graphNode.x ?? 0;
      const y = graphNode.y ?? 0;
      const isProject = graphNode.type === "project";
      const radius = nodeRadius(graphNode);
      const fontSize = isProject ? 12 / globalScale : 9 / globalScale;
      const emphasized = graphNode.id === selectedNodeId || graphNode.id === hoveredNodeId;

      const dimmed = highlightNodeIds !== null && !highlightNodeIds.has(graphNode.id);
      ctx.globalAlpha = dimmed ? 0.15 : 1;

      ctx.beginPath();
      ctx.arc(x, y, radius, 0, 2 * Math.PI);

      if (graphNode.current) {
        ctx.fillStyle = "#4ade80";
        ctx.shadowColor = "#4ade80";
        ctx.shadowBlur = 8;
      } else if (isProject) {
        ctx.fillStyle = "#e5e5e5";
        ctx.shadowColor = "#e5e5e5";
        ctx.shadowBlur = 4;
      } else {
        ctx.fillStyle = emphasized ? "#a3a3a3" : "#555555";
        ctx.shadowBlur = 0;
      }

      ctx.fill();
      ctx.shadowBlur = 0;

      if (graphNode.id === selectedNodeId) {
        ctx.beginPath();
        ctx.arc(x, y, radius + 3 / globalScale + 1, 0, 2 * Math.PI);
        ctx.strokeStyle = "#e5e5e5";
        ctx.lineWidth = 1.5 / globalScale;
        ctx.stroke();
      }

      // Project labels always; topic labels when zoomed in, hovered, selected, or highlighted by a filter.
      const showTopicLabel =
        globalScale > 1.5 || emphasized || (highlightNodeIds !== null && highlightNodeIds.has(graphNode.id));
      if (isProject || showTopicLabel) {
        ctx.font = `${fontSize}px Geist, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillStyle = isProject || emphasized ? "#a3a3a3" : "#737373";
        ctx.fillText(graphNode.label, x, y + radius + 2);
      }

      ctx.globalAlpha = 1;
    },
    [highlightNodeIds, selectedNodeId, hoveredNodeId]
  );

  const linkColor = useCallback(
    (link: Link) => {
      const dimmed =
        highlightNodeIds !== null &&
        (!highlightNodeIds.has(endpointId(link.source)) || !highlightNodeIds.has(endpointId(link.target)));
      if (dimmed) return "rgba(85, 85, 85, 0.05)";
      return link.type === "connection" ? "rgba(163, 163, 163, 0.4)" : "rgba(85, 85, 85, 0.2)";
    },
    [highlightNodeIds]
  );

  const linkWidth = useCallback((link: Link) => {
    return link.type === "connection" ? 1.5 : 0.5;
  }, []);

  const nodePointerAreaPaint = useCallback(
    (node: Node, color: string, ctx: CanvasRenderingContext2D) => {
      ctx.beginPath();
      ctx.arc(node.x ?? 0, node.y ?? 0, nodeRadius(node) + 4, 0, 2 * Math.PI);
      ctx.fillStyle = color;
      ctx.fill();
    },
    []
  );

  return (
    <ForceGraph2D<GraphNode, GraphLink>
      ref={graphRef}
      graphData={graphData}
      width={width}
      height={height}
      backgroundColor="#0a0a0a"
      nodeLabel={() => ""}
      nodeCanvasObject={nodeCanvasObject}
      nodePointerAreaPaint={nodePointerAreaPaint}
      onNodeClick={onNodeClick}
      onNodeHover={onNodeHover}
      onBackgroundClick={onBackgroundClick}
      linkColor={linkColor}
      linkWidth={linkWidth}
      d3AlphaDecay={0.02}
      d3VelocityDecay={0.3}
      cooldownTime={3000}
      enableZoomInteraction={true}
      enablePanInteraction={true}
      enableNodeDrag={true}
    />
  );
}
