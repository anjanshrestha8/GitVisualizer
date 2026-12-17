import { useEffect, useRef } from 'react';
import '@xterm/xterm/css/xterm.css';
import { createTerminal } from '../../terminal/terminal.js';
import { useRepositoryStore } from '../../store/repository-store.js';

const getBranch = () => {
  const head = useRepositoryStore.getState().repoState?.head;
  if (!head) return '…';
  return head.type === 'detached' ? `detached@${head.commit?.slice(0, 7)}` : head.name;
};

export default function Terminal({ repoName, resetCount }) {
  const containerRef = useRef(null);
  const controllerRef = useRef(null);
  const branch = useRepositoryStore((s) => (s.repoState ? getBranch() : '…'));

  useEffect(() => {
    const controller = createTerminal(containerRef.current, {
      execute: (line) => useRepositoryStore.getState().runCommand(line),
      getBranch,
      repoName,
    });
    controllerRef.current = controller;
    return () => {
      controller.dispose();
      controllerRef.current = null;
    };
  }, [repoName]);

  // Keep the prompt's branch indicator in sync with the store.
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
