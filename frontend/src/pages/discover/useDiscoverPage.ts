import { personalFeeds } from "../../data/liveFeedDefs";
import { useMemo, useState } from "react";
import { type HeroCarouselItem } from "../../components/ui/hero-carousel";
import { useAppContext } from "../../context/AppContext";
import { type ApplicationStatus, type Opportunity, type OpportunityType } from "../../types";

export const filters: ("All" | OpportunityType)[] = ["All", "Scholarship", "Hackathon", "Competition", "Course", "Internship", "Job", "Certification"];

export const statuses: ApplicationStatus[] = ["Saved", "Interested", "Applied", "Interview", "Selected", "Rejected", "Expired"];

export const FEATURED_IMAGE_BY_TYPE: Record<string, string> = {
  Internship: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=900&q=80",
  Job: "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=900&q=80",
  Scholarship: "https://images.unsplash.com/photo-1531538606174-0f90ff5dce83?auto=format&fit=crop&w=900&q=80",
  Hackathon: "https://images.unsplash.com/photo-1571260899304-425eee4c7efc?auto=format&fit=crop&w=900&q=80",
  Competition: "https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=900&q=80",
  Certification: "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=900&q=80",
  Course: "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=900&q=80",
};

export function useDiscoverPage() {
  const { opportunities, toggleOpportunitySaved, updateApplicationStatus, student, career, skills } = useAppContext();
  const liveFeeds = useMemo(
    () =>
      personalFeeds(
        skills.map((sk) => sk.name),
        student.targetRole
      ).slice(0, 2),
    [skills, student.targetRole]
  );
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof filters)[number]>("All");
  const [mode, setMode] = useState("All modes");
  const [levelFilter, setLevelFilter] = useState("All levels");
  const [sort, setSort] = useState<"relevance" | "deadline" | "newest">("relevance");
  const [trackerView, setTrackerView] = useState(false);
  const [selected, setSelected] = useState<Opportunity | null>(null);

  const results = useMemo(() => {
    let items = opportunities.filter((item) => {
      const matchFilter = filter === "All" || item.type === filter;
      const matchMode = mode === "All modes" || item.mode === mode;
      const matchLevel = levelFilter === "All levels" || (item.level && item.level.toLowerCase().includes(levelFilter.toLowerCase()));
      const matchQuery = `${item.title} ${item.organization} ${item.skills.join(" ")} ${item.type} ${item.description}`.toLowerCase().includes(query.toLowerCase());
      return matchFilter && matchMode && matchLevel && matchQuery;
    });

    if (sort === "relevance") {
      const roleWords = (career.role || student.targetRole || "").toLowerCase().split(/[\s-]+/);
      items = [...items].sort((a, b) => {
        const aMatchesRole = roleWords.some((w) => `${a.title} ${a.reason}`.toLowerCase().includes(w));
        const bMatchesRole = roleWords.some((w) => `${b.title} ${b.reason}`.toLowerCase().includes(w));
        if (aMatchesRole && !bMatchesRole) return -1;
        if (!aMatchesRole && bMatchesRole) return 1;
        return b.match - a.match;
      });
    }
    if (sort === "deadline") {
      items = [...items].sort((a, b) => a.deadline.localeCompare(b.deadline));
    }
    if (sort === "newest") {
      items = [...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }
    return items;
  }, [filter, mode, levelFilter, opportunities, query, sort, career.role, student.targetRole]);

  const tracked = opportunities.filter((o) => o.applicationStatus !== "New");

  const featuredCarouselItems: HeroCarouselItem[] = useMemo(() => {
    return [...opportunities]
      .sort((a, b) => b.match - a.match)
      .slice(0, 6)
      .map((item, i) => ({
        id: item.id,
        title: `${item.title}\n${item.organization}`,
        image: [
          "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=900&q=80",
          "https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=900&q=80",
          "https://images.unsplash.com/photo-1531297484001-80022131f5a1?auto=format&fit=crop&w=900&q=80",
          "https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&w=900&q=80",
          "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=900&q=80",
          "https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=900&q=80",
        ][i % 6],
        credit: item.organization,
        meta: [item.deadline, item.location, item.mode],
        accent: ["#7b61ff", "#ff4114", "#00c8ff", "#e5231b", "#2f7bff", "#ff2f9c"][i % 6],
      }));
  }, [opportunities]);

  return {
    opportunities,
    toggleOpportunitySaved,
    updateApplicationStatus,
    student,
    career,
    skills,
    liveFeeds,
    query,
    setQuery,
    filter,
    setFilter,
    mode,
    setMode,
    levelFilter,
    setLevelFilter,
    sort,
    setSort,
    trackerView,
    setTrackerView,
    selected,
    setSelected,
    results,
    tracked,
    featuredCarouselItems,
  };
}

export type DiscoverPage = ReturnType<typeof useDiscoverPage>;
