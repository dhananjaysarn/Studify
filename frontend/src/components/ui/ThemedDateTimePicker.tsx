import { CalendarDays, ChevronLeft, ChevronRight, Clock3 } from "lucide-react";
import { useEffect, useRef, useState } from "react";

type PickerType = "date" | "time" | "datetime-local";

type Props = {
  type: PickerType;
  value: string;
  onChange: (value: string) => void;
  "aria-label": string;
};

type ClockValue = {
  hour: string;
  minute: string;
  period: "AM" | "PM";
};

const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const pad = (value: number) => String(value).padStart(2, "0");

function localDateValue(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function parseDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return year && month && day ? new Date(year, month - 1, day) : new Date();
}

function timeFromClock(clock: ClockValue) {
  const hour = Number(clock.hour);
  const minute = Number(clock.minute);
  if (!Number.isInteger(hour) || hour < 1 || hour > 12 || !Number.isInteger(minute) || minute < 0 || minute > 59) return null;
  return `${pad((hour % 12) + (clock.period === "PM" ? 12 : 0))}:${pad(minute)}`;
}

function clockFromTime(value: string): ClockValue {
  const [hourPart = "09", minutePart = "00"] = value.split(":");
  const hour24 = Number(hourPart);
  return {
    hour: String(hour24 % 12 || 12),
    minute: pad(Number(minutePart)),
    period: hour24 >= 12 ? "PM" : "AM",
  };
}

function formatDate(value: string) {
  const date = parseDate(value);
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
}

function formatTime(value: string) {
  const clock = clockFromTime(value);
  return `${pad(Number(clock.hour))}:${clock.minute} ${clock.period}`;
}

export default function ThemedDateTimePicker({ type, value, onChange, "aria-label": label }: Props) {
  const [open, setOpen] = useState(false);
  const [alignRight, setAlignRight] = useState(false);
  const [month, setMonth] = useState(() => {
    const datePart = type === "time" ? localDateValue(new Date()) : value.slice(0, 10);
    return parseDate(datePart);
  });
  const [draftDate, setDraftDate] = useState(() => value.slice(0, 10));
  const [clock, setClock] = useState(() => clockFromTime(type === "date" ? "09:00" : value.slice(type === "datetime-local" ? 11 : 0) || "09:00"));
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const selectedDateValue = type === "datetime-local" ? value.slice(0, 10) : type === "date" ? value : "";
  const selectedTimeValue = type === "datetime-local" ? value.slice(11, 16) : type === "time" ? value : "";
  const displayValue = type === "date"
    ? value ? formatDate(value) : "Select date"
    : type === "time"
      ? value ? formatTime(value) : "Select time"
      : value ? `${formatDate(value.slice(0, 10))} · ${formatTime(value.slice(11, 16))}` : "Select date and time";

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const startOpen = () => {
    const datePart = selectedDateValue || localDateValue(new Date());
    const timePart = selectedTimeValue || "09:00";
    const bounds = rootRef.current?.getBoundingClientRect();
    setAlignRight(Boolean(bounds && bounds.left + Math.min(320, window.innerWidth - 32) > window.innerWidth - 16));
    setDraftDate(selectedDateValue);
    setMonth(parseDate(datePart));
    setClock(clockFromTime(timePart));
    setOpen((current) => !current);
  };

  const updateClock = (next: ClockValue) => {
    setClock(next);
    const time = timeFromClock(next);
    if (!time || (type === "datetime-local" && !draftDate)) return;
    onChange(type === "datetime-local" ? `${draftDate}T${time}` : time);
  };

  const chooseDate = (date: Date) => {
    const nextDate = localDateValue(date);
    setDraftDate(nextDate);
    if (type === "date") {
      onChange(nextDate);
      setOpen(false);
      triggerRef.current?.focus();
    } else {
      const time = timeFromClock(clock) ?? selectedTimeValue ?? "09:00";
      onChange(type === "datetime-local" ? `${nextDate}T${time}` : time);
    }
  };

  const firstDay = new Date(month.getFullYear(), month.getMonth(), 1);
  const gridStart = new Date(month.getFullYear(), month.getMonth(), 1 - ((firstDay.getDay() + 6) % 7));
  const calendarDays = Array.from({ length: 42 }, (_, index) => {
    const date = new Date(gridStart);
    date.setDate(gridStart.getDate() + index);
    return date;
  });

  return (
    <div ref={rootRef} className="relative min-w-0">
      <button
        ref={triggerRef}
        type="button"
        aria-label={`${label}: ${displayValue}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={startOpen}
        className="flex min-h-10 w-full min-w-0 items-center justify-between gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-primary-soft)] px-3 py-2 text-left text-sm text-[var(--color-text)] transition-colors hover:border-[var(--color-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
      >
        <span className={`whitespace-nowrap ${value ? "" : "text-[var(--color-text-secondary)]"}`}>{displayValue}</span>
        {type === "date" ? <CalendarDays size={16} aria-hidden="true" /> : <Clock3 size={16} aria-hidden="true" />}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={`Choose ${label.toLowerCase()}`}
          className={`absolute ${alignRight ? "right-0" : "left-0"} solid-panel top-full z-[80] mt-2 w-[min(20rem,calc(100vw-2rem))] rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 text-[var(--color-text)] shadow-xl`}
        >
          {type !== "time" && (
            <section aria-label="Calendar">
              <div className="mb-3 flex items-center justify-between">
                <button type="button" aria-label="Previous month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} className="rounded-lg p-2 hover:bg-[var(--color-primary-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]">
                  <ChevronLeft size={16} aria-hidden="true" />
                </button>
                <p className="text-sm font-semibold">{month.toLocaleDateString(undefined, { month: "long", year: "numeric" })}</p>
                <button type="button" aria-label="Next month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} className="rounded-lg p-2 hover:bg-[var(--color-primary-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]">
                  <ChevronRight size={16} aria-hidden="true" />
                </button>
              </div>
              <div className="grid grid-cols-7 text-center text-xs text-[var(--color-text-secondary)]">
                {weekdays.map((day) => <span key={day} className="py-1">{day}</span>)}
              </div>
              <div className="grid grid-cols-7 gap-1">
                {calendarDays.map((date) => {
                  const dateValue = localDateValue(date);
                  const selected = Boolean(draftDate || selectedDateValue) && dateValue === (draftDate || selectedDateValue);
                  const today = dateValue === localDateValue(new Date());
                  const inMonth = date.getMonth() === month.getMonth();
                  return (
                    <button
                      key={dateValue}
                      type="button"
                      aria-label={date.toLocaleDateString(undefined, { dateStyle: "full" })}
                      aria-pressed={selected}
                      aria-current={today ? "date" : undefined}
                      onClick={() => chooseDate(date)}
                      className={`aspect-square rounded-lg text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] ${selected ? "bg-[var(--color-primary)] font-semibold text-white" : `${today ? "ring-1 ring-[var(--color-primary)]" : ""} ${inMonth ? "hover:bg-[var(--color-primary-soft)]" : "text-[var(--color-text-secondary)] opacity-50 hover:bg-[var(--color-primary-soft)]"}`}`}
                    >
                      {date.getDate()}
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {type !== "date" && (
            <section aria-label="Time" className={type === "datetime-local" ? "mt-4 border-t border-[var(--color-border)] pt-4" : ""}>
              <p className="mb-2 text-sm font-semibold">Time</p>
              <div className="flex items-center justify-center gap-2">
                <label className="text-center text-xs text-[var(--color-text-secondary)]">
                  Hour
                  <input
                    type="number"
                    inputMode="numeric"
                    min="1"
                    max="12"
                    aria-label="Hour"
                    value={clock.hour}
                    onChange={(event) => updateClock({ ...clock, hour: event.target.value })}
                    className="mt-1 block w-16 rounded-lg border border-[var(--color-border)] bg-[var(--color-primary-soft)] px-2 py-2 text-center text-sm text-[var(--color-text)]"
                  />
                </label>
                <span className="mt-4 text-lg" aria-hidden="true">:</span>
                <label className="text-center text-xs text-[var(--color-text-secondary)]">
                  Minute
                  <input
                    type="number"
                    inputMode="numeric"
                    min="0"
                    max="59"
                    aria-label="Minute"
                    value={clock.minute}
                    onChange={(event) => updateClock({ ...clock, minute: event.target.value })}
                    className="mt-1 block w-16 rounded-lg border border-[var(--color-border)] bg-[var(--color-primary-soft)] px-2 py-2 text-center text-sm text-[var(--color-text)]"
                  />
                </label>
                <div className="mt-4 flex overflow-hidden rounded-lg border border-[var(--color-border)]">
                  {(["AM", "PM"] as const).map((period) => (
                    <button key={period} type="button" aria-pressed={clock.period === period} onClick={() => updateClock({ ...clock, period })} className={`px-2 py-2 text-xs ${clock.period === period ? "bg-[var(--color-primary)] text-white" : "bg-[var(--color-primary-soft)] hover:bg-[var(--color-primary)]/20"}`}>
                      {period}
                    </button>
                  ))}
                </div>
              </div>
            </section>
          )}

          {type !== "date" && (
            <div className="mt-4 flex justify-end">
              <button type="button" onClick={() => { setOpen(false); triggerRef.current?.focus(); }} className="rounded-lg bg-[var(--color-primary)] px-3 py-2 text-xs font-semibold text-white hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:ring-offset-2">
                Done
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
