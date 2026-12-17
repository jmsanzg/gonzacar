// Motor de audio sintetizado con WebAudio: motor, ruedas, viento y golpes.
export class RaceAudio {
  constructor() {
    this.ctx = null
    this.muted = false
    this.lastGear = 1
    this.ready = false
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {})
      return
    }
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return
    const ctx = new AC()
    this.ctx = ctx

    this.master = ctx.createGain()
    this.master.gain.value = this.muted ? 0 : 0.55
    this.master.connect(ctx.destination)

    // motor
    this.engineGain = ctx.createGain()
    this.engineGain.gain.value = 0
    this.engineFilter = ctx.createBiquadFilter()
    this.engineFilter.type = 'lowpass'
    this.engineFilter.frequency.value = 900
    this.engineFilter.Q.value = 1.1
    this.osc1 = ctx.createOscillator()
    this.osc1.type = 'sawtooth'
    this.osc1.frequency.value = 55
    this.osc2 = ctx.createOscillator()
    this.osc2.type = 'square'
    this.osc2.frequency.value = 27.5
    const sub = ctx.createGain()
    sub.gain.value = 0.5
    this.osc1.connect(this.engineFilter)
    this.osc2.connect(sub)
    sub.connect(this.engineFilter)
    this.engineFilter.connect(this.engineGain)
    this.engineGain.connect(this.master)

    // ruido base para ruedas y viento
    const seconds = 2
    this.noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate)
    const data = this.noiseBuffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1

    this.noiseSrc = ctx.createBufferSource()
    this.noiseSrc.buffer = this.noiseBuffer
    this.noiseSrc.loop = true

    this.tireFilter = ctx.createBiquadFilter()
    this.tireFilter.type = 'bandpass'
    this.tireFilter.frequency.value = 1100
    this.tireFilter.Q.value = 0.9
    this.tireGain = ctx.createGain()
    this.tireGain.gain.value = 0
    this.noiseSrc.connect(this.tireFilter)
    this.tireFilter.connect(this.tireGain)
    this.tireGain.connect(this.master)

    this.windFilter = ctx.createBiquadFilter()
    this.windFilter.type = 'lowpass'
    this.windFilter.frequency.value = 500
    this.windGain = ctx.createGain()
    this.windGain.gain.value = 0
    this.noiseSrc.connect(this.windFilter)
    this.windFilter.connect(this.windGain)
    this.windGain.connect(this.master)

    this.osc1.start()
    this.osc2.start()
    this.noiseSrc.start()
    this.ready = true
  }

  countdownBeep(step = 3) {
    this.beep(step === 1 ? 780 : 620, 0.14, 0.22, 'triangle')
  }

  startGo() {
    this.beep(1180, 0.5, 0.28, 'triangle')
    this.beep(590, 0.5, 0.14, 'sine')
  }

  beep(freq, duration, volume, type = 'triangle') {
    this.ensure()
    if (!this.ready || !this.ctx) return
    const play = () => {
      const ctx = this.ctx
      const t = ctx.currentTime
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.value = 2400
      osc.type = type
      osc.frequency.setValueAtTime(freq, t)
      gain.gain.setValueAtTime(0.0001, t)
      gain.gain.exponentialRampToValueAtTime(volume, t + 0.012)
      gain.gain.setValueAtTime(volume, t + Math.max(0.02, duration - 0.05))
      gain.gain.exponentialRampToValueAtTime(0.0001, t + duration)
      osc.connect(filter)
      filter.connect(gain)
      gain.connect(this.master)
      osc.start(t)
      osc.stop(t + duration + 0.01)
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().then(play).catch(() => {})
    } else {
      play()
    }
  }

  update({ speedPct, gear, rpm, throttle, braking, offroad, slip }) {
    if (!this.ready) return
    const ctx = this.ctx
    const t = ctx.currentTime
    const freq = 52 + rpm * 108 + gear * 6
    this.osc1.frequency.setTargetAtTime(freq, t, 0.035)
    this.osc2.frequency.setTargetAtTime(freq * 0.5, t, 0.04)
    this.engineFilter.frequency.setTargetAtTime(420 + rpm * 2400 + speedPct * 900, t, 0.06)
    const load = throttle ? 1 : 0.55
    this.engineGain.gain.setTargetAtTime(0.1 + speedPct * 0.14 * load, t, 0.08)

    const squeal = Math.min(0.28, slip * 0.018) + (offroad ? 0.13 : 0) + (braking && speedPct > 0.25 ? 0.06 : 0)
    this.tireGain.gain.setTargetAtTime(squeal, t, 0.09)
    this.tireFilter.frequency.setTargetAtTime(offroad ? 480 : 1250, t, 0.12)

    this.windGain.gain.setTargetAtTime(speedPct * 0.11, t, 0.15)

    if (gear !== this.lastGear) {
      this.lastGear = gear
      this.shift()
    }
  }

  shift() {
    if (!this.ready) return
    const ctx = this.ctx
    const t = ctx.currentTime
    this.engineGain.gain.cancelScheduledValues(t)
    this.engineGain.gain.setValueAtTime(this.engineGain.gain.value, t)
    this.engineGain.gain.linearRampToValueAtTime(0.03, t + 0.04)
    this.engineGain.gain.linearRampToValueAtTime(0.16, t + 0.16)
  }

  impact(strength = 1) {
    if (!this.ready) return
    const ctx = this.ctx
    const t = ctx.currentTime
    const src = ctx.createBufferSource()
    src.buffer = this.noiseBuffer
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 700
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.6 * strength, t)
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28)
    src.connect(filter)
    filter.connect(gain)
    gain.connect(this.master)
    src.start(t)
    src.stop(t + 0.3)
  }

  setMuted(muted) {
    this.muted = muted
    if (this.ready) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.55, this.ctx.currentTime, 0.05)
    }
  }

  dispose() {
    if (!this.ready) return
    try {
      this.osc1.stop()
      this.osc2.stop()
      this.noiseSrc.stop()
      this.ctx.close()
    } catch { /* ya cerrado */ }
    this.ready = false
  }
}
