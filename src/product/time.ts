/** Times are saved in UTC and shown in the workspace's own zone. A report uses the zone of the plant, whoever reads it. */
const names: Record<string, string> = { "America/New_York": "Eastern time", "America/Chicago": "Central time", "America/Denver": "Mountain time", "America/Phoenix": "Arizona time", "America/Los_Angeles": "Pacific time", "America/Anchorage": "Alaska time", "Pacific/Honolulu": "Hawaii time" };
/** "Eastern time", or the name of the zone as it is. */
export const zoneWords = (zone: string) => names[zone] ?? (zone === "UTC" ? "UTC" : `${zone.split("/").at(-1)!.replaceAll("_", " ")} time`);

const made = new Map<string, Intl.DateTimeFormat>();
/** A saved time as people there read it: day "2027-01-14", time "20:00:05". */
export function local(zone: string, moment: string): { day: string; time: string } {
  let f = made.get(zone);
  if (!f) made.set(zone, (f = new Intl.DateTimeFormat("en-US", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" })));
  const p = Object.fromEntries(f.formatToParts(new Date(moment)).map((x) => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}:${p.second}` };
}
export const dayIn = (zone: string, moment: string) => local(zone, moment).day;
/** "2027-01-14 20:00" */
export const stamp = (zone: string, moment: string) => { const { day, time } = local(zone, moment); return `${day} ${time.slice(0, 5)}`; };
