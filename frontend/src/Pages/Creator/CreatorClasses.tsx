import { useContext, useEffect, useState } from "react";
import api from "../../api/axios";
import { Link } from "react-router-dom";
import { ClassContext } from "../Class/Contexts/classContext";
import { getApiErrorMessage } from "../../utils/apiError";

const MAX_CLASS_NAME_LENGTH = 200;
const MAX_DESCRIPTION_LENGTH = 500;

const CreatorClasses = () => {
  const { classes, fetchClasses } = useContext(ClassContext)!;

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchClasses();
  }, [fetchClasses]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitAttempted(true);
    setError("");

    const trimmedName = name.trim();
    const trimmedDescription = description.trim();
    if (!trimmedName) return;

    setLoading(true);

    try {
      await api.post("/classes", {
        name: trimmedName,
        description: trimmedDescription,
      });

      setIsCreateModalOpen(false);
      setName("");
      setDescription("");
      setSubmitAttempted(false);
      await fetchClasses();
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, "Unable to create class."));
    } finally {
      setLoading(false);
    }
  };

  const closeCreateModal = () => {
    if (loading) return;
    setIsCreateModalOpen(false);
    setName("");
    setDescription("");
    setSubmitAttempted(false);
    setError("");
  };

  const nameError =
    submitAttempted && !name.trim() ? "Class name is required." : "";

  return (
    <div className="font-[Arial,sans-serif]">
      <div className="mb-5 flex items-center justify-between">
        <h2 className="text-2xl font-semibold">My Classes</h2>

        <button
          type="button"
          aria-label="Create class"
          title="Create class"
          className="inline-flex h-10 w-10 items-center justify-center rounded bg-gradient-to-r from-[#073A7C] via-[#1767AD] to-[#255B8E] text-xl font-medium text-white shadow-md transition hover:-translate-y-px hover:shadow-lg"
          onClick={() => {
            setError("");
            setIsCreateModalOpen(true);
          }}
        >
          <span aria-hidden="true" className="leading-none">
            +
          </span>
        </button>
      </div>

      <div className="mb-10 flex flex-wrap gap-5">
        {classes.length === 0 ? (
          <p>No classes created yet.</p>
        ) : (
          classes.map((cls) => (
            <div
              key={cls._id}
              className="flex w-full flex-col items-stretch justify-between gap-3 rounded-md bg-white p-4 shadow-md sm:w-[250px]"
            >
              <h3 className="text-lg font-semibold">{cls.name}</h3>
              <p className="text-sm text-slate-600">{cls.description}</p>

              <Link
                className="inline-flex items-center justify-center rounded bg-gradient-to-r from-[#073A7C] via-[#1767AD] to-[#255B8E] px-4 py-2 text-center font-medium text-white shadow-md transition hover:-translate-y-px hover:shadow-lg"
                to={`/creator/classes/${cls._id}`}
              >
                Open Class
              </Link>
            </div>
          ))
        )}
      </div>

      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-class-heading"
            className="w-full max-w-lg rounded-lg bg-white p-6 shadow-xl"
            onKeyDown={(event) => {
              if (event.key === "Escape" && !loading) closeCreateModal();
            }}
          >
            <h2
              id="create-class-heading"
              className="mb-4 text-xl font-semibold"
            >
              Create Class
            </h2>
            <form className="space-y-4" onSubmit={handleCreate} noValidate>
              <div>
                <label
                  htmlFor="create-class-name"
                  className="mb-1 block text-sm font-medium"
                >
                  Class name (max {MAX_CLASS_NAME_LENGTH} characters)
                </label>
                <input
                  id="create-class-name"
                  type="text"
                  value={name}
                  maxLength={MAX_CLASS_NAME_LENGTH}
                  onChange={(event) =>
                    setName(event.target.value.slice(0, MAX_CLASS_NAME_LENGTH))
                  }
                  aria-invalid={Boolean(nameError)}
                  aria-describedby="create-class-name-count create-class-name-error"
                  className="w-full rounded border border-gray-300 p-2"
                  autoFocus
                />
                <div className="mt-1 flex justify-between text-xs text-gray-600">
                  <p
                    id="create-class-name-error"
                    role={nameError ? "alert" : undefined}
                    className={nameError ? "text-red-600" : ""}
                  >
                    {nameError}
                  </p>
                  <p id="create-class-name-count">
                    {name.length}/{MAX_CLASS_NAME_LENGTH}
                  </p>
                </div>
              </div>
              <div>
                <label
                  htmlFor="create-class-description"
                  className="mb-1 block text-sm font-medium"
                >
                  Description (max {MAX_DESCRIPTION_LENGTH} characters)
                </label>
                <textarea
                  id="create-class-description"
                  value={description}
                  maxLength={MAX_DESCRIPTION_LENGTH}
                  onChange={(event) =>
                    setDescription(
                      event.target.value.slice(0, MAX_DESCRIPTION_LENGTH),
                    )
                  }
                  aria-describedby="create-class-description-count"
                  className="w-full rounded border border-gray-300 p-2"
                  rows={3}
                />
                <p
                  id="create-class-description-count"
                  className="mt-1 text-right text-xs text-gray-600"
                >
                  {description.length}/{MAX_DESCRIPTION_LENGTH}
                </p>
              </div>
              {error && (
                <p role="alert" className="text-sm text-red-600">
                  {error}
                </p>
              )}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  className="rounded border border-gray-300 px-4 py-2 hover:bg-gray-50 disabled:opacity-60"
                  onClick={closeCreateModal}
                  disabled={loading}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded bg-brand-600 px-4 py-2 text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
                  disabled={loading}
                >
                  {loading ? "Creating..." : "Create Class"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
};

export default CreatorClasses;
