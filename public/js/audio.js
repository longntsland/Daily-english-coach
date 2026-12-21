/**
 * Hybrid Audio Engine:
 * 1. Attempts to play static pre-generated MP3 (from edge-tts)
 * 2. Seamlessly falls back to browser Web Speech API (en-US) when MP3 isn't generated yet
 */

class AudioPlayer {
  constructor() {
    this.rate = 1.0;
    this.currentAudio = null;
    this.sequenceAborted = false;
  }

  setRate(rate) {
    this.rate = rate;
    if (this.currentAudio) {
      this.currentAudio.playbackRate = rate;
    }
  }

  stop() {
    this.sequenceAborted = true;
    if (this.currentAudio) {
      try {
        this.currentAudio.pause();
        this.currentAudio.currentTime = 0;
      } catch (_) {}
      this.currentAudio = null;
    }
    if ('speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch (_) {}
    }
  }

  play(src, fallbackText = '', opts = {}) {
    this.stop();
    this.sequenceAborted = false;
    const rate = opts.rate || this.rate;

    return new Promise((resolve) => {
      if (!src) {
        return this._speakTTS(fallbackText, rate, opts.voice).then(resolve);
      }

      const audio = new Audio(src);
      audio.playbackRate = rate;
      this.currentAudio = audio;

      let settled = false;
      const done = () => {
        if (!settled) {
          settled = true;
          if (this.currentAudio === audio) this.currentAudio = null;
          resolve();
        }
      };

      audio.onended = done;
      audio.onerror = () => {
        if (!settled) {
          settled = true;
          if (this.currentAudio === audio) this.currentAudio = null;
          this._speakTTS(fallbackText, rate, opts.voice).then(resolve);
        }
      };

      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          if (!settled) {
            settled = true;
            if (this.currentAudio === audio) this.currentAudio = null;
            this._speakTTS(fallbackText, rate, opts.voice).then(resolve);
          }
        });
      }
    });
  }

  _speakTTS(text, rate = 1.0, voiceHint = 'female') {
    return new Promise((resolve) => {
      if (!text || !('speechSynthesis' in window)) {
        resolve();
        return;
      }
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = 'en-US';
        utter.rate = Math.max(0.6, Math.min(1.2, rate));
        const voices = window.speechSynthesis.getVoices() || [];
        const enVoices = voices.filter((v) => v.lang && v.lang.toLowerCase().startsWith('en'));
        if (enVoices.length > 0) {
          const preferred = enVoices.find((v) =>
            voiceHint === 'male'
              ? /male|david|alex|daniel|andrew|guy/i.test(v.name)
              : /female|samantha|aria|victoria|google us/i.test(v.name)
          );
          utter.voice = preferred || enVoices[0];
        }
        utter.onend = () => resolve();
        utter.onerror = () => resolve();
        window.speechSynthesis.speak(utter);
      } catch (_) {
        resolve();
      }
    });
  }

  async playSequence(items, onStep) {
    this.stop();
    this.sequenceAborted = false;
    for (let i = 0; i < items.length; i++) {
      if (this.sequenceAborted) break;
      if (onStep) onStep(i);
      const item = items[i];
      await this.play(item.audio, item.text, { voice: item.voice });
      if (this.sequenceAborted) break;
      await new Promise((r) => setTimeout(r, 260));
    }
    if (onStep) onStep(-1);
  }
}

export const audioPlayer = new AudioPlayer();
