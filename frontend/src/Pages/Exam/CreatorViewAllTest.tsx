import { memo, useEffect, useState, useMemo } from "react";
import api from "../../api/axios";
import type { Test } from "../../Types/test.type";
import type { ColDef, ICellRendererParams } from "ag-grid-community";

import DataGrid from "../../Components/DataGrid";
import TestEditorDialog from "../../Components/TestEditorDialog";
import { getApiErrorMessage } from "../../utils/apiError";

const CreatorViewAllTest = () => {
  const [tests, setTests] = useState<Test[]>([]);
  const [editingTest, setEditingTest] = useState<Test | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchTests = async () => {
      try {
        const res = await api.get<Test[]>("/tests/testList");
        setTests(res.data);
      } catch (err: unknown) {
        console.error("Fetch tests failed", err);
        setError(
          getApiErrorMessage(err, "Unable to load tests. Please try again."),
        );
      }
    };

    fetchTests();
  }, []);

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
              className="rounded bg-gradient-to-r from-[#073A7C] via-[#1767AD] to-[#255B8E] px-4 py-2 font-medium text-white shadow-md transition hover:-translate-y-px hover:shadow-lg"
              aria-label="Edit test"
              title="Edit test"
              onClick={() => setEditingTest(test)}
              disabled={editingTest !== null}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="inline-block h-4 w-4"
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
      <h2>Creator View All Tests</h2>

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
};

export default memo(CreatorViewAllTest);
