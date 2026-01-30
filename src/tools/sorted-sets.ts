/**
 * Sorted Set Tools for Redis MCP Server
 *
 * MCP tools for Redis sorted set operations.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { RedisClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register all sorted set-related tools
 */
export function registerSortedSetTools(server: McpServer, client: RedisClient): void {
  // ZADD
  server.tool(
    'redis_zadd',
    'Add one or more members to a sorted set with scores.',
    {
      key: z.string().describe('The sorted set key'),
      members: z.array(z.object({
        score: z.number().describe('Score for the member'),
        member: z.string().describe('The member value'),
      })).min(1).describe('Array of score-member pairs'),
      nx: z.boolean().optional().describe('Only add new elements'),
      xx: z.boolean().optional().describe('Only update existing elements'),
      gt: z.boolean().optional().describe('Only update when new score > current score'),
      lt: z.boolean().optional().describe('Only update when new score < current score'),
      ch: z.boolean().optional().describe('Return number of elements changed'),
      incr: z.boolean().optional().describe('Act like ZINCRBY'),
    },
    async ({ key, members, nx, xx, gt, lt, ch, incr }) => {
      try {
        const result = await client.zadd(key, members, { nx, xx, gt, lt, ch, incr });
        return formatResponse({ key, result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ZREM
  server.tool(
    'redis_zrem',
    'Remove one or more members from a sorted set.',
    {
      key: z.string().describe('The sorted set key'),
      members: z.array(z.string()).min(1).describe('Members to remove'),
    },
    async ({ key, members }) => {
      try {
        const result = await client.zrem(key, members);
        return formatResponse({ key, removed: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ZCARD
  server.tool(
    'redis_zcard',
    'Get the number of members in a sorted set.',
    {
      key: z.string().describe('The sorted set key'),
    },
    async ({ key }) => {
      try {
        const result = await client.zcard(key);
        return formatResponse({ key, cardinality: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ZCOUNT
  server.tool(
    'redis_zcount',
    'Count members in a sorted set with scores within the given range.',
    {
      key: z.string().describe('The sorted set key'),
      min: z.union([z.number(), z.string()]).describe('Minimum score (use "-inf" for no minimum)'),
      max: z.union([z.number(), z.string()]).describe('Maximum score (use "+inf" for no maximum)'),
    },
    async ({ key, min, max }) => {
      try {
        const result = await client.zcount(key, min, max);
        return formatResponse({ key, count: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ZSCORE
  server.tool(
    'redis_zscore',
    'Get the score of a member in a sorted set.',
    {
      key: z.string().describe('The sorted set key'),
      member: z.string().describe('The member'),
    },
    async ({ key, member }) => {
      try {
        const result = await client.zscore(key, member);
        return formatResponse({ key, member, score: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ZMSCORE
  server.tool(
    'redis_zmscore',
    'Get the scores of multiple members in a sorted set.',
    {
      key: z.string().describe('The sorted set key'),
      members: z.array(z.string()).min(1).describe('The members'),
    },
    async ({ key, members }) => {
      try {
        const result = await client.zmscore(key, members);
        const scores: Record<string, string | null> = {};
        members.forEach((m, i) => {
          scores[m] = result[i];
        });
        return formatResponse({ key, scores });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ZRANK
  server.tool(
    'redis_zrank',
    'Get the rank (position) of a member in a sorted set (lowest score = 0).',
    {
      key: z.string().describe('The sorted set key'),
      member: z.string().describe('The member'),
    },
    async ({ key, member }) => {
      try {
        const result = await client.zrank(key, member);
        return formatResponse({ key, member, rank: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ZREVRANK
  server.tool(
    'redis_zrevrank',
    'Get the rank (position) of a member in a sorted set (highest score = 0).',
    {
      key: z.string().describe('The sorted set key'),
      member: z.string().describe('The member'),
    },
    async ({ key, member }) => {
      try {
        const result = await client.zrevrank(key, member);
        return formatResponse({ key, member, rank: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ZRANGE
  server.tool(
    'redis_zrange',
    'Get a range of members from a sorted set.',
    {
      key: z.string().describe('The sorted set key'),
      start: z.union([z.number(), z.string()]).describe('Start index or score/lex value'),
      stop: z.union([z.number(), z.string()]).describe('Stop index or score/lex value'),
      byscore: z.boolean().optional().describe('Interpret start/stop as scores'),
      bylex: z.boolean().optional().describe('Interpret start/stop as lexicographical values'),
      rev: z.boolean().optional().describe('Reverse the order'),
      offset: z.number().int().min(0).optional().describe('Skip this many elements'),
      count: z.number().int().optional().describe('Return at most this many elements'),
      withscores: z.boolean().optional().describe('Also return scores'),
    },
    async ({ key, start, stop, byscore, bylex, rev, offset, count, withscores }) => {
      try {
        const limit = offset !== undefined && count !== undefined ? { offset, count } : undefined;
        const result = await client.zrange(key, start, stop, { byscore, bylex, rev, limit, withscores });
        return formatResponse({ key, members: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ZREVRANGE
  server.tool(
    'redis_zrevrange',
    'Get a range of members from a sorted set in reverse order.',
    {
      key: z.string().describe('The sorted set key'),
      start: z.number().int().describe('Start index'),
      stop: z.number().int().describe('Stop index'),
      withscores: z.boolean().optional().describe('Also return scores'),
    },
    async ({ key, start, stop, withscores }) => {
      try {
        const result = await client.zrevrange(key, start, stop, withscores);
        return formatResponse({ key, members: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ZRANGEBYSCORE
  server.tool(
    'redis_zrangebyscore',
    'Get members with scores within the given range.',
    {
      key: z.string().describe('The sorted set key'),
      min: z.union([z.number(), z.string()]).describe('Minimum score (use "-inf" for no minimum)'),
      max: z.union([z.number(), z.string()]).describe('Maximum score (use "+inf" for no maximum)'),
      withscores: z.boolean().optional().describe('Also return scores'),
      offset: z.number().int().min(0).optional().describe('Skip this many elements'),
      count: z.number().int().optional().describe('Return at most this many elements'),
    },
    async ({ key, min, max, withscores, offset, count }) => {
      try {
        const limit = offset !== undefined && count !== undefined ? { offset, count } : undefined;
        const result = await client.zrangebyscore(key, min, max, { withscores, limit });
        return formatResponse({ key, members: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ZREVRANGEBYSCORE
  server.tool(
    'redis_zrevrangebyscore',
    'Get members with scores within the given range in reverse order.',
    {
      key: z.string().describe('The sorted set key'),
      max: z.union([z.number(), z.string()]).describe('Maximum score (use "+inf" for no maximum)'),
      min: z.union([z.number(), z.string()]).describe('Minimum score (use "-inf" for no minimum)'),
      withscores: z.boolean().optional().describe('Also return scores'),
      offset: z.number().int().min(0).optional().describe('Skip this many elements'),
      count: z.number().int().optional().describe('Return at most this many elements'),
    },
    async ({ key, max, min, withscores, offset, count }) => {
      try {
        const limit = offset !== undefined && count !== undefined ? { offset, count } : undefined;
        const result = await client.zrevrangebyscore(key, max, min, { withscores, limit });
        return formatResponse({ key, members: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ZPOPMIN
  server.tool(
    'redis_zpopmin',
    'Remove and return members with the lowest scores.',
    {
      key: z.string().describe('The sorted set key'),
      count: z.number().int().positive().optional().describe('Number of members to pop'),
    },
    async ({ key, count }) => {
      try {
        const result = await client.zpopmin(key, count);
        return formatResponse({ key, members: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ZPOPMAX
  server.tool(
    'redis_zpopmax',
    'Remove and return members with the highest scores.',
    {
      key: z.string().describe('The sorted set key'),
      count: z.number().int().positive().optional().describe('Number of members to pop'),
    },
    async ({ key, count }) => {
      try {
        const result = await client.zpopmax(key, count);
        return formatResponse({ key, members: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ZINCRBY
  server.tool(
    'redis_zincrby',
    'Increment the score of a member in a sorted set.',
    {
      key: z.string().describe('The sorted set key'),
      increment: z.number().describe('The amount to increment by'),
      member: z.string().describe('The member'),
    },
    async ({ key, increment, member }) => {
      try {
        const result = await client.zincrby(key, increment, member);
        return formatResponse({ key, member, newScore: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ZINTERSTORE
  server.tool(
    'redis_zinterstore',
    'Store the intersection of multiple sorted sets in a new sorted set.',
    {
      destination: z.string().describe('Destination sorted set key'),
      keys: z.array(z.string()).min(1).describe('Sorted set keys to intersect'),
      weights: z.array(z.number()).optional().describe('Multiplication factors for each set'),
      aggregate: z.enum(['SUM', 'MIN', 'MAX']).optional().describe('How to aggregate scores'),
    },
    async ({ destination, keys, weights, aggregate }) => {
      try {
        const result = await client.zinterstore(destination, keys, { weights, aggregate });
        return formatResponse({ destination, keys, stored: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ZUNIONSTORE
  server.tool(
    'redis_zunionstore',
    'Store the union of multiple sorted sets in a new sorted set.',
    {
      destination: z.string().describe('Destination sorted set key'),
      keys: z.array(z.string()).min(1).describe('Sorted set keys to union'),
      weights: z.array(z.number()).optional().describe('Multiplication factors for each set'),
      aggregate: z.enum(['SUM', 'MIN', 'MAX']).optional().describe('How to aggregate scores'),
    },
    async ({ destination, keys, weights, aggregate }) => {
      try {
        const result = await client.zunionstore(destination, keys, { weights, aggregate });
        return formatResponse({ destination, keys, stored: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ZDIFFSTORE
  server.tool(
    'redis_zdiffstore',
    'Store the difference of sorted sets in a new sorted set.',
    {
      destination: z.string().describe('Destination sorted set key'),
      keys: z.array(z.string()).min(1).describe('Sorted set keys (first is the base set)'),
    },
    async ({ destination, keys }) => {
      try {
        const result = await client.zdiffstore(destination, keys);
        return formatResponse({ destination, keys, stored: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ZLEXCOUNT
  server.tool(
    'redis_zlexcount',
    'Count members in a sorted set within the given lexicographical range.',
    {
      key: z.string().describe('The sorted set key'),
      min: z.string().describe('Minimum lex value (use "-" for lowest, "[value" or "(value")'),
      max: z.string().describe('Maximum lex value (use "+" for highest, "[value" or "(value")'),
    },
    async ({ key, min, max }) => {
      try {
        const result = await client.zlexcount(key, min, max);
        return formatResponse({ key, count: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ZREMRANGEBYRANK
  server.tool(
    'redis_zremrangebyrank',
    'Remove members in a sorted set within the given index range.',
    {
      key: z.string().describe('The sorted set key'),
      start: z.number().int().describe('Start index'),
      stop: z.number().int().describe('Stop index (inclusive)'),
    },
    async ({ key, start, stop }) => {
      try {
        const result = await client.zremrangebyrank(key, start, stop);
        return formatResponse({ key, removed: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ZREMRANGEBYSCORE
  server.tool(
    'redis_zremrangebyscore',
    'Remove members in a sorted set within the given score range.',
    {
      key: z.string().describe('The sorted set key'),
      min: z.union([z.number(), z.string()]).describe('Minimum score'),
      max: z.union([z.number(), z.string()]).describe('Maximum score'),
    },
    async ({ key, min, max }) => {
      try {
        const result = await client.zremrangebyscore(key, min, max);
        return formatResponse({ key, removed: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ZREMRANGEBYLEX
  server.tool(
    'redis_zremrangebylex',
    'Remove members in a sorted set within the given lexicographical range.',
    {
      key: z.string().describe('The sorted set key'),
      min: z.string().describe('Minimum lex value'),
      max: z.string().describe('Maximum lex value'),
    },
    async ({ key, min, max }) => {
      try {
        const result = await client.zremrangebylex(key, min, max);
        return formatResponse({ key, removed: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ZSCAN
  server.tool(
    'redis_zscan',
    'Incrementally iterate over members and scores of a sorted set.',
    {
      key: z.string().describe('The sorted set key'),
      cursor: z.number().int().min(0).describe('Cursor position (start with 0)'),
      match: z.string().optional().describe('Pattern to match members'),
      count: z.number().int().positive().optional().describe('Hint for number of elements to return'),
    },
    async ({ key, cursor, match, count }) => {
      try {
        const result = await client.zscan(key, cursor, { match, count });
        return formatResponse({ key, nextCursor: result[0], members: result[1], done: result[0] === '0' });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ZRANDMEMBER
  server.tool(
    'redis_zrandmember',
    'Get one or more random members from a sorted set.',
    {
      key: z.string().describe('The sorted set key'),
      count: z.number().int().optional().describe('Number of members to return (negative allows duplicates)'),
      withscores: z.boolean().optional().describe('Also return scores'),
    },
    async ({ key, count, withscores }) => {
      try {
        const result = await client.zrandmember(key, count, withscores);
        return formatResponse({ key, members: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );
}
