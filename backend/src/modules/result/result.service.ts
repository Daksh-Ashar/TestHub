import { SubmissionModel } from "../submission/submission.model.js";
import { TestModel } from "../Exam/test.model.js";
import {
  createPaginatedResponse,
  type PaginationOptions,
} from "../../utils/pagination.js";

export const getTestResultsForCreator = async (
  testId: string,
  creatorId: string,
) => {
  const test = await TestModel.findById(testId);
  if (!test) throw new Error("Test not found");
  if (test.createdBy.toString() !== creatorId)
    throw new Error("Not authorized");

  const submissions = await SubmissionModel.find({ testId }).populate(
    "participantId",
    "name email",
  );

  if (!submissions.length) throw new Error("No submissions found");

  // Calculate stats
  const scores = submissions.map((s) => s.score);
  const total = scores.reduce((a, b) => a + b, 0);
  const avg = total / scores.length;
  const max = Math.max(...scores);
  const min = Math.min(...scores);

  return { submissions, avg, max, min };
};

export const getParticipantResults = async (
  participantId: string,
  pagination: PaginationOptions,
) => {
  const filter = { participantId };
  const [records, totalCount] = await Promise.all([
    SubmissionModel.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(pagination.skip)
      .limit(pagination.pageSize)
      .populate("testId", "title"),
    SubmissionModel.countDocuments(filter),
  ]);

  return createPaginatedResponse(records, totalCount, pagination);
};
