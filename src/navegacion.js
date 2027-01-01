import { createContext } from 'react'
// para que el menú de cualquier pantalla pueda saltar a otra sección
export const Navegacion = createContext({ menu: [], vista: null, ir: () => {} })
