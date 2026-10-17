const { redisClient } = require("../config/radisConfig");

const getRedisClient = () => (redisClient && redisClient.isOpen ? redisClient : null);
const isRedisAvailable = () => !!getRedisClient();

module.exports = { getRedisClient, isRedisAvailable };
