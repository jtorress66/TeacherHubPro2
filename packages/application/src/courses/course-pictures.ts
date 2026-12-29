import {
  coursePictureKey,
  invalid,
  isPictureId,
  ok,
  validatePictureFile,
  type Course,
  type Result,
  type User,
} from '@thp/domain';
import type { FileStore, IdGenerator, PictureCleaner, StoredFile } from '@thp/ports';
import { fail, type UseCaseError } from '../errors.ts';

type Owner = Pick<Course, 'schoolId' | 'teacherId'>;

/** Deletes picture files no lesson has any more. */
export async function deletePictureFiles(
  files: FileStore,
  { schoolId, teacherId }: Owner,
  fileIds: readonly string[],
): Promise<void> {
  for (const id of new Set(fileIds)) await files.delete(coursePictureKey(schoolId, teacherId, id));
}

/** Copies picture files under new names; a file that cannot be read has no copy. */
export async function copyPictureFiles(
  files: FileStore,
  ids: IdGenerator,
  { schoolId, teacherId }: Owner,
  fileIds: readonly string[],
): Promise<ReadonlyMap<string, string>> {
  const copies = new Map<string, string>();
  for (const id of new Set(fileIds)) {
    const file = await files.get(coursePictureKey(schoolId, teacherId, id));
    if (!file.ok) continue;
    const copy = ids.next();
    const stored = await files.put(coursePictureKey(schoolId, teacherId, copy), file.value);
    if (stored.ok) copies.set(id, copy);
  }
  return copies;
}

/**
 * Stores a picture the teacher uploads for a lesson: PNG, JPEG, WebP or GIF up to 2 MB, read from
 * the bytes, without the camera details that tell where it was taken.
 */
export class UploadCoursePicture {
  constructor(
    private readonly deps: {
      readonly files: FileStore;
      readonly pictureCleaner: PictureCleaner;
      readonly ids: IdGenerator;
    },
  ) {}

  async execute(input: {
    readonly actor: User;
    readonly bytes: Uint8Array;
  }): Promise<Result<{ readonly fileId: string }, UseCaseError>> {
    const type = validatePictureFile(input.bytes);
    if (!type.ok) return type;
    const cleaned = await this.deps.pictureCleaner.clean(input.bytes, type.value);
    if (!cleaned.ok) return invalid('picture', 'invalid_format');
    const fileId = this.deps.ids.next();
    const { schoolId, id } = input.actor;
    const stored = await this.deps.files.put(coursePictureKey(schoolId, id, fileId), {
      bytes: cleaned.value,
      contentType: type.value,
    });
    return stored.ok ? ok({ fileId }) : fail('storage_unavailable');
  }
}

/** One of the teacher's own course pictures. */
export class GetCoursePicture {
  constructor(private readonly deps: { readonly files: FileStore }) {}

  async execute(input: {
    readonly actor: User;
    readonly fileId: string;
  }): Promise<Result<StoredFile, UseCaseError>> {
    if (!isPictureId(input.fileId)) return fail('not_found');
    const { schoolId, id } = input.actor;
    const file = await this.deps.files.get(coursePictureKey(schoolId, id, input.fileId));
    return file.ok ? ok(file.value) : fail('not_found');
  }
}
