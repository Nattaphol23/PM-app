import { deviceOf, STATUS, statusOf, TASKS, thaiDate, type Machine, type Task } from "@/lib/machine";
import Icon from "./Icon";

export function StatusTag({ machine }: { machine: Machine }) {
  const s = statusOf(machine);
  return <span className={`tag ${s === "done" ? "done" : ""}`}>{STATUS[s]}</span>;
}

export function TaskTicks({ machine, onTick }: { machine: Machine; onTick: (m: Machine, t: Task) => void }) {
  if (statusOf(machine) === "na") return <StatusTag machine={machine} />;
  return (
    <div className="two2">
      {TASKS.map(([key, name]) => (
        <button key={key} className={`tk ${machine[key] ? "y" : ""}`} aria-pressed={machine[key]}
          aria-label={`${name} ${machine.code}`} onClick={() => onTick(machine, key)}>
          <i><Icon name="ok" /></i>{name}
        </button>
      ))}
    </div>
  );
}

export default function MachineRow({ machine: m, place = m.location, onOpen, children }: {
  machine: Machine;
  place?: string;
  onOpen: () => void;
  children: React.ReactNode;
}) {
  const pc = m.machine_type === "PC", laptop = m.machine_type === "Laptop";
  return (
    <div className="row">
      <button className="open" onClick={onOpen}>
        <span className={`ico ${pc ? "PC" : laptop ? "" : "x"}`}><Icon name={pc ? "lib" : laptop ? "lap" : "box"} /></span>
        <span>
          <strong>{m.user_name || "ยังไม่มีผู้ใช้"}</strong>
          <small>{[m.emp_code && `พนักงาน ${m.emp_code}`, m.code, place].filter(Boolean).join(" · ")}</small>
        </span>
        <span className="ex">{m.job_title}</span>
        <span className="ex">{deviceOf(m)}</span>
        <span className="ex">{thaiDate(m.service_date)}</span>
      </button>
      {children}
    </div>
  );
}
