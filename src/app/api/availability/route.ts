import { addDays, openDays, openTimes, studioNow } from "@/server/booking";
import { q } from "@/server/db";
import { Fail, failure, reply } from "@/server/http";
/** ?service=&barber=&day= gives times. Without a day it gives the next 28 days with how many openings each has. */
export async function GET(req: Request) {
  try {
    const p = new URL(req.url).searchParams;
    const [s] = await q<{ minutes: number }>("select minutes from services where id=$1 and active", [p.get("service") ?? ""]);
    if (!s) throw new Fail("Pick a service first.", 404);
    const barber = p.get("barber") && p.get("barber") !== "any" ? p.get("barber")! : undefined, day = p.get("day");
    if (day) {
      const by = await openTimes(day, s.minutes, barber);
      return reply({ times: [...new Set(Object.values(by).flat())].sort((a, b) => a - b) });
    }
    const today = studioNow().day, week = Math.min(1, Math.max(0, Number(p.get("page")) || 0));
    return reply({ today, days: await openDays(addDays(today, week * 28), 28, s.minutes, barber) });
  } catch (e) { return failure(e); }
}
