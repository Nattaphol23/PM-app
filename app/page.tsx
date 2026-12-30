import PmApp from "@/components/PmApp";
import { listMachines } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function Page() {
  return <PmApp initial={await listMachines()} />;
}
