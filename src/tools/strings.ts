/**
 * String Tools for Redis MCP Server
 *
 * MCP tools for Redis string operations.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { RedisClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register all string-related tools
 */
export function registerStringTools(server: McpServer, client: RedisClient): void {
  // GET
  server.tool(
    'redis_get',
    'Get the string value of a key. Returns null if the key does not exist.',
    {
      key: z.string().describe('The key to get'),
    },
    async ({ key }) => {
      try {
        const result = await client.get(key);
        return formatResponse({ key, value: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // SET
  server.tool(
    'redis_set',
    'Set the string value of a key. Supports expiration and conditional set options.',
    {
      key: z.string().describe('The key to set'),
      value: z.string().describe('The value to set'),
      ex: z.number().int().positive().optional().describe('Set expiration in seconds'),
      px: z.number().int().positive().optional().describe('Set expiration in milliseconds'),
      exat: z.number().int().positive().optional().describe('Set expiration as Unix timestamp in seconds'),
      pxat: z.number().int().positive().optional().describe('Set expiration as Unix timestamp in milliseconds'),
      nx: z.boolean().optional().describe('Only set if key does not exist'),
      xx: z.boolean().optional().describe('Only set if key already exists'),
      keepttl: z.boolean().optional().describe('Retain the TTL of the existing key'),
      get: z.boolean().optional().describe('Return the old value stored at key'),
    },
    async ({ key, value, ex, px, exat, pxat, nx, xx, keepttl, get }) => {
      try {
        const result = await client.set(key, value, { ex, px, exat, pxat, nx, xx, keepttl, get });
        return formatResponse({ success: true, key, result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // MGET
  server.tool(
    'redis_mget',
    'Get the values of multiple keys. Returns null for keys that do not exist.',
    {
      keys: z.array(z.string()).min(1).describe('Array of keys to get'),
    },
    async ({ keys }) => {
      try {
        const result = await client.mget(keys);
        const values: Record<string, string | null> = {};
        keys.forEach((key, i) => {
          values[key] = result[i];
        });
        return formatResponse({ values });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // MSET
  server.tool(
    'redis_mset',
    'Set multiple keys to multiple values atomically.',
    {
      keyValues: z.record(z.string(), z.string()).describe('Object of key-value pairs to set'),
    },
    async ({ keyValues }) => {
      try {
        const result = await client.mset(keyValues as Record<string, string>);
        return formatResponse({ success: true, result, keysSet: Object.keys(keyValues).length });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // APPEND
  server.tool(
    'redis_append',
    'Append a value to a key. Creates the key if it does not exist.',
    {
      key: z.string().describe('The key to append to'),
      value: z.string().describe('The value to append'),
    },
    async ({ key, value }) => {
      try {
        const result = await client.append(key, value);
        return formatResponse({ key, newLength: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // STRLEN
  server.tool(
    'redis_strlen',
    'Get the length of the value stored at a key.',
    {
      key: z.string().describe('The key to check'),
    },
    async ({ key }) => {
      try {
        const result = await client.strlen(key);
        return formatResponse({ key, length: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // INCR
  server.tool(
    'redis_incr',
    'Increment the integer value of a key by one. Creates the key with value 0 if it does not exist.',
    {
      key: z.string().describe('The key to increment'),
    },
    async ({ key }) => {
      try {
        const result = await client.incr(key);
        return formatResponse({ key, value: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // INCRBY
  server.tool(
    'redis_incrby',
    'Increment the integer value of a key by the given amount.',
    {
      key: z.string().describe('The key to increment'),
      increment: z.number().int().describe('The amount to increment by'),
    },
    async ({ key, increment }) => {
      try {
        const result = await client.incrby(key, increment);
        return formatResponse({ key, value: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // INCRBYFLOAT
  server.tool(
    'redis_incrbyfloat',
    'Increment the floating point value of a key by the given amount.',
    {
      key: z.string().describe('The key to increment'),
      increment: z.number().describe('The amount to increment by'),
    },
    async ({ key, increment }) => {
      try {
        const result = await client.incrbyfloat(key, increment);
        return formatResponse({ key, value: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // DECR
  server.tool(
    'redis_decr',
    'Decrement the integer value of a key by one.',
    {
      key: z.string().describe('The key to decrement'),
    },
    async ({ key }) => {
      try {
        const result = await client.decr(key);
        return formatResponse({ key, value: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // DECRBY
  server.tool(
    'redis_decrby',
    'Decrement the integer value of a key by the given amount.',
    {
      key: z.string().describe('The key to decrement'),
      decrement: z.number().int().describe('The amount to decrement by'),
    },
    async ({ key, decrement }) => {
      try {
        const result = await client.decrby(key, decrement);
        return formatResponse({ key, value: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // GETRANGE
  server.tool(
    'redis_getrange',
    'Get a substring of the string value stored at a key.',
    {
      key: z.string().describe('The key'),
      start: z.number().int().describe('Start offset (0-based, negative values count from end)'),
      end: z.number().int().describe('End offset (inclusive, negative values count from end)'),
    },
    async ({ key, start, end }) => {
      try {
        const result = await client.getrange(key, start, end);
        return formatResponse({ key, substring: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // SETRANGE
  server.tool(
    'redis_setrange',
    'Overwrite part of a string at key starting at the specified offset.',
    {
      key: z.string().describe('The key'),
      offset: z.number().int().min(0).describe('Start offset'),
      value: z.string().describe('The value to write'),
    },
    async ({ key, offset, value }) => {
      try {
        const result = await client.setrange(key, offset, value);
        return formatResponse({ key, newLength: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // GETEX
  server.tool(
    'redis_getex',
    'Get the value of a key and optionally set its expiration.',
    {
      key: z.string().describe('The key to get'),
      ex: z.number().int().positive().optional().describe('Set expiration in seconds'),
      px: z.number().int().positive().optional().describe('Set expiration in milliseconds'),
      exat: z.number().int().positive().optional().describe('Set expiration as Unix timestamp in seconds'),
      pxat: z.number().int().positive().optional().describe('Set expiration as Unix timestamp in milliseconds'),
      persist: z.boolean().optional().describe('Remove the TTL'),
    },
    async ({ key, ex, px, exat, pxat, persist }) => {
      try {
        const result = await client.getex(key, { ex, px, exat, pxat, persist });
        return formatResponse({ key, value: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // GETDEL
  server.tool(
    'redis_getdel',
    'Get the value of a key and delete it.',
    {
      key: z.string().describe('The key to get and delete'),
    },
    async ({ key }) => {
      try {
        const result = await client.getdel(key);
        return formatResponse({ key, value: result, deleted: result !== null });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // SETNX
  server.tool(
    'redis_setnx',
    'Set the value of a key only if the key does not exist.',
    {
      key: z.string().describe('The key to set'),
      value: z.string().describe('The value to set'),
    },
    async ({ key, value }) => {
      try {
        const result = await client.setnx(key, value);
        return formatResponse({ key, set: result === 1 });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // SETEX
  server.tool(
    'redis_setex',
    'Set the value and expiration (in seconds) of a key.',
    {
      key: z.string().describe('The key to set'),
      seconds: z.number().int().positive().describe('Expiration time in seconds'),
      value: z.string().describe('The value to set'),
    },
    async ({ key, seconds, value }) => {
      try {
        const result = await client.setex(key, seconds, value);
        return formatResponse({ success: true, key, result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // PSETEX
  server.tool(
    'redis_psetex',
    'Set the value and expiration (in milliseconds) of a key.',
    {
      key: z.string().describe('The key to set'),
      milliseconds: z.number().int().positive().describe('Expiration time in milliseconds'),
      value: z.string().describe('The value to set'),
    },
    async ({ key, milliseconds, value }) => {
      try {
        const result = await client.psetex(key, milliseconds, value);
        return formatResponse({ success: true, key, result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // MSETNX
  server.tool(
    'redis_msetnx',
    'Set multiple keys to multiple values, only if none of the keys exist.',
    {
      keyValues: z.record(z.string(), z.string()).describe('Object of key-value pairs to set'),
    },
    async ({ keyValues }) => {
      try {
        const result = await client.msetnx(keyValues as Record<string, string>);
        return formatResponse({ success: result === 1, allKeysSet: result === 1 });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // GETSET (deprecated but still useful)
  server.tool(
    'redis_getset',
    'Atomically set a key to a value and return the old value.',
    {
      key: z.string().describe('The key to set'),
      value: z.string().describe('The new value'),
    },
    async ({ key, value }) => {
      try {
        const result = await client.getset(key, value);
        return formatResponse({ key, oldValue: result, newValue: value });
      } catch (error) {
        return formatError(error);
      }
    }
  );
}
