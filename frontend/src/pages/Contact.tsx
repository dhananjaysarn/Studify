import ThemedSelect from "../components/ui/ThemedSelect";
import { AlertCircle, CheckCircle2, Mail, Send } from "lucide-react";









import { useState } from "react";
import { api } from "../services/api";

type FormStatus = "idle" | "submitting" | "success" | "error";

export default function Contact() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("General Support");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<FormStatus>("idle");
  const [errorMessage, setErrorMessage] = useState("");

  const categories = [
    {
      title: "General Support",
      desc: "Questions about your account, learning workspace, or study materials.",
      email: "support@studify.app",
    },
    {
      title: "Partnerships & Colleges",
      desc: "Universities, student clubs, and educational institutions interested in Studify.",
      email: "partners@studify.app",
    },
    {
      title: "Feedback & Suggestions",
      desc: "Ideas for new tools, AI mentor prompts, or workflow improvements.",
      email: "feedback@studify.app",
    },
    {
      title: "Technical Issues",
      desc: "Bug reports, accessibility issues, or authentication trouble.",
      email: "bugs@studify.app",
    },
  ];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage("");

    if (!name.trim()) {
      setErrorMessage("Please enter your name.");
      return;
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setErrorMessage("Please enter a valid email address.");
      return;
    }
    if (!message.trim() || message.trim().length < 10) {
      setErrorMessage("Please enter a message of at least 10 characters.");
      return;
    }

    setStatus("submitting");

    try {
      await api.post("/contact/", { name, email, subject, message });
      // Email copy to the owner. The message is already saved, so a mail failure never fails the form.
      if (!["localhost", "127.0.0.1"].includes(window.location.hostname)) {
        void fetch("https://formsubmit.co/ajax/dhananjaysarnaik12@gmail.com", {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ name, email, subject, message, _subject: `Studify contact: ${subject}` }),
        }).catch(() => undefined);
      }
      setStatus("success");
      setName("");
      setEmail("");
      setMessage("");
    } catch {
      setStatus("error");
      setErrorMessage("Could not submit your message right now. Please try reaching out directly via email.");
    }
  }

  return (
    <div className="space-y-16 py-8 md:py-12">
      {/* 1. Header */}
      <section className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--color-primary)] shadow-sm">
            <Mail size={14} />
            Get In Touch
          </div>
          <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-[var(--color-text)] sm:text-5xl">
            We're here to help.
          </h1>
          <p className="mt-4 text-base text-[var(--color-text-secondary)]">
            Have a question, feedback, partnership inquiry, or technical issue? Send us a message and our team will get back to you promptly.
          </p>
        </div>
      </section>

      {/* 2. Contact Grid (Form & Category Cards) */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-[1.2fr_0.8fr]">
          {/* Contact Form */}
          <div className="studify-card solid-panel rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-sm sm:p-8">
            <h2 className="text-xl font-bold text-[var(--color-text)]">
              Send us a message
            </h2>
            <p className="mt-2 text-sm text-[var(--color-text)]">Email: <a className="font-semibold text-[var(--color-primary)] underline" href="mailto:dhananjaysarnaik12@gmail.com">dhananjaysarnaik12@gmail.com</a></p>
            <p className="mt-1 text-xs text-[var(--color-text-secondary)]">
              Fill out the details below and we will follow up with you.
            </p>

            {status === "success" && (
              <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50/80 p-5 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
                <div className="flex items-center gap-2 font-semibold">
                  <CheckCircle2 size={18} />
                  Message Received
                </div>
                <p className="mt-1 text-xs leading-5">
                  Thank you for reaching out! We have received your inquiry and will review it shortly.
                </p>
                <button
                  type="button"
                  onClick={() => setStatus("idle")}
                  className="mt-3 text-xs font-semibold text-emerald-700 underline dark:text-emerald-300"
                >
                  Send another message
                </button>
              </div>
            )}

            {status !== "success" && (
              <form className="mt-6 space-y-4" onSubmit={handleSubmit} noValidate>
                {errorMessage && (
                  <div
                    role="alert"
                    className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300"
                  >
                    <AlertCircle size={15} className="shrink-0" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="mb-1.5 block text-xs font-semibold text-[var(--color-text-secondary)]"
                    >
                      Your Name
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      placeholder="e.g. Alex Johnson"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-soft)] px-3.5 py-2.5 text-sm text-[var(--color-text)] outline-none transition focus:border-[var(--color-primary)] focus:bg-[var(--color-surface)]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="contact-email"
                      className="mb-1.5 block text-xs font-semibold text-[var(--color-text-secondary)]"
                    >
                      Your Email
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      required
                      placeholder="alex@example.edu"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-soft)] px-3.5 py-2.5 text-sm text-[var(--color-text)] outline-none transition focus:border-[var(--color-primary)] focus:bg-[var(--color-surface)]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-subject"
                    className="mb-1.5 block text-xs font-semibold text-[var(--color-text-secondary)]"
                  >
                    Category / Topic
                  </label>
                  <ThemedSelect
                    id="contact-subject"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-soft)] px-3.5 py-2.5 text-sm text-[var(--color-text)] outline-none transition focus:border-[var(--color-primary)] focus:bg-[var(--color-surface)]"
                  >
                    <option value="General Support">General Support</option>
                    <option value="Partnerships">Partnerships & Institutions</option>
                    <option value="Feedback">Product Feedback</option>
                    <option value="Technical Issues">Technical Bug / Issue</option>
                  </ThemedSelect>
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="mb-1.5 block text-xs font-semibold text-[var(--color-text-secondary)]"
                  >
                    Message
                  </label>
                  <textarea
                    id="contact-message"
                    rows={5}
                    required
                    placeholder="Tell us what you need help with..."
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-soft)] px-3.5 py-2.5 text-sm text-[var(--color-text)] outline-none transition focus:border-[var(--color-primary)] focus:bg-[var(--color-surface)]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={status === "submitting"}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--color-primary)] py-3 text-sm font-semibold text-[var(--color-surface)] shadow-sm transition hover:bg-[var(--color-primary-dark)] disabled:opacity-60"
                >
                  {status === "submitting" ? (
                    "Sending message..."
                  ) : (
                    <>
                      Send Message
                      <Send size={15} />
                    </>
                  )}
                </button>

                <p className="text-center text-[11px] text-[var(--color-text-muted)]">
                  Messages are handled safely according to Studify's privacy commitment.
                </p>
              </form>
            )}
          </div>

          {/* Contact Category Cards */}
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-[var(--color-text)]">
              Direct Contact Channels
            </h2>
            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-1">
              {categories.map((cat) => (
                <div
                  key={cat.title}
                  className="studify-card rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5"
                >
                  <h3 className="text-sm font-bold text-[var(--color-text)]">
                    {cat.title}
                  </h3>
                  <p className="mt-1 text-xs text-[var(--color-text-secondary)]">
                    {cat.desc}
                  </p>
                  <div className="mt-3">
                    <span className="font-mono text-xs text-[var(--color-primary)]">
                      {cat.email}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
