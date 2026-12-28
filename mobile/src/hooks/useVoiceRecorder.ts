import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import { useCallback, useState } from 'react';
import { Platform } from 'react-native';

import { api, ApiError } from '@/api';

export type VoiceRecorderPhase =
  | 'idle'
  | 'recording'
  | 'transcribing'
  | 'recorded'
  | 'error';

export function formatVoiceDuration(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const mins = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
  const secs = String(totalSeconds % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

export function useVoiceRecorder() {
  const audioRecorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recorderState = useAudioRecorderState(audioRecorder);
  const [phase, setPhase] = useState<VoiceRecorderPhase>('idle');
  const [error, setError] = useState<string | null>(null);
  const [lastUri, setLastUri] = useState<string | null>(null);

  const clearError = useCallback(() => {
    setError(null);
    setPhase((prev) => (prev === 'error' ? 'idle' : prev));
  }, []);

  const discardRecording = useCallback(() => {
    setLastUri(null);
    setError(null);
    setPhase('idle');
  }, []);

  const startRecording = useCallback(async (): Promise<boolean> => {
    setError(null);
    try {
      const permission = await requestRecordingPermissionsAsync();
      if (!permission.granted) {
        setError('Microphone permission is required to record audio.');
        setPhase('error');
        return false;
      }
      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      });
      await audioRecorder.prepareToRecordAsync();
      audioRecorder.record();
      setLastUri(null);
      setPhase('recording');
      return true;
    } catch {
      setError('Unable to start microphone recording on this device.');
      setPhase('error');
      return false;
    }
  }, [audioRecorder]);

  const stopAndTranscribe = useCallback(async (): Promise<string | null> => {
    setError(null);
    try {
      await audioRecorder.stop();
      await setAudioModeAsync({ allowsRecording: false }).catch(() => undefined);
      const uri = audioRecorder.uri;
      if (!uri) {
        setError('No audio recording was captured.');
        setPhase('error');
        return null;
      }
      setLastUri(uri);
      setPhase('transcribing');
      const mimeType = Platform.OS === 'web' ? 'audio/webm' : 'audio/mp4';
      const filename = Platform.OS === 'web' ? 'voice-note.webm' : 'voice-note.m4a';
      const res = await api.transcribeAudio(uri, mimeType, filename);
      setPhase('recorded');
      return res.text.trim();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not transcribe audio.');
      setPhase('error');
      return null;
    }
  }, [audioRecorder]);

  return {
    phase: recorderState.isRecording ? ('recording' as const) : phase,
    isRecording: recorderState.isRecording,
    durationMillis: recorderState.durationMillis,
    lastUri,
    error,
    startRecording,
    stopAndTranscribe,
    discardRecording,
    clearError,
  };
}
