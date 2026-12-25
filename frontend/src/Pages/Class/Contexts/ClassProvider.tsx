import { useCallback, useMemo, useState, type ReactNode } from "react";
import api from "../../../api/axios";
import {
  ClassContext,
  type Class,
  type ClassContextType,
  type Participant,
} from "./classContext";

export const ClassProvider = ({ children }: { children: ReactNode }) => {
  const [classes, setClasses] = useState<Class[]>([]);
  const [classesLoading, setClassesLoading] = useState(true);
  const [classesError, setClassesError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchClasses = useCallback(async () => {
    try {
      setClassesLoading(true);
      setClassesError(null);
      const res = await api.get<Class[]>("/classes/my");
      setClasses(res.data);
    } catch (err) {
      console.error("Fetch classes failed", err);
      setClassesError("Unable to load class details. Please try again.");
    } finally {
      setClassesLoading(false);
    }
  }, []);

  const createClass = useCallback(
    async (name: string, description: string) => {
      try {
        setLoading(true);
        await api.post("/classes", { name, description });
        await fetchClasses();
      } catch (err) {
        console.error("Create class failed", err);
      } finally {
        setLoading(false);
      }
    },
    [fetchClasses],
  );

  const fetchParticipants = useCallback(
    async (classId: string): Promise<Participant[]> => {
      try {
        setLoading(true);
        const res = await api.get<Participant[]>(
          `/classes/${classId}/participants`,
        );
        return res.data;
      } catch (err) {
        console.error("Fetch participants failed", err);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  const addParticipant = useCallback(
    async (classId: string, email: string): Promise<Participant> => {
      try {
        const res = await api.post<Participant>(
          `/classes/${classId}/participants`,
          { email },
        );
        return res.data;
      } catch (err) {
        console.error("Add participant failed", err);
        throw err;
      }
    },
    [],
  );

  const value = useMemo<ClassContextType>(
    () => ({
      classes,
      classesLoading,
      classesError,
      loading,
      fetchClasses,
      createClass,
      fetchParticipants,
      addParticipant,
    }),
    [
      classes,
      classesLoading,
      classesError,
      loading,
      fetchClasses,
      createClass,
      fetchParticipants,
      addParticipant,
    ],
  );

  return (
    <ClassContext.Provider value={value}>{children}</ClassContext.Provider>
  );
};
