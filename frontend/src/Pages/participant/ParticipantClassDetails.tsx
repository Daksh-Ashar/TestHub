import { useEffect, useState, useContext, useMemo, memo } from "react";

import { useParams, useNavigate } from "react-router-dom";

import api from "../../api/axios.js";

import type { Test } from "../../Types/test.type.js";

import type { ColDef, ICellRendererParams } from "ag-grid-community";

import ClassInfo from "../../Components/ClassInfo.js";

import DataGrid from "../../Components/DataGrid.js";

import { ClassContext } from "../Class/Contexts/classContext.js";
import type { PaginatedResponse } from "../../Types/pagination.type.js";
import { getApiErrorMessage } from "../../utils/apiError.js";

const ParticipantClassDetails = () => {
  const { classId } = useParams<{ classId: string }>();

  const [activeTab, setActiveTab] = useState<"details" | "tests">("details");

  const [testData, setTestData] = useState<PaginatedResponse<Test> | null>(
    null,
  );
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [refreshKey, setRefreshKey] = useState(0);
  const [testsLoading, setTestsLoading] = useState(true);
  const [testsError, setTestsError] = useState("");

  const navigate = useNavigate();

  const { classes, classesLoading, classesError, fetchClasses } =
    useContext(ClassContext)!;

  useEffect(() => {
    if (classId) {
      fetchClasses();
    }
  }, [classId, fetchClasses]);

  const cls = classes.find((c) => c._id === classId);

  useEffect(() => {
    if (activeTab !== "tests" || !classId) return;

    let cancelled = false;
    void api
      .get<PaginatedResponse<Test>>(`/tests/${classId}`, {
        params: { page, pageSize },
      })
      .then((response) => {
        if (!cancelled) {
          setTestData(response.data);
          setTestsError("");
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setTestsError(
            getApiErrorMessage(err, "Unable to load tests. Please try again."),
          );
        }
      })
      .finally(() => {
        if (!cancelled) setTestsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeTab, classId, page, pageSize, refreshKey]);

  const tests = testData?.records ?? [];

  const columnDefs = useMemo<ColDef<Test>[]>(
    () => [
      {
        headerName: "Test Name",
        field: "title",
        flex: 1,
      },

      {
        headerName: "Duration",
        field: "duration",
        width: 150,

        valueFormatter: (params) => `${params.value} mins`,
      },

      {
        headerName: "Action",

        sortable: false,
        filter: false,

        width: 180,
        pinned: "right",

        cellRenderer: (params: ICellRendererParams<Test>) => {
          const test = params.data;
          if (!test) return null;

          return (
            <div className="flex h-full w-full items-center justify-center">
              {test.hasSubmitted ? (
                <span className="font-medium text-green-700">Submitted</span>
              ) : (
                <button
                  type="button"
                  className="border-0 bg-transparent font-bold text-blue-800 hover:underline"
                  onClick={() =>
                    navigate(
                      `/participant/classes/${classId}/tests/${test._id}/instructions`,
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
    ],
    [navigate, classId],
  );

  if (classesLoading) {
    return (
      <div className="p-5" role="status">
        Loading class details...
      </div>
    );
  }

  if (classesError) {
    return (
      <div className="p-5" role="alert">
        <p>{classesError}</p>
        <button
          type="button"
          className="mt-3 rounded bg-brand-600 px-4 py-2 text-white hover:bg-brand-700 disabled:opacity-60"
          onClick={() => void fetchClasses()}
          disabled={classesLoading}
        >
          Try again
        </button>
      </div>
    );
  }

  if (!cls) {
    return <div className="p-5">Class not found</div>;
  }

  return (
    <div className="p-5 font-[Arial,sans-serif]">
      <h1 className="mb-5 text-2xl">{cls.name}</h1>

      {/* Tabs */}
      <div className="mb-5 flex border-b border-gray-300">
        <button
          onClick={() => setActiveTab("details")}
          className={
            activeTab === "details"
              ? "border-b-[3px] border-blue-600 px-5 py-2.5 text-base font-bold hover:bg-gray-100"
              : "border-b-[3px] border-transparent px-5 py-2.5 text-base hover:bg-gray-100"
          }
        >
          Class Detail
        </button>

        <button
          onClick={() => {
            setTestsLoading(true);
            setTestsError("");
            setActiveTab("tests");
            setPage(1);
          }}
          className={
            activeTab === "tests"
              ? "border-b-[3px] border-blue-600 px-5 py-2.5 text-base font-bold hover:bg-gray-100"
              : "border-b-[3px] border-transparent px-5 py-2.5 text-base hover:bg-gray-100"
          }
        >
          Tests
        </button>
      </div>

      {/* Tab Content */}

      <div className="bg-white">
        {activeTab === "details" && <ClassInfo classId={classId} />}

        {activeTab === "tests" && (
          <>
            {testsError && (
              <p role="alert" className="mb-3 text-sm text-red-600">
                {testsError}{" "}
                <button
                  type="button"
                  className="underline"
                  onClick={() => {
                    setTestsLoading(true);
                    setTestsError("");
                    setRefreshKey((current) => current + 1);
                  }}
                  disabled={testsLoading}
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
                loading: testsLoading,
                error: Boolean(testsError),
                disabled: testsLoading,
                emptyMessage: "No tests found for this class.",
                onPageChange: (nextPage) => {
                  setTestsLoading(true);
                  setTestsError("");
                  setPage(nextPage);
                },
                onPageSizeChange: (size) => {
                  setTestsLoading(true);
                  setTestsError("");
                  setPageSize(size);
                  setPage(1);
                },
              }}
            />
          </>
        )}
      </div>
    </div>
  );
};

export default memo(ParticipantClassDetails);
