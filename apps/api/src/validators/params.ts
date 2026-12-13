import { HttpError } from '../errors/http-error.js';

export function requireParamId(
  raw: string | string[] | undefined,
  label = 'resource',
): string {
  if (typeof raw !== 'string' || raw.trim().length === 0) {
    throw new HttpError(400, `Valid ${label} id is required`);
  }
  return raw;
}
