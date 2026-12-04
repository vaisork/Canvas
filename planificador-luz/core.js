export function horizontalFov(focalMm, sensorWidthMm) {
  if (!(focalMm > 0) || !(sensorWidthMm > 0)) throw new RangeError('Focal y sensor deben ser positivos');
  return 2 * Math.atan(sensorWidthMm / (2 * focalMm));
}

export function isLensCompatible(lens, sensor) {
  return Boolean(lens) && (!lens.apsOnly || sensor !== 'full-frame');
}

export function calculateWatts(items, inventory) {
  return items.reduce((sum, item) => {
    const id = item.type === 'camera' ? item.body : item.type === 'trigger' ? 'x3c' : item.type === 'light' ? item.gear : null;
    const gear = inventory.gear.find(entry => entry.id === id);
    const camera = inventory.cameras.find(entry => entry.id === id);
    return sum + ((gear?.watts ?? camera?.watts) || 0);
  }, 0);
}

export function inverseSquareStops(distance1, distance2) {
  if (!(distance1 > 0) || !(distance2 > 0)) throw new RangeError('Las distancias deben ser positivas');
  return 2 * Math.log2(distance1 / distance2);
}

const THIRD_STOPS = [1, 1.122462, 1.259921, 1.414214, 1.587401, 1.781797, 2];
export function roundThirdStop(value) {
  if (!(value > 0)) throw new RangeError('La exposición debe ser positiva');
  const octave = Math.floor(Math.log2(value));
  const normalized = value / 2 ** octave;
  const step = THIRD_STOPS.reduce((best, n, i) => Math.abs(n - normalized) < Math.abs(THIRD_STOPS[best] - normalized) ? i : best, 0);
  return Number((2 ** octave * THIRD_STOPS[step]).toFixed(1));
}

export function flashFNumber({ guideNumber, power = 1, distance, iso = 100, lossStops = 0 }) {
  if (!(guideNumber > 0) || !(distance > 0) || !(power > 0) || !(iso > 0)) throw new RangeError('Datos fotométricos fuera de rango');
  return roundThirdStop(guideNumber * Math.sqrt(power) / distance * Math.sqrt(iso / 100) / 2 ** (lossStops / 2));
}

export function continuousLuxAtDistance(luxAtOneMetre, distance, modifierLossStops = 0) {
  if (!(luxAtOneMetre > 0) || !(distance > 0)) return 0;
  return luxAtOneMetre / distance ** 2 / 2 ** modifierLossStops;
}

export function lightIlluminance({ kind = 'flash', guideNumber = 0, luxAtOneMetre = 0, power = 1, distance, lossStops = 0, level = 100, iso = 100, shutterSeconds = 1 / 200 }) {
  if (!(distance > 0)) return 0;
  return kind === 'continuous'
    ? continuousLuxAtDistance(luxAtOneMetre, distance, lossStops) * level / 100
    : iso > 0 && shutterSeconds > 0 ? guideNumber ** 2 * power / distance ** 2 / 2 ** lossStops * 250 / (iso * shutterSeconds) : 0;
}

export function fNumberFromLux(lux, iso = 100, shutterSeconds = 1 / 125) {
  if (!(lux > 0) || !(iso > 0) || !(shutterSeconds > 0)) return 0;
  return roundThirdStop(Math.sqrt(lux * iso * shutterSeconds / 250));
}

export function lightRatio(main, fill) {
  if (!(main > 0) || !(fill > 0)) return '—';
  const ratio = Math.max(main, fill) / Math.min(main, fill);
  const value = (Math.round(ratio * 10) / 10).toFixed(1);
  return main >= fill ? `${value}:1` : `1:${value}`;
}

export function classifyLightRoles(camera, subject, lights) {
  const axis = { x: subject.x - camera.x, y: subject.y - camera.y };
  const length = Math.hypot(axis.x, axis.y) || 1;
  const front = [], plane = [], back = [];
  for (const light of lights) {
    const dot = ((light.x - subject.x) * axis.x + (light.y - subject.y) * axis.y) / length;
    (dot < -0.25 ? front : dot > 0.25 ? back : plane).push(light);
  }
  const strongest = list => [...list].sort((a,b)=>b.value-a.value);
  const keyAndFill = strongest(front);
  return { main:keyAndFill[0], fill:keyAndFill[1]||strongest(plane)[0], back:strongest(back)[0] };
}
