import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Machine, MachineInput } from "./machine";

const COLUMNS =
  "id,code,emp_code,user_name,job_title,department,location,service_date,use_status,machine_type,brand,monitor,ups,dust_done,software_done,signed,note";

function table() {
  const { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, PM_APP_KEY } = process.env;
  if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY || !PM_APP_KEY) throw new Error("Missing Supabase settings in .env.local");
  return createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { "x-pm-key": PM_APP_KEY } },
  }).from("pm_machines");
}

export async function listMachines(): Promise<Machine[]> {
  const { data, error } = await table().select(COLUMNS).is("deleted_at", null).order("code").returns<Machine[]>();
  if (error) throw error;
  return data;
}

export async function addMachine(input: MachineInput) {
  const { data, error } = await table().insert(input).select(COLUMNS).single<Machine>();
  if (error) throw error;
  return data;
}

/** Returns null when the machine no longer exists. */
export async function editMachine(id: string, input: MachineInput) {
  const { data, error } = await table().update(input).eq("id", id).is("deleted_at", null).select(COLUMNS).maybeSingle<Machine>();
  if (error) throw error;
  return data;
}

/** Hides or brings back a machine; rows are never erased. */
export async function setDeleted(id: string, deleted: boolean) {
  const { data, error } = await table()
    .update({ deleted_at: deleted ? new Date().toISOString() : null })
    .eq("id", id)
    .select(COLUMNS)
    .maybeSingle<Machine>();
  if (error) throw error;
  return data;
}
