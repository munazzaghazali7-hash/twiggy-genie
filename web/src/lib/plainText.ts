export function formatPlainTextReply(text: string): string {
  const lines = text.split(/\r?\n/);
  const output: string[] = [];
  const cells = (line: string) => line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(cell => cell.trim());
  for (let index = 0; index < lines.length; index += 1) {
    const header = cells(lines[index]);
    const separator = lines[index + 1];
    if (header.length >= 3 && separator && /^\s*\|?\s*:?-{3,}/.test(separator)) {
      const normalized = header.map(value => value.toLowerCase());
      const restaurantIndex = normalized.findIndex(value => value.includes('restaurant'));
      const cuisineIndex = normalized.findIndex(value => value.includes('cuisine'));
      const etaIndex = normalized.findIndex(value => value === 'eta' || value.includes('delivery time'));
      const nameIndex = normalized.findIndex(value => value.includes('name') || value.includes('dish'));
      const priceIndex = normalized.findIndex(value => value.includes('price'));
      const spiceIndex = normalized.findIndex(value => value.includes('spice'));
      const looksLikeDishTable = nameIndex >= 0 && priceIndex >= 0 && spiceIndex >= 0;
      if (restaurantIndex >= 0 && cuisineIndex >= 0 && etaIndex >= 0 && nameIndex >= 0 && priceIndex >= 0 && spiceIndex >= 0) {
        index += 1;
        let currentRestaurant = '';
        while (index + 1 < lines.length && lines[index + 1].includes('|')) {
          index += 1;
          const row = cells(lines[index]);
          const restaurant = row[restaurantIndex];
          const cuisine = row[cuisineIndex];
          const eta = row[etaIndex]?.replace(/\s*min(?:utes?)?\s*$/i, '');
          const price = row[priceIndex]?.replace(/^₹\s*/, '');
          const spice = row[spiceIndex]?.replace(/\s*\/\s*5$/, '');
          if (!restaurant || !cuisine || !eta || !row[nameIndex] || !price || !spice) continue;
          if (restaurant !== currentRestaurant) {
            output.push(`${restaurant} · ${cuisine} · ETA ${eta} min`);
            currentRestaurant = restaurant;
          }
          output.push(`${row[nameIndex]} · ₹${price} · spice ${spice}/5`);
        }
        continue;
      }
      if (looksLikeDishTable) {
        index += 1;
        while (index + 1 < lines.length && lines[index + 1].includes('|')) index += 1;
        continue;
      }
    }
    if (lines[index].trim()) output.push(lines[index].replace(/[`*#]/g, '').trim());
  }
  const capped = output.slice(0, 9);
  // Avoid leaving an orphaned restaurant header when the nine-line cap cuts off its dishes.
  const isRestaurantHeader = (line: string) => /^.+? · .+? · ETA \d+ min$/i.test(line);
  while (capped.length > 0 && output.length > capped.length && isRestaurantHeader(capped[capped.length - 1])) {
    capped.pop();
  }
  return capped.join('\n');
}
