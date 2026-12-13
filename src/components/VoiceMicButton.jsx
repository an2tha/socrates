import { useRef, useState } from 'react';
import { Microphone, Stop, CircleNotch } from '@phosphor-icons/react';

export default function VoiceMicButton({ onTranscript, whisperStatus, disabled }) {
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [hint, setHint] = useState('');
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);

  async function toggleRecording() {
    if (disabled || transcribing) return;
    setHint('');

    if (recording) {
      recorderRef.current?.stop();
      setRecording(false);
      return;
    }

    if (!whisperStatus?.available) {
      setHint('Whisper not installed');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : '';
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        setTranscribing(true);
        try {
          const buf = await blob.arrayBuffer();
          const bytes = new Uint8Array(buf);
          let binary = '';
          for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
          const base64Audio = btoa(binary);
          const res = await window.socratez.whisperTranscribe({
            base64Audio,
            mimeType: blob.type || 'audio/webm',
          });
          if (res?.ok && res.text) {
            onTranscript(res.text);
          } else {
            setHint('Transcription failed');
          }
        } catch {
          setHint('Transcription failed');
        } finally {
          setTranscribing(false);
        }
      };

      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      setHint('Mic unavailable');
    }
  }

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
      {hint && <span className="t-caption">{hint}</span>}
      <button
        type="button"
        className={`btn-mic-circle ${recording ? 'recording' : ''}`}
        onClick={toggleRecording}
        disabled={disabled || transcribing}
        title={whisperStatus?.available ? 'Voice input (Local Whisper)' : whisperStatus?.installHint || 'Local Whisper'}
        aria-label={recording ? 'Stop recording' : 'Voice input'}
      >
        {transcribing ? (
          <CircleNotch size={16} weight="light" />
        ) : recording ? (
          <Stop size={14} weight="fill" />
        ) : (
          <Microphone size={17} weight="light" />
        )}
      </button>
    </div>
  );
}
