const accepted = new Set(['catalog', 'result', 'behavior']);
const values = new URLSearchParams(location.search).getAll('category');
const selected = values.length === 1 && accepted.has(values[0]) ? values[0] : null;
for (const card of document.querySelectorAll('[data-category]')) {
  card.hidden = selected !== null && selected !== card.dataset.category;
}
