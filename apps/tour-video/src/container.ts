import { join } from 'node:path';
import ffmpegPath from 'ffmpeg-static';
import { LocalTextToSpeech, OpenAiTextToSpeech } from '@thp/adapters';
import { err } from '@thp/domain';
import type { TextToSpeech } from '@thp/ports';
import { BrowserCamera } from './browser-camera.ts';
import type { VideoConfig } from './config.ts';
import { DiskFiles, DiskVoiceStore } from './disk.ts';
import { FfmpegMedia } from './ffmpeg-media.ts';
import { Narrator } from './narrator.ts';

/** Says nothing new: every line must already be saved. */
const savedLinesOnly: TextToSpeech = {
  synthesize: () => Promise.resolve(err({ code: 'unavailable' })),
};

function voiceOf(voice: VideoConfig['voice']): TextToSpeech {
  if (voice.provider === 'openai') return new OpenAiTextToSpeech({ apiKey: voice.apiKey });
  return voice.provider === 'saved' ? savedLinesOnly : new LocalTextToSpeech();
}

/** Wires the video tool: the chosen voice, a voice cache beside the output, ffmpeg and the camera. */
export function videoContainer(config: VideoConfig) {
  if (ffmpegPath === null) throw new Error('ffmpeg-static has no binary for this platform.');
  const tts = voiceOf(config.voice);
  // The silent stand-in keeps its lines apart, so it never fills the real voice's cache.
  const kept = config.voice.provider === 'local' ? 'local' : 'openai';
  const store = new DiskVoiceStore(join(config.outDir, 'voice', kept));
  return {
    voice: new Narrator(tts, store, config.voiceName),
    media: new FfmpegMedia(ffmpegPath),
    files: new DiskFiles(),
    camera: new BrowserCamera(config.framesDir, ffmpegPath, config.cameras),
  };
}
