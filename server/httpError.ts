// Throw one of these from a route to answer with that status and { error: message }.
export class HttpError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}
