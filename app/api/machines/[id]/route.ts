import { NextResponse } from "next/server";
import { editMachine, setDeleted } from "@/lib/db";
import { failure, isId, missing, readInput } from "@/lib/input";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    if (!isId(id)) return missing();
    const row = await editMachine(id, await readInput(req));
    return row ? NextResponse.json(row) : missing();
  } catch (e) {
    return failure(e);
  }
}

export async function DELETE(_: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    return isId(id) && (await setDeleted(id, true)) ? NextResponse.json({ ok: true }) : missing();
  } catch (e) {
    return failure(e);
  }
}

/** Brings a deleted machine back (undo). */
export async function PUT(_: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    const row = isId(id) ? await setDeleted(id, false) : null;
    return row ? NextResponse.json(row) : missing();
  } catch (e) {
    return failure(e);
  }
}
