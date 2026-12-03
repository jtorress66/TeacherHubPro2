// Shrinks a picture in the browser before it is uploaded: photos from phones, cameras, AI tools
// and stock sites are often 3-10 MB, over the 2 MB the app keeps. 1600 pixels across stays sharp
// on every screen and loads fast.

export const coverMaxWidth = 1600;

/** The picture's size once it fits `maxWidth` across, keeping its shape. */
export function fittedSize(
  width: number,
  height: number,
  maxWidth: number = coverMaxWidth,
): { width: number; height: number } {
  if (width <= maxWidth) return { width, height };
  return { width: maxWidth, height: Math.round((height * maxWidth) / width) };
}

/** Whether a picture is wider than a cover needs, or heavier than the upload limit allows. */
export const needsShrinking = (
  picture: { readonly width: number; readonly height: number; readonly bytes: number },
  maxBytes: number,
): boolean => picture.width > coverMaxWidth || picture.bytes > maxBytes;

const toJpeg = (canvas: HTMLCanvasElement, quality: number): Promise<Blob | null> =>
  new Promise((resolve) => {
    canvas.toBlob(resolve, 'image/jpeg', quality);
  });

/**
 * The picture as a JPEG small enough to upload, or the file itself when it already fits (or the
 * browser cannot read it: the server then says what is wrong). Transparent parts turn white.
 */
export async function shrinkPicture(file: File, maxBytes: number): Promise<File> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    return file;
  }
  if (!needsShrinking({ width: bitmap.width, height: bitmap.height, bytes: file.size }, maxBytes)) {
    bitmap.close();
    return file;
  }
  const size = fittedSize(bitmap.width, bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = size.width;
  canvas.height = size.height;
  const context = canvas.getContext('2d');
  if (context === null) return file;
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, size.width, size.height);
  context.drawImage(bitmap, 0, 0, size.width, size.height);
  bitmap.close();
  for (const quality of [0.85, 0.7, 0.55]) {
    const blob = await toJpeg(canvas, quality);
    if (blob !== null && blob.size <= maxBytes) {
      const name = file.name.replace(/\.[^.]+$/u, '') || 'cover';
      return new File([blob], `${name}.jpg`, { type: 'image/jpeg' });
    }
  }
  return file;
}
