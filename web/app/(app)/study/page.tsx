"use client";

import { useEffect, useRef, useState } from "react";
import { Play, Timer, Plus, AlertTriangle } from "lucide-react";
import type { BossState, Exam } from "@/lib/types";
import { TopBar } from "@/components/rail";
import { cn } from "@/lib/utils";

const SUBJECT_FALLBACK = ["Algorithms", "Data Structures", "Operating Systems", "Databases", "Discrete Math", "Python", "Linear Algebra"];
const DISTRACTIONS = ["phone", "doomscroll", "classmates", "self-doubt", "YouTube spiral", "hunger", "tiredness"];

function daysLeftFor(iso: string): number {
  return Math.ceil((new Date(iso).getTime() - Date.now()) / 86400000);
}

export default function StudyPage() {
  const [state, setState] = useState<BossState | null>(null);
  const [minutes, setMinutes] = useState(25);
  const [left, setLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [subject, setSubject] = useState("");
  const [topic, setTopic] = useState("");
  const [quality, setQuality] = useState(0);
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState("");
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  async function load() {
    const res = await fetch("/api/state", { cache: "no-store" });
    const d = await res.json();
    if (!d.error) {
      setState(d);
      if (!subject) setSubject(d.exams?.[0]?.subject || SUBJECT_FALLBACK[0]);
    }
  }
  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (running) {
      timer.current = setInterval(() => {
        setLeft((s) => {
          if (s <= 1) {
            setRunning(false);
            return 0;
          }
          return s - 1;
        });
      }, 1000);
    }
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [running]);

  async function write(action: string, body: Record<string, unknown>) {
    setBusy(true);
    await fetch("/api/write", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, ...body }),
    });
    await load();
    setBusy(false);
  }

  async function setExamDate(e: Exam, date: string) {
    await write("exam", {
      id: e.id,
      subject: e.subject,
      exam_date: date,
      confidence: e.confidence ?? 1,
      weight: e.weight ?? 3,
      status: "active",
    });
    setFlash(`${e.subject} -> ${date || "cleared"}`);
  }

  function logSession() {
    const done = Math.round(((minutes * 60 - left) / 60) * 10) / 10;
    write("study", {
      subject, topic, minutes: Math.max(done, 1), quality, type: "study",
    });
    setFlash(`logged ${Math.max(done, 1)} min on ${subject}`);
    setLeft(minutes * 60);
    setQuality(0);
  }

  if (!state) return <div className="grid h-full place-items-center text-sm text-white/40">Loading…</div>;

  const exams = state.exams ?? [];
  const study = state.study ?? [];
  const totalMin = study.reduce((s, x) => s + x.minutes, 0);
  const bySubject = study.reduce<Record<string, number>>((acc, x) => {
    acc[x.subject] = (acc[x.subject] ?? 0) + x.minutes;
    return acc;
  }, {});
  const nextExam = exams.find((e) => e.exam_date && new Date(e.exam_date) >= new Date()) ?? null;
  const daysToExam = nextExam?.exam_date
    ? Math.ceil((new Date(nextExam.exam_date).getTime() - Date.now()) / 86400000)
    : null;

  return (
    <>
      <TopBar
        kicker="Exam sprint — the only clock that matters this month"
        title="Study"
        right={
          <div className="chip">
            {nextExam && daysToExam !== null ? `${daysToExam}d to ${nextExam.subject}` : "no exam date set"}
          </div>
        }
      />
      <div className="flex-1 space-y-5 overflow-y-auto p-6">
        {!exams.length ? (
          <div className="panel p-5">
            <div className="kicker mb-1 text-signal-red">No exams recorded</div>
            <p className="text-[13px] text-white/55">
              Set your subjects and dates on{" "}
              <a href="/profile" className="text-gold underline">Profile</a> — the board needs the
              deadline to triage your week properly.
            </p>
          </div>
        ) : null}

        {/* focus timer */}
        <div className="panel p-5">
          <div className="kicker mb-3">Deep-work block — phone in another room</div>
          <div className="flex flex-wrap items-end gap-4">
            <div>
              <div className="text-[10px] uppercase tracking-wider text-white/30">Remaining</div>
              <div className="font-display text-5xl font-semibold tabular-nums text-gold">
                {String(Math.floor(left / 60)).padStart(2, "0")}:{String(left % 60).padStart(2, "0")}
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <select
                value={minutes}
                onChange={(e) => {
                  setMinutes(Number(e.target.value));
                  setLeft(Number(e.target.value) * 60);
                }}
                className="field w-40"
              >
                {[15, 25, 45, 60, 90].map((m) => (
                  <option key={m} value={m}>{m} min</option>
                ))}
              </select>
              <div className="flex gap-2">
                <button
                  onClick={() => setRunning((r) => !r)}
                  className={cn("btn-gold", running && "opacity-70")}
                  disabled={!subject}
                >
                  <Play className="h-3.5 w-3.5" /> {running ? "Pause" : "Start"}
                </button>
                <button onClick={logSession} className="btn-ghost" disabled={busy}>
                  <Timer className="h-3.5 w-3.5" /> Log block
                </button>
              </div>
            </div>
            <div className="flex-1 min-w-[220px]">
              <div className="text-[10px] uppercase tracking-wider text-white/30">Subject</div>
              <select value={subject} onChange={(e) => setSubject(e.target.value)} className="field">
                {(exams.map((e) => e.subject).concat(SUBJECT_FALLBACK).filter((v, i, a) => a.indexOf(v) === i)).map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <input
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="topic (e.g. binary search trees)"
                className="field mt-2"
              />
              <div className="mt-2 flex items-center gap-2 text-[11px] text-white/35">
                Retrieval questions right (honest, it is the only anti-gaming metric):
                <input
                  type="number"
                  min={0}
                  value={quality}
                  onChange={(e) => setQuality(Number(e.target.value))}
                  className="field w-20 py-1"
                />
              </div>
            </div>
          </div>
          {flash ? <div className="mt-3 text-[12px] text-gold-soft">{flash}</div> : null}
        </div>

        {/* distraction logger - the attack surface */}
        <div className="panel p-5">
          <div className="kicker mb-3">Distraction log — count it, do not hide it</div>
          <p className="mb-3 text-[13px] text-white/55">
            Every distraction gets a minute count. The board uses this total against you: logged
            distraction minutes are blocks you chose over the gap in your numbers.
          </p>
          <div className="flex flex-wrap gap-2">
            {DISTRACTIONS.map((d) => (
              <button
                key={d}
                onClick={() => write("distraction", { source: d, minutes: 5, context: "logged from study screen" })}
                className="rounded-full border border-white/10 px-3 py-1.5 text-xs text-white/60 transition hover:border-signal-red/50 hover:text-signal-red"
                disabled={busy}
              >
                +5 {d}
              </button>
            ))}
            <button
              onClick={() => write("distraction", { source: "unlabelled", minutes: 15, context: "spiral" })}
              className="rounded-full border border-signal-red/40 bg-signal-red/10 px-3 py-1.5 text-xs text-signal-red"
              disabled={busy}
            >
              +15 spiral
            </button>
          </div>
        </div>

        {/* numbers */}
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="panel p-5">
            <div className="kicker mb-3">Study by subject (last 14 days)</div>
            {Object.keys(bySubject).length ? (
              <div className="space-y-2">
                {Object.entries(bySubject).sort((a, b) => b[1] - a[1]).map(([s, m]) => (
                  <div key={s} className="flex items-center gap-3">
                    <span className="w-32 shrink-0 truncate text-[13px] text-white/70">{s}</span>
                    <div className="h-2 flex-1 rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-gold/60"
                        style={{ width: `${Math.min(100, (m / Math.max(...Object.values(bySubject))) * 100)}%` }}
                      />
                    </div>
                    <span className="w-16 text-right font-mono text-[12px] text-white/50">
                      {(m / 60).toFixed(1)}h
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-xs text-white/35">No sessions logged yet.</div>
            )}
            <div className="gold-rule my-4" />
            <div className="flex justify-between text-[13px]">
              <span className="text-white/50">Total logged</span>
              <span className="font-display text-lg text-gold">{(totalMin / 60).toFixed(1)}h</span>
            </div>
          </div>

          <div className="panel p-5">
            <div className="kicker mb-3">Exam board</div>
            <div className="space-y-2">
              {exams.map((e) => (
                <div key={e.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/8 bg-white/[.02] px-3 py-2.5">
                  <div className="min-w-0">
                    <div className="text-[13px] text-white/80">{e.subject}</div>
                    <div className="font-mono text-[10px] text-white/30">
                      {e.exam_date || "no date"} · confidence {e.confidence}/5
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="date"
                      value={e.exam_date || ""}
                      onChange={(ev) => setExamDate(e, ev.target.value)}
                      className="field !w-[150px] !py-1 !text-[12px]"
                      title="Set this unit's exam date"
                    />
                    {daysToExam !== null && e.exam_date ? (
                      <span className={cn(
                        "shrink-0 rounded-full px-2.5 py-1 text-[11px]",
                        daysLeftFor(e.exam_date) < 0 ? "bg-white/10 text-white/40"
                          : daysLeftFor(e.exam_date) < 4 ? "bg-signal-red/15 text-signal-red"
                            : "bg-gold/15 text-gold",
                      )}>
                        {daysLeftFor(e.exam_date) < 0 ? "past" : `${daysLeftFor(e.exam_date)}d`}
                      </span>
                    ) : null}
                  </div>
                </div>
              ))}
              {!exams.length ? <div className="text-xs text-white/35">No subjects.</div> : null}
            </div>
            <div className="mt-3 flex items-start gap-2 rounded-xl border border-white/8 bg-white/[.02] p-3 text-[12px] leading-relaxed text-white/45">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-gold/70" />
              <span>
                Set the date on every unit above — the countdown and the morning gate both run off it.
                Past papers beat new material. Inside 5 days of an exam, DRILL will tell you to stop
                learning and start retrieving.
              </span>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
