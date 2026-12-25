import { TestModel } from "./test.model.js";
import { ClassModel } from "../class/class.model.js";
import { SubmissionModel } from "../submission/submission.model.js";
import { Types } from "mongoose";
import {
  createPaginatedResponse,
  type PaginationOptions,
} from "../../utils/pagination.js";

export const createTest = async (
  title: string,
  description: string,
  classId: string,
  duration: number,
  creatorId: string,
) => {
  const classExists = await ClassModel.findById(classId);

  if (!classExists) {
    throw new Error("Class not found");
  }

  if (classExists.creatorId.toString() !== creatorId) {
    throw new Error("Not authorized for this class");
  }

  const test = await TestModel.create({
    title,
    description,
    classId,
    duration,
    createdBy: creatorId,
  });

  return test;
};

export const publishTest = async (testId: string, creatorId: string) => {
  const test = await TestModel.findById(testId);

  if (!test) throw new Error("Test not found");

  if (test.createdBy.toString() !== creatorId) {
    throw new Error("Not authorized");
  }

  test.isPublished = true;
  await test.save();

  return test;
};

export const updateTest = async (
  testId: string,
  creatorId: string,
  updates: { title: string; description: string; duration: number },
) => {
  const test = await TestModel.findById(testId);
  if (!test) throw new Error("Test not found");
  if (test.createdBy.toString() !== creatorId)
    throw new Error("Not authorized");

  test.title = updates.title.trim();
  test.description = updates.description.trim();
  test.duration = updates.duration;
  await test.save();

  return test;
};

export const getTestByClassId = async (
  classId: string,
  userId: string,
  role: string,
  pagination: PaginationOptions,
) => {
  const filter = { classId, isPublished: true };
  const [tests, totalCount] = await Promise.all([
    TestModel.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(pagination.skip)
      .limit(pagination.pageSize),
    TestModel.countDocuments(filter),
  ]);

  if (role === "participant") {
    const submittedTestIds = new Set(
      (
        await SubmissionModel.find({
          participantId: userId,
          testId: { $in: tests.map((test) => test._id) },
        }).distinct("testId")
      ).map((testId) => testId.toString()),
    );

    const records = tests.map((test) => ({
      ...test.toObject(),
      hasSubmitted: submittedTestIds.has(test._id.toString()),
    }));
    return createPaginatedResponse(records, totalCount, pagination);
  }

  return createPaginatedResponse(tests, totalCount, pagination);
};

export const getTestListByRole = async (
  userId: string,
  role: string,
  pagination: PaginationOptions,
) => {
  if (role === "creator") {
    const filter = { createdBy: userId };
    const [records, totalCount] = await Promise.all([
      TestModel.find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip(pagination.skip)
        .limit(pagination.pageSize),
      TestModel.countDocuments(filter),
    ]);
    return createPaginatedResponse(records, totalCount, pagination);
  }

  if (role === "participant") {
    const classes = await ClassModel.find({
      participants: userId,
    }).select("_id");

    const classIds = classes.map((c) => c._id);

    if (classIds.length === 0) {
      return createPaginatedResponse([], 0, pagination);
    }

    const filter = {
      classId: { $in: classIds },
      isPublished: true,
    };
    const [tests, totalCount] = await Promise.all([
      TestModel.find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip(pagination.skip)
        .limit(pagination.pageSize),
      TestModel.countDocuments(filter),
    ]);

    const submittedTestIds = new Set(
      (
        await SubmissionModel.find({
          participantId: userId,
          testId: { $in: tests.map((test) => test._id) },
        }).distinct("testId")
      ).map((testId) => testId.toString()),
    );

    const records = tests.map((test) => ({
      ...test.toObject(),
      hasSubmitted: submittedTestIds.has(test._id.toString()),
    }));
    return createPaginatedResponse(records, totalCount, pagination);
  }

  throw new Error("Invalid role");
};

export const getBasicInfoByTestId = async (
  testId: string,
  userId: Types.ObjectId,
  role: string,
) => {
  const test = await TestModel.findById(testId);
  if (!test) throw new Error("Test not found");

  if (role === "creator" && test.createdBy.equals(userId)) {
    return test;
  }

  if (role === "participant") {
    const classInfo = await ClassModel.findById(test.classId);
    if (!classInfo) throw new Error("Class not found");

    if (classInfo.participants.includes(userId) && test.isPublished) {
      const submission = await SubmissionModel.exists({
        testId: test._id,
        participantId: userId,
      });
      if (submission) throw new Error("Test already submitted");

      return test;
    }
  }

  throw new Error("Not authorized to view this test");
};
