/**
 * Geo Tools for Redis MCP Server
 *
 * MCP tools for Redis geospatial operations.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { RedisClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register all geo-related tools
 */
export function registerGeoTools(server: McpServer, client: RedisClient): void {
  // GEOADD
  server.tool(
    'redis_geoadd',
    'Add geospatial items (longitude, latitude, name) to a sorted set.',
    {
      key: z.string().describe('The geo key'),
      members: z.array(z.object({
        longitude: z.number().min(-180).max(180).describe('Longitude'),
        latitude: z.number().min(-85.05112878).max(85.05112878).describe('Latitude'),
        member: z.string().describe('Member name'),
      })).min(1).describe('Array of geo members'),
      nx: z.boolean().optional().describe('Only add new elements'),
      xx: z.boolean().optional().describe('Only update existing elements'),
      ch: z.boolean().optional().describe('Return number of elements changed'),
    },
    async ({ key, members, nx, xx, ch }) => {
      try {
        const result = await client.geoadd(key, members, { nx, xx, ch });
        return formatResponse({ key, added: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // GEODIST
  server.tool(
    'redis_geodist',
    'Get the distance between two members in a geospatial index.',
    {
      key: z.string().describe('The geo key'),
      member1: z.string().describe('First member'),
      member2: z.string().describe('Second member'),
      unit: z.enum(['M', 'KM', 'FT', 'MI']).optional().describe('Distance unit (default: M)'),
    },
    async ({ key, member1, member2, unit }) => {
      try {
        const result = await client.geodist(key, member1, member2, unit);
        return formatResponse({ key, member1, member2, distance: result, unit: unit || 'M' });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // GEOHASH
  server.tool(
    'redis_geohash',
    'Get the geohash strings of members in a geospatial index.',
    {
      key: z.string().describe('The geo key'),
      members: z.array(z.string()).min(1).describe('Members to get geohashes for'),
    },
    async ({ key, members }) => {
      try {
        const result = await client.geohash(key, members);
        const hashes: Record<string, string | null> = {};
        members.forEach((m, i) => {
          hashes[m] = result[i];
        });
        return formatResponse({ key, hashes });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // GEOPOS
  server.tool(
    'redis_geopos',
    'Get the positions (longitude, latitude) of members in a geospatial index.',
    {
      key: z.string().describe('The geo key'),
      members: z.array(z.string()).min(1).describe('Members to get positions for'),
    },
    async ({ key, members }) => {
      try {
        const result = await client.geopos(key, members);
        const positions: Record<string, { longitude: number; latitude: number } | null> = {};
        members.forEach((m, i) => {
          const pos = result[i];
          positions[m] = pos ? { longitude: Number.parseFloat(pos[0]), latitude: Number.parseFloat(pos[1]) } : null;
        });
        return formatResponse({ key, positions });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // GEOSEARCH
  server.tool(
    'redis_geosearch',
    'Search for members within a geographic area.',
    {
      key: z.string().describe('The geo key'),
      frommember: z.string().optional().describe('Search from this member'),
      fromlonlat: z.object({
        longitude: z.number().describe('Longitude'),
        latitude: z.number().describe('Latitude'),
      }).optional().describe('Search from these coordinates'),
      byradius: z.object({
        radius: z.number().positive().describe('Radius'),
        unit: z.enum(['M', 'KM', 'FT', 'MI']).describe('Unit'),
      }).optional().describe('Search by radius'),
      bybox: z.object({
        width: z.number().positive().describe('Width'),
        height: z.number().positive().describe('Height'),
        unit: z.enum(['M', 'KM', 'FT', 'MI']).describe('Unit'),
      }).optional().describe('Search by box'),
      asc: z.boolean().optional().describe('Sort results ascending (nearest first)'),
      desc: z.boolean().optional().describe('Sort results descending (farthest first)'),
      count: z.number().int().positive().optional().describe('Limit number of results'),
      any: z.boolean().optional().describe('Return any N items (used with count)'),
      withcoord: z.boolean().optional().describe('Include coordinates in results'),
      withdist: z.boolean().optional().describe('Include distance in results'),
      withhash: z.boolean().optional().describe('Include geohash in results'),
    },
    async ({ key, frommember, fromlonlat, byradius, bybox, asc, desc, count, any, withcoord, withdist, withhash }) => {
      try {
        const result = await client.geosearch(key, {
          frommember,
          fromlonlat,
          byradius,
          bybox,
          asc,
          desc,
          count,
          any,
          withcoord,
          withdist,
          withhash,
        });
        return formatResponse({ key, results: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // GEOSEARCHSTORE
  server.tool(
    'redis_geosearchstore',
    'Search for members within a geographic area and store the results.',
    {
      destination: z.string().describe('Destination key'),
      source: z.string().describe('Source geo key'),
      frommember: z.string().optional().describe('Search from this member'),
      fromlonlat: z.object({
        longitude: z.number().describe('Longitude'),
        latitude: z.number().describe('Latitude'),
      }).optional().describe('Search from these coordinates'),
      byradius: z.object({
        radius: z.number().positive().describe('Radius'),
        unit: z.enum(['M', 'KM', 'FT', 'MI']).describe('Unit'),
      }).optional().describe('Search by radius'),
      bybox: z.object({
        width: z.number().positive().describe('Width'),
        height: z.number().positive().describe('Height'),
        unit: z.enum(['M', 'KM', 'FT', 'MI']).describe('Unit'),
      }).optional().describe('Search by box'),
      asc: z.boolean().optional().describe('Sort results ascending'),
      desc: z.boolean().optional().describe('Sort results descending'),
      count: z.number().int().positive().optional().describe('Limit number of results'),
      any: z.boolean().optional().describe('Return any N items'),
      storedist: z.boolean().optional().describe('Store distances instead of geohashes'),
    },
    async ({ destination, source, frommember, fromlonlat, byradius, bybox, asc, desc, count, any, storedist }) => {
      try {
        const result = await client.geosearchstore(destination, source, {
          frommember,
          fromlonlat,
          byradius,
          bybox,
          asc,
          desc,
          count,
          any,
          storedist,
        });
        return formatResponse({ destination, source, stored: result });
      } catch (error) {
        return formatError(error);
      }
    }
  );
}
