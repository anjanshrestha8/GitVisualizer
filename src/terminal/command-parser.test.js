import { describe, expect, it } from 'vitest';
import { parseCommand } from './command-parser.js';

describe('parseCommand', () => {
  it('parses supported commands', () => {
    expect(parseCommand('git checkout -b feature/x')).toEqual({ type: 'checkout-b', branch: 'feature/x' });
    expect(parseCommand('  git   switch   main ')).toEqual({ type: 'switch', branch: 'main' });
    expect(parseCommand('')).toEqual({ type: 'empty' });
    expect(parseCommand('clear')).toEqual({ type: 'clear' });
  });

  it('reports errors for bad input', () => {
    expect(parseCommand('git checkout -b').type).toBe('error');
    expect(parseCommand('git checkout main').type).toBe('error');
    expect(parseCommand('git switch -c x').type).toBe('error');
    expect(parseCommand('git switch a b').type).toBe('error');
    expect(parseCommand('git log').lines[0]).toBe("git: 'log' is not a git command.");
    expect(parseCommand('rm -rf /').lines[0]).toBe('rm: command not found');
    expect(parseCommand('git switch "oops').type).toBe('error');
  });
});
