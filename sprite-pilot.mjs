const years = Object.freeze({
  'yamaha-mt07': 2025,
  'yamaha-mt09': 2024,
  'bmw-s1000rr': 2024,
  'suzuki-hayabusa': 2024,
  'kawasaki-ninja-h2': 2024,
});

export function pilotSpriteFor(modelId, year) {
  if (!Number.isInteger(year) || years[modelId] !== year) return null;
  const stem = `2d-pilot/${modelId}-${year}`;
  return { base: `${stem}.webp`, mask: `${stem}-mask.webp` };
}
