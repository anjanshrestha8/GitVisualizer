import { useEffect, useRef } from 'react';
import '@xterm/xterm/css/xterm.css';
import { createTerminal } from '../../terminal/terminal.js';

export default function Terminal({ repoName, resetCount, runCommand, getBranch }) {
  const containerRef = useRef(null);
  const controllerRef = useRef(null);
  const runCommandRef = useRef(runCommand);
  const getBranchRef = useRef(getBranch);
  runCommandRef.current = runCommand;
  getBranchRef.current = getBranch;

  const branch = getBranch();

  useEffect(() => {
    const controller = createTerminal(containerRef.current, {
      execute: (line) => runCommandRef.current(line),
      getBranch: () => getBranchRef.current(),
      repoName,
    });
    controllerRef.current = controller;
    return () => {
      controller.dispose();
      controllerRef.current = null;
    };
  }, [repoName]);

  // Keep the prompt's branch indicator in sync after reset or a branch command.
  useEffect(() => {
    controllerRef.current?.refreshPrompt();
  }, [branch]);

  useEffect(() => {
    if (resetCount > 0) {
      controllerRef.current?.notify('Repository reset to a fresh state on branch main.', 'success');
    }
  }, [resetCount]);

  return (
    <section className="terminal-panel" aria-label="Terminal" onClick={() => controllerRef.current?.focus()}>
      <div ref={containerRef} className="terminal-panel__xterm" />
    </section>
  );
}
