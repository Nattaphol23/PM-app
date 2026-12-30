export type Machine = {
  id: string;
  code: string;
  emp_code: string;
  user_name: string;
  job_title: string;
  department: string;
  location: string;
  service_date: string | null;
  use_status: string;
  machine_type: string;
  brand: string;
  monitor: string;
  ups: string;
  dust_done: boolean;
  software_done: boolean;
  signed: boolean;
  note: string;
};
export type MachineInput = Partial<Omit<Machine, "id">>;
export type Task = "dust_done" | "software_done" | "signed";
export type Status = "none" | "sign" | "done" | "na";

export const NO_DEPT = "ไม่ระบุฝ่าย";
const MOVED = "โอนย้าย";
const MISSING = "ยังไม่เจอ";
const RESIGNED = "ลาออก";
const SPECIAL = [MOVED, RESIGNED, MISSING, "น้องฝึกงาน", NO_DEPT];

export const TASKS: [Task, string][] = [
  ["dust_done", "เป่าฝุ่น"],
  ["software_done", "ลงโปรแกรม"],
  ["signed", "ลายเซ็น"],
];
export const STATUS: Record<Status, string> = {
  none: "ยังไม่ทำ",
  sign: "รอลายเซ็น",
  done: "เสร็จแล้ว",
  na: "ไม่ต้องทำ PM",
};

/** Machines that count toward PM: they have a user and are neither moved away nor missing. */
export const isDue = (m: Machine) => !!m.user_name && m.department !== MOVED && m.department !== MISSING;

/** Done means all three tasks are ticked. */
export function statusOf(m: Machine): Status {
  if (!isDue(m)) return "na";
  if (!m.dust_done || !m.software_done) return "none";
  return m.signed ? "done" : "sign";
}

export const countStatus = (list: Machine[], s: Status) => list.filter((m) => statusOf(m) === s).length;

/** Departments in Thai order, with the special groups last. */
export function departmentsOf(list: Machine[]) {
  const all = new Set(list.map((m) => m.department));
  return [
    ...[...all].filter((d) => !SPECIAL.includes(d)).sort((a, b) => a.localeCompare(b, "th")),
    ...SPECIAL.filter((d) => all.has(d)),
  ];
}

export const deviceOf = (m: Machine) => [m.brand, m.machine_type].filter(Boolean).join(" ");

const MONTHS = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
export function thaiDate(iso: string | null) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y + 543}`;
}

export function matches(m: Machine, q: string) {
  const text = [m.code, m.emp_code, m.user_name, m.job_title, m.department, m.monitor, m.ups, m.location, m.brand];
  return text.join(" ").toLowerCase().includes(q);
}

/** Next free four-digit code; longer hand-typed codes don't move the sequence. */
export function nextCode(list: Machine[]) {
  const used = list.map((m) => Number(/^EMPC-(\d{4})$/.exec(m.code)?.[1] ?? 0));
  return "EMPC-" + String(Math.max(0, ...used) + 1).padStart(4, "0");
}

export type Issue = { title: string; hint: string; items: { machine: Machine; detail: string }[] };

export function issuesOf(list: Machine[]): Issue[] {
  const plain = (f: (m: Machine) => boolean) => list.filter(f).map((machine) => ({ machine, detail: "" }));
  const byTag = new Map<string, Machine[]>();
  for (const m of list)
    for (const tag of new Set(`${m.monitor} ${m.ups}`.match(/EM[A-Z]+-\w+/g) ?? []))
      byTag.set(tag, [...(byTag.get(tag) ?? []), m]);
  return [
    { title: "ยังไม่เจอเครื่อง", hint: "ตามหาเครื่อง แล้วแก้ฝ่ายให้ถูกต้อง", items: plain((m) => m.department === MISSING) },
    {
      title: "ผู้ใช้ลาออกแล้ว",
      hint: "เปลี่ยนชื่อผู้ใช้เป็นคนที่รับเครื่องต่อ",
      items: plain((m) => /ลาออก|ลาดออก/.test(m.note) || m.department === RESIGNED),
    },
    {
      title: "รหัสจอหรือ UPS ซ้ำกัน",
      hint: "ดูรหัสที่ติดบนอุปกรณ์จริง แล้วแก้ให้ตรง",
      items: [...byTag].filter(([, a]) => a.length > 1).flatMap(([detail, a]) => a.map((machine) => ({ machine, detail }))),
    },
    { title: "UPS รอตรวจสอบ", hint: "ใส่รหัส UPS ให้ครบ", items: plain((m) => /รอตรวจสอบ/.test(m.monitor + m.ups)) },
    {
      title: "ยังไม่มีชื่อผู้ใช้",
      hint: "ใส่ชื่อผู้ใช้ หรือลบออกถ้าไม่มีเครื่องนี้",
      items: plain((m) => !m.user_name && m.department !== MISSING && m.department !== MOVED),
    },
  ].filter((i) => i.items.length);
}
