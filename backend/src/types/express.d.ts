import type { User } from '../db/schema';
import type { AuthContext } from './domain';

declare global {
  namespace Express {
    interface Request {
      requestId: string;
      auth?: AuthContext;
      currentUser?: User;
    }
  }
}

export {};
