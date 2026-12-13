import { useRef, useState } from 'react';
import { Mic, Square, Loader2 } from 'lucide-react';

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
      setHint(whisperStatus?.installHint || 'Local Whisper is not installed yet.');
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
            setHint(res?.error || 'Could not transcribe audio.');
          }
        } catch (err) {
          setHint(err.message || 'Voice transcription failed.');
        } finally {
          setTranscribing(false);
        }
      };

      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      setHint('Microphone permission denied or unavailable.');
    }
  }

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
      <button
        type="button"
        className={`btn ${recording ? 'btn-primary' : ''}`}
        onClick={toggleRecording}
        disabled={disabled || transcribing}
        title={whisperStatus?.available ? 'Record voice brain-dump (Local Whisper)' : 'Local Whisper setup needed'}
        aria-label={recording ? 'Stop voice recording' : 'Record voice brain-dump'}
      >
        {transcribing ? (
          <Loader2 size={14} className="spin" />
        ) : recording ? (
          <Square size={13} />
        ) : (
          <Mic size={14} />
        )}
        <span>{transcribing ? 'Transcribing…' : recording ? 'Stop' : 'Voice'}</span>
      </button>
      {hint && (
        <span className="t-caption" style={{ maxWidth: 280 }}>
          {hint}
        </span>
      )}
    </div>
  );
}
