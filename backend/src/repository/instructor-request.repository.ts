import { changeUserRole } from "./admin.repository.js";
import { prisma } from "./prisma.js";

type InstructorRequest = {
  id: string;
  user_id: string;
  reason: string;
  status: "pending" | "approved" | "rejected";
  reviewed_by: string | null;
  reviewed_at: Date | null;
  created_at: Date;
};

export function getLatestInstructorRequest(userId: string) {
  return prisma.$queryRaw<InstructorRequest[]>`
    SELECT id, user_id, reason, status, reviewed_by, reviewed_at, created_at
    FROM instructor_requests
    WHERE user_id = ${userId}::uuid
    ORDER BY created_at DESC
    LIMIT 1
  `.then((requests) => requests[0] ?? null);
}

export async function createInstructorRequest(userId: string, reason: string) {
  const requests = await prisma.$queryRaw<InstructorRequest[]>`
    INSERT INTO instructor_requests (user_id, reason)
    VALUES (${userId}::uuid, ${reason})
    ON CONFLICT (user_id) WHERE status = 'pending' DO NOTHING
    RETURNING id, user_id, reason, status, reviewed_by, reviewed_at, created_at
  `;
  return requests[0] ?? null;
}

export function listPendingInstructorRequests() {
  return prisma.$queryRaw<
    (InstructorRequest & { full_name: string; email: string })[]
  >`
    SELECT requests.id, requests.user_id, requests.reason, requests.status,
           requests.reviewed_by, requests.reviewed_at, requests.created_at,
           users.full_name, users.email
    FROM instructor_requests AS requests
    JOIN users ON users.id = requests.user_id
    WHERE requests.status = 'pending'
    ORDER BY requests.created_at ASC
  `;
}

export async function reviewInstructorRequest(input: {
  requestId: string;
  reviewerId: string;
  decision: "approved" | "rejected";
}) {
  return prisma.$transaction(async (transaction) => {
    const [request] = await transaction.$queryRaw<InstructorRequest[]>`
      SELECT id, user_id, reason, status, reviewed_by, reviewed_at, created_at
      FROM instructor_requests
      WHERE id = ${input.requestId}::uuid
      FOR UPDATE
    `;
    if (!request) return null;
    if (request.status !== "pending") return { updated: false, request };

    if (input.decision === "approved") {
      await changeUserRole(
        {
          userId: request.user_id,
          roleName: "instructor",
          action: "assign",
        },
        transaction,
      );
    }

    const [updatedRequest] = await transaction.$queryRaw<InstructorRequest[]>`
      UPDATE instructor_requests
      SET status = ${input.decision},
          reviewed_by = ${input.reviewerId}::uuid,
          reviewed_at = now()
      WHERE id = ${input.requestId}::uuid
      RETURNING id, user_id, reason, status, reviewed_by, reviewed_at, created_at
    `;
    return { updated: true, request: updatedRequest! };
  });
}
