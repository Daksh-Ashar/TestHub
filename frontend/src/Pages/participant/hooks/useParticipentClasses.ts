import { useEffect, useState } from "react";
import { isAxiosError } from "axios";
import api from "../../../api/axios";
import { useNavigate } from "react-router-dom";

interface Class {
  _id: string;
  name: string;
  description?: string;
  joinCode: string;
}

export const useParticipantClasses = () => {
  const [classes, setClasses] = useState<Class[]>([]);
  const [classCode, setClassCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [showJoinForm, setShowJoinForm] = useState(false);
  const navigate = useNavigate();

  const updateClassCode = (value: string) => {
    setClassCode(value);
    setJoinError(null);
  };

  const fetchClasses = async () => {
    try {
      setLoading(true);
      const res = await api.get("/classes/my");
      setClasses(res.data);
    } catch (err) {
      console.error("Failed to fetch classes", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClasses();
  }, []);

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();

    const joinCode = classCode.trim().toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(joinCode)) {
      setJoinError("Enter a 6-character code using letters and numbers.");
      return;
    }

    try {
      setJoinError(null);
      setJoining(true);

      await api.post("/classes/join", {
        joinCode,
      });

      setClassCode("");
      setShowJoinForm(false);
      await fetchClasses();
    } catch (err) {
      console.error("Failed to join class", err);
      if (isAxiosError<{ message?: string }>(err)) {
        setJoinError(
          err.response?.status === 429
            ? "Too many join attempts. Please try again later."
            : (err.response?.data?.message ??
                "Unable to join this class. Check the code and try again."),
        );
      } else {
        setJoinError("Unable to join this class. Please try again.");
      }
    } finally {
      setJoining(false);
    }
  };

  return {
    classes,
    classCode,
    updateClassCode,
    loading,
    joining,
    joinError,
    showJoinForm,
    setShowJoinForm,
    handleJoin,
    navigate,
  };
};
