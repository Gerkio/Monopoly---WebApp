// Local synthesis only. Reuse the game's unlocked Web Audio context.
export function cityAudio(prefs) {
  let ctx,
    ambience,
    playing = false,
    lastClick = 0
  const live = new Set()
  function note(freq, to, seconds, volume, offset = 0, type = 'sine') {
    if (!volume || Sound.isMuted() || live.size >= 8 || document.hidden) return
    ctx = Sound.ensureCtx()
    if (!ctx || ctx.state !== 'running') return
    const osc = ctx.createOscillator(),
      env = ctx.createGain(),
      start = ctx.currentTime + offset
    osc.type = type
    osc.frequency.setValueAtTime(freq, start)
    osc.frequency.exponentialRampToValueAtTime(to, start + seconds)
    env.gain.setValueAtTime(0.00001, start)
    env.gain.exponentialRampToValueAtTime(volume, start + 0.01)
    env.gain.exponentialRampToValueAtTime(0.00001, start + seconds)
    osc.connect(env).connect(ctx.destination)
    live.add(osc)
    osc.onended = () => {
      live.delete(osc)
      osc.disconnect()
      env.disconnect()
    }
    osc.start(start)
    osc.stop(start + seconds + 0.03)
  }
  function mix() {
    if (!ctx) return
    const on = playing && !Sound.isMuted() && !document.hidden
    if (!on) for (const osc of live) osc.stop()
    if (!ambience && on && prefs.ambient) {
      // Filtered street noise, with an extra crowd band near the pitch.
      const noise = ctx.createBuffer(1, ctx.sampleRate * 6, ctx.sampleRate)
      const data = noise.getChannelData(0)
      let state = 42
      for (let i = 0; i < data.length; i++) {
        state = (state * 16807) % 2147483647
        data[i] = state / 1073741824 - 1
      }
      const source = ctx.createBufferSource()
      source.buffer = noise
      source.loop = true
      ambience = ctx.createGain()
      ambience.gain.value = 0
      for (const frequency of GameConfig.edition === 'medellin' ? [210, 480, 870] : [135, 490]) {
        const filter = ctx.createBiquadFilter()
        filter.type = 'bandpass'
        filter.frequency.value = frequency
        filter.Q.value = 1.2
        source.connect(filter).connect(ambience)
      }
      ambience.connect(ctx.destination)
      source.start()
    }
    ambience?.gain.setTargetAtTime(on ? prefs.ambient * 0.012 : 0, ctx.currentTime, 0.12)
  }
  function click(e) {
    if (!e.target.closest('button,input[type=button],.menu-item') || performance.now() - lastClick < 75)
      return
    lastClick = performance.now()
    note(530, 870, 0.075, prefs.ui * 0.008)
    mix()
  }
  function event(type) {
    if (type === 'metro' && (!playing || !prefs.ambient)) return
    if (type === 'turn') {
      playing = true
      ctx = Sound.ensureCtx()
      mix()
    }
    if (type === 'win') {
      playing = false
      mix()
    }
    if (type === 'build' || type === 'bid') note(225, 115, 0.16, prefs.fx * 0.025, 0, 'triangle')
    const chord = {
      coffee: [1318, 1976],
      metro: [988, 740, 988],
      win: [392, 493.88, 587, 784, 988],
      trade: [494, 659],
      release: [523, 784],
      mortgage: [440, 294],
      sell: [523, 392],
    }
    chord[type]?.forEach((f, i) =>
      note(f, f * 1.005, 0.48, type === 'metro' ? prefs.ambient * 0.008 : prefs.fx * 0.023, i * 0.093),
    )
  }
  document.addEventListener('click', click)
  document.addEventListener('visibilitychange', mix)
  return {
    mix,
    event,
    dispose() {
      playing = false
      mix()
      ambience?.disconnect()
      document.removeEventListener('click', click)
      document.removeEventListener('visibilitychange', mix)
    },
  }
}
