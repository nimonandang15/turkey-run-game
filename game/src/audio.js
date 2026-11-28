// Turkey Run: all sound is synthesized with WebAudio, no audio files.
// The context is created on the first user gesture, so the title screen stays silent.
export class SoundBank {
  constructor() {
    this.context = null;
    this.muted = false;
  }

  ensure() {
    if (this.context === null) {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (AudioContext) this.context = new AudioContext();
    }
    if (this.context && this.context.state === 'suspended') void this.context.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(frequency, seconds, type, volume, slideTo) {
    if (this.context === null || this.muted) return;
    const now = this.context.currentTime;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);
    if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, now + seconds);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    oscillator.connect(gain).connect(this.context.destination);
    oscillator.start(now);
    oscillator.stop(now + seconds + 0.02);
  }

  click() {
    this.tone(660, 0.07, 'triangle', 0.12);
  }

  jump() {
    this.tone(300, 0.16, 'sine', 0.16, 620);
  }

  slide() {
    this.tone(520, 0.14, 'sawtooth', 0.05, 240);
  }

  dash() {
    this.tone(180, 0.18, 'sawtooth', 0.1, 720);
  }

  pickup() {
    this.tone(880, 0.09, 'triangle', 0.14);
    setTimeout(() => this.tone(1318, 0.12, 'triangle', 0.12), 70);
  }

  feather() {
    this.tone(1046, 0.1, 'sine', 0.14);
    setTimeout(() => this.tone(1568, 0.16, 'sine', 0.12), 90);
  }

  hit() {
    this.tone(140, 0.25, 'square', 0.18, 60);
  }

  gobble() {
    // Three quick low gobbles, the turkey's hello.
    [0, 130, 260].forEach((delay, index) => {
      setTimeout(() => this.tone(220 - index * 20, 0.12, 'sawtooth', 0.12, 140), delay);
    });
  }

  spotted() {
    this.tone(980, 0.12, 'square', 0.1, 1240);
  }

  escaped() {
    [523, 659, 784, 1046].forEach((frequency, index) => {
      setTimeout(() => this.tone(frequency, 0.22, 'triangle', 0.14), index * 130);
    });
  }

  caught() {
    [392, 370, 349, 311].forEach((frequency, index) => {
      setTimeout(() => this.tone(frequency, 0.3, 'sawtooth', 0.1), index * 180);
    });
  }
}
