import PaginateModule from "react-paginate";
import css from "./Pagination.module.css";

// Normalize the CommonJS wrapper in production bundles.
const ReactPaginate =
  typeof PaginateModule === "function"
    ? PaginateModule
    : (PaginateModule as { default: typeof PaginateModule }).default;

interface PaginationProps {
  page: number;
  totalPages: number;
  onChange: (nextPage: number) => void;
}

export default function Pagination({
  page,
  totalPages,
  onChange,
}: PaginationProps) {
  function handlePageChange({ selected }: { selected: number }): void {
    onChange(selected + 1);
  }

  return (
    <div>
      <ReactPaginate
        pageCount={totalPages}
        pageRangeDisplayed={5}
        marginPagesDisplayed={1}
        onPageChange={handlePageChange}
        forcePage={page - 1}
        containerClassName={css.pagination}
        activeClassName={css.active}
        previousLabel="←"
        nextLabel="→"
        previousAriaLabel="Previous page"
        nextAriaLabel="Next page"
        hrefBuilder={() => "#notes"}
        disableInitialCallback
      />
    </div>
  );
}
