import { Buffer } from 'buffer';

// isomorphic-git expects a global Buffer in the browser.
if (!globalThis.Buffer) globalThis.Buffer = Buffer;
