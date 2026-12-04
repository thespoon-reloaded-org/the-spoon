import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "@/generated/prisma";

import { env } from "./env";

// Une instance Cloud SQL (max_connections = 50) est partagée par toutes les
// productions de la formation : 3 connexions par service au plus (10 par
// défaut), soit 14 environnements × 3 = 42.
// connectionTimeoutMillis : si la base ne répond pas (elle est arrêtée la nuit,
// de minuit à 7 h), la page échoue au bout de 5 s au lieu d'attendre sans fin.
function createPrismaClient() {
  return new PrismaClient({
    adapter: new PrismaPg({
      connectionString: env.DATABASE_URL,
      max: 3,
      connectionTimeoutMillis: 5000,
    }),
  });
}

// Next.js recharge les modules à chaud en dev : on réutilise la même instance
// pour ne pas ouvrir un nouveau pool de connexions à chaque rechargement.
const globalForPrisma = globalThis as unknown as { prisma?: ReturnType<typeof createPrismaClient> };

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
