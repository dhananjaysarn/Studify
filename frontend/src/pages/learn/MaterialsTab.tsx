import ThemedSelect from "../../components/ui/ThemedSelect";
import { Heart, Library, Search, Star } from "lucide-react";
import Card from "../../components/Card";
import { Badge, Button, EmptyState } from "../../components/ui";
import LiveLibrary from "../../components/LiveLibrary";
import OfficialSources from "../../components/OfficialSources";
import { materialTypes } from "./useLearnPage";
import { type LearnPage } from "./useLearnPage";

export default function MaterialsTab({ pg }: { pg: LearnPage }) {
  const { navigate, studyMaterials, toggleMaterialFavorite, toggleMaterialSaved, sendAiMessage, query, setQuery, typeFilter, setTypeFilter, sortBy, setSortBy, setSelectedMaterial, filteredMaterials } = pg;
  return (
    <section>
      <LiveLibrary mode="materials" />
      <OfficialSources group="material" />
      <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-secondary)]">STUDY MATERIAL LIBRARY</p>
      <h2 className="mt-1 text-lg font-semibold tracking-tight text-[var(--color-text)]">Materials, lectures & references</h2>
      <div className="flex flex-col gap-3 sm:flex-row mb-4">
        <div className="flex-1 relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search materials..." className="w-full pl-9 outline-none" />
        </div>
        <ThemedSelect
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as typeof typeFilter)}
          className="w-auto rounded-xl border border-[var(--color-border)] px-3 py-2 text-xs outline-none"
          aria-label="Filter by type"
        >
          {materialTypes.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </ThemedSelect>
        <ThemedSelect value={sortBy} onChange={(e) => setSortBy(e.target.value as typeof sortBy)} className="w-auto rounded-xl border border-[var(--color-border)] px-3 py-2 text-xs outline-none" aria-label="Sort">
          <option value="recent">Recent</option>
          <option value="title">Title</option>
        </ThemedSelect>
      </div>
      <div className="mt-3 flex gap-2">
        <Badge tone="indigo">{studyMaterials.filter((m) => m.favorite).length} favorites</Badge>
        <Badge tone="emerald">{studyMaterials.filter((m) => m.saved).length} saved</Badge>
      </div>
      {filteredMaterials.length ? (
        <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredMaterials.map((item) => (
            <Card key={item.id} className="p-5">
              <div className="flex justify-between">
                <Library size={19} className="text-indigo-600" />
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => toggleMaterialFavorite(item.id)}
                    aria-label="Favorite"
                    className={item.favorite ? "text-red-500 hover:text-red-600" : "text-[var(--color-text-muted)] hover:text-red-600"}
                  >
                    <Heart size={16} fill={item.favorite ? "currentColor" : "none"} />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleMaterialSaved(item.id)}
                    aria-label="Save"
                    className={item.saved ? "text-indigo-600 hover:text-indigo-600" : "text-[var(--color-text-muted)] hover:text-indigo-600"}
                  >
                    <Star size={16} fill={item.saved ? "currentColor" : "none"} />
                  </button>
                </div>
              </div>
              <Badge tone="slate">{item.type}</Badge>
              <h2 className="mt-2 font-semibold text-[var(--color-text)]">{item.title}</h2>
              <p className="mt-1 line-clamp-2 text-xs text-[var(--color-text-secondary)]">{item.description}</p>
              <p className="mt-2 text-xs text-[var(--color-text-muted)]">
                {item.subject} · {item.source} · {item.date}
                {item.size ? ` · ${item.size}` : ""}
                {item.duration ? ` · ${item.duration}` : ""}
              </p>
              <div className="mt-3 flex flex-wrap gap-1">
                {item.tags.map((t) => (
                  <Badge key={t} tone="indigo">
                    {t}
                  </Badge>
                ))}
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button onClick={() => setSelectedMaterial(item)}>Open</Button>
                <Button
                  onClick={() => {
                    sendAiMessage(`Summarize: ${item.title} (${item.subject})`);
                    navigate("/ai-brain");
                  }}
                >
                  Summarize
                </Button>
                <Button
                  onClick={() => {
                    sendAiMessage(`Generate study notes for: ${item.title} (${item.subject})`);
                    navigate("/ai-brain");
                  }}
                >
                  Notes
                </Button>
                <Button
                  onClick={() => {
                    sendAiMessage(`Generate quiz on: ${item.title}`);
                    navigate("/ai-brain");
                  }}
                >
                  Quiz
                </Button>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <div className="mt-4">
          <EmptyState title="No materials found" description="Try a different search or filter." />
        </div>
      )}
    </section>
  );
}
