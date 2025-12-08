
// Using Web Audio API to generate sounds to avoid broken external links

let audioCtx: AudioContext | null = null;
let loopInterval: number | null = null;
let noiseBuffer: AudioBuffer | null = null;
let masterGainNode: GainNode | null = null;

const getContext = () => {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    masterGainNode = audioCtx.createGain();
    masterGainNode.connect(audioCtx.destination);
  }
  return { ctx: audioCtx, output: masterGainNode! };
};

const getNoiseBuffer = () => {
  const { ctx } = getContext();
  if (!noiseBuffer) {
    const bufferSize = ctx.sampleRate * 2; // 2 seconds of noise
    noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
  }
  return noiseBuffer;
};

export const setGlobalMute = (shouldMute: boolean) => {
  try {
    const { ctx, output } = getContext();
    const time = ctx.currentTime;
    
    // Cancel any scheduled changes to avoid conflict
    output.gain.cancelScheduledValues(time);
    
    // Smooth fade out/in to prevent clicking
    output.gain.setValueAtTime(output.gain.value, time);
    
    if (shouldMute) {
      output.gain.exponentialRampToValueAtTime(0.0001, time + 0.1);
    } else {
      output.gain.exponentialRampToValueAtTime(1, time + 0.1);
    }
  } catch (e) {
    console.error("Error setting mute state", e);
  }
};

export const playTickSound = () => {
  try {
    const { ctx, output } = getContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(800, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(100, ctx.currentTime + 0.1);

    gain.gain.setValueAtTime(0.1, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1);

    osc.connect(gain);
    gain.connect(output); // Connected to master gain

    osc.start();
    osc.stop(ctx.currentTime + 0.1);
  } catch (e) {
    console.error("Audio playback failed", e);
  }
};

export const playDrawSound = () => {
  try {
    const { ctx, output } = getContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(400, ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(800, ctx.currentTime + 0.1);

    gain.gain.setValueAtTime(0.05, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.3);

    osc.connect(gain);
    gain.connect(output);

    osc.start();
    osc.stop(ctx.currentTime + 0.3);
  } catch (e) {
    console.error("Audio playback failed", e);
  }
};

export const playFanfare = () => {
  try {
    const { ctx, output } = getContext();
    
    // Polyphonic Fanfare helper
    const playNote = (freq: number, start: number, dur: number, type: OscillatorType = 'square', vol: number = 0.1) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      
      gain.gain.setValueAtTime(vol, ctx.currentTime + start);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + dur);
      
      osc.connect(gain);
      gain.connect(output);
      osc.start(ctx.currentTime + start);
      osc.stop(ctx.currentTime + start + dur);
    };

    // Energetic Major Chord Stabs (C -> E -> G -> High C Chord)
    // C Major Arp
    playNote(523.25, 0, 0.3, 'sawtooth'); // C5
    playNote(659.25, 0.1, 0.3, 'sawtooth'); // E5
    playNote(783.99, 0.2, 0.3, 'sawtooth'); // G5
    
    // Final Big Chord
    const chordTime = 0.35;
    const chordDur = 1.5;
    playNote(523.25, chordTime, chordDur, 'sawtooth', 0.15); // C5
    playNote(783.99, chordTime, chordDur, 'sawtooth', 0.15); // G5
    playNote(1046.50, chordTime, chordDur, 'sawtooth', 0.15); // C6
    playNote(1318.51, chordTime, chordDur, 'sawtooth', 0.1); // E6

  } catch (e) {
    console.error("Audio playback failed", e);
  }
};

export const startBackgroundLoop = () => {
  stopBackgroundLoop();
  try {
    const { ctx, output } = getContext();
    const bpm = 128; // Energetic House/Sports Tempo
    const beatDur = 60 / bpm;
    const measureDur = beatDur * 4;

    const scheduleMeasure = () => {
        if (ctx.state === 'suspended') ctx.resume();
        const t = ctx.currentTime + 0.05; // Slight lookahead for safety
        
        for (let i = 0; i < 4; i++) {
            const beatTime = t + i * beatDur;

            // KICK: Heavy and punchy
            const kickOsc = ctx.createOscillator();
            const kickGain = ctx.createGain();
            kickOsc.frequency.setValueAtTime(150, beatTime);
            kickOsc.frequency.exponentialRampToValueAtTime(0.001, beatTime + 0.5);
            kickGain.gain.setValueAtTime(0.8, beatTime);
            kickGain.gain.exponentialRampToValueAtTime(0.001, beatTime + 0.5);
            kickOsc.connect(kickGain);
            kickGain.connect(output);
            kickOsc.start(beatTime);
            kickOsc.stop(beatTime + 0.5);

            // SNARE/CLAP: On 2 and 4
            if (i === 1 || i === 3) {
                const noise = ctx.createBufferSource();
                noise.buffer = getNoiseBuffer();
                const noiseGain = ctx.createGain();
                const filter = ctx.createBiquadFilter();
                filter.type = 'highpass';
                filter.frequency.value = 800;
                
                noiseGain.gain.setValueAtTime(0.4, beatTime);
                noiseGain.gain.exponentialRampToValueAtTime(0.001, beatTime + 0.2);
                
                noise.connect(filter);
                filter.connect(noiseGain);
                noiseGain.connect(output);
                noise.start(beatTime);
                noise.stop(beatTime + 0.2);
            }

            // HI-HATS: 16th notes (4 per beat)
            for(let j=0; j<4; j++) {
                const hatTime = beatTime + j * (beatDur/4);
                // Louder on the off-beat 8ths to drive momentum
                const vol = (j === 2) ? 0.1 : 0.03; 
                
                const noise = ctx.createBufferSource();
                noise.buffer = getNoiseBuffer();
                const hatGain = ctx.createGain();
                const filter = ctx.createBiquadFilter();
                filter.type = 'highpass';
                filter.frequency.value = 7000;
                
                hatGain.gain.setValueAtTime(vol, hatTime);
                hatGain.gain.exponentialRampToValueAtTime(0.001, hatTime + 0.05);
                
                noise.connect(filter);
                filter.connect(hatGain);
                hatGain.connect(output);
                noise.start(hatTime);
                noise.stop(hatTime + 0.05);
            }

            // BASS: Off-beat driving saw wave
            const bassTime = beatTime + beatDur/2;
            const bassOsc = ctx.createOscillator();
            const bassGain = ctx.createGain();
            bassOsc.type = 'sawtooth';
            bassOsc.frequency.setValueAtTime(55, bassTime); // A1 note
            
            // Sidechain envelope effect (fades in)
            bassGain.gain.setValueAtTime(0, bassTime);
            bassGain.gain.linearRampToValueAtTime(0.3, bassTime + 0.05);
            bassGain.gain.exponentialRampToValueAtTime(0.001, bassTime + beatDur/2);
            
            // Filter movement
            const lowPass = ctx.createBiquadFilter();
            lowPass.type = 'lowpass';
            lowPass.frequency.setValueAtTime(300, bassTime);
            lowPass.frequency.exponentialRampToValueAtTime(1200, bassTime + 0.15);

            bassOsc.connect(lowPass);
            lowPass.connect(bassGain);
            bassGain.connect(output);
            bassOsc.start(bassTime);
            bassOsc.stop(bassTime + beatDur/2);
        }
    };

    scheduleMeasure();
    loopInterval = window.setInterval(scheduleMeasure, measureDur * 1000); 
  } catch (e) {
    console.error("Background loop failed", e);
  }
};

export const stopBackgroundLoop = () => {
  if (loopInterval) {
    clearInterval(loopInterval);
    loopInterval = null;
  }
};
