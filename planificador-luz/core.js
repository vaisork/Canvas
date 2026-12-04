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
