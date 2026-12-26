import { useEffect, useState } from "react";
import { adminSupabase } from "../../lib/supabase";

const pad = (n: number) => String(n).padStart(2, "0");
const toKey = (y: number, m: number, d: number) =>
  `${y}-${pad(m + 1)}-${pad(d)}`;
const todayKey = () =>
  new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
const monthName = (y: number, m: number) =>
  new Date(y, m, 1).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });

export function DailyCount({ refresh }: { refresh: unknown }) {
  const today = todayKey();
  const [date, setDate] = useState(today);
  const [open, setOpen] = useState(false);
  const [view, setView] = useState(() => {
    const [y, m] = today.split("-").map(Number);
    return { y, m: m - 1 };
  });
  const [count, setCount] = useState<{ new: number; repeat: number } | null>(
    null,
  );
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setCount(null);
    setFailed(false);
    void adminSupabase
      .rpc("admin_daily_count", { p_date: date })
      .then(({ data, error }) => {
        if (!active) return;
        if (error) setFailed(true);
        else setCount(data as { new: number; repeat: number });
      });
    return () => {
      active = false;
    };
  }, [date, refresh]);

  const { y, m } = view;
  const blanks = new Date(y, m, 1).getDay();
  const days = new Date(y, m + 1, 0).getDate();
  const move = (step: number) => {
    const d = new Date(y, m + step, 1);
    setView({ y: d.getFullYear(), m: d.getMonth() });
  };
  const label = new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
      <h2 className="font-display text-base font-bold">
        Date-wise registrations
      </h2>
      <p className="mb-3 text-xs text-slate-500">
        Pick a date to see its count
      </p>

      <div className="relative">
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          className="flex w-full items-center justify-between rounded-lg px-4 py-2.5 text-sm font-semibold ring-1 ring-slate-300"
        >
          <span>{label}</span>
          <span>{open ? "▲" : "▼"}</span>
        </button>

        {open && (
          <div className="absolute inset-x-0 top-12 z-10 rounded-xl bg-white p-3 shadow-xl ring-1 ring-slate-200">
            <div className="mb-2 flex justify-between text-sm font-semibold">
              <button
                type="button"
                className="px-3"
                aria-label="Previous month"
                onClick={() => move(-1)}
              >
                ‹
              </button>
              <span>{monthName(y, m)}</span>
              <button
                type="button"
                className="px-3"
                aria-label="Next month"
                onClick={() => move(1)}
              >
                ›
              </button>
            </div>
            <div className="grid grid-cols-7 gap-1 text-center text-xs">
              {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((d) => (
                <span key={d} className="py-1 font-semibold text-slate-400">
                  {d}
                </span>
              ))}
              {Array.from({ length: blanks }, (_, i) => (
                <span key={`b${i}`} />
              ))}
              {Array.from({ length: days }, (_, i) => i + 1).map((d) => {
                const key = toKey(y, m, d);
                const future = key > today;
                return (
                  <button
                    key={key}
                    type="button"
                    disabled={future}
                    onClick={() => {
                      setDate(key);
                      setOpen(false);
                    }}
                    className={`h-8 rounded-lg ${
                      key === date
                        ? "bg-brand-600 font-bold text-white"
                        : future
                          ? "text-slate-300"
                          : "hover:bg-slate-100"
                    }`}
                  >
                    {d}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <div className="mt-4 rounded-xl bg-slate-50 p-5">
        {failed ? (
          <p className="text-sm text-red-600">Could not load the count.</p>
        ) : (
          <>
            <p className="text-xs text-slate-500">Total registrations</p>
            <p className="font-display text-4xl font-extrabold">
              {count ? count.new + count.repeat : "…"}
            </p>
            <p className="mt-3 text-xs text-slate-500">
              New: <b>{count?.new ?? "…"}</b>
            </p>
            <p className="text-xs text-slate-500">
              Repeat customers: <b>{count?.repeat ?? "…"}</b>
            </p>
          </>
        )}
      </div>
    </section>
  );
}
