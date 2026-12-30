import type { Machine } from "./machine";

const HEAD: [keyof Machine, string][] = [
  ["code", "ชื่อเครื่อง"], ["monitor", "ชื่อจอ"], ["ups", "UPS"], ["emp_code", "รหัสพนักงาน"], ["user_name", "User"],
  ["job_title", "ตำแหน่ง"], ["location", "Locations"], ["service_date", "วันที่"], ["use_status", "In use/Standby"],
  ["brand", "รุ่น"], ["machine_type", "Laptop/PC"], ["dust_done", "เป่าฝุ่น"], ["software_done", "ลงโปรแกรม"],
  ["signed", "ลายเซ็น"], ["note", "Remark"], ["department", "ฝ่ายงาน"],
];

function cell(v: string | boolean | null) {
  let s = v === true ? "✓" : v || "";
  // Anyone with the link can type here: stop Excel from running text that starts like a formula.
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return `"${s.replace(/"/g, '""')}"`;
}

export function downloadCsv(machines: Machine[]) {
  const lines = [HEAD.map(([, h]) => cell(h)), ...machines.map((m) => HEAD.map(([k]) => cell(m[k])))];
  const url = URL.createObjectURL(new Blob(["\ufeff" + lines.map((l) => l.join(",")).join("\r\n")], { type: "text/csv" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "pm-computer.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
