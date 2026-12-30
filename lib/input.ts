import { NextResponse } from "next/server";
import { NO_DEPT, type MachineInput } from "./machine";

const TEXT: Record<string, number> = {
  code: 40, emp_code: 40, user_name: 200, job_title: 200, department: 120, location: 200, brand: 100, monitor: 200, ups: 200, note: 2000,
};
const CHOICE: Record<string, string[]> = { use_status: ["", "In use", "Standby"], machine_type: ["", "Laptop", "PC"] };
const FLAG = ["dust_done", "software_done", "signed"];

export class BadInput extends Error {}

/** Keeps only known fields with valid values; anything else is refused or ignored. */
export async function readInput(req: Request): Promise<MachineInput> {
  const body: unknown = await req.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new BadInput("ข้อมูลไม่ถูกต้อง");
  const out: Record<string, string | boolean | null> = {};
  for (const [k, v] of Object.entries(body)) {
    if (k in TEXT) {
      if (typeof v !== "string") throw new BadInput("ข้อมูลไม่ถูกต้อง");
      const text = k === "note" ? v.trim() : v.replace(/\s+/g, " ").trim();
      if (text.length > TEXT[k]) throw new BadInput(`ข้อความยาวเกิน ${TEXT[k]} ตัวอักษร`);
      if (k === "code" && !text) throw new BadInput("กรุณาใส่รหัสเครื่อง");
      out[k] = k === "department" ? text || NO_DEPT : text;
    } else if (k in CHOICE) {
      if (typeof v !== "string" || !CHOICE[k].includes(v)) throw new BadInput("ข้อมูลไม่ถูกต้อง");
      out[k] = v;
    } else if (FLAG.includes(k)) {
      if (typeof v !== "boolean") throw new BadInput("ข้อมูลไม่ถูกต้อง");
      out[k] = v;
    } else if (k === "service_date") {
      if (v !== null && (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(v))))
        throw new BadInput("วันที่ไม่ถูกต้อง");
      out[k] = v;
    }
  }
  if (!Object.keys(out).length) throw new BadInput("ไม่มีข้อมูลให้บันทึก");
  return out as MachineInput;
}

export function failure(e: unknown) {
  if (e instanceof BadInput) return NextResponse.json({ error: e.message }, { status: 400 });
  if ((e as { code?: string })?.code === "23505")
    return NextResponse.json({ error: "มีรหัสเครื่องนี้อยู่แล้ว กรุณาใช้รหัสอื่น" }, { status: 409 });
  console.error(e);
  return NextResponse.json({ error: "เชื่อมต่อฐานข้อมูลไม่ได้ กรุณาลองใหม่" }, { status: 500 });
}
export const missing = () => NextResponse.json({ error: "ไม่พบเครื่องนี้ อาจถูกลบไปแล้ว" }, { status: 404 });
export const isId = (s: string) => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(s);
