import { Types } from "mongoose";
import type { Response } from "express";
import { ClassService } from "./class.service.js";
import type { CreateClassBody, JoinClassBody } from "../../constants/roles.js";
import type { AuthenticatedRequestWithBody } from "../../types/express.js";
import type { UserPayload } from "../../types/express.js";
import { respondWithError } from "../../utils/errorResponse.js";
import { parsePaginationParams } from "../../utils/pagination.js";

const MAX_CLASS_NAME_LENGTH = 200;
const MAX_DESCRIPTION_LENGTH = 500;

export class ClassController {
  static async createClass(
    req: AuthenticatedRequestWithBody<CreateClassBody, UserPayload>,
    res: Response,
  ) {
    try {
      const name: unknown = req.body?.name;
      const description: unknown = req.body?.description;

      if (typeof name !== "string") {
        res.status(400).json({ message: "Class name is required" });
        return;
      }

      if (description !== undefined && typeof description !== "string") {
        res.status(400).json({ message: "Description must be text" });
        return;
      }

      const trimmedName = name.trim();
      const trimmedDescription =
        typeof description === "string" ? description.trim() : "";

      if (!trimmedName) {
        res.status(400).json({ message: "Class name cannot be blank" });
        return;
      }

      if (trimmedName.length > MAX_CLASS_NAME_LENGTH) {
        res.status(400).json({
          message: `Class name must be ${MAX_CLASS_NAME_LENGTH} characters or fewer`,
        });
        return;
      }

      if (trimmedDescription.length > MAX_DESCRIPTION_LENGTH) {
        res.status(400).json({
          message: `Description must be ${MAX_DESCRIPTION_LENGTH} characters or fewer`,
        });
        return;
      }

      const creatorId = new Types.ObjectId(req.user.userId);
      const cls = await ClassService.createClass(
        trimmedName,
        trimmedDescription,
        creatorId,
      );
      res.status(201).json(cls);
    } catch (err: unknown) {
      return respondWithError(res, err, "Creating class failed");
    }
  }

  static async joinClass(
    req: AuthenticatedRequestWithBody<JoinClassBody, UserPayload>,
    res: Response,
  ) {
    try {
      const joinCode: unknown = req.body?.joinCode;
      if (typeof joinCode !== "string" || !/^[A-Z0-9]{6}$/.test(joinCode)) {
        res.status(400).json({
          message: "Join code must be 6 uppercase letters or numbers",
        });
        return;
      }

      const participantId = new Types.ObjectId(req.user.userId);
      const cls = await ClassService.joinClass(participantId, joinCode);
      res.status(200).json(cls);
    } catch (err: unknown) {
      return respondWithError(res, err, "Joining class failed");
    }
  }

  static async getMyClasses(
    req: AuthenticatedRequestWithBody<unknown, UserPayload>,
    res: Response,
  ) {
    try {
      const userId = new Types.ObjectId(req.user.userId);
      const role = req.user.role;
      const classes = await ClassService.getMyClasses(userId, role);
      res.status(200).json(classes);
    } catch (err: unknown) {
      return respondWithError(res, err, "Fetching classes failed");
    }
  }

  static async getParticipants(
    req: AuthenticatedRequestWithBody<{ classId: string }, UserPayload>,
    res: Response,
  ) {
    try {
      const creatorId = new Types.ObjectId(req.user.userId);
      const { classId } = req.params;

      if (classId == undefined) {
        res.status(400).json({ message: "Class ID is required" });
        return;
      }

      if (typeof classId !== "string" || classId.length === 0) {
        res.status(400).json({ message: "Invalid Class ID" });
        return;
      }

      const parsedPagination = parsePaginationParams(
        req.query.page,
        req.query.pageSize,
      );
      if ("error" in parsedPagination) {
        res.status(400).json({ message: parsedPagination.error });
        return;
      }

      const participants = await ClassService.getParticipants(
        creatorId,
        classId,
        parsedPagination.pagination,
      );
      res.status(200).json(participants);
    } catch (err: unknown) {
      return respondWithError(res, err, "Fetching participants failed");
    }
  }

  static async addParticipant(
    req: AuthenticatedRequestWithBody<{ email: string }, UserPayload>,
    res: Response,
  ) {
    try {
      const { classId } = req.params;
      const email: unknown = req.body?.email;

      if (typeof classId !== "string" || !classId) {
        res.status(400).json({ message: "Class ID is required" });
        return;
      }

      if (typeof email !== "string" || !email.trim()) {
        res.status(400).json({ message: "Participant email is required" });
        return;
      }

      const participant = await ClassService.addParticipant(
        new Types.ObjectId(req.user.userId),
        classId,
        email,
      );
      res.status(201).json(participant);
    } catch (err: unknown) {
      return respondWithError(res, err, "Adding participant failed");
    }
  }
}
