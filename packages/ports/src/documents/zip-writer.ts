/** One file inside a ZIP archive: text (written as UTF-8), or bytes such as a PDF or a photo. */
export type ZipEntry =
  | { readonly name: string; readonly text: string }
  | { readonly name: string; readonly bytes: Uint8Array };

/** Packs files into one ZIP archive; a name may include folders ("returns/Arte 3/form.pdf"). */
export interface ZipWriter {
  zip(entries: readonly ZipEntry[]): Promise<Uint8Array>;
}
