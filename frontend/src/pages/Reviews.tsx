import {
  Check,
  CheckCircle2,
  ChevronDown,
  MessageSquareText,
  Plus,
  Quote,
  Star,
  TrendingUp,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import "./Reviews.css";
import StarRating from "../components/public/StarRating";
import { ReviewSkeleton } from "../components/public/Skeletons";
import {
  reviewsService,
  type RatingSummary,
  type ReviewItem,
} from "../services/reviewsService";
import { useAppContext } from "../context/AppContext";
import { api } from "../services/api";

function monthKey(dateValue: string) {
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "";
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

function monthLabel(key: string) {
  const [year, month] = key.split("-").map(Number);
  return new Intl.DateTimeFormat("en", { month: "short", year: "2-digit" }).format(
    new Date(Date.UTC(year, month - 1, 1))
  );
}

function TrendChart({ reviews }: { reviews: ReviewItem[] }) {
  const [hovered, setHovered] = useState<number | null>(null);
  const points = useMemo(() => {
    const grouped = new Map<string, number[]>();
    reviews.forEach((review) => {
      const key = monthKey(review.dateISO || review.date);
      if (!key) return;
      const values = grouped.get(key) || [];
      values.push(review.rating);
      grouped.set(key, values);
    });
    return [...grouped.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, values]) => ({
        key,
        label: monthLabel(key),
        value: values.reduce((sum, rating) => sum + rating, 0) / values.length,
        count: values.length,
      }));
  }, [reviews]);

  if (points.length === 0) {
    return (
      <div className="flex h-52 items-center justify-center rounded-xl border border-dashed border-[var(--color-border)] text-sm text-[var(--color-text-muted)]">
        Not enough review dates to show a trend
      </div>
    );
  }

  const width = 680;
  const height = 220;
  const left = 42;
  const right = 18;
  const top = 18;
  const bottom = 38;
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;
  const x = (index: number) =>
    points.length === 1 ? left + plotWidth / 2 : left + (index * plotWidth) / (points.length - 1);
  const y = (value: number) => top + ((5 - value) / 5) * plotHeight;
  const coordinates = points.map((point, index) => [x(index), y(point.value)] as const);
  const linePath = coordinates
    .map(([px, py], index) => `${index === 0 ? "M" : "L"} ${px} ${py}`)
    .join(" ");

  return (
    <div className="relative w-full">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full overflow-visible"
        role="img"
        aria-label="Monthly average review ratings"
      >
        {[1, 2, 3, 4, 5].map((tick) => (
          <g key={tick}>
            <line x1={left} x2={width - right} y1={y(tick)} y2={y(tick)} stroke="var(--color-border-soft)" strokeWidth="1" />
            <text x={left - 12} y={y(tick) + 4} textAnchor="end" fill="var(--color-text-muted)" fontSize="11">
              {tick}
            </text>
          </g>
        ))}
        <path d={linePath} fill="none" stroke="var(--review-accent)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        {coordinates.map(([px, py], index) => (
          <g
            key={points[index].key}
            onMouseEnter={() => setHovered(index)}
            onMouseLeave={() => setHovered(null)}
            onFocus={() => setHovered(index)}
            onBlur={() => setHovered(null)}
          >
            <circle cx={px} cy={py} r="12" fill="transparent" tabIndex={0} aria-label={`${points[index].label}: ${points[index].value.toFixed(1)} stars from ${points[index].count} reviews`} />
            <circle cx={px} cy={py} r={hovered === index ? 6 : 4} fill="var(--review-accent)" stroke="var(--color-surface)" strokeWidth="3" />
            <text x={px} y={height - 10} textAnchor="middle" fill="var(--color-text-muted)" fontSize="11">
              {points[index].label}
            </text>
            {hovered === index && (
              <g>
                <rect x={Math.min(width - 126, Math.max(left, px - 54))} y={Math.max(4, py - 52)} width="108" height="38" rx="8" fill="var(--color-text)" />
                <text x={Math.min(width - 72, Math.max(left + 54, px))} y={Math.max(27, py - 29)} textAnchor="middle" fill="#fff" fontSize="11" fontWeight="700">
                  {points[index].value.toFixed(1)} / 5
                </text>
                <text x={Math.min(width - 72, Math.max(left + 54, px))} y={Math.max(40, py - 16)} textAnchor="middle" fill="var(--color-surface-soft)" fontSize="9">
                  {points[index].count} review{points[index].count === 1 ? "" : "s"}
                </text>
              </g>
            )}
          </g>
        ))}
      </svg>
    </div>
  );
}

export default function Reviews() {
  const { student } = useAppContext();
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [summary, setSummary] = useState<RatingSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [starFilter, setStarFilter] = useState<number | "all">("all");
  const [sortBy, setSortBy] = useState<"newest" | "oldest" | "highest">("newest");
  const [visibleCount, setVisibleCount] = useState(6);
  const [formOpen, setFormOpen] = useState(false);
  const [formRating, setFormRating] = useState(0);
  const [formName, setFormName] = useState(student.name || "");
  const [formCourse, setFormCourse] = useState(student.course ? `${student.course}, Sem ${student.semester || 1}` : "");
  const [formComment, setFormComment] = useState("");
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formSuccess, setFormSuccess] = useState(false);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    setLoadError(null);
    if (!api.isConfigured) {
      setReviews([]);
      setSummary(null);
      setLoading(false);
      return;
    }
    try {
      const revs = await reviewsService.getReviews();
      const sum = await reviewsService.getRatingSummary(revs);
      setReviews(revs);
      setSummary(sum);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Could not load reviews.");
    } finally {
      setLoading(false);
    }
  }

  const filteredReviews = useMemo(() => {
    let list = [...reviews];
    if (starFilter !== "all") list = list.filter((review) => Math.round(review.rating) === starFilter);
    if (sortBy === "highest") list.sort((a, b) => b.rating - a.rating);
    if (sortBy === "oldest") {
      list.sort((a, b) => new Date(a.dateISO || a.date).getTime() - new Date(b.dateISO || b.date).getTime());
    }
    if (sortBy === "newest") {
      list.sort((a, b) => new Date(b.dateISO || b.date).getTime() - new Date(a.dateISO || a.date).getTime());
    }
    return list;
  }, [reviews, starFilter, sortBy]);

  async function handleSubmitReview(event: React.FormEvent) {
    event.preventDefault();
    setFormError("");
    if (formRating === 0) {
      setFormError("Choose a star rating first.");
      return;
    }
    if (!formComment.trim() || formComment.trim().length < 8) {
      setFormError("Please write a constructive review of at least 8 characters.");
      return;
    }
    setFormSubmitting(true);
    try {
      await reviewsService.submitReview({
        author: formName.trim(),
        course: formCourse.trim() || "Student Learner",
        rating: formRating,
        comment: formComment.trim(),
      });
      setFormSuccess(true);
      setFormComment("");
      await loadData();
      window.setTimeout(() => {
        setFormSuccess(false);
        setFormOpen(false);
      }, 1500);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Could not submit your review. Please try again.");
    } finally {
      setFormSubmitting(false);
    }
  }

  const totalReviews = summary?.totalReviews ?? 0;
  const fiveStarPercentage = totalReviews
    ? Math.round(((summary?.distribution[5] || 0) / totalReviews) * 100)
    : 0;
  const ratingCaption = [
    "",
    "There’s room to grow",
    "A few things could improve",
    "A good starting point",
    "A really helpful experience",
    "An experience worth sharing",
  ][formRating];

  return (
    <div className="reviews-page pb-16 pt-8 md:pb-20 md:pt-10">
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[0_16px_48px_rgba(52,38,83,0.07)]">
          <div className="relative grid lg:grid-cols-[1.1fr_.9fr]">
            <div className="px-6 py-10 sm:px-10 sm:py-14 lg:px-14 lg:py-16">
                <div className="inline-flex items-center gap-2 rounded-full border border-[var(--color-border)] bg-[var(--color-surface-soft)] px-3.5 py-2 text-xs font-bold uppercase tracking-[0.16em] text-[var(--review-accent)]">
                  <MessageSquareText size={14} />
                  Student reviews
                </div>
              <h1 className="mt-6 max-w-2xl text-4xl font-black leading-[1.05] tracking-tight text-[var(--color-text)] sm:text-5xl">
                Reviews from
                <span className="block text-[var(--color-primary)]">our community.</span>
              </h1>
              <p className="mt-5 max-w-xl text-base leading-7 text-[var(--color-text-secondary)]">
                Ratings and feedback shared by Studify students.
              </p>
            </div>
            <div className="border-t border-[var(--color-border)] bg-[var(--color-surface-soft)] p-6 sm:p-10 lg:border-l lg:border-t-0">
              {!api.isConfigured ? (
                <div className="flex h-full min-h-64 flex-col justify-center">
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--color-primary)]">Review submissions</p>
                  <h2 className="mt-3 text-xl font-black text-[var(--color-text)]">Backend not connected</h2>
                  <p className="mt-2 text-sm leading-6 text-[var(--color-text-secondary)]">Connect the Studify backend to submit a review. No sample reviews are shown.</p>
                </div>
              ) : formSuccess ? (
                <div className="flex h-full min-h-64 flex-col items-center justify-center text-center">
                  <CheckCircle2 size={38} className="text-[var(--color-success)]" />
                  <p className="mt-4 text-lg font-black text-[var(--color-text)]">Review published</p>
                  <p className="mt-1 text-sm text-[var(--color-text-secondary)]">Thank you for helping other students.</p>
                </div>
              ) : formOpen ? (
                <form onSubmit={handleSubmitReview} className="relative overflow-hidden rounded-[26px] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[0_12px_36px_rgba(73,50,38,.08)] sm:p-6" noValidate>
                  <div className="absolute inset-x-0 top-0 h-1 bg-[var(--color-primary)]" />
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[var(--color-primary)]">Review composer</span>
                    <span className="rounded-full border border-[var(--color-border)] bg-white px-2.5 py-1 text-[10px] font-bold text-[var(--color-primary)]">STEP 2 OF 2</span>
                  </div>
                  <h2 className="mt-4 text-2xl font-black tracking-tight text-[var(--color-text)]">Put your stars into words.</h2>
                  <p className="mt-1 text-sm leading-6 text-[var(--color-text-secondary)]">A few honest details can help another student.</p>

                  <div className="mt-5 flex items-center justify-between gap-4 rounded-2xl border border-[var(--color-border-soft)] bg-white p-4">
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--color-text-muted)]">Your rating</p>
                      <StarRating value={formRating} onChange={setFormRating} size={23} className="mt-2 justify-start" />
                      <p className="mt-1.5 text-xs font-semibold text-[var(--color-primary)]">{ratingCaption}</p>
                    </div>
                    <div className="flex h-[68px] w-[68px] shrink-0 flex-col items-center justify-center rounded-2xl bg-[var(--color-primary-soft)] text-[var(--color-primary-dark)]">
                      <span className="text-2xl font-black leading-none">{formRating}.0</span>
                      <span className="mt-1 text-[9px] font-bold uppercase tracking-wider">out of 5</span>
                    </div>
                  </div>

                  {formError && <p role="alert" className="mt-4 rounded-xl bg-[var(--color-danger-soft)] px-3 py-2 text-xs font-semibold text-[var(--color-danger)]">{formError}</p>}
                  <div className="mt-5 grid gap-3 sm:grid-cols-2">
                    <label className="block text-[11px] font-bold text-[var(--color-text-secondary)]">
                      YOUR NAME
                      <input type="text" aria-label="Display name" placeholder="Name shown with review" value={formName} onChange={(event) => setFormName(event.target.value)} className="mt-1.5 w-full rounded-xl border border-[var(--color-border)] bg-white px-3 py-3 text-sm font-normal text-[var(--color-text)] outline-none transition focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/10" />
                    </label>
                    <label className="block text-[11px] font-bold text-[var(--color-text-secondary)]">
                      COURSE / YEAR
                      <input type="text" aria-label="Course or year" placeholder="e.g. Computer Science" value={formCourse} onChange={(event) => setFormCourse(event.target.value)} className="mt-1.5 w-full rounded-xl border border-[var(--color-border)] bg-white px-3 py-3 text-sm font-normal text-[var(--color-text)] outline-none transition focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/10" />
                    </label>
                  </div>
                  <label className="mt-4 block text-[11px] font-bold text-[var(--color-text-secondary)]">
                    YOUR STORY
                    <textarea rows={3} required aria-label="Your review" placeholder="What worked well? What could be better?" value={formComment} onChange={(event) => setFormComment(event.target.value)} className="mt-1.5 w-full resize-none rounded-xl border border-[var(--color-border)] bg-white px-3.5 py-3 text-sm font-normal leading-6 text-[var(--color-text)] outline-none transition placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/10" />
                  </label>
                  <div className="mt-1 flex items-center justify-between gap-3">
                    <button type="button" onClick={() => { setFormOpen(false); setFormRating(0); setFormError(""); }} className="rounded-xl px-3 py-3 text-xs font-bold text-[var(--color-text-muted)] transition hover:bg-white hover:text-[var(--color-text)]">Cancel</button>
                    <button type="submit" disabled={formSubmitting || formRating === 0} className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-primary)] px-5 py-3 text-xs font-bold text-white shadow-[0_6px_16px_rgba(173,86,56,.20)] transition hover:bg-[var(--color-primary-dark)] disabled:cursor-not-allowed disabled:opacity-50">
                      {formSubmitting ? "Publishing..." : "Share my review"}
                      {!formSubmitting && <Plus size={14} />}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="flex h-full min-h-64 flex-col justify-center text-center">
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--color-primary)]">How was your experience?</p>
                  <StarRating value={formRating} onChange={(rating) => { setFormRating(rating); setFormOpen(true); }} size={30} className="mt-5 share-review-star" />
                  <p className="mt-4 text-sm text-[var(--color-text-secondary)]">Choose a star to write your review here.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto mt-10 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-7 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--color-primary)]">Review overview</p>
            <h2 className="mt-2 text-3xl font-black tracking-tight text-[var(--color-text)]">Community performance</h2>
          </div>
          <p className="text-sm text-[var(--color-text-muted)]">{api.isConfigured ? "Live from student-submitted reviews" : "Backend not connected · no sample data shown"}</p>
        </div>

        {loadError ? (
          <div className="rounded-2xl border border-[var(--color-danger)]/20 bg-[var(--color-danger-soft)] p-6 text-sm text-[var(--color-danger)]">
            Review overview could not be loaded ({loadError}). <button type="button" onClick={loadData} className="ml-1 font-bold underline">Try again</button>
          </div>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { label: "Average rating", value: loading || !api.isConfigured ? "—" : totalReviews ? summary?.averageRating.toFixed(1) : "—", suffix: totalReviews ? "/ 5" : "" },
                  { label: "Total reviews", value: loading || !api.isConfigured ? "—" : totalReviews, suffix: "" },
                  { label: "5-star reviews", value: loading || !api.isConfigured ? "—" : `${fiveStarPercentage}%`, suffix: "" },
                  { label: "Signed-in reviewers", value: loading || !api.isConfigured ? "—" : reviews.filter((review) => review.isVerified).length, suffix: "" },
                ].map((stat) => (
                  <div key={stat.label} className="stat-card rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[0_8px_30px_rgba(73,50,38,.04)]">
                  <p className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--color-text-muted)]">{stat.label}</p>
                  <div className="mt-3 flex items-baseline gap-2">
                    <span className="text-3xl font-black tracking-tight text-[var(--color-text)]">{stat.value}</span>
                    {stat.suffix && <span className="text-xs font-bold text-[var(--color-text-muted)]">{stat.suffix}</span>}
                  </div>
                </div>
              ))}
            </div>
            {!api.isConfigured && <p className="mt-4 text-sm text-[var(--color-text-muted)]">Connect the backend to load rating counts.</p>}

            <div className="mt-4 grid gap-4 lg:grid-cols-[.85fr_1.15fr]">
              <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 sm:p-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-black text-[var(--color-text)]">Rating distribution</h3>
                  <span className="text-xs text-[var(--color-text-muted)]">{api.isConfigured ? totalReviews : "—"} total</span>
                </div>
                <div className="mt-6 space-y-4">
                  {[5, 4, 3, 2, 1].map((rating) => {
                    const count = summary?.distribution[rating as 1 | 2 | 3 | 4 | 5] || 0;
                    const percentage = totalReviews ? Math.round((count / totalReviews) * 100) : 0;
                    return (
                      <button key={rating} type="button" disabled={!api.isConfigured} onClick={() => setStarFilter((current) => current === rating ? "all" : rating)} className="grid w-full grid-cols-[34px_1fr_46px] items-center gap-3 text-left disabled:cursor-not-allowed">
                        <span className="sr-only">Filter reviews by {rating} stars. </span>
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-[var(--color-text-secondary)]">{rating}<Star size={11} className="fill-[var(--color-warning)] text-[var(--color-warning)]" /></span>
                        <span className="h-2.5 overflow-hidden rounded-full bg-[var(--color-surface-soft)]">
                          <span className="block h-full rounded-full rating-bar-fill transition-all" style={{ width: `${percentage}%` }} />
                        </span>
                        <span className="text-right text-xs font-bold text-[var(--color-text-muted)]">{api.isConfigured ? `${count} · ${percentage}%` : "—"}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 sm:p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-black text-[var(--color-text)]">Rating trend</h3>
                    <p className="mt-1 text-xs text-[var(--color-text-muted)]">Monthly average</p>
                  </div>
                  <TrendingUp size={18} className="text-[var(--color-primary)]" />
                </div>
                <div className="mt-4">
                  {api.isConfigured ? <TrendChart reviews={reviews} /> : <p className="flex h-52 items-center justify-center rounded-xl border border-dashed border-[var(--color-border)] px-6 text-center text-sm text-[var(--color-text-muted)]">Connect the backend to display real monthly rating trends.</p>}
                </div>
              </div>
            </div>
          </>
        )}
      </section>

      <section className="mx-auto mt-10 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-5 border-b border-[var(--color-border)] pb-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--color-primary)]">Recent reviews</p>
            <h2 className="mt-2 text-3xl font-black tracking-tight text-[var(--color-text)]">What students say</h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" disabled={!api.isConfigured} onClick={() => { setStarFilter("all"); setVisibleCount(6); }} className={`rounded-full px-4 py-2 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-60 ${starFilter === "all" ? "bg-[var(--review-accent)] text-white" : "border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)]"}`}>All ({api.isConfigured ? reviews.length : "—"})</button>
            {[5, 4, 3, 2, 1].map((rating) => (
              <button key={rating} type="button" disabled={!api.isConfigured} onClick={() => { setStarFilter(rating); setVisibleCount(6); }} className={`inline-flex items-center gap-1 rounded-full px-3 py-2 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-60 ${starFilter === rating ? "bg-[var(--review-accent)] text-white" : "border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)]"}`}>
                {rating}<Star size={11} className={starFilter === rating ? "fill-white" : "fill-[var(--color-warning)] text-[var(--color-warning)]"} />
              </button>
            ))}
            <div className="relative">
              <details className="group">
                <summary className="flex cursor-pointer list-none items-center gap-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] py-2.5 pl-4 pr-3.5 text-xs font-bold text-[var(--color-text)] outline-none transition hover:border-[var(--color-primary)] focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/20">
                  Sort: {sortBy === "highest" ? "Highest rated" : sortBy === "oldest" ? "Oldest" : "Newest"}
                  <ChevronDown size={14} className="text-[var(--color-primary)] transition-transform group-open:rotate-180" />
                </summary>
                <div role="listbox" aria-label="Sort reviews" className="absolute right-0 z-20 mt-2 min-w-52 overflow-hidden rounded-[20px] border border-[var(--color-border)] bg-[var(--color-surface)] p-2 shadow-[0_16px_38px_rgba(73,50,38,.14)]">
                  <p className="px-3 pb-2 pt-1 text-[9px] font-extrabold uppercase tracking-[0.16em] text-[var(--color-text-muted)]">Sort reviews by</p>
                  {([
                    ["newest", "Newest"],
                    ["oldest", "Oldest"],
                    ["highest", "Highest rated"],
                  ] as const).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      role="option"
                      aria-selected={sortBy === value}
                      onClick={(event) => {
                        setSortBy(value);
                        event.currentTarget.closest("details")?.removeAttribute("open");
                      }}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition ${
                        sortBy === value
                          ? "bg-[var(--review-accent-soft)] text-[var(--review-accent)]"
                          : "text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-soft)] hover:text-[var(--color-text)]"
                      }`}
                    >
                      {label}
                      {sortBy === value && <Check size={14} className="text-[var(--review-accent)]" />}
                    </button>
                  ))}
                </div>
              </details>
            </div>
          </div>
        </div>

        <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {loading ? (
            <><ReviewSkeleton /><ReviewSkeleton /><ReviewSkeleton /></>
          ) : loadError ? (
            <div className="col-span-full rounded-2xl border border-[var(--color-border)] p-10 text-center text-sm text-[var(--color-text-muted)]">Reviews are temporarily unavailable.</div>
          ) : !api.isConfigured ? (
            <div className="col-span-full rounded-2xl border border-dashed border-[var(--color-border)] bg-[var(--color-surface)] px-6 py-14 text-center">
              <Quote size={24} className="mx-auto text-[var(--color-primary)]" />
              <h3 className="mt-4 text-lg font-black text-[var(--color-text)]">Live reviews unavailable</h3>
              <p className="mt-2 text-sm text-[var(--color-text-secondary)]">Connect the backend to load student feedback. No sample reviews are shown.</p>
            </div>
          ) : filteredReviews.length === 0 ? (
            <div className="col-span-full rounded-2xl border border-dashed border-[var(--color-border)] bg-[var(--color-surface)] px-6 py-14 text-center">
              <Quote size={24} className="mx-auto text-[var(--color-primary)]" />
              <h3 className="mt-4 text-lg font-black text-[var(--color-text)]">{starFilter === "all" ? "No reviews yet" : "No reviews match this rating"}</h3>
              <p className="mt-2 text-sm text-[var(--color-text-secondary)]">{starFilter === "all" ? "Student feedback will appear here after the first review." : "Try a different star filter."}</p>
            </div>
          ) : (
            filteredReviews.slice(0, visibleCount).map((review) => (
              <article key={review.id} className="review-card flex min-h-[230px] flex-col justify-between rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[0_8px_30px_rgba(73,50,38,.05)]">
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <StarRating value={review.rating} readOnly size={14} />
                    <span className="text-[11px] text-[var(--color-text-muted)]">{review.date}</span>
                  </div>
                  <p className="mt-5 text-sm leading-7 text-[var(--color-text)]">“{review.comment}”</p>
                </div>
                <div className="mt-5 flex items-center gap-3 border-t border-[var(--color-border-soft)] pt-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full avatar-circle text-xs font-black">{review.avatarText || "ST"}</div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="truncate text-sm font-black text-[var(--color-text)]">{review.author}</p>
                      {review.isVerified && <CheckCircle2 size={14} className="shrink-0 text-[var(--color-success)]" aria-label="Verified student" />}
                    </div>
                    <p className="truncate text-xs text-[var(--color-text-secondary)]">{review.course}</p>
                  </div>
                </div>
              </article>
            ))
          )}
        </div>
        {!loading && visibleCount < filteredReviews.length && (
          <div className="mt-7 text-center">
            <button type="button" onClick={() => setVisibleCount((count) => count + 6)} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-5 py-3 text-xs font-bold text-[var(--color-text)]">View more reviews</button>
          </div>
        )}
      </section>
    </div>
  );
}
