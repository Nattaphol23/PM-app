import { NextResponse } from "next/server";
import { addMachine, listMachines } from "@/lib/db";
import { BadInput, failure, readInput } from "@/lib/input";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json(await listMachines());
  } catch (e) {
    return failure(e);
  }
}

export async function POST(req: Request) {
  try {
    const input = await readInput(req);
    if (!input.code) throw new BadInput("กรุณาใส่รหัสเครื่อง");
    return NextResponse.json(await addMachine(input), { status: 201 });
  } catch (e) {
    return failure(e);
  }
}
