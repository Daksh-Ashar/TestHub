import { useCallback, useEffect, useState, useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import type { ColDef, ICellRendererParams } from "ag-grid-community";

import api from "../api/axios";
import type { Test } from "../Types/test.type";

import DataGrid from "../Components/DataGrid";
import TestEditorDialog from "./TestEditorDialog";
import { getApiErrorMessage } from "../utils/apiError";
import type { PaginatedResponse } from "../Types/pagination.type";

export default function TestsTable() {
  const [testData, setTestData] = useState<PaginatedResponse<Test> | null>(
    null,
  );
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [refreshKey, setRefreshKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [editingTest, setEditingTest] = useState<Test | null>(null);
  const [fetchError, setFetchError] = useState("");
  const [actionError, setActionError] = useState("");
  const [publishingTestIds, setPublishingTestIds] = useState<string[]>([]);
  const { classId } = useParams();

  useEffect(() => {
    if (!classId) return;

    let cancelled = false;
    void api
      .get<PaginatedResponse<Test>>(`/tests/${classId}`, {
        params: { page, pageSize },
      })
      .then((response) => {
        if (!cancelled) {
          setTestData(response.data);
          setFetchError("");
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setFetchError(
            getApiErrorMessage(err, "Unable to load tests. Please try again."),
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [classId, page, pageSize, refreshKey]);

  const tests = testData?.records ?? [];

  const handlePublish = useCallback(async (testId: string) => {
    setActionError("");
    setPublishingTestIds((current) => [...current, testId]);
    try {
      await api.patch(`/tests/${testId}/publish`);
      setTestData((current) =>
        current
          ? {
              ...current,
              records: current.records.map((test) =>
                test._id === testId ? { ...test, isPublished: true } : test,
              ),
            }
          : current,
      );
    } catch (err: unknown) {
      console.error("Publish test failed", err);
      setActionError(getApiErrorMessage(err, "Unable to publish test."));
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
                className="inline-flex h-10 w-10 items-center justify-center rounded bg-gradient-to-r from-[#073A7C] via-[#1767AD] to-[#255B8E] text-white shadow-md transition hover:-translate-y-px hover:shadow-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700"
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
          aria-label="Create test"
          title="Create test"
          className="inline-flex h-10 w-10 items-center justify-center rounded bg-gradient-to-r from-[#073A7C] via-[#1767AD] to-[#255B8E] text-white shadow-md transition hover:-translate-y-px hover:shadow-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700"
          to={`/creator/classes/${classId}/tests/create`}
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
        </Link>
      </div>

      {/* Grid */}
      {actionError && (
        <p role="alert" className="mb-3 text-sm text-red-600">
          {actionError}
        </p>
      )}
      {fetchError && (
        <p role="alert" className="mb-3 text-sm text-red-600">
          {fetchError}{" "}
          <button
            type="button"
            className="underline"
            onClick={() => {
              setLoading(true);
              setFetchError("");
              setRefreshKey((current) => current + 1);
            }}
            disabled={loading}
          >
            Try again
          </button>
        </p>
      )}
      <DataGrid<Test>
        rowData={tests}
        columnDefs={columnDefs}
        paginationPageSize={20}
        paginationPageSizeSelector={[20, 40, 60]}
        serverPagination={{
          page,
          pageSize,
          totalCount: testData?.totalCount ?? 0,
          loading,
          error: Boolean(fetchError),
          disabled: loading || !classId,
          emptyMessage: "No tests found.",
          onPageChange: (nextPage) => {
            setLoading(true);
            setFetchError("");
            setPage(nextPage);
          },
          onPageSizeChange: (size) => {
            setLoading(true);
            setFetchError("");
            setPageSize(size);
            setPage(1);
          },
        }}
      />
      {editingTest && (
        <TestEditorDialog
          test={editingTest}
          onClose={() => setEditingTest(null)}
          onSaved={(updatedTest) => {
            setTestData((current) =>
              current
                ? {
                    ...current,
                    records: current.records.map((test) =>
                      test._id === updatedTest._id ? updatedTest : test,
                    ),
                  }
                : current,
            );
            setEditingTest(null);
          }}
        />
      )}
    </div>
  );
}
