export function countDashboardInventory(items) {
  return {
    lowStock: items.filter((item) => item.initialized && item.availableQuantity !== null && item.availableQuantity <= 3).length,
    notInitialized: items.filter((item) => !item.initialized).length,
  };
}

export function countOpenTableVisits(items) {
  return items.filter((table) => Boolean(table.openVisitId)).length;
}
