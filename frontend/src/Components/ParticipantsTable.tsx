import { useContext, useEffect, useState, useMemo } from "react";
import type { ColDef } from "ag-grid-community";
import {
  ClassContext,
  type Participant,
} from "../Pages/Class/Contexts/classContext";
import DataGrid from "./DataGrid";
import { getApiErrorMessage } from "../utils/apiError";

export default function ParticipantsTable({ classId }: { classId?: string }) {
  const { fetchParticipants, addParticipant } = useContext(ClassContext)!;

  const [participantData, setParticipantData] = useState<{
    classId: string;
    participants: Participant[];
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);
  const [email, setEmail] = useState("");
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState("");

  useEffect(() => {
    if (!classId) return;

    let cancelled = false;
    setLoading(true);
    setFetchError("");
    void fetchParticipants(classId)
      .then((data) => {
        if (!cancelled) setParticipantData({ classId, participants: data });
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setFetchError(
            getApiErrorMessage(
              err,
              "Unable to load participants. Please try again.",
            ),
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [classId, fetchParticipants]);

  const participants =
    participantData && participantData.classId === classId
      ? participantData.participants
      : [];

  const columnDefs = useMemo<ColDef<Participant>[]>(
    () => [
      {
        headerName: "Name",
        field: "name",
        flex: 1,
      },

      {
        headerName: "Email",
        field: "email",
        flex: 1,
      },
    ],
    [],
  );

  const closeAddForm = () => {
    setShowAddForm(false);
    setEmail("");
    setAddError("");
  };

  const handleAddParticipant = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    if (!classId) return;

    setAdding(true);
    setAddError("");
    try {
      const participant = await addParticipant(classId, email);
      setParticipantData((current) => {
        const currentParticipants =
          current?.classId === classId ? current.participants : [];
        const exists = currentParticipants.some(
          (existing) => existing._id === participant._id,
        );
        return {
          classId,
          participants: exists
            ? currentParticipants
            : [...currentParticipants, participant],
        };
      });
      closeAddForm();
    } catch (err: unknown) {
      setAddError(
        getApiErrorMessage(err, "Unable to add participant. Please try again."),
      );
    } finally {
      setAdding(false);
    }
  };

  return (
    <div>
      <div className="mb-2.5 flex h-11 items-center">
        <button
          type="button"
          className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-brand-600 text-white hover:bg-brand-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
          aria-label="Add participant"
          title="Add participant"
          onClick={() => {
            setAddError("");
            setShowAddForm(true);
          }}
          disabled={!classId || adding}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M12 5v14M5 12h14" />
          </svg>
        </button>
      </div>

      {fetchError && (
        <div role="alert" className="mb-3 text-sm text-red-600">
          <p>{fetchError}</p>
          <button
            type="button"
            className="mt-1 underline"
            onClick={() => {
              if (!classId) return;
              setLoading(true);
              setFetchError("");
              void fetchParticipants(classId)
                .then((data) =>
                  setParticipantData({ classId, participants: data }),
                )
                .catch((err: unknown) =>
                  setFetchError(
                    getApiErrorMessage(
                      err,
                      "Unable to load participants. Please try again.",
                    ),
                  ),
                )
                .finally(() => setLoading(false));
            }}
            disabled={loading}
          >
            {loading ? "Loading..." : "Try again"}
          </button>
        </div>
      )}
      {loading && !participantData && (
        <p role="status" className="mb-2 text-sm text-slate-600">
          Loading participants...
        </p>
      )}

      <DataGrid<Participant>
        rowData={participants}
        columnDefs={columnDefs}
        paginationPageSize={20}
        paginationPageSizeSelector={[20, 40, 60]}
      />

      {showAddForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-participant-heading"
            className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl"
            onKeyDown={(event) => {
              if (event.key === "Escape" && !adding) closeAddForm();
            }}
          >
            <h2
              id="add-participant-heading"
              className="mb-2 text-xl font-semibold"
            >
              Add participant
            </h2>
            <p className="mb-4 text-sm text-slate-600">
              Enter the email address of a registered participant.
            </p>
            <form className="space-y-4" onSubmit={handleAddParticipant}>
              <div>
                <label
                  htmlFor="participant-email"
                  className="mb-1 block text-sm font-medium"
                >
                  Participant email
                </label>
                <input
                  id="participant-email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="w-full rounded border border-gray-300 p-2"
                  required
                  autoFocus
                />
              </div>
              {addError && (
                <p role="alert" className="text-sm text-red-600">
                  {addError}
                </p>
              )}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  className="rounded border border-gray-300 px-4 py-2 hover:bg-gray-50 disabled:opacity-60"
                  onClick={closeAddForm}
                  disabled={adding}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded bg-brand-600 px-4 py-2 text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
                  disabled={adding}
                >
                  {adding ? "Adding..." : "Add participant"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
