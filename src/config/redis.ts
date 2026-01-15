import Redis from 'ioredis';
import { config } from './index';

// In-memory fallback for when Redis is not available
class InMemoryRedis {
  private storage = new Map<string, { value: string; expiresAt?: number }>();

  async setex(key: string, ttl: number, value: string): Promise<string> {
    const expiresAt = Date.now() + ttl * 1000;
    this.storage.set(key, { value, expiresAt });
    return 'OK';
  }

  async get(key: string): Promise<string | null> {
    const item = this.storage.get(key);
    if (!item) return null;
    if (item.expiresAt && Date.now() > item.expiresAt) {
      this.storage.delete(key);
      return null;
    }
    return item.value;
  }

  async del(key: string): Promise<number> {
    const existed = this.storage.has(key);
    this.storage.delete(key);
    return existed ? 1 : 0;
  }

  async quit(): Promise<string> {
    this.storage.clear();
    return 'OK';
  }
}

// Use Redis if URL is provided, otherwise use in-memory fallback
let redisClient: Redis | InMemoryRedis;

if (config.redis.url) {
  redisClient = new Redis(config.redis.url, {
    maxRetriesPerRequest: 3,
    retryStrategy(times) {
      const delay = Math.min(times * 50, 2000);
      return delay;
    },
  });

  (redisClient as Redis).on('connect', () => {
    console.log('✓ Redis connected successfully');
  });

  (redisClient as Redis).on('error', (err) => {
    console.error('✗ Redis connection error:', err);
  });
} else {
  console.log('⚠ Redis not configured, using in-memory storage (development only)');
  redisClient = new InMemoryRedis();
}

export const redis = redisClient;

export async function disconnectRedis(): Promise<void> {
  await redis.quit();
  if (config.redis.url) {
    console.log('✓ Redis disconnected');
  }
}
