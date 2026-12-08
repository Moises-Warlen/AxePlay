import { PrismaClient } from '@prisma/client';
import { execSync } from 'child_process';
import path from 'path';

const prisma = new PrismaClient();

async function checkAndSeed() {
  try {
    const usersCount = await prisma.user.count();
    if (usersCount > 0) {
      console.log(`ℹ️ Banco MYSTRA já inicializado (${usersCount} contas encontradas). Seed pulado para preservar dados.`);
      return;
    }
    console.log('🌱 Banco de produção vazio detectado. Executando carga inicial da MYSTRA...');
    execSync('npx tsx ./src/seed.ts', {
      cwd: path.resolve(__dirname, '..'),
      stdio: 'inherit',
    });
  } finally {
    await prisma.$disconnect();
  }
}

checkAndSeed().catch((err) => {
  console.error('❌ Erro ao verificar/executar seed inicial:', err);
  process.exit(1);
});
