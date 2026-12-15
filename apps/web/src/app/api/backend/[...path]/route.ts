import { NextRequest } from 'next/server';
import {
  checkOrigin,
  failure,
  GatewayError,
  GatewayFile,
  respond,
  respondFile,
  upstream,
  upstreamFile,
  withSession,
} from '@/lib/server-api';
export const dynamic = 'force-dynamic';
type Context = { params: Promise<{ path: string[] }> };
const ID = '[a-f0-9-]+';
const ORG = `/organizations/${ID}`;
// Dashboard-reachable API surface. The API still authorizes every call; this only narrows the proxy.
const ROUTES: [methods: string, pattern: RegExp][] = [
  ['GET', new RegExp(`^${ORG}/instant-help/(?:reviews|${ID})$`, 'i')],
  ['GET', new RegExp(`^${ORG}/instant-help/${ID}/photos/${ID}$`, 'i')],
  ['GET', new RegExp(`^${ORG}/instant-help/${ID}/voice$`, 'i')],
  ['POST', new RegExp(`^${ORG}/instant-help/${ID}/review$`, 'i')],
  [
    'GET POST',
    new RegExp(`^${ORG}/loyalty/(?:settings|merchant|offers|campaigns|engagement)$`, 'i'),
  ],
  ['GET', new RegExp(`^${ORG}/loyalty/(?:review|wallet|leaderboard)$`, 'i')],
  ['GET', new RegExp(`^${ORG}/loyalty/(?:merchant/activity|claims/active)$`, 'i')],
  ['POST', new RegExp(`^${ORG}/loyalty/(?:shops/${ID}/visits/${ID}|claims|claims/${ID}/approve)$`, 'i')],
  ['POST', new RegExp(`^${ORG}/loyalty/merchant/onboard$`, 'i')],
  ['GET', new RegExp(`^${ORG}/loyalty/shops/${ID}/(?:offers|qr)$`, 'i')],
  ['GET PUT DELETE', new RegExp(`^${ORG}/loyalty/shops/${ID}/photo$`, 'i')],
  [
    'POST',
    new RegExp(
      `^${ORG}/loyalty/(?:wallet/refresh|visibility|redemptions|redemptions/consume)$`,
      'i',
    ),
  ],
  [
    'POST',
    new RegExp(
      `^${ORG}/loyalty/(?:merchants/${ID}/(?:decide|suspend)|offers/${ID}/(?:decide|withdraw)|(?:campaigns|engagement)/${ID}/decide|redemptions/${ID}/cancel)$`,
      'i',
    ),
  ],
  ['GET', new RegExp(`^${ORG}/loyalty/(?:redemptions/${ID}|achievements/${ID}/certificate)$`, 'i')],
  ['*', /^\/admin\//],
  ['*', /^\/v1\/organizations(?:\/|$)/],
  ['*', new RegExp(`^${ORG}/memberships(?:/|$)`, 'i')],
  ['GET POST', new RegExp(`^${ORG}/wards$`, 'i')],
  ['GET', new RegExp(`^${ORG}/wards/manage$`, 'i')],
  ['PATCH', new RegExp(`^${ORG}/wards/${ID}$`, 'i')],
  ['*', new RegExp(`^${ORG}/requests(?:/|$)`, 'i')],
  ['GET POST', new RegExp(`^${ORG}/safety-alerts(?:/|$)`, 'i')],
  ['GET POST', new RegExp(`^${ORG}/complaints(?:/|$)`, 'i')],
  ['GET POST', new RegExp(`^${ORG}/restriction-cases(?:/|$)`, 'i')],
  ['GET POST', new RegExp(`^${ORG}/closures(?:/|$)`, 'i')],
  ['GET POST', new RegExp(`^${ORG}/reports(?:/|$)`, 'i')],
  ['GET POST', new RegExp(`^${ORG}/phone-recoveries(?:/|$)`, 'i')],
  ['GET POST', new RegExp(`^${ORG}/appeals(?:/|$)`, 'i')],
  ['GET POST PATCH', /^\/catalogue\/categories(?:\/[a-f0-9-]+)?$/i],
  ['GET POST PATCH', /^\/catalogue\/global(?:\/[a-f0-9-]+)?$/i],
  ['GET PUT DELETE', /^\/catalogue\/global\/[a-f0-9-]+\/photo$/i],
  ['GET', /^\/catalogue\/proposals$/],
  ['PATCH', /^\/catalogue\/proposals\/[a-f0-9-]+\/review$/i],
  ['GET', new RegExp(`^${ORG}/catalogue(?:/${ID})?$`, 'i')],
  ['POST', new RegExp(`^${ORG}/catalogue/configure$`, 'i')],
  ['GET POST', new RegExp(`^${ORG}/catalogue/proposals$`, 'i')],
  ['GET', new RegExp(`^${ORG}/beneficiaries/${ID}/(?:eligibility|caregivers)$`, 'i')],
  ['POST', new RegExp(`^${ORG}/beneficiaries/eligibility$`, 'i')],
  ['POST', new RegExp(`^${ORG}/caregivers/authorize$`, 'i')],
  ['PATCH', new RegExp(`^${ORG}/caregivers/${ID}/review$`, 'i')],
  ['GET POST', new RegExp(`^${ORG}/zones$`, 'i')],
  ['GET PUT', new RegExp(`^${ORG}/zones/${ID}$`, 'i')],
  ['PUT', new RegExp(`^${ORG}/community/nearby/areas/${ID}$`, 'i')],
  ['GET POST', new RegExp(`^${ORG}/community/announcements$`, 'i')],
  ['GET POST', new RegExp(`^${ORG}/community/events$`, 'i')],
  ['GET', new RegExp(`^${ORG}/community/impact$`, 'i')],
  ['PUT', new RegExp(`^${ORG}/community/impact/goal$`, 'i')],
  ['POST', new RegExp(`^${ORG}/community/events/${ID}/cancel$`, 'i')],
  ['GET', new RegExp(`^${ORG}/community/events/${ID}/photo$`, 'i')],
  ['GET', new RegExp(`^${ORG}/community/events/${ID}/attendees$`, 'i')],
  ['GET', new RegExp(`^${ORG}/community/events/${ID}/check-in-qr$`, 'i')],
  ['GET PUT', new RegExp(`^${ORG}/community/events/${ID}/invitees$`, 'i')],
  ['PUT', new RegExp(`^${ORG}/community/events/${ID}/(?:certificate-signature|certificate-secondary-signature|certificate-seal)$`, 'i')],
  ['GET', new RegExp(`^${ORG}/community/events/${ID}/(?:certificate|certificate-preview|certificates-zip)$`, 'i')],
  ['POST', new RegExp(`^${ORG}/community/events/${ID}/attendees/confirm-all$`, 'i')],
  ['POST', new RegExp(`^${ORG}/community/events/${ID}/attendees/${ID}/confirm$`, 'i')],
  ['PUT', new RegExp(`^${ORG}/community/events/${ID}/attendees/${ID}/mark$`, 'i')],
  ['DELETE', new RegExp(`^${ORG}/community/announcements/${ID}$`, 'i')],
  ['GET', new RegExp(`^${ORG}/community/posts/pending$`, 'i')],
  ['GET', new RegExp(`^${ORG}/community/posts/${ID}/photo$`, 'i')],
  ['POST', new RegExp(`^${ORG}/community/posts/${ID}/decision$`, 'i')],
  ['GET', new RegExp(`^${ORG}/community/reports$`, 'i')],
  ['POST', new RegExp(`^${ORG}/community/reports/${ID}/decision$`, 'i')],
  ['POST', new RegExp(`^${ORG}/zones/${ID}/volunteers$`, 'i')],
  ['DELETE', new RegExp(`^${ORG}/zones/${ID}/volunteers/${ID}$`, 'i')],
  ['GET', new RegExp(`^${ORG}/volunteers/${ID}/(?:availability|skills|zones)$`, 'i')],
  ['PUT', new RegExp(`^${ORG}/volunteers/${ID}/availability$`, 'i')],
  ['GET', new RegExp(`^${ORG}/volunteers/skills/pending$`, 'i')],
  ['POST', new RegExp(`^${ORG}/volunteers/skills/verify$`, 'i')],
  ['GET', /^\/donation-pools$/],
  ['GET', /^\/notifications\/inbox$/],
  ['POST', new RegExp(`^${ORG}/donation-pools$`, 'i')],
  ['GET', new RegExp(`^${ORG}/donation-pools/${ID}/transactions$`, 'i')],
  ['GET POST', new RegExp(`^${ORG}/credit-reviews$`, 'i')],
  ['GET', new RegExp(`^${ORG}/credit-reviews/${ID}/transfers$`, 'i')],
  ['POST', new RegExp(`^${ORG}/credit-reviews/${ID}/(?:investigation|resolution)$`, 'i')],
  ['GET', new RegExp(`^${ORG}/wallets/${ID}/transactions$`, 'i')],
  ['POST', new RegExp(`^${ORG}/wallets/${ID}/(?:release-frozen|status)$`, 'i')],
];
const allowed = (method: string, resource: string) =>
  ROUTES.some(
    ([methods, pattern]) =>
      (methods === '*' || methods.split(' ').includes(method)) && pattern.test(resource),
  );
const FILE_DOWNLOADS =
  /(?:\/admin\/welcome-slides\/[a-f0-9-]+\/image|\/reports(?:\/sponsor\/[a-f0-9-]+)?\/download|\/loyalty\/achievements\/[a-f0-9-]+\/certificate|\/loyalty\/shops\/[a-f0-9-]+\/photo|\/catalogue\/global\/[a-f0-9-]+\/photo|\/memberships\/documents\/[a-f0-9-]+\/file|\/memberships\/[a-f0-9-]+\/photo|\/community\/posts\/[a-f0-9-]+\/photo|\/community\/events\/[a-f0-9-]+\/(?:photo|certificate|certificate-preview|certificates-zip)|\/requests\/[a-f0-9-]+\/(?:member-photo|photo|voice-note)|\/instant-help\/[a-f0-9-]+\/(?:photos\/[a-f0-9-]+|voice))$/i;
const WELCOME_SLIDE_IMAGE = /^\/admin\/welcome-slides\/[a-f0-9-]+\/image$/i;
const POST_PHOTO = new RegExp(`^${ORG}/community/(?:posts|events)/${ID}/photo$`, 'i');
const SHOP_PHOTO = new RegExp(`^${ORG}/loyalty/shops/${ID}/photo$`, 'i');
const SERVICE_PHOTO = /^\/catalogue\/global\/[a-f0-9-]+\/photo$/i;
const REQUEST_PHOTO = new RegExp(`^${ORG}/requests/${ID}/(?:member-photo|photo)$`, 'i');
const REQUEST_VOICE = new RegExp(`^${ORG}/requests/${ID}/voice-note$`, 'i');
const MEMBER_PHOTO = new RegExp(`^${ORG}/memberships/${ID}/photo$`, 'i');
const INSTANT_PHOTO = new RegExp(`^${ORG}/instant-help/${ID}/photos/${ID}$`, 'i');
const INSTANT_VOICE = new RegExp(`^${ORG}/instant-help/${ID}/voice$`, 'i');
async function proxy(request: NextRequest, context: Context) {
  try {
    if (!['GET', 'POST', 'PATCH', 'PUT', 'DELETE'].includes(request.method))
      throw new GatewayError('Method not allowed', 405);
    if (request.method !== 'GET') checkOrigin(request);
    const { path } = await context.params;
    if (!path.length || path.some((part) => !/^[a-zA-Z0-9_-]+$/.test(part)))
      throw new GatewayError('Invalid service path', 400);
    const resource = '/' + path.join('/');
    if (!allowed(request.method, resource))
      throw new GatewayError('This service is not available in the dashboard', 404);
    if (request.method === 'GET' && FILE_DOWNLOADS.test(resource)) {
      const file = await withSession(request, (token) =>
        upstreamFile(resource + request.nextUrl.search, token),
      );
      const content = file.body as GatewayFile;
      if (WELCOME_SLIDE_IMAGE.test(resource)) {
        if (!['image/png', 'image/jpeg'].includes(content.contentType))
          throw new GatewayError('Unexpected slide image type', 502);
        return respondFile({ ...content, disposition: 'inline' }, file.renewed);
      }
      if (
        POST_PHOTO.test(resource) ||
        SHOP_PHOTO.test(resource) ||
        SERVICE_PHOTO.test(resource) ||
        INSTANT_PHOTO.test(resource) ||
        REQUEST_PHOTO.test(resource) ||
        MEMBER_PHOTO.test(resource)
      ) {
        if (content.contentType !== 'image/jpeg')
          throw new GatewayError('Unexpected photo type', 502);
        return respondFile({ ...content, disposition: 'inline' }, file.renewed);
      }
      if (INSTANT_VOICE.test(resource) || REQUEST_VOICE.test(resource)) {
        if (content.contentType !== 'audio/wav')
          throw new GatewayError('Unexpected voice note type', 502);
        return respondFile({ ...content, disposition: 'inline' }, file.renewed);
      }
      return respondFile(content, file.renewed);
    }
    const contentType = request.headers.get('content-type') ?? '';
    const body =
      request.method === 'GET'
        ? undefined
        : contentType.toLowerCase().startsWith('multipart/form-data')
          ? await request.formData()
          : await request.json().catch(() => undefined);
    const result = await withSession(request, (token) =>
      upstream(resource + request.nextUrl.search, {
        method: request.method,
        token,
        ...(body !== undefined ? { body } : {}),
      }),
    );
    return respond(result.body, result.renewed);
  } catch (error) {
    return failure(error);
  }
}
export { proxy as GET, proxy as POST, proxy as PATCH, proxy as PUT, proxy as DELETE };
