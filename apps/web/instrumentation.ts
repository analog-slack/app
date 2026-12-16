import * as Sentry from '@sentry/nextjs';

function redactInvitationBody<Event extends Sentry.Event>(event: Event): Event {
  const request = event.request;
  const path = request?.url && URL.parse(request.url, 'http://localhost')?.pathname;
  if (path && /^\/api\/workspaces\/invitations\/(accept|preview)\/?$/i.test(path)) {
    delete request.data;
  }
  return event;
}

export function register() {
  if (process.env.NEXT_PUBLIC_SENTRY_DSN) {
    Sentry.init({
      dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
      tracesSampleRate: 1.0,
      beforeSend: redactInvitationBody,
      beforeSendTransaction: redactInvitationBody,
    });
  }
}

export const onRequestError = Sentry.captureRequestError;
