/**
 * Redis API Client for Upstash REST API
 *
 * This file handles all HTTP communication with the Upstash Redis REST API.
 *
 * MULTI-TENANT: This client receives credentials per-request via TenantCredentials,
 * allowing a single server to serve multiple tenants with different Redis instances.
 *
 * Upstash REST API Reference: https://upstash.com/docs/redis/features/restapi
 */

import type { TenantCredentials } from './types/env.js';
import { AuthenticationError, RateLimitError, RedisApiError } from './utils/errors.js';

// =============================================================================
// Types
// =============================================================================

/** Response from Upstash REST API */
interface UpstashResponse<T = unknown> {
  result: T;
  error?: string;
}

/** Score-member pair for sorted sets */
export interface ScoreMember {
  score: number;
  member: string;
}

/** Field-value pair for hashes */
export interface FieldValue {
  field: string;
  value: string;
}

/** Geo member with coordinates */
export interface GeoMember {
  longitude: number;
  latitude: number;
  member: string;
}

/** Geo search result */
export interface GeoSearchResult {
  member: string;
  distance?: number;
  coordinates?: { longitude: number; latitude: number };
  hash?: number;
}

/** Stream entry */
export interface StreamEntry {
  id: string;
  fields: Record<string, string>;
}

/** Stream info */
export interface StreamInfo {
  length: number;
  radixTreeKeys: number;
  radixTreeNodes: number;
  groups: number;
  lastGeneratedId: string;
  firstEntry: StreamEntry | null;
  lastEntry: StreamEntry | null;
}

// =============================================================================
// Redis Client Interface
// =============================================================================

export interface RedisClient {
  // Connection
  testConnection(): Promise<{ connected: boolean; message: string }>;

  // Generic execute for any Redis command
  execute<T = unknown>(command: string[]): Promise<T>;

  // String Commands
  get(key: string): Promise<string | null>;
  set(
    key: string,
    value: string,
    options?: { ex?: number; px?: number; exat?: number; pxat?: number; nx?: boolean; xx?: boolean; keepttl?: boolean; get?: boolean }
  ): Promise<string | null>;
  append(key: string, value: string): Promise<number>;
  strlen(key: string): Promise<number>;
  incr(key: string): Promise<number>;
  incrby(key: string, increment: number): Promise<number>;
  incrbyfloat(key: string, increment: number): Promise<string>;
  decr(key: string): Promise<number>;
  decrby(key: string, decrement: number): Promise<number>;
  getrange(key: string, start: number, end: number): Promise<string>;
  setrange(key: string, offset: number, value: string): Promise<number>;
  getex(key: string, options?: { ex?: number; px?: number; exat?: number; pxat?: number; persist?: boolean }): Promise<string | null>;
  getdel(key: string): Promise<string | null>;
  mget(keys: string[]): Promise<(string | null)[]>;
  mset(keyValues: Record<string, string>): Promise<string>;
  msetnx(keyValues: Record<string, string>): Promise<number>;
  setnx(key: string, value: string): Promise<number>;
  setex(key: string, seconds: number, value: string): Promise<string>;
  psetex(key: string, milliseconds: number, value: string): Promise<string>;
  getset(key: string, value: string): Promise<string | null>;

  // Hash Commands
  hget(key: string, field: string): Promise<string | null>;
  hset(key: string, fieldValues: Record<string, string>): Promise<number>;
  hmset(key: string, fieldValues: Record<string, string>): Promise<string>;
  hmget(key: string, fields: string[]): Promise<(string | null)[]>;
  hgetall(key: string): Promise<Record<string, string>>;
  hdel(key: string, fields: string[]): Promise<number>;
  hexists(key: string, field: string): Promise<number>;
  hkeys(key: string): Promise<string[]>;
  hvals(key: string): Promise<string[]>;
  hlen(key: string): Promise<number>;
  hincrby(key: string, field: string, increment: number): Promise<number>;
  hincrbyfloat(key: string, field: string, increment: number): Promise<string>;
  hstrlen(key: string, field: string): Promise<number>;
  hsetnx(key: string, field: string, value: string): Promise<number>;
  hscan(key: string, cursor: number, options?: { match?: string; count?: number }): Promise<[string, string[]]>;
  hrandfield(key: string, count?: number, withValues?: boolean): Promise<string | string[] | null>;

  // List Commands
  lpush(key: string, elements: string[]): Promise<number>;
  rpush(key: string, elements: string[]): Promise<number>;
  lpop(key: string, count?: number): Promise<string | string[] | null>;
  rpop(key: string, count?: number): Promise<string | string[] | null>;
  llen(key: string): Promise<number>;
  lindex(key: string, index: number): Promise<string | null>;
  lrange(key: string, start: number, stop: number): Promise<string[]>;
  lset(key: string, index: number, element: string): Promise<string>;
  lrem(key: string, count: number, element: string): Promise<number>;
  ltrim(key: string, start: number, stop: number): Promise<string>;
  linsert(key: string, position: 'BEFORE' | 'AFTER', pivot: string, element: string): Promise<number>;
  lmove(source: string, destination: string, whereFrom: 'LEFT' | 'RIGHT', whereTo: 'LEFT' | 'RIGHT'): Promise<string | null>;
  lpos(key: string, element: string, options?: { rank?: number; count?: number; maxlen?: number }): Promise<number | number[] | null>;
  lpushx(key: string, elements: string[]): Promise<number>;
  rpushx(key: string, elements: string[]): Promise<number>;

  // Set Commands
  sadd(key: string, members: string[]): Promise<number>;
  srem(key: string, members: string[]): Promise<number>;
  smembers(key: string): Promise<string[]>;
  scard(key: string): Promise<number>;
  sismember(key: string, member: string): Promise<number>;
  smismember(key: string, members: string[]): Promise<number[]>;
  spop(key: string, count?: number): Promise<string | string[] | null>;
  srandmember(key: string, count?: number): Promise<string | string[] | null>;
  smove(source: string, destination: string, member: string): Promise<number>;
  sinter(keys: string[]): Promise<string[]>;
  sinterstore(destination: string, keys: string[]): Promise<number>;
  sintercard(keys: string[], limit?: number): Promise<number>;
  sunion(keys: string[]): Promise<string[]>;
  sunionstore(destination: string, keys: string[]): Promise<number>;
  sdiff(keys: string[]): Promise<string[]>;
  sdiffstore(destination: string, keys: string[]): Promise<number>;
  sscan(key: string, cursor: number, options?: { match?: string; count?: number }): Promise<[string, string[]]>;

  // Sorted Set Commands
  zadd(key: string, scoreMembers: ScoreMember[], options?: { nx?: boolean; xx?: boolean; gt?: boolean; lt?: boolean; ch?: boolean; incr?: boolean }): Promise<number | string | null>;
  zrem(key: string, members: string[]): Promise<number>;
  zcard(key: string): Promise<number>;
  zcount(key: string, min: string | number, max: string | number): Promise<number>;
  zscore(key: string, member: string): Promise<string | null>;
  zmscore(key: string, members: string[]): Promise<(string | null)[]>;
  zrank(key: string, member: string): Promise<number | null>;
  zrevrank(key: string, member: string): Promise<number | null>;
  zrange(key: string, start: number | string, stop: number | string, options?: { byscore?: boolean; bylex?: boolean; rev?: boolean; limit?: { offset: number; count: number }; withscores?: boolean }): Promise<string[] | Array<{ member: string; score: string }>>;
  zrevrange(key: string, start: number, stop: number, withScores?: boolean): Promise<string[] | Array<{ member: string; score: string }>>;
  zrangebyscore(key: string, min: string | number, max: string | number, options?: { withscores?: boolean; limit?: { offset: number; count: number } }): Promise<string[] | Array<{ member: string; score: string }>>;
  zrevrangebyscore(key: string, max: string | number, min: string | number, options?: { withscores?: boolean; limit?: { offset: number; count: number } }): Promise<string[] | Array<{ member: string; score: string }>>;
  zrangebylex(key: string, min: string, max: string, options?: { limit?: { offset: number; count: number } }): Promise<string[]>;
  zrevrangebylex(key: string, max: string, min: string, options?: { limit?: { offset: number; count: number } }): Promise<string[]>;
  zpopmin(key: string, count?: number): Promise<Array<{ member: string; score: string }>>;
  zpopmax(key: string, count?: number): Promise<Array<{ member: string; score: string }>>;
  zincrby(key: string, increment: number, member: string): Promise<string>;
  zinterstore(destination: string, keys: string[], options?: { weights?: number[]; aggregate?: 'SUM' | 'MIN' | 'MAX' }): Promise<number>;
  zunionstore(destination: string, keys: string[], options?: { weights?: number[]; aggregate?: 'SUM' | 'MIN' | 'MAX' }): Promise<number>;
  zdiff(keys: string[], withScores?: boolean): Promise<string[] | Array<{ member: string; score: string }>>;
  zdiffstore(destination: string, keys: string[]): Promise<number>;
  zlexcount(key: string, min: string, max: string): Promise<number>;
  zremrangebyrank(key: string, start: number, stop: number): Promise<number>;
  zremrangebyscore(key: string, min: string | number, max: string | number): Promise<number>;
  zremrangebylex(key: string, min: string, max: string): Promise<number>;
  zscan(key: string, cursor: number, options?: { match?: string; count?: number }): Promise<[string, Array<{ member: string; score: string }>]>;
  zrandmember(key: string, count?: number, withScores?: boolean): Promise<string | string[] | Array<{ member: string; score: string }> | null>;

  // Key Commands
  del(keys: string[]): Promise<number>;
  unlink(keys: string[]): Promise<number>;
  exists(keys: string[]): Promise<number>;
  expire(key: string, seconds: number, options?: { nx?: boolean; xx?: boolean; gt?: boolean; lt?: boolean }): Promise<number>;
  expireat(key: string, timestamp: number, options?: { nx?: boolean; xx?: boolean; gt?: boolean; lt?: boolean }): Promise<number>;
  pexpire(key: string, milliseconds: number, options?: { nx?: boolean; xx?: boolean; gt?: boolean; lt?: boolean }): Promise<number>;
  pexpireat(key: string, timestamp: number, options?: { nx?: boolean; xx?: boolean; gt?: boolean; lt?: boolean }): Promise<number>;
  ttl(key: string): Promise<number>;
  pttl(key: string): Promise<number>;
  expiretime(key: string): Promise<number>;
  pexpiretime(key: string): Promise<number>;
  persist(key: string): Promise<number>;
  keys(pattern: string): Promise<string[]>;
  scan(cursor: number, options?: { match?: string; count?: number; type?: string }): Promise<[string, string[]]>;
  randomkey(): Promise<string | null>;
  rename(key: string, newKey: string): Promise<string>;
  renamenx(key: string, newKey: string): Promise<number>;
  type(key: string): Promise<string>;
  copy(source: string, destination: string, options?: { replace?: boolean }): Promise<number>;
  touch(keys: string[]): Promise<number>;
  dump(key: string): Promise<string | null>;
  restore(key: string, ttl: number, serializedValue: string, options?: { replace?: boolean; absttl?: boolean }): Promise<string>;
  object(subcommand: 'ENCODING' | 'FREQ' | 'IDLETIME' | 'REFCOUNT', key: string): Promise<string | number | null>;

  // Server Commands
  info(section?: string): Promise<string>;
  dbsize(): Promise<number>;
  flushdb(async?: boolean): Promise<string>;
  flushall(async?: boolean): Promise<string>;
  time(): Promise<[string, string]>;
  ping(message?: string): Promise<string>;
  echo(message: string): Promise<string>;

  // Bitmap Commands
  setbit(key: string, offset: number, value: 0 | 1): Promise<number>;
  getbit(key: string, offset: number): Promise<number>;
  bitcount(key: string, start?: number, end?: number, mode?: 'BYTE' | 'BIT'): Promise<number>;
  bitpos(key: string, bit: 0 | 1, start?: number, end?: number, mode?: 'BYTE' | 'BIT'): Promise<number>;
  bitop(operation: 'AND' | 'OR' | 'XOR' | 'NOT', destKey: string, keys: string[]): Promise<number>;

  // HyperLogLog Commands
  pfadd(key: string, elements: string[]): Promise<number>;
  pfcount(keys: string[]): Promise<number>;
  pfmerge(destKey: string, sourceKeys: string[]): Promise<string>;

  // Geo Commands
  geoadd(key: string, members: GeoMember[], options?: { nx?: boolean; xx?: boolean; ch?: boolean }): Promise<number>;
  geodist(key: string, member1: string, member2: string, unit?: 'M' | 'KM' | 'FT' | 'MI'): Promise<string | null>;
  geohash(key: string, members: string[]): Promise<(string | null)[]>;
  geopos(key: string, members: string[]): Promise<([string, string] | null)[]>;
  geosearch(key: string, options: { frommember?: string; fromlonlat?: { longitude: number; latitude: number }; byradius?: { radius: number; unit: 'M' | 'KM' | 'FT' | 'MI' }; bybox?: { width: number; height: number; unit: 'M' | 'KM' | 'FT' | 'MI' }; asc?: boolean; desc?: boolean; count?: number; any?: boolean; withcoord?: boolean; withdist?: boolean; withhash?: boolean }): Promise<GeoSearchResult[]>;
  geosearchstore(destination: string, source: string, options: { frommember?: string; fromlonlat?: { longitude: number; latitude: number }; byradius?: { radius: number; unit: 'M' | 'KM' | 'FT' | 'MI' }; bybox?: { width: number; height: number; unit: 'M' | 'KM' | 'FT' | 'MI' }; asc?: boolean; desc?: boolean; count?: number; any?: boolean; storedist?: boolean }): Promise<number>;

  // Pub/Sub Commands
  publish(channel: string, message: string): Promise<number>;
  pubsubChannels(pattern?: string): Promise<string[]>;
  pubsubNumsub(channels: string[]): Promise<Record<string, number>>;
  pubsubNumpat(): Promise<number>;

  // Stream Commands
  xadd(key: string, id: string | '*', fields: Record<string, string>, options?: { nomkstream?: boolean; maxlen?: number; minid?: string; approximate?: boolean; limit?: number }): Promise<string>;
  xlen(key: string): Promise<number>;
  xrange(key: string, start: string, end: string, count?: number): Promise<StreamEntry[]>;
  xrevrange(key: string, end: string, start: string, count?: number): Promise<StreamEntry[]>;
  xdel(key: string, ids: string[]): Promise<number>;
  xtrim(key: string, options: { maxlen?: number; minid?: string; approximate?: boolean; limit?: number }): Promise<number>;
  xinfo(subcommand: 'STREAM' | 'GROUPS' | 'CONSUMERS', key: string, group?: string): Promise<unknown>;
  xgroupCreate(key: string, group: string, id: string, options?: { mkstream?: boolean }): Promise<string>;
  xgroupDestroy(key: string, group: string): Promise<number>;
  xgroupSetId(key: string, group: string, id: string): Promise<string>;
  xgroupCreateConsumer(key: string, group: string, consumer: string): Promise<number>;
  xgroupDelConsumer(key: string, group: string, consumer: string): Promise<number>;
  xack(key: string, group: string, ids: string[]): Promise<number>;
  xpending(key: string, group: string, options?: { start?: string; end?: string; count?: number; consumer?: string; idle?: number }): Promise<unknown>;

  // JSON Commands (RedisJSON)
  jsonSet(key: string, path: string, value: unknown, options?: { nx?: boolean; xx?: boolean }): Promise<string | null>;
  jsonGet(key: string, paths?: string[]): Promise<unknown>;
  jsonMget(keys: string[], path: string): Promise<unknown[]>;
  jsonDel(key: string, path?: string): Promise<number>;
  jsonType(key: string, path?: string): Promise<string | string[] | null>;
  jsonStrlen(key: string, path?: string): Promise<number | number[] | null>;
  jsonStrappend(key: string, value: string, path?: string): Promise<number | number[] | null>;
  jsonArrlen(key: string, path?: string): Promise<number | number[] | null>;
  jsonArrindex(key: string, path: string, value: unknown, start?: number, stop?: number): Promise<number | number[]>;
  jsonArrinsert(key: string, path: string, index: number, values: unknown[]): Promise<number | number[]>;
  jsonArrappend(key: string, path: string, values: unknown[]): Promise<number | number[]>;
  jsonArrpop(key: string, path?: string, index?: number): Promise<unknown>;
  jsonArrtrim(key: string, path: string, start: number, stop: number): Promise<number | number[]>;
  jsonObjkeys(key: string, path?: string): Promise<string[] | string[][] | null>;
  jsonObjlen(key: string, path?: string): Promise<number | number[] | null>;
  jsonNumincrby(key: string, path: string, increment: number): Promise<string>;
  jsonNummultby(key: string, path: string, multiplier: number): Promise<string>;
  jsonToggle(key: string, path: string): Promise<number | number[]>;
  jsonClear(key: string, path?: string): Promise<number>;
  jsonMerge(key: string, path: string, value: unknown): Promise<string>;

  // Script Commands
  eval(script: string, keys: string[], args: string[]): Promise<unknown>;
  evalsha(sha1: string, keys: string[], args: string[]): Promise<unknown>;
  scriptLoad(script: string): Promise<string>;
  scriptExists(sha1s: string[]): Promise<number[]>;
  scriptFlush(mode?: 'ASYNC' | 'SYNC'): Promise<string>;

  // Transaction Commands
  multi(): Promise<string>;
  exec(): Promise<unknown[]>;
  discard(): Promise<string>;
}

// =============================================================================
// Redis Client Implementation
// =============================================================================

class RedisClientImpl implements RedisClient {
  private credentials: TenantCredentials;

  constructor(credentials: TenantCredentials) {
    this.credentials = credentials;
  }

  // ===========================================================================
  // HTTP Request Helper
  // ===========================================================================

  private async request<T>(command: string[]): Promise<T> {
    const response = await fetch(this.credentials.url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.credentials.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(command),
    });

    // Handle rate limiting
    if (response.status === 429) {
      const retryAfter = response.headers.get('Retry-After');
      throw new RateLimitError('Rate limit exceeded', retryAfter ? Number.parseInt(retryAfter, 10) : 60);
    }

    // Handle authentication errors
    if (response.status === 401 || response.status === 403) {
      throw new AuthenticationError('Authentication failed. Check your Upstash Redis credentials.');
    }

    // Handle other errors
    if (!response.ok) {
      const errorBody = await response.text();
      let message = `API error: ${response.status}`;
      try {
        const errorJson = JSON.parse(errorBody);
        message = errorJson.error || errorJson.message || message;
      } catch {
        // Use default message
      }
      throw new RedisApiError(message, response.status);
    }

    const data = (await response.json()) as UpstashResponse<T>;
    if (data.error) {
      throw new RedisApiError(data.error);
    }

    return data.result;
  }

  // ===========================================================================
  // Connection
  // ===========================================================================

  async testConnection(): Promise<{ connected: boolean; message: string }> {
    try {
      const pong = await this.ping();
      return { connected: true, message: `Successfully connected to Redis. PING response: ${pong}` };
    } catch (error) {
      return {
        connected: false,
        message: error instanceof Error ? error.message : 'Connection failed',
      };
    }
  }

  async execute<T = unknown>(command: string[]): Promise<T> {
    return this.request<T>(command);
  }

  // ===========================================================================
  // String Commands
  // ===========================================================================

  async get(key: string): Promise<string | null> {
    return this.request<string | null>(['GET', key]);
  }

  async set(
    key: string,
    value: string,
    options?: { ex?: number; px?: number; exat?: number; pxat?: number; nx?: boolean; xx?: boolean; keepttl?: boolean; get?: boolean }
  ): Promise<string | null> {
    const cmd: string[] = ['SET', key, value];
    if (options?.ex !== undefined) cmd.push('EX', String(options.ex));
    if (options?.px !== undefined) cmd.push('PX', String(options.px));
    if (options?.exat !== undefined) cmd.push('EXAT', String(options.exat));
    if (options?.pxat !== undefined) cmd.push('PXAT', String(options.pxat));
    if (options?.keepttl) cmd.push('KEEPTTL');
    if (options?.nx) cmd.push('NX');
    if (options?.xx) cmd.push('XX');
    if (options?.get) cmd.push('GET');
    return this.request<string | null>(cmd);
  }

  async append(key: string, value: string): Promise<number> {
    return this.request<number>(['APPEND', key, value]);
  }

  async strlen(key: string): Promise<number> {
    return this.request<number>(['STRLEN', key]);
  }

  async incr(key: string): Promise<number> {
    return this.request<number>(['INCR', key]);
  }

  async incrby(key: string, increment: number): Promise<number> {
    return this.request<number>(['INCRBY', key, String(increment)]);
  }

  async incrbyfloat(key: string, increment: number): Promise<string> {
    return this.request<string>(['INCRBYFLOAT', key, String(increment)]);
  }

  async decr(key: string): Promise<number> {
    return this.request<number>(['DECR', key]);
  }

  async decrby(key: string, decrement: number): Promise<number> {
    return this.request<number>(['DECRBY', key, String(decrement)]);
  }

  async getrange(key: string, start: number, end: number): Promise<string> {
    return this.request<string>(['GETRANGE', key, String(start), String(end)]);
  }

  async setrange(key: string, offset: number, value: string): Promise<number> {
    return this.request<number>(['SETRANGE', key, String(offset), value]);
  }

  async getex(key: string, options?: { ex?: number; px?: number; exat?: number; pxat?: number; persist?: boolean }): Promise<string | null> {
    const cmd: string[] = ['GETEX', key];
    if (options?.ex !== undefined) cmd.push('EX', String(options.ex));
    if (options?.px !== undefined) cmd.push('PX', String(options.px));
    if (options?.exat !== undefined) cmd.push('EXAT', String(options.exat));
    if (options?.pxat !== undefined) cmd.push('PXAT', String(options.pxat));
    if (options?.persist) cmd.push('PERSIST');
    return this.request<string | null>(cmd);
  }

  async getdel(key: string): Promise<string | null> {
    return this.request<string | null>(['GETDEL', key]);
  }

  async mget(keys: string[]): Promise<(string | null)[]> {
    return this.request<(string | null)[]>(['MGET', ...keys]);
  }

  async mset(keyValues: Record<string, string>): Promise<string> {
    const args: string[] = ['MSET'];
    for (const [key, value] of Object.entries(keyValues)) {
      args.push(key, value);
    }
    return this.request<string>(args);
  }

  async msetnx(keyValues: Record<string, string>): Promise<number> {
    const args: string[] = ['MSETNX'];
    for (const [key, value] of Object.entries(keyValues)) {
      args.push(key, value);
    }
    return this.request<number>(args);
  }

  async setnx(key: string, value: string): Promise<number> {
    return this.request<number>(['SETNX', key, value]);
  }

  async setex(key: string, seconds: number, value: string): Promise<string> {
    return this.request<string>(['SETEX', key, String(seconds), value]);
  }

  async psetex(key: string, milliseconds: number, value: string): Promise<string> {
    return this.request<string>(['PSETEX', key, String(milliseconds), value]);
  }

  async getset(key: string, value: string): Promise<string | null> {
    return this.request<string | null>(['GETSET', key, value]);
  }

  // ===========================================================================
  // Hash Commands
  // ===========================================================================

  async hget(key: string, field: string): Promise<string | null> {
    return this.request<string | null>(['HGET', key, field]);
  }

  async hset(key: string, fieldValues: Record<string, string>): Promise<number> {
    const args: string[] = ['HSET', key];
    for (const [field, value] of Object.entries(fieldValues)) {
      args.push(field, value);
    }
    return this.request<number>(args);
  }

  async hmset(key: string, fieldValues: Record<string, string>): Promise<string> {
    const args: string[] = ['HMSET', key];
    for (const [field, value] of Object.entries(fieldValues)) {
      args.push(field, value);
    }
    return this.request<string>(args);
  }

  async hmget(key: string, fields: string[]): Promise<(string | null)[]> {
    return this.request<(string | null)[]>(['HMGET', key, ...fields]);
  }

  async hgetall(key: string): Promise<Record<string, string>> {
    const result = await this.request<string[]>(['HGETALL', key]);
    const obj: Record<string, string> = {};
    for (let i = 0; i < result.length; i += 2) {
      obj[result[i]] = result[i + 1];
    }
    return obj;
  }

  async hdel(key: string, fields: string[]): Promise<number> {
    return this.request<number>(['HDEL', key, ...fields]);
  }

  async hexists(key: string, field: string): Promise<number> {
    return this.request<number>(['HEXISTS', key, field]);
  }

  async hkeys(key: string): Promise<string[]> {
    return this.request<string[]>(['HKEYS', key]);
  }

  async hvals(key: string): Promise<string[]> {
    return this.request<string[]>(['HVALS', key]);
  }

  async hlen(key: string): Promise<number> {
    return this.request<number>(['HLEN', key]);
  }

  async hincrby(key: string, field: string, increment: number): Promise<number> {
    return this.request<number>(['HINCRBY', key, field, String(increment)]);
  }

  async hincrbyfloat(key: string, field: string, increment: number): Promise<string> {
    return this.request<string>(['HINCRBYFLOAT', key, field, String(increment)]);
  }

  async hstrlen(key: string, field: string): Promise<number> {
    return this.request<number>(['HSTRLEN', key, field]);
  }

  async hsetnx(key: string, field: string, value: string): Promise<number> {
    return this.request<number>(['HSETNX', key, field, value]);
  }

  async hscan(key: string, cursor: number, options?: { match?: string; count?: number }): Promise<[string, string[]]> {
    const cmd: string[] = ['HSCAN', key, String(cursor)];
    if (options?.match) cmd.push('MATCH', options.match);
    if (options?.count) cmd.push('COUNT', String(options.count));
    return this.request<[string, string[]]>(cmd);
  }

  async hrandfield(key: string, count?: number, withValues?: boolean): Promise<string | string[] | null> {
    const cmd: string[] = ['HRANDFIELD', key];
    if (count !== undefined) cmd.push(String(count));
    if (withValues) cmd.push('WITHVALUES');
    return this.request<string | string[] | null>(cmd);
  }

  // ===========================================================================
  // List Commands
  // ===========================================================================

  async lpush(key: string, elements: string[]): Promise<number> {
    return this.request<number>(['LPUSH', key, ...elements]);
  }

  async rpush(key: string, elements: string[]): Promise<number> {
    return this.request<number>(['RPUSH', key, ...elements]);
  }

  async lpop(key: string, count?: number): Promise<string | string[] | null> {
    const cmd: string[] = ['LPOP', key];
    if (count !== undefined) cmd.push(String(count));
    return this.request<string | string[] | null>(cmd);
  }

  async rpop(key: string, count?: number): Promise<string | string[] | null> {
    const cmd: string[] = ['RPOP', key];
    if (count !== undefined) cmd.push(String(count));
    return this.request<string | string[] | null>(cmd);
  }

  async llen(key: string): Promise<number> {
    return this.request<number>(['LLEN', key]);
  }

  async lindex(key: string, index: number): Promise<string | null> {
    return this.request<string | null>(['LINDEX', key, String(index)]);
  }

  async lrange(key: string, start: number, stop: number): Promise<string[]> {
    return this.request<string[]>(['LRANGE', key, String(start), String(stop)]);
  }

  async lset(key: string, index: number, element: string): Promise<string> {
    return this.request<string>(['LSET', key, String(index), element]);
  }

  async lrem(key: string, count: number, element: string): Promise<number> {
    return this.request<number>(['LREM', key, String(count), element]);
  }

  async ltrim(key: string, start: number, stop: number): Promise<string> {
    return this.request<string>(['LTRIM', key, String(start), String(stop)]);
  }

  async linsert(key: string, position: 'BEFORE' | 'AFTER', pivot: string, element: string): Promise<number> {
    return this.request<number>(['LINSERT', key, position, pivot, element]);
  }

  async lmove(source: string, destination: string, whereFrom: 'LEFT' | 'RIGHT', whereTo: 'LEFT' | 'RIGHT'): Promise<string | null> {
    return this.request<string | null>(['LMOVE', source, destination, whereFrom, whereTo]);
  }

  async lpos(key: string, element: string, options?: { rank?: number; count?: number; maxlen?: number }): Promise<number | number[] | null> {
    const cmd: string[] = ['LPOS', key, element];
    if (options?.rank !== undefined) cmd.push('RANK', String(options.rank));
    if (options?.count !== undefined) cmd.push('COUNT', String(options.count));
    if (options?.maxlen !== undefined) cmd.push('MAXLEN', String(options.maxlen));
    return this.request<number | number[] | null>(cmd);
  }

  async lpushx(key: string, elements: string[]): Promise<number> {
    return this.request<number>(['LPUSHX', key, ...elements]);
  }

  async rpushx(key: string, elements: string[]): Promise<number> {
    return this.request<number>(['RPUSHX', key, ...elements]);
  }

  // ===========================================================================
  // Set Commands
  // ===========================================================================

  async sadd(key: string, members: string[]): Promise<number> {
    return this.request<number>(['SADD', key, ...members]);
  }

  async srem(key: string, members: string[]): Promise<number> {
    return this.request<number>(['SREM', key, ...members]);
  }

  async smembers(key: string): Promise<string[]> {
    return this.request<string[]>(['SMEMBERS', key]);
  }

  async scard(key: string): Promise<number> {
    return this.request<number>(['SCARD', key]);
  }

  async sismember(key: string, member: string): Promise<number> {
    return this.request<number>(['SISMEMBER', key, member]);
  }

  async smismember(key: string, members: string[]): Promise<number[]> {
    return this.request<number[]>(['SMISMEMBER', key, ...members]);
  }

  async spop(key: string, count?: number): Promise<string | string[] | null> {
    const cmd: string[] = ['SPOP', key];
    if (count !== undefined) cmd.push(String(count));
    return this.request<string | string[] | null>(cmd);
  }

  async srandmember(key: string, count?: number): Promise<string | string[] | null> {
    const cmd: string[] = ['SRANDMEMBER', key];
    if (count !== undefined) cmd.push(String(count));
    return this.request<string | string[] | null>(cmd);
  }

  async smove(source: string, destination: string, member: string): Promise<number> {
    return this.request<number>(['SMOVE', source, destination, member]);
  }

  async sinter(keys: string[]): Promise<string[]> {
    return this.request<string[]>(['SINTER', ...keys]);
  }

  async sinterstore(destination: string, keys: string[]): Promise<number> {
    return this.request<number>(['SINTERSTORE', destination, ...keys]);
  }

  async sintercard(keys: string[], limit?: number): Promise<number> {
    const cmd: string[] = ['SINTERCARD', String(keys.length), ...keys];
    if (limit !== undefined) cmd.push('LIMIT', String(limit));
    return this.request<number>(cmd);
  }

  async sunion(keys: string[]): Promise<string[]> {
    return this.request<string[]>(['SUNION', ...keys]);
  }

  async sunionstore(destination: string, keys: string[]): Promise<number> {
    return this.request<number>(['SUNIONSTORE', destination, ...keys]);
  }

  async sdiff(keys: string[]): Promise<string[]> {
    return this.request<string[]>(['SDIFF', ...keys]);
  }

  async sdiffstore(destination: string, keys: string[]): Promise<number> {
    return this.request<number>(['SDIFFSTORE', destination, ...keys]);
  }

  async sscan(key: string, cursor: number, options?: { match?: string; count?: number }): Promise<[string, string[]]> {
    const cmd: string[] = ['SSCAN', key, String(cursor)];
    if (options?.match) cmd.push('MATCH', options.match);
    if (options?.count) cmd.push('COUNT', String(options.count));
    return this.request<[string, string[]]>(cmd);
  }

  // ===========================================================================
  // Sorted Set Commands
  // ===========================================================================

  async zadd(key: string, scoreMembers: ScoreMember[], options?: { nx?: boolean; xx?: boolean; gt?: boolean; lt?: boolean; ch?: boolean; incr?: boolean }): Promise<number | string | null> {
    const cmd: string[] = ['ZADD', key];
    if (options?.nx) cmd.push('NX');
    if (options?.xx) cmd.push('XX');
    if (options?.gt) cmd.push('GT');
    if (options?.lt) cmd.push('LT');
    if (options?.ch) cmd.push('CH');
    if (options?.incr) cmd.push('INCR');
    for (const sm of scoreMembers) {
      cmd.push(String(sm.score), sm.member);
    }
    return this.request<number | string | null>(cmd);
  }

  async zrem(key: string, members: string[]): Promise<number> {
    return this.request<number>(['ZREM', key, ...members]);
  }

  async zcard(key: string): Promise<number> {
    return this.request<number>(['ZCARD', key]);
  }

  async zcount(key: string, min: string | number, max: string | number): Promise<number> {
    return this.request<number>(['ZCOUNT', key, String(min), String(max)]);
  }

  async zscore(key: string, member: string): Promise<string | null> {
    return this.request<string | null>(['ZSCORE', key, member]);
  }

  async zmscore(key: string, members: string[]): Promise<(string | null)[]> {
    return this.request<(string | null)[]>(['ZMSCORE', key, ...members]);
  }

  async zrank(key: string, member: string): Promise<number | null> {
    return this.request<number | null>(['ZRANK', key, member]);
  }

  async zrevrank(key: string, member: string): Promise<number | null> {
    return this.request<number | null>(['ZREVRANK', key, member]);
  }

  async zrange(key: string, start: number | string, stop: number | string, options?: { byscore?: boolean; bylex?: boolean; rev?: boolean; limit?: { offset: number; count: number }; withscores?: boolean }): Promise<string[] | Array<{ member: string; score: string }>> {
    const cmd: string[] = ['ZRANGE', key, String(start), String(stop)];
    if (options?.byscore) cmd.push('BYSCORE');
    if (options?.bylex) cmd.push('BYLEX');
    if (options?.rev) cmd.push('REV');
    if (options?.limit) cmd.push('LIMIT', String(options.limit.offset), String(options.limit.count));
    if (options?.withscores) cmd.push('WITHSCORES');
    const result = await this.request<string[]>(cmd);
    if (options?.withscores) {
      const pairs: Array<{ member: string; score: string }> = [];
      for (let i = 0; i < result.length; i += 2) {
        pairs.push({ member: result[i], score: result[i + 1] });
      }
      return pairs;
    }
    return result;
  }

  async zrevrange(key: string, start: number, stop: number, withScores?: boolean): Promise<string[] | Array<{ member: string; score: string }>> {
    const cmd: string[] = ['ZREVRANGE', key, String(start), String(stop)];
    if (withScores) cmd.push('WITHSCORES');
    const result = await this.request<string[]>(cmd);
    if (withScores) {
      const pairs: Array<{ member: string; score: string }> = [];
      for (let i = 0; i < result.length; i += 2) {
        pairs.push({ member: result[i], score: result[i + 1] });
      }
      return pairs;
    }
    return result;
  }

  async zrangebyscore(key: string, min: string | number, max: string | number, options?: { withscores?: boolean; limit?: { offset: number; count: number } }): Promise<string[] | Array<{ member: string; score: string }>> {
    const cmd: string[] = ['ZRANGEBYSCORE', key, String(min), String(max)];
    if (options?.withscores) cmd.push('WITHSCORES');
    if (options?.limit) cmd.push('LIMIT', String(options.limit.offset), String(options.limit.count));
    const result = await this.request<string[]>(cmd);
    if (options?.withscores) {
      const pairs: Array<{ member: string; score: string }> = [];
      for (let i = 0; i < result.length; i += 2) {
        pairs.push({ member: result[i], score: result[i + 1] });
      }
      return pairs;
    }
    return result;
  }

  async zrevrangebyscore(key: string, max: string | number, min: string | number, options?: { withscores?: boolean; limit?: { offset: number; count: number } }): Promise<string[] | Array<{ member: string; score: string }>> {
    const cmd: string[] = ['ZREVRANGEBYSCORE', key, String(max), String(min)];
    if (options?.withscores) cmd.push('WITHSCORES');
    if (options?.limit) cmd.push('LIMIT', String(options.limit.offset), String(options.limit.count));
    const result = await this.request<string[]>(cmd);
    if (options?.withscores) {
      const pairs: Array<{ member: string; score: string }> = [];
      for (let i = 0; i < result.length; i += 2) {
        pairs.push({ member: result[i], score: result[i + 1] });
      }
      return pairs;
    }
    return result;
  }

  async zrangebylex(key: string, min: string, max: string, options?: { limit?: { offset: number; count: number } }): Promise<string[]> {
    const cmd: string[] = ['ZRANGEBYLEX', key, min, max];
    if (options?.limit) cmd.push('LIMIT', String(options.limit.offset), String(options.limit.count));
    return this.request<string[]>(cmd);
  }

  async zrevrangebylex(key: string, max: string, min: string, options?: { limit?: { offset: number; count: number } }): Promise<string[]> {
    const cmd: string[] = ['ZREVRANGEBYLEX', key, max, min];
    if (options?.limit) cmd.push('LIMIT', String(options.limit.offset), String(options.limit.count));
    return this.request<string[]>(cmd);
  }

  async zpopmin(key: string, count?: number): Promise<Array<{ member: string; score: string }>> {
    const cmd: string[] = ['ZPOPMIN', key];
    if (count !== undefined) cmd.push(String(count));
    const result = await this.request<string[]>(cmd);
    const pairs: Array<{ member: string; score: string }> = [];
    for (let i = 0; i < result.length; i += 2) {
      pairs.push({ member: result[i], score: result[i + 1] });
    }
    return pairs;
  }

  async zpopmax(key: string, count?: number): Promise<Array<{ member: string; score: string }>> {
    const cmd: string[] = ['ZPOPMAX', key];
    if (count !== undefined) cmd.push(String(count));
    const result = await this.request<string[]>(cmd);
    const pairs: Array<{ member: string; score: string }> = [];
    for (let i = 0; i < result.length; i += 2) {
      pairs.push({ member: result[i], score: result[i + 1] });
    }
    return pairs;
  }

  async zincrby(key: string, increment: number, member: string): Promise<string> {
    return this.request<string>(['ZINCRBY', key, String(increment), member]);
  }

  async zinterstore(destination: string, keys: string[], options?: { weights?: number[]; aggregate?: 'SUM' | 'MIN' | 'MAX' }): Promise<number> {
    const cmd: string[] = ['ZINTERSTORE', destination, String(keys.length), ...keys];
    if (options?.weights) {
      cmd.push('WEIGHTS', ...options.weights.map(String));
    }
    if (options?.aggregate) {
      cmd.push('AGGREGATE', options.aggregate);
    }
    return this.request<number>(cmd);
  }

  async zunionstore(destination: string, keys: string[], options?: { weights?: number[]; aggregate?: 'SUM' | 'MIN' | 'MAX' }): Promise<number> {
    const cmd: string[] = ['ZUNIONSTORE', destination, String(keys.length), ...keys];
    if (options?.weights) {
      cmd.push('WEIGHTS', ...options.weights.map(String));
    }
    if (options?.aggregate) {
      cmd.push('AGGREGATE', options.aggregate);
    }
    return this.request<number>(cmd);
  }

  async zdiff(keys: string[], withScores?: boolean): Promise<string[] | Array<{ member: string; score: string }>> {
    const cmd: string[] = ['ZDIFF', String(keys.length), ...keys];
    if (withScores) cmd.push('WITHSCORES');
    const result = await this.request<string[]>(cmd);
    if (withScores) {
      const pairs: Array<{ member: string; score: string }> = [];
      for (let i = 0; i < result.length; i += 2) {
        pairs.push({ member: result[i], score: result[i + 1] });
      }
      return pairs;
    }
    return result;
  }

  async zdiffstore(destination: string, keys: string[]): Promise<number> {
    return this.request<number>(['ZDIFFSTORE', destination, String(keys.length), ...keys]);
  }

  async zlexcount(key: string, min: string, max: string): Promise<number> {
    return this.request<number>(['ZLEXCOUNT', key, min, max]);
  }

  async zremrangebyrank(key: string, start: number, stop: number): Promise<number> {
    return this.request<number>(['ZREMRANGEBYRANK', key, String(start), String(stop)]);
  }

  async zremrangebyscore(key: string, min: string | number, max: string | number): Promise<number> {
    return this.request<number>(['ZREMRANGEBYSCORE', key, String(min), String(max)]);
  }

  async zremrangebylex(key: string, min: string, max: string): Promise<number> {
    return this.request<number>(['ZREMRANGEBYLEX', key, min, max]);
  }

  async zscan(key: string, cursor: number, options?: { match?: string; count?: number }): Promise<[string, Array<{ member: string; score: string }>]> {
    const cmd: string[] = ['ZSCAN', key, String(cursor)];
    if (options?.match) cmd.push('MATCH', options.match);
    if (options?.count) cmd.push('COUNT', String(options.count));
    const result = await this.request<[string, string[]]>(cmd);
    const pairs: Array<{ member: string; score: string }> = [];
    for (let i = 0; i < result[1].length; i += 2) {
      pairs.push({ member: result[1][i], score: result[1][i + 1] });
    }
    return [result[0], pairs];
  }

  async zrandmember(key: string, count?: number, withScores?: boolean): Promise<string | string[] | Array<{ member: string; score: string }> | null> {
    const cmd: string[] = ['ZRANDMEMBER', key];
    if (count !== undefined) cmd.push(String(count));
    if (withScores) cmd.push('WITHSCORES');
    const result = await this.request<string | string[] | null>(cmd);
    if (withScores && Array.isArray(result)) {
      const pairs: Array<{ member: string; score: string }> = [];
      for (let i = 0; i < result.length; i += 2) {
        pairs.push({ member: result[i], score: result[i + 1] });
      }
      return pairs;
    }
    return result;
  }

  // ===========================================================================
  // Key Commands
  // ===========================================================================

  async del(keys: string[]): Promise<number> {
    return this.request<number>(['DEL', ...keys]);
  }

  async unlink(keys: string[]): Promise<number> {
    return this.request<number>(['UNLINK', ...keys]);
  }

  async exists(keys: string[]): Promise<number> {
    return this.request<number>(['EXISTS', ...keys]);
  }

  async expire(key: string, seconds: number, options?: { nx?: boolean; xx?: boolean; gt?: boolean; lt?: boolean }): Promise<number> {
    const cmd: string[] = ['EXPIRE', key, String(seconds)];
    if (options?.nx) cmd.push('NX');
    if (options?.xx) cmd.push('XX');
    if (options?.gt) cmd.push('GT');
    if (options?.lt) cmd.push('LT');
    return this.request<number>(cmd);
  }

  async expireat(key: string, timestamp: number, options?: { nx?: boolean; xx?: boolean; gt?: boolean; lt?: boolean }): Promise<number> {
    const cmd: string[] = ['EXPIREAT', key, String(timestamp)];
    if (options?.nx) cmd.push('NX');
    if (options?.xx) cmd.push('XX');
    if (options?.gt) cmd.push('GT');
    if (options?.lt) cmd.push('LT');
    return this.request<number>(cmd);
  }

  async pexpire(key: string, milliseconds: number, options?: { nx?: boolean; xx?: boolean; gt?: boolean; lt?: boolean }): Promise<number> {
    const cmd: string[] = ['PEXPIRE', key, String(milliseconds)];
    if (options?.nx) cmd.push('NX');
    if (options?.xx) cmd.push('XX');
    if (options?.gt) cmd.push('GT');
    if (options?.lt) cmd.push('LT');
    return this.request<number>(cmd);
  }

  async pexpireat(key: string, timestamp: number, options?: { nx?: boolean; xx?: boolean; gt?: boolean; lt?: boolean }): Promise<number> {
    const cmd: string[] = ['PEXPIREAT', key, String(timestamp)];
    if (options?.nx) cmd.push('NX');
    if (options?.xx) cmd.push('XX');
    if (options?.gt) cmd.push('GT');
    if (options?.lt) cmd.push('LT');
    return this.request<number>(cmd);
  }

  async ttl(key: string): Promise<number> {
    return this.request<number>(['TTL', key]);
  }

  async pttl(key: string): Promise<number> {
    return this.request<number>(['PTTL', key]);
  }

  async expiretime(key: string): Promise<number> {
    return this.request<number>(['EXPIRETIME', key]);
  }

  async pexpiretime(key: string): Promise<number> {
    return this.request<number>(['PEXPIRETIME', key]);
  }

  async persist(key: string): Promise<number> {
    return this.request<number>(['PERSIST', key]);
  }

  async keys(pattern: string): Promise<string[]> {
    return this.request<string[]>(['KEYS', pattern]);
  }

  async scan(cursor: number, options?: { match?: string; count?: number; type?: string }): Promise<[string, string[]]> {
    const cmd: string[] = ['SCAN', String(cursor)];
    if (options?.match) cmd.push('MATCH', options.match);
    if (options?.count) cmd.push('COUNT', String(options.count));
    if (options?.type) cmd.push('TYPE', options.type);
    return this.request<[string, string[]]>(cmd);
  }

  async randomkey(): Promise<string | null> {
    return this.request<string | null>(['RANDOMKEY']);
  }

  async rename(key: string, newKey: string): Promise<string> {
    return this.request<string>(['RENAME', key, newKey]);
  }

  async renamenx(key: string, newKey: string): Promise<number> {
    return this.request<number>(['RENAMENX', key, newKey]);
  }

  async type(key: string): Promise<string> {
    return this.request<string>(['TYPE', key]);
  }

  async copy(source: string, destination: string, options?: { replace?: boolean }): Promise<number> {
    const cmd: string[] = ['COPY', source, destination];
    if (options?.replace) cmd.push('REPLACE');
    return this.request<number>(cmd);
  }

  async touch(keys: string[]): Promise<number> {
    return this.request<number>(['TOUCH', ...keys]);
  }

  async dump(key: string): Promise<string | null> {
    return this.request<string | null>(['DUMP', key]);
  }

  async restore(key: string, ttl: number, serializedValue: string, options?: { replace?: boolean; absttl?: boolean }): Promise<string> {
    const cmd: string[] = ['RESTORE', key, String(ttl), serializedValue];
    if (options?.replace) cmd.push('REPLACE');
    if (options?.absttl) cmd.push('ABSTTL');
    return this.request<string>(cmd);
  }

  async object(subcommand: 'ENCODING' | 'FREQ' | 'IDLETIME' | 'REFCOUNT', key: string): Promise<string | number | null> {
    return this.request<string | number | null>(['OBJECT', subcommand, key]);
  }

  // ===========================================================================
  // Server Commands
  // ===========================================================================

  async info(section?: string): Promise<string> {
    const cmd: string[] = ['INFO'];
    if (section) cmd.push(section);
    return this.request<string>(cmd);
  }

  async dbsize(): Promise<number> {
    return this.request<number>(['DBSIZE']);
  }

  async flushdb(async?: boolean): Promise<string> {
    const cmd: string[] = ['FLUSHDB'];
    if (async) cmd.push('ASYNC');
    return this.request<string>(cmd);
  }

  async flushall(async?: boolean): Promise<string> {
    const cmd: string[] = ['FLUSHALL'];
    if (async) cmd.push('ASYNC');
    return this.request<string>(cmd);
  }

  async time(): Promise<[string, string]> {
    return this.request<[string, string]>(['TIME']);
  }

  async ping(message?: string): Promise<string> {
    const cmd: string[] = ['PING'];
    if (message) cmd.push(message);
    return this.request<string>(cmd);
  }

  async echo(message: string): Promise<string> {
    return this.request<string>(['ECHO', message]);
  }

  // ===========================================================================
  // Bitmap Commands
  // ===========================================================================

  async setbit(key: string, offset: number, value: 0 | 1): Promise<number> {
    return this.request<number>(['SETBIT', key, String(offset), String(value)]);
  }

  async getbit(key: string, offset: number): Promise<number> {
    return this.request<number>(['GETBIT', key, String(offset)]);
  }

  async bitcount(key: string, start?: number, end?: number, mode?: 'BYTE' | 'BIT'): Promise<number> {
    const cmd: string[] = ['BITCOUNT', key];
    if (start !== undefined && end !== undefined) {
      cmd.push(String(start), String(end));
      if (mode) cmd.push(mode);
    }
    return this.request<number>(cmd);
  }

  async bitpos(key: string, bit: 0 | 1, start?: number, end?: number, mode?: 'BYTE' | 'BIT'): Promise<number> {
    const cmd: string[] = ['BITPOS', key, String(bit)];
    if (start !== undefined) {
      cmd.push(String(start));
      if (end !== undefined) {
        cmd.push(String(end));
        if (mode) cmd.push(mode);
      }
    }
    return this.request<number>(cmd);
  }

  async bitop(operation: 'AND' | 'OR' | 'XOR' | 'NOT', destKey: string, keys: string[]): Promise<number> {
    return this.request<number>(['BITOP', operation, destKey, ...keys]);
  }

  // ===========================================================================
  // HyperLogLog Commands
  // ===========================================================================

  async pfadd(key: string, elements: string[]): Promise<number> {
    return this.request<number>(['PFADD', key, ...elements]);
  }

  async pfcount(keys: string[]): Promise<number> {
    return this.request<number>(['PFCOUNT', ...keys]);
  }

  async pfmerge(destKey: string, sourceKeys: string[]): Promise<string> {
    return this.request<string>(['PFMERGE', destKey, ...sourceKeys]);
  }

  // ===========================================================================
  // Geo Commands
  // ===========================================================================

  async geoadd(key: string, members: GeoMember[], options?: { nx?: boolean; xx?: boolean; ch?: boolean }): Promise<number> {
    const cmd: string[] = ['GEOADD', key];
    if (options?.nx) cmd.push('NX');
    if (options?.xx) cmd.push('XX');
    if (options?.ch) cmd.push('CH');
    for (const m of members) {
      cmd.push(String(m.longitude), String(m.latitude), m.member);
    }
    return this.request<number>(cmd);
  }

  async geodist(key: string, member1: string, member2: string, unit?: 'M' | 'KM' | 'FT' | 'MI'): Promise<string | null> {
    const cmd: string[] = ['GEODIST', key, member1, member2];
    if (unit) cmd.push(unit);
    return this.request<string | null>(cmd);
  }

  async geohash(key: string, members: string[]): Promise<(string | null)[]> {
    return this.request<(string | null)[]>(['GEOHASH', key, ...members]);
  }

  async geopos(key: string, members: string[]): Promise<([string, string] | null)[]> {
    return this.request<([string, string] | null)[]>(['GEOPOS', key, ...members]);
  }

  async geosearch(key: string, options: { frommember?: string; fromlonlat?: { longitude: number; latitude: number }; byradius?: { radius: number; unit: 'M' | 'KM' | 'FT' | 'MI' }; bybox?: { width: number; height: number; unit: 'M' | 'KM' | 'FT' | 'MI' }; asc?: boolean; desc?: boolean; count?: number; any?: boolean; withcoord?: boolean; withdist?: boolean; withhash?: boolean }): Promise<GeoSearchResult[]> {
    const cmd: string[] = ['GEOSEARCH', key];
    if (options.frommember) cmd.push('FROMMEMBER', options.frommember);
    if (options.fromlonlat) cmd.push('FROMLONLAT', String(options.fromlonlat.longitude), String(options.fromlonlat.latitude));
    if (options.byradius) cmd.push('BYRADIUS', String(options.byradius.radius), options.byradius.unit);
    if (options.bybox) cmd.push('BYBOX', String(options.bybox.width), String(options.bybox.height), options.bybox.unit);
    if (options.asc) cmd.push('ASC');
    if (options.desc) cmd.push('DESC');
    if (options.count !== undefined) {
      cmd.push('COUNT', String(options.count));
      if (options.any) cmd.push('ANY');
    }
    if (options.withcoord) cmd.push('WITHCOORD');
    if (options.withdist) cmd.push('WITHDIST');
    if (options.withhash) cmd.push('WITHHASH');

    const result = await this.request<unknown[]>(cmd);
    return this.parseGeoSearchResult(result, options);
  }

  private parseGeoSearchResult(result: unknown[], options: { withcoord?: boolean; withdist?: boolean; withhash?: boolean }): GeoSearchResult[] {
    const hasExtras = options.withcoord || options.withdist || options.withhash;
    if (!hasExtras) {
      return (result as string[]).map((member) => ({ member }));
    }

    return (result as unknown[][]).map((item) => {
      const entry: GeoSearchResult = { member: item[0] as string };
      let idx = 1;
      if (options.withdist) {
        entry.distance = Number.parseFloat(item[idx] as string);
        idx++;
      }
      if (options.withhash) {
        entry.hash = item[idx] as number;
        idx++;
      }
      if (options.withcoord) {
        const coords = item[idx] as [string, string];
        entry.coordinates = {
          longitude: Number.parseFloat(coords[0]),
          latitude: Number.parseFloat(coords[1]),
        };
      }
      return entry;
    });
  }

  async geosearchstore(destination: string, source: string, options: { frommember?: string; fromlonlat?: { longitude: number; latitude: number }; byradius?: { radius: number; unit: 'M' | 'KM' | 'FT' | 'MI' }; bybox?: { width: number; height: number; unit: 'M' | 'KM' | 'FT' | 'MI' }; asc?: boolean; desc?: boolean; count?: number; any?: boolean; storedist?: boolean }): Promise<number> {
    const cmd: string[] = ['GEOSEARCHSTORE', destination, source];
    if (options.frommember) cmd.push('FROMMEMBER', options.frommember);
    if (options.fromlonlat) cmd.push('FROMLONLAT', String(options.fromlonlat.longitude), String(options.fromlonlat.latitude));
    if (options.byradius) cmd.push('BYRADIUS', String(options.byradius.radius), options.byradius.unit);
    if (options.bybox) cmd.push('BYBOX', String(options.bybox.width), String(options.bybox.height), options.bybox.unit);
    if (options.asc) cmd.push('ASC');
    if (options.desc) cmd.push('DESC');
    if (options.count !== undefined) {
      cmd.push('COUNT', String(options.count));
      if (options.any) cmd.push('ANY');
    }
    if (options.storedist) cmd.push('STOREDIST');
    return this.request<number>(cmd);
  }

  // ===========================================================================
  // Pub/Sub Commands
  // ===========================================================================

  async publish(channel: string, message: string): Promise<number> {
    return this.request<number>(['PUBLISH', channel, message]);
  }

  async pubsubChannels(pattern?: string): Promise<string[]> {
    const cmd: string[] = ['PUBSUB', 'CHANNELS'];
    if (pattern) cmd.push(pattern);
    return this.request<string[]>(cmd);
  }

  async pubsubNumsub(channels: string[]): Promise<Record<string, number>> {
    const result = await this.request<(string | number)[]>(['PUBSUB', 'NUMSUB', ...channels]);
    const obj: Record<string, number> = {};
    for (let i = 0; i < result.length; i += 2) {
      obj[result[i] as string] = result[i + 1] as number;
    }
    return obj;
  }

  async pubsubNumpat(): Promise<number> {
    return this.request<number>(['PUBSUB', 'NUMPAT']);
  }

  // ===========================================================================
  // Stream Commands
  // ===========================================================================

  async xadd(key: string, id: string | '*', fields: Record<string, string>, options?: { nomkstream?: boolean; maxlen?: number; minid?: string; approximate?: boolean; limit?: number }): Promise<string> {
    const cmd: string[] = ['XADD', key];
    if (options?.nomkstream) cmd.push('NOMKSTREAM');
    if (options?.maxlen !== undefined) {
      cmd.push('MAXLEN');
      if (options.approximate) cmd.push('~');
      cmd.push(String(options.maxlen));
      if (options.limit !== undefined) cmd.push('LIMIT', String(options.limit));
    }
    if (options?.minid !== undefined) {
      cmd.push('MINID');
      if (options.approximate) cmd.push('~');
      cmd.push(options.minid);
      if (options.limit !== undefined) cmd.push('LIMIT', String(options.limit));
    }
    cmd.push(id);
    for (const [field, value] of Object.entries(fields)) {
      cmd.push(field, value);
    }
    return this.request<string>(cmd);
  }

  async xlen(key: string): Promise<number> {
    return this.request<number>(['XLEN', key]);
  }

  async xrange(key: string, start: string, end: string, count?: number): Promise<StreamEntry[]> {
    const cmd: string[] = ['XRANGE', key, start, end];
    if (count !== undefined) cmd.push('COUNT', String(count));
    const result = await this.request<[string, string[]][]>(cmd);
    return result.map(([id, fieldValues]) => ({
      id,
      fields: this.parseStreamFields(fieldValues),
    }));
  }

  async xrevrange(key: string, end: string, start: string, count?: number): Promise<StreamEntry[]> {
    const cmd: string[] = ['XREVRANGE', key, end, start];
    if (count !== undefined) cmd.push('COUNT', String(count));
    const result = await this.request<[string, string[]][]>(cmd);
    return result.map(([id, fieldValues]) => ({
      id,
      fields: this.parseStreamFields(fieldValues),
    }));
  }

  private parseStreamFields(fieldValues: string[]): Record<string, string> {
    const fields: Record<string, string> = {};
    for (let i = 0; i < fieldValues.length; i += 2) {
      fields[fieldValues[i]] = fieldValues[i + 1];
    }
    return fields;
  }

  async xdel(key: string, ids: string[]): Promise<number> {
    return this.request<number>(['XDEL', key, ...ids]);
  }

  async xtrim(key: string, options: { maxlen?: number; minid?: string; approximate?: boolean; limit?: number }): Promise<number> {
    const cmd: string[] = ['XTRIM', key];
    if (options.maxlen !== undefined) {
      cmd.push('MAXLEN');
      if (options.approximate) cmd.push('~');
      cmd.push(String(options.maxlen));
      if (options.limit !== undefined) cmd.push('LIMIT', String(options.limit));
    }
    if (options.minid !== undefined) {
      cmd.push('MINID');
      if (options.approximate) cmd.push('~');
      cmd.push(options.minid);
      if (options.limit !== undefined) cmd.push('LIMIT', String(options.limit));
    }
    return this.request<number>(cmd);
  }

  async xinfo(subcommand: 'STREAM' | 'GROUPS' | 'CONSUMERS', key: string, group?: string): Promise<unknown> {
    const cmd: string[] = ['XINFO', subcommand, key];
    if (group) cmd.push(group);
    return this.request<unknown>(cmd);
  }

  async xgroupCreate(key: string, group: string, id: string, options?: { mkstream?: boolean }): Promise<string> {
    const cmd: string[] = ['XGROUP', 'CREATE', key, group, id];
    if (options?.mkstream) cmd.push('MKSTREAM');
    return this.request<string>(cmd);
  }

  async xgroupDestroy(key: string, group: string): Promise<number> {
    return this.request<number>(['XGROUP', 'DESTROY', key, group]);
  }

  async xgroupSetId(key: string, group: string, id: string): Promise<string> {
    return this.request<string>(['XGROUP', 'SETID', key, group, id]);
  }

  async xgroupCreateConsumer(key: string, group: string, consumer: string): Promise<number> {
    return this.request<number>(['XGROUP', 'CREATECONSUMER', key, group, consumer]);
  }

  async xgroupDelConsumer(key: string, group: string, consumer: string): Promise<number> {
    return this.request<number>(['XGROUP', 'DELCONSUMER', key, group, consumer]);
  }

  async xack(key: string, group: string, ids: string[]): Promise<number> {
    return this.request<number>(['XACK', key, group, ...ids]);
  }

  async xpending(key: string, group: string, options?: { start?: string; end?: string; count?: number; consumer?: string; idle?: number }): Promise<unknown> {
    const cmd: string[] = ['XPENDING', key, group];
    if (options?.idle !== undefined) cmd.push('IDLE', String(options.idle));
    if (options?.start && options?.end && options?.count !== undefined) {
      cmd.push(options.start, options.end, String(options.count));
      if (options.consumer) cmd.push(options.consumer);
    }
    return this.request<unknown>(cmd);
  }

  // ===========================================================================
  // JSON Commands (RedisJSON)
  // ===========================================================================

  async jsonSet(key: string, path: string, value: unknown, options?: { nx?: boolean; xx?: boolean }): Promise<string | null> {
    const cmd: string[] = ['JSON.SET', key, path, JSON.stringify(value)];
    if (options?.nx) cmd.push('NX');
    if (options?.xx) cmd.push('XX');
    return this.request<string | null>(cmd);
  }

  async jsonGet(key: string, paths?: string[]): Promise<unknown> {
    const cmd: string[] = ['JSON.GET', key];
    if (paths && paths.length > 0) cmd.push(...paths);
    const result = await this.request<string | null>(cmd);
    return result ? JSON.parse(result) : null;
  }

  async jsonMget(keys: string[], path: string): Promise<unknown[]> {
    const result = await this.request<(string | null)[]>(['JSON.MGET', ...keys, path]);
    return result.map((r) => (r ? JSON.parse(r) : null));
  }

  async jsonDel(key: string, path?: string): Promise<number> {
    const cmd: string[] = ['JSON.DEL', key];
    if (path) cmd.push(path);
    return this.request<number>(cmd);
  }

  async jsonType(key: string, path?: string): Promise<string | string[] | null> {
    const cmd: string[] = ['JSON.TYPE', key];
    if (path) cmd.push(path);
    return this.request<string | string[] | null>(cmd);
  }

  async jsonStrlen(key: string, path?: string): Promise<number | number[] | null> {
    const cmd: string[] = ['JSON.STRLEN', key];
    if (path) cmd.push(path);
    return this.request<number | number[] | null>(cmd);
  }

  async jsonStrappend(key: string, value: string, path?: string): Promise<number | number[] | null> {
    const cmd: string[] = ['JSON.STRAPPEND', key];
    if (path) cmd.push(path);
    cmd.push(JSON.stringify(value));
    return this.request<number | number[] | null>(cmd);
  }

  async jsonArrlen(key: string, path?: string): Promise<number | number[] | null> {
    const cmd: string[] = ['JSON.ARRLEN', key];
    if (path) cmd.push(path);
    return this.request<number | number[] | null>(cmd);
  }

  async jsonArrindex(key: string, path: string, value: unknown, start?: number, stop?: number): Promise<number | number[]> {
    const cmd: string[] = ['JSON.ARRINDEX', key, path, JSON.stringify(value)];
    if (start !== undefined) {
      cmd.push(String(start));
      if (stop !== undefined) cmd.push(String(stop));
    }
    return this.request<number | number[]>(cmd);
  }

  async jsonArrinsert(key: string, path: string, index: number, values: unknown[]): Promise<number | number[]> {
    const cmd: string[] = ['JSON.ARRINSERT', key, path, String(index)];
    for (const v of values) {
      cmd.push(JSON.stringify(v));
    }
    return this.request<number | number[]>(cmd);
  }

  async jsonArrappend(key: string, path: string, values: unknown[]): Promise<number | number[]> {
    const cmd: string[] = ['JSON.ARRAPPEND', key, path];
    for (const v of values) {
      cmd.push(JSON.stringify(v));
    }
    return this.request<number | number[]>(cmd);
  }

  async jsonArrpop(key: string, path?: string, index?: number): Promise<unknown> {
    const cmd: string[] = ['JSON.ARRPOP', key];
    if (path) cmd.push(path);
    if (index !== undefined) cmd.push(String(index));
    const result = await this.request<string | (string | null)[] | null>(cmd);
    if (Array.isArray(result)) {
      return result.map((r) => (r ? JSON.parse(r) : null));
    }
    return result ? JSON.parse(result) : null;
  }

  async jsonArrtrim(key: string, path: string, start: number, stop: number): Promise<number | number[]> {
    return this.request<number | number[]>(['JSON.ARRTRIM', key, path, String(start), String(stop)]);
  }

  async jsonObjkeys(key: string, path?: string): Promise<string[] | string[][] | null> {
    const cmd: string[] = ['JSON.OBJKEYS', key];
    if (path) cmd.push(path);
    return this.request<string[] | string[][] | null>(cmd);
  }

  async jsonObjlen(key: string, path?: string): Promise<number | number[] | null> {
    const cmd: string[] = ['JSON.OBJLEN', key];
    if (path) cmd.push(path);
    return this.request<number | number[] | null>(cmd);
  }

  async jsonNumincrby(key: string, path: string, increment: number): Promise<string> {
    return this.request<string>(['JSON.NUMINCRBY', key, path, String(increment)]);
  }

  async jsonNummultby(key: string, path: string, multiplier: number): Promise<string> {
    return this.request<string>(['JSON.NUMMULTBY', key, path, String(multiplier)]);
  }

  async jsonToggle(key: string, path: string): Promise<number | number[]> {
    return this.request<number | number[]>(['JSON.TOGGLE', key, path]);
  }

  async jsonClear(key: string, path?: string): Promise<number> {
    const cmd: string[] = ['JSON.CLEAR', key];
    if (path) cmd.push(path);
    return this.request<number>(cmd);
  }

  async jsonMerge(key: string, path: string, value: unknown): Promise<string> {
    return this.request<string>(['JSON.MERGE', key, path, JSON.stringify(value)]);
  }

  // ===========================================================================
  // Script Commands
  // ===========================================================================

  async eval(script: string, keys: string[], args: string[]): Promise<unknown> {
    return this.request<unknown>(['EVAL', script, String(keys.length), ...keys, ...args]);
  }

  async evalsha(sha1: string, keys: string[], args: string[]): Promise<unknown> {
    return this.request<unknown>(['EVALSHA', sha1, String(keys.length), ...keys, ...args]);
  }

  async scriptLoad(script: string): Promise<string> {
    return this.request<string>(['SCRIPT', 'LOAD', script]);
  }

  async scriptExists(sha1s: string[]): Promise<number[]> {
    return this.request<number[]>(['SCRIPT', 'EXISTS', ...sha1s]);
  }

  async scriptFlush(mode?: 'ASYNC' | 'SYNC'): Promise<string> {
    const cmd: string[] = ['SCRIPT', 'FLUSH'];
    if (mode) cmd.push(mode);
    return this.request<string>(cmd);
  }

  // ===========================================================================
  // Transaction Commands
  // ===========================================================================

  async multi(): Promise<string> {
    return this.request<string>(['MULTI']);
  }

  async exec(): Promise<unknown[]> {
    return this.request<unknown[]>(['EXEC']);
  }

  async discard(): Promise<string> {
    return this.request<string>(['DISCARD']);
  }
}

// =============================================================================
// Factory Function
// =============================================================================

/**
 * Create a Redis client instance with tenant-specific credentials.
 *
 * MULTI-TENANT: Each request provides its own credentials via headers,
 * allowing a single server deployment to serve multiple tenants.
 *
 * @param credentials - Tenant credentials parsed from request headers
 */
export function createRedisClient(credentials: TenantCredentials): RedisClient {
  return new RedisClientImpl(credentials);
}
