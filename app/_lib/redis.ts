import Redis from 'ioredis';

// Configuração do Redis - OPCIONAL em produção
const redisUrl = process.env.REDIS_URL;

// Mock do Redis para quando não está configurado
const createMockRedis = () => ({
  get: async () => null,
  set: async () => 'OK',
  del: async () => 1,
  flushall: async () => 'OK',
  on: () => {},
  quit: async () => {},
});

// Só criar conexão real se REDIS_URL estiver configurado
let redis: any;

if (redisUrl) {
  redis = new Redis(redisUrl, {
    maxRetriesPerRequest: 3,
    retryStrategy(times) {
      const delay = Math.min(times * 50, 2000);
      return delay;
    },
    reconnectOnError(err) {
      const targetError = 'READONLY';
      if (err.message.includes(targetError)) {
        return true;
      }
      return false;
    },
    lazyConnect: true, // Não conectar automaticamente
  });

  // Tratamento de erros
  redis.on('error', (error: Error) => {
    console.error('[Redis] Erro de conexão:', error.message);
  });

  redis.on('connect', () => {
    console.log('[Redis] Conectado com sucesso');
  });
} else {
  console.log('[Redis] REDIS_URL não configurado, usando mock');
  redis = createMockRedis();
}

export { redis }; 
