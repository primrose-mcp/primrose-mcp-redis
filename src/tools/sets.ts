/**
 * Set Tools for Redis MCP Server
 *
 * MCP tools for Redis set operations.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { RedisClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register all set-related tools
 */
export function registerSetTools(server: McpServer, client: RedisClient): void {
  // SADD
  server.tool(
    'redis_sadd',
    'Add one or more members to a set.',
    {
      key: z.string().describe('The set key'),
      members: z.array(z.string()).min(1).describe('Members to add'),
    },
    async ({ key, members }) => {
      try {
        const result = await client.sadd(key, members);
        return formatResponse({ key, added: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // SREM
  server.tool(
    'redis_srem',
    'Remove one or more members from a set.',
    {
      key: z.string().describe('The set key'),
      members: z.array(z.string()).min(1).describe('Members to remove'),
    },
    async ({ key, members }) => {
      try {
        const result = await client.srem(key, members);
        return formatResponse({ key, removed: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // SMEMBERS
  server.tool(
    'redis_smembers',
    'Get all members in a set.',
    {
      key: z.string().describe('The set key'),
    },
    async ({ key }) => {
      try {
        const result = await client.smembers(key);
        return formatResponse({ key, members: result, count: result.length });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // SCARD
  server.tool(
    'redis_scard',
    'Get the number of members in a set.',
    {
      key: z.string().describe('The set key'),
    },
    async ({ key }) => {
      try {
        const result = await client.scard(key);
        return formatResponse({ key, cardinality: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // SISMEMBER
  server.tool(
    'redis_sismember',
    'Check if a member exists in a set.',
    {
      key: z.string().describe('The set key'),
      member: z.string().describe('The member to check'),
    },
    async ({ key, member }) => {
      try {
        const result = await client.sismember(key, member);
        return formatResponse({ key, member, isMember: result === 1 });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // SMISMEMBER
  server.tool(
    'redis_smismember',
    'Check if multiple members exist in a set.',
    {
      key: z.string().describe('The set key'),
      members: z.array(z.string()).min(1).describe('Members to check'),
    },
    async ({ key, members }) => {
      try {
        const result = await client.smismember(key, members);
        const membership: Record<string, boolean> = {};
        members.forEach((m, i) => {
          membership[m] = result[i] === 1;
        });
        return formatResponse({ key, membership });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // SPOP
  server.tool(
    'redis_spop',
    'Remove and return one or more random members from a set.',
    {
      key: z.string().describe('The set key'),
      count: z.number().int().positive().optional().describe('Number of members to pop'),
    },
    async ({ key, count }) => {
      try {
        const result = await client.spop(key, count);
        return formatResponse({ key, members: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // SRANDMEMBER
  server.tool(
    'redis_srandmember',
    'Get one or more random members from a set without removing them.',
    {
      key: z.string().describe('The set key'),
      count: z.number().int().optional().describe('Number of members to return (negative allows duplicates)'),
    },
    async ({ key, count }) => {
      try {
        const result = await client.srandmember(key, count);
        return formatResponse({ key, members: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // SMOVE
  server.tool(
    'redis_smove',
    'Move a member from one set to another.',
    {
      source: z.string().describe('Source set key'),
      destination: z.string().describe('Destination set key'),
      member: z.string().describe('The member to move'),
    },
    async ({ source, destination, member }) => {
      try {
        const result = await client.smove(source, destination, member);
        return formatResponse({ source, destination, member, moved: result === 1 });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // SINTER
  server.tool(
    'redis_sinter',
    'Get the intersection of multiple sets.',
    {
      keys: z.array(z.string()).min(1).describe('Set keys to intersect'),
    },
    async ({ keys }) => {
      try {
        const result = await client.sinter(keys);
        return formatResponse({ keys, intersection: result, count: result.length });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // SINTERSTORE
  server.tool(
    'redis_sinterstore',
    'Store the intersection of multiple sets in a new set.',
    {
      destination: z.string().describe('Destination set key'),
      keys: z.array(z.string()).min(1).describe('Set keys to intersect'),
    },
    async ({ destination, keys }) => {
      try {
        const result = await client.sinterstore(destination, keys);
        return formatResponse({ destination, keys, stored: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // SINTERCARD
  server.tool(
    'redis_sintercard',
    'Get the cardinality (number of members) of the intersection of multiple sets.',
    {
      keys: z.array(z.string()).min(1).describe('Set keys to intersect'),
      limit: z.number().int().positive().optional().describe('Stop when reaching this count'),
    },
    async ({ keys, limit }) => {
      try {
        const result = await client.sintercard(keys, limit);
        return formatResponse({ keys, cardinality: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // SUNION
  server.tool(
    'redis_sunion',
    'Get the union of multiple sets.',
    {
      keys: z.array(z.string()).min(1).describe('Set keys to union'),
    },
    async ({ keys }) => {
      try {
        const result = await client.sunion(keys);
        return formatResponse({ keys, union: result, count: result.length });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // SUNIONSTORE
  server.tool(
    'redis_sunionstore',
    'Store the union of multiple sets in a new set.',
    {
      destination: z.string().describe('Destination set key'),
      keys: z.array(z.string()).min(1).describe('Set keys to union'),
    },
    async ({ destination, keys }) => {
      try {
        const result = await client.sunionstore(destination, keys);
        return formatResponse({ destination, keys, stored: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // SDIFF
  server.tool(
    'redis_sdiff',
    'Get the difference between the first set and all successive sets.',
    {
      keys: z.array(z.string()).min(1).describe('Set keys (first is the base set)'),
    },
    async ({ keys }) => {
      try {
        const result = await client.sdiff(keys);
        return formatResponse({ keys, difference: result, count: result.length });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // SDIFFSTORE
  server.tool(
    'redis_sdiffstore',
    'Store the difference of multiple sets in a new set.',
    {
      destination: z.string().describe('Destination set key'),
      keys: z.array(z.string()).min(1).describe('Set keys (first is the base set)'),
    },
    async ({ destination, keys }) => {
      try {
        const result = await client.sdiffstore(destination, keys);
        return formatResponse({ destination, keys, stored: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // SSCAN
  server.tool(
    'redis_sscan',
    'Incrementally iterate over members of a set.',
    {
      key: z.string().describe('The set key'),
      cursor: z.number().int().min(0).describe('Cursor position (start with 0)'),
      match: z.string().optional().describe('Pattern to match members'),
      count: z.number().int().positive().optional().describe('Hint for number of elements to return'),
    },
    async ({ key, cursor, match, count }) => {
      try {
        const result = await client.sscan(key, cursor, { match, count });
        return formatResponse({ key, nextCursor: result[0], members: result[1], done: result[0] === '0' });
      } catch (error) {
        return formatError(error);
      }
    }
  );
}
