// El reconocimiento corre aparte para no congelar la pantalla
import { crearCv } from './cv.js'
import { reconocer } from './reconocer.js'
import { himnoAAbc, leerHimno } from './himno.js'

let listo
function cargar() {
  listo ??= new Promise((ok, mal) => {
    try {
      importScripts('/vendor/opencv.js')
      const c = self.cv
      // OpenCV.js avisa de dos maneras según la versión; se envuelve para que no se confunda con una promesa
      if (c.Mat) return ok({ c })
      if (c instanceof Promise) return c.then((m) => ok({ c: m }), mal)
      c.onRuntimeInitialized = () => ok({ c: self.cv })
    } catch (e) { mal(new Error('No pude cargar el lector. La primera vez necesitas internet.')) }
  })
  return listo
}

self.onmessage = async ({ data }) => {
  try {
    const { c } = await cargar()
    const cv = crearCv(c)
    self.postMessage(data.himno
      ? { himno: himnoAAbc(leerHimno(cv, data, data.armadura), data.armadura) }
      : { resultado: reconocer(cv, data) })
  } catch (e) {
    self.postMessage({ error: typeof e?.message === 'string' ? e.message : 'No pude leer esta imagen. Marca mejor o usa otra foto.' })
  }
}
