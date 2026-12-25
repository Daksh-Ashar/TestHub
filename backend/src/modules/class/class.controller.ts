import { Types } from "mongoose";
import type { Response } from "express";
import { ClassService } from "./class.service.js";
import type { CreateClassBody, JoinClassBody } from "../../constants/roles.js";
import type { AuthenticatedRequestWithBody } from "../../types/express.js";
import type { UserPayload } from "../../types/express.js";
import { respondWithError } from "../../utils/errorResponse.js";

export class ClassController {
  static async createClass(
    req: AuthenticatedRequestWithBody<CreateClassBody, UserPayload>,
    res: Response,
  ) {
    try {
      const { name, description } = req.body;
      const creatorId = new Types.ObjectId(req.user.userId);
      const cls = await ClassService.createClass(name, description, creatorId);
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

      const participants = await ClassService.getParticipants(
        creatorId,
        classId,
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
