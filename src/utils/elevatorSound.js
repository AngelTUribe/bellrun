let audioContext
let muted = false

export function setElevatorSoundMuted(value) {
  muted = Boolean(value)
}

function getAudioContext() {
  if (typeof window === 'undefined') return null
  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext
  if (!AudioContextConstructor) return null
  audioContext ||= new AudioContextConstructor()
  if (audioContext.state === 'suspended') {
    audioContext.resume().catch((error) => {
      console.error('Unable to resume elevator audio.', error)
    })
  }
  return audioContext
}

function playTone(frequency, delay, duration, volume, harmonic = 1.5) {
  if (muted) return
  const context = getAudioContext()
  if (!context) return
  const startAt = context.currentTime + delay
  const fundamental = context.createOscillator()
  const overtone = context.createOscillator()
  const gain = context.createGain()
  const overtoneGain = context.createGain()

  fundamental.type = 'sine'
  fundamental.frequency.setValueAtTime(frequency, startAt)
  overtone.type = 'sine'
  overtone.frequency.setValueAtTime(frequency * harmonic, startAt)
  gain.gain.setValueAtTime(0.0001, startAt)
  gain.gain.exponentialRampToValueAtTime(volume, startAt + 0.012)
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration)
  overtoneGain.gain.setValueAtTime(0.0001, startAt)
  overtoneGain.gain.exponentialRampToValueAtTime(volume * 0.22, startAt + 0.01)
  overtoneGain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration * 0.72)

  fundamental.connect(gain)
  overtone.connect(overtoneGain)
  gain.connect(context.destination)
  overtoneGain.connect(context.destination)
  fundamental.start(startAt)
  overtone.start(startAt)
  fundamental.stop(startAt + duration + 0.02)
  overtone.stop(startAt + duration + 0.02)
}

export function playFloorDing(direction) {
  playTone(direction === 'up' ? 880 : 620, 0, 0.42, direction === 'up' ? 0.11 : 0.075, 2)
}

export function playMarketCloseDing() {
  playTone(880, 0, 0.48, 0.12, 2)
  playTone(660, 0.24, 0.58, 0.1, 1.5)
}
