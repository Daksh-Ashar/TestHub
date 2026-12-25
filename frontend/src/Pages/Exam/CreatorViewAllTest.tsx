import { memo, useEffect, useState, useMemo } from "react";
import api from "../../api/axios";
import type { Test } from "../../Types/test.type";
import type { ColDef, ICellRendererParams } from "ag-grid-community";

import DataGrid from "../../Components/DataGrid";
import TestEditorDialog from "../../Components/TestEditorDialog";
import { getApiErrorMessage } from "../../utils/apiError";
import type { PaginatedResponse } from "../../Types/pagination.type";

const CreatorViewAllTest = () => {
  const [testData, setTestData] = useState<PaginatedResponse<Test> | null>(
    null,
  );
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [refreshKey, setRefreshKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [editingTest, setEditingTest] = useState<Test | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    void api
      .get<PaginatedResponse<Test>>("/tests/testList", {
        params: { page, pageSize },
      })
      .then((response) => {
        if (!cancelled) {
          setTestData(response.data);
          setError("");
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(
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
  }, [page, pageSize, refreshKey]);

  const tests = testData?.records ?? [];

  const columnDefs = useMemo<ColDef<Test>[]>(
    () => [
      {
        headerName: "Test Name",
        field: "title",
        flex: 1,
      },

      {
        headerName: "Action",
        sortable: false,
        filter: false,
        width: 200,
        pinned: "right",

        cellRenderer: (params: ICellRendererParams<Test>) => {
          const test = params.data;
          if (!test) return null;

          return test.isPublished ? (
            <span>Published</span>
          ) : (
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
          );
        },
      },
    ],
    [editingTest],
  );

  return (
    <div>
      <h2 className="mb-5 text-2xl font-semibold text-black">Tests</h2>

      {error && (
        <p role="alert" className="mb-3 text-sm text-red-600">
          {error}{" "}
          <button
            type="button"
            className="underline"
            onClick={() => {
              setLoading(true);
              setError("");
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
          error: Boolean(error),
          disabled: loading,
          emptyMessage: "No tests found.",
          onPageChange: (nextPage) => {
            setLoading(true);
            setError("");
            setPage(nextPage);
          },
          onPageSizeChange: (size) => {
            setLoading(true);
            setError("");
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
};

export default memo(CreatorViewAllTest);
