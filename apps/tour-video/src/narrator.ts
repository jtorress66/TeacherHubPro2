import { createHash } from 'node:crypto';
import { ok, type Language, type Result } from '@thp/domain';
import type { TextToSpeech, TextToSpeechError } from '@thp/ports';

/** How the narrator speaks, in every language. */
export const narratorStyle =
  'Voice: a commanding, confident woman presenting a product she believes in to school leaders and teachers. ' +
  'Tone: energetic and assured, warm but never soft; she sounds like a real person, not a reader. ' +
  'Emotion: genuine enthusiasm that rises on the benefits, firm conviction on promises such as nothing reaching families until the teacher approves it. ' +
  'Delivery: lively pitch and rhythm that varies from sentence to sentence, stress on key words, short purposeful pauses for emphasis, never flat or sing-song. ' +
  'Pace: brisk but clear. Speak naturally in the language of the text, with a native accent.';

/** How a story's line is said, when it is not the narrator's usual energy. */
export type SpeechMood = 'quiet' | 'hopeful';

const moods: Readonly<Record<SpeechMood, string>> = {
  quiet:
    'For this line only: hushed, close and a little tired, as if talking to a friend late at night, with real pauses between the sentences.',
  hopeful:
    'For this line only: a slow breath, then warmth and wonder that grow, like the sun coming up.',
};

/** Where spoken lines are kept between runs, by a key that changes when the line would. */
export interface VoiceStore {
  has(key: string): Promise<boolean>;
  write(key: string, audio: Uint8Array): Promise<void>;
  /** The file ffmpeg reads for a key. */
  path(key: string): string;
}

/**
 * Speaks a line through a voice service and keeps it, so rerunning the videos only pays for
 * lines that changed.
 */
export class Narrator {
  constructor(
    private readonly tts: TextToSpeech,
    private readonly store: VoiceStore,
    private readonly voice: string,
  ) {}

  async speak(
    text: string,
    language: Language,
    mood?: SpeechMood,
  ): Promise<Result<string, TextToSpeechError>> {
    const style = mood === undefined ? narratorStyle : `${narratorStyle} ${moods[mood]}`;
    const key = createHash('sha256')
      .update(JSON.stringify([this.voice, style, language, text]))
      .digest('hex');
    if (await this.store.has(key)) return ok(this.store.path(key));
    const speech = await this.tts.synthesize({
      text,
      language,
      voice: this.voice,
      style,
    });
    if (!speech.ok) return speech;
    await this.store.write(key, speech.value.audio);
    return ok(this.store.path(key));
  }
}
