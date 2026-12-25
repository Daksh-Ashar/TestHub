import type { Response } from "express";
import type { AuthRequest } from "../../middlewares/authMiddlewares.js";
import * as ResultService from "./result.service.js";
import { respondWithError } from "../../utils/errorResponse.js";
import { parsePaginationParams } from "../../utils/pagination.js";

export const getTestResultsForCreator = async (
  req: AuthRequest<{ testId: string }>,
  res: Response,
) => {
  try {
    const { testId } = req.params;

    const results = await ResultService.getTestResultsForCreator(
      testId,
      req.user!.userId,
    );

    res.json(results);
  } catch (error: unknown) {
    return respondWithError(res, error, "Fetching test results failed");
  }
};

export const getParticipantResults = async (
  req: AuthRequest,
  res: Response,
) => {
  try {
    const parsedPagination = parsePaginationParams(
      req.query.page,
      req.query.pageSize,
    );
    if ("error" in parsedPagination) {
      res.status(400).json({ message: parsedPagination.error });
      return;
    }

    const results = await ResultService.getParticipantResults(
      req.user!.userId,
      parsedPagination.pagination,
    );
    res.json(results);
  } catch (error: unknown) {
    return respondWithError(res, error, "Fetching participant results failed");
  }
};
