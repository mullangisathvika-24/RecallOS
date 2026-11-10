export class SpeechNotConnectedError extends Error {
  constructor() {
    super('Voice capture is not connected yet. Typed notes and documents are available.');
    this.name = 'SpeechNotConnectedError';
  }
}

// Integration point for speech-to-text (Gnani Prisma). Replace the body with a call to a
// server-side edge function that holds the provider key; the browser never sees the key.
export async function transcribeVoiceNote(audio: Blob): Promise<string> {
  if (audio.size === 0) throw new Error('The recording is empty');
  throw new SpeechNotConnectedError();
}
