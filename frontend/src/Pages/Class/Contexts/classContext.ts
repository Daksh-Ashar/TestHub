import { createContext, useContext } from "react";
import type { PaginatedResponse } from "../../../Types/pagination.type";

export interface Class {
  _id: string;
  name: string;
  description?: string;
  joinCode: string;
  createdAt: string;
}

export interface Participant {
  _id: string;
  name: string;
  email: string;
}

export interface ClassContextType {
  classes: Class[];
  classesLoading: boolean;
  classesError: string | null;
  loading: boolean;
  fetchClasses: () => Promise<void>;
  fetchParticipants: (
    classId: string,
    page: number,
    pageSize: number,
  ) => Promise<PaginatedResponse<Participant>>;
  addParticipant: (classId: string, email: string) => Promise<Participant>;
  createClass: (name: string, description: string) => Promise<void>;
}

export const ClassContext = createContext<ClassContextType | null>(null);

export const useClassContext = () => {
  const context = useContext(ClassContext);
  if (!context) {
    throw new Error("useClassContext must be used within ClassProvider");
  }
  return context;
};
