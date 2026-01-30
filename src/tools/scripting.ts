/**
 * Scripting Tools for Redis MCP Server
 *
 * MCP tools for Redis Lua scripting operations.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { RedisClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register all scripting-related tools
 */
export function registerScriptingTools(server: McpServer, client: RedisClient): void {
  // EVAL
  server.tool(
    'redis_eval',
    'Execute a Lua script server-side.',
    {
      script: z.string().describe('Lua script to execute'),
      keys: z.array(z.string()).describe('Keys that the script will access'),
      args: z.array(z.string()).describe('Additional arguments to pass to the script'),
    },
    async ({ script, keys, args }) => {
      try {
        const result = await client.eval(script, keys, args);
        return formatResponse({ result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // EVALSHA
  server.tool(
    'redis_evalsha',
    'Execute a cached Lua script by its SHA1 digest.',
    {
      sha1: z.string().describe('SHA1 digest of the script'),
      keys: z.array(z.string()).describe('Keys that the script will access'),
      args: z.array(z.string()).describe('Additional arguments to pass to the script'),
    },
    async ({ sha1, keys, args }) => {
      try {
        const result = await client.evalsha(sha1, keys, args);
        return formatResponse({ result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // SCRIPT LOAD
  server.tool(
    'redis_script_load',
    'Load a Lua script into the script cache.',
    {
      script: z.string().describe('Lua script to load'),
    },
    async ({ script }) => {
      try {
        const result = await client.scriptLoad(script);
        return formatResponse({ sha1: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // SCRIPT EXISTS
  server.tool(
    'redis_script_exists',
    'Check if scripts exist in the script cache.',
    {
      sha1s: z.array(z.string()).min(1).describe('SHA1 digests to check'),
    },
    async ({ sha1s }) => {
      try {
        const result = await client.scriptExists(sha1s);
        const exists: Record<string, boolean> = {};
        sha1s.forEach((sha1, i) => {
          exists[sha1] = result[i] === 1;
        });
        return formatResponse({ exists });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // SCRIPT FLUSH
  server.tool(
    'redis_script_flush',
    'Remove all scripts from the script cache.',
    {
      mode: z.enum(['ASYNC', 'SYNC']).optional().describe('Flush mode'),
    },
    async ({ mode }) => {
      try {
        const result = await client.scriptFlush(mode);
        return formatResponse({ success: true, result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // Generic EXECUTE tool for any Redis command
  server.tool(
    'redis_execute',
    'Execute any Redis command. Use for commands not covered by other tools.',
    {
      command: z.array(z.string()).min(1).describe('Redis command as array of strings (e.g., ["GET", "mykey"])'),
    },
    async ({ command }) => {
      try {
        const result = await client.execute(command);
        return formatResponse({ command, result });
      } catch (error) {
        return formatError(error);
      }
    }
  );
}
