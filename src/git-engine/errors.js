/** Error whose message is already formatted the way Git would print it. */
export class GitError extends Error {
  constructor(message) {
    super(message);
    this.name = 'GitError';
  }
}
