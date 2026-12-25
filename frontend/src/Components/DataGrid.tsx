import { AgGridReact } from "ag-grid-react";

import {
  ModuleRegistry,
  AllCommunityModule,
  type ColDef,
  type GridOptions,
} from "ag-grid-community";
import "ag-grid-community/styles/ag-theme-quartz.css";
import "../styles/datagrid.css";

ModuleRegistry.registerModules([AllCommunityModule]);

type Props<T> = {
  rowData: T[];
  columnDefs: ColDef[];
  pagination?: boolean;
  paginationPageSize?: number;
  paginationPageSizeSelector?: number[];
  gridOptions?: GridOptions;
  serverPagination?: {
    page: number;
    pageSize: number;
    totalCount: number;
    onPageChange: (page: number) => void;
    onPageSizeChange: (pageSize: number) => void;
    loading?: boolean;
    error?: boolean;
    disabled?: boolean;
    emptyMessage?: string;
  };
};

const DataGrid = <T,>({
  rowData,
  columnDefs,
  pagination = true,
  paginationPageSize = 10,
  paginationPageSizeSelector = [10, 25, 50],
  gridOptions,
  serverPagination,
}: Props<T>) => {
  const totalPages = serverPagination
    ? Math.max(
        1,
        Math.ceil(serverPagination.totalCount / serverPagination.pageSize),
      )
    : 1;

  return (
    <>
      <div
        className="ag-theme-quartz"
        style={{ height: "80vh", width: "100%" }}
      >
        {serverPagination?.loading ? (
          <div
            className="flex h-full items-center justify-center"
            role="status"
          >
            Loading records...
          </div>
        ) : serverPagination?.error ? (
          <div className="h-full" />
        ) : (
          <AgGridReact
            rowData={rowData}
            columnDefs={columnDefs}
            pagination={serverPagination ? false : pagination}
            paginationPageSize={paginationPageSize}
            paginationPageSizeSelector={paginationPageSizeSelector}
            gridOptions={gridOptions}
            overlayNoRowsTemplate={
              serverPagination?.emptyMessage
                ? `<span>${serverPagination.emptyMessage}</span>`
                : undefined
            }
            defaultColDef={{
              sortable: !serverPagination,
              filter: !serverPagination,
              resizable: true,
            }}
          />
        )}
      </div>
      {serverPagination && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-md border border-gray-200 bg-white px-4 py-3 text-sm shadow-sm">
          <select
            aria-label="Rows per page"
            className="rounded-md border border-gray-300 bg-white px-3 py-2 text-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700"
            value={serverPagination.pageSize}
            onChange={(event) =>
              serverPagination.onPageSizeChange(Number(event.target.value))
            }
            disabled={serverPagination.disabled || serverPagination.loading}
          >
            {paginationPageSizeSelector.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
          <div className="flex items-center gap-2 sm:gap-3">
            <span aria-live="polite" className="text-slate-600">
              Page {serverPagination.page} of {totalPages} (
              {serverPagination.totalCount} records)
            </span>
            <button
              type="button"
              aria-label="Previous page"
              title="Previous page"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-gray-300 text-slate-700 transition hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-white"
              onClick={() =>
                serverPagination.onPageChange(serverPagination.page - 1)
              }
              disabled={
                serverPagination.disabled ||
                serverPagination.loading ||
                serverPagination.page <= 1
              }
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="m15 18-6-6 6-6" />
              </svg>
            </button>
            <button
              type="button"
              aria-label="Next page"
              title="Next page"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-gray-300 text-slate-700 transition hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-white"
              onClick={() =>
                serverPagination.onPageChange(serverPagination.page + 1)
              }
              disabled={
                serverPagination.disabled ||
                serverPagination.loading ||
                serverPagination.page >= totalPages
              }
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="m9 18 6-6-6-6" />
              </svg>
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default DataGrid;
