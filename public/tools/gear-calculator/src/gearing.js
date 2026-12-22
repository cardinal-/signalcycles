// Pure gearing math. No DOM access, so it can be tested and reused by other tools.

const MM_PER_INCH = 25.4;
const MM_PER_MILE = 1609344;
const MM_PER_KM = 1e6;

/** Gear inches for a chainring/cog pair. `circ` is tire circumference in mm. */
export function gearInches(circ, ring, cog) {
  return (circ / Math.PI / MM_PER_INCH) * (ring / cog);
}

/** Road speed for a chainring/cog pair at a given cadence (rpm). `unit` is 'mph' or 'km/h'. */
export function speed(circ, ring, cog, cadence, unit) {
  return (circ * (ring / cog) * cadence * 60) / (unit === 'mph' ? MM_PER_MILE : MM_PER_KM);
}

/** Total range as a percentage: highest gear divided by lowest gear. */
export function totalRange(circ, rings, cogs) {
  const gears = rings.flatMap((r) => cogs.map((c) => gearInches(circ, r, c)));
  return Math.round((Math.max(...gears) / Math.min(...gears)) * 100);
}

/** Derailleur capacity needed, in teeth: chainring spread plus cog spread. */
export function derailleurCapacity(rings, cogs) {
  return Math.max(...rings) - Math.min(...rings) + (Math.max(...cogs) - Math.min(...cogs));
}

/** Percentage jump from one cog to the next smaller cog (cogs sorted large to small). */
export function stepPercent(largerCog, smallerCog) {
  return Math.round((largerCog / smallerCog - 1) * 100);
}

/** Common wheel sizes with their ISO bead seat diameter (BSD) in mm. */
export const WHEEL_SIZES = [
  { id: '16', label: '16"', bsd: 305 },
  { id: '18', label: '18"', bsd: 355 },
  { id: '20', label: '20"', bsd: 406 },
  { id: '24', label: '24"', bsd: 507 },
  { id: '26', label: '26"', bsd: 559 },
  { id: '650b', label: '650B/27.5"', bsd: 584 },
  { id: '700c', label: '700c/29"', bsd: 622 },
  { id: '27', label: '27"', bsd: 630 },
  { id: '32', label: '32"', bsd: 686 },
];

export const TIRE_WIDTH_MIN = 20; // mm
export const TIRE_WIDTH_MAX = 127; // mm, 5 inches

/**
 * Estimated rolling circumference in mm for a wheel with the given bead seat diameter and tire width.
 *
 * Tire height is estimated from width: narrow tires are a little shorter than they are wide
 * (1.12 * width - 4), wide tires are about as tall as they are wide. The narrow-tire line is fitted to
 * common 700c measurements (25-622 = 2105 mm through 50-622 = 2281 mm). This is an estimate: real
 * circumference varies with tire model, pressure and load, so the calculator lets you override it.
 */
export function wheelCircumference(bsd, widthMm) {
  const height = Math.min(widthMm, 1.12 * widthMm - 4);
  return Math.round(Math.PI * (bsd + 2 * height));
}
