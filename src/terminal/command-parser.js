/**
 * Parses a raw terminal line into a command descriptor. This is NOT a shell:
 * it only understands a tiny subset of Git.
 *
 * Result types:
 *   { type: 'empty' }
 *   { type: 'clear' }
 *   { type: 'help' }
 *   { type: 'checkout-b', branch }
 *   { type: 'switch', branch }
 *   { type: 'error', lines: string[] }
 */

export const SUPPORTED_COMMANDS = ['git checkout -b <branch-name>', 'git switch <branch-name>'];

/** Splits on whitespace, honoring simple single/double quotes. */
export function tokenize(line) {
  const tokens = [];
  let current = '';
  let quote = null;
  let hasToken = false;

  for (const ch of line) {
    if (quote) {
      if (ch === quote) quote = null;
      else current += ch;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
      hasToken = true;
    } else if (/\s/.test(ch)) {
      if (hasToken || current) tokens.push(current);
      current = '';
      hasToken = false;
    } else {
      current += ch;
      hasToken = true;
    }
  }
  if (quote) return { error: `error: unterminated ${quote === '"' ? 'double' : 'single'} quote` };
  if (hasToken || current) tokens.push(current);
  return { tokens };
}

const err = (...lines) => ({ type: 'error', lines });

const unsupportedHint = [
  'This visualizer currently supports only:',
  ...SUPPORTED_COMMANDS.map((c) => `  ${c}`),
];

export function parseCommand(line) {
  const { tokens, error } = tokenize(line.trim());
  if (error) return err(error);
  if (tokens.length === 0) return { type: 'empty' };

  const [program, sub, ...args] = tokens;

  if (program === 'clear' && tokens.length === 1) return { type: 'clear' };
  if (program === 'help' && tokens.length === 1) return { type: 'help' };

  if (program !== 'git') {
    return err(`${program}: command not found`, "Type 'help' to see supported commands.");
  }

  if (!sub) return err('usage: git <command> [<args>]', ...unsupportedHint);

  if (sub === 'checkout') {
    if (args[0] === '-b') {
      const [, ...rest] = args;
      if (rest.length === 0) return err("error: switch `b' requires a value");
      if (rest[0].startsWith('-')) return err(`error: unknown switch '${rest[0].replace(/^-+/, '')}'`);
      if (rest.length > 1) return err('fatal: only one branch name may be given: git checkout -b <branch-name>');
      return { type: 'checkout-b', branch: rest[0] };
    }
    return err("error: only 'git checkout -b <branch-name>' is supported here", "Use 'git switch <branch-name>' to change branches.");
  }

  if (sub === 'switch') {
    if (args.length === 0) return err('fatal: missing branch or commit argument');
    if (args[0].startsWith('-')) {
      return err(`error: unknown switch '${args[0].replace(/^-+/, '')}'`, 'usage: git switch <branch-name>');
    }
    if (args.length > 1) return err('fatal: only one reference expected: git switch <branch-name>');
    return { type: 'switch', branch: args[0] };
  }

  return err(`git: '${sub}' is not a git command.`, ...unsupportedHint);
}
