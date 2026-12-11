interface LofiBar {
  bass: number;
  chord: number[];
  melody: { offsetSec: number; freq: number; durationSec: number }[];
}

class KawaiiSoundEngine {
  private ctx: AudioContext | null = null;
  public sfxEnabled: boolean = true;
  public musicEnabled: boolean = false;
  private musicInterval: number | null = null;
  private barIndex: number = 0;

  // Bus maestro cálido para la música Lo-Fi (filtro pasa-bajos + eco suave + analizador FFT)
  private musicMasterGain: GainNode | null = null;
  private musicInputNode: GainNode | null = null;
  private musicAnalyser: AnalyserNode | null = null;
  private vinylSource: AudioBufferSourceNode | null = null;

  // Progresión Lo-Fi instrumental cálida (~80 BPM, 3.0s por compás): Fmaj9 -> Em7 -> Dm9 -> Cmaj9
  private readonly barDurationSec = 3.0;
  private readonly lofiProgression: LofiBar[] = [
    {
      // Fmaj9
      bass: 87.31, // F2
      chord: [174.61, 220.0, 261.63, 329.63, 392.0], // F3, A3, C4, E4, G4
      melody: [
        { offsetSec: 0.9, freq: 523.25, durationSec: 1.4 }, // C5
        { offsetSec: 2.1, freq: 440.0, durationSec: 1.1 }, // A4
      ],
    },
    {
      // Em7
      bass: 82.41, // E2
      chord: [164.81, 196.0, 246.94, 293.66, 392.0], // E3, G3, B3, D4, G4
      melody: [
        { offsetSec: 0.75, freq: 493.88, durationSec: 1.5 }, // B4
        { offsetSec: 2.2, freq: 392.0, durationSec: 1.0 }, // G4
      ],
    },
    {
      // Dm9
      bass: 73.42, // D2
      chord: [146.83, 174.61, 220.0, 261.63, 329.63], // D3, F3, A3, C4, E4
      melody: [
        { offsetSec: 0.85, freq: 440.0, durationSec: 1.3 }, // A4
        { offsetSec: 1.95, freq: 523.25, durationSec: 1.3 }, // C5
      ],
    },
    {
      // Cmaj9
      bass: 65.41, // C2
      chord: [130.81, 196.0, 246.94, 293.66, 329.63], // C3, G3, B3, D4, E4
      melody: [
        { offsetSec: 1.0, freq: 392.0, durationSec: 1.6 }, // G4
      ],
    },
  ];

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return this.ctx;
  }

  // Crea la cadena de efectos Lo-Fi: entrada -> filtro cálido + eco suave -> salida maestra
  private ensureMusicBus(ctx: AudioContext): GainNode {
    if (this.musicInputNode && this.musicMasterGain) {
      return this.musicInputNode;
    }

    const input = ctx.createGain();
    input.gain.value = 1.0;

    // Filtro pasa-bajos suave para sonido aterciopelado tipo Rhodes / cinta Lo-Fi
    const warmFilter = ctx.createBiquadFilter();
    warmFilter.type = 'lowpass';
    warmFilter.frequency.value = 1150;
    warmFilter.Q.value = 0.6;

    // Eco suave de estudio (delay con retroalimentación filtrada)
    const delay = ctx.createDelay(1.0);
    delay.delayTime.value = 0.375;

    const delayFilter = ctx.createBiquadFilter();
    delayFilter.type = 'lowpass';
    delayFilter.frequency.value = 780;

    const feedback = ctx.createGain();
    feedback.gain.value = 0.28;

    const wetGain = ctx.createGain();
    wetGain.gain.value = 0.26;

    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.0001;

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.82;

    // Ruta seca (cálida)
    input.connect(warmFilter);
    warmFilter.connect(masterGain);

    // Ruta con eco atmosférico
    warmFilter.connect(delay);
    delay.connect(delayFilter);
    delayFilter.connect(feedback);
    feedback.connect(delay);
    delayFilter.connect(wetGain);
    wetGain.connect(masterGain);

    masterGain.connect(analyser);
    analyser.connect(ctx.destination);

    this.musicInputNode = input;
    this.musicMasterGain = masterGain;
    this.musicAnalyser = analyser;
    return input;
  }

  public getMusicAnalyser(): AnalyserNode | null {
    const ctx = this.getContext();
    if (!ctx) return null;
    this.ensureMusicBus(ctx);
    return this.musicAnalyser;
  }

  // Textura ultra sutil de ambiente cálido (vinilo/lluvia lejana)
  private startVinylAmbience(ctx: AudioContext, destination: AudioNode) {
    this.stopVinylAmbience();
    const length = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    // Ruido rosa suave (más cálido que el ruido blanco)
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      let sample = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.04;
      b6 = white * 0.115926;

      // Micro-crujido de vinilo muy ocasional y delicado
      if (Math.random() < 0.00035) {
        sample += (Math.random() * 2 - 1) * 0.18;
      }
      data[i] = sample;
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 650;

    const gain = ctx.createGain();
    gain.gain.value = 0.06;

    source.connect(filter);
    filter.connect(gain);
    gain.connect(destination);
    source.start();

    this.vinylSource = source;
  }

  private stopVinylAmbience() {
    if (this.vinylSource) {
      try {
        this.vinylSource.stop();
        this.vinylSource.disconnect();
      } catch {
        // Ignorar si ya estaba detenido
      }
      this.vinylSource = null;
    }
  }

  // Toca una voz de piano eléctrico suave (tipo Fender Rhodes / Felt Piano, cero 8-bit)
  private playRhodesVoice(
    ctx: AudioContext,
    destination: AudioNode,
    freq: number,
    startTime: number,
    durationSec: number,
    volume: number
  ) {
    const bodyOsc = ctx.createOscillator();
    const tineOsc = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    const tineGain = ctx.createGain();

    // Onda senoidal pura + armónico suave con ligera desafinación analógica
    bodyOsc.type = 'sine';
    bodyOsc.frequency.setValueAtTime(freq, startTime);
    bodyOsc.detune.setValueAtTime((Math.random() - 0.5) * 5, startTime);

    tineOsc.type = 'sine';
    tineOsc.frequency.setValueAtTime(freq * 2, startTime);
    tineOsc.detune.setValueAtTime((Math.random() - 0.5) * 4, startTime);

    // Ataque aterciopelado y caída larga y dulce
    bodyGain.gain.setValueAtTime(0.0001, startTime);
    bodyGain.gain.linearRampToValueAtTime(volume, startTime + 0.07);
    bodyGain.gain.exponentialRampToValueAtTime(volume * 0.45, startTime + durationSec * 0.45);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);

    // Brillo muy suave del martillo del piano eléctrico (se apaga rápido)
    tineGain.gain.setValueAtTime(0.0001, startTime);
    tineGain.gain.linearRampToValueAtTime(volume * 0.16, startTime + 0.025);
    tineGain.gain.exponentialRampToValueAtTime(0.0001, startTime + Math.min(0.45, durationSec * 0.35));

    bodyOsc.connect(bodyGain);
    tineOsc.connect(tineGain);
    bodyGain.connect(destination);
    tineGain.connect(destination);

    bodyOsc.start(startTime);
    tineOsc.start(startTime);
    bodyOsc.stop(startTime + durationSec + 0.05);
    tineOsc.stop(startTime + durationSec + 0.05);
  }

  // Bajo cálido y envolvente
  private playWarmBass(
    ctx: AudioContext,
    destination: AudioNode,
    freq: number,
    startTime: number,
    durationSec: number
  ) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(0.085, startTime + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);

    osc.connect(gain);
    gain.connect(destination);

    osc.start(startTime);
    osc.stop(startTime + durationSec + 0.05);
  }

  // Programa un compás completo de Lo-Fi instrumental suave
  private playLofiBar(bar: LofiBar) {
    if (!this.musicEnabled) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const bus = this.ensureMusicBus(ctx);
    const now = ctx.currentTime + 0.04;

    // 1. Bajo cálido en el primer tiempo
    this.playWarmBass(ctx, bus, bar.bass, now, this.barDurationSec * 0.95);

    // 2. Acorde de Rhodes arpegiado suavemente (como manos humanas en el piano)
    bar.chord.forEach((freq, idx) => {
      const strumDelay = idx * 0.055;
      this.playRhodesVoice(ctx, bus, freq, now + strumDelay, this.barDurationSec * 1.08, 0.036);
    });

    // 3. Notas melódicas muy suaves y espaciadas
    bar.melody.forEach((note) => {
      this.playRhodesVoice(ctx, bus, note.freq, now + note.offsetSec, note.durationSec, 0.028);
    });
  }

  // Sonido suave y relajante para clics generales (tipo marimba/burbuja)
  public playSoftClick() {
    if (!this.sfxEnabled) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const now = ctx.currentTime;

    osc.frequency.setValueAtTime(580, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.045);

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  // Sonido de "Comer Galleta" (Crunch-Crunch Kawaii) al pegar o mover stickers
  public playCookieCrunch() {
    if (!this.sfxEnabled) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    // 3 micro-mordiscos crujientes seguidos ("crunch-crunch-pop!")
    [0, 0.065, 0.13].forEach((offset, idx) => {
      const bufferSize = ctx.sampleRate * 0.045;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.4));
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(idx === 2 ? 1600 : 1100, now + offset);
      filter.Q.setValueAtTime(2.5, now + offset);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.22, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.01, now + offset + 0.045);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      noise.start(now + offset);
      noise.stop(now + offset + 0.045);
    });
  }

  // Jingle cálido de bienvenida para la intro cinemática (estilo logo estudio indie / Rhodes suave)
  public playIntroJingle(onlyIfAlreadyRunning = false): boolean {
    if (!this.sfxEnabled) return true;
    const ctx = this.getContext();
    if (!ctx) return false;

    const scheduleNotes = (audioCtx: AudioContext) => {
      const now = audioCtx.currentTime + 0.02;

      // Filtro cálido dedicado para el jingle de entrada
      const filter = audioCtx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1900, now);
      filter.Q.value = 0.7;

      const master = audioCtx.createGain();
      master.gain.setValueAtTime(0.001, now);
      master.gain.linearRampToValueAtTime(1.0, now + 0.06);
      master.gain.exponentialRampToValueAtTime(0.001, now + 2.4);

      filter.connect(master);
      master.connect(audioCtx.destination);

      // 1. Acorde cálido envolvente (Cmaj9)
      const padNotes = [261.63, 329.63, 392.0, 493.88]; // C4, E4, G4, B4
      padNotes.forEach((freq, idx) => {
        this.playRhodesVoice(audioCtx, filter, freq, now + idx * 0.055, 2.0, 0.11);
      });

      // 2. Destello ascendente dulce de bienvenida
      const sparkleNotes = [
        { offset: 0.25, freq: 523.25 }, // C5
        { offset: 0.42, freq: 659.25 }, // E5
        { offset: 0.59, freq: 783.99 }, // G5
        { offset: 0.78, freq: 1046.5 }, // C6
      ];
      sparkleNotes.forEach((n) => {
        this.playRhodesVoice(audioCtx, filter, n.freq, now + n.offset, 1.3, 0.095);
      });
    };

    if (ctx.state === 'running') {
      scheduleNotes(ctx);
      return true;
    }

    if (onlyIfAlreadyRunning) {
      return false;
    }

    ctx
      .resume()
      .then(() => scheduleNotes(ctx))
      .catch(() => {});
    return true;
  }

  // Sonido suave de alerta gatuna ("miau~" musical cálido) para Notificación Michi
  public playMeowAlert() {
    if (!this.sfxEnabled) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // 1. Suave deslizamiento vocal tipo "miau~" filtrado (cero estridente)
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400, now);

    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(780, now + 0.11);
    osc.frequency.exponentialRampToValueAtTime(460, now + 0.34);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.38);

    // 2. Campanita cálida complementaria
    const chime = ctx.createOscillator();
    const chimeGain = ctx.createGain();
    chime.type = 'sine';
    chime.frequency.setValueAtTime(880, now + 0.12);
    chimeGain.gain.setValueAtTime(0.001, now + 0.12);
    chimeGain.gain.linearRampToValueAtTime(0.06, now + 0.16);
    chimeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);

    chime.connect(chimeGain);
    chimeGain.connect(ctx.destination);
    chime.start(now + 0.12);
    chime.stop(now + 0.5);
  }

  public toggleMusic(): boolean {
    this.musicEnabled = !this.musicEnabled;
    const ctx = this.getContext();

    if (this.musicEnabled && ctx) {
      const bus = this.ensureMusicBus(ctx);
      if (this.musicMasterGain) {
        const now = ctx.currentTime;
        this.musicMasterGain.gain.cancelScheduledValues(now);
        this.musicMasterGain.gain.setValueAtTime(Math.max(this.musicMasterGain.gain.value, 0.0001), now);
        this.musicMasterGain.gain.linearRampToValueAtTime(0.85, now + 0.4);
      }

      this.startVinylAmbience(ctx, bus);
      this.barIndex = 0;
      this.playLofiBar(this.lofiProgression[0]);

      this.musicInterval = window.setInterval(() => {
        if (!this.musicEnabled) return;
        this.barIndex = (this.barIndex + 1) % this.lofiProgression.length;
        this.playLofiBar(this.lofiProgression[this.barIndex]);
      }, this.barDurationSec * 1000);
    } else {
      if (this.musicInterval) {
        clearInterval(this.musicInterval);
        this.musicInterval = null;
      }
      if (ctx && this.musicMasterGain) {
        const now = ctx.currentTime;
        this.musicMasterGain.gain.cancelScheduledValues(now);
        this.musicMasterGain.gain.setValueAtTime(this.musicMasterGain.gain.value, now);
        this.musicMasterGain.gain.linearRampToValueAtTime(0.0001, now + 0.25);
      }
      this.stopVinylAmbience();
    }

    return this.musicEnabled;
  }

  public toggleSfx(): boolean {
    this.sfxEnabled = !this.sfxEnabled;
    if (this.sfxEnabled) this.playCookieCrunch();
    return this.sfxEnabled;
  }
}

export const SoundService = new KawaiiSoundEngine();
