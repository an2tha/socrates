export function appendDictation(existing, transcript) {
  const addition = transcript.trim();
  if (!addition) return existing;
  if (!existing) return addition;
  return existing + (/\s$/.test(existing) || /^[,.;:!?]/.test(addition) ? '' : ' ') + addition;
}
