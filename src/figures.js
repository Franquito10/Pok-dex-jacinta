// Cada lámina original contiene 32 retratos, en 4 columnas y 8 filas.
// La portada, las fichas, el relieve y las cartas usan el mismo recorte.
const cols = 4;
const rows = 8;
const count = cols * rows;

export function portrait(id, shiny = false) {
  const index = id - 1;
  const page = Math.floor(index / count);
  const cell = index % count;
  return {
    url: `hd/${shiny ? 's' : 'n'}${page}.webp`,
    col: cell % cols,
    row: Math.floor(cell / cols),
    cols,
    rows,
  };
}

export function hd(id, shiny) {
  const { url, col, row } = portrait(id, shiny);
  const x = (col * 100) / (cols - 1);
  const y = (row * 100) / (rows - 1);
  return `background-image:url(${url});background-position:${x}% ${y}%`;
}
