/**
 * HyperLogLog Tools for Redis MCP Server
 *
 * MCP tools for Redis HyperLogLog operations.
 * HyperLogLog is a probabilistic data structure used for cardinality estimation.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { RedisClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register all HyperLogLog-related tools
 */
export function registerHyperLogLogTools(server: McpServer, client: RedisClient): void {
  // PFADD
  server.tool(
    'redis_pfadd',
    'Add elements to a HyperLogLog data structure.',
    {
      key: z.string().describe('The HyperLogLog key'),
      elements: z.array(z.string()).min(1).describe('Elements to add'),
    },
    async ({ key, elements }) => {
      try {
        const result = await client.pfadd(key, elements);
        return formatResponse({ key, modified: result === 1 });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // PFCOUNT
  server.tool(
    'redis_pfcount',
    'Get the approximated cardinality (unique elements) of a HyperLogLog.',
    {
      keys: z.array(z.string()).min(1).describe('HyperLogLog keys'),
    },
    async ({ keys }) => {
      try {
        const result = await client.pfcount(keys);
        return formatResponse({ keys, approximateCardinality: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // PFMERGE
  server.tool(
    'redis_pfmerge',
    'Merge multiple HyperLogLog values into a single one.',
    {
      destKey: z.string().describe('Destination HyperLogLog key'),
      sourceKeys: z.array(z.string()).min(1).describe('Source HyperLogLog keys'),
    },
    async ({ destKey, sourceKeys }) => {
      try {
        const result = await client.pfmerge(destKey, sourceKeys);
        return formatResponse({ success: true, destKey, sourceKeys, result });
      } catch (error) {
        return formatError(error);
      }
    }
  );
}
