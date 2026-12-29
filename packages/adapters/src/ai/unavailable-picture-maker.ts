import { err, type Result } from '@thp/domain';
import type { DrawnPicture, PictureMaker, PictureMakerError } from '@thp/ports';

/**
 * For the live site when no picture service is set up: it draws nothing, so a stand-in is never
 * shown as a real picture. The picture stays one still to be made, and is not counted.
 */
export class UnavailablePictureMaker implements PictureMaker {
  draw(): Promise<Result<DrawnPicture, PictureMakerError>> {
    return Promise.resolve(err({ code: 'unavailable' }));
  }
}
