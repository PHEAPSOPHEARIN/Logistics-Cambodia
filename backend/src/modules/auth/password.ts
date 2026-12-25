import { compare, hash } from 'bcrypt';

const ROUNDS = 12;

export const hashPassword = (password: string): Promise<string> => hash(password, ROUNDS);

/** Laravel writes `$2y$` hashes; they are the same algorithm as `$2b$`. */
export const verifyPassword = (password: string, stored: string): Promise<boolean> =>
  compare(password, stored.replace(/^\$2y\$/, '$2b$'));
