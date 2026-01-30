/**
 * Hash Tools for Redis MCP Server
 *
 * MCP tools for Redis hash operations.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { RedisClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register all hash-related tools
 */
export function registerHashTools(server: McpServer, client: RedisClient): void {
  // HGET
  server.tool(
    'redis_hget',
    'Get the value of a hash field.',
    {
      key: z.string().describe('The hash key'),
      field: z.string().describe('The field to get'),
    },
    async ({ key, field }) => {
      try {
        const result = await client.hget(key, field);
        return formatResponse({ key, field, value: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // HSET
  server.tool(
    'redis_hset',
    'Set one or more hash fields to their values.',
    {
      key: z.string().describe('The hash key'),
      fieldValues: z.record(z.string(), z.string()).describe('Object of field-value pairs to set'),
    },
    async ({ key, fieldValues }) => {
      try {
        const result = await client.hset(key, fieldValues as Record<string, string>);
        return formatResponse({ key, fieldsAdded: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // HMSET
  server.tool(
    'redis_hmset',
    'Set multiple hash fields to multiple values (deprecated, use HSET).',
    {
      key: z.string().describe('The hash key'),
      fieldValues: z.record(z.string(), z.string()).describe('Object of field-value pairs to set'),
    },
    async ({ key, fieldValues }) => {
      try {
        const result = await client.hmset(key, fieldValues as Record<string, string>);
        return formatResponse({ success: true, key, result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // HMGET
  server.tool(
    'redis_hmget',
    'Get the values of multiple hash fields.',
    {
      key: z.string().describe('The hash key'),
      fields: z.array(z.string()).min(1).describe('Array of fields to get'),
    },
    async ({ key, fields }) => {
      try {
        const result = await client.hmget(key, fields);
        const values: Record<string, string | null> = {};
        fields.forEach((field, i) => {
          values[field] = result[i];
        });
        return formatResponse({ key, values });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // HGETALL
  server.tool(
    'redis_hgetall',
    'Get all fields and values in a hash.',
    {
      key: z.string().describe('The hash key'),
    },
    async ({ key }) => {
      try {
        const result = await client.hgetall(key);
        return formatResponse({ key, fields: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // HDEL
  server.tool(
    'redis_hdel',
    'Delete one or more hash fields.',
    {
      key: z.string().describe('The hash key'),
      fields: z.array(z.string()).min(1).describe('Array of fields to delete'),
    },
    async ({ key, fields }) => {
      try {
        const result = await client.hdel(key, fields);
        return formatResponse({ key, fieldsDeleted: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // HEXISTS
  server.tool(
    'redis_hexists',
    'Check if a hash field exists.',
    {
      key: z.string().describe('The hash key'),
      field: z.string().describe('The field to check'),
    },
    async ({ key, field }) => {
      try {
        const result = await client.hexists(key, field);
        return formatResponse({ key, field, exists: result === 1 });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // HKEYS
  server.tool(
    'redis_hkeys',
    'Get all field names in a hash.',
    {
      key: z.string().describe('The hash key'),
    },
    async ({ key }) => {
      try {
        const result = await client.hkeys(key);
        return formatResponse({ key, fields: result, count: result.length });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // HVALS
  server.tool(
    'redis_hvals',
    'Get all values in a hash.',
    {
      key: z.string().describe('The hash key'),
    },
    async ({ key }) => {
      try {
        const result = await client.hvals(key);
        return formatResponse({ key, values: result, count: result.length });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // HLEN
  server.tool(
    'redis_hlen',
    'Get the number of fields in a hash.',
    {
      key: z.string().describe('The hash key'),
    },
    async ({ key }) => {
      try {
        const result = await client.hlen(key);
        return formatResponse({ key, length: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // HINCRBY
  server.tool(
    'redis_hincrby',
    'Increment the integer value of a hash field by the given amount.',
    {
      key: z.string().describe('The hash key'),
      field: z.string().describe('The field to increment'),
      increment: z.number().int().describe('The amount to increment by'),
    },
    async ({ key, field, increment }) => {
      try {
        const result = await client.hincrby(key, field, increment);
        return formatResponse({ key, field, value: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // HINCRBYFLOAT
  server.tool(
    'redis_hincrbyfloat',
    'Increment the floating point value of a hash field by the given amount.',
    {
      key: z.string().describe('The hash key'),
      field: z.string().describe('The field to increment'),
      increment: z.number().describe('The amount to increment by'),
    },
    async ({ key, field, increment }) => {
      try {
        const result = await client.hincrbyfloat(key, field, increment);
        return formatResponse({ key, field, value: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // HSTRLEN
  server.tool(
    'redis_hstrlen',
    'Get the length of the value of a hash field.',
    {
      key: z.string().describe('The hash key'),
      field: z.string().describe('The field'),
    },
    async ({ key, field }) => {
      try {
        const result = await client.hstrlen(key, field);
        return formatResponse({ key, field, length: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // HSETNX
  server.tool(
    'redis_hsetnx',
    'Set the value of a hash field only if it does not exist.',
    {
      key: z.string().describe('The hash key'),
      field: z.string().describe('The field to set'),
      value: z.string().describe('The value to set'),
    },
    async ({ key, field, value }) => {
      try {
        const result = await client.hsetnx(key, field, value);
        return formatResponse({ key, field, set: result === 1 });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // HSCAN
  server.tool(
    'redis_hscan',
    'Incrementally iterate over hash fields and values.',
    {
      key: z.string().describe('The hash key'),
      cursor: z.number().int().min(0).describe('Cursor position (start with 0)'),
      match: z.string().optional().describe('Pattern to match fields'),
      count: z.number().int().positive().optional().describe('Hint for number of elements to return'),
    },
    async ({ key, cursor, match, count }) => {
      try {
        const result = await client.hscan(key, cursor, { match, count });
        const fields: Record<string, string> = {};
        for (let i = 0; i < result[1].length; i += 2) {
          fields[result[1][i]] = result[1][i + 1];
        }
        return formatResponse({ key, nextCursor: result[0], fields, done: result[0] === '0' });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // HRANDFIELD
  server.tool(
    'redis_hrandfield',
    'Get one or more random fields from a hash.',
    {
      key: z.string().describe('The hash key'),
      count: z.number().int().optional().describe('Number of fields to return (negative allows duplicates)'),
      withValues: z.boolean().optional().describe('Also return the values'),
    },
    async ({ key, count, withValues }) => {
      try {
        const result = await client.hrandfield(key, count, withValues);
        return formatResponse({ key, result });
      } catch (error) {
        return formatError(error);
      }
    }
  );
}
