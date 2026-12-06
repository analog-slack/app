import * as Sentry from '@sentry/nextjs';

import { ROUTES } from '@/shared/config';

function redactInvitationUrl(value: string) {
  const fragment = value.indexOf('#');
  if (fragment < 0) return value;
  const url = value.slice(0, fragment);
  const path = url.split('?')[0].replace(/\/$/, '');
  return path.endsWith(ROUTES.WORKSPACE_JOIN) ? url : value;
}

function redactRequestUrl(event: Sentry.Event) {
  if (event.request?.url) event.request.url = redactInvitationUrl(event.request.url);
}

if (process.env.NEXT_PUBLIC_SENTRY_DSN) {
  Sentry.init({
    dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
    tracesSampleRate: 1.0,
    beforeSend(event) {
      redactRequestUrl(event);
      return event;
    },
    beforeSendTransaction(event) {
      redactRequestUrl(event);
      return event;
    },
    beforeBreadcrumb(breadcrumb) {
      if (breadcrumb.category === 'navigation' && breadcrumb.data) {
        for (const key of ['from', 'to']) {
          const value: unknown = breadcrumb.data[key];
          if (typeof value === 'string') breadcrumb.data[key] = redactInvitationUrl(value);
        }
      }
      return breadcrumb;
    },
    beforeSendSpan(span) {
      const data = span.data;
      if (!data) return span;
      if (data['url.path'] === ROUTES.WORKSPACE_JOIN) delete data['url.fragment'];
      for (const key of ['url.full', 'http.url']) {
        const value = data[key];
        if (typeof value === 'string') data[key] = redactInvitationUrl(value);
      }
      return span;
    },
  });
}
