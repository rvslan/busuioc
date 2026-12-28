// The Upstash Redis client for the functions in api/. It talks to the database over HTTPS, so a
// serverless function needs no connection pool.
//
// It reads UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN: on Vercel from the project's
// environment variables, locally from .env (server.ts loads it; .env is gitignored, never commit it).
// The SDK stores and returns plain values and objects itself: no JSON.stringify or parseInt needed.

import { Redis } from '@upstash/redis';

export const redis = Redis.fromEnv();
