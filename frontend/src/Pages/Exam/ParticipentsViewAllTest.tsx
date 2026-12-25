import { memo, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../api/axios";

import type { Test } from "../../Types/test.type";
import type { PaginatedResponse } from "../../Types/pagination.type";

import type { ColDef, ICellRendererParams } from "ag-grid-community";

import DataGrid from "../../Components/DataGrid";
import "../../styles/ParticipentViewAllTest.css";
import { getApiErrorMessage } from "../../utils/apiError";

const ParticipentViewAllTest = () => {
  const [testData, setTestData] = useState<PaginatedResponse<Test> | null>(
    null,
  );
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [refreshKey, setRefreshKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();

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

  const columnDefs: ColDef[] = [
    {
      headerName: "Test Name",
      field: "title",
      flex: 1,
    },
    {
      headerName: "Duration",
      field: "duration",
      valueFormatter: (params) => `${params.value} mins`,
    },
    {
      headerName: "Action",
      field: "isPublished",
      sortable: false,
      filter: false,
      floatingFilter: false,
      cellRenderer: (params: ICellRendererParams<Test>) => {
        const test = params.data;
        if (!test) return null;

        return (
          <div className="flex h-full w-full items-center justify-center">
            {!test.isPublished ? (
              "Not Published"
            ) : test.hasSubmitted ? (
              <span className="font-medium text-green-700">Submitted</span>
            ) : (
              <button
                type="button"
                className="startTestBtnCls"
                onClick={() =>
                  navigate(
                    `/participant/classes/${test.classId}/tests/${test._id}/instructions`,
                  )
                }
              >
                Start Test
              </button>
            )}
          </div>
        );
      },
    },
  ];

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
    </div>
  );
};

export default memo(ParticipentViewAllTest);
