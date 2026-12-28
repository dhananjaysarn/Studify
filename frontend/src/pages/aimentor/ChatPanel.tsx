import { FileQuestion, GraduationCap, Layers, Loader2, Save, Send, Sparkles } from "lucide-react";
import AnswerStyle from "../../components/AnswerStyle";
import Card from "../../components/Card";
import { Button } from "../../components/ui";
import { useAppContext } from "../../context/AppContext";
import { useAcademicData } from "../../hooks/useAcademicData";
import { prompts } from "./useAIMentorPage";
import { type AIMentorPage } from "./useAIMentorPage";

export default function ChatPanel({ pg }: { pg: AIMentorPage }) {
  const { aiMessages, student, message, setMessage, typing, bottomRef, send, handleAction } = pg;
  const { skills } = useAppContext();
  const { exams, subjects } = useAcademicData();
  const exam = exams.filter((e) => e.date && new Date(e.date).getTime() > Date.now() - 864e5).sort((a, b) => a.date.localeCompare(b.date))[0];
  const gap = [...skills].filter((s) => s.progress < s.target).sort((a, b) => a.progress - b.progress)[0];
  const mine = [
    exam && `Help me prepare for my ${exam.subject} exam on ${exam.date.slice(0, 10)}`,
    subjects[0] && `Give me important questions for ${subjects[0].name}`,
    gap && `How can I improve my ${gap.name} skill from ${gap.progress}%?`,
    student.targetRole && `What should I learn this week to become a ${student.targetRole}?`,
  ].filter(Boolean) as string[];
  const suggestions = mine.length ? mine : prompts;
  return (
    <Card className="flex h-[680px] flex-col overflow-hidden">
      <div className="border-b border-indigo-100 bg-gradient-to-r from-indigo-50/70 via-white to-violet-50/60 px-5 py-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-indigo-700">
            <Sparkles size={16} />
            <span className="text-sm font-semibold">Live AI Tutor Session</span>
          </div>
          <button
            type="button"
            disabled={aiMessages.length === 0}
            onClick={() => { if (window.confirm("Clear this chat?")) pg.clearAiConversation(); }}
            className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--color-danger)] disabled:opacity-40"
          >
            🗑 Clear chat
          </button>
        </div>
      </div>

      {/* Message Feed */}
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
        {aiMessages.length === 0 ? (
          <div className="my-auto max-w-xl py-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--color-primary-soft)] text-indigo-600">
              <Sparkles size={24} />
            </div>
            <h2 className="mt-4 text-xl font-semibold text-[var(--color-text)]">What do you want to learn today?</h2>
            <p className="mt-1.5 text-sm text-[var(--color-text-secondary)]">I can solve your doubts with analogies, generate revision notes, create quizzes, or prepare you for exams.</p>
            <div className="mt-5 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">Try these questions</p>
              {suggestions.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => send(p)}
                  className="flex w-full items-center justify-between rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3 text-left text-xs font-medium text-[var(--color-text-secondary)] transition hover:border-indigo-300 hover:bg-[var(--color-primary-soft)]/50 hover:text-indigo-900"
                >
                  <span>{p}</span>
                  <span className="text-indigo-500">Ask →</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          aiMessages.map((item) => {
            const isUser = item.role === "student";
            const structured = item.structured;

            return (
              <div key={item.id} className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-2xl rounded-2xl p-4 text-sm leading-6 shadow-sm ${
                    isUser ? "bg-[var(--color-primary)] text-white" : "border border-[var(--color-border)]/80 bg-[var(--color-surface)] text-[var(--color-text)]"
                  }`}
                >
                  {/* Message Header */}
                  <div className="mb-2 flex items-center justify-between gap-4 border-b border-black/5 pb-1.5 text-[11px] opacity-70">
                    <span className="font-semibold">{isUser ? student.name : "Studify AI Tutor"}</span>
                    <span>{item.createdAt}</span>
                  </div>

                  {/* Text Body */}
                  <div className="whitespace-pre-wrap">{item.content.split("**").map((part, i) => (i % 2 === 1 ? <strong key={i}>{part}</strong> : part))}</div>

                  {!isUser && !structured && (
                    <button type="button" onClick={() => handleAction("Save as Note", undefined, item.content)} className="mt-3 inline-flex items-center gap-1 rounded-lg border border-[var(--color-border)] px-2.5 py-1 text-xs font-medium">
                      <Save size={13} /> Save as Note
                    </button>
                  )}

                  {/* Structured Callout Blocks for AI responses */}
                  {!isUser && structured && (
                    <div className="mt-4 space-y-3 pt-2">
                      {structured.example && (
                        <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-3 text-xs text-emerald-900">
                          <p className="font-bold text-emerald-800">💡 Concrete Example</p>
                          <p className="mt-1 leading-5">{structured.example}</p>
                        </div>
                      )}

                      {structured.examAnswer && (
                        <div className="rounded-xl border border-amber-100 bg-amber-50/60 p-3 text-xs text-amber-900">
                          <p className="font-bold text-amber-800">📝 Exam-Oriented Model Answer</p>
                          <p className="mt-1 leading-5">{structured.examAnswer}</p>
                        </div>
                      )}

                      {/* Related Concepts Chips */}
                      {structured.relatedConcepts && structured.relatedConcepts.length > 0 && (
                        <div className="pt-1">
                          <p className="text-[10px] font-semibold text-[var(--color-text-muted)] uppercase tracking-wider">Related Concepts</p>
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {structured.relatedConcepts.map((concept) => (
                              <button
                                key={concept}
                                type="button"
                                onClick={() => send(`Explain ${concept}`)}
                                className="rounded-md border border-[var(--color-border)] bg-slate-50 px-2 py-0.5 text-[11px] text-indigo-600 hover:bg-[var(--color-primary-soft)]"
                              >
                                {concept}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Action Buttons */}
                      <div className="flex flex-wrap gap-2 border-t border-[var(--color-border-soft)] pt-3">
                        <button
                          type="button"
                          onClick={() => handleAction("Save as Note", structured, item.content)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1 text-xs font-medium text-[var(--color-text-secondary)] shadow-xs hover:bg-slate-50 hover:text-indigo-600"
                        >
                          <Save size={13} /> Save as Note
                        </button>
                        {structured.quizQuestions && structured.quizQuestions.length > 0 && (
                          <button
                            type="button"
                            onClick={() => handleAction("Generate Quiz", structured)}
                            className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-[var(--color-primary-soft)]/80 px-2.5 py-1 text-xs font-medium text-indigo-700 hover:bg-[var(--color-primary-soft)]"
                          >
                            <FileQuestion size={13} /> Take Generated Quiz
                          </button>
                        )}
                        {structured.flashcards && structured.flashcards.length > 0 && (
                          <button
                            type="button"
                            onClick={() => handleAction("Generate Flashcards", structured)}
                            className="inline-flex items-center gap-1 rounded-lg border border-violet-200 bg-violet-50/80 px-2.5 py-1 text-xs font-medium text-violet-700 hover:bg-violet-100"
                          >
                            <Layers size={13} /> Practice Flashcards
                          </button>
                        )}
                        {structured.studyPlan && structured.studyPlan.length > 0 && (
                          <button
                            type="button"
                            onClick={() => handleAction("Add to Study Plan", structured)}
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50/80 px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-100"
                          >
                            <GraduationCap size={13} /> View Study Plan
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}

        {typing && (
          <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-4 py-3 text-xs text-[var(--color-text-secondary)]">
            <Loader2 size={16} className="animate-spin text-indigo-600" />
            <span>AI Tutor is formulating structured explanation...</span>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="shrink-0 border-t border-[var(--color-border-soft)] px-4 py-3"><AnswerStyle /></div>

      {/* Chat Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
        className="flex shrink-0 gap-2 border-t border-[var(--color-border-soft)] bg-[var(--color-surface)] p-4"
      >
        <input
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Ask any doubt, topic explanation, or revision question..."
          aria-label="Message AI Tutor"
          className="min-w-0 flex-1 rounded-xl border border-[var(--color-border)] px-4 py-2.5 text-sm outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
        />
        <Button type="submit" aria-label="Send message" disabled={!message.trim()}>
          <Send size={16} />
        </Button>
      </form>
    </Card>
  );
}
