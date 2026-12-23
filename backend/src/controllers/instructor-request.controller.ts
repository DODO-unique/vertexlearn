import { z } from "zod";
import * as instructorRequestRepository from "../repository/instructor-request.repository.js";
import { asyncRoute } from "../utils/async-route.js";
import { scalar } from "../utils/scalar.js";

export const getMyInstructorRequest = asyncRoute(async (req, res) => {
  const request = await instructorRequestRepository.getLatestInstructorRequest(
    req.user!.id,
  );
  res.json(request ? scalar(request) : null);
});

export const submitInstructorRequest = asyncRoute(async (req, res) => {
  if (req.user!.roles.includes("instructor"))
    return res.status(409).json({
      error: {
        code: "ALREADY_INSTRUCTOR",
        message: "You already have instructor access",
      },
    });

  const { reason } = z
    .object({ reason: z.string().trim().min(1).max(5000) })
    .parse(req.body);
  const request = await instructorRequestRepository.createInstructorRequest(
    req.user!.id,
    reason,
  );
  if (!request)
    return res.status(409).json({
      error: {
        code: "PENDING_REQUEST_EXISTS",
        message: "You already have a pending instructor request",
      },
    });
  res.status(201).json(scalar(request));
});

export const listPendingInstructorRequests = asyncRoute(async (_req, res) => {
  const requests =
    await instructorRequestRepository.listPendingInstructorRequests();
  res.json(requests.map((request) => scalar(request)));
});

export const reviewInstructorRequest = asyncRoute(async (req, res) => {
  const { decision } = z
    .object({ decision: z.enum(["approved", "rejected"]) })
    .parse(req.body);
  const result = await instructorRequestRepository.reviewInstructorRequest({
    requestId: z.uuid().parse(req.params.id),
    reviewerId: req.user!.id,
    decision,
  });
  if (!result)
    return res.status(404).json({
      error: {
        code: "NOT_FOUND",
        message: "Instructor request not found",
      },
    });
  if (!result.updated)
    return res.status(409).json({
      error: {
        code: "REQUEST_ALREADY_REVIEWED",
        message: "Instructor request has already been reviewed",
      },
    });
  res.json(scalar(result.request));
});
