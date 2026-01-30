/**
 * Pub/Sub Tools for Redis MCP Server
 *
 * MCP tools for Redis publish/subscribe operations.
 * Note: Subscribe commands are not supported in REST API, only publish and introspection.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { RedisClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register all pub/sub-related tools
 */
export function registerPubSubTools(server: McpServer, client: RedisClient): void {
  // PUBLISH
  server.tool(
    'redis_publish',
    'Publish a message to a channel.',
    {
      channel: z.string().describe('Channel name'),
      message: z.string().describe('Message to publish'),
    },
    async ({ channel, message }) => {
      try {
        const result = await client.publish(channel, message);
        return formatResponse({ channel, message, subscribers: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // PUBSUB CHANNELS
  server.tool(
    'redis_pubsub_channels',
    'List active channels (channels with at least one subscriber).',
    {
      pattern: z.string().optional().describe('Pattern to match channel names'),
    },
    async ({ pattern }) => {
      try {
        const result = await client.pubsubChannels(pattern);
        return formatResponse({ pattern, channels: result, count: result.length });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // PUBSUB NUMSUB
  server.tool(
    'redis_pubsub_numsub',
    'Get the number of subscribers for specific channels.',
    {
      channels: z.array(z.string()).min(1).describe('Channel names'),
    },
    async ({ channels }) => {
      try {
        const result = await client.pubsubNumsub(channels);
        return formatResponse({ subscriptions: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // PUBSUB NUMPAT
  server.tool(
    'redis_pubsub_numpat',
    'Get the number of unique pattern subscriptions.',
    {},
    async () => {
      try {
        const result = await client.pubsubNumpat();
        return formatResponse({ patternSubscriptions: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );
}
