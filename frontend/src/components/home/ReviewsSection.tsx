import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import StarRating from "../public/StarRating";
import type { ReviewItem } from "../../services/reviewsService";

export default function ReviewsSection({ featuredReviews }: { featuredReviews: ReviewItem[] }) {
  return (
  <section hidden={featuredReviews.length === 0} className="home-testimonials mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
    <div className="home-section-intro flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--color-primary)]">
          Student Endorsements
        </p>
        <h2 className="mt-2 text-3xl font-bold tracking-tight text-[var(--color-text)]">
          Loved by students striving for excellence.
        </h2>
      </div>
      <Link
        to="/reviews"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--color-primary)] hover:underline"
      >
        Read student reviews <ArrowRight size={15} />
      </Link>
    </div>

    <div className="mt-8 grid gap-6 md:grid-cols-3">
      {featuredReviews.map((rev) => (
        <div
          key={rev.id}
          className="home-feature-item flex flex-col justify-between border-t border-white/30 py-6"
        >
          <div>
            <StarRating value={rev.rating} readOnly size={16} />
            <p className="mt-4 text-sm leading-6 text-[var(--color-text)]">
              "{rev.comment}"
            </p>
          </div>

          <div className="mt-6 flex items-center gap-3 border-t border-[var(--color-border-soft)] pt-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--color-primary-soft)] text-xs font-bold text-[var(--color-primary)]">
              {rev.avatarText}
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-[var(--color-text)]">
                {rev.author}
              </p>
              <p className="truncate text-[11px] text-[var(--color-text-secondary)]">
                {rev.course}
              </p>
            </div>
          </div>
        </div>
      ))}
    </div>
  </section>
  );
}
