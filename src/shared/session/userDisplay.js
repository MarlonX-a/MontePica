const words = (name) => (typeof name === 'string' ? name.trim().split(/\s+/).filter(Boolean) : []);

export function getFirstName(name) {
  return words(name)[0] ?? '';
}

export function getInitials(name) {
  return words(name)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('');
}
