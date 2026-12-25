import { useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ClassContext } from "../../Class/Contexts/classContext.js";
import type { ColDef, ICellRendererParams } from "ag-grid-community";
import api from "../../../api/axios.js";
import type { Test } from "../../../Types/test.type.js";
import type { PaginatedResponse } from "../../../Types/pagination.type.js";
import { getApiErrorMessage } from "../../../utils/apiError.js";

export const useParticipentClassDetails = (classIdParam?: string) => {
  const { classId: routeClassId } = useParams<{ classId: string }>();
  const classId = classIdParam ?? routeClassId;
  const [activeTab, setActiveTab] = useState<"details" | "tests">("details");

  const [testData, setTestData] = useState<PaginatedResponse<Test> | null>(
    null,
  );
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [testsLoading, setTestsLoading] = useState(false);
  const [testsError, setTestsError] = useState("");

  const navigate = useNavigate();

  const { classes, fetchClasses } = useContext(ClassContext)!;

  useEffect(() => {
    if (classId) {
      fetchClasses();
    }
  }, [classId, fetchClasses]);

  const cls = classes.find((c) => c._id === classId);

  const fetchTests = useCallback(async () => {
    if (!classId) return;

    setTestsLoading(true);
    setTestsError("");
    try {
      const response = await api.get<PaginatedResponse<Test>>(
        `/tests/${classId}`,
        { params: { page, pageSize } },
      );
      setTestData(response.data);
    } catch (err: unknown) {
      setTestsError(
        getApiErrorMessage(err, "Unable to load tests. Please try again."),
      );
    } finally {
      setTestsLoading(false);
    }
  }, [classId, page, pageSize]);

  const onTestTabClick = useCallback(() => {
    setActiveTab("tests");
  }, []);

  useEffect(() => {
    if (activeTab === "tests") void fetchTests();
  }, [activeTab, fetchTests]);

  const columnDefs = useMemo<ColDef[]>(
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
        field: "action",

        sortable: false,
        filter: false,

        width: 180,
        pinned: "right",

        cellRenderer: (params: ICellRendererParams<Test>) => {
          const test = params.data;
          if (!test) return null;

          return (
            <div className="flex h-full w-full items-center justify-center">
              <button
                type="button"
                className="actionButtonCls"
                onClick={() => {
                  navigate(
                    `/participant/classes/${classId}/tests/${test._id}/instructions`,
                  );
                }}
              >
                Start Test
              </button>
            </div>
          );
        },
      },
    ],
    [navigate, classId],
  );

  return {
    cls,
    activeTab,
    setActiveTab,
    onTestTabClick,
    tests: testData?.records ?? [],
    page,
    pageSize,
    setPage,
    setPageSize,
    testsLoading,
    testsError,
    fetchTests,
    columnDefs,
  };
};
