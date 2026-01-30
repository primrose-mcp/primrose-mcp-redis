/**
 * Redis MCP Server - Main Entry Point
 *
 * This file sets up the MCP server using Cloudflare's Agents SDK.
 * It provides access to Upstash Redis via the REST API.
 *
 * MULTI-TENANT ARCHITECTURE:
 * Tenant credentials (Upstash REST URL and Token) are parsed from request headers,
 * allowing a single server deployment to serve multiple customers.
 *
 * Required Headers:
 * - X-Redis-URL: Upstash Redis REST URL (e.g., https://xxx.upstash.io)
 * - X-Redis-Token: Upstash Redis REST Token
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { McpAgent } from 'agents/mcp';
import { createRedisClient } from './client.js';
import {
  registerBitmapTools,
  registerGeoTools,
  registerHashTools,
  registerHyperLogLogTools,
  registerJsonTools,
  registerKeyTools,
  registerListTools,
  registerPubSubTools,
  registerScriptingTools,
  registerServerTools,
  registerSetTools,
  registerSortedSetTools,
  registerStreamTools,
  registerStringTools,
} from './tools/index.js';
import {
  type Env,
  type TenantCredentials,
  parseTenantCredentials,
  validateCredentials,
} from './types/env.js';

// =============================================================================
// MCP Server Configuration
// =============================================================================

const SERVER_NAME = 'primrose-mcp-redis';
const SERVER_VERSION = '1.0.0';

// =============================================================================
// MCP Agent (Stateful - uses Durable Objects)
// =============================================================================

/**
 * McpAgent provides stateful MCP sessions backed by Durable Objects.
 *
 * NOTE: For multi-tenant deployments, use the stateless mode instead.
 *
 * @deprecated For multi-tenant support, use stateless mode with per-request credentials
 */
export class RedisMcpAgent extends McpAgent<Env> {
  server = new McpServer({
    name: SERVER_NAME,
    version: SERVER_VERSION,
  });

  async init() {
    throw new Error(
      'Stateful mode (McpAgent) is not supported for multi-tenant deployments. ' +
        'Use the stateless /mcp endpoint with X-Redis-URL and X-Redis-Token headers instead.'
    );
  }
}

// =============================================================================
// Stateless MCP Server (Recommended - no Durable Objects needed)
// =============================================================================

/**
 * Creates a stateless MCP server instance with tenant-specific credentials.
 *
 * MULTI-TENANT: Each request provides credentials via headers, allowing
 * a single server deployment to serve multiple tenants.
 *
 * @param credentials - Tenant credentials parsed from request headers
 */
function createStatelessServer(credentials: TenantCredentials): McpServer {
  const server = new McpServer({
    name: SERVER_NAME,
    version: SERVER_VERSION,
  });

  // Create client with tenant-specific credentials
  const client = createRedisClient(credentials);

  // Register all Redis tools
  registerStringTools(server, client);
  registerHashTools(server, client);
  registerListTools(server, client);
  registerSetTools(server, client);
  registerSortedSetTools(server, client);
  registerKeyTools(server, client);
  registerServerTools(server, client);
  registerBitmapTools(server, client);
  registerHyperLogLogTools(server, client);
  registerGeoTools(server, client);
  registerPubSubTools(server, client);
  registerStreamTools(server, client);
  registerJsonTools(server, client);
  registerScriptingTools(server, client);

  // Test connection tool
  server.tool('redis_test_connection', 'Test the connection to the Redis server', {}, async () => {
    try {
      const result = await client.testConnection();
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    } catch (error) {
      return {
        content: [
          {
            type: 'text',
            text: `Connection failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
          },
        ],
        isError: true,
      };
    }
  });

  return server;
}

// =============================================================================
// Worker Export
// =============================================================================

export default {
  /**
   * Main fetch handler for the Worker
   */
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    // Health check endpoint
    if (url.pathname === '/health') {
      return new Response(JSON.stringify({ status: 'ok', server: SERVER_NAME }), {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // ==========================================================================
    // Stateless MCP with Streamable HTTP (Recommended for multi-tenant)
    // ==========================================================================
    if (url.pathname === '/mcp' && request.method === 'POST') {
      // Parse tenant credentials from request headers
      const credentials = parseTenantCredentials(request);

      // Validate credentials are present
      try {
        validateCredentials(credentials);
      } catch (error) {
        return new Response(
          JSON.stringify({
            error: 'Unauthorized',
            message: error instanceof Error ? error.message : 'Invalid credentials',
            required_headers: ['X-Redis-URL', 'X-Redis-Token'],
          }),
          {
            status: 401,
            headers: { 'Content-Type': 'application/json' },
          }
        );
      }

      // Create server with tenant-specific credentials
      const server = createStatelessServer(credentials);

      // Import and use createMcpHandler for streamable HTTP
      const { createMcpHandler } = await import('agents/mcp');
      const handler = createMcpHandler(server);
      return handler(request, env, ctx);
    }

    // SSE endpoint for legacy clients
    if (url.pathname === '/sse') {
      return new Response('SSE endpoint requires Durable Objects. Enable in wrangler.jsonc.', {
        status: 501,
      });
    }

    // Default response
    return new Response(
      JSON.stringify({
        name: SERVER_NAME,
        version: SERVER_VERSION,
        description: 'Multi-tenant Redis MCP Server for Upstash',
        endpoints: {
          mcp: '/mcp (POST) - Streamable HTTP MCP endpoint',
          health: '/health - Health check',
        },
        authentication: {
          description: 'Pass tenant credentials via request headers',
          required_headers: {
            'X-Redis-URL': 'Upstash Redis REST URL (e.g., https://xxx.upstash.io)',
            'X-Redis-Token': 'Upstash Redis REST Token',
          },
        },
        tools: {
          strings: ['redis_get', 'redis_set', 'redis_mget', 'redis_mset', 'redis_incr', 'redis_decr', 'redis_append', 'redis_strlen'],
          hashes: ['redis_hget', 'redis_hset', 'redis_hmget', 'redis_hgetall', 'redis_hdel', 'redis_hkeys', 'redis_hvals', 'redis_hlen'],
          lists: ['redis_lpush', 'redis_rpush', 'redis_lpop', 'redis_rpop', 'redis_lrange', 'redis_llen', 'redis_lindex'],
          sets: ['redis_sadd', 'redis_srem', 'redis_smembers', 'redis_sismember', 'redis_scard', 'redis_sinter', 'redis_sunion', 'redis_sdiff'],
          sorted_sets: ['redis_zadd', 'redis_zrem', 'redis_zrange', 'redis_zscore', 'redis_zrank', 'redis_zcard', 'redis_zincrby'],
          keys: ['redis_del', 'redis_exists', 'redis_expire', 'redis_ttl', 'redis_keys', 'redis_scan', 'redis_type', 'redis_rename'],
          server: ['redis_info', 'redis_dbsize', 'redis_flushdb', 'redis_ping', 'redis_time'],
          bitmap: ['redis_setbit', 'redis_getbit', 'redis_bitcount', 'redis_bitop'],
          hyperloglog: ['redis_pfadd', 'redis_pfcount', 'redis_pfmerge'],
          geo: ['redis_geoadd', 'redis_geodist', 'redis_geopos', 'redis_geosearch'],
          pubsub: ['redis_publish', 'redis_pubsub_channels', 'redis_pubsub_numsub'],
          streams: ['redis_xadd', 'redis_xlen', 'redis_xrange', 'redis_xdel', 'redis_xgroup_create'],
          json: ['redis_json_set', 'redis_json_get', 'redis_json_del', 'redis_json_arrappend', 'redis_json_objkeys'],
          scripting: ['redis_eval', 'redis_evalsha', 'redis_script_load', 'redis_execute'],
          connection: ['redis_test_connection'],
        },
      }),
      {
        headers: { 'Content-Type': 'application/json' },
      }
    );
  },
};
