export const AUTH_CONSTANTS = {
  ACCESS_TOKEN_EXPIRES_IN: 3600, // 1 hour
  REFRESH_TOKEN_EXPIRES_IN: 604800, // 7 days
  MAX_NICKNAME_ATTEMPTS: 20,
  THROTTLE: {
    limit: 5,
    ttl: 60000,
  },
};
