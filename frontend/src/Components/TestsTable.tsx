import { useCallback, useEffect, useState, useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import type { ColDef, ICellRendererParams } from "ag-grid-community";

import api from "../api/axios";
import type { Test } from "../Types/test.type";

import DataGrid from "../Components/DataGrid";
import TestEditorDialog from "./TestEditorDialog";
import { getApiErrorMessage } from "../utils/apiError";

export default function TestsTable() {
  const [tests, setTests] = useState<Test[]>([]);
  const [editingTest, setEditingTest] = useState<Test | null>(null);
  const [error, setError] = useState("");
  const [publishingTestIds, setPublishingTestIds] = useState<string[]>([]);
  const { classId } = useParams();

  useEffect(() => {
    const fetchTests = async () => {
      try {
        const res = await api.get(`/tests/${classId}`);
        setTests(res.data);
      } catch (err: unknown) {
        console.error("Fetch class tests failed", err);
        setError(
          getApiErrorMessage(err, "Unable to load tests. Please try again."),
        );
      }
    };

    if (classId) void fetchTests();
  }, [classId]);

  const handlePublish = useCallback(async (testId: string) => {
    setError("");
    setPublishingTestIds((current) => [...current, testId]);
    try {
      await api.patch(`/tests/${testId}/publish`);
      setTests((prev) =>
        prev.map((t) => (t._id === testId ? { ...t, isPublished: true } : t)),
      );
    } catch (err: unknown) {
      console.error("Publish test failed", err);
      setError(getApiErrorMessage(err, "Unable to publish test."));
    } finally {
      setPublishingTestIds((current) => current.filter((id) => id !== testId));
    }
  }, []);

  const columnDefs = useMemo<ColDef<Test>[]>(
    () => [
      {
        headerName: "Test Name",
        field: "title",
        flex: 1,
      },

      {
        headerName: "Actions",
        sortable: false,
        filter: false,
        width: 180,
        pinned: "right",

        cellRenderer: (params: ICellRendererParams<Test>) => {
          const test = params.data;
          if (!test) return null;

          return (
            <div className="flex gap-2">
              <button
                type="button"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-brand-700 hover:bg-brand-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700"
                aria-label="Edit test"
                title="Edit test"
                onClick={() => setEditingTest(test)}
                disabled={editingTest !== null}
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  className="h-4 w-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="m16 5 3 3M4 20l4.5-1 10-10a2.1 2.1 0 0 0-3-3l-10 10L4 20Z" />
                </svg>
              </button>

              {!test.isPublished && (
                <button
                  type="button"
                  className="inline-flex h-7 items-center justify-center rounded-md bg-brand-600 px-2 text-[11px] leading-none text-white hover:bg-brand-700"
                  onClick={() => handlePublish(test._id)}
                  disabled={publishingTestIds.includes(test._id)}
                >
                  {publishingTestIds.includes(test._id)
                    ? "Publishing..."
                    : "Publish"}
                </button>
              )}
            </div>
          );
        },
      },
    ],
    [editingTest, handlePublish, publishingTestIds],
  );

  return (
    <div>
      {/* Toolbar */}
      <div className="mb-2.5 flex h-11 items-center">
        <Link
          className="inline-flex h-7 items-center justify-center rounded-md bg-brand-600 px-2 text-[11px] leading-none text-white hover:bg-brand-700"
          to={`/creator/classes/${classId}/tests/create`}
        >
          Create Test
        </Link>
      </div>

      {/* Grid */}
      {error && (
        <p role="alert" className="mb-3 text-sm text-red-600">
          {error}
        </p>
      )}
      <DataGrid<Test>
        rowData={tests}
        columnDefs={columnDefs}
        paginationPageSize={20}
        paginationPageSizeSelector={[20, 40, 60]}
      />
      {editingTest && (
        <TestEditorDialog
          test={editingTest}
          onClose={() => setEditingTest(null)}
          onSaved={(updatedTest) => {
            setTests((current) =>
              current.map((test) =>
                test._id === updatedTest._id ? updatedTest : test,
              ),
            );
            setEditingTest(null);
          }}
        />
      )}
    </div>
  );
}
