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
