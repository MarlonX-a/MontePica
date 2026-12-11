const nameCollator = new Intl.Collator("es", { sensitivity: "base" });

function normalize(text) {
  return (text || "")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
}

function byName(left, right) {
  return nameCollator.compare(left.name, right.name);
}

// The waiter can sell any active product, including the ones hidden from the client menu.
export function searchProducts(products, query) {
  const term = normalize(query);
  return products
    .filter((product) => product.active !== false)
    .filter((product) => !term || normalize(product.name).includes(term))
    .sort(byName);
}

// Hidden products (water, ice, bread) are the frequent extras, so they get quick chips.
export function hiddenMenuProducts(products) {
  return products
    .filter(
      (product) => product.active !== false && product.visibleInMenu === false,
    )
    .sort(byName);
}
