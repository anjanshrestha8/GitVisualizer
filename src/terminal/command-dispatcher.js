import { GitError, createAndCheckoutBranch, switchBranch } from '../git-engine/index.js';
import { SUPPORTED_COMMANDS, parseCommand } from './command-parser.js';

/**
 * Executes one terminal line.
 * Returns { status: 'success' | 'error' | 'info' | 'clear', lines: string[], changed: boolean }
 * where `changed` tells the caller the repository may have been modified.
 */
export async function dispatchCommand(line) {
  const parsed = parseCommand(line);

  switch (parsed.type) {
    case 'empty':
      return { status: 'info', lines: [], changed: false };
    case 'clear':
      return { status: 'clear', lines: [], changed: false };
    case 'help':
      return {
        status: 'info',
        lines: ['Supported commands:', ...SUPPORTED_COMMANDS.map((c) => `  ${c}`), '  clear', '  help'],
        changed: false,
      };
    case 'error':
      return { status: 'error', lines: parsed.lines, changed: false };
    case 'checkout-b':
      return run(() => createAndCheckoutBranch(parsed.branch));
    case 'switch':
      return run(() => switchBranch(parsed.branch));
    default:
      return { status: 'error', lines: ['fatal: unhandled command'], changed: false };
  }
}

async function run(operation) {
  try {
    const { message, changed = true } = await operation();
    return { status: changed ? 'success' : 'info', lines: [message], changed };
  } catch (error) {
    const text = error instanceof GitError ? error.message : `fatal: ${error?.message ?? error}`;
    return { status: 'error', lines: text.split('\n'), changed: false };
  }
}
