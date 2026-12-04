'use client';

/** Opens the browser's print window, where the page can also be saved as a PDF. */
export function PrintButton(props: { readonly label: string }) {
  return (
    <p className="no-print">
      <button
        type="button"
        className="button"
        onClick={() => {
          window.print();
        }}
      >
        {props.label}
      </button>
    </p>
  );
}
