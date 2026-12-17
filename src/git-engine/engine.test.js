import { beforeEach, describe, expect, it } from 'vitest';
import git from 'isomorphic-git';
import {
  REPO_DIR,
  createAndCheckoutBranch,
  getFs,
  getRepositoryState,
  initRepository,
  resetRepository,
  switchBranch,
} from './index.js';
import { dispatchCommand } from '../terminal/command-dispatcher.js';

beforeEach(async () => {
  await resetRepository();
});

describe('git engine', () => {
  it('creates a main branch with an initial commit', async () => {
    const state = await getRepositoryState();
    expect(state.repository.initialized).toBe(true);
    expect(state.head).toMatchObject({ type: 'branch', name: 'main' });
    expect(state.commits).toHaveLength(1);
    expect(state.commits[0].message).toBe('Initial commit');
    expect(state.branches).toEqual([{ name: 'main', commit: state.head.commit, current: true }]);
  });

  it('is idempotent on re-init', async () => {
    const before = await getRepositoryState();
    await initRepository();
    expect(await getRepositoryState()).toEqual(before);
  });

  it('checkout -b creates and switches', async () => {
    await createAndCheckoutBranch('feature/auth');
    const state = await getRepositoryState();
    expect(state.head.name).toBe('feature/auth');
    expect(state.branches.map((b) => b.name)).toEqual(['feature/auth', 'main']);
    expect(state.branches.find((b) => b.name === 'feature/auth').commit).toBe(state.head.commit);
  });

  it('rejects duplicate and invalid branch names', async () => {
    await expect(createAndCheckoutBranch('main')).rejects.toThrow("a branch named 'main' already exists");
    await expect(createAndCheckoutBranch('bad name')).rejects.toThrow('not a valid branch name');
    await expect(createAndCheckoutBranch('a..b')).rejects.toThrow('not a valid branch name');
  });

  it('switch handles missing and current branches', async () => {
    await expect(switchBranch('nope')).rejects.toThrow('invalid reference: nope');
    expect((await switchBranch('main')).message).toBe("Already on 'main'");
    await createAndCheckoutBranch('dev');
    expect((await switchBranch('main')).message).toBe("Switched to branch 'main'");
    expect((await getRepositoryState()).head.name).toBe('main');
  });

  it('refuses to overwrite local changes but keeps unrelated ones', async () => {
    const fs = getFs();
    const dir = REPO_DIR;
    await createAndCheckoutBranch('dev');
    await fs.promises.writeFile(`${dir}/README.md`, 'changed on dev\n');
    await git.add({ fs, dir, filepath: 'README.md' });
    await git.commit({ fs, dir, message: 'edit readme', author: { name: 'A', email: 'a@b.c' } });

    // Dirty a file that differs between dev and main -> must refuse.
    await fs.promises.writeFile(`${dir}/README.md`, 'local edit\n');
    await expect(switchBranch('main')).rejects.toThrow('would be overwritten by checkout');
    expect(await fs.promises.readFile(`${dir}/README.md`, 'utf8')).toBe('local edit\n');
    expect((await getRepositoryState()).head.name).toBe('dev');

    // Untracked file that doesn't clash -> switch succeeds and keeps it.
    await fs.promises.writeFile(`${dir}/README.md`, 'changed on dev\n');
    await fs.promises.writeFile(`${dir}/notes.txt`, 'keep me\n');
    await switchBranch('main');
    expect(await fs.promises.readFile(`${dir}/notes.txt`, 'utf8')).toBe('keep me\n');
  });

  it('shows commits from all branches', async () => {
    const fs = getFs();
    const dir = REPO_DIR;
    await createAndCheckoutBranch('dev');
    await fs.promises.writeFile(`${dir}/a.txt`, 'a\n');
    await git.add({ fs, dir, filepath: 'a.txt' });
    await git.commit({ fs, dir, message: 'add a', author: { name: 'A', email: 'a@b.c' } });
    await switchBranch('main');
    const state = await getRepositoryState();
    expect(state.commits).toHaveLength(2);
    const devCommit = state.commits.find((c) => c.message === 'add a');
    expect(devCommit.parents).toHaveLength(1);
  });
});

describe('dispatcher', () => {
  it('returns git-style output', async () => {
    expect(await dispatchCommand('git checkout -b x')).toMatchObject({ status: 'success', changed: true });
    expect(await dispatchCommand('git switch x')).toMatchObject({ status: 'info', lines: ["Already on 'x'"] });
    expect(await dispatchCommand('git switch y')).toMatchObject({ status: 'error', lines: ['fatal: invalid reference: y'] });
    expect((await dispatchCommand('git status')).status).toBe('error');
    expect((await dispatchCommand('ls')).lines[0]).toBe('ls: command not found');
    expect((await dispatchCommand('git switch')).status).toBe('error');
    expect((await dispatchCommand('git checkout -b')).status).toBe('error');
  });
});
