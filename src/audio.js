let ctx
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
  const c = audio(), t = c.currentTime, g = c.createGain()
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(0.35, t + 0.005)
  g.gain.exponentialRampToValueAtTime(0.001, t + 2.2)
  g.connect(c.destination)
  ;[1, 0.4, 0.2, 0.1].forEach((vol, i) => {
    const o = c.createOscillator(), a = c.createGain()
    o.frequency.value = 261.63 * 2 ** (p / 12) * (i + 1)
    a.gain.value = vol
    o.connect(a).connect(g); o.start(t); o.stop(t + 2.3)
  })
}
