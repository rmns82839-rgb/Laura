let ctx, salida
export const audio = () => { ctx ||= new AudioContext(); ctx.resume(); return ctx }

export function play(ps, together) {
  const c = audio()
  ps.forEach((p, i) => {
    const t = c.currentTime + (together ? 0 : i * 0.45), o = c.createOscillator(), g = c.createGain()
    o.type = 'triangle'; o.frequency.value = 261.63 * 2 ** (p / 12)
    g.gain.setValueAtTime(together ? 0.15 : 0.3, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + (together ? 1.4 : 0.5))
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + 1.5)
  })
}

// Nota tipo piano: fundamental + armónicos, con ataque rápido y caída larga
export function tecla(p) {
  const c = audio()
  if (!salida) {
    salida = c.createDynamicsCompressor() // evita que los acordes saturen
    salida.connect(c.destination)
  }
  const t = c.currentTime, g = c.createGain()
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(0.35, t + 0.005)
  g.gain.exponentialRampToValueAtTime(0.001, t + 2.2)
  g.connect(salida)
  ;[1, 0.4, 0.2, 0.1].forEach((vol, i) => {
    const o = c.createOscillator(), a = c.createGain()
    o.frequency.value = 261.63 * 2 ** (p / 12) * (i + 1)
    a.gain.value = vol
    o.connect(a).connect(g); o.start(t); o.stop(t + 2.3)
  })
}

// En pantallas táctiles el navegador habilita el sonido al levantar el dedo
addEventListener('pointerup', () => ctx?.state !== 'running' && audio())

// Nota que suena lo que dura y se suelta suave. Devuelve una función para cortarla.
export function sostener(p, segundos = 8, cuando) {
  const c = audio(), t = cuando ?? c.currentTime, g = c.createGain()
  const fin = t + Math.max(0.12, segundos)
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(0.28, t + 0.02)
  g.gain.setTargetAtTime(0.14, t + 0.03, 0.5)
  g.gain.setTargetAtTime(0, fin, 0.07)
  g.connect(c.destination)
  const osciladores = [1, 0.35, 0.15].map((vol, i) => {
    const o = c.createOscillator(), a = c.createGain()
    o.frequency.value = 261.63 * 2 ** (p / 12) * (i + 1)
    a.gain.value = vol
    o.connect(a).connect(g); o.start(t); o.stop(fin + 0.6)
    return o
  })
  return () => {
    g.gain.cancelScheduledValues(c.currentTime)
    g.gain.setTargetAtTime(0, c.currentTime, 0.07)
    osciladores.forEach((o) => o.stop(c.currentTime + 0.5))
  }
}

// Piano para escuchar lo que se sacó: golpe seco, se apaga solo y los
// armónicos agudos mueren antes, como en las cuerdas. Programable en el tiempo.
export function piano(p, cuando, segundos, fuerza = 1) {
  const c = audio()
  const hz = 261.63 * 2 ** (p / 12), fin = cuando + Math.max(0.15, segundos)
  const g = c.createGain()
  g.gain.setValueAtTime(fuerza, cuando)
  g.gain.setTargetAtTime(0, fin, 0.08)
  g.connect(c.destination)
  const osciladores = [1, 0.5, 0.28, 0.16, 0.09, 0.05].map((vol, i) => {
    const n = i + 1, o = c.createOscillator(), a = c.createGain()
    o.frequency.value = hz * n * Math.sqrt(1 + 0.0004 * n * n)
    a.gain.setValueAtTime(0, cuando)
    a.gain.linearRampToValueAtTime(vol * 0.16, cuando + 0.004)
    a.gain.setTargetAtTime(0, cuando + 0.004, 1.3 / n ** 0.9)
    o.connect(a).connect(g); o.start(cuando); o.stop(fin + 0.5)
    return o
  })
  return () => {
    g.gain.cancelScheduledValues(c.currentTime)
    g.gain.setTargetAtTime(0, c.currentTime, 0.04)
    osciladores.forEach((o) => o.stop(c.currentTime + 0.3))
  }
}

export function golpe(cuando, fuerte) {
  const c = audio(), o = c.createOscillator(), g = c.createGain()
  o.frequency.value = fuerte ? 1600 : 1000
  g.gain.setValueAtTime(fuerte ? 0.35 : 0.2, cuando)
  g.gain.exponentialRampToValueAtTime(0.001, cuando + 0.05)
  o.connect(g).connect(c.destination); o.start(cuando); o.stop(cuando + 0.06)
}
