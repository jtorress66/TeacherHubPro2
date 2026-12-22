'use client';

import { createTranslator, type Locale } from '@thp/i18n';
import { joinAddress, joinLink, qrPicture } from '../../server/join-address.ts';

/** How to join, for the projected screen: a QR code to scan, or the short address and the PIN. */
export function JoinPanel(props: {
  readonly locale: Locale;
  readonly appUrl: string;
  readonly pin: string | null;
  readonly testId: string;
}) {
  const t = createTranslator(props.locale);
  const qr = props.pin === null ? null : qrPicture(joinLink(props.appUrl, props.locale, props.pin));
  return (
    <div className="live-join">
      {qr === null ? null : (
        <figure className="live-qr">
          <svg
            role="img"
            aria-label={t('live.qrAlt')}
            viewBox={`0 0 ${String(qr.size)} ${String(qr.size)}`}
            shapeRendering="crispEdges"
          >
            <path d={qr.path} />
          </svg>
          <figcaption>{t('live.scan')}</figcaption>
        </figure>
      )}
      <div>
        <p className="live-join-at">{t('live.joinAt', { url: joinAddress(props.appUrl) })}</p>
        <p className="live-pin" aria-label={t('live.pin')} data-testid={props.testId}>
          {props.pin}
        </p>
      </div>
    </div>
  );
}
