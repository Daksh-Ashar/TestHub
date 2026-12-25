import { memo, useEffect, useState, useMemo } from "react";
import type { ColDef } from "ag-grid-community";

import type { OverallTests } from "../../Types/test.type";
import api from "../../api/axios.js";

import DataGrid from "../../Components/DataGrid";
import type { PaginatedResponse } from "../../Types/pagination.type";
import { getApiErrorMessage } from "../../utils/apiError";

const ParticipentsResults = () => {
  const [resultData, setResultData] =
    useState<PaginatedResponse<OverallTests> | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [refreshKey, setRefreshKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    void api
      .get<PaginatedResponse<OverallTests>>("/results/me", {
        params: { page, pageSize },
      })
      .then((response) => {
        if (!cancelled) {
          setResultData(response.data);
          setError("");
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(
            getApiErrorMessage(
              err,
              "Unable to load results. Please try again.",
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
  }, [page, pageSize, refreshKey]);

  const tests = resultData?.records ?? [];

  const columnDefs = useMemo<ColDef<OverallTests>[]>(
    () => [
      {
        headerName: "Test Name",
        field: "testId.title",
        flex: 1,
      },

      {
        headerName: "Score",
        field: "score",
        width: 150,
      },
    ],
    [],
  );

  return (
    <div>
      <h2 className="mb-5 text-2xl font-semibold text-black">Results</h2>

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
      <DataGrid<OverallTests>
        rowData={tests}
        columnDefs={columnDefs}
        paginationPageSize={20}
        paginationPageSizeSelector={[20, 40, 60]}
        serverPagination={{
          page,
          pageSize,
          totalCount: resultData?.totalCount ?? 0,
          loading,
          error: Boolean(error),
          disabled: loading,
          emptyMessage: "No results found.",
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

export default memo(ParticipentsResults);
