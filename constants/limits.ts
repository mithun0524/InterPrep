// Dependency-free so scripts/sync-assistant.mjs can import it under plain Node.
export const FREE_MONTHLY_INTERVIEWS = 3;
export const INTERVIEW_MAX_SECONDS = 900;
export const PRACTICE_MAX_SECONDS = 480;
export const TOPICS_PER_INTERVIEW = 6;
export const TOPICS_PER_PRACTICE = 3;

export const FREE_LIMIT_COPY = `${FREE_MONTHLY_INTERVIEWS} interviews a month, up to ${INTERVIEW_MAX_SECONDS / 60} minutes each`;
