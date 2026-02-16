import bcrypt from "bcryptjs";
import { PrismaClient, Role } from "@prisma/client";

const prisma = new PrismaClient();

const ADMIN_USERNAME = "admin";
const ADMIN_PASSWORD = "123456";
const BCRYPT_ROUNDS = 10;
const PASSWORD_FIELD_NAME = "passwordHash";

async function main() {
  console.log("[seed:admin] Iniciando seed do admin...");
  console.log(`[seed:admin] Campo de senha utilizado: ${PASSWORD_FIELD_NAME}`);

  await prisma.$connect();

  const existingAdmin = await prisma.user.findUnique({
    where: { username: ADMIN_USERNAME },
    select: { id: true },
  });

  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, BCRYPT_ROUNDS);

  await prisma.user.upsert({
    where: { username: ADMIN_USERNAME },
    update: {
      passwordHash,
      role: Role.SUPERVISOR,
    },
    create: {
      username: ADMIN_USERNAME,
      passwordHash,
      role: Role.SUPERVISOR,
    },
  });

  if (existingAdmin) {
    console.log("[seed:admin] Admin atualizado com sucesso.");
  } else {
    console.log("[seed:admin] Admin criado com sucesso.");
  }

  console.log("✅ Admin seed finalizado com sucesso");
}

main()
  .catch((error: unknown) => {
    console.error("[seed:admin] Erro ao executar seed do admin:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
