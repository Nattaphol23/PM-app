"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { downloadCsv } from "@/lib/csv";
import {
  countStatus, departmentsOf, isDue, issuesOf, matches, nextCode, NO_DEPT, STATUS, statusOf, TASKS,
  type Machine, type MachineInput, type Status, type Task,
} from "@/lib/machine";
import Dashboard from "./Dashboard";
import Group, { usePhone } from "./Group";
import Icon, { type IconName } from "./Icon";
import MachineForm from "./MachineForm";
import MachineRow, { StatusTag, TaskTicks } from "./MachineRow";
import Mascot from "./Mascot";

type View = "dash" | "pm" | "lib" | "fix";
type Undo = () => Promise<unknown>;
const NAV: [View & IconName, string][] = [["dash", "แดชบอร์ด"], ["pm", "งาน PM"], ["lib", "เครื่องทั้งหมด"], ["fix", "ต้องแก้ไข"]];
const TABS: Status[] = ["none", "sign", "done"];
const REFRESH_MS = 15_000;

async function api<T>(method: string, path = "", body?: MachineInput): Promise<T> {
  const res = await fetch("/api/machines" + path, {
    method,
    headers: body && { "content-type": "application/json" },
    body: body && JSON.stringify(body),
  }).catch(() => null);
  if (!res) throw new Error("เชื่อมต่อไม่ได้ กรุณาตรวจอินเทอร์เน็ต");
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error ?? "บันทึกไม่ได้ กรุณาลองใหม่");
  return data;
}
const messageOf = (e: unknown) => (e instanceof Error ? e.message : "เกิดข้อผิดพลาด กรุณาลองใหม่");

export default function PmApp({ initial }: { initial: Machine[] }) {
  const [machines, setMachines] = useState(initial);
  const [view, setView] = useState<View>("dash");
  const [tab, setTab] = useState<Status>("none");
  const [deptChoice, setDept] = useState("");
  const [query, setQuery] = useState("");
  const [form, setForm] = useState<{ machine: Machine | null; editing: boolean } | null>(null);
  const [toast, setToast] = useState<{ text: string; undo?: Undo } | null>(null);
  const [opened, setOpened] = useState("");
  const phone = usePhone();
  const [greeting, setGreeting] = useState("สวัสดี");
  const main = useRef<HTMLElement>(null);
  const tabs = useRef<HTMLDivElement>(null);
  const menu = useRef<HTMLDetailsElement>(null);
  /** Bumped by every write, so a refresh that started earlier can't bring old data back. */
  const writes = useRef({ count: 0, open: 0 });

  const refresh = useCallback(async () => {
    const { count, open } = writes.current;
    if (open || document.hidden) return;
    const list = await api<Machine[]>("GET").catch(() => null);
    if (list && writes.current.count === count) setMachines(list);
  }, []);

  useEffect(() => {
    const h = new Date().getHours();
    setGreeting("สวัสดีตอน" + (h < 12 ? "เช้า" : h < 16 ? "บ่าย" : "เย็น"));
    const timer = setInterval(refresh, REFRESH_MS);
    document.addEventListener("visibilitychange", refresh);
    const closeMenu = (e: MouseEvent) => {
      if (menu.current && !menu.current.contains(e.target as Node)) menu.current.open = false;
    };
    document.addEventListener("click", closeMenu);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
      document.removeEventListener("click", closeMenu);
    };
  }, [refresh]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 7000);
    return () => clearTimeout(t);
  }, [toast]);

  async function write<T>(work: () => Promise<T>) {
    writes.current.count++;
    writes.current.open++;
    try {
      return await work();
    } finally {
      writes.current.count++;
      writes.current.open--;
    }
  }
  const put = (m: Machine) =>
    setMachines((list) => (list.some((x) => x.id === m.id) ? list.map((x) => (x.id === m.id ? m : x)) : [...list, m].sort((a, b) => a.code.localeCompare(b.code))));
  const drop = (id: string) => setMachines((list) => list.filter((x) => x.id !== id));
  const patch = (id: string, input: MachineInput) => write(async () => put(await api<Machine>("PATCH", `/${id}`, input)));

  async function tick(m: Machine, task: Task) {
    const next = { ...m, [task]: !m[task] };
    const name = TASKS.find(([k]) => k === task)![1];
    const set = (value: boolean) => setMachines((list) => list.map((x) => (x.id === m.id ? { ...x, [task]: value } : x)));
    set(next[task]);
    try {
      await write(() => api("PATCH", `/${m.id}`, { [task]: next[task] }));
      const moved = statusOf(next) !== statusOf(m);
      setToast({
        text: moved ? `${m.code} ย้ายไป “${STATUS[statusOf(next)]}” แล้ว` : `${next[task] ? "บันทึก" : "ยกเลิก"}${name} ${m.code} แล้ว`,
        undo: () => patch(m.id, { [task]: m[task] }),
      });
    } catch (e) {
      set(m[task]);
      setToast({ text: messageOf(e) });
    }
  }

  async function saveForm(changes: MachineInput) {
    const before = form?.machine;
    try {
      if (before) {
        await patch(before.id, changes);
        const old = Object.fromEntries(Object.keys(changes).map((k) => [k, before[k as keyof Machine]])) as MachineInput;
        setToast({ text: `บันทึก ${changes.code ?? before.code} แล้ว`, undo: () => patch(before.id, old) });
      } else {
        const added = await write(() => api<Machine>("POST", "", changes));
        put(added);
        setToast({ text: `เพิ่ม ${added.code} แล้ว`, undo: () => write(() => api("DELETE", `/${added.id}`)).then(() => drop(added.id)) });
      }
      return null;
    } catch (e) {
      return messageOf(e);
    }
  }

  async function remove(m: Machine) {
    setForm(null);
    try {
      await write(() => api("DELETE", `/${m.id}`));
      drop(m.id);
      setToast({ text: `ลบ ${m.code} แล้ว`, undo: () => write(async () => put(await api<Machine>("PUT", `/${m.id}`))) });
    } catch (e) {
      setToast({ text: messageOf(e) });
    }
  }

  async function runUndo(undo: Undo) {
    setToast(null);
    await undo().catch((e) => setToast({ text: messageOf(e) }));
  }

  function go(v: View, options: { tab?: Status; dept?: string } = {}) {
    setView(v);
    setQuery("");
    if (options.tab) setTab(options.tab);
    if (options.dept !== undefined) setDept(options.dept);
    else if (v === "dash") setDept("");
    main.current?.scrollTo({ top: 0 });
  }
  function openDepartment(d: string) {
    const list = machines.filter((m) => m.department === d);
    go("pm", { dept: d, tab: TABS.find((s) => countStatus(list, s)) ?? "none" });
  }
  function continuePm() {
    setView("pm");
    setTab("none");
    setQuery("");
    const smooth = !matchMedia("(prefers-reduced-motion:reduce)").matches;
    requestAnimationFrame(() => tabs.current?.scrollIntoView({ behavior: smooth ? "smooth" : "auto" }));
  }

  const depts = departmentsOf(machines);
  const dept = depts.includes(deptChoice) ? deptChoice : "";
  const base = dept ? machines.filter((m) => m.department === dept) : machines;
  const due = base.filter(isDue);
  const done = countStatus(due, "done");
  const issues = issuesOf(machines);
  const broken = new Set(issues.flatMap((i) => i.items.map((x) => x.machine.id))).size;
  const q = query.trim().toLowerCase();
  const found = q ? base.filter((m) => matches(m, q)) : base;

  const hero = {
    pm: { title: "PM เสร็จแล้ว", big: done, small: `/${due.length}`, text: due.length > done ? `เหลืออีก ${due.length - done} เครื่อง` : "ครบทุกเครื่องแล้ว" },
    lib: { title: "เครื่องทั้งหมด", big: base.length, small: "", text: `ต้องทำ PM ${due.length} เครื่อง` },
    fix: { title: "ข้อมูลที่ต้องแก้ไข", big: broken, small: "", text: "แตะ “แก้ไข” เพื่อใส่ข้อมูลที่ถูกต้อง" },
  }[view === "dash" ? "pm" : view];

  /** On a phone, long lists fold and one group is open at a time. */
  const folding = (title: string, fold: boolean) =>
    fold ? { open: opened === title, onToggle: () => setOpened(opened === title ? "" : title) } : {};
  const groups = (list: Machine[], right: (m: Machine) => React.ReactNode) =>
    departmentsOf(list).map((d) => {
      const rows = list.filter((m) => m.department === d);
      return (
        <Group key={d} title={d} count={rows.length} {...folding(d, phone && !q && !dept)}>
          {rows.map((m) => <MachineRow key={m.id} machine={m} onOpen={() => setForm({ machine: m, editing: false })}>{right(m)}</MachineRow>)}
        </Group>
      );
    });
  const ticks = (m: Machine) => <TaskTicks machine={m} onTick={tick} />;

  function content() {
    if (view === "dash")
      return <Dashboard machines={machines} issues={issues} onDepartment={openDepartment} onIssues={() => go("fix")} onStatus={(s) => go("pm", { tab: s })} />;
    if (view === "fix")
      return issues.length ? issues.map((i) => (
        <Group key={i.title} title={i.title} count={i.items.length} hint={i.hint} {...folding(i.title, phone)}>
            {i.items.map(({ machine: m, detail }) => {
              const open = () => setForm({ machine: m, editing: true });
              return (
                <MachineRow key={m.id + detail} machine={m} place={detail || m.location} onOpen={open}>
                  <button className="act" aria-label={`แก้ไข ${m.code}`} onClick={open}>แก้ไข</button>
                </MachineRow>
              );
            })}
        </Group>
      )) : <div className="empty">ไม่มีข้อมูลที่ต้องแก้ไข</div>;
    if (view === "lib" || q)
      return (
        <>
          <p className="foot">{q && "พบ "}{found.length} เครื่อง</p>
          {found.length ? groups(found, view === "pm" ? ticks : (m) => <StatusTag machine={m} />)
            : <div className="empty">ไม่พบเครื่องที่ค้นหา ลองพิมพ์คำอื่นหรือเลือกทุกฝ่าย</div>}
        </>
      );
    const list = due.filter((m) => statusOf(m) === tab);
    return list.length ? groups(list, ticks) : <div className="empty">ไม่มีเครื่องในรายการนี้</div>;
  }

  return (
    <>
      <aside>
        <div className="brand">PM Computer</div>
        <nav>
          {NAV.map(([v, name]) => (
            <button key={v} className={view === v ? "on" : ""} aria-current={view === v ? "page" : undefined} onClick={() => go(v)}>
              <Icon name={v} />{name}{v === "fix" && broken > 0 && <small>{broken}</small>}
            </button>
          ))}
        </nav>
      </aside>
      <main id="main" ref={main}>
        <div className={`in v-${view}`}>
          <div className="side">
            <header>
              <div className="hi"><h1>{greeting}</h1><span>PM Computer</span></div>
              <button className="chip" aria-label={`ต้องแก้ไข ${broken} เครื่อง`} onClick={() => go("fix")}><i>!</i>{broken}</button>
              <details className="more" ref={menu}>
                <summary className="chip" aria-label="ตัวเลือกอื่น">
                  <svg viewBox="0 0 24 24" aria-hidden><circle cx="12" cy="12" r="9.5" /><path d="M7.8 12h.01M12 12h.01M16.2 12h.01" strokeWidth="2.4" /></svg>
                </summary>
                <div onClick={() => { if (menu.current) menu.current.open = false; }}>
                  <button onClick={() => { downloadCsv(machines); setToast({ text: `ดาวน์โหลด ${machines.length} เครื่องแล้ว` }); }}>ดาวน์โหลดเป็น CSV</button>
                  <button onClick={() => setTimeout(() => window.print())}>พิมพ์หน้านี้</button>
                </div>
              </details>
            </header>
            <Mascot />
            <section className="hero">
              <h2>{hero.title}{dept && view !== "fix" && ` · ${dept}`}</h2>
              <div className="num">{hero.big}<small>{hero.small}</small></div>
              <p>{hero.text}</p>
              {view !== "fix" && (
                <div className="two">
                  <button onClick={() => setForm({ machine: null, editing: true })}>เพิ่มเครื่อง</button>
                  {view !== "lib" && <button onClick={continuePm}>ทำ PM ต่อ</button>}
                </div>
              )}
            </section>
            {(view === "pm" || view === "lib") && (
              <div className="find">
                <label>
                  <svg viewBox="0 0 24 24" aria-hidden><path d="M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13M15.3 15.3 20 20" /></svg>
                  <input type="search" value={query} onChange={(e) => setQuery(e.target.value)}
                    placeholder="ค้นหาชื่อ รหัสพนักงาน รหัสเครื่อง" aria-label="ค้นหาชื่อ รหัสพนักงาน รหัสเครื่อง" />
                </label>
                <select value={dept} onChange={(e) => setDept(e.target.value)} aria-label="เลือกฝ่าย">
                  <option value="">ทุกฝ่าย</option>
                  {depts.map((d) => <option key={d}>{d}</option>)}
                </select>
              </div>
            )}
          </div>
          <div>
            {view === "pm" && !q && (
              <div className="tabs" ref={tabs}>
                {TABS.map((s) => (
                  <button key={s} className={tab === s ? "on" : ""} aria-pressed={tab === s} onClick={() => setTab(s)}>
                    {STATUS[s]} <b>{countStatus(due, s)}</b>
                  </button>
                ))}
              </div>
            )}
            <div id="list">{content()}</div>
          </div>
        </div>
      </main>
      {form && (
        <MachineForm key={form.machine?.id ?? "new"} machine={form.machine} editing={form.editing}
          start={{ code: nextCode(machines), department: dept || NO_DEPT, machine_type: "Laptop", use_status: "In use" }}
          onClose={() => setForm(null)} onSave={saveForm} onDelete={() => form.machine && remove(form.machine)} />
      )}
      <div id="toast" role="status" hidden={!toast}>
        <span>{toast?.text}</span>
        {toast?.undo && <button onClick={() => runUndo(toast.undo!)}>เลิกทำ</button>}
      </div>
    </>
  );
}
