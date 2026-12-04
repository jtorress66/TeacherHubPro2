import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import { brandedCoverSize, coverColors, coverTitleSize, type BlogCategory } from '@thp/domain';

// Draws a post's branded cover as a PNG: the topic, the title and the TeacherHubPro logo on the
// site's dark background. Free and instant: no AI and no outside service. Titles use the site's
// heading font; characters it lacks (Chinese) come from the drawing library's own font loader.

const fontFiles = [
  'playfair-display-latin-700-normal.woff',
  'playfair-display-latin-ext-700-normal.woff',
];

const fromSite = (...parts: string[]) => join(process.cwd(), ...parts);

interface CoverAssets {
  readonly fonts: readonly ArrayBuffer[];
  readonly logo: string | null;
}

/** A file's bytes, or null when it cannot be read. */
async function bytesOf(path: string): Promise<ArrayBuffer | null> {
  try {
    const file = await readFile(path);
    return file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength);
  } catch {
    return null;
  }
}

let assets: Promise<CoverAssets> | undefined;

/** The heading font and the logo, read once; the cover still draws without them. */
function loadAssets(): Promise<CoverAssets> {
  assets ??= (async () => {
    const fonts = await Promise.all(
      fontFiles.map((file) =>
        bytesOf(fromSite('node_modules', '@fontsource', 'playfair-display', 'files', file)),
      ),
    );
    const logo = await bytesOf(fromSite('public', 'brand', 'logo-mark.png'));
    return {
      fonts: fonts.filter((font) => font !== null),
      logo: logo === null ? null : `data:image/png;base64,${Buffer.from(logo).toString('base64')}`,
    };
  })();
  return assets;
}

export interface BrandedCoverInput {
  readonly title: string;
  readonly category: BlogCategory;
  /** The topic's name in the post's language. */
  readonly topic: string;
}

export async function brandedCoverImage(
  input: BrandedCoverInput,
  headers: Record<string, string>,
): Promise<ImageResponse> {
  const { fonts, logo } = await loadAssets();
  const colors = coverColors(input.category);
  const titleFont = fonts.length > 0 ? 'Playfair Display' : 'sans-serif';
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '64px 72px',
        backgroundColor: colors.background,
        backgroundImage: `radial-gradient(circle at 88% 12%, ${colors.accent}40, transparent 55%)`,
        color: '#f8fafc',
      }}
    >
      <div style={{ display: 'flex' }}>
        <div
          style={{
            display: 'flex',
            padding: '10px 24px',
            border: `3px solid ${colors.accent}`,
            borderRadius: 999,
            color: colors.accent,
            fontSize: 28,
            letterSpacing: 1,
          }}
        >
          {input.topic}
        </div>
      </div>
      <div
        style={{
          display: 'flex',
          fontFamily: titleFont,
          fontSize: coverTitleSize(input.title),
          fontWeight: 700,
          lineHeight: 1.15,
        }}
      >
        {input.title}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          {logo === null ? null : <img src={logo} width={64} height={64} alt="" />}
          <div style={{ display: 'flex', fontSize: 36, fontWeight: 700 }}>
            TeacherHub<span style={{ color: colors.accent }}>Pro</span>
          </div>
        </div>
        <div style={{ display: 'flex', fontSize: 26, color: '#94a3b8' }}>teacherhubpro.com</div>
      </div>
    </div>,
    {
      ...brandedCoverSize,
      fonts: fonts.map((data) => ({
        name: 'Playfair Display',
        data,
        weight: 700 as const,
        style: 'normal' as const,
      })),
      headers,
    },
  );
}
