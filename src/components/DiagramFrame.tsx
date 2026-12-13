import { useLayoutEffect, useRef, useState } from 'react';

// Keep generated SVG prose out of the drawing area while preserving its reference point.
export default function DiagramFrame({ children, revision }) {
  const root = useRef(null);
  const [captions, setCaptions] = useState([]);
  useLayoutEffect(() => {
    const svg = root.current?.querySelector('svg');
    if (!svg) return;
    const originals = [];
    const notes = [];
    const bounds = svg.viewBox.baseVal;
    for (const text of svg.querySelectorAll('text')) {
      const label = text.textContent.trim();
      if (!label) continue;
      let box;
      try { box = text.getBBox(); } catch { continue; }
      if (label.length <= 48 && box.x >= bounds.x + 4 && box.x + box.width <= bounds.x + bounds.width - 4) continue;
      originals.push([text, text.innerHTML]);
      notes.push(label);
      text.textContent = `[${notes.length}]`;
    }
    setCaptions(notes);
    return () => { for (const [text, content] of originals) text.innerHTML = content; };
  }, [revision]);
  return <div ref={root} style={{ width: '100%', minWidth: 0 }}>
    {children}
    {captions.length > 0 && <ol aria-label="Diagram annotations" style={{ margin: '16px 0 0', paddingLeft: 28, textAlign: 'left', lineHeight: 1.65, overflowWrap: 'anywhere', color: 'var(--label)', fontSize: '0.95rem' }}>
      {captions.map((text, index) => <li key={index} style={{ paddingLeft: 6, marginBottom: 8 }}>{text}</li>)}
    </ol>}
  </div>;
}
