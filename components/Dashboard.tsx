import { countStatus, departmentsOf, isDue, STATUS, TASKS, type Issue, type Machine, type Status } from "@/lib/machine";

const KINDS: Status[] = ["done", "sign", "none"];
const pct = (a: number, b: number) => (b ? (a / b) * 100 : 0);
const Fill = ({ kind, width }: { kind: Status; width: number }) => <i className={`c-${kind}`} style={{ width: `${width}%` }} />;

function Tally({ title, values }: { title: string; values: string[] }) {
  const UNKNOWN = "ไม่ระบุ";
  const count = new Map<string, number>();
  for (const v of values) count.set(v || UNKNOWN, (count.get(v || UNKNOWN) ?? 0) + 1);
  const rows = [...count].sort((a, b) => Number(a[0] === UNKNOWN) - Number(b[0] === UNKNOWN) || b[1] - a[1]);
  const max = Math.max(...count.values());
  return (
    <section className="card">
      <h2>{title}</h2>
      {rows.map(([name, n]) => (
        <div className="bar" key={name}>
          <span>{name}</span>
          <span className="trk"><Fill kind="done" width={pct(n, max)} /></span>
          <b>{n}</b>
        </div>
      ))}
    </section>
  );
}

export default function Dashboard({ machines, issues, onStatus, onDepartment, onIssues }: {
  machines: Machine[];
  issues: Issue[];
  onStatus: (s: Status) => void;
  onDepartment: (d: string) => void;
  onIssues: () => void;
}) {
  const due = machines.filter(isDue);
  const total = Object.fromEntries(KINDS.map((k) => [k, countStatus(due, k)])) as Record<Status, number>;
  const depts = departmentsOf(due)
    .map((name) => {
      const list = due.filter((m) => m.department === name);
      return { name, all: list.length, done: countStatus(list, "done"), sign: countStatus(list, "sign"), none: countStatus(list, "none") };
    })
    .sort((a, b) => b.all - b.done - (a.all - a.done) || b.all - a.all);

  return (
    <div className="dash">
      <section className="card">
        <h2>ความคืบหน้าแต่ละฝ่าย</h2>
        <div className="key">
          {KINDS.map((k) => <span key={k}><i className={`c-${k}`} />{STATUS[k]}</span>)}
        </div>
        {depts.map((d) => (
          <button className="bar" key={d.name} onClick={() => onDepartment(d.name)}
            data-tip={`เสร็จ ${d.done} · รอลายเซ็น ${d.sign} · ยังไม่ทำ ${d.none}`}
            aria-label={`${d.name} เสร็จ ${d.done} รอลายเซ็น ${d.sign} ยังไม่ทำ ${d.none} จาก ${d.all} เครื่อง`}>
            <span>{d.name}</span>
            <span className="trk">
              {d.done > 0 && <Fill kind="done" width={pct(d.done, d.all)} />}
              {d.sign > 0 && <Fill kind="sign" width={pct(d.sign, d.all)} />}
            </span>
            <b>{d.done}<small> / {d.all}</small></b>
          </button>
        ))}
      </section>
      <div>
        <section className="card">
          <h2>สถานะ PM ทั้งหมด</h2>
          <div className="seg">
            {KINDS.filter((k) => total[k]).map((k) => <i key={k} className={`c-${k}`} style={{ flex: total[k] }} />)}
          </div>
          {KINDS.map((k) => (
            <button className="ln" key={k} onClick={() => onStatus(k)}>
              <i className={`c-${k}`} />{STATUS[k]}<b>{total[k]}</b><small>{Math.round(pct(total[k], due.length))}%</small>
            </button>
          ))}
        </section>
        <section className="card">
          <h2>งานที่ทำแล้ว</h2>
          {TASKS.map(([key, name]) => {
            const n = due.filter((m) => m[key]).length;
            return (
              <div className="bar" key={key}>
                <span>{name}</span>
                <span className="trk"><Fill kind="done" width={pct(n, due.length)} /></span>
                <b>{n}<small> / {due.length}</small></b>
              </div>
            );
          })}
        </section>
        <section className="card">
          <h2>ต้องแก้ไข</h2>
          {issues.map((i) => <button className="ln" key={i.title} onClick={onIssues}>{i.title}<b>{i.items.length}</b></button>)}
          {!issues.length && <span className="tag">ไม่มี</span>}
        </section>
        <Tally title="ประเภทเครื่อง" values={machines.map((m) => m.machine_type)} />
        <Tally title="ยี่ห้อ" values={machines.map((m) => m.brand)} />
      </div>
    </div>
  );
}
