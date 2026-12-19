// An error whose text may be shown to the player
export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
