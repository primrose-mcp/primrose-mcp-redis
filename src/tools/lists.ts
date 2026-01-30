/**
 * List Tools for Redis MCP Server
 *
 * MCP tools for Redis list operations.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { RedisClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register all list-related tools
 */
export function registerListTools(server: McpServer, client: RedisClient): void {
  // LPUSH
  server.tool(
    'redis_lpush',
    'Prepend one or more elements to a list. Creates the list if it does not exist.',
    {
      key: z.string().describe('The list key'),
      elements: z.array(z.string()).min(1).describe('Elements to prepend'),
    },
    async ({ key, elements }) => {
      try {
        const result = await client.lpush(key, elements);
        return formatResponse({ key, listLength: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // RPUSH
  server.tool(
    'redis_rpush',
    'Append one or more elements to a list. Creates the list if it does not exist.',
    {
      key: z.string().describe('The list key'),
      elements: z.array(z.string()).min(1).describe('Elements to append'),
    },
    async ({ key, elements }) => {
      try {
        const result = await client.rpush(key, elements);
        return formatResponse({ key, listLength: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // LPOP
  server.tool(
    'redis_lpop',
    'Remove and return the first element(s) from a list.',
    {
      key: z.string().describe('The list key'),
      count: z.number().int().positive().optional().describe('Number of elements to pop'),
    },
    async ({ key, count }) => {
      try {
        const result = await client.lpop(key, count);
        return formatResponse({ key, elements: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // RPOP
  server.tool(
    'redis_rpop',
    'Remove and return the last element(s) from a list.',
    {
      key: z.string().describe('The list key'),
      count: z.number().int().positive().optional().describe('Number of elements to pop'),
    },
    async ({ key, count }) => {
      try {
        const result = await client.rpop(key, count);
        return formatResponse({ key, elements: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // LLEN
  server.tool(
    'redis_llen',
    'Get the length of a list.',
    {
      key: z.string().describe('The list key'),
    },
    async ({ key }) => {
      try {
        const result = await client.llen(key);
        return formatResponse({ key, length: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // LINDEX
  server.tool(
    'redis_lindex',
    'Get an element from a list by its index.',
    {
      key: z.string().describe('The list key'),
      index: z.number().int().describe('Index (0-based, negative values count from end)'),
    },
    async ({ key, index }) => {
      try {
        const result = await client.lindex(key, index);
        return formatResponse({ key, index, element: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // LRANGE
  server.tool(
    'redis_lrange',
    'Get a range of elements from a list.',
    {
      key: z.string().describe('The list key'),
      start: z.number().int().describe('Start index (0-based, negative values count from end)'),
      stop: z.number().int().describe('Stop index (inclusive, negative values count from end)'),
    },
    async ({ key, start, stop }) => {
      try {
        const result = await client.lrange(key, start, stop);
        return formatResponse({ key, elements: result, count: result.length });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // LSET
  server.tool(
    'redis_lset',
    'Set the value of an element in a list by its index.',
    {
      key: z.string().describe('The list key'),
      index: z.number().int().describe('Index of the element to set'),
      element: z.string().describe('The new value'),
    },
    async ({ key, index, element }) => {
      try {
        const result = await client.lset(key, index, element);
        return formatResponse({ success: true, key, index, result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // LREM
  server.tool(
    'redis_lrem',
    'Remove elements from a list. Count > 0: remove from head; count < 0: remove from tail; count = 0: remove all.',
    {
      key: z.string().describe('The list key'),
      count: z.number().int().describe('Number of elements to remove'),
      element: z.string().describe('The element to remove'),
    },
    async ({ key, count, element }) => {
      try {
        const result = await client.lrem(key, count, element);
        return formatResponse({ key, removed: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // LTRIM
  server.tool(
    'redis_ltrim',
    'Trim a list to the specified range.',
    {
      key: z.string().describe('The list key'),
      start: z.number().int().describe('Start index'),
      stop: z.number().int().describe('Stop index (inclusive)'),
    },
    async ({ key, start, stop }) => {
      try {
        const result = await client.ltrim(key, start, stop);
        return formatResponse({ success: true, key, result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // LINSERT
  server.tool(
    'redis_linsert',
    'Insert an element before or after another element in a list.',
    {
      key: z.string().describe('The list key'),
      position: z.enum(['BEFORE', 'AFTER']).describe('Insert position relative to pivot'),
      pivot: z.string().describe('The pivot element'),
      element: z.string().describe('The element to insert'),
    },
    async ({ key, position, pivot, element }) => {
      try {
        const result = await client.linsert(key, position, pivot, element);
        return formatResponse({ key, listLength: result, inserted: result !== -1 });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // LMOVE
  server.tool(
    'redis_lmove',
    'Atomically pop an element from one list and push it to another.',
    {
      source: z.string().describe('Source list key'),
      destination: z.string().describe('Destination list key'),
      whereFrom: z.enum(['LEFT', 'RIGHT']).describe('Which end to pop from'),
      whereTo: z.enum(['LEFT', 'RIGHT']).describe('Which end to push to'),
    },
    async ({ source, destination, whereFrom, whereTo }) => {
      try {
        const result = await client.lmove(source, destination, whereFrom, whereTo);
        return formatResponse({ source, destination, element: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // LPOS
  server.tool(
    'redis_lpos',
    'Return the index of matching elements in a list.',
    {
      key: z.string().describe('The list key'),
      element: z.string().describe('The element to find'),
      rank: z.number().int().optional().describe('Return the Nth matching element (1-based, negative from end)'),
      count: z.number().int().positive().optional().describe('Return positions of multiple matches'),
      maxlen: z.number().int().positive().optional().describe('Limit the search to first N elements'),
    },
    async ({ key, element, rank, count, maxlen }) => {
      try {
        const result = await client.lpos(key, element, { rank, count, maxlen });
        return formatResponse({ key, element, positions: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // LPUSHX
  server.tool(
    'redis_lpushx',
    'Prepend elements to a list only if the list exists.',
    {
      key: z.string().describe('The list key'),
      elements: z.array(z.string()).min(1).describe('Elements to prepend'),
    },
    async ({ key, elements }) => {
      try {
        const result = await client.lpushx(key, elements);
        return formatResponse({ key, listLength: result, pushed: result > 0 });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // RPUSHX
  server.tool(
    'redis_rpushx',
    'Append elements to a list only if the list exists.',
    {
      key: z.string().describe('The list key'),
      elements: z.array(z.string()).min(1).describe('Elements to append'),
    },
    async ({ key, elements }) => {
      try {
        const result = await client.rpushx(key, elements);
        return formatResponse({ key, listLength: result, pushed: result > 0 });
      } catch (error) {
        return formatError(error);
      }
    }
  );
}
