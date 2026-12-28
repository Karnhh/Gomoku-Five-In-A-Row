/** The HTTP status codes the server answers with. */
export const HTTP = {
  created: 201,
  badRequest: 400,
  forbidden: 403,
  notFound: 404,
  timeout: 408,
  conflict: 409,
  tooLarge: 413,
  tooManyRequests: 429,
  /** the law of a country, or here the terms of a service, does not allow it there */
  unavailableHere: 451,
  serverError: 500,
  badGateway: 502,
  unavailable: 503,
  gatewayTimeout: 504,
} as const;
