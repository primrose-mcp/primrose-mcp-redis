# Redis MCP Server

[![Primrose MCP](https://img.shields.io/badge/Primrose-MCP-blue)](https://primrose.dev/mcp/redis)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

A Model Context Protocol (MCP) server for Redis via Upstash. This server enables AI assistants to interact with Redis databases for caching, data storage, and real-time applications.

## Features

- **Strings** - Basic key-value operations
- **Hashes** - Hash field operations
- **Lists** - List operations
- **Sets** - Set operations
- **Sorted Sets** - Sorted set operations
- **Keys** - Key management operations
- **Server** - Server info and management
- **Bitmap** - Bitmap operations
- **HyperLogLog** - Cardinality estimation
- **Geo** - Geospatial operations
- **Pub/Sub** - Publish/subscribe messaging
- **Streams** - Stream processing
- **JSON** - JSON document operations (RedisJSON)
- **Scripting** - Lua scripting support

## Quick Start

The easiest way to get started is using the [Primrose SDK](https://github.com/primrose-ai/primrose-mcp):

```bash
npm install primrose-mcp
```

```typescript
import { createMCPClient } from 'primrose-mcp';

const client = createMCPClient('redis', {
  headers: {
    'X-Redis-URL': 'https://xxx.upstash.io',
    'X-Redis-Token': 'your-upstash-token'
  }
});
```

## Manual Installation

Clone and install dependencies:

```bash
git clone https://github.com/primrose-ai/primrose-mcp-redis.git
cd primrose-mcp-redis
npm install
```

## Configuration

### Required Headers

| Header | Description |
|--------|-------------|
| `X-Redis-URL` | Upstash Redis REST URL |
| `X-Redis-Token` | Upstash Redis REST Token |

### Getting Your Credentials

1. Log into [Upstash Console](https://console.upstash.com/)
2. Create a new Redis database or select existing
3. Copy the REST URL and Token from the Details tab

## Available Tools

### String Tools
- `redis_get` - Get the value of a key
- `redis_set` - Set a key to a value
- `redis_mget` - Get multiple keys
- `redis_mset` - Set multiple keys
- `redis_incr` - Increment a number
- `redis_decr` - Decrement a number
- `redis_incrby` - Increment by amount
- `redis_append` - Append to a string
- `redis_strlen` - Get string length
- `redis_setex` - Set with expiration

### Hash Tools
- `redis_hget` - Get a hash field
- `redis_hset` - Set hash fields
- `redis_hgetall` - Get all hash fields
- `redis_hmget` - Get multiple hash fields
- `redis_hdel` - Delete hash fields
- `redis_hexists` - Check if field exists
- `redis_hincrby` - Increment hash field
- `redis_hkeys` - Get all hash keys
- `redis_hvals` - Get all hash values
- `redis_hlen` - Get hash length

### List Tools
- `redis_lpush` - Push to list head
- `redis_rpush` - Push to list tail
- `redis_lpop` - Pop from list head
- `redis_rpop` - Pop from list tail
- `redis_lrange` - Get list range
- `redis_llen` - Get list length
- `redis_lindex` - Get element by index
- `redis_lset` - Set element by index
- `redis_lrem` - Remove elements

### Set Tools
- `redis_sadd` - Add set members
- `redis_srem` - Remove set members
- `redis_smembers` - Get all members
- `redis_sismember` - Check membership
- `redis_scard` - Get set size
- `redis_sunion` - Union of sets
- `redis_sinter` - Intersection of sets
- `redis_sdiff` - Difference of sets

### Sorted Set Tools
- `redis_zadd` - Add sorted set members
- `redis_zrem` - Remove members
- `redis_zrange` - Get range by index
- `redis_zrangebyscore` - Get range by score
- `redis_zscore` - Get member score
- `redis_zrank` - Get member rank
- `redis_zcard` - Get sorted set size
- `redis_zincrby` - Increment score
- `redis_zcount` - Count members in score range

### Key Tools
- `redis_del` - Delete keys
- `redis_exists` - Check key existence
- `redis_expire` - Set expiration
- `redis_ttl` - Get time to live
- `redis_keys` - Find keys by pattern
- `redis_type` - Get key type
- `redis_rename` - Rename a key
- `redis_persist` - Remove expiration
- `redis_scan` - Iterate keys

### Server Tools
- `redis_info` - Get server info
- `redis_dbsize` - Get database size
- `redis_flushdb` - Clear database
- `redis_ping` - Test connection

### Bitmap Tools
- `redis_setbit` - Set bit value
- `redis_getbit` - Get bit value
- `redis_bitcount` - Count set bits
- `redis_bitop` - Bitwise operations

### HyperLogLog Tools
- `redis_pfadd` - Add to HyperLogLog
- `redis_pfcount` - Get cardinality
- `redis_pfmerge` - Merge HyperLogLogs

### Geo Tools
- `redis_geoadd` - Add geo locations
- `redis_geopos` - Get positions
- `redis_geodist` - Calculate distance
- `redis_georadius` - Search by radius
- `redis_geosearch` - Search locations

### Pub/Sub Tools
- `redis_publish` - Publish message
- `redis_pubsub_channels` - List channels
- `redis_pubsub_numsub` - Subscriber count

### Stream Tools
- `redis_xadd` - Add stream entry
- `redis_xread` - Read stream entries
- `redis_xrange` - Get entry range
- `redis_xlen` - Get stream length
- `redis_xinfo` - Get stream info

### JSON Tools (RedisJSON)
- `redis_json_set` - Set JSON value
- `redis_json_get` - Get JSON value
- `redis_json_del` - Delete JSON path
- `redis_json_type` - Get JSON type

### Scripting Tools
- `redis_eval` - Execute Lua script
- `redis_evalsha` - Execute cached script

## Development

```bash
# Install dependencies
npm install

# Run in development mode
npm run dev

# Build for production
npm run build

# Run tests
npm test

# Type check
npm run typecheck

# Lint
npm run lint
```

## Related Resources

- [Primrose SDK](https://github.com/primrose-ai/primrose-mcp) - Unified SDK for all Primrose MCP servers
- [Upstash Redis Documentation](https://docs.upstash.com/redis)
- [Redis Commands Reference](https://redis.io/commands/)
- [Model Context Protocol](https://modelcontextprotocol.io/)
