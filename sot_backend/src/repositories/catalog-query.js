export function buildCatalogWhere(filters) {
  const where = [];
  const values = [];
  if (filters.q) {
    where.push('(brand LIKE ? OR model LIKE ? OR sku LIKE ?)');
    const term = `%${filters.q}%`;
    values.push(term, term, term);
  }
  if (filters.brand) { where.push('brand = ?'); values.push(filters.brand); }
  if (filters.minPrice !== undefined) { where.push('price >= ?'); values.push(filters.minPrice); }
  if (filters.maxPrice !== undefined) { where.push('price <= ?'); values.push(filters.maxPrice); }
  if (filters.ram !== undefined) { where.push('ram_gb = ?'); values.push(filters.ram); }
  if (filters.ssd !== undefined) { where.push('ssd_gb = ?'); values.push(filters.ssd); }
  return { clause: where.length ? ` WHERE ${where.join(' AND ')}` : '', values };
}
