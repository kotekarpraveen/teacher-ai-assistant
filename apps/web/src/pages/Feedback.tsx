import { useEffect, useState, type FormEvent } from "react";
import { getFeedback, submitFeedback, type FeedbackCategory, type TeacherFeedback } from "../api/feedback.api";

const categories: FeedbackCategory[] = [
  "Usability",
  "Content quality",
  "Curriculum accuracy",
  "Language",
  "Other",
];

export default function Feedback() {
  const [rating, setRating] = useState(5);
  const [category, setCategory] = useState<FeedbackCategory>("Usability");
  const [comment, setComment] = useState("");
  const [history, setHistory] = useState<TeacherFeedback[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    let active = true;
    getFeedback()
      .then((items) => { if (active) setHistory(items); })
      .catch(() => { if (active) setError("We couldn’t load your previous feedback. You can still send new feedback."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess(false);
    setSubmitting(true);
    try {
      const created = await submitFeedback({ rating, category, comment: comment.trim() });
      setHistory((items) => [created, ...items].slice(0, 10));
      setComment("");
      setRating(5);
      setCategory("Usability");
      setSuccess(true);
    } catch (err) {
      const responseError = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      setError(responseError || "Feedback could not be submitted. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-12" data-testid="feedback-page">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#315F49]">Help us improve</p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-[var(--app-text)] sm:text-3xl">Your feedback matters</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">Tell us what is working well and what would make Teacher AI Assistant more useful in your classroom.</p>
      </header>

      <form onSubmit={handleSubmit} className="space-y-5 rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-5 shadow-sm sm:p-7">
        <fieldset>
          <legend className="text-sm font-semibold text-[var(--app-text)]">How would you rate your experience?</legend>
          <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label="Experience rating">
            {[1, 2, 3, 4, 5].map((value) => (
              <button key={value} type="button" role="radio" aria-checked={rating === value} aria-label={`${value} out of 5 stars`} onClick={() => setRating(value)} className={`flex min-h-12 min-w-12 items-center justify-center rounded-xl border text-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#71977B] ${rating >= value ? "border-[#71977B] bg-[#DCE9DD] text-[#244C3B]" : "border-[var(--app-border)] text-slate-400 hover:bg-slate-50"}`}>
                ★
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs text-slate-500">{rating} out of 5</p>
        </fieldset>

        <div>
          <label htmlFor="feedback-category" className="mb-1.5 block text-sm font-semibold text-[var(--app-text)]">What is your feedback about?</label>
          <select id="feedback-category" value={category} onChange={(event) => setCategory(event.target.value as FeedbackCategory)} className="min-h-11 w-full rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-3 text-sm text-[var(--app-text)] focus:outline-none focus:ring-2 focus:ring-[#71977B]">
            {categories.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </div>

        <div>
          <label htmlFor="feedback-comment" className="mb-1.5 block text-sm font-semibold text-[var(--app-text)]">Tell us more</label>
          <textarea id="feedback-comment" required minLength={10} maxLength={2000} rows={5} value={comment} onChange={(event) => setComment(event.target.value)} placeholder="What did you try? What worked well, or what should we improve?" className="w-full rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-3.5 py-3 text-sm text-[var(--app-text)] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#71977B]" />
          <p className="mt-1 text-right text-xs text-slate-400">{comment.length}/2000</p>
        </div>

        {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
        {success && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">Thank you. Your feedback has been submitted.</p>}

        <button type="submit" disabled={submitting || comment.trim().length < 10} className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-[#244C3B] px-5 text-sm font-semibold text-white transition hover:bg-[#1D3E30] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto">
          {submitting ? "Submitting…" : "Send feedback"}
        </button>
      </form>

      <section className="space-y-3" aria-labelledby="feedback-history-heading">
        <div>
          <h2 id="feedback-history-heading" className="text-lg font-semibold text-[var(--app-text)]">Your recent feedback</h2>
          <p className="text-xs text-slate-500">Only your latest 10 submissions are shown here.</p>
        </div>
        {loading ? <p className="text-sm text-slate-500">Loading feedback…</p> : history.length === 0 ? <p className="rounded-xl border border-dashed border-[var(--app-border)] p-5 text-sm text-slate-500">Your submitted feedback will appear here.</p> : (
          <ul className="space-y-3">
            {history.map((item) => (
              <li key={item.id} className="rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[var(--app-text)]">{item.category}</span>
                  <span className="text-xs text-slate-500">{new Date(item.createdAt).toLocaleDateString()}</span>
                </div>
                <p className="mt-1 text-sm text-[#315F49]" aria-label={`${item.rating} out of 5 stars`}>{"★".repeat(item.rating)}{"☆".repeat(5 - item.rating)}</p>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">{item.comment}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
