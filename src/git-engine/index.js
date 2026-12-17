export { GitError } from './errors.js';
export { REPO_NAME, REPO_DIR, getFs } from './filesystem.js';
export { initRepository, resetRepository, DEFAULT_BRANCH } from './repository.js';
export {
  createAndCheckoutBranch,
  switchBranch,
  getCurrentBranch,
  listBranches,
  branchExists,
  getBranchNameProblem,
} from './branch.js';
export { getAllCommits } from './history.js';
export { getRepositoryState } from './repository-state.js';
