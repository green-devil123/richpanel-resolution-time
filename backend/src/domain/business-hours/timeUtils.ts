const TIME_PATTERN = /^([0-1]\d|2[0-3]):([0-5]\d)$/;

export interface TimeParts {
  hour: number;
  minute: number;
}

export function isValidTimeString(value: string): boolean {
  return TIME_PATTERN.test(value);
}

/** Parses a validated "HH:mm" string into its hour/minute parts. */
export function parseTime(value: string): TimeParts {
  const match = TIME_PATTERN.exec(value);
  if (!match) {
    throw new Error(`Invalid time string: "${value}". Expected "HH:mm" (24-hour format).`);
  }
  return { hour: Number(match[1]), minute: Number(match[2]) };
}
