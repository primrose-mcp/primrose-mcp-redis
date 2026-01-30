/**
 * Key Tools for Redis MCP Server
 *
 * MCP tools for Redis key operations.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { RedisClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register all key-related tools
 */
export function registerKeyTools(server: McpServer, client: RedisClient): void {
  // DEL
  server.tool(
    'redis_del',
    'Delete one or more keys.',
    {
      keys: z.array(z.string()).min(1).describe('Keys to delete'),
    },
    async ({ keys }) => {
      try {
        const result = await client.del(keys);
        return formatResponse({ deleted: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // UNLINK
  server.tool(
    'redis_unlink',
    'Delete one or more keys asynchronously (non-blocking).',
    {
      keys: z.array(z.string()).min(1).describe('Keys to delete'),
    },
    async ({ keys }) => {
      try {
        const result = await client.unlink(keys);
        return formatResponse({ unlinked: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // EXISTS
  server.tool(
    'redis_exists',
    'Check if one or more keys exist. Returns the count of existing keys.',
    {
      keys: z.array(z.string()).min(1).describe('Keys to check'),
    },
    async ({ keys }) => {
      try {
        const result = await client.exists(keys);
        return formatResponse({ existingCount: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // EXPIRE
  server.tool(
    'redis_expire',
    'Set a timeout on a key (in seconds). After the timeout, the key will be deleted.',
    {
      key: z.string().describe('The key'),
      seconds: z.number().int().positive().describe('Expiration time in seconds'),
      nx: z.boolean().optional().describe('Only set if key has no expiry'),
      xx: z.boolean().optional().describe('Only set if key has an expiry'),
      gt: z.boolean().optional().describe('Only set if new expiry > current expiry'),
      lt: z.boolean().optional().describe('Only set if new expiry < current expiry'),
    },
    async ({ key, seconds, nx, xx, gt, lt }) => {
      try {
        const result = await client.expire(key, seconds, { nx, xx, gt, lt });
        return formatResponse({ key, set: result === 1 });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // EXPIREAT
  server.tool(
    'redis_expireat',
    'Set the expiration of a key to a Unix timestamp (in seconds).',
    {
      key: z.string().describe('The key'),
      timestamp: z.number().int().positive().describe('Unix timestamp in seconds'),
      nx: z.boolean().optional().describe('Only set if key has no expiry'),
      xx: z.boolean().optional().describe('Only set if key has an expiry'),
      gt: z.boolean().optional().describe('Only set if new expiry > current expiry'),
      lt: z.boolean().optional().describe('Only set if new expiry < current expiry'),
    },
    async ({ key, timestamp, nx, xx, gt, lt }) => {
      try {
        const result = await client.expireat(key, timestamp, { nx, xx, gt, lt });
        return formatResponse({ key, set: result === 1 });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // PEXPIRE
  server.tool(
    'redis_pexpire',
    'Set a timeout on a key (in milliseconds).',
    {
      key: z.string().describe('The key'),
      milliseconds: z.number().int().positive().describe('Expiration time in milliseconds'),
      nx: z.boolean().optional().describe('Only set if key has no expiry'),
      xx: z.boolean().optional().describe('Only set if key has an expiry'),
      gt: z.boolean().optional().describe('Only set if new expiry > current expiry'),
      lt: z.boolean().optional().describe('Only set if new expiry < current expiry'),
    },
    async ({ key, milliseconds, nx, xx, gt, lt }) => {
      try {
        const result = await client.pexpire(key, milliseconds, { nx, xx, gt, lt });
        return formatResponse({ key, set: result === 1 });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // PEXPIREAT
  server.tool(
    'redis_pexpireat',
    'Set the expiration of a key to a Unix timestamp (in milliseconds).',
    {
      key: z.string().describe('The key'),
      timestamp: z.number().int().positive().describe('Unix timestamp in milliseconds'),
      nx: z.boolean().optional().describe('Only set if key has no expiry'),
      xx: z.boolean().optional().describe('Only set if key has an expiry'),
      gt: z.boolean().optional().describe('Only set if new expiry > current expiry'),
      lt: z.boolean().optional().describe('Only set if new expiry < current expiry'),
    },
    async ({ key, timestamp, nx, xx, gt, lt }) => {
      try {
        const result = await client.pexpireat(key, timestamp, { nx, xx, gt, lt });
        return formatResponse({ key, set: result === 1 });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // TTL
  server.tool(
    'redis_ttl',
    'Get the time to live for a key in seconds. Returns -1 if no expiry, -2 if key does not exist.',
    {
      key: z.string().describe('The key'),
    },
    async ({ key }) => {
      try {
        const result = await client.ttl(key);
        return formatResponse({ key, ttl: result, hasExpiry: result >= 0, exists: result !== -2 });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // PTTL
  server.tool(
    'redis_pttl',
    'Get the time to live for a key in milliseconds.',
    {
      key: z.string().describe('The key'),
    },
    async ({ key }) => {
      try {
        const result = await client.pttl(key);
        return formatResponse({ key, pttl: result, hasExpiry: result >= 0, exists: result !== -2 });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // EXPIRETIME
  server.tool(
    'redis_expiretime',
    'Get the expiration Unix timestamp of a key in seconds.',
    {
      key: z.string().describe('The key'),
    },
    async ({ key }) => {
      try {
        const result = await client.expiretime(key);
        return formatResponse({ key, expiresAt: result, hasExpiry: result >= 0 });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // PEXPIRETIME
  server.tool(
    'redis_pexpiretime',
    'Get the expiration Unix timestamp of a key in milliseconds.',
    {
      key: z.string().describe('The key'),
    },
    async ({ key }) => {
      try {
        const result = await client.pexpiretime(key);
        return formatResponse({ key, expiresAt: result, hasExpiry: result >= 0 });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // PERSIST
  server.tool(
    'redis_persist',
    'Remove the expiration from a key.',
    {
      key: z.string().describe('The key'),
    },
    async ({ key }) => {
      try {
        const result = await client.persist(key);
        return formatResponse({ key, removed: result === 1 });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // KEYS
  server.tool(
    'redis_keys',
    'Find all keys matching a pattern. Warning: may be slow for large databases.',
    {
      pattern: z.string().describe('Pattern to match (e.g., "user:*", "*", "foo?bar")'),
    },
    async ({ pattern }) => {
      try {
        const result = await client.keys(pattern);
        return formatResponse({ pattern, keys: result, count: result.length });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // SCAN
  server.tool(
    'redis_scan',
    'Incrementally iterate over keys. Safer than KEYS for production.',
    {
      cursor: z.number().int().min(0).describe('Cursor position (start with 0)'),
      match: z.string().optional().describe('Pattern to match keys'),
      count: z.number().int().positive().optional().describe('Hint for number of elements to return'),
      type: z.string().optional().describe('Filter by type (string, list, set, zset, hash, stream)'),
    },
    async ({ cursor, match, count, type }) => {
      try {
        const result = await client.scan(cursor, { match, count, type });
        return formatResponse({ nextCursor: result[0], keys: result[1], done: result[0] === '0' });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // RANDOMKEY
  server.tool(
    'redis_randomkey',
    'Return a random key from the database.',
    {},
    async () => {
      try {
        const result = await client.randomkey();
        return formatResponse({ key: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // RENAME
  server.tool(
    'redis_rename',
    'Rename a key.',
    {
      key: z.string().describe('Current key name'),
      newKey: z.string().describe('New key name'),
    },
    async ({ key, newKey }) => {
      try {
        const result = await client.rename(key, newKey);
        return formatResponse({ success: true, oldKey: key, newKey, result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // RENAMENX
  server.tool(
    'redis_renamenx',
    'Rename a key only if the new key does not exist.',
    {
      key: z.string().describe('Current key name'),
      newKey: z.string().describe('New key name'),
    },
    async ({ key, newKey }) => {
      try {
        const result = await client.renamenx(key, newKey);
        return formatResponse({ oldKey: key, newKey, renamed: result === 1 });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // TYPE
  server.tool(
    'redis_type',
    'Get the data type of the value stored at a key.',
    {
      key: z.string().describe('The key'),
    },
    async ({ key }) => {
      try {
        const result = await client.type(key);
        return formatResponse({ key, type: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // COPY
  server.tool(
    'redis_copy',
    'Copy the value at a key to another key.',
    {
      source: z.string().describe('Source key'),
      destination: z.string().describe('Destination key'),
      replace: z.boolean().optional().describe('Replace destination if it exists'),
    },
    async ({ source, destination, replace }) => {
      try {
        const result = await client.copy(source, destination, { replace });
        return formatResponse({ source, destination, copied: result === 1 });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // TOUCH
  server.tool(
    'redis_touch',
    'Alters the last access time of one or more keys.',
    {
      keys: z.array(z.string()).min(1).describe('Keys to touch'),
    },
    async ({ keys }) => {
      try {
        const result = await client.touch(keys);
        return formatResponse({ touched: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // DUMP
  server.tool(
    'redis_dump',
    'Serialize the value stored at a key.',
    {
      key: z.string().describe('The key'),
    },
    async ({ key }) => {
      try {
        const result = await client.dump(key);
        return formatResponse({ key, serialized: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // RESTORE
  server.tool(
    'redis_restore',
    'Create a key from a serialized value.',
    {
      key: z.string().describe('The key'),
      ttl: z.number().int().min(0).describe('Time to live in milliseconds (0 for no expiry)'),
      serializedValue: z.string().describe('Serialized value from DUMP'),
      replace: z.boolean().optional().describe('Replace existing key'),
      absttl: z.boolean().optional().describe('TTL is an absolute Unix timestamp'),
    },
    async ({ key, ttl, serializedValue, replace, absttl }) => {
      try {
        const result = await client.restore(key, ttl, serializedValue, { replace, absttl });
        return formatResponse({ success: true, key, result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // OBJECT
  server.tool(
    'redis_object',
    'Inspect the internals of Redis Objects.',
    {
      subcommand: z.enum(['ENCODING', 'FREQ', 'IDLETIME', 'REFCOUNT']).describe('Subcommand'),
      key: z.string().describe('The key'),
    },
    async ({ subcommand, key }) => {
      try {
        const result = await client.object(subcommand, key);
        return formatResponse({ key, subcommand, result });
      } catch (error) {
        return formatError(error);
      }
    }
  );
}
