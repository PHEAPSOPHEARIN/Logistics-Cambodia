import { Transform } from 'class-transformer';
import { normalizeEmail, normalizePhone } from '../../modules/auth/identifiers';

export const Phone = () => Transform(({ value }) => (typeof value === 'string' ? normalizePhone(value) : value));
export const Email = () => Transform(({ value }) => (typeof value === 'string' ? normalizeEmail(value) : value));
