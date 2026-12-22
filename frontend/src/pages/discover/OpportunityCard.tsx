import { ArrowRight, Bookmark, BookOpen, BriefcaseBusiness, CalendarDays, ExternalLink, MapPin, Sparkles, Trophy, Award, GraduationCap } from "lucide-react";
import Card from "../../components/Card";
import { Badge, EligibilityBadge, openExternalUrl } from "../../components/ui";
import { getExternalActionLabel } from "../../data/labels";
import { type Opportunity } from "../../types";

export default function OpportunityCard({ item, onOpen, onSave }: { item: Opportunity; onOpen: () => void; onSave: () => void }) {
  const getIcon = () => {
    switch (item.type) {
      case "Hackathon":
      case "Competition":
        return Trophy;
      case "Course":
        return BookOpen;
      case "Scholarship":
        return GraduationCap;
      case "Certification":
        return Award;
      default:
        return BriefcaseBusiness;
    }
  };

  const Icon = getIcon();
  const saved = item.applicationStatus === "Saved";

  return (
    <Card className="p-5">
      <div className="flex gap-4">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center text-[var(--color-primary)]">
          <Icon size={20} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-semibold text-[var(--color-text)] leading-snug">{item.title}</h3>
              <p className="mt-0.5 text-xs text-[var(--color-text-secondary)]">{item.organization}</p>
            </div>
            <button
              type="button"
              aria-label={saved ? "Remove from saved" : "Save opportunity"}
              onClick={onSave}
              className={`rounded-lg p-1.5 transition ${saved ? "text-[var(--color-primary)]" : "text-[var(--color-text-muted)] hover:text-[var(--color-primary)]"}`}
            >
              <Bookmark size={17} fill={saved ? "currentColor" : "none"} />
            </button>
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            <Badge tone="indigo">{item.type}</Badge>
            <Badge tone="slate">
              <MapPin size={11} className="mr-1 inline" />
              {item.location} · {item.mode}
            </Badge>
            <Badge tone="amber">
              <CalendarDays size={11} className="mr-1 inline" />
              {item.deadline || "See official site"}
            </Badge>
            <Badge tone="emerald">{item.match}% Match</Badge>
            <EligibilityBadge match={item.eligibilityMatch} />
          </div>

          <div className="mt-3 p-3 text-xs text-[var(--color-primary)] leading-snug border-t border-[var(--color-border-soft)] pt-3">
            <Sparkles size={13} className="mr-1.5 inline shrink-0" />
            <span>{item.reason}</span>
          </div>
          <p className="px-3 text-[11px] text-[var(--color-text-muted)]">{item.lastVerified ? `Last verified: ${item.lastVerified}` : "Not verified yet. Confirm deadline and eligibility on the official site."}</p>

          {item.skills.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1">
              {item.skills.slice(0, 4).map((skill) => (
                <span key={skill} className="px-2 py-0.5 text-[10px] text-[var(--color-text-secondary)] border-b border-[var(--color-border-soft)]">
                  {skill}
                </span>
              ))}
            </div>
          )}

          <div className="mt-4 flex items-center justify-between border-t border-[var(--color-border-soft)] pt-3">
            <button type="button" onClick={onOpen} className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-primary)] hover:text-[var(--color-primary)] hover:underline">
              Check match & eligibility <ArrowRight size={13} />
            </button>

            {item.officialUrl ? (
              <button
                type="button"
                onClick={() => openExternalUrl(item.officialUrl)}
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] hover:underline"
              >
                {getExternalActionLabel(item.type)} <ExternalLink size={12} />
              </button>
            ) : (
              <span className="text-[11px] text-[var(--color-text-muted)]">Official link unavailable</span>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}
