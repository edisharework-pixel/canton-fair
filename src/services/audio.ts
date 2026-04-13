import { VoiceRecorder } from 'capacitor-voice-recorder';

interface RecordingResult {
  base64: string;
  duration: number;
  mimeType: string;
}

export const requestAudioPermission = async (): Promise<boolean> => {
  const result = await VoiceRecorder.requestAudioRecordingPermission();
  return result.value;
};

export const startRecording = async (): Promise<void> => {
  await VoiceRecorder.startRecording();
};

export const stopRecording = async (): Promise<RecordingResult> => {
  const result = await VoiceRecorder.stopRecording();
  return {
    base64: result.value.recordDataBase64 ?? '',
    duration: Math.round(result.value.msDuration / 1000),
    mimeType: result.value.mimeType,
  };
};

export const checkRecordingStatus = async (): Promise<boolean> => {
  const result = await VoiceRecorder.getCurrentStatus();
  return result.status === 'RECORDING';
};
