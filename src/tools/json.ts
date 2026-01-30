/**
 * JSON Tools for Redis MCP Server
 *
 * MCP tools for RedisJSON operations.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { RedisClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register all JSON-related tools
 */
export function registerJsonTools(server: McpServer, client: RedisClient): void {
  // JSON.SET
  server.tool(
    'redis_json_set',
    'Set a JSON value at a path.',
    {
      key: z.string().describe('The key'),
      path: z.string().describe('JSONPath expression ($ for root)'),
      value: z.unknown().describe('The JSON value to set'),
      nx: z.boolean().optional().describe('Only set if path does not exist'),
      xx: z.boolean().optional().describe('Only set if path exists'),
    },
    async ({ key, path, value, nx, xx }) => {
      try {
        const result = await client.jsonSet(key, path, value, { nx, xx });
        return formatResponse({ success: result === 'OK', key, path });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // JSON.GET
  server.tool(
    'redis_json_get',
    'Get the JSON value at one or more paths.',
    {
      key: z.string().describe('The key'),
      paths: z.array(z.string()).optional().describe('JSONPath expressions (default: $)'),
    },
    async ({ key, paths }) => {
      try {
        const result = await client.jsonGet(key, paths);
        return formatResponse({ key, value: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // JSON.MGET
  server.tool(
    'redis_json_mget',
    'Get a JSON value from multiple keys at a path.',
    {
      keys: z.array(z.string()).min(1).describe('The keys'),
      path: z.string().describe('JSONPath expression'),
    },
    async ({ keys, path }) => {
      try {
        const result = await client.jsonMget(keys, path);
        const values: Record<string, unknown> = {};
        keys.forEach((k, i) => {
          values[k] = result[i];
        });
        return formatResponse({ path, values });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // JSON.DEL
  server.tool(
    'redis_json_del',
    'Delete a JSON value at a path.',
    {
      key: z.string().describe('The key'),
      path: z.string().optional().describe('JSONPath expression (default: $)'),
    },
    async ({ key, path }) => {
      try {
        const result = await client.jsonDel(key, path);
        return formatResponse({ key, path, deleted: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // JSON.TYPE
  server.tool(
    'redis_json_type',
    'Get the type of a JSON value at a path.',
    {
      key: z.string().describe('The key'),
      path: z.string().optional().describe('JSONPath expression'),
    },
    async ({ key, path }) => {
      try {
        const result = await client.jsonType(key, path);
        return formatResponse({ key, path, type: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // JSON.STRLEN
  server.tool(
    'redis_json_strlen',
    'Get the length of a JSON string value.',
    {
      key: z.string().describe('The key'),
      path: z.string().optional().describe('JSONPath expression'),
    },
    async ({ key, path }) => {
      try {
        const result = await client.jsonStrlen(key, path);
        return formatResponse({ key, path, length: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // JSON.STRAPPEND
  server.tool(
    'redis_json_strappend',
    'Append a string to a JSON string value.',
    {
      key: z.string().describe('The key'),
      value: z.string().describe('String to append'),
      path: z.string().optional().describe('JSONPath expression'),
    },
    async ({ key, value, path }) => {
      try {
        const result = await client.jsonStrappend(key, value, path);
        return formatResponse({ key, path, newLength: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // JSON.ARRLEN
  server.tool(
    'redis_json_arrlen',
    'Get the length of a JSON array.',
    {
      key: z.string().describe('The key'),
      path: z.string().optional().describe('JSONPath expression'),
    },
    async ({ key, path }) => {
      try {
        const result = await client.jsonArrlen(key, path);
        return formatResponse({ key, path, length: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // JSON.ARRINDEX
  server.tool(
    'redis_json_arrindex',
    'Find the index of a value in a JSON array.',
    {
      key: z.string().describe('The key'),
      path: z.string().describe('JSONPath expression'),
      value: z.unknown().describe('Value to find'),
      start: z.number().int().optional().describe('Start index'),
      stop: z.number().int().optional().describe('Stop index'),
    },
    async ({ key, path, value, start, stop }) => {
      try {
        const result = await client.jsonArrindex(key, path, value, start, stop);
        return formatResponse({ key, path, index: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // JSON.ARRINSERT
  server.tool(
    'redis_json_arrinsert',
    'Insert values into a JSON array at a given index.',
    {
      key: z.string().describe('The key'),
      path: z.string().describe('JSONPath expression'),
      index: z.number().int().describe('Index to insert at'),
      values: z.array(z.unknown()).min(1).describe('Values to insert'),
    },
    async ({ key, path, index, values }) => {
      try {
        const result = await client.jsonArrinsert(key, path, index, values);
        return formatResponse({ key, path, newLength: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // JSON.ARRAPPEND
  server.tool(
    'redis_json_arrappend',
    'Append values to a JSON array.',
    {
      key: z.string().describe('The key'),
      path: z.string().describe('JSONPath expression'),
      values: z.array(z.unknown()).min(1).describe('Values to append'),
    },
    async ({ key, path, values }) => {
      try {
        const result = await client.jsonArrappend(key, path, values);
        return formatResponse({ key, path, newLength: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // JSON.ARRPOP
  server.tool(
    'redis_json_arrpop',
    'Pop an element from a JSON array.',
    {
      key: z.string().describe('The key'),
      path: z.string().optional().describe('JSONPath expression'),
      index: z.number().int().optional().describe('Index to pop (default: -1, last element)'),
    },
    async ({ key, path, index }) => {
      try {
        const result = await client.jsonArrpop(key, path, index);
        return formatResponse({ key, path, popped: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // JSON.ARRTRIM
  server.tool(
    'redis_json_arrtrim',
    'Trim a JSON array to a specified range.',
    {
      key: z.string().describe('The key'),
      path: z.string().describe('JSONPath expression'),
      start: z.number().int().describe('Start index'),
      stop: z.number().int().describe('Stop index (inclusive)'),
    },
    async ({ key, path, start, stop }) => {
      try {
        const result = await client.jsonArrtrim(key, path, start, stop);
        return formatResponse({ key, path, newLength: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // JSON.OBJKEYS
  server.tool(
    'redis_json_objkeys',
    'Get the keys of a JSON object.',
    {
      key: z.string().describe('The key'),
      path: z.string().optional().describe('JSONPath expression'),
    },
    async ({ key, path }) => {
      try {
        const result = await client.jsonObjkeys(key, path);
        return formatResponse({ key, path, keys: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // JSON.OBJLEN
  server.tool(
    'redis_json_objlen',
    'Get the number of keys in a JSON object.',
    {
      key: z.string().describe('The key'),
      path: z.string().optional().describe('JSONPath expression'),
    },
    async ({ key, path }) => {
      try {
        const result = await client.jsonObjlen(key, path);
        return formatResponse({ key, path, length: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // JSON.NUMINCRBY
  server.tool(
    'redis_json_numincrby',
    'Increment a JSON number value.',
    {
      key: z.string().describe('The key'),
      path: z.string().describe('JSONPath expression'),
      increment: z.number().describe('Amount to increment by'),
    },
    async ({ key, path, increment }) => {
      try {
        const result = await client.jsonNumincrby(key, path, increment);
        return formatResponse({ key, path, newValue: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // JSON.NUMMULTBY
  server.tool(
    'redis_json_nummultby',
    'Multiply a JSON number value.',
    {
      key: z.string().describe('The key'),
      path: z.string().describe('JSONPath expression'),
      multiplier: z.number().describe('Multiplier'),
    },
    async ({ key, path, multiplier }) => {
      try {
        const result = await client.jsonNummultby(key, path, multiplier);
        return formatResponse({ key, path, newValue: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // JSON.TOGGLE
  server.tool(
    'redis_json_toggle',
    'Toggle a JSON boolean value.',
    {
      key: z.string().describe('The key'),
      path: z.string().describe('JSONPath expression'),
    },
    async ({ key, path }) => {
      try {
        const result = await client.jsonToggle(key, path);
        return formatResponse({ key, path, newValue: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // JSON.CLEAR
  server.tool(
    'redis_json_clear',
    'Clear all values in a JSON array or object.',
    {
      key: z.string().describe('The key'),
      path: z.string().optional().describe('JSONPath expression'),
    },
    async ({ key, path }) => {
      try {
        const result = await client.jsonClear(key, path);
        return formatResponse({ key, path, cleared: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // JSON.MERGE
  server.tool(
    'redis_json_merge',
    'Merge a JSON value into the document at a path.',
    {
      key: z.string().describe('The key'),
      path: z.string().describe('JSONPath expression'),
      value: z.unknown().describe('JSON value to merge'),
    },
    async ({ key, path, value }) => {
      try {
        const result = await client.jsonMerge(key, path, value);
        return formatResponse({ success: true, key, path, result });
      } catch (error) {
        return formatError(error);
      }
    }
  );
}
