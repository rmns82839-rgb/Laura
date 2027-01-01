// Un color por cada nota (Do…Si): el mismo en el piano, la partitura y las fichas
export const COLORES = ['#c2415a', '#d9772b', '#b8920f', '#2f8f62', '#1f7fa6', '#5548c8', '#9b4595']
const PC_A_GRADO = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6]
export const colorDeTecla = (k) => COLORES[PC_A_GRADO[((k % 12) + 12) % 12]]
