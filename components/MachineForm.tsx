"use client";
import { useEffect, useRef, useState } from "react";
import { deviceOf, NO_DEPT, TASKS, thaiDate, type Machine, type MachineInput } from "@/lib/machine";

type Values = Omit<Machine, "id">;

export default function MachineForm({ machine, start, editing, onClose, onSave, onDelete }: {
  /** null when adding */
  machine: Machine | null;
  start: Partial<Values>;
  editing: boolean;
  onClose: () => void;
  /** resolves to an error message, or null when saved */
  onSave: (changes: MachineInput) => Promise<string | null>;
  onDelete: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const v: Partial<Values> = machine ?? start;

  useEffect(() => {
    const d = dialog.current;
    if (d && !d.open) d.showModal();
  }, []);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (saving) return;
    const data = new FormData(e.currentTarget);
    const text = (k: string) => String(data.get(k) ?? "").trim();
    const next: Values = {
      code: text("code"), emp_code: text("emp_code"), user_name: text("user_name"), job_title: text("job_title"),
      department: text("department") || NO_DEPT, location: text("location"), service_date: text("service_date") || null,
      use_status: text("use_status"), machine_type: text("machine_type"), brand: text("brand"), monitor: text("monitor"),
      ups: text("ups"), note: text("note"),
      dust_done: data.has("dust_done"), software_done: data.has("software_done"), signed: data.has("signed"),
    };
    // Send only what changed, so two people editing one machine don't overwrite each other's fields.
    const changes = machine
      ? Object.fromEntries(Object.entries(next).filter(([k, x]) => x !== machine[k as keyof Values]))
      : next;
    if (!Object.keys(changes).length) return dialog.current?.close();
    setSaving(true);
    const message = await onSave(changes);
    setSaving(false);
    if (message) {
      setError(message);
      dialog.current?.scrollTo({ top: 0 });
    } else dialog.current?.close();
  }

  const input = (k: keyof Values, label: string, placeholder = "", type = "text") => (
    <label>
      <span>{label}</span>
      <input name={k} type={type} autoComplete="off" placeholder={placeholder} maxLength={type === "text" ? 200 : undefined}
        defaultValue={k === "department" && v[k] === NO_DEPT ? "" : String(v[k] ?? "")} />
    </label>
  );
  const select = (k: keyof Values, label: string, options: string[]) => (
    <label>
      <span>{label}</span>
      <select name={k} defaultValue={String(v[k] ?? "")}>
        {options.map((o) => <option key={o} value={o}>{o || "ไม่ระบุ"}</option>)}
      </select>
    </label>
  );
  const info: [string, string][] = machine
    ? [
        ["รหัสพนักงาน", machine.emp_code || "ยังไม่ได้ใส่"], ["ฝ่าย", machine.department], ["สถานที่", machine.location],
        ["เครื่อง", deviceOf(machine)], ["จอ", machine.monitor], ["UPS", machine.ups],
        ["วันที่", thaiDate(machine.service_date)], ["หมายเหตุ", machine.note],
      ]
    : [];

  return (
    <dialog ref={dialog} onClose={onClose} aria-label={machine ? machine.code : "เพิ่มเครื่อง"}>
      <form onSubmit={submit}>
        <div className="top">
          <button type="button" className="nb" onClick={() => dialog.current?.close()}>ยกเลิก</button>
          <strong>{machine ? machine.code : "เพิ่มเครื่อง"}</strong>
          <button className="nb p" disabled={saving}>{saving ? "กำลังบันทึก" : "บันทึก"}</button>
        </div>
        <div className="body">
          {machine && <div className="who"><b>{machine.user_name || "ยังไม่มีผู้ใช้"}</b><span>{machine.job_title}</span></div>}
          <p className="err" role="alert">{error}</p>
          {machine && (
            <>
              <div className="set">
                {TASKS.map(([k, name]) => (
                  <label key={k}><span>{name}</span><input className="sw" type="checkbox" role="switch" name={k} defaultChecked={machine[k]} /></label>
                ))}
              </div>
              <div className="set info">
                {info.filter(([, x]) => x).map(([k, x]) => <div key={k}><span>{k}</span><em>{x}</em></div>)}
              </div>
            </>
          )}
          <details open={editing || !machine}>
            <summary>แก้ไขข้อมูลเครื่อง</summary>
            <div className="set">
              {input("emp_code", "รหัสพนักงาน", "พิมพ์รหัสพนักงาน")}
              {input("user_name", "ผู้ใช้", "ชื่อผู้ใช้")}
              {input("job_title", "ตำแหน่ง", "ไม่ระบุ")}
              {input("department", "ฝ่าย", "พิมพ์ชื่อฝ่าย")}
              {input("location", "สถานที่", "ไม่ระบุ")}
            </div>
            <div className="set">
              {input("code", "รหัสเครื่อง", "EMPC-0000")}
              {select("machine_type", "ประเภท", ["", "Laptop", "PC"])}
              {input("brand", "ยี่ห้อ", "ไม่ระบุ")}
              {input("monitor", "รหัสจอ", "ไม่มี")}
              {input("ups", "รหัส UPS", "ไม่มี")}
            </div>
            <div className="set">
              {input("service_date", "วันที่", "", "date")}
              {select("use_status", "การใช้งาน", ["", "In use", "Standby"])}
              <label><textarea name="note" rows={3} maxLength={2000} placeholder="หมายเหตุ" aria-label="หมายเหตุ" defaultValue={v.note ?? ""} /></label>
            </div>
            {machine && <div className="set"><button type="button" className="del" onClick={onDelete}>ลบเครื่องนี้</button></div>}
          </details>
        </div>
      </form>
    </dialog>
  );
}
