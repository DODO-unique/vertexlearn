import { redisClient } from "../config/redis.js";

export async function createRedisValue(
  key: string,
  value: string,
  expiresInSeconds?: number,
) {
  const options = {
    NX: true,
    ...(expiresInSeconds === undefined ? {} : { EX: expiresInSeconds }),
  };
  return (await redisClient.set(key, value, options)) === "OK";
}

export function readRedisValue(key: string) {
  return redisClient.get(key);
}

export async function updateRedisValue(
  key: string,
  value: string,
  expiresInSeconds?: number,
) {
  const options =
    expiresInSeconds === undefined ? {} : { EX: expiresInSeconds };
  return (await redisClient.set(key, value, options)) === "OK";
}

export async function incrementRedisCounters(keys: string[]) {
  if (keys.length === 0) return;

  const transaction = redisClient.multi();
  for (const key of keys) transaction.incr(key);
  await transaction.exec();
}

export async function decrementRedisCounter(key: string) {
  const result = await redisClient.eval(
    `
      local count = redis.call("DECR", KEYS[1])
      if count < 0 then
        redis.call("SET", KEYS[1], 0)
        return 0
      end
      return count
    `,
    { keys: [key], arguments: [] },
  );
  if (typeof result !== "number")
    throw new Error("Invalid Redis counter response");
  return result;
}

export async function deleteRedisValue(key: string) {
  return (await redisClient.del(key)) > 0;
}

export async function redisValueExists(key: string) {
  return (await redisClient.exists(key)) > 0;
}

const incrementExpiringCounterScript = `
local count = redis.call("INCR", KEYS[1])
if count == 1 then
  redis.call("EXPIRE", KEYS[1], ARGV[1])
end
return { count, redis.call("TTL", KEYS[1]) }
`;

export async function incrementExpiringCounter(
  key: string,
  expiresInSeconds: number,
) {
  const result = await redisClient.eval(incrementExpiringCounterScript, {
    keys: [key],
    arguments: [String(expiresInSeconds)],
  });
  if (!Array.isArray(result) || result.length !== 2)
    throw new Error("Unexpected Redis counter response");

  const [count, ttlSeconds] = result;
  if (typeof count !== "number" || typeof ttlSeconds !== "number")
    throw new Error("Invalid Redis counter response");

  return { count, ttlSeconds };
}
