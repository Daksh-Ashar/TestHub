import type { Response } from "express";
import * as TestService from "./test.service.js";
import type { AuthRequest } from "../../middlewares/authMiddlewares.js";
import type { AuthenticatedRequestWithBody } from "../../types/express.js";
import type { UserPayload } from "../../types/express.js";
import type { CreateTestBody, UpdateTestBody } from "../../constants/roles.js";
import { Types } from "mongoose";
import { respondWithError } from "../../utils/errorResponse.js";
import { parsePaginationParams } from "../../utils/pagination.js";

const sanitizePlainText = (value: string) =>
  value
    .replace(/<[^>]*>/g, "")
    .split("")
    .filter((character) => {
      const code = character.charCodeAt(0);
      return (
        code === 9 ||
        code === 10 ||
        code === 13 ||
        (code >= 32 && (code < 127 || code > 159))
      );
    })
    .join("")
    .trim();

export const createTest = async (
  req: AuthenticatedRequestWithBody<CreateTestBody, UserPayload>,
  res: Response,
) => {
  try {
    const { title, description, classId, duration } = req.body;

    const test = await TestService.createTest(
      title,
      description,
      classId,
      duration,
      req.user!.userId,
    );

    res.status(201).json(test);
  } catch (error: unknown) {
    return respondWithError(res, error, "Creating test failed");
  }
};

export const publishTest = async (
  req: AuthRequest<{ testId: string }>,
  res: Response,
) => {
  try {
    const { testId } = req.params;

    const test = await TestService.publishTest(testId, req.user!.userId);

    res.json(test);
  } catch (error: unknown) {
    return respondWithError(res, error, "Publishing test failed");
  }
};

export const updateTest = async (
  req: AuthenticatedRequestWithBody<UpdateTestBody, UserPayload>,
  res: Response,
) => {
  try {
    const { testId } = req.params;
    const { title, description, duration } = req.body;
    if (typeof testId !== "string" || !testId) {
      res.status(400).json({ message: "Test ID is required" });
      return;
    }

    if (
      typeof title !== "string" ||
      typeof description !== "string" ||
      typeof duration !== "number" ||
      !Number.isFinite(duration) ||
      duration <= 0
    ) {
      res.status(400).json({ message: "Enter a title and valid duration." });
      return;
    }

    const sanitizedTitle = sanitizePlainText(title);
    const sanitizedDescription = sanitizePlainText(description);
    if (!sanitizedTitle) {
      res.status(400).json({ message: "Test name is required." });
      return;
    }
    if (sanitizedTitle.length > 200 || sanitizedDescription.length > 500) {
      res.status(400).json({
        message:
          "Test name must be 200 characters or fewer and description must be 500 characters or fewer.",
      });
      return;
    }

    const test = await TestService.updateTest(testId, req.user.userId, {
      title: sanitizedTitle,
      description: sanitizedDescription,
      duration,
    });
    res.json(test);
  } catch (error: unknown) {
    return respondWithError(res, error, "Updating test failed");
  }
};

export const getTestByClassId = async (
  req: AuthRequest<{ classId: string }>,
  res: Response,
) => {
  try {
    const { classId } = req.params;
    const parsedPagination = parsePaginationParams(
      req.query.page,
      req.query.pageSize,
    );
    if ("error" in parsedPagination) {
      res.status(400).json({ message: parsedPagination.error });
      return;
    }

    const tests = await TestService.getTestByClassId(
      classId,
      req.user!.userId,
      req.user!.role,
      parsedPagination.pagination,
    );
    res.json(tests);
  } catch (error: unknown) {
    return respondWithError(res, error, "Fetching class tests failed");
  }
};

export const getTestListByRole = async (req: AuthRequest, res: Response) => {
  try {
    const parsedPagination = parsePaginationParams(
      req.query.page,
      req.query.pageSize,
    );
    if ("error" in parsedPagination) {
      res.status(400).json({ message: parsedPagination.error });
      return;
    }

    const tests = await TestService.getTestListByRole(
      req.user!.userId,
      req.user!.role,
      parsedPagination.pagination,
    );
    res.json(tests);
  } catch (error: unknown) {
    return respondWithError(res, error, "Fetching test list failed");
  }
};

export const getBasicInfoByTestId = async (
  req: AuthRequest<{ testId: string }>,
  res: Response,
) => {
  try {
    const { testId } = req.params;
    const userId = new Types.ObjectId(req.user!.userId);
    const testInfo = await TestService.getBasicInfoByTestId(
      testId,
      userId,
      req.user!.role,
    );
    res.json(testInfo);
  } catch (error: unknown) {
    return respondWithError(res, error, "Fetching test details failed");
  }
};
