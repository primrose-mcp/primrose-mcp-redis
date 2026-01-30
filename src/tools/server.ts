/**
 * Server Tools for Redis MCP Server
 *
 * MCP tools for Redis server operations.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { RedisClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register all server-related tools
 */
export function registerServerTools(server: McpServer, client: RedisClient): void {
  // INFO
  server.tool(
    'redis_info',
    'Get information and statistics about the server.',
    {
      section: z.string().optional().describe('Specific section (server, clients, memory, stats, replication, cpu, keyspace, etc.)'),
    },
    async ({ section }) => {
      try {
        const result = await client.info(section);
        return formatResponse({ section: section || 'all', info: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // DBSIZE
  server.tool(
    'redis_dbsize',
    'Get the number of keys in the currently selected database.',
    {},
    async () => {
      try {
        const result = await client.dbsize();
        return formatResponse({ keyCount: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // FLUSHDB
  server.tool(
    'redis_flushdb',
    'Delete all keys in the current database. Use with caution!',
    {
      async: z.boolean().optional().describe('Flush asynchronously'),
    },
    async ({ async: isAsync }) => {
      try {
        const result = await client.flushdb(isAsync);
        return formatResponse({ success: true, result, async: isAsync });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // FLUSHALL
  server.tool(
    'redis_flushall',
    'Delete all keys in all databases. Use with extreme caution!',
    {
      async: z.boolean().optional().describe('Flush asynchronously'),
    },
    async ({ async: isAsync }) => {
      try {
        const result = await client.flushall(isAsync);
        return formatResponse({ success: true, result, async: isAsync });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // TIME
  server.tool(
    'redis_time',
    'Get the current server time.',
    {},
    async () => {
      try {
        const result = await client.time();
        const timestamp = Number.parseInt(result[0], 10);
        const microseconds = Number.parseInt(result[1], 10);
        return formatResponse({
          unixSeconds: timestamp,
          microseconds,
          isoDate: new Date(timestamp * 1000).toISOString(),
        });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // PING
  server.tool(
    'redis_ping',
    'Test the connection to the server.',
    {
      message: z.string().optional().describe('Optional message to echo back'),
    },
    async ({ message }) => {
      try {
        const result = await client.ping(message);
        return formatResponse({ response: result, connected: true });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ECHO
  server.tool(
    'redis_echo',
    'Echo the given message back.',
    {
      message: z.string().describe('Message to echo'),
    },
    async ({ message }) => {
      try {
        const result = await client.echo(message);
        return formatResponse({ echo: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );
}
