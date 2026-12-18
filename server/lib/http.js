// Small helpers for routes.

// An error that carries an HTTP status, turned into JSON by the error handler.
export class HttpError extends Error {
  constructor(status, message, errors) {
    super(message);
    this.status = status;
    if (errors) this.errors = errors;
  }
}

export const badRequest = (errors) => new HttpError(400, errors.join('; '), errors);

export const isISODate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));
