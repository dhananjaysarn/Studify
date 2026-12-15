/** First thing a keyboard or screen-reader user reaches: jumps past the navigation to the page content. */
export default function SkipLink() {
  return (
    <a
      href="#main-content"
      onClick={(e) => { e.preventDefault(); const main = document.getElementById("main-content"); main?.focus(); main?.scrollIntoView(); }}
      className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[200] focus:rounded-lg focus:bg-[var(--color-primary)] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold"
    >
      Skip to main content
    </a>
  );
}
