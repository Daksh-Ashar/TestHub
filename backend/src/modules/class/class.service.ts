import { ClassModel } from "./class.model.js";
import type { IClass } from "./class.model.js";
import mongoose from "mongoose";
import { randomInt } from "node:crypto";
import { ROLES } from "../../constants/roles.js";
import type { Role } from "../../constants/roles.js";
import { User } from "../user/User.js";
import {
  createPaginatedResponse,
  type PaginationOptions,
} from "../../utils/pagination.js";

const JOIN_CODE_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const JOIN_CODE_LENGTH = 6;
const JOIN_CODE_GENERATION_ATTEMPTS = 5;

export const generateJoinCode = () => {
  let code = "";
  for (let i = 0; i < JOIN_CODE_LENGTH; i++) {
    code += JOIN_CODE_ALPHABET.charAt(randomInt(JOIN_CODE_ALPHABET.length));
  }
  return code;
};

export class ClassService {
  // CREATOR creates a class
  static async createClass(
    name: string,
    description: string,
    creatorId: mongoose.Types.ObjectId,
  ): Promise<IClass> {
    for (let attempt = 0; attempt < JOIN_CODE_GENERATION_ATTEMPTS; attempt++) {
      try {
        return await ClassModel.create({
          name: name.trim(),
          description: description.trim(),
          creatorId,
          participants: [],
          joinCode: generateJoinCode(),
        });
      } catch (error) {
        if (
          error instanceof mongoose.mongo.MongoServerError &&
          error.code === 11000
        ) {
          continue;
        }
        throw error;
      }
    }

    throw new Error("Unable to generate a unique join code");
  }

  // PARTICIPANT joins a class
  static async joinClass(
    participantId: mongoose.Types.ObjectId,
    joinCode: string,
  ) {
    const cls = await ClassModel.findOne({ joinCode });
    if (!cls) throw new Error("Invalid join code");

    // avoid duplicate join
    if (cls.participants.includes(participantId)) return cls;

    cls.participants.push(participantId);
    await cls.save();

    return cls;
  }

  // Fetch classes based on role
  static async getMyClasses(userId: mongoose.Types.ObjectId, role: Role) {
    if (role === ROLES.CREATOR) {
      return await ClassModel.find({ creatorId: userId }).select(
        "_id joinCode createdAt name description",
      );
    } else {
      return await ClassModel.find({ participants: userId }).select(
        "_id joinCode createdAt name description",
      );
    }
  }

  // Fetch participants of a class (for creator role)
  static async getParticipants(
    creatorId: mongoose.Types.ObjectId,
    classId: string,
    pagination: PaginationOptions,
  ) {
    const cls = await ClassModel.findById(classId).select(
      "creatorId participants",
    );
    if (!cls) throw new Error("Class not found");
    if (cls.creatorId.toString() !== creatorId.toString()) {
      throw new Error("Not authorized to view participants of this class");
    }

    const totalCount = cls.participants.length;
    const participantIds = cls.participants.slice(
      pagination.skip,
      pagination.skip + pagination.pageSize,
    );
    const participants = await User.find({
      _id: { $in: participantIds },
    }).select("_id name email");
    const participantById = new Map(
      participants.map((participant) => [
        participant._id.toString(),
        participant,
      ]),
    );
    const records = participantIds
      .map((participantId) => participantById.get(participantId.toString()))
      .filter((participant) => participant !== undefined);

    return createPaginatedResponse(records, totalCount, pagination);
  }

  static async addParticipant(
    creatorId: mongoose.Types.ObjectId,
    classId: string,
    email: string,
  ) {
    const cls = await ClassModel.findById(classId);
    if (!cls) throw new Error("Class not found");
    if (!cls.creatorId.equals(creatorId)) throw new Error("Not authorized");

    const participant = await User.findOne({
      email: email.trim().toLowerCase(),
      role: ROLES.PARTICIPANT,
    }).select("_id name email");
    if (!participant) throw new Error("Participant not found");

    await ClassModel.updateOne(
      { _id: cls._id },
      { $addToSet: { participants: participant._id } },
    );

    return {
      _id: participant._id,
      name: participant.name,
      email: participant.email,
    };
  }
}
