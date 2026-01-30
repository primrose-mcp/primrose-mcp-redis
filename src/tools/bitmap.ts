/**
 * Bitmap Tools for Redis MCP Server
 *
 * MCP tools for Redis bitmap operations.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { RedisClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register all bitmap-related tools
 */
export function registerBitmapTools(server: McpServer, client: RedisClient): void {
  // SETBIT
  server.tool(
    'redis_setbit',
    'Set or clear the bit at offset in the string value stored at key.',
    {
      key: z.string().describe('The key'),
      offset: z.number().int().min(0).describe('Bit offset'),
      value: z.union([z.literal(0), z.literal(1)]).describe('Bit value (0 or 1)'),
    },
    async ({ key, offset, value }) => {
      try {
        const result = await client.setbit(key, offset, value);
        return formatResponse({ key, offset, previousValue: result, newValue: value });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // GETBIT
  server.tool(
    'redis_getbit',
    'Get the bit value at offset in the string value stored at key.',
    {
      key: z.string().describe('The key'),
      offset: z.number().int().min(0).describe('Bit offset'),
    },
    async ({ key, offset }) => {
      try {
        const result = await client.getbit(key, offset);
        return formatResponse({ key, offset, value: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // BITCOUNT
  server.tool(
    'redis_bitcount',
    'Count the number of set bits (population counting) in a string.',
    {
      key: z.string().describe('The key'),
      start: z.number().int().optional().describe('Start byte/bit position'),
      end: z.number().int().optional().describe('End byte/bit position'),
      mode: z.enum(['BYTE', 'BIT']).optional().describe('Whether start/end refer to bytes or bits'),
    },
    async ({ key, start, end, mode }) => {
      try {
        const result = await client.bitcount(key, start, end, mode);
        return formatResponse({ key, setBits: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // BITPOS
  server.tool(
    'redis_bitpos',
    'Find the position of the first bit set to 0 or 1 in a string.',
    {
      key: z.string().describe('The key'),
      bit: z.union([z.literal(0), z.literal(1)]).describe('Bit value to find (0 or 1)'),
      start: z.number().int().optional().describe('Start byte/bit position'),
      end: z.number().int().optional().describe('End byte/bit position'),
      mode: z.enum(['BYTE', 'BIT']).optional().describe('Whether start/end refer to bytes or bits'),
    },
    async ({ key, bit, start, end, mode }) => {
      try {
        const result = await client.bitpos(key, bit, start, end, mode);
        return formatResponse({ key, bit, position: result, found: result >= 0 });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // BITOP
  server.tool(
    'redis_bitop',
    'Perform bitwise operations between strings.',
    {
      operation: z.enum(['AND', 'OR', 'XOR', 'NOT']).describe('Bitwise operation'),
      destKey: z.string().describe('Destination key'),
      keys: z.array(z.string()).min(1).describe('Source keys (NOT only takes one key)'),
    },
    async ({ operation, destKey, keys }) => {
      try {
        const result = await client.bitop(operation, destKey, keys);
        return formatResponse({ operation, destKey, sourceKeys: keys, resultLength: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );
}
