type LogLevel = "info" | "warn" | "error";

function log(level: LogLevel, event: string, data?: Record<string, unknown>) {
  const entry = {
    level,
    time: new Date().toISOString(),
    event,
    ...(data ?? {}),
  };
  const line = JSON.stringify(entry);
  if (level === "error") {
    console.error(line);
  } else {
    console.log(line);
  }
}

export const logger = {
  info(event: string, data?: Record<string, unknown>) {
    log("info", event, data);
  },
  warn(event: string, data?: Record<string, unknown>) {
    log("warn", event, data);
  },
  error(event: string, data?: Record<string, unknown>) {
    log("error", event, data);
  },
};
