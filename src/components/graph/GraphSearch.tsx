import { Search } from "lucide-react";
import { type GraphNode } from "@/data/graph";

interface GraphSearchProps {
  topics: string[];
  searchQuery: string;
  results: GraphNode[];
  onSearchChange: (query: string) => void;
  onResultSelect: (nodeId: string) => void;
  activeTopics: Set<string>;
  onTopicToggle: (topic: string) => void;
  onClearFilters: () => void;
}

const MAX_RESULTS = 6;

const pillClass = (active: boolean) =>
  `text-xs px-2 py-0.5 rounded border transition-colors ${
    active
      ? "bg-[#333] border-[#555] text-[#e5e5e5]"
      : "bg-transparent border-[#333] text-[#737373] hover:text-[#a3a3a3]"
  }`;

export function GraphSearch({
  topics,
  searchQuery,
  results,
  onSearchChange,
  onResultSelect,
  activeTopics,
  onTopicToggle,
  onClearFilters,
}: GraphSearchProps) {
  const hasQuery = searchQuery.trim().length > 0;

  return (
    <div className="absolute top-14 left-4 right-4 z-10 flex flex-col gap-2 max-w-[600px]">
      <form
        role="search"
        className="relative"
        onSubmit={(e) => {
          e.preventDefault();
          if (results[0]) onResultSelect(results[0].id);
        }}
      >
        <Search size={14} aria-hidden className="absolute left-3 top-1/2 -translate-y-1/2 text-[#737373]" />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") onSearchChange("");
          }}
          placeholder="Search nodes..."
          aria-label="Search nodes"
          className="w-full pl-8 pr-3 py-1.5 text-sm bg-[#1a1a1a] border border-[#333] rounded-md text-[#e5e5e5] placeholder-[#737373] focus:outline-none focus:border-[#555] transition-colors"
        />
      </form>

      {hasQuery && (
        <ul
          aria-label="Search results"
          className="max-w-[320px] bg-[#0a0a0a]/95 backdrop-blur-sm border border-[#333] rounded-md py-1"
        >
          {results.length === 0 ? (
            <li className="px-3 py-1.5 text-xs text-[#737373]">No matching nodes</li>
          ) : (
            results.slice(0, MAX_RESULTS).map((node) => (
              <li key={node.id}>
                <button
                  type="button"
                  onClick={() => onResultSelect(node.id)}
                  className="w-full flex items-baseline gap-2 px-3 py-1.5 text-left text-sm text-[#a3a3a3] hover:text-[#e5e5e5] hover:bg-[#1a1a1a] transition-colors"
                >
                  <span>{node.label}</span>
                  <span className="text-[10px] uppercase tracking-wider text-[#737373]">{node.type}</span>
                </button>
              </li>
            ))
          )}
        </ul>
      )}

      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by topic">
        <button type="button" onClick={onClearFilters} aria-pressed={activeTopics.size === 0} className={pillClass(activeTopics.size === 0)}>
          All
        </button>
        {topics.map((topic) => (
          <button
            type="button"
            key={topic}
            onClick={() => onTopicToggle(topic)}
            aria-pressed={activeTopics.has(topic)}
            className={pillClass(activeTopics.has(topic))}
          >
            {topic}
          </button>
        ))}
      </div>
    </div>
  );
}
