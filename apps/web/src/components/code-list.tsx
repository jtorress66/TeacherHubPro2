/** Codes between commas, each kept whole on its line when printed or on a narrow screen. */
export function CodeList({ codes }: { readonly codes: readonly string[] }) {
  return codes.map((code, i) => (
    <span key={code}>
      {i === 0 ? '' : ' '}
      <span className="whole-code">
        {code}
        {i === codes.length - 1 ? '' : ','}
      </span>
    </span>
  ));
}
