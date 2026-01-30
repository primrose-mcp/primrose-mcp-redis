/**
 * Stream Tools for Redis MCP Server
 *
 * MCP tools for Redis stream operations.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { RedisClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register all stream-related tools
 */
export function registerStreamTools(server: McpServer, client: RedisClient): void {
  // XADD
  server.tool(
    'redis_xadd',
    'Append a message to a stream.',
    {
      key: z.string().describe('The stream key'),
      id: z.string().describe('Message ID (* for auto-generated)'),
      fields: z.record(z.string(), z.string()).describe('Field-value pairs for the message'),
      nomkstream: z.boolean().optional().describe("Don't create stream if it doesn't exist"),
      maxlen: z.number().int().positive().optional().describe('Cap stream length'),
      minid: z.string().optional().describe('Minimum ID to keep'),
      approximate: z.boolean().optional().describe('Allow approximate trimming'),
      limit: z.number().int().positive().optional().describe('Maximum entries to evict'),
    },
    async ({ key, id, fields, nomkstream, maxlen, minid, approximate, limit }) => {
      try {
        const result = await client.xadd(key, id, fields as Record<string, string>, { nomkstream, maxlen, minid, approximate, limit });
        return formatResponse({ key, messageId: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // XLEN
  server.tool(
    'redis_xlen',
    'Get the number of entries in a stream.',
    {
      key: z.string().describe('The stream key'),
    },
    async ({ key }) => {
      try {
        const result = await client.xlen(key);
        return formatResponse({ key, length: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // XRANGE
  server.tool(
    'redis_xrange',
    'Read a range of entries from a stream.',
    {
      key: z.string().describe('The stream key'),
      start: z.string().describe('Start ID (- for minimum)'),
      end: z.string().describe('End ID (+ for maximum)'),
      count: z.number().int().positive().optional().describe('Maximum entries to return'),
    },
    async ({ key, start, end, count }) => {
      try {
        const result = await client.xrange(key, start, end, count);
        return formatResponse({ key, entries: result, count: result.length });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // XREVRANGE
  server.tool(
    'redis_xrevrange',
    'Read a range of entries from a stream in reverse order.',
    {
      key: z.string().describe('The stream key'),
      end: z.string().describe('End ID (+ for maximum)'),
      start: z.string().describe('Start ID (- for minimum)'),
      count: z.number().int().positive().optional().describe('Maximum entries to return'),
    },
    async ({ key, end, start, count }) => {
      try {
        const result = await client.xrevrange(key, end, start, count);
        return formatResponse({ key, entries: result, count: result.length });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // XDEL
  server.tool(
    'redis_xdel',
    'Remove entries from a stream.',
    {
      key: z.string().describe('The stream key'),
      ids: z.array(z.string()).min(1).describe('Message IDs to delete'),
    },
    async ({ key, ids }) => {
      try {
        const result = await client.xdel(key, ids);
        return formatResponse({ key, deleted: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // XTRIM
  server.tool(
    'redis_xtrim',
    'Trim a stream to a specified length or minimum ID.',
    {
      key: z.string().describe('The stream key'),
      maxlen: z.number().int().positive().optional().describe('Maximum length'),
      minid: z.string().optional().describe('Minimum ID to keep'),
      approximate: z.boolean().optional().describe('Allow approximate trimming'),
      limit: z.number().int().positive().optional().describe('Maximum entries to evict'),
    },
    async ({ key, maxlen, minid, approximate, limit }) => {
      try {
        const result = await client.xtrim(key, { maxlen, minid, approximate, limit });
        return formatResponse({ key, trimmed: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // XINFO
  server.tool(
    'redis_xinfo',
    'Get information about a stream, consumer groups, or consumers.',
    {
      subcommand: z.enum(['STREAM', 'GROUPS', 'CONSUMERS']).describe('Info subcommand'),
      key: z.string().describe('The stream key'),
      group: z.string().optional().describe('Consumer group name (required for CONSUMERS)'),
    },
    async ({ subcommand, key, group }) => {
      try {
        const result = await client.xinfo(subcommand, key, group);
        return formatResponse({ key, subcommand, info: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // XGROUP CREATE
  server.tool(
    'redis_xgroup_create',
    'Create a consumer group for a stream.',
    {
      key: z.string().describe('The stream key'),
      group: z.string().describe('Consumer group name'),
      id: z.string().describe('Starting ID ($ for new messages only, 0 for all)'),
      mkstream: z.boolean().optional().describe('Create stream if it does not exist'),
    },
    async ({ key, group, id, mkstream }) => {
      try {
        const result = await client.xgroupCreate(key, group, id, { mkstream });
        return formatResponse({ success: true, key, group, result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // XGROUP DESTROY
  server.tool(
    'redis_xgroup_destroy',
    'Destroy a consumer group.',
    {
      key: z.string().describe('The stream key'),
      group: z.string().describe('Consumer group name'),
    },
    async ({ key, group }) => {
      try {
        const result = await client.xgroupDestroy(key, group);
        return formatResponse({ key, group, destroyed: result === 1 });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // XGROUP SETID
  server.tool(
    'redis_xgroup_setid',
    'Set the last delivered ID of a consumer group.',
    {
      key: z.string().describe('The stream key'),
      group: z.string().describe('Consumer group name'),
      id: z.string().describe('New last delivered ID'),
    },
    async ({ key, group, id }) => {
      try {
        const result = await client.xgroupSetId(key, group, id);
        return formatResponse({ success: true, key, group, id, result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // XGROUP CREATECONSUMER
  server.tool(
    'redis_xgroup_createconsumer',
    'Create a consumer in a consumer group.',
    {
      key: z.string().describe('The stream key'),
      group: z.string().describe('Consumer group name'),
      consumer: z.string().describe('Consumer name'),
    },
    async ({ key, group, consumer }) => {
      try {
        const result = await client.xgroupCreateConsumer(key, group, consumer);
        return formatResponse({ key, group, consumer, created: result === 1 });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // XGROUP DELCONSUMER
  server.tool(
    'redis_xgroup_delconsumer',
    'Delete a consumer from a consumer group.',
    {
      key: z.string().describe('The stream key'),
      group: z.string().describe('Consumer group name'),
      consumer: z.string().describe('Consumer name'),
    },
    async ({ key, group, consumer }) => {
      try {
        const result = await client.xgroupDelConsumer(key, group, consumer);
        return formatResponse({ key, group, consumer, pendingMessages: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // XACK
  server.tool(
    'redis_xack',
    'Acknowledge one or more messages as processed.',
    {
      key: z.string().describe('The stream key'),
      group: z.string().describe('Consumer group name'),
      ids: z.array(z.string()).min(1).describe('Message IDs to acknowledge'),
    },
    async ({ key, group, ids }) => {
      try {
        const result = await client.xack(key, group, ids);
        return formatResponse({ key, group, acknowledged: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // XPENDING
  server.tool(
    'redis_xpending',
    'Get information about pending messages in a consumer group.',
    {
      key: z.string().describe('The stream key'),
      group: z.string().describe('Consumer group name'),
      start: z.string().optional().describe('Start ID'),
      end: z.string().optional().describe('End ID'),
      count: z.number().int().positive().optional().describe('Maximum entries'),
      consumer: z.string().optional().describe('Filter by consumer'),
      idle: z.number().int().positive().optional().describe('Filter by minimum idle time (ms)'),
    },
    async ({ key, group, start, end, count, consumer, idle }) => {
      try {
        const result = await client.xpending(key, group, { start, end, count, consumer, idle });
        return formatResponse({ key, group, pending: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );
}
