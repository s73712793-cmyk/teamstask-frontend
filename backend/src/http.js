import { ZodError } from "zod";

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/** Lets an async route handler pass its errors to Express. */
export const wrap = (handler) => async (req, res, next) => {
  try {
    await handler(req, res, next);
  } catch (error) {
    next(error);
  }
};

export function notFound(_req, res) {
  res.status(404).json({ error: "Not found" });
}

// eslint-disable-next-line no-unused-vars -- Express recognises error handlers by their four arguments.
export function errorHandler(error, _req, res, _next) {
  if (error instanceof ZodError) {
    const fields = {};
    for (const issue of error.issues) fields[issue.path.join(".")] ??= issue.message;
    res.status(400).json({ error: Object.values(fields)[0] ?? "Invalid request", fields });
    return;
  }
  if (error instanceof HttpError) {
    res.status(error.status).json({ error: error.message });
    return;
  }
  if (error?.type === "entity.parse.failed") {
    res.status(400).json({ error: "The request body is not valid JSON." });
    return;
  }
  if (error?.code === "ER_DUP_ENTRY") {
    res.status(409).json({ error: "That already exists." });
    return;
  }
  if (error?.code === "ER_NO_REFERENCED_ROW_2") {
    res.status(400).json({ error: "That refers to a person or project that no longer exists." });
    return;
  }
  // Details stay in the server log; the client only learns that it failed.
  console.error(error);
  res.status(500).json({ error: "Something went wrong on the server." });
}
