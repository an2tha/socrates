import { Fragment } from 'react';
import { motion } from 'motion/react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

function renderKatex(tex, displayMode = false) {
  try {
    return katex.renderToString(tex.trim(), {
      displayMode,
      throwOnError: false,
      strict: false,
    });
  } catch {
    return tex;
  }
}

// Tokenize inline LaTeX ($...$, $$...$$), **bold**, *italic*, and `code`
function parseInlineTokens(text) {
  if (!text) return [];
  const pattern = /(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$|\*\*[^*\n]+?\*\*|\*[^*\n]+?\*|`[^`\n]+?`)/g;
  const parts = String(text).split(pattern);
  const tokens = [];

  for (const part of parts) {
    if (!part) continue;
    if (part.startsWith('$$') && part.endsWith('$$') && part.length > 4) {
      tokens.push({ type: 'math-block', value: part.slice(2, -2) });
    } else if (part.startsWith('$') && part.endsWith('$') && part.length > 2) {
      tokens.push({ type: 'math-inline', value: part.slice(1, -1) });
    } else if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      tokens.push({ type: 'bold', value: part.slice(2, -2) });
    } else if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      tokens.push({ type: 'italic', value: part.slice(1, -1) });
    } else if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      tokens.push({ type: 'code', value: part.slice(1, -1) });
    } else {
      tokens.push({ type: 'text', value: part });
    }
  }
  return tokens;
}

function renderStaticInline(text) {
  return parseInlineTokens(text).map((tok, idx) => {
    if (tok.type === 'math-block') {
      return (
        <span
          key={idx}
          style={{ display: 'block', margin: '8px 0', textAlign: 'center' }}
          dangerouslySetInnerHTML={{ __html: renderKatex(tok.value, true) }}
        />
      );
    }
    if (tok.type === 'math-inline') {
      return (
        <span
          key={idx}
          dangerouslySetInnerHTML={{ __html: renderKatex(tok.value, false) }}
        />
      );
    }
    if (tok.type === 'bold') return <strong key={idx}>{renderStaticInline(tok.value)}</strong>;
    if (tok.type === 'italic') return <em key={idx}>{renderStaticInline(tok.value)}</em>;
    if (tok.type === 'code') {
      return (
        <code
          key={idx}
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '0.88em',
            padding: '1px 5px',
            borderRadius: 4,
            background: 'var(--bg-subtle)',
          }}
        >
          {tok.value}
        </code>
      );
    }
    return <Fragment key={idx}>{tok.value}</Fragment>;
  });
}

// Split inline tokens into animatable word/math chunks while keeping punctuation attached
function buildAnimatedUnits(text) {
  const tokens = parseInlineTokens(text);
  const units = [];

  for (const tok of tokens) {
    if (tok.type === 'text') {
      const pieces = tok.value.split(/(\s+)/);
      for (const p of pieces) {
        if (!p) continue;
        if (/^\s+$/.test(p)) {
          units.push({ type: 'space', value: ' ' });
        } else {
          units.push({ type: 'text', value: p });
        }
      }
    } else {
      units.push(tok);
    }
  }
  return units;
}

export default function RichText({
  text = '',
  animateWords = false,
  baseDelay = 0.25,
  wordStep = 0.04,
  block = false,
  className = '',
  style = undefined,
}) {
  if (!text) return null;

  if (block) {
    const lines = String(text).split('\n');
    const blocks = [];
    let listItems = [];

    const flushList = (keyPrefix) => {
      if (listItems.length > 0) {
        blocks.push(
          <ul
            key={`${keyPrefix}-ul`}
            style={{
              paddingLeft: 20,
              margin: '6px 0 12px',
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            {listItems.map((item, i) => (
              <li key={i} className="t-prose">
                {renderStaticInline(item)}
              </li>
            ))}
          </ul>
        );
        listItems = [];
      }
    };

    lines.forEach((rawLine, idx) => {
      const line = rawLine.trim();
      if (!line) {
        flushList(idx);
        return;
      }
      if (/^[-*•]\s+/.test(line)) {
        listItems.push(line.replace(/^[-*•]\s+/, ''));
        return;
      }
      flushList(idx);
      if (line.startsWith('### ')) {
        blocks.push(
          <h3 key={idx} className="t-heading" style={{ marginTop: 18, marginBottom: 6 }}>
            {renderStaticInline(line.slice(4))}
          </h3>
        );
      } else if (line.startsWith('## ')) {
        blocks.push(
          <h2 key={idx} className="t-title" style={{ marginTop: 22, marginBottom: 8 }}>
            {renderStaticInline(line.slice(3))}
          </h2>
        );
      } else if (line.startsWith('# ')) {
        blocks.push(
          <h1 key={idx} className="t-display" style={{ marginBottom: 14 }}>
            {renderStaticInline(line.slice(2))}
          </h1>
        );
      } else {
        blocks.push(
          <p key={idx} className="t-prose" style={{ marginBottom: 10 }}>
            {renderStaticInline(line)}
          </p>
        );
      }
    });
    flushList('end');

    return (
      <div className={className} style={style}>
        {blocks}
      </div>
    );
  }

  if (!animateWords) {
    return (
      <span className={className} style={style}>
        {renderStaticInline(text)}
      </span>
    );
  }

  const units = buildAnimatedUnits(text);
  let animIdx = 0;

  return (
    <span className={className} style={style}>
      {units.map((u, idx) => {
        if (u.type === 'space') return <Fragment key={idx}> </Fragment>;
        const delay = baseDelay + animIdx * wordStep;
        animIdx += 1;

        let inner = null;
        if (u.type === 'math-block') {
          inner = (
            <span
              style={{ display: 'inline-block', margin: '4px 2px' }}
              dangerouslySetInnerHTML={{ __html: renderKatex(u.value, true) }}
            />
          );
        } else if (u.type === 'math-inline') {
          inner = <span dangerouslySetInnerHTML={{ __html: renderKatex(u.value, false) }} />;
        } else if (u.type === 'bold') {
          inner = <strong>{renderStaticInline(u.value)}</strong>;
        } else if (u.type === 'italic') {
          inner = <em>{renderStaticInline(u.value)}</em>;
        } else if (u.type === 'code') {
          inner = (
            <code
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '0.88em',
                padding: '1px 5px',
                borderRadius: 4,
                background: 'var(--bg-subtle)',
              }}
            >
              {u.value}
            </code>
          );
        } else {
          inner = u.value;
        }

        return (
          <motion.span
            key={idx}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay, duration: 0.22, ease: [0.32, 0.72, 0, 1] }}
            style={{ display: 'inline-block' }}
          >
            {inner}
          </motion.span>
        );
      })}
    </span>
  );
}
