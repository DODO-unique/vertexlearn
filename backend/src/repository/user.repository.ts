import { prisma } from "./prisma.js";
import type { Role } from "../types/auth.js";

export async function rolesFor(id: string): Promise<Role[]> {
  const assignments = await prisma.user_roles.findMany({
    where: { user_id: id },
    include: { roles: { select: { name: true } } },
  });
  return assignments.map(({ roles }) => roles.name as Role);
}

export async function findUserByEmail(email: string) {
  return prisma.users.findUnique({ where: { email } });
}

export function findUserProfile(id: string) {
  return prisma.users.findUnique({
    where: { id },
    select: {
      id: true,
      full_name: true,
      email: true,
      avatar_url: true,
      is_active: true,
      created_at: true,
    },
  });
}

export async function registerStudent(input: {
  fullName: string;
  email: string;
  passwordHash: string;
}) {
  return prisma.$transaction(async (transaction) => {
    const studentRole = await transaction.roles.findUnique({
      where: { name: "student" },
      select: { id: true },
    });

    if (!studentRole) {
      await transaction.roles.createMany({
        data: [
          { name: "student" },
          { name: "instructor" },
          { name: "admin" },
        ],
        skipDuplicates: true,
      });
    }

    const role = await transaction.roles.findUniqueOrThrow({
      where: { name: "student" },
      select: { id: true },
    });
    const user = await transaction.users.create({
      data: {
        full_name: input.fullName,
        email: input.email,
        password_hash: input.passwordHash,
      },
      select: { id: true, full_name: true, email: true },
    });
    await transaction.user_roles.create({
      data: { user_id: user.id, role_id: role.id },
    });
    await transaction.streaks.create({ data: { user_id: user.id } });
    return user;
  });
}
