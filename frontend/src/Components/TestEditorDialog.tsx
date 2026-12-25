import { useState } from "react";
import api from "../api/axios";
import type { Test } from "../Types/test.type";
import { getApiErrorMessage } from "../utils/apiError";
import { sanitizePlainText } from "../utils/sanitizePlainText";

type Props = {
  test: Test;
  onClose: () => void;
  onSaved: (test: Test) => void;
};

const MAX_TITLE_LENGTH = 200;
const MAX_DESCRIPTION_LENGTH = 500;

export default function TestEditorDialog({ test, onClose, onSaved }: Props) {
  const [title, setTitle] = useState(() =>
    sanitizePlainText(test.title).slice(0, MAX_TITLE_LENGTH),
  );
  const [description, setDescription] = useState(() =>
    sanitizePlainText(test.description ?? "").slice(0, MAX_DESCRIPTION_LENGTH),
  );
  const [duration, setDuration] = useState(String(test.duration));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError("");

    try {
      const response = await api.patch<Test>(`/tests/${test._id}`, {
        title,
        description,
        duration: Number(duration),
      });
      onSaved(response.data);
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, "Unable to save test changes."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-test-heading"
        className="w-full max-w-lg rounded-lg bg-white p-6 shadow-xl"
        onKeyDown={(event) => {
          if (event.key === "Escape" && !saving) onClose();
        }}
      >
        <h2 id="edit-test-heading" className="mb-4 text-xl font-semibold">
          Edit test
        </h2>
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div>
            <label
              htmlFor="test-title"
              className="mb-1 block text-sm font-medium"
            >
              Test name (max 200 characters)
            </label>
            <input
              id="test-title"
              type="text"
              value={title}
              maxLength={MAX_TITLE_LENGTH}
              onChange={(event) =>
                setTitle(
                  sanitizePlainText(event.target.value).slice(
                    0,
                    MAX_TITLE_LENGTH,
                  ),
                )
              }
              className="w-full rounded border border-gray-300 p-2"
              required
              autoFocus
            />
          </div>
          <div>
            <label
              htmlFor="test-description"
              className="mb-1 block text-sm font-medium"
            >
              Description (max 500 characters)
            </label>
            <textarea
              id="test-description"
              value={description}
              maxLength={MAX_DESCRIPTION_LENGTH}
              onChange={(event) =>
                setDescription(
                  sanitizePlainText(event.target.value).slice(
                    0,
                    MAX_DESCRIPTION_LENGTH,
                  ),
                )
              }
              className="w-full rounded border border-gray-300 p-2"
              rows={3}
            />
          </div>
          <div>
            <label
              htmlFor="test-duration"
              className="mb-1 block text-sm font-medium"
            >
              Duration (minutes)
            </label>
            <input
              id="test-duration"
              type="number"
              min="1"
              value={duration}
              onChange={(event) => setDuration(event.target.value)}
              className="w-full rounded border border-gray-300 p-2"
              required
            />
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
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded bg-brand-600 px-4 py-2 text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={saving}
            >
              {saving ? "Saving..." : "Save changes"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
