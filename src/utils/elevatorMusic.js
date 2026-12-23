const melody = [261.63, 329.63, 392, 329.63, 293.66, 349.23, 440, 349.23, 261.63, 392, 440, 392, 220, 329.63, 392, 329.63]

export function startElevatorMusic() {
  const AudioContext = window.AudioContext || window.webkitAudioContext
  if (!AudioContext) {
    console.error('Elevator music is unavailable because this browser does not support Web Audio.')
    return () => {}
  }

  try {
    const context = new AudioContext()
    const master = context.createGain()
    master.gain.value = 0.12
    master.connect(context.destination)

    let noteIndex = 0
    const playNote = () => {
      const startTime = context.currentTime
      const oscillator = context.createOscillator()
      const envelope = context.createGain()
      oscillator.type = 'sine'
      oscillator.frequency.value = melody[noteIndex % melody.length]
      envelope.gain.setValueAtTime(0.0001, startTime)
      envelope.gain.exponentialRampToValueAtTime(0.12, startTime + 0.06)
      envelope.gain.exponentialRampToValueAtTime(0.0001, startTime + 1.1)
      oscillator.connect(envelope)
      envelope.connect(master)
      oscillator.start(startTime)
      oscillator.stop(startTime + 1.12)
      noteIndex += 1
    }

    playNote()
    const interval = window.setInterval(playNote, 850)
    context.resume().catch((error) => console.error('Unable to start elevator music.', error))

    return () => {
      window.clearInterval(interval)
      master.gain.setTargetAtTime(0.0001, context.currentTime, 0.08)
      window.setTimeout(() => context.close().catch((error) => console.error('Unable to stop elevator music.', error)), 300)
    }
  } catch (error) {
    console.error('Unable to initialize elevator music.', error)
    return () => {}
  }
}
