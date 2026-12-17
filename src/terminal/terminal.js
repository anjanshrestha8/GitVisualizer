import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';

const COLORS = {
  reset: '\x1b[0m',
  dim: '\x1b[2m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  cyan: '\x1b[36m',
  yellow: '\x1b[33m',
  bold: '\x1b[1m',
};

const STATUS_COLOR = { success: COLORS.green, error: COLORS.red, info: '' };

/**
 * Creates an interactive line-editing terminal (xterm.js) bound to a container.
 *
 * @param {HTMLElement} container
 * @param {object} options
 * @param {(line: string) => Promise<{status: string, lines: string[]}>} options.execute
 * @param {() => string} options.getBranch  returns the branch shown in the prompt
 * @param {string} options.repoName
 */
export function createTerminal(container, { execute, getBranch, repoName }) {
  const term = new Terminal({
    cursorBlink: true,
    fontSize: 13,
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
    theme: { background: '#0d1117', foreground: '#c9d1d9', cursor: '#58a6ff' },
    convertEol: true,
  });
  const fit = new FitAddon();
  term.loadAddon(fit);
  term.open(container);
  safeFit();

  const history = [];
  let historyIndex = 0; // === history.length means "new line"
  let draft = '';
  let buffer = '';
  let cursor = 0;
  let busy = false;
  let disposed = false;

  function safeFit() {
    try {
      if (container.clientWidth > 0 && container.clientHeight > 0) fit.fit();
    } catch {
      /* container not measurable yet */
    }
  }

  const prompt = () => {
    const branch = getBranch();
    return (
      `${COLORS.green}${COLORS.bold}${repoName}${COLORS.reset} ` +
      `${COLORS.cyan}(${branch})${COLORS.reset} ${COLORS.yellow}$${COLORS.reset} `
    );
  };

  function redraw() {
    term.write(`\r\x1b[2K${prompt()}${buffer}`);
    if (cursor < buffer.length) term.write(`\x1b[${buffer.length - cursor}D`);
  }

  function setBuffer(text) {
    buffer = text;
    cursor = text.length;
    redraw();
  }

  function printLines(lines, status) {
    const color = STATUS_COLOR[status] ?? '';
    for (const text of lines) term.write(`${color}${text}${color ? COLORS.reset : ''}\r\n`);
  }

  async function submit() {
    const line = buffer;
    term.write('\r\n');
    if (line.trim() && history[history.length - 1] !== line) history.push(line);
    historyIndex = history.length;
    draft = '';
    buffer = '';
    cursor = 0;

    busy = true;
    try {
      const result = await execute(line);
      if (disposed) return;
      if (result.status === 'clear') term.clear();
      else printLines(result.lines, result.status);
    } catch (error) {
      if (!disposed) printLines([`fatal: ${error?.message ?? error}`], 'error');
    } finally {
      busy = false;
    }
    if (!disposed) redraw();
  }

  function insert(text) {
    buffer = buffer.slice(0, cursor) + text + buffer.slice(cursor);
    cursor += text.length;
    redraw();
  }

  function historyStep(direction) {
    if (history.length === 0) return;
    if (historyIndex === history.length) draft = buffer;
    const next = Math.min(Math.max(historyIndex + direction, 0), history.length);
    if (next === historyIndex) return;
    historyIndex = next;
    setBuffer(historyIndex === history.length ? draft : history[historyIndex]);
  }

  const dataSubscription = term.onData((data) => {
    if (busy) return;

    if (data.startsWith('\x1b')) {
      switch (data) {
        case '\x1b[A':
          return historyStep(-1);
        case '\x1b[B':
          return historyStep(1);
        case '\x1b[C':
          if (cursor < buffer.length) {
            cursor += 1;
            term.write('\x1b[C');
          }
          return;
        case '\x1b[D':
          if (cursor > 0) {
            cursor -= 1;
            term.write('\x1b[D');
          }
          return;
        case '\x1b[H':
        case '\x1bOH':
          cursor = 0;
          return redraw();
        case '\x1b[F':
        case '\x1bOF':
          cursor = buffer.length;
          return redraw();
        case '\x1b[3~':
          if (cursor < buffer.length) {
            buffer = buffer.slice(0, cursor) + buffer.slice(cursor + 1);
            redraw();
          }
          return;
        default:
          return;
      }
    }

    for (const ch of data) {
      if (busy) return;
      if (ch === '\r') {
        void submit();
      } else if (ch === '\x7f') {
        if (cursor > 0) {
          buffer = buffer.slice(0, cursor - 1) + buffer.slice(cursor);
          cursor -= 1;
          redraw();
        }
      } else if (ch === '\x03') {
        term.write('^C\r\n');
        buffer = '';
        cursor = 0;
        historyIndex = history.length;
        redraw();
      } else if (ch === '\x0c') {
        term.clear();
        redraw();
      } else if (ch === '\x01') {
        cursor = 0;
        redraw();
      } else if (ch === '\x05') {
        cursor = buffer.length;
        redraw();
      } else if (ch >= ' ' && ch !== '\x7f') {
        insert(ch);
      }
    }
  });

  const resizeObserver = new ResizeObserver(safeFit);
  resizeObserver.observe(container);

  term.write(`${COLORS.bold}Git Visualizer terminal${COLORS.reset}\r\n`);
  term.write(`${COLORS.dim}Type 'help' to list supported commands.${COLORS.reset}\r\n`);
  redraw();

  return {
    /** Re-render the prompt (e.g. after the current branch changed). */
    refreshPrompt() {
      if (!busy && !disposed) redraw();
    },
    /** Print a message from outside (e.g. "repository reset") and re-prompt. */
    notify(text, status = 'info') {
      if (busy || disposed) return;
      term.write('\r\x1b[2K');
      printLines([text], status);
      redraw();
    },
    focus: () => term.focus(),
    dispose() {
      disposed = true;
      resizeObserver.disconnect();
      dataSubscription.dispose();
      term.dispose();
    },
  };
}
