import { VolunteerSkillWorkflowAndPreferredVolunteer1729118400051 } from '../src/database/migrations/1729118400051-VolunteerSkillWorkflowAndPreferredVolunteer';
import { MerchantShopPhotos1729118400049 } from '../src/database/migrations/1729118400049-MerchantShopPhotos';
import { CommunityEventCredits1729118400042 } from '../src/database/migrations/1729118400042-CommunityEventCredits';
import { LoyaltyService } from '../src/loyalty/loyalty.service';
import { MerchantsService } from '../src/merchants/merchants.service';
import { LoyaltyAndMerchants1729118400023 } from '../src/database/migrations/1729118400023-LoyaltyAndMerchants';
import { OfflineVisits1729118400024 } from '../src/database/migrations/1729118400024-OfflineVisits';
import { LongVisits1729118400026 } from '../src/database/migrations/1729118400026-LongVisits';
import { WardsAndNoc1729118400027 } from '../src/database/migrations/1729118400027-WardsAndNoc';
import { ProfilePhoto1729118400028 } from '../src/database/migrations/1729118400028-ProfilePhoto';
import { Nearby1729118400029 } from '../src/database/migrations/1729118400029-Nearby';
import { CommunityFeed1729118400030 } from '../src/database/migrations/1729118400030-CommunityFeed';
import { CommunityReportDecisions1729118400031 } from '../src/database/migrations/1729118400031-CommunityReportDecisions';
import { CommunityMemberSubmissions1729118400032 } from '../src/database/migrations/1729118400032-CommunityMemberSubmissions';
import { CommunityParticipation1729118400033 } from '../src/database/migrations/1729118400033-CommunityParticipation';
import { CommunityPostEditingAndPhotos1729118400034 } from '../src/database/migrations/1729118400034-CommunityPostEditingAndPhotos';
import { CommunityVisibility1729118400035 } from '../src/database/migrations/1729118400035-CommunityVisibility';
import { CommunityImpact1729118400036 } from '../src/database/migrations/1729118400036-CommunityImpact';
import { NearbyRequestPins1729118400037 } from '../src/database/migrations/1729118400037-NearbyRequestPins';
import { InstantHelp1729118400038 } from '../src/database/migrations/1729118400038-InstantHelp';
import { CommunityPostEvents1729118400039 } from '../src/database/migrations/1729118400039-CommunityPostEvents';
import { InstantHelpVoiceNotes1729118400040 } from '../src/database/migrations/1729118400040-InstantHelpVoiceNotes';
import { VolunteerCreditRequests1729118400041 } from '../src/database/migrations/1729118400041-VolunteerCreditRequests';
import { CreationChannel, UrgencyType, ServiceRequestStatus } from '@ktb/shared-types';
import { NearbyService } from '../src/nearby/nearby.service';
import { NearbyRequestsService } from '../src/nearby/nearby-requests.service';
import { ShopRewardClaims1729118400048 } from '../src/database/migrations/1729118400048-ShopRewardClaims';
import { ServiceRequestPhotos1729118400046 } from '../src/database/migrations/1729118400046-ServiceRequestPhotos';
import { ProfilePhotoService } from '../src/identity/profile-photo.service';
import { DocumentStorage } from '../src/wards/noc-storage';
import sharp from 'sharp';
import { ClosuresService } from '../src/closures/closures.service';
import { SafetyService } from '../src/safety/safety.service';
import { NomineeService } from '../src/closures/nominee.service';
import { RestrictionsService } from '../src/restrictions/restrictions.service';
import { AppealsService } from '../src/restrictions/appeals.service';
import { liftPlatformRestriction } from '../src/restrictions/platform-restriction';
import { EvaluatedMembershipContext } from '../src/authorization/authorization.service';
import { BeneficiariesService } from '../src/beneficiaries/beneficiaries.service';
import { BeneficiaryEligibility } from '../src/beneficiaries/entities/beneficiary-eligibility.entity';
import { CaregiverAuthorization } from '../src/beneficiaries/entities/caregiver-authorization.entity';
import 'reflect-metadata';
import { createHmac, randomUUID } from 'crypto';
import { join } from 'path';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
  ValidationPipe,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import httpRequest from 'supertest';
import { DataSource } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { AuthService } from '../src/auth/auth.service';
import { OtpChallenge } from '../src/auth/entities/otp-challenge.entity';
import { AuthenticationSession } from '../src/auth/entities/authentication-session.entity';
import { SmsService } from '../src/auth/sms/sms.service';
import { sha256 } from '../src/auth/utils/phone.util';
import { RequestsService } from '../src/requests/requests.service';
import { RequestCancellation } from '../src/requests/entities/request-cancellation.entity';
import { RequestRescheduleHistory } from '../src/requests/entities/request-reschedule.entity';
import { OrganizationServiceCatalog } from '../src/catalogue/entities/organization-service-catalog.entity';
import { Organization } from '../src/organizations/entities/organization.entity';
import { User } from '../src/identity/entities/user.entity';
import { MembershipRoleGrant } from '../src/memberships/entities/membership-role-grant.entity';
import { AuthorizationService } from '../src/authorization/authorization.service';
import { MatchingConfigService } from '../src/matching/matching-config.service';
import { DeterministicCandidateRankingStrategy } from '../src/matching/ranking/deterministic-ranking.strategy';
import { RescheduleConfirmation1729118400005 } from '../src/database/migrations/1729118400005-RescheduleConfirmation';
import { ServiceCompletion1729118400006 } from '../src/database/migrations/1729118400006-ServiceCompletion';
import { TimeCreditLedger1729118400007 } from '../src/database/migrations/1729118400007-TimeCreditLedger';
import { CreditDonations1729118400008 } from '../src/database/migrations/1729118400008-CreditDonations';
import { MembershipApplications1729118400009 } from '../src/database/migrations/1729118400009-MembershipApplications';
import { CreditControls1729118400010 } from '../src/database/migrations/1729118400010-CreditControls';
import { PushNotifications1729118400011 } from '../src/database/migrations/1729118400011-PushNotifications';
import { CreditControlsService } from '../src/time-ledger/credit-controls.service';
import { CreditControlsController } from '../src/time-ledger/credit-controls.controller';
import { AuthGuard } from '../src/auth/guards/auth.guard';
import { OrganizationAccessGuard } from '../src/authorization/guards/organization-access.guard';
import { RolesGuard } from '../src/authorization/guards/roles.guard';
import { MembershipsService } from '../src/memberships/memberships.service';
import { MembershipApproval } from '../src/memberships/entities/membership-approval.entity';
import { MembershipDocument } from '../src/memberships/entities/membership-document.entity';
import { RoleHierarchyService } from '../src/authorization/role-hierarchy.service';
import { DonationsService } from '../src/donations/donations.service';
import { CreditDonation } from '../src/donations/entities/credit-donation.entity';
import { CommunityCreditPool } from '../src/donations/entities/community-credit-pool.entity';
import { TimeLedgerService } from '../src/time-ledger/time-ledger.service';
import { TimeCreditLedgerEntry } from '../src/time-ledger/entities/time-credit-ledger-entry.entity';
import { UniversalTimeWallet } from '../src/identity/entities/universal-time-wallet.entity';
import {
  AccountStatus,
  AssignmentReviewDecision,
  AppealOutcome,
  ClosureEvidenceType,
  ClosureKind,
  IdentityDocumentType,
  GlobalRestrictionType,
  GlobalRestrictionStatus,
  MembershipStatus,
  RestrictionScope,
  SafetyAlertAction,
  UserRole,
  VolunteerAssignmentStatus,
} from '@ktb/shared-types';
import { MatchingService } from '../src/matching/matching.service';
import { AuditService } from '../src/audit/audit.service';
import { AuditEvent } from '../src/audit/entities/audit-event.entity';
import { VolunteerSkill } from '../src/matching/entities/volunteer-skill.entity';
import { VolunteerAvailability } from '../src/matching/entities/volunteer-availability.entity';
import { VolunteerAssignment } from '../src/matching/entities/volunteer-assignment.entity';
import { OperationalZone } from '../src/matching/entities/operational-zone.entity';
import { VolunteerZoneAssignment } from '../src/matching/entities/volunteer-zone-assignment.entity';
import { MatchingRound } from '../src/matching/entities/matching-round.entity';
import { ServiceRequest } from '../src/requests/entities/service-request.entity';
import { OrganizationMembership } from '../src/memberships/entities/organization-membership.entity';
import { GlobalAccountRestriction } from '../src/identity/entities/global-account-restriction.entity';
import { NotificationsService } from '../src/notifications/notifications.service';
import { MatchingWorker } from '../src/matching/matching.worker';
import {
  NotificationOutbox,
  NotificationStatus,
} from '../src/notifications/entities/notification-outbox.entity';
import { PushSender } from '../src/notifications/push-sender.service';
import { PushDevice } from '../src/notifications/entities/push-device.entity';
import { SecurityReviewFixes1729118400012 } from '../src/database/migrations/1729118400012-SecurityReviewFixes';
import { BookingRecovery1729118400013 } from '../src/database/migrations/1729118400013-BookingRecovery';
import { StaffEmailCode1729118400014 } from '../src/database/migrations/1729118400014-StaffEmailCode';
import { NamesAndIdentity1729118400015 } from '../src/database/migrations/1729118400015-NamesAndIdentity';
import { PushDeviceOrganization1729118400016 } from '../src/database/migrations/1729118400016-PushDeviceOrganization';
import { SafetyAlerts1729118400017 } from '../src/database/migrations/1729118400017-SafetyAlerts';
import { TeamVisits1729118400018 } from '../src/database/migrations/1729118400018-TeamVisits';
import { Complaints1729118400019 } from '../src/database/migrations/1729118400019-Complaints';
import { RestrictionCases1729118400020 } from '../src/database/migrations/1729118400020-RestrictionCases';
import { AccountClosures1729118400021 } from '../src/database/migrations/1729118400021-AccountClosures';
import { SponsorReports1729118400022 } from '../src/database/migrations/1729118400022-SponsorReports';
import { staffFigures, summaryFigures } from '../src/reports/report-figures';
import { monthPeriod } from '../src/reports/report-period';
import { ReportsService } from '../src/reports/reports.service';
import { ManualPhoneRecoveryVerification1729118400052 } from '../src/database/migrations/1729118400052-ManualPhoneRecoveryVerification';
import { PhoneRecovery1729118400025 } from '../src/database/migrations/1729118400025-PhoneRecovery';
import { PeopleService } from '../src/identity/people.service';
import { PhoneRecoveryService } from '../src/phone-recovery/phone-recovery.service';
import { Foundation1729118400001 } from '../src/database/migrations/1729118400001-Foundation';
import { IdentityAndOrganizations1729118400002 } from '../src/database/migrations/1729118400002-IdentityAndOrganizations';
import { ServiceCatalogueAndRequests1729118400003 } from '../src/database/migrations/1729118400003-ServiceCatalogueAndRequests';
import { OperationalZonesAndMatchingRounds1729118400004 } from '../src/database/migrations/1729118400004-OperationalZonesAndMatchingRounds';

// This suite deliberately refuses DATABASE_URL and ordinary database names.
// Its tables are reset between tests, so only a dedicated disposable database is valid.
const connection = process.env['MATCHING_TEST_DATABASE_URL'];
if (!connection || !/^ktb_matching_test_[a-z0-9_]+$/.test(new URL(connection).pathname.slice(1))) {
  throw new Error('Set MATCHING_TEST_DATABASE_URL to a disposable ktb_matching_test_* database');
}

describe('Volunteer booking concurrency against PostgreSQL', () => {
  const db = new DataSource({
    type: 'postgres',
    url: connection,
    entities: [join(__dirname, '../src/**/*.entity.ts')],
    migrations: [
      Foundation1729118400001,
      IdentityAndOrganizations1729118400002,
      ServiceCatalogueAndRequests1729118400003,
      OperationalZonesAndMatchingRounds1729118400004,
      RescheduleConfirmation1729118400005,
      ServiceCompletion1729118400006,
      TimeCreditLedger1729118400007,
      CreditDonations1729118400008,
      MembershipApplications1729118400009,
      CreditControls1729118400010,
      PushNotifications1729118400011,
      SecurityReviewFixes1729118400012,
      BookingRecovery1729118400013,
      StaffEmailCode1729118400014,
      NamesAndIdentity1729118400015,
      PushDeviceOrganization1729118400016,
      SafetyAlerts1729118400017,
      TeamVisits1729118400018,
      Complaints1729118400019,
      RestrictionCases1729118400020,
      AccountClosures1729118400021,
      SponsorReports1729118400022,
      LoyaltyAndMerchants1729118400023,
      OfflineVisits1729118400024,
      PhoneRecovery1729118400025,
      LongVisits1729118400026,
      WardsAndNoc1729118400027,
      ProfilePhoto1729118400028,
      Nearby1729118400029,
      CommunityFeed1729118400030,
      CommunityReportDecisions1729118400031,
      CommunityMemberSubmissions1729118400032,
      CommunityParticipation1729118400033,
      CommunityPostEditingAndPhotos1729118400034,
      CommunityVisibility1729118400035,
      CommunityImpact1729118400036,
      NearbyRequestPins1729118400037,
      InstantHelp1729118400038,
      CommunityPostEvents1729118400039,
      InstantHelpVoiceNotes1729118400040,
      VolunteerCreditRequests1729118400041,
      CommunityEventCredits1729118400042,
      ServiceRequestPhotos1729118400046,
      ShopRewardClaims1729118400048,
      MerchantShopPhotos1729118400049,
      VolunteerSkillWorkflowAndPreferredVolunteer1729118400051,
      ManualPhoneRecoveryVerification1729118400052,
    ],
    synchronize: false,
    extra: {
      max: 10,
      application_name: 'ktb_matching_concurrency',
      options: '-c lock_timeout=10000 -c statement_timeout=15000',
    },
  });
  let loyalty: LoyaltyService;
  let service: MatchingService;
  let requests: RequestsService;
  let audit: AuditService;
  let authorization: AuthorizationService;
  let ledger: TimeLedgerService;
  let donations: DonationsService;
  let orgA: string, orgB: string, volunteer: string, otherVolunteer: string, coordinator: string;
  let memberA: string,
    memberB: string,
    otherMember: string,
    beneficiaryA: string,
    beneficiaryB: string;
  let catalogueA: string, catalogueB: string;
  let sequence = 0;

  const id = async (sql: string, parameters: unknown[] = []): Promise<string> =>
    (await db.query(sql, parameters))[0].id;

  describe('Optional profile photo database lifecycle', () => {
    const files = new Map<string, Buffer>();
    let photos: ProfilePhotoService;
    let image: Buffer;
    beforeEach(async () => {
      files.clear();
      const storage = new DocumentStorage(new ConfigService());
      jest.spyOn(storage, 'save').mockImplementation(async (key, bytes) => {
        files.set(key, bytes);
      });
      jest.spyOn(storage, 'read').mockImplementation(async (key) => files.get(key)!);
      jest.spyOn(storage, 'remove').mockImplementation(async (key) => {
        files.delete(key);
      });
      photos = new ProfilePhotoService(db, storage, audit);
      image = await sharp({ create: { width: 64, height: 64, channels: 3, background: 'purple' } })
        .jpeg()
        .toBuffer();
    });
    it('leaves photo optional and serializes concurrent replacements', async () => {
      expect(
        (await db.getRepository(User).findOneByOrFail({ id: volunteer })).profilePhotoId,
      ).toBeNull();
      const results = await Promise.all([
        photos.upload(volunteer, { buffer: image }),
        photos.upload(volunteer, { buffer: image }),
      ]);
      const user = await db.getRepository(User).findOneByOrFail({ id: volunteer });
      expect(results.map((r) => r.profilePhotoVersion)).toContain(user.profilePhotoId);
      expect([...files.keys()]).toEqual([`${volunteer}/${user.profilePhotoId}.jpg`]);
      expect(await photos.read(volunteer)).toBeDefined();
    });
    it('keeps database and files consistent when removal races with replacement', async () => {
      await photos.upload(volunteer, { buffer: image });
      await Promise.all([photos.remove(volunteer), photos.upload(volunteer, { buffer: image })]);
      const user = await db.getRepository(User).findOneByOrFail({ id: volunteer });
      expect([...files.keys()]).toEqual(
        user.profilePhotoId ? [`${volunteer}/${user.profilePhotoId}.jpg`] : [],
      );
    });
    it('rolls the database back and removes only the new file on an audit failure', async () => {
      const first = await photos.upload(volunteer, { buffer: image });
      jest.spyOn(audit, 'logEvent').mockRejectedValueOnce(new Error('Audit failure'));
      await expect(photos.upload(volunteer, { buffer: image })).rejects.toThrow('Audit failure');
      expect((await db.getRepository(User).findOneByOrFail({ id: volunteer })).profilePhotoId).toBe(
        first.profilePhotoVersion,
      );
      expect(files.size).toBe(1);
    });
  });

  describe('credit-backed volunteer requests', () => {
    const dto = (key = randomUUID()) => ({
      serviceCatalogId: catalogueA, creationChannel: CreationChannel.DIRECT_BENEFICIARY,
      urgency: UrgencyType.SCHEDULED, scheduledStartTime: new Date(Date.now() + 60 * 60_000).toISOString(),
      expectedDurationMinutes: 60, acceptedCreditLimit: 1,
      locationAddressText: 'Credit request test address', locationWardNumber: '1',
      locationPostalCode: '676503', idempotencyKey: key,
    });
    const balance = async (user = volunteer) => Number((await db.query('SELECT balance_credits FROM universal_time_wallets WHERE user_id=$1', [user]))[0]?.balance_credits ?? 0);
    beforeEach(async () => {
      await db.query(`UPDATE global_service_definitions SET base_credit_rate_hourly=1,credit_multiplier=1,allow_partial_hours=true`);
      await db.query(`INSERT INTO universal_time_wallets(user_id,balance_credits) VALUES($1,2) ON CONFLICT(user_id) DO UPDATE SET balance_credits=2`, [volunteer]);
    });
    async function finished(minutes: number) {
      const booking = await requests.createRequest(orgA, volunteer, dto());
      const assignment = await id('SELECT id FROM volunteer_assignments WHERE service_request_id=$1 AND volunteer_membership_id=$2', [booking.id, otherMember]);
      await db.query(`UPDATE volunteer_assignments SET status='COMPLETED',accepted_at=now()-interval '3 hours',
        started_at=now()-($2::int * interval '1 minute'),finished_at=now(),reported_minutes=$2 WHERE id=$1`, [assignment, minutes]);
      await db.query(`UPDATE service_requests SET status='IN_PROGRESS' WHERE id=$1`, [booking.id]);
      const context = await authorization.evaluateOrganizationAccess(volunteer, orgA);
      return { booking, assignment, context };
    }
    it('quotes and reserves a volunteer wallet without recipient eligibility; retry reserves once', async () => {
      expect(await requests.creditQuote(orgA, volunteer, catalogueA, 60)).toMatchObject({ maximumCredits: 1, availableCredits: 2, canBook: true });
      await db.query('UPDATE universal_time_wallets SET balance_credits=1 WHERE user_id=$1', [volunteer]);
      const body = dto();
      const first = await requests.createRequest(orgA, volunteer, body);
      const again = await requests.createRequest(orgA, volunteer, body);
      expect(again.id).toBe(first.id);
      expect(await balance()).toBe(0);
      expect(Number(first.creditRemaining)).toBe(1);
      expect(await db.query("SELECT id FROM time_credit_ledger WHERE tx_type='REQUEST_RESERVED'")).toHaveLength(1);
    });
    it('requires explicit consent to the latest price and rolls booking back', async () => {
      const { acceptedCreditLimit: _ignored, ...withoutConsent } = dto();
      await expect(requests.createRequest(orgA, volunteer, withoutConsent)).rejects.toThrow('latest credit quote');
      await db.query('UPDATE global_service_definitions SET credit_multiplier=2');
      await expect(requests.createRequest(orgA, volunteer, dto())).rejects.toThrow('latest credit quote');
      expect(await balance()).toBe(2);
      expect(await db.query('SELECT id FROM service_requests')).toHaveLength(0);
    });
    it('does not reserve unavailable or frozen credits', async () => {
      await db.query('UPDATE universal_time_wallets SET balance_credits=0.5 WHERE user_id=$1', [volunteer]);
      await expect(requests.createRequest(orgA, volunteer, dto())).rejects.toThrow('Not enough');
      await db.query("UPDATE universal_time_wallets SET balance_credits=2,status='FROZEN' WHERE user_id=$1", [volunteer]);
      await expect(requests.createRequest(orgA, volunteer, dto())).rejects.toThrow('unavailable');
      expect(await db.query('SELECT id FROM service_requests')).toHaveLength(0);
    });
    it('serializes competing reservations against the same available credits', async () => {
      await db.query('UPDATE universal_time_wallets SET balance_credits=1 WHERE user_id=$1', [volunteer]);
      const a = dto(), b = dto();
      b.serviceCatalogId = catalogueB;
      b.scheduledStartTime = new Date(Date.parse(a.scheduledStartTime) + 60000).toISOString();
      const outcomes = await Promise.allSettled([requests.createRequest(orgA, volunteer, a), requests.createRequest(orgB, volunteer, b)]);
      expect(outcomes.filter(x => x.status === 'fulfilled')).toHaveLength(1);
      expect(await balance()).toBe(0);
    });
    it('charges only verified minutes, pays the helper once, and returns unused credits', async () => {
      const { booking, assignment, context } = await finished(30);
      await requests.confirmCompletion(orgA, booking.id, assignment, volunteer, context, {});
      expect(await balance()).toBe(1.5);
      expect(await balance(otherVolunteer)).toBe(0.5);
      const row = await db.getRepository(ServiceRequest).findOneByOrFail({ id: booking.id });
      expect([row.creditCharged, row.creditReleased, row.creditRemaining].map(Number)).toEqual([0.5, 0.5, 0]);
      await expect(requests.confirmCompletion(orgA, booking.id, assignment, volunteer, context, {})).rejects.toThrow();
      expect(await balance(otherVolunteer)).toBe(0.5);
    });
    it('keeps charges within consent while recording extra independently verified help', async () => {
      const { booking, assignment, context } = await finished(75);
      await requests.confirmCompletion(orgA, booking.id, assignment, volunteer, context, {});
      expect(await balance()).toBe(1);
      expect(await balance(otherVolunteer)).toBe(1.25);
      const row = await db.getRepository(ServiceRequest).findOneByOrFail({ id: booking.id });
      expect([row.creditCharged, row.creditUncovered].map(Number)).toEqual([1, 0.25]);
    });
    it('keeps disputed help uncharged and returns credits when staff decide it was not delivered', async () => {
      const { booking, assignment, context } = await finished(30);
      await requests.disputeCompletion(orgA, booking.id, assignment, volunteer, context, { reason: 'The help was not delivered' });
      expect(await balance()).toBe(1);
      expect(await balance(otherVolunteer)).toBe(0);
      const staff = await authorization.evaluateOrganizationAccess(coordinator, orgA);
      await requests.resolveServiceReview(orgA, booking.id, assignment, coordinator, staff, {
        decision: AssignmentReviewDecision.REJECT, notes: 'Checked with both members; the help was not given',
      });
      expect(await balance()).toBe(2);
      expect(await balance(otherVolunteer)).toBe(0);
    });
    it('rolls back charging, helper earnings and confirmation together when final auditing fails', async () => {
      const { booking, assignment, context } = await finished(30);
      const original = audit.logEvent.bind(audit);
      jest.spyOn(audit, 'logEvent').mockImplementation(async (event: any, manager?: any) => {
        if (event.eventType === 'SERVICE_CONFIRMED') throw new Error('Final audit failed');
        return original(event, manager);
      });
      await expect(requests.confirmCompletion(orgA, booking.id, assignment, volunteer, context, {})).rejects.toThrow('Final audit failed');
      expect(await balance()).toBe(1);
      expect(await balance(otherVolunteer)).toBe(0);
      expect(Number((await db.getRepository(ServiceRequest).findOneByOrFail({ id: booking.id })).creditRemaining)).toBe(1);
    });
    it('returns the reservation on cancellation without issuing a second return on retry', async () => {
      const booking = await requests.createRequest(orgA, volunteer, dto());
      const context = await authorization.evaluateOrganizationAccess(volunteer, orgA);
      await requests.cancelRequest(orgA, booking.id, volunteer, context, { reasonCode: 'PLANS_CHANGED', notes: 'Test booking cancelled' });
      await expect(requests.cancelRequest(orgA, booking.id, volunteer, context, { reasonCode: 'PLANS_CHANGED', notes: 'Test booking cancelled' })).rejects.toThrow('already cancelled');
      expect(await balance()).toBe(2);
      expect(await db.query("SELECT id FROM time_credit_ledger WHERE tx_type='REQUEST_RESERVE_RELEASED'")).toHaveLength(1);
    });
    it('returns reserved credits when an unmatched request expires', async () => {
      const booking = await requests.createRequest(orgA, volunteer, dto());
      await service.expireUnfilledRequest(booking.id, new Date(Date.now() + 24 * 60 * 60_000));
      expect(await balance()).toBe(2);
      expect((await db.getRepository(ServiceRequest).findOneByOrFail({ id: booking.id })).status).toBe(ServiceRequestStatus.EXPIRED_UNMATCHED);
    });
    it('does not allow optional funding to charge an already credit-backed request again', async () => {
      const booking = await requests.createRequest(orgA, volunteer, dto());
      await expect(new CreditControlsService(db, audit).spend(orgA, volunteer, booking.id, { amount: 1, reason: 'Do not pay twice', idempotencyKey: randomUUID() })).rejects.toThrow('already funded');
    });
    it('refuses a schema rollback after credit-backed bookings exist', async () => {
      await requests.createRequest(orgA, volunteer, dto());
      const runner = db.createQueryRunner();
      try { await expect(new VolunteerCreditRequests1729118400041().down(runner)).rejects.toThrow('roll forward'); }
      finally { await runner.release(); }
    });
    it('keeps recipient assistance free while retaining its eligibility requirement', async () => {
      const [{ user_id: recipient }] = await db.query('SELECT user_id FROM organization_memberships WHERE id=$1', [beneficiaryA]);
      await db.query("INSERT INTO membership_role_grants(membership_id,role,granted_by) VALUES($1,'BENEFICIARY',$2)", [beneficiaryA, coordinator]);
      const { acceptedCreditLimit: _unused, ...body } = dto();
      await expect(requests.createRequest(orgA, recipient, body)).rejects.toThrow('eligibility');
      await db.query(`INSERT INTO beneficiary_eligibilities(organization_id,membership_id,review_due_at,approved_by_user_id,monthly_request_quota)
        VALUES($1,$2,now()+interval '1 year',$3,20)`, [orgA, beneficiaryA, coordinator]);
      const free = await requests.createRequest(orgA, recipient, body);
      expect(free.creditPayerUserId).toBeNull();
      expect(Number(free.creditLimit)).toBe(0);
      expect(await db.query('SELECT id FROM time_credit_ledger')).toHaveLength(0);
    });
  });

  describe('Nearby request discovery', () => {
    let feed: NearbyRequestsService;
    const photos = {readVersion: jest.fn(async()=>Buffer.from('shared-avatar'))};
    beforeEach(()=>{ feed=new NearbyRequestsService(db,authorization,photos as any,service); });
    async function shared(org=orgA,ward='1') {
      const requestId=await request(undefined,org);
      await db.query(`UPDATE service_requests SET status='MATCHING_ACTIVE',scheduled_start_time=now()+interval '2 hours',
        location_ward_number=$2,location_lat=10.9982,location_lng=75.9921,share_nearby_pin=true,
        beneficiary_notes='PRIVATE MEDICAL NOTE',location_address_text='PRIVATE HOME ADDRESS' WHERE id=$1`,[requestId,ward]);
      return requestId;
    }
    it('returns opted-in local open requests with visibility-safe member data and credit estimates',async()=>{
      const req=await shared();await shared(orgB);
      await db.query('UPDATE users SET full_name=$2 WHERE id=(SELECT user_id FROM organization_memberships WHERE id=$1)',[beneficiaryA,'PRIVATE LEGAL NAME']);
      const offerId=await offer(req);
      let result=await feed.list(orgA,volunteer,{});
      expect(result.items).toHaveLength(1);
      expect(result.items[0]).toMatchObject({memberName:null,ward:'1',durationMinutes:60,estimatedCredits:1,assignment:{id:offerId,status:'OFFERED'}});
      expect(JSON.stringify(result)).not.toMatch(/PRIVATE|phone|locationLat|locationLng|beneficiaryMembershipId/);
      expect(result.items[0].id).toMatch(/^[a-f0-9]{24}$/);expect(result.items[0].ownRequestId).toBeNull();
      await db.query('INSERT INTO community_visibility(organization_id,membership_id,display_name) VALUES($1,$2,$3)',[orgA,beneficiaryA,'Meera']);
      result=await feed.list(orgA,otherVolunteer,{});expect(result.items[0].memberName).toBe('Meera');expect(result.items[0].assignment).toBeNull();
      const [{user_id:recipient}]=await db.query('SELECT user_id FROM organization_memberships WHERE id=$1',[beneficiaryA]);
      expect((await feed.list(orgA,recipient,{})).canBrowse).toBe(false);
      await expect(feed.list(orgB,otherVolunteer,{})).rejects.toThrow();
    });
    it('omits filled, closed, expired and unshared requests',async()=>{
      const req=await shared();const assignment=await offer(req);
      await db.query("UPDATE volunteer_assignments SET status='ACCEPTED',accepted_at=now() WHERE id=$1",[assignment]);
      expect((await feed.list(orgA,otherVolunteer,{})).items).toEqual([]);
      await db.query("UPDATE volunteer_assignments SET status='DECLINED' WHERE id=$1",[assignment]);
      expect((await feed.list(orgA,otherVolunteer,{})).items).toHaveLength(1);
      for(const update of ["share_nearby_pin=false","share_nearby_pin=true,status='CANCELLED'","status='MATCHING_ACTIVE',scheduled_start_time=now()-interval '2 hours'"]){
        await db.query('UPDATE service_requests SET '+update+' WHERE id=$1',[req]);
        expect((await feed.list(orgA,otherVolunteer,{})).items).toEqual([]);
      }
    });
    it('filters and paginates without exposing another volunteer’s assignments',async()=>{
      for(let i=0;i<22;i++)await shared(orgA,i===21?'2':'1');
      const first=await feed.list(orgA,volunteer,{}),second=await feed.list(orgA,volunteer,{offset:20});
      expect(first.items).toHaveLength(20);expect(first.hasMore).toBe(true);expect(second.items).toHaveLength(2);
      expect(new Set([...first.items,...second.items].map(i=>i.id)).size).toBe(22);
      expect((await feed.list(orgA,volunteer,{ward:'2'})).items).toHaveLength(1);
      expect((await feed.list(orgA,volunteer,{q:'does not exist'})).items).toEqual([]);
      expect((await feed.list(orgA,volunteer,{category:randomUUID()})).items).toEqual([]);
    });
    it('keeps private request photos limited to owners, staff and current authorized assignments',async()=>{
      jest.spyOn(Date,'now').mockReturnValue(new Date().getTime());
      const req=await shared();
      await db.query('INSERT INTO service_request_photos(request_id,jpeg,sha256) VALUES($1,$2,$3)',[req,Buffer.from('private-jpeg'),'a'.repeat(64)]);
      expect(await requests.requestPhoto(orgA,req,coordinator)).toEqual(Buffer.from('private-jpeg'));
      await expect(requests.requestPhoto(orgA,req,volunteer)).rejects.toThrow();
      const assignment=await offer(req);
      expect(await requests.requestPhoto(orgA,req,volunteer)).toEqual(Buffer.from('private-jpeg'));
      await db.query("UPDATE volunteer_assignments SET offer_expires_at=now()-interval '1 minute' WHERE id=$1",[assignment]);
      await expect(requests.requestPhoto(orgA,req,volunteer)).rejects.toThrow();
      await expect(requests.requestPhoto(orgB,req,volunteer)).rejects.toThrow();
    });
    it('rechecks photo consent, blocking and request visibility for every image read',async()=>{
      const req=await shared();const photoId=randomUUID();
      await db.query('UPDATE users SET profile_photo_id=$2 WHERE id=(SELECT user_id FROM organization_memberships WHERE id=$1)',[beneficiaryA,photoId]);
      await db.query('INSERT INTO community_visibility(organization_id,membership_id,shared_photo_id) VALUES($1,$2,$3)',[orgA,beneficiaryA,photoId]);
      await db.query("INSERT INTO service_request_photos(request_id,jpeg,sha256) VALUES($1,$2,$3)",[req,Buffer.from('normalized-jpeg'),'a'.repeat(64)]);
      const token=(await feed.list(orgA,volunteer,{})).items[0].id;
      expect(await feed.image(orgA,volunteer,token,'request')).toEqual(Buffer.from('normalized-jpeg'));
      expect(await feed.image(orgA,volunteer,token,'member')).toEqual(Buffer.from('shared-avatar'));
      await db.query('UPDATE community_visibility SET shared_photo_id=NULL');
      await expect(feed.image(orgA,volunteer,token,'member')).rejects.toThrow('private');
      await db.query('INSERT INTO community_member_blocks(organization_id,blocker_id,blocked_id) VALUES($1,$2,$3)',[orgA,beneficiaryA,memberA]);
      expect((await feed.list(orgA,volunteer,{})).items).toEqual([]);
      await expect(feed.image(orgA,volunteer,token,'request')).rejects.toThrow('unavailable');
      await expect(feed.image(orgB,volunteer,token,'request')).rejects.toThrow('unavailable');
      await db.query('DELETE FROM community_member_blocks');await db.query('UPDATE service_requests SET share_nearby_pin=false WHERE id=$1',[req]);
      await expect(feed.image(orgA,volunteer,token,'request')).rejects.toThrow('unavailable');
    });
  });

  describe('Nearby privacy and expiring availability', () => {
    let nearby: NearbyService, areaA: string, areaB: string, session: string;
    beforeEach(async () => {
      nearby = new NearbyService(db, authorization, audit);
      areaA = await id(
        `INSERT INTO operational_zones(organization_id,code,name,ward_numbers,center_lat,center_lng,nearby_visible)
        VALUES($1,'AREA_A','Town area','["1"]',10.9982456,75.9921456,true) RETURNING id`,
        [orgA],
      );
      areaB = await id(
        `INSERT INTO operational_zones(organization_id,code,name,ward_numbers,nearby_visible)
        VALUES($1,'AREA_B','Other community','["1"]',true) RETURNING id`,
        [orgB],
      );
      session = await id(
        `INSERT INTO authentication_sessions(user_id,refresh_token_hash,expires_at)
        VALUES($1,'nearby-session',now()+interval '1 day') RETURNING id`,
        [volunteer],
      );
    });
    const optIn = (areaId: string, minutes = 60) => ({ areaId, minutes, consent: true });
    it('returns only published coarse areas and never recipient or precise request data', async () => {
      const req = await request();
      await db.query(
        `UPDATE service_requests SET scheduled_start_time=now()+interval '30 minutes',location_ward_number='1',location_lat=10.9912345,location_lng=75.9912345,beneficiary_notes='PRIVATE MEDICAL NOTES' WHERE id=$1`,
        [req],
      );
      await id(
        `INSERT INTO operational_zones(organization_id,code,name,ward_numbers) VALUES($1,'HIDDEN','Private area','["1"]') RETURNING id`,
        [orgA],
      );
      const result = await nearby.snapshot(orgA, volunteer);
      expect(result.areas).toHaveLength(1);
      expect(result.areas[0]).toMatchObject({
        id: areaA,
        latitude: 11,
        longitude: 75.99,
        requests: '1-4',
        volunteers: '0',
      });
      const json = JSON.stringify(result);
      for (const privateValue of [
        'PRIVATE MEDICAL NOTES',
        req,
        beneficiaryA,
        '10.9912345',
        '75.9912345',
        areaB,
        'phone',
        'address',
        'userId',
        'membershipId',
      ])
        expect(json).not.toContain(privateValue);
      expect(result.requestPins).toEqual([]);
    });
    it('shows only consented approximate pins to approved local volunteers until filled', async () => {
      const req = await request();
      await db.query(
        `UPDATE service_requests SET scheduled_start_time=now()+interval '30 minutes',
          location_ward_number='1',location_lat=10.9912345,location_lng=75.9912345,
          share_nearby_pin=true WHERE id=$1`,
        [req],
      );
      const pins = (await nearby.snapshot(orgA, volunteer)).requestPins;
      expect(pins).toHaveLength(1);
      expect(pins[0]).toMatchObject({ latitude: 10.99, longitude: 75.99, ward: '1' });
      expect(JSON.stringify(pins)).not.toContain(req);
      const recipient = await id('SELECT user_id AS id FROM organization_memberships WHERE id=$1', [
        beneficiaryA,
      ]);
      expect((await nearby.snapshot(orgA, recipient)).requestPins).toEqual([]);
      await db.query(`UPDATE service_requests SET status='FULLY_MATCHED' WHERE id=$1`, [req]);
      expect((await nearby.snapshot(orgA, volunteer)).requestPins).toEqual([]);
    });
    it('keeps opt-in membership-scoped, expires on the server, and stops idempotently', async () => {
      await nearby.available(orgA, volunteer, session, optIn(areaA, 15));
      await nearby.available(orgA, volunteer, session, optIn(areaA, 30));
      expect((await db.query('SELECT * FROM nearby_availability')).length).toBe(1);
      expect((await nearby.snapshot(orgA, otherVolunteer)).areas[0]!.volunteers).toBe('1-4');
      await db.query(
        `UPDATE nearby_availability SET updated_at=now()-interval '1 hour',expires_at=now()-interval '1 second'`,
      );
      await db.query(
        `UPDATE organization_memberships SET updated_at=now()-interval '2 hours' WHERE id=$1`,
        [memberA],
      );
      await db.query(
        `UPDATE membership_role_grants SET granted_at=now()-interval '2 hours' WHERE membership_id=$1`,
        [memberA],
      );
      await db.query(
        `UPDATE operational_zones SET updated_at=now()-interval '2 hours' WHERE id=$1`,
        [areaA],
      );
      expect((await nearby.snapshot(orgA, volunteer)).availability).toBeNull();
      expect((await nearby.snapshot(orgA, otherVolunteer)).areas[0]!.volunteers).toBe('0');
      await nearby.purgeExpired();
      expect(await db.query('SELECT * FROM nearby_availability')).toHaveLength(0);
      await nearby.stop(orgA, volunteer);
      await nearby.stop(orgA, volunteer);
      expect(await db.query('SELECT * FROM nearby_availability')).toHaveLength(0);
    });
    it('refuses cross-community areas and memberships, absent consent, and non-volunteers', async () => {
      await expect(nearby.available(orgA, volunteer, session, optIn(areaB))).rejects.toThrow();
      await expect(nearby.snapshot(orgB, otherVolunteer)).rejects.toThrow();
      await expect(
        nearby.available(orgA, volunteer, session, { ...optIn(areaA), consent: false }),
      ).rejects.toThrow();
      await expect(nearby.available(orgA, volunteer, session, optIn(areaA, 999))).rejects.toThrow();
      await expect(nearby.available(orgA, volunteer, undefined, optIn(areaA))).rejects.toThrow();
      await db.query(`UPDATE membership_role_grants SET status='REVOKED' WHERE membership_id=$1`, [
        memberA,
      ]);
      await expect(nearby.available(orgA, volunteer, session, optIn(areaA))).rejects.toThrow();
    });
    it('withdraws availability on logout, role loss and suspended membership', async () => {
      await nearby.available(orgA, volunteer, session, optIn(areaA));
      await db.query('UPDATE authentication_sessions SET revoked_at=now() WHERE id=$1', [session]);
      expect((await nearby.snapshot(orgA, otherVolunteer)).areas[0]!.volunteers).toBe('0');
      await db.query('UPDATE authentication_sessions SET revoked_at=NULL WHERE id=$1', [session]);
      await db.query(`UPDATE membership_role_grants SET status='REVOKED' WHERE membership_id=$1`, [
        memberA,
      ]);
      expect((await nearby.snapshot(orgA, otherVolunteer)).areas[0]!.volunteers).toBe('0');
      await db.query(`UPDATE organization_memberships SET status='SUSPENDED' WHERE id=$1`, [
        memberA,
      ]);
      await expect(nearby.snapshot(orgA, volunteer)).rejects.toThrow();
    });
    it('requires coordinator publication, and hiding an area withdraws its availability', async () => {
      await expect(nearby.publish(orgA, volunteer, areaA, false)).rejects.toThrow();
      await nearby.available(orgA, volunteer, session, optIn(areaA));
      await nearby.publish(orgA, coordinator, areaA, false);
      expect((await nearby.snapshot(orgA, otherVolunteer)).areas).toHaveLength(0);
      expect(await db.query('SELECT * FROM nearby_availability')).toHaveLength(0);
      await expect(nearby.available(orgA, volunteer, session, optIn(areaA))).rejects.toThrow();
    });
    it('excludes globally restricted volunteers and inactive recipient needs', async () => {
      await nearby.available(orgA, volunteer, session, optIn(areaA));
      await db.query(
        `INSERT INTO global_account_restrictions(user_id,restriction_type,reason_code,authorized_by)
        VALUES($1,'TEMPORARY_SUSPENSION','NEARBY_QA',$2)`,
        [volunteer, coordinator],
      );
      expect((await nearby.snapshot(orgA, otherVolunteer)).areas[0]!.volunteers).toBe('0');
      await expect(nearby.snapshot(orgA, volunteer)).rejects.toThrow();
      const req = await request();
      await db.query(
        `UPDATE service_requests SET scheduled_start_time=now()+interval '30 minutes',location_ward_number='1' WHERE id=$1`,
        [req],
      );
      await db.query(
        `UPDATE users SET status='SUSPENDED' WHERE id=(SELECT user_id FROM organization_memberships WHERE id=$1)`,
        [beneficiaryA],
      );
      expect((await nearby.snapshot(orgA, otherVolunteer)).areas[0]!.requests).toBe('0');
    });
    it('invalidates consent after area geometry changes', async () => {
      await nearby.available(orgA, volunteer, session, optIn(areaA));
      await db.query(
        `UPDATE operational_zones SET center_lat=11.2,updated_at=clock_timestamp() WHERE id=$1`,
        [areaA],
      );
      expect((await nearby.snapshot(orgA, otherVolunteer)).areas[0]!.volunteers).toBe('0');
      expect((await nearby.snapshot(orgA, volunteer)).availability).toBeNull();
    });
    it('does not advertise volunteers with a conflicting visit', async () => {
      const req = await request();
      const assignment = await offer(req, memberA);
      await db.query(`UPDATE volunteer_assignments SET status='IN_PROGRESS' WHERE id=$1`, [
        assignment,
      ]);
      await expect(nearby.available(orgA, volunteer, session, optIn(areaA))).rejects.toThrow(
        'overlaps',
      );
    });
    it('rolls back presence if auditing fails', async () => {
      jest.spyOn(audit, 'logEvent').mockRejectedValueOnce(new Error('Audit failed'));
      await expect(nearby.available(orgA, volunteer, session, optIn(areaA))).rejects.toThrow(
        'Audit failed',
      );
      expect(await db.query('SELECT * FROM nearby_availability')).toHaveLength(0);
    });
  });

  beforeAll(async () => {
    await db.initialize();
    await db.runMigrations();
    audit = new AuditService(db.getRepository(AuditEvent));
    authorization = new AuthorizationService(
      db.getRepository(User),
      db.getRepository(Organization),
      db.getRepository(OrganizationMembership),
      db.getRepository(MembershipRoleGrant),
      db.getRepository(GlobalAccountRestriction),
    );
    loyalty = new LoyaltyService(db, audit, authorization);
    ledger = new TimeLedgerService(
      db.getRepository(UniversalTimeWallet),
      db.getRepository(TimeCreditLedgerEntry),
      audit,
    );
    donations = new DonationsService(
      db.getRepository(CreditDonation),
      db.getRepository(CommunityCreditPool),
      audit,
      new NotificationsService(db.getRepository(PushDevice), db, new PushSender(new ConfigService())),
    );
    service = new MatchingService(
      db.getRepository(VolunteerSkill),
      db.getRepository(VolunteerAvailability),
      db.getRepository(VolunteerAssignment),
      db.getRepository(OperationalZone),
      db.getRepository(VolunteerZoneAssignment),
      db.getRepository(MatchingRound),
      db.getRepository(ServiceRequest),
      db.getRepository(OrganizationMembership),
      db.getRepository(GlobalAccountRestriction),
      new DeterministicCandidateRankingStrategy(),
      new MatchingConfigService(new ConfigService()),
      db,
      audit,
      authorization,
      new NotificationsService(
        db.getRepository(PushDevice),
        db,
        new PushSender(new ConfigService()),
      ),
    );
    requests = new RequestsService(
      db.getRepository(ServiceRequest),
      db.getRepository(RequestCancellation),
      db.getRepository(RequestRescheduleHistory),
      db.getRepository(OrganizationServiceCatalog),
      db.getRepository(OrganizationMembership),
      db.getRepository(Organization),
      db.getRepository(VolunteerAssignment),
      new BeneficiariesService(
        db.getRepository(BeneficiaryEligibility),
        db.getRepository(CaregiverAuthorization),
        db.getRepository(OrganizationMembership),
        db.getRepository(ServiceRequest),
        audit,
        authorization,
        db.getRepository(MembershipDocument),
      ),
      service,
      audit,
      authorization,
      ledger,
      new NotificationsService(
        db.getRepository(PushDevice),
        db,
        new PushSender(new ConfigService()),
      ),
      loyalty,
    );
  });

  afterAll(async () => {
    if (db.isInitialized) await db.destroy();
  });

  beforeEach(async () => {
    jest.restoreAllMocks();
    // Visits here are fixed in January 2030, and bookings are limited to 90 days ahead.
    jest.spyOn(Date, 'now').mockReturnValue(new Date('2029-12-15T10:00:00Z').getTime());
    await db.query(
      'TRUNCATE otp_challenges, audit_events, users, organizations, service_categories CASCADE',
    );
    sequence = 0;
    orgA = await id(
      "INSERT INTO organizations(code,name,district) VALUES('A','Organization A','Test') RETURNING id",
    );
    orgB = await id(
      "INSERT INTO organizations(code,name,district) VALUES('B','Organization B','Test') RETURNING id",
    );
    volunteer = await id("INSERT INTO users(phone_e164) VALUES('+919000000001') RETURNING id");
    otherVolunteer = await id("INSERT INTO users(phone_e164) VALUES('+919000000002') RETURNING id");
    coordinator = await id("INSERT INTO users(phone_e164) VALUES('+919000000003') RETURNING id");
    const beneficiary = await id(
      "INSERT INTO users(phone_e164) VALUES('+919000000004') RETURNING id",
    );
    const member = (org: string, user: string) =>
      id(
        "INSERT INTO organization_memberships(organization_id,user_id,status) VALUES($1,$2,'APPROVED') RETURNING id",
        [org, user],
      );
    memberA = await member(orgA, volunteer);
    memberB = await member(orgB, volunteer);
    otherMember = await member(orgA, otherVolunteer);
    beneficiaryA = await member(orgA, beneficiary);
    beneficiaryB = await member(orgB, beneficiary);
    const coordinatorMember = await member(orgA, coordinator);
    await db.query(
      "INSERT INTO membership_role_grants(membership_id,role,granted_by) VALUES($1,'COORDINATOR',$2)",
      [coordinatorMember, coordinator],
    );
    for (const membership of [memberA, memberB, otherMember]) {
      await db.query(
        "INSERT INTO membership_role_grants(membership_id,role,granted_by) VALUES($1,'VOLUNTEER',$2)",
        [membership, coordinator],
      );
    }
    const category = await id(
      "INSERT INTO service_categories(code,name_en,name_ml) VALUES('TEST','Test','Test') RETURNING id",
    );
    const global = await id(
      "INSERT INTO global_service_definitions(category_id,code,name_en,name_ml) VALUES($1,'TEST','Test','Test') RETURNING id",
      [category],
    );
    catalogueA = await id(
      'INSERT INTO organization_service_catalog(organization_id,global_service_id) VALUES($1,$2) RETURNING id',
      [orgA, global],
    );
    catalogueB = await id(
      'INSERT INTO organization_service_catalog(organization_id,global_service_id) VALUES($1,$2) RETURNING id',
      [orgB, global],
    );
  });

  async function request(start = '2030-01-01T10:00:00Z', org = orgA, preferred = 1) {
    return id(
      `INSERT INTO service_requests(organization_id,request_number,beneficiary_membership_id,
      service_catalog_id,created_by_user_id,scheduled_start_time,expected_duration_minutes,
      preferred_volunteers,location_address_text,location_ward_number,location_postal_code)
      VALUES($1,$2,$3,$4,$5,$6,60,$7,'Test community centre','1','676503') RETURNING id`,
      [
        org,
        `REQ-${++sequence}`,
        org === orgA ? beneficiaryA : beneficiaryB,
        org === orgA ? catalogueA : catalogueB,
        coordinator,
        start,
        preferred,
      ],
    );
  }

  async function offer(requestId: string, member = memberA, org = orgA) {
    const round = await id(
      `INSERT INTO matching_rounds(organization_id,service_request_id,expires_at)
      VALUES($1,$2,NOW()+interval '1 hour') RETURNING id`,
      [org, requestId],
    );
    return id(
      `INSERT INTO volunteer_assignments(organization_id,service_request_id,volunteer_membership_id,
      matching_round_id,offer_expires_at) VALUES($1,$2,$3,$4,NOW()+interval '1 hour') RETURNING id`,
      [org, requestId, member, round],
    );
  }

  describe('atomic request creation and retries', () => {
    const create = (key = randomUUID(), hour = 10) =>
      requests.createRequest(orgA, coordinator, {
        creationChannel: 'COORDINATOR_ON_BEHALF',
        beneficiaryMembershipId: beneficiaryA,
        serviceCatalogId: catalogueA,
        urgency: 'SCHEDULED',
        scheduledStartTime: `2030-01-02T${hour}:00:00.000Z`,
        locationAddressText: 'Test community centre',
        locationWardNumber: '1',
        locationPostalCode: '676503',
        idempotencyKey: key,
      } as any);
    beforeEach(async () => {
      await db.query(
        `INSERT INTO beneficiary_eligibilities(organization_id,membership_id,review_due_at,
        approved_by_user_id,monthly_request_quota) VALUES($1,$2,NOW()+interval '1 year',$3,20)`,
        [orgA, beneficiaryA, coordinator],
      );
    });
    const withPhoto=(key: string,buffer: Buffer)=>requests.createRequest(orgA,coordinator,{
      creationChannel:CreationChannel.COORDINATOR_ON_BEHALF,beneficiaryMembershipId:beneficiaryA,
      serviceCatalogId:catalogueA,urgency:UrgencyType.SCHEDULED,scheduledStartTime:'2030-01-02T10:00:00Z',
      locationAddressText:'Test community centre',locationWardNumber:'1',locationPostalCode:'676503',idempotencyKey:key,
    },undefined,{buffer});
    it('saves one normalized request photo across retries and rejects a different retry photo',async()=>{
      const image=await sharp({create:{width:24,height:24,channels:3,background:'#5566aa'}}).png().toBuffer();
      const key=randomUUID(),one=await withPhoto(key,image),two=await withPhoto(key,image);
      expect(one.id).toBe(two.id);const stored=await db.query('SELECT jpeg FROM service_request_photos');expect(stored).toHaveLength(1);
      expect((await sharp(stored[0].jpeg).metadata()).format).toBe('jpeg');
      const other=await sharp({create:{width:24,height:24,channels:3,background:'#ffaa00'}}).png().toBuffer();
      await expect(withPhoto(key,other)).rejects.toThrow('different photo');
      expect(await db.query('SELECT request_id FROM service_request_photos')).toHaveLength(1);
    });
    it('rolls back photos and bookings together when matching fails',async()=>{
      const image=await sharp({create:{width:24,height:24,channels:3,background:'#5566aa'}}).png().toBuffer();
      jest.spyOn(service,'findCandidatesAndDispatchOffers').mockRejectedValueOnce(new Error('matching unavailable'));
      await expect(withPhoto(randomUUID(),image)).rejects.toThrow('matching unavailable');
      expect(await db.query('SELECT request_id FROM service_request_photos')).toHaveLength(0);
      expect(await db.getRepository(ServiceRequest).count()).toBe(0);
    });
    it('fits request numbers even when the organization code has its allowed maximum length', async () => {
      await db.query('UPDATE organizations SET code=$2 WHERE id=$1', [orgA, 'A'.repeat(50)]);
      const booking = await create();
      expect(booking.requestNumber.length).toBeLessThanOrEqual(50);
    });
    it('does not collide when Math.random repeats across two bookings', async () => {
      jest.spyOn(Math, 'random').mockReturnValue(0.5);
      const first = await create(randomUUID(), 13);
      const second = await create(randomUUID(), 14);
      expect(first.requestNumber).not.toBe(second.requestNumber);
    });
    it('rejects an already-past scheduled request without saving a booking', async () => {
      await expect(
        requests.createRequest(orgA, coordinator, {
          creationChannel: 'COORDINATOR_ON_BEHALF',
          beneficiaryMembershipId: beneficiaryA,
          serviceCatalogId: catalogueA,
          urgency: 'SCHEDULED',
          scheduledStartTime: '2020-01-01T10:00:00.000Z',
          locationAddressText: 'Test community centre',
          locationWardNumber: '1',
          locationPostalCode: '676503',
        } as any),
      ).rejects.toThrow('not in the past');
      expect(await db.getRepository(ServiceRequest).count()).toBe(0);
    });
    it('rolls back a booking when initial matching fails', async () => {
      jest
        .spyOn(service, 'findCandidatesAndDispatchOffers')
        .mockRejectedValueOnce(new Error('matching unavailable'));
      await expect(create()).rejects.toThrow('matching unavailable');
      expect(await db.getRepository(ServiceRequest).count()).toBe(0);
    });
    it('rolls back the booking and matching when creation audit fails', async () => {
      const log = audit.logEvent.bind(audit);
      jest.spyOn(audit, 'logEvent').mockImplementation(async (event, manager) => {
        if (event.eventType === 'SERVICE_REQUEST_CREATED') throw new Error('audit unavailable');
        return log(event, manager);
      });
      await expect(create()).rejects.toThrow('audit unavailable');
      expect(await db.getRepository(ServiceRequest).count()).toBe(0);
      expect(await db.getRepository(MatchingRound).count()).toBe(0);
      expect(await db.getRepository(VolunteerAssignment).count()).toBe(0);
    });
    it('replays concurrent retries as one booking instead of returning database errors', async () => {
      const key = randomUUID();
      const outcomes = await Promise.allSettled(Array.from({ length: 12 }, () => create(key)));
      expect(outcomes.filter((r) => r.status === 'fulfilled')).toHaveLength(12);
      const results = outcomes.map((r) => (r as PromiseFulfilledResult<ServiceRequest>).value);
      expect(new Set(results.map((r) => r.id)).size).toBe(1);
      expect(await db.getRepository(ServiceRequest).count()).toBe(1);
    });
    it('serializes the final monthly quota slot across concurrent requests', async () => {
      await db.query('UPDATE beneficiary_eligibilities SET monthly_request_quota=1');
      const results = await Promise.allSettled([
        create(randomUUID(), 11),
        create(randomUUID(), 12),
      ]);
      expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
      expect(await db.getRepository(ServiceRequest).count()).toBe(1);
      const rejection = results.find((r) => r.status === 'rejected') as PromiseRejectedResult;
      expect(rejection.reason).toBeInstanceOf(ForbiddenException);
    });
  });

  describe('OTP concurrency and expiry', () => {
    const phone = '+919000000001';
    beforeEach(() => jest.restoreAllMocks());
    function authentication() {
      const sms = { sendOtp: jest.fn().mockResolvedValue(true) };
      return {
        sms,
        auth: new AuthService(
          db.getRepository(OtpChallenge),
          db.getRepository(AuthenticationSession),
          db.getRepository(User),
          db.getRepository(Organization),
          db.getRepository(OrganizationMembership),
          db,
          new JwtService({ secret: 'disposable-integration-test-secret' }),
          new ConfigService({ NODE_ENV: 'test', AUTH_ALLOW_MOCK_OTP: 'true' }),
          audit,
          sms as unknown as SmsService,
        ),
      };
    }
    async function challenge(code: string, ageSeconds: number, expiresSeconds = 600) {
      return db.getRepository(OtpChallenge).save({
        phoneHash: sha256(phone),
        codeHash: sha256(code),
        attemptCount: 0,
        maxAttempts: 3,
        createdAt: new Date(Date.now() - ageSeconds * 1000),
        expiresAt: new Date(Date.now() + expiresSeconds * 1000),
      });
    }
    it('reuses the verified phone account, wallet and approved memberships', async () => {
      const { auth } = authentication();
      const before = await db.getRepository(User).count();
      const session = await auth.signInVerifiedPhone(phone, {});
      expect(session.user.id).toBe(volunteer);
      expect(await db.getRepository(User).count()).toBe(before);
      const profile = await auth.getMe(volunteer);
      expect(
        profile.memberships.some(
          (m) => m.organizationId === orgA && m.roles.includes(UserRole.VOLUNTEER),
        ),
      ).toBe(true);
      expect(session.isSuperAdmin).toBe(false);
    });
    it('serializes concurrent first-time Firebase phone provisioning into one account and wallet', async () => {
      const { auth } = authentication();
      const freshPhone = '+919000000099';
      const sessions = await Promise.all(
        Array.from({ length: 4 }, () => auth.signInVerifiedPhone(freshPhone, {})),
      );
      expect(new Set(sessions.map((s) => s.user.id)).size).toBe(1);
      expect(await db.getRepository(User).countBy({ phoneE164: freshPhone })).toBe(1);
      expect(
        await db.getRepository(UniversalTimeWallet).countBy({ userId: sessions[0]!.user.id }),
      ).toBe(1);
      expect(sessions.every((s) => s.roles.length === 0 && !s.isSuperAdmin)).toBe(true);
    });
    it('gives a suspended account a limited session and no roles, however the phone was verified', async () => {
      const { auth } = authentication();
      await db.query("UPDATE users SET status='SUSPENDED' WHERE id=$1", [volunteer]);
      const session = await auth.signInVerifiedPhone(phone, {});
      expect(session.accountRestricted).toBe(true);
      expect(session.roles).toEqual([]);
    });

    it('does not let a verified phone into a closed account', async () => {
      const { auth } = authentication();
      await db.query("UPDATE users SET status='DECEASED_CLOSED' WHERE id=$1", [volunteer]);
      await expect(auth.signInVerifiedPhone(phone, {})).rejects.toThrow('closed');
      expect(await db.getRepository(AuthenticationSession).count()).toBe(0);
    });

    it('serializes simultaneous issuance before a challenge row exists', async () => {
      const { auth, sms } = authentication();
      const results = await Promise.allSettled(
        Array.from({ length: 6 }, () => auth.requestOtp({ phone })),
      );
      expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
      expect(await db.getRepository(OtpChallenge).count()).toBe(1);
      expect(sms.sendOtp).toHaveBeenCalledTimes(1);
      for (const result of results) {
        if (result.status === 'rejected') expect(result.reason.getStatus()).toBe(429);
      }
    });
    it('allows only one session from simultaneous verification and retains the cooldown', async () => {
      const { auth } = authentication();
      const issued = await auth.requestOtp({ phone });
      const results = await Promise.allSettled(
        Array.from({ length: 6 }, () => auth.verifyOtp({ phone, code: issued.devOtp! })),
      );
      expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
      expect(await db.getRepository(AuthenticationSession).count()).toBe(1);
      const used = await db
        .getRepository(OtpChallenge)
        .findOneByOrFail({ phoneHash: sha256(phone) });
      expect(used.consumedAt).not.toBeNull();
      expect(used.attemptCount).toBe(1);
      await expect(auth.requestOtp({ phone })).rejects.toMatchObject({ status: 429 });
    });
    it('persists every failed attempt without exceeding the shared attempt budget', async () => {
      const { auth } = authentication();
      const issued = await auth.requestOtp({ phone });
      const results = await Promise.allSettled(
        Array.from({ length: 8 }, () => auth.verifyOtp({ phone, code: '000000' })),
      );
      expect(results.every((r) => r.status === 'rejected')).toBe(true);
      const used = await db
        .getRepository(OtpChallenge)
        .findOneByOrFail({ phoneHash: sha256(phone) });
      expect(used.attemptCount).toBe(3);
      expect(used.consumedAt).toBeNull();
      await expect(auth.verifyOtp({ phone, code: issued.devOtp! })).rejects.toThrow(
        'Maximum verification attempts',
      );
      expect(await db.getRepository(AuthenticationSession).count()).toBe(0);
    });
    it('does not revive an earlier code after the newest challenge was consumed', async () => {
      const { auth } = authentication();
      const older = await challenge('111111', 120);
      await challenge('222222', 0);
      await auth.verifyOtp({ phone, code: '222222' });
      await expect(auth.verifyOtp({ phone, code: '111111' })).rejects.toThrow(
        'No active verification challenge',
      );
      const unchanged = await db.getRepository(OtpChallenge).findOneByOrFail({ id: older.id });
      expect(unchanged.consumedAt).toBeNull();
      expect(unchanged.attemptCount).toBe(0);
      expect(await db.getRepository(AuthenticationSession).count()).toBe(1);
    });
    it('does not fall back to an earlier code when the latest challenge expired', async () => {
      const { auth } = authentication();
      await challenge('111111', 120);
      await challenge('222222', 0, -1);
      await expect(auth.verifyOtp({ phone, code: '111111' })).rejects.toThrow(
        'No active verification challenge',
      );
      expect(await db.getRepository(AuthenticationSession).count()).toBe(0);
    });
  });

  it('staff matching snapshot is tenant-scoped and excludes non-staff', async () => {
    const req = await request();
    await offer(req);
    const snapshot = await service.getRequestMatching(orgA, req, coordinator);
    expect(snapshot.pendingCount).toBe(1);
    expect(snapshot.acceptedCount).toBe(0);
    expect(snapshot.request.serviceName).toBe('Test');
    expect(snapshot.assignments).toHaveLength(1);
    await expect(service.getRequestMatching(orgA, req, volunteer)).rejects.toThrow(
      ForbiddenException,
    );
    const foreign = await request('2030-01-01T10:00:00Z', orgB);
    await expect(service.getRequestMatching(orgA, foreign, coordinator)).rejects.toThrow(
      'not found',
    );
  });

  it('dispatch search checks all verified skills and dispatch rechecks them', async () => {
    const req = await request();
    await db.query(
      'UPDATE global_service_definitions SET requires_skills=true, required_skill_codes=\'["FIRST_AID","DRIVING"]\'::jsonb',
    );
    let candidates = await service.listDispatchVolunteers(orgA, req, coordinator, {
      page: 1,
      limit: 10,
    });
    expect(candidates.total).toBe(0);
    await db.query(
      "INSERT INTO volunteer_skills(organization_id,membership_id,skill_code,status) VALUES($1,$2,'FIRST_AID','VERIFIED'),($1,$2,'DRIVING','VERIFIED')",
      [orgA, memberA],
    );
    candidates = await service.listDispatchVolunteers(orgA, req, coordinator, {
      page: 1,
      limit: 10,
      search: '9000000001',
    });
    expect(candidates.volunteers.map((v) => v.id)).toEqual([memberA]);
    await db.query("UPDATE volunteer_skills SET status='REJECTED' WHERE skill_code='DRIVING'");
    await expect(
      service.coordinatorDispatch(orgA, req, { volunteerMembershipId: memberA }, coordinator),
    ).rejects.toThrow('required verified skills');
    expect(await db.getRepository(VolunteerAssignment).count()).toBe(0);
  });

  it('rechecks changed central skill requirements before accepting an old offer', async () => {
    const req = await request();
    const pending = await offer(req);
    await db.query(
      'UPDATE global_service_definitions SET requires_skills=true, required_skill_codes=\'["FIRST_AID"]\'::jsonb',
    );
    await expect(service.acceptOffer(orgA, pending, memberA, {})).rejects.toThrow(
      'required verified skills',
    );
    expect(
      (await db.getRepository(VolunteerAssignment).findOneByOrFail({ id: pending })).status,
    ).toBe('OFFERED');
    await db.query(
      "INSERT INTO volunteer_skills(organization_id,membership_id,skill_code,status) VALUES($1,$2,'FIRST_AID','VERIFIED')",
      [orgA, memberA],
    );
    expect((await service.acceptOffer(orgA, pending, memberA, {})).status).toBe('ACCEPTED');
  });

  it('dispatch search excludes cross-organization overlapping commitments and respects pagination', async () => {
    const req = await request();
    const foreign = await request('2030-01-01T10:30:00Z', orgB);
    await offer(foreign, memberB, orgB);
    await db.query("UPDATE volunteer_assignments SET status='ACCEPTED'");
    const result = await service.listDispatchVolunteers(orgA, req, coordinator, {
      page: 1,
      limit: 1,
    });
    expect(result.total).toBe(1);
    expect(result.volunteers.map((v) => v.id)).toEqual([otherMember]);
    expect(
      (await service.listDispatchVolunteers(orgA, req, coordinator, { page: 2, limit: 1 }))
        .volunteers,
    ).toEqual([]);
  });

  // Hold a real row lock until both service transactions are observed waiting in
  // pg_stat_activity. The test proves overlapping execution rather than relying
  // on Promise scheduling or a sleep to happen to produce a race.
  async function race(
    actions: Array<() => Promise<unknown>>,
    lockTable = 'users',
    lockId = volunteer,
    ordered = false,
  ) {
    if (
      !['users', 'service_requests', 'universal_time_wallets', 'credit_reviews'].includes(lockTable)
    )
      throw new Error('Unexpected lock table');
    const blocker = db.createQueryRunner();
    await blocker.connect();
    await blocker.startTransaction();
    await blocker.query(`SELECT id FROM ${lockTable} WHERE id=$1 FOR UPDATE`, [lockId]);
    const start = (action: () => Promise<unknown>): Promise<PromiseSettledResult<unknown>> =>
      action().then(
        (value) => ({ status: 'fulfilled' as const, value }),
        (reason) => ({ status: 'rejected' as const, reason }),
      );
    const pending = actions.slice(0, ordered ? 1 : actions.length).map(start);
    let observed = false;
    let waitDetails: unknown[] = [];
    try {
      const deadline = Date.now() + 7000;
      while (Date.now() < deadline) {
        // Long TypeORM SELECTs can be truncated before their FOR UPDATE suffix
        // in pg_stat_activity. Inspect lock waits, not the reported SQL text.
        const [state] = await db.query(`SELECT count(*)::int AS waiting FROM pg_stat_activity
          WHERE datname=current_database() AND application_name='ktb_matching_concurrency'
          AND state='active' AND wait_event_type='Lock'`);
        if (ordered && pending.length === 1 && state.waiting >= 1) {
          pending.push(...actions.slice(1).map(start));
        }
        if (state.waiting >= actions.length) {
          observed = true;
          break;
        }
        waitDetails = await db.query(`SELECT wait_event_type, wait_event
          FROM pg_stat_activity WHERE datname=current_database()
          AND application_name='ktb_matching_concurrency' AND wait_event_type='Lock'`);
        await new Promise((resolve) => setTimeout(resolve, 15));
      }
    } finally {
      await blocker.commitTransaction();
      await blocker.release();
    }
    if (pending.length < actions.length) pending.push(...actions.slice(pending.length).map(start));
    const results = await Promise.all(pending);
    if (!observed) {
      throw new Error(
        `Did not observe both blocked transactions: ${results
          .map((result) =>
            result.status === 'fulfilled' ? 'fulfilled' : String(result.reason?.message),
          )
          .join('; ')}; ${JSON.stringify(waitDetails)}`,
      );
    }
    return results;
  }

  async function expectOneBooking(results: PromiseSettledResult<unknown>[]) {
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
    const rejected = results.filter(
      (result) => result.status === 'rejected',
    ) as PromiseRejectedResult[];
    expect(rejected).toHaveLength(1);
    expect(rejected[0]!.reason).toBeInstanceOf(ConflictException);
    const [count] = await db.query(
      "SELECT count(*)::int AS accepted FROM volunteer_assignments WHERE status='ACCEPTED'",
    );
    expect(count.accepted).toBe(1);
    expect(await db.getRepository(AuditEvent).count()).toBe(1);
  }

  it('allows only one of two overlapping offers for the same volunteer', async () => {
    const first = await offer(await request());
    const second = await offer(await request('2030-01-01T10:30:00Z'));
    await expectOneBooking(
      await race([
        () => service.acceptOffer(orgA, first, memberA, {}),
        () => service.acceptOffer(orgA, second, memberA, {}),
      ]),
    );
  });

  it('serializes the same human across two organization memberships', async () => {
    const first = await offer(await request());
    const second = await offer(await request('2030-01-01T10:15:00Z', orgB), memberB, orgB);
    await expectOneBooking(
      await race([
        () => service.acceptOffer(orgA, first, memberA, {}),
        () => service.acceptOffer(orgB, second, memberB, {}),
      ]),
    );
  });

  it('uses the same reservation lock for acceptance and coordinator dispatch', async () => {
    const first = await offer(await request());
    const second = await request('2030-01-01T10:30:00Z');
    await expectOneBooking(
      await race([
        () => service.acceptOffer(orgA, first, memberA, {}),
        () =>
          service.coordinatorDispatch(
            orgA,
            second,
            { volunteerMembershipId: memberA },
            coordinator,
          ),
      ]),
    );
  });

  it('allows only one of two overlapping coordinator dispatches', async () => {
    const first = await request();
    const second = await request('2030-01-01T10:30:00Z');
    await expectOneBooking(
      await race([
        () =>
          service.coordinatorDispatch(orgA, first, { volunteerMembershipId: memberA }, coordinator),
        () =>
          service.coordinatorDispatch(
            orgA,
            second,
            { volunteerMembershipId: memberA },
            coordinator,
          ),
      ]),
    );
  });

  it('allows back-to-back assignments without treating endpoints as overlaps', async () => {
    const first = await offer(await request());
    const second = await offer(await request('2030-01-01T11:00:00Z'));
    const results = await race([
      () => service.acceptOffer(orgA, first, memberA, {}),
      () => service.acceptOffer(orgA, second, memberA, {}),
    ]);
    expect(results.every((result) => result.status === 'fulfilled')).toBe(true);
    expect(
      await db
        .getRepository(VolunteerAssignment)
        .countBy({ status: VolunteerAssignmentStatus.ACCEPTED }),
    ).toBe(2);
  });

  it('allows different people to accept overlapping requests', async () => {
    const first = await offer(await request());
    const second = await offer(await request(), otherMember);
    await service.acceptOffer(orgA, first, memberA, {});
    await expect(service.acceptOffer(orgA, second, otherMember, {})).resolves.toBeDefined();
  });

  it('keeps simultaneous coordinator retries from inflating the team size', async () => {
    const target = await request('2030-01-01T10:00:00Z', orgA, 2);
    await db.query('UPDATE service_requests SET min_volunteers=2 WHERE id=$1', [target]);
    const results = await race([
      () =>
        service.coordinatorDispatch(orgA, target, { volunteerMembershipId: memberA }, coordinator),
      () =>
        service.coordinatorDispatch(orgA, target, { volunteerMembershipId: memberA }, coordinator),
    ]);
    expect(results.every((result) => result.status === 'fulfilled')).toBe(true);
    expect(
      await db
        .getRepository(VolunteerAssignment)
        .countBy({ status: VolunteerAssignmentStatus.ACCEPTED }),
    ).toBe(1);
    expect((await db.getRepository(ServiceRequest).findOneByOrFail({ id: target })).status).toBe(
      'PARTIALLY_ACCEPTED',
    );
    expect(await db.getRepository(AuditEvent).count()).toBe(1);
  });

  it('allows a coordinator to resolve an escalated request', async () => {
    const target = await request();
    await db.query("UPDATE service_requests SET status='ESCALATED_TO_COORDINATOR' WHERE id=$1", [
      target,
    ]);
    await expect(
      service.coordinatorDispatch(orgA, target, { volunteerMembershipId: memberA }, coordinator),
    ).resolves.toMatchObject({ status: VolunteerAssignmentStatus.ACCEPTED });
  });

  it('keeps concurrent retries of the same offer idempotent under the lock', async () => {
    const assignment = await offer(await request());
    const operation = { clientOperationId: randomUUID() };
    const results = await race([
      () => service.acceptOffer(orgA, assignment, memberA, operation),
      () => service.acceptOffer(orgA, assignment, memberA, operation),
    ]);
    expect(results.every((result) => result.status === 'fulfilled')).toBe(true);
    expect(await db.getRepository(AuditEvent).count()).toBe(1);
    const [round] = await db.query('SELECT offers_accepted_count FROM matching_rounds');
    expect(round.offers_accepted_count).toBe(1);
  });

  it('retains request capacity protection for two different volunteers', async () => {
    const target = await request();
    const first = await offer(target);
    // Share the existing round: there is one round number per request.
    const second = await id(
      `INSERT INTO volunteer_assignments(organization_id,service_request_id,
      volunteer_membership_id,offer_expires_at) VALUES($1,$2,$3,NOW()+interval '1 hour') RETURNING id`,
      [orgA, target, otherMember],
    );
    await expectOneBooking(
      await race(
        [
          () => service.acceptOffer(orgA, first, memberA, {}),
          () => service.acceptOffer(orgA, second, otherMember, {}),
        ],
        'service_requests',
        target,
      ),
    );
    expect(
      await db
        .getRepository(VolunteerAssignment)
        .countBy({ status: VolunteerAssignmentStatus.CANCELLED }),
    ).toBe(1);
  });

  it('rejects an overlap with an in-progress assignment', async () => {
    const busy = await offer(await request());
    await db.query("UPDATE volunteer_assignments SET status='IN_PROGRESS' WHERE id=$1", [busy]);
    const next = await offer(await request('2030-01-01T10:30:00Z'));
    await expect(service.acceptOffer(orgA, next, memberA, {})).rejects.toThrow(ConflictException);
    expect(await db.getRepository(AuditEvent).count()).toBe(0);
  });

  it('rejects offers on cancelled requests without changing assignments', async () => {
    const target = await request();
    const assignment = await offer(target);
    await db.query("UPDATE service_requests SET status='CANCELLED' WHERE id=$1", [target]);
    await expect(service.acceptOffer(orgA, assignment, memberA, {})).rejects.toThrow(
      ConflictException,
    );
    expect(
      (await db.getRepository(VolunteerAssignment).findOneByOrFail({ id: assignment })).status,
    ).toBe('OFFERED');
  });

  it('rechecks revoked volunteer authority at the booking boundary', async () => {
    const assignment = await offer(await request());
    await db.query("UPDATE membership_role_grants SET status='REVOKED' WHERE membership_id=$1", [
      memberA,
    ]);
    await expect(service.acceptOffer(orgA, assignment, memberA, {})).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('rechecks account suspension while accepting an offer', async () => {
    const assignment = await offer(await request());
    await db.query("UPDATE users SET status='SUSPENDED' WHERE id=$1", [volunteer]);
    await expect(service.acceptOffer(orgA, assignment, memberA, {})).rejects.toThrow(
      ForbiddenException,
    );
  });

  it.each(['WITHDRAWN', 'COMPLETED', 'CANCELLED'])(
    'does not reserve a volunteer for a %s assignment',
    async (status) => {
      const history = await offer(await request());
      await db.query('UPDATE volunteer_assignments SET status=$1 WHERE id=$2', [status, history]);
      const next = await offer(await request());
      await expect(service.acceptOffer(orgA, next, memberA, {})).resolves.toBeDefined();
    },
  );

  it('commits offer expiry before returning its conflict response', async () => {
    const assignment = await offer(await request());
    await db.query(
      "UPDATE volunteer_assignments SET offer_expires_at=NOW()-interval '1 minute' WHERE id=$1",
      [assignment],
    );
    await expect(service.acceptOffer(orgA, assignment, memberA, {})).rejects.toThrow(
      ConflictException,
    );
    expect(
      (await db.getRepository(VolunteerAssignment).findOneByOrFail({ id: assignment })).status,
    ).toBe('TIMED_OUT');
  });

  it('rolls back booking, request, and audit together after a late failure', async () => {
    const target = await request();
    const assignment = await offer(target);
    const writeAudit = audit.logEvent.bind(audit);
    jest.spyOn(audit, 'logEvent').mockImplementationOnce(async (input, manager) => {
      await writeAudit(input, manager);
      throw new Error('Failure after audit insertion');
    });
    await expect(service.acceptOffer(orgA, assignment, memberA, {})).rejects.toThrow(
      'Failure after audit insertion',
    );
    expect(
      (await db.getRepository(VolunteerAssignment).findOneByOrFail({ id: assignment })).status,
    ).toBe('OFFERED');
    expect((await db.getRepository(ServiceRequest).findOneByOrFail({ id: target })).status).toBe(
      'MATCHING_ACTIVE',
    );
    expect(await db.getRepository(AuditEvent).count()).toBe(0);
    await expect(service.acceptOffer(orgA, assignment, memberA, {})).resolves.toBeDefined();
  });
  describe('automatic matching rounds', () => {
    const worker = () => new MatchingWorker(service, new ConfigService());
    const status = async (requestId: string) =>
      (await db.getRepository(ServiceRequest).findOneByOrFail({ id: requestId })).status;
    const queued = () => db.getRepository(NotificationOutbox).count();
    const start = async () => {
      const requestId = await request();
      const entity = await db.getRepository(ServiceRequest).findOneByOrFail({ id: requestId });
      await service.findCandidatesAndDispatchOffers(entity);
      return requestId;
    };

    it('queues one message per offer and leaves the request alone while offers are open', async () => {
      const requestId = await start();

      expect(await queued()).toBe(2);
      await worker().tick();

      expect(await status(requestId)).toBe('MATCHING_ACTIVE');
      expect(await queued()).toBe(2);
    });

    it('escalates after the rounds run out, without asking the same volunteers again', async () => {
      const requestId = await start();
      await db.query(
        `UPDATE volunteer_assignments SET offer_expires_at = NOW() - interval '1 minute'`,
      );

      await worker().tick();
      await worker().tick();
      await worker().tick();

      expect(await status(requestId)).toBe('ESCALATED_TO_COORDINATOR');
      expect(await db.getRepository(NotificationOutbox).countBy({ type: 'VOLUNTEER_OFFER' })).toBe(
        2,
      );
      expect(await db.getRepository(VolunteerAssignment).count()).toBe(2);
      expect(await service.findRequestsDueForProgression()).toEqual([]);
    });

    it('finds a replacement after a withdrawal', async () => {
      const requestId = await request();
      const taken = await offer(requestId);
      await service.acceptOffer(orgA, taken, memberA, {});
      await service.withdrawAssignment(orgA, taken, memberA, { withdrawalReason: 'Fell ill' });

      expect(await service.findRequestsDueForProgression()).toEqual([
        { id: requestId, organizationId: orgA },
      ]);
      await worker().tick();

      const offers = await db
        .getRepository(VolunteerAssignment)
        .findBy({ serviceRequestId: requestId, status: VolunteerAssignmentStatus.OFFERED });
      expect(offers.map((row) => row.volunteerMembershipId)).toEqual([otherMember]);
    });

    it('does not touch a filled request', async () => {
      const requestId = await request();
      await service.acceptOffer(orgA, await offer(requestId), memberA, {});

      expect(await service.findRequestsDueForProgression()).toEqual([]);
    });

    it('sends nothing for an offer whose transaction rolled back', async () => {
      const requestId = await request();
      const entity = await db.getRepository(ServiceRequest).findOneByOrFail({ id: requestId });
      await expect(
        db.transaction(async (manager) => {
          await service.findCandidatesAndDispatchOffers(entity, undefined, manager);
          throw new Error('Failure after dispatch');
        }),
      ).rejects.toThrow('Failure after dispatch');

      expect(await queued()).toBe(0);
    });

    it('lets two senders share the queue without sending a message twice', async () => {
      await start();
      await db.query(
        'INSERT INTO push_devices(user_id,token,platform) VALUES($1,$2,$3),($4,$5,$6)',
        [volunteer, 'token-1', 'ANDROID', otherVolunteer, 'token-2', 'ANDROID'],
      );
      await db.query(
        `INSERT INTO authentication_sessions(user_id,refresh_token_hash,expires_at)
         VALUES($1,'session-1',NOW()+interval '1 day'),($2,'session-2',NOW()+interval '1 day')`,
        [volunteer, otherVolunteer],
      );
      const send = jest.fn(async () => {
        await new Promise((resolve) => setTimeout(resolve, 50));
        return { delivered: 1, staleTokens: [] };
      });
      const sender = { configured: true, send } as unknown as PushSender;
      const notifications = () =>
        new NotificationsService(db.getRepository(PushDevice), db, sender);

      await Promise.all([notifications().deliverDue(), notifications().deliverDue()]);

      expect(send).toHaveBeenCalledTimes(2);
      expect(
        await db.getRepository(NotificationOutbox).countBy({ status: NotificationStatus.SENT }),
      ).toBe(2);
    });
  });

  const reschedule = (requestId: string, time = '2030-01-02T10:00:00Z', actor = coordinator) =>
    requests.rescheduleRequest(orgA, requestId, actor, undefined, {
      newStartTime: time,
      reason: 'Appointment time changed',
    });

  it('replaces accepted commitments with new confirmation IDs and rejects stale acceptance', async () => {
    const req = await request();
    const old = await offer(req);
    await service.acceptOffer(orgA, old, memberA, { clientOperationId: 'original-accept' });
    const changed = await reschedule(req);
    expect(changed.latestRescheduleId).toBeTruthy();
    const rows = await db
      .getRepository(VolunteerAssignment)
      .find({ where: { serviceRequestId: req, volunteerMembershipId: memberA } });
    expect(rows.find((a) => a.id === old)?.status).toBe('CANCELLED');
    const fresh = rows.find((a) => a.id !== old)!;
    expect(fresh.status).toBe('OFFERED');
    expect(fresh.acceptedAt).toBeNull();
    expect(fresh.rescheduleId).toBe(changed.latestRescheduleId);
    await expect(
      service.acceptOffer(orgA, old, memberA, { clientOperationId: 'original-accept' }),
    ).rejects.toThrow(ConflictException);
    await service.acceptOffer(orgA, fresh.id, memberA, {});
    expect(
      await db
        .getRepository(VolunteerAssignment)
        .count({ where: { serviceRequestId: req, status: VolunteerAssignmentStatus.ACCEPTED } }),
    ).toBe(1);
  });

  it('rechecks availability when confirming the changed time', async () => {
    const req = await request();
    await service.acceptOffer(orgA, await offer(req), memberA, {});
    await reschedule(req);
    const competing = await request('2030-01-02T10:00:00Z');
    await service.acceptOffer(orgA, await offer(competing), memberA, {});
    const pending = await db.getRepository(VolunteerAssignment).findOneByOrFail({
      serviceRequestId: req,
      volunteerMembershipId: memberA,
      status: VolunteerAssignmentStatus.OFFERED,
    });
    await expect(service.acceptOffer(orgA, pending.id, memberA, {})).rejects.toThrow(
      ConflictException,
    );
  });

  it('requires confirmation even when a coordinator dispatches after rescheduling', async () => {
    const req = await request();
    await reschedule(req);
    const dispatched = await service.coordinatorDispatch(
      orgA,
      req,
      { volunteerMembershipId: memberA },
      coordinator,
    );
    expect(dispatched.status).toBe('OFFERED');
    expect(dispatched.rescheduleId).toBeTruthy();
    expect(
      await db
        .getRepository(VolunteerAssignment)
        .count({ where: { serviceRequestId: req, status: VolunteerAssignmentStatus.ACCEPTED } }),
    ).toBe(0);
  });

  it('replaces pending confirmations again and leaves unchanged-time retries alone', async () => {
    const req = await request();
    await service.acceptOffer(orgA, await offer(req), memberA, {});
    await reschedule(req);
    const first = await db.getRepository(VolunteerAssignment).findOneByOrFail({
      serviceRequestId: req,
      volunteerMembershipId: memberA,
      status: VolunteerAssignmentStatus.OFFERED,
    });
    const second = await reschedule(req, '2030-01-03T10:00:00Z');
    expect(
      (await db.getRepository(VolunteerAssignment).findOneByOrFail({ id: first.id })).status,
    ).toBe('CANCELLED');
    await reschedule(req, '2030-01-03T10:00:00Z');
    expect(
      await db.getRepository(RequestRescheduleHistory).count({ where: { serviceRequestId: req } }),
    ).toBe(2);
    expect(
      (await db.getRepository(ServiceRequest).findOneByOrFail({ id: req })).latestRescheduleId,
    ).toBe(second.latestRescheduleId);
    const memberHistory = await service.listMyAssignments(orgA, volunteer);
    const schedules = memberHistory.map((entry) => entry.scheduledStartTime?.toISOString()).sort();
    expect(schedules).toEqual([
      '2030-01-01T10:00:00.000Z',
      '2030-01-02T10:00:00.000Z',
      '2030-01-03T10:00:00.000Z',
    ]);
    expect(
      memberHistory.every(
        (entry) =>
          entry.serviceRequest?.scheduledStartTime.toISOString() === '2030-01-03T10:00:00.000Z',
      ),
    ).toBe(true);
    const staffHistory = await service.getRequestMatching(orgA, req, coordinator);
    expect(
      staffHistory.assignments
        .filter((entry) => entry.volunteerMembershipId === memberA)
        .map((entry) => entry.scheduledStartTime?.toISOString())
        .sort(),
    ).toEqual(schedules);
  });

  it('rolls back history, offers, schedule and audit when rescheduling fails late', async () => {
    const req = await request();
    const old = await offer(req);
    await service.acceptOffer(orgA, old, memberA, {});
    const original = audit.logEvent.bind(audit);
    jest.spyOn(audit, 'logEvent').mockImplementation(async (event, manager) => {
      const result = await original(event, manager);
      if (event.eventType === 'SERVICE_REQUEST_RESCHEDULED')
        throw new Error('late reschedule failure');
      return result;
    });
    await expect(reschedule(req)).rejects.toThrow('late reschedule failure');
    expect(
      (
        await db.getRepository(ServiceRequest).findOneByOrFail({ id: req })
      ).scheduledStartTime.toISOString(),
    ).toBe('2030-01-01T10:00:00.000Z');
    expect((await db.getRepository(VolunteerAssignment).findOneByOrFail({ id: old })).status).toBe(
      'ACCEPTED',
    );
    expect(await db.getRepository(RequestRescheduleHistory).count()).toBe(0);
    expect(
      await db
        .getRepository(AuditEvent)
        .count({ where: { eventType: 'SERVICE_REQUEST_RESCHEDULED' } }),
    ).toBe(0);
  });

  it.each([true, false])(
    'serializes acceptance and rescheduling with reschedule first = %s',
    async (rescheduleFirst) => {
      const req = await request();
      const old = await offer(req);
      const accept = () => service.acceptOffer(orgA, old, memberA, {});
      const change = () => reschedule(req);
      const results = await race(
        rescheduleFirst ? [change, accept] : [accept, change],
        'service_requests',
        req,
        true,
      );
      const changed = results[rescheduleFirst ? 0 : 1]!;
      if (changed.status === 'rejected') throw changed.reason;
      const accepted = results[rescheduleFirst ? 1 : 0]!;
      expect(accepted.status).toBe(rescheduleFirst ? 'rejected' : 'fulfilled');
      expect(
        (await db.getRepository(VolunteerAssignment).findOneByOrFail({ id: old })).status,
      ).toBe('CANCELLED');
      expect(
        await db
          .getRepository(VolunteerAssignment)
          .count({ where: { serviceRequestId: req, status: VolunteerAssignmentStatus.ACCEPTED } }),
      ).toBe(0);
    },
  );

  it('avoids a user foreign-key deadlock when the rescheduler is also the volunteer', async () => {
    await db.query(
      "INSERT INTO membership_role_grants(membership_id,role,granted_by) VALUES($1,'COORDINATOR',$2)",
      [memberA, coordinator],
    );
    const req = await request();
    const old = await offer(req);
    const result = await race(
      [
        () => reschedule(req, '2030-01-02T10:00:00Z', volunteer),
        () => service.acceptOffer(orgA, old, memberA, {}),
      ],
      'service_requests',
      req,
    );
    expect(result[0]!.status).toBe('fulfilled');
    expect((await db.getRepository(VolunteerAssignment).findOneByOrFail({ id: old })).status).toBe(
      'CANCELLED',
    );
  });
  it('resets a multi-volunteer team and its round counters until both volunteers reconfirm', async () => {
    const req = await request(undefined, orgA, 2);
    await db.query('UPDATE service_requests SET min_volunteers=2 WHERE id=$1', [req]);
    await service.coordinatorDispatch(orgA, req, { volunteerMembershipId: memberA }, coordinator);
    await service.coordinatorDispatch(
      orgA,
      req,
      { volunteerMembershipId: otherMember },
      coordinator,
    );
    await reschedule(req);
    const pending = await db
      .getRepository(VolunteerAssignment)
      .find({ where: { serviceRequestId: req, status: VolunteerAssignmentStatus.OFFERED } });
    expect(pending).toHaveLength(2);
    const round = await db
      .getRepository(MatchingRound)
      .findOneByOrFail({ id: pending[0]!.matchingRoundId! });
    expect(round.offersAcceptedCount).toBe(0);
    await service.acceptOffer(orgA, pending[0]!.id, pending[0]!.volunteerMembershipId, {});
    expect((await db.getRepository(ServiceRequest).findOneByOrFail({ id: req })).status).toBe(
      'PARTIALLY_ACCEPTED',
    );
    await service.acceptOffer(orgA, pending[1]!.id, pending[1]!.volunteerMembershipId, {});
    expect((await db.getRepository(ServiceRequest).findOneByOrFail({ id: req })).status).toBe(
      'FULLY_MATCHED',
    );
    expect(
      (await db.getRepository(MatchingRound).findOneByOrFail({ id: round.id })).offersAcceptedCount,
    ).toBe(2);
  });

  it('serializes rematching and rescheduling without appending stale offers', async () => {
    const req = await request();
    const stale = await db.getRepository(ServiceRequest).findOneByOrFail({ id: req });
    const result = await race(
      [() => reschedule(req), () => service.findCandidatesAndDispatchOffers(stale)],
      'service_requests',
      req,
    );
    expect(result.every((r) => r.status === 'fulfilled')).toBe(true);
    const current = await db.getRepository(ServiceRequest).findOneByOrFail({ id: req });
    const pending = await db
      .getRepository(VolunteerAssignment)
      .find({ where: { serviceRequestId: req, status: VolunteerAssignmentStatus.OFFERED } });
    expect(pending.length).toBeGreaterThan(0);
    expect(pending.every((a) => a.rescheduleId === current.latestRescheduleId)).toBe(true);
  });

  it('keeps cancellation final when racing a reschedule', async () => {
    const req = await request();
    await service.acceptOffer(orgA, await offer(req), memberA, {});
    const result = await race(
      [
        () => reschedule(req),
        () =>
          requests.cancelRequest(
            orgA,
            req,
            coordinator,
            {
              userId: coordinator,
              organizationId: orgA,
              membershipId: '',
              membershipStatus: 'APPROVED',
              roles: ['COORDINATOR'],
              isSuperAdmin: false,
            } as any,
            { reasonCode: 'CANCEL', notes: 'Appointment cancelled' },
          ),
      ],
      'service_requests',
      req,
    );
    if (result[1]!.status === 'rejected') throw result[1]!.reason;
    expect((await db.getRepository(ServiceRequest).findOneByOrFail({ id: req })).status).toBe(
      'CANCELLED',
    );
    expect(
      await db
        .getRepository(VolunteerAssignment)
        .count({ where: { serviceRequestId: req, status: VolunteerAssignmentStatus.OFFERED } }),
    ).toBe(0);
    expect(
      await db
        .getRepository(VolunteerAssignment)
        .count({ where: { serviceRequestId: req, status: VolunteerAssignmentStatus.ACCEPTED } }),
    ).toBe(0);
  });

  it('rejects rescheduling to the past without modifying commitments', async () => {
    const req = await request();
    const old = await offer(req);
    await service.acceptOffer(orgA, old, memberA, {});
    await expect(reschedule(req, '2020-01-01T10:00:00Z')).rejects.toThrow('future');
    expect((await db.getRepository(VolunteerAssignment).findOneByOrFail({ id: old })).status).toBe(
      'ACCEPTED',
    );
    expect(await db.getRepository(RequestRescheduleHistory).count()).toBe(0);
  });
  it('serializes withdrawal and rescheduling without reviving an old commitment', async () => {
    const req = await request();
    const old = await offer(req);
    await service.acceptOffer(orgA, old, memberA, {});
    const results = await race(
      [
        () => reschedule(req),
        () => service.withdrawAssignment(orgA, old, memberA, { withdrawalReason: 'Cannot attend' }),
      ],
      'service_requests',
      req,
    );
    if (results[0]!.status === 'rejected') throw results[0]!.reason;
    const withdrawal = results[1]!;
    if (withdrawal.status === 'rejected')
      expect(withdrawal.reason.message).toContain('Can only withdraw');
    expect(
      (
        await db.getRepository(ServiceRequest).findOneByOrFail({ id: req })
      ).scheduledStartTime.toISOString(),
    ).toBe('2030-01-02T10:00:00.000Z');
    expect(
      await db
        .getRepository(VolunteerAssignment)
        .count({ where: { serviceRequestId: req, status: VolunteerAssignmentStatus.ACCEPTED } }),
    ).toBe(0);
    expect(
      (await db.getRepository(VolunteerAssignment).findOneByOrFail({ id: old })).status,
    ).not.toBe('ACCEPTED');
  });

  describe('service start, finish and confirmation', () => {
    const scheduled = '2030-01-01T10:00:00Z';
    const at = (iso: string) => new Date(iso);
    const userOf = async (membership: string) =>
      (await db.getRepository(OrganizationMembership).findOneByOrFail({ id: membership })).userId;
    const statusOf = async (req: string) =>
      (await db.getRepository(ServiceRequest).findOneByOrFail({ id: req })).status;

    async function accepted() {
      const req = await request(scheduled);
      const assignment = await offer(req);
      await service.acceptOffer(orgA, assignment, memberA, {});
      return { req, assignment };
    }

    it('runs start, finish and beneficiary confirmation and completes the request', async () => {
      const { req, assignment } = await accepted();
      await expect(
        service.startAssignment(orgA, assignment, memberA, undefined, at('2030-01-01T08:59:00Z')),
      ).rejects.toThrow('60 minutes before');
      await service.startAssignment(
        orgA,
        assignment,
        memberA,
        undefined,
        at('2030-01-01T09:50:00Z'),
      );
      expect(await statusOf(req)).toBe('IN_PROGRESS');

      const beneficiary = await userOf(beneficiaryA);
      const context = await authorization.evaluateOrganizationAccess(beneficiary, orgA);
      await expect(
        requests.confirmCompletion(orgA, req, assignment, beneficiary, context, {}),
      ).rejects.toThrow('has not finished');
      // 70 minutes elapsed; the expected 60 does not cap time actually given.
      const finished = await service.finishAssignment(
        orgA,
        assignment,
        memberA,
        { notes: ' Shopping done ' },
        undefined,
        at('2030-01-01T11:00:00Z'),
      );
      expect(finished.reportedMinutes).toBe(70);
      expect(finished.completionNotes).toBe('Shopping done');
      expect(await statusOf(req)).toBe('IN_PROGRESS');

      await expect(
        requests.confirmCompletion(orgA, req, assignment, beneficiary, context, { minutes: 71 }),
      ).rejects.toThrow('At most the 70');
      const confirmed = await requests.confirmCompletion(
        orgA,
        req,
        assignment,
        beneficiary,
        context,
        { minutes: 65 },
      );
      expect(confirmed.confirmedMinutes).toBe(65);
      expect(confirmed.confirmedByUserId).toBe(beneficiary);
      expect(await statusOf(req)).toBe('COMPLETED');
      await expect(
        requests.confirmCompletion(orgA, req, assignment, beneficiary, context, {}),
      ).rejects.toThrow('already been confirmed');
      const events = await db.query(
        "SELECT event_type FROM audit_events WHERE target_id=$1 AND event_type LIKE 'SERVICE_%' ORDER BY created_at",
        [assignment],
      );
      expect(events.map((e: { event_type: string }) => e.event_type)).toEqual([
        'SERVICE_STARTED',
        'SERVICE_FINISHED',
        'SERVICE_CONFIRMED',
      ]);
    });

    it('limits reported minutes and only lets the assigned volunteer finish', async () => {
      const { assignment } = await accepted();
      await expect(
        service.finishAssignment(orgA, assignment, memberA, {}, undefined, at(scheduled)),
      ).rejects.toThrow('Only a started assignment');
      await service.startAssignment(orgA, assignment, memberA, undefined, at(scheduled));
      await expect(
        service.finishAssignment(orgA, assignment, otherMember, {}, undefined, at(scheduled)),
      ).rejects.toThrow('not found');
      // Ten minutes in, a late Start still allows the expected hour, but no more.
      const later = at('2030-01-01T10:10:00Z');
      await expect(
        service.finishAssignment(orgA, assignment, memberA, { minutes: 61 }, undefined, later),
      ).rejects.toThrow('At most 60 minutes');
      const done = await service.finishAssignment(
        orgA,
        assignment,
        memberA,
        { minutes: 60 },
        undefined,
        later,
      );
      expect(done.reportedMinutes).toBe(60);
      expect(done.status).toBe('COMPLETED');
    });

    it('honors separate caregiver verification permission through request details and payment', async () => {
      const { req, assignment } = await accepted();
      await service.startAssignment(orgA, assignment, memberA, undefined, at(scheduled));
      await service.finishAssignment(
        orgA,
        assignment,
        memberA,
        { minutes: 30 },
        undefined,
        at('2030-01-01T10:30:00Z'),
      );
      await db.query(
        "INSERT INTO membership_role_grants(membership_id,role,granted_by) VALUES($1,'CAREGIVER',$2)",
        [otherMember, coordinator],
      );
      const authId = await id(
        "INSERT INTO caregiver_authorizations(organization_id,beneficiary_membership_id,caregiver_membership_id,status,can_initiate_requests,can_verify_completions,approved_by_user_id) VALUES($1,$2,$3,'APPROVED',true,false,$4) RETURNING id",
        [orgA, beneficiaryA, otherMember, coordinator],
      );
      const verifier = new BeneficiariesService(
        db.getRepository(BeneficiaryEligibility),
        db.getRepository(CaregiverAuthorization),
        db.getRepository(OrganizationMembership),
        db.getRepository(ServiceRequest),
        audit,
        authorization,
        db.getRepository(MembershipDocument),
      );
      const previous = (requests as any).beneficiariesService;
      (requests as any).beneficiariesService = verifier;
      try {
        const context = await authorization.evaluateOrganizationAccess(otherVolunteer, orgA);
        await expect(
          requests.confirmCompletion(orgA, req, assignment, otherVolunteer, context, {}),
        ).rejects.toThrow(ForbiddenException);
        expect(
          (
            await db.query('SELECT confirmed_at FROM volunteer_assignments WHERE id=$1', [
              assignment,
            ])
          )[0].confirmed_at,
        ).toBeNull();
        await db.query(
          'UPDATE caregiver_authorizations SET can_initiate_requests=false, can_verify_completions=true WHERE id=$1',
          [authId],
        );
        await expect(
          verifier.verifyCaregiverProxyAccess(orgA, otherMember, beneficiaryA),
        ).rejects.toThrow(ForbiddenException);
        expect((await requests.getRequestById(orgA, req, otherVolunteer, context)).id).toBe(req);
        const confirmed = await requests.confirmCompletion(
          orgA,
          req,
          assignment,
          otherVolunteer,
          context,
          {},
        );
        expect(confirmed.confirmedMinutes).toBe(30);
        expect(confirmed.creditsEarned).toBe(0.5);
      } finally {
        (requests as any).beneficiariesService = previous;
      }
    });

    it('never lets the volunteer confirm, even when they are also a coordinator', async () => {
      const { req, assignment } = await accepted();
      await service.startAssignment(orgA, assignment, memberA, undefined, at(scheduled));
      await service.finishAssignment(orgA, assignment, memberA, {}, undefined, at(scheduled));
      await db.query(
        "INSERT INTO membership_role_grants(membership_id,role,granted_by) VALUES($1,'COORDINATOR',$2)",
        [memberA, coordinator],
      );
      const own = await authorization.evaluateOrganizationAccess(volunteer, orgA);
      await expect(
        requests.confirmCompletion(orgA, req, assignment, volunteer, own, {}),
      ).rejects.toThrow('cannot confirm their own service');
      const stranger = await authorization.evaluateOrganizationAccess(otherVolunteer, orgA);
      (requests as any).beneficiariesService = {
        verifyCaregiverProxyAccess: () => Promise.reject(new Error('no authorization')),
      };
      await expect(
        requests.confirmCompletion(orgA, req, assignment, otherVolunteer, stranger, {}),
      ).rejects.toThrow('permission to confirm');
      const staff = await authorization.evaluateOrganizationAccess(coordinator, orgA);
      const confirmed = await requests.confirmCompletion(
        orgA,
        req,
        assignment,
        coordinator,
        staff,
        {},
      );
      expect(confirmed.confirmedMinutes).toBe(1);
    });

    it('keeps a team request open until every finished helper is confirmed', async () => {
      const req = await request(scheduled, orgA, 2);
      await db.query('UPDATE service_requests SET min_volunteers=2 WHERE id=$1', [req]);
      for (const member of [memberA, otherMember]) {
        await service.coordinatorDispatch(
          orgA,
          req,
          { volunteerMembershipId: member },
          coordinator,
        );
      }
      const team = await db
        .getRepository(VolunteerAssignment)
        .find({ where: { serviceRequestId: req } });
      const first = team.find((a) => a.volunteerMembershipId === memberA)!.id;
      const second = team.find((a) => a.volunteerMembershipId === otherMember)!.id;
      expect(team.map((a) => a.status)).toEqual(['ACCEPTED', 'ACCEPTED']);
      for (const [assignment, member] of [
        [first, memberA],
        [second, otherMember],
      ] as const) {
        await service.startAssignment(orgA, assignment, member, undefined, at(scheduled));
      }
      for (const [assignment, member] of [
        [first, memberA],
        [second, otherMember],
      ] as const) {
        await service.finishAssignment(orgA, assignment, member, {}, undefined, at(scheduled));
      }
      const staff = await authorization.evaluateOrganizationAccess(coordinator, orgA);
      await requests.confirmCompletion(orgA, req, first, coordinator, staff, {});
      expect(await statusOf(req)).toBe('IN_PROGRESS');
      await requests.confirmCompletion(orgA, req, second, coordinator, staff, {});
      expect(await statusOf(req)).toBe('COMPLETED');
    });

    it('blocks withdrawing and cancelling once the service has started', async () => {
      const { req, assignment } = await accepted();
      await service.startAssignment(orgA, assignment, memberA, undefined, at(scheduled));
      await expect(
        service.withdrawAssignment(orgA, assignment, memberA, { withdrawalReason: 'Too late' }),
      ).rejects.toThrow('ACCEPTED status');
      const staff = await authorization.evaluateOrganizationAccess(coordinator, orgA);
      await expect(
        requests.cancelRequest(orgA, req, coordinator, staff, {
          cancellationReason: 'OTHER',
        } as any),
      ).rejects.toThrow('IN_PROGRESS');
    });
  });

  describe('visits left running', () => {
    const at = (iso: string) => new Date(iso);
    const visit = (assignment: string) =>
      db.getRepository(VolunteerAssignment).findOneByOrFail({ id: assignment });
    const notices = (type: string) =>
      db.query('SELECT user_id FROM notification_outbox WHERE type=$1', [type]);
    const reviewList = async () => {
      const staff = await authorization.evaluateOrganizationAccess(coordinator, orgA);
      const { data } = await requests.listRequests(orgA, coordinator, staff, {
        needsReview: true,
      } as never);
      return data.map((r) => r.id);
    };
    async function started() {
      const req = await request('2030-01-01T10:00:00Z');
      const assignment = await offer(req);
      await service.acceptOffer(orgA, assignment, memberA, {});
      await service.startAssignment(
        orgA,
        assignment,
        memberA,
        undefined,
        at('2030-01-01T10:00:00Z'),
      );
      return { req, assignment };
    }

    it('reminds the volunteer, then tells coordinators once, and lists it for review', async () => {
      const { req, assignment } = await started();
      // An hour's visit, 29 minutes past its end: nothing yet.
      expect(await service.remindLongVisits(at('2030-01-01T11:29:00Z'))).toEqual({
        reminded: 0,
        alerted: 0,
      });

      expect(await service.remindLongVisits(at('2030-01-01T11:31:00Z'))).toEqual({
        reminded: 1,
        alerted: 0,
      });
      expect((await visit(assignment)).longVisitRemindedAt?.toISOString()).toBe(
        '2030-01-01T11:31:00.000Z',
      );
      expect(await notices('LONG_VISIT_REMINDER')).toEqual([{ user_id: volunteer }]);
      expect(await reviewList()).not.toContain(req);

      expect(await service.remindLongVisits(at('2030-01-01T13:01:00Z'))).toEqual({
        reminded: 0,
        alerted: 1,
      });
      expect(await notices('LONG_VISIT')).toEqual([{ user_id: coordinator }]);
      expect(await reviewList()).toContain(req);
      // The panel reads visits from the staff matching snapshot.
      const snapshot = await service.getRequestMatching(orgA, req, coordinator);
      expect(
        snapshot.assignments.find((a) => a.id === assignment)?.longVisitAlertedAt,
      ).toBeTruthy();

      // Later runs send nothing more.
      expect(await service.remindLongVisits(at('2030-01-01T20:00:00Z'))).toEqual({
        reminded: 0,
        alerted: 0,
      });
      expect(await notices('LONG_VISIT_REMINDER')).toHaveLength(1);
      expect(await notices('LONG_VISIT')).toHaveLength(1);
    });

    it('leaves the review list once the volunteer finishes', async () => {
      const { req, assignment } = await started();
      await service.remindLongVisits(at('2030-01-01T13:01:00Z'));
      expect(await reviewList()).toContain(req);
      await service.finishAssignment(
        orgA,
        assignment,
        memberA,
        { minutes: 60 },
        undefined,
        at('2030-01-01T13:05:00Z'),
      );
      expect(await reviewList()).not.toContain(req);
    });

    it('a coordinator can still pay for a visit nobody finished', async () => {
      const { req, assignment } = await started();
      await service.remindLongVisits(at('2030-01-01T13:01:00Z'));
      const other = await id("INSERT INTO users(phone_e164) VALUES('+919000000077') RETURNING id");
      const otherMember = await id(
        "INSERT INTO organization_memberships(organization_id,user_id,status) VALUES($1,$2,'APPROVED') RETURNING id",
        [orgA, other],
      );
      await db.query(
        "INSERT INTO membership_role_grants(membership_id,role,granted_by) VALUES($1,'COORDINATOR',$2)",
        [otherMember, coordinator],
      );
      const staff = await authorization.evaluateOrganizationAccess(other, orgA);
      await requests.resolveServiceReview(
        orgA,
        req,
        assignment,
        other,
        staff,
        { decision: AssignmentReviewDecision.PAY, minutes: 60, notes: 'Called the volunteer' },
        undefined,
        at('2030-01-01T13:10:00Z'),
      );
      expect((await visit(assignment)).status).toBe(VolunteerAssignmentStatus.COMPLETED);
      expect(await reviewList()).not.toContain(req);
    });

    it('leaves a paused visit to the safety alert, and does not count paused time', async () => {
      const { assignment } = await started();
      await db.query(
        "UPDATE volunteer_assignments SET paused_at='2030-01-01T10:30:00Z' WHERE id=$1",
        [assignment],
      );
      expect(await service.remindLongVisits(at('2030-01-01T14:00:00Z'))).toEqual({
        reminded: 0,
        alerted: 0,
      });
      // Restarted after an hour's pause: its end moves back by that hour.
      await db.query(
        'UPDATE volunteer_assignments SET paused_at=NULL, paused_seconds=3600 WHERE id=$1',
        [assignment],
      );
      expect((await service.remindLongVisits(at('2030-01-01T12:29:00Z'))).reminded).toBe(0);
      expect((await service.remindLongVisits(at('2030-01-01T12:31:00Z'))).reminded).toBe(1);
    });
  });

  describe('offline visits (M8)', () => {
    const scheduled = '2030-01-01T10:00:00Z';
    const at = (iso: string) => new Date(iso);
    const assignmentOf = (assignment: string) =>
      db.getRepository(VolunteerAssignment).findOneByOrFail({ id: assignment });
    const events = async (assignment: string, type: string) =>
      Number(
        (
          await db.query(
            'SELECT count(*)::int AS n FROM audit_events WHERE target_id=$1 AND event_type=$2',
            [assignment, type],
          )
        )[0].n,
      );
    const safetyService = () =>
      new SafetyService(
        db,
        new NotificationsService(
          db.getRepository(PushDevice),
          db,
          new PushSender(new ConfigService()),
        ),
        audit,
        {} as never,
      );

    async function accepted() {
      const req = await request(scheduled);
      const assignment = await offer(req);
      await service.acceptOffer(orgA, assignment, memberA, {});
      return { req, assignment };
    }

    it('keeps the phone times of a visit recorded offline, and a retry does nothing twice', async () => {
      const { assignment } = await accepted();
      const start = {
        clientOperationId: 'offline-start-1',
        occurredAt: '2030-01-01T10:00:00.000Z',
      };
      await service.startAssignment(
        orgA,
        assignment,
        memberA,
        undefined,
        at('2030-01-01T10:40:00Z'),
        start,
      );
      let visit = await assignmentOf(assignment);
      expect(visit.startedAt?.toISOString()).toBe('2030-01-01T10:00:00.000Z');
      expect(visit.startReceivedAt?.toISOString()).toBe('2030-01-01T10:40:00.000Z');
      const shown = await service.getRequestMatching(orgA, visit.serviceRequestId, coordinator);
      expect(shown.assignments[0]?.startReceivedAt).toBeTruthy();

      // The phone never heard back, so it sends the same start again.
      await service.startAssignment(
        orgA,
        assignment,
        memberA,
        undefined,
        at('2030-01-01T10:41:00Z'),
        start,
      );
      expect(await events(assignment, 'SERVICE_STARTED')).toBe(1);

      const finish = {
        clientOperationId: 'offline-finish-1',
        occurredAt: '2030-01-01T10:45:00.000Z',
        minutes: 45,
        notes: 'Medicines collected',
      };
      const done = await service.finishAssignment(
        orgA,
        assignment,
        memberA,
        finish,
        undefined,
        at('2030-01-01T11:30:00Z'),
      );
      expect(done.finishedAt?.toISOString()).toBe('2030-01-01T10:45:00.000Z');
      expect(done.finishReceivedAt?.toISOString()).toBe('2030-01-01T11:30:00.000Z');
      expect(done.reportedMinutes).toBe(45);

      const again = await service.finishAssignment(
        orgA,
        assignment,
        memberA,
        finish,
        undefined,
        at('2030-01-01T11:31:00Z'),
      );
      expect(again.status).toBe('COMPLETED');
      expect(await events(assignment, 'SERVICE_FINISHED')).toBe(1);
      await expect(
        service.finishAssignment(
          orgA,
          assignment,
          memberA,
          { ...finish, minutes: 50 },
          undefined,
          at('2030-01-01T11:32:00Z'),
        ),
      ).rejects.toThrow('already sent with different details');

      visit = await assignmentOf(assignment);
      expect(visit.reportedMinutes).toBe(45);
      const operations = await db.query(
        'SELECT action FROM visit_operations WHERE assignment_id=$1 ORDER BY occurred_at',
        [assignment],
      );
      expect(operations.map((o: { action: string }) => o.action)).toEqual(['START', 'FINISH']);
    });

    it('does not mark a visit sent straight away as recorded offline', async () => {
      const { assignment } = await accepted();
      await service.startAssignment(
        orgA,
        assignment,
        memberA,
        undefined,
        at('2030-01-01T10:01:00Z'),
        {
          clientOperationId: 'online-start-1',
          occurredAt: '2030-01-01T10:00:30.000Z',
        },
      );
      const visit = await assignmentOf(assignment);
      expect(visit.startedAt?.toISOString()).toBe('2030-01-01T10:00:30.000Z');
      expect(visit.startReceivedAt).toBeNull();
    });

    it('refuses saved times that are too early or too old, and leaves the retry free to succeed', async () => {
      const { assignment } = await accepted();
      const op = 'offline-start-2';
      await expect(
        service.startAssignment(orgA, assignment, memberA, undefined, at('2030-01-01T09:10:00Z'), {
          clientOperationId: op,
          occurredAt: '2030-01-01T08:30:00.000Z',
        }),
      ).rejects.toThrow('60 minutes before');
      await expect(
        service.startAssignment(orgA, assignment, memberA, undefined, at('2030-01-01T22:30:00Z'), {
          clientOperationId: op,
          occurredAt: '2030-01-01T10:00:00.000Z',
        }),
      ).rejects.toThrow('more than 12 hours ago');
      expect(
        (
          await db.query('SELECT count(*)::int AS n FROM visit_operations WHERE assignment_id=$1', [
            assignment,
          ])
        )[0].n,
      ).toBe(0);
      await service.startAssignment(
        orgA,
        assignment,
        memberA,
        undefined,
        at('2030-01-01T10:05:00Z'),
        {
          clientOperationId: op,
          occurredAt: '2030-01-01T10:00:00.000Z',
        },
      );
      expect((await assignmentOf(assignment)).status).toBe('IN_PROGRESS');
    });

    it('never counts a finish sent with a fast clock as later than it arrived', async () => {
      const { assignment } = await accepted();
      await service.startAssignment(orgA, assignment, memberA, undefined, at(scheduled));
      const done = await service.finishAssignment(
        orgA,
        assignment,
        memberA,
        { clientOperationId: 'fast-clock-1', occurredAt: '2030-01-01T12:00:00.000Z' },
        undefined,
        at('2030-01-01T10:30:00Z'),
      );
      expect(done.finishedAt?.toISOString()).toBe('2030-01-01T10:30:00.000Z');
      expect(done.reportedMinutes).toBe(30);
    });

    it('starts a team when the last needed member arrived, even if that arrival was sent late', async () => {
      const req = await request(scheduled, orgA, 2);
      await db.query('UPDATE service_requests SET min_volunteers=2 WHERE id=$1', [req]);
      for (const member of [memberA, otherMember]) {
        await service.coordinatorDispatch(
          orgA,
          req,
          { volunteerMembershipId: member },
          coordinator,
        );
      }
      const team = await db
        .getRepository(VolunteerAssignment)
        .find({ where: { serviceRequestId: req } });
      const first = team.find((a) => a.volunteerMembershipId === memberA)!.id;
      const second = team.find((a) => a.volunteerMembershipId === otherMember)!.id;
      await service.startAssignment(orgA, first, memberA, undefined, at('2030-01-01T10:05:00Z'));
      await service.startAssignment(
        orgA,
        second,
        otherMember,
        undefined,
        at('2030-01-01T10:40:00Z'),
        {
          clientOperationId: 'team-arrival-1',
          occurredAt: '2030-01-01T10:10:00.000Z',
        },
      );
      const one = await assignmentOf(first);
      const two = await assignmentOf(second);
      expect(one.status).toBe('IN_PROGRESS');
      expect(one.startedAt?.toISOString()).toBe('2030-01-01T10:10:00.000Z');
      expect(two.startedAt?.toISOString()).toBe('2030-01-01T10:10:00.000Z');
      expect(one.startReceivedAt).toBeNull();
      expect(two.startReceivedAt?.toISOString()).toBe('2030-01-01T10:40:00.000Z');

      // Leaving early while offline also keeps the phone time.
      const left = await service.leaveTeamVisit(
        orgA,
        second,
        otherMember,
        {
          reason: 'Called home',
          clientOperationId: 'team-leave-1',
          occurredAt: '2030-01-01T10:40:00.000Z',
        },
        undefined,
        at('2030-01-01T11:00:00Z'),
      );
      expect(left.finishedAt?.toISOString()).toBe('2030-01-01T10:40:00.000Z');
      expect(left.reportedMinutes).toBe(30);
      expect(left.finishReceivedAt?.toISOString()).toBe('2030-01-01T11:00:00.000Z');
    });

    it('pauses from when an offline alert was tapped, and refuses a finish queued behind it', async () => {
      const { req, assignment } = await accepted();
      await service.startAssignment(orgA, assignment, memberA, undefined, at(scheduled));
      const context = await authorization.evaluateOrganizationAccess(volunteer, orgA);
      const receipt = await safetyService().raiseAlert(
        orgA,
        req,
        volunteer,
        context,
        {
          action: SafetyAlertAction.PAUSE,
          clientOperationId: 'offline-alert-1',
          occurredAt: '2030-01-01T10:20:00.000Z',
        },
        undefined,
        at('2030-01-01T10:50:00Z'),
      );
      const alert = (
        await db.query('SELECT raised_on_phone_at FROM safety_alerts WHERE id=$1', [receipt.id])
      )[0];
      expect(new Date(alert.raised_on_phone_at).toISOString()).toBe('2030-01-01T10:20:00.000Z');
      expect((await assignmentOf(assignment)).pausedAt?.toISOString()).toBe(
        '2030-01-01T10:20:00.000Z',
      );
      await expect(
        service.finishAssignment(
          orgA,
          assignment,
          memberA,
          { clientOperationId: 'queued-finish-1', occurredAt: '2030-01-01T10:30:00.000Z' },
          undefined,
          at('2030-01-01T10:51:00Z'),
        ),
      ).rejects.toThrow('paused');
    });

    it('still delivers an offline alert that arrives after the visit has ended', async () => {
      const { req, assignment } = await accepted();
      await service.startAssignment(orgA, assignment, memberA, undefined, at(scheduled));
      await service.finishAssignment(
        orgA,
        assignment,
        memberA,
        {},
        undefined,
        at('2030-01-01T10:30:00Z'),
      );
      const context = await authorization.evaluateOrganizationAccess(volunteer, orgA);
      const safety = safetyService();
      await expect(
        safety.raiseAlert(
          orgA,
          req,
          volunteer,
          context,
          { action: SafetyAlertAction.PAUSE },
          undefined,
          at('2030-01-01T11:00:00Z'),
        ),
      ).rejects.toThrow('only while a visit is under way');
      const receipt = await safety.raiseAlert(
        orgA,
        req,
        volunteer,
        context,
        {
          action: SafetyAlertAction.PAUSE,
          clientOperationId: 'late-alert-1',
          occurredAt: '2030-01-01T10:20:00.000Z',
        },
        undefined,
        at('2030-01-01T11:00:00Z'),
      );
      const saved = (
        await db.query('SELECT status, raised_on_phone_at FROM safety_alerts WHERE id=$1', [
          receipt.id,
        ])
      )[0];
      expect(saved.status).toBe('OPEN');
      expect(new Date(saved.raised_on_phone_at).toISOString()).toBe('2030-01-01T10:20:00.000Z');
      const visit = await assignmentOf(assignment);
      expect(visit.status).toBe('COMPLETED');
      expect(visit.reportedMinutes).toBe(30);
      // An alert from before the visit started is not a visit alert.
      await expect(
        safety.raiseAlert(
          orgA,
          req,
          volunteer,
          context,
          {
            action: SafetyAlertAction.PAUSE,
            clientOperationId: 'late-alert-2',
            occurredAt: '2030-01-01T09:00:00.000Z',
          },
          undefined,
          at('2030-01-01T11:00:00Z'),
        ),
      ).rejects.toThrow('only while a visit is under way');
    });
  });

  describe('time credits paid on confirmation', () => {
    const scheduled = '2030-01-01T10:00:00Z';
    const at = (iso: string) => new Date(iso);
    const wallet = async () =>
      (
        await db.query(
          'SELECT balance_credits::float AS balance, frozen_credits::float AS frozen FROM universal_time_wallets WHERE user_id=$1',
          [volunteer],
        )
      )[0];

    // Accepted, started at the scheduled time and finished after `elapsed` minutes.
    async function finished(elapsed: number, minutes?: number) {
      const req = await request(scheduled);
      const assignment = await offer(req);
      await service.acceptOffer(orgA, assignment, memberA, {});
      await service.startAssignment(orgA, assignment, memberA, undefined, at(scheduled));
      const end = new Date(at(scheduled).getTime() + elapsed * 60_000);
      await service.finishAssignment(
        orgA,
        assignment,
        memberA,
        minutes ? { minutes } : {},
        undefined,
        end,
      );
      return { req, assignment };
    }

    async function confirm(req: string, assignment: string) {
      const staff = await authorization.evaluateOrganizationAccess(coordinator, orgA);
      return requests.confirmCompletion(orgA, req, assignment, coordinator, staff, {});
    }

    it('pays the volunteer once, by the service rate, and records the origin community', async () => {
      await db.query('UPDATE global_service_definitions SET credit_multiplier=1.5');
      const { req, assignment } = await finished(90);
      expect(await wallet()).toBeUndefined();
      const awaiting = await service.getRequestMatching(orgA, req, coordinator);
      expect(awaiting.assignments).toEqual([
        expect.objectContaining({ id: assignment, reportedMinutes: 90, awardedCredits: null }),
      ]);

      const confirmed = await confirm(req, assignment);
      expect(confirmed.creditsEarned).toBe(2.25);
      expect(confirmed.creditsHeld).toBe(false);
      const booking = await service.getRequestMatching(orgA, req, coordinator);
      expect(booking.assignments).toEqual([
        expect.objectContaining({ id: assignment, confirmedMinutes: 90, awardedCredits: 2.25 }),
      ]);
      expect(await wallet()).toEqual({ balance: 2.25, frozen: 0 });
      await expect(confirm(req, assignment)).rejects.toThrow('already been confirmed');
      expect(await wallet()).toEqual({ balance: 2.25, frozen: 0 });

      const history = await ledger.listMyTransactions(volunteer);
      expect(history.balanceCredits).toBe(2.25);
      expect(history.total).toBe(1);
      expect(history.data[0]).toMatchObject({
        amount: 2.25,
        balanceAfter: 2.25,
        held: false,
        txType: 'SERVICE_EARNED',
        minutes: 90,
        organization: { id: orgA },
        serviceRequest: { id: req, serviceName: 'Test' },
      });
      expect((await ledger.listMyTransactions(coordinator)).data).toEqual([]);

      const events = await db.query(
        "SELECT event_type FROM audit_events WHERE event_type LIKE 'TIME_CREDITS_%'",
      );
      expect(events).toEqual([{ event_type: 'TIME_CREDITS_EARNED' }]);
    });

    it('keeps the ledger append-only and each assignment paid at most once', async () => {
      const { req, assignment } = await finished(60);
      await confirm(req, assignment);
      await expect(db.query('UPDATE time_credit_ledger SET amount=5')).rejects.toThrow(
        'append-only',
      );
      await expect(db.query('DELETE FROM time_credit_ledger')).rejects.toThrow('append-only');
      await expect(
        db.query(
          "INSERT INTO time_credit_ledger(wallet_id,amount,balance_after,tx_type,originating_org_id,service_request_id,volunteer_assignment_id,minutes) SELECT wallet_id,1,2,'SERVICE_EARNED',originating_org_id,service_request_id,volunteer_assignment_id,60 FROM time_credit_ledger",
        ),
      ).rejects.toThrow('uq_ledger_assignment_payment');
      expect(await wallet()).toEqual({ balance: 1, frozen: 0 });
    });

    it('counts whole hours only when the service does not allow partial hours', async () => {
      await db.query('UPDATE global_service_definitions SET allow_partial_hours=false');
      const first = await finished(90);
      expect((await confirm(first.req, first.assignment)).creditsEarned).toBe(1);
      const short = await finished(60, 50);
      expect((await confirm(short.req, short.assignment)).creditsEarned).toBe(0);
      expect(await wallet()).toEqual({ balance: 1, frozen: 0 });
      expect((await ledger.listMyTransactions(volunteer)).total).toBe(1);
    });

    it('holds credits for a frozen wallet without touching the spendable balance', async () => {
      await db.query(
        "INSERT INTO universal_time_wallets(user_id,balance_credits,status) VALUES($1,3,'FROZEN')",
        [volunteer],
      );
      const { req, assignment } = await finished(60);
      const confirmed = await confirm(req, assignment);
      expect(confirmed.creditsHeld).toBe(true);
      expect(await wallet()).toEqual({ balance: 3, frozen: 1 });
      const history = await ledger.listMyTransactions(volunteer);
      expect(history.status).toBe('FROZEN');
      expect(history.data[0]).toMatchObject({ amount: 1, balanceAfter: 3, held: true });
      const events = await db.query(
        "SELECT event_type FROM audit_events WHERE event_type LIKE 'TIME_CREDITS_%'",
      );
      expect(events).toEqual([{ event_type: 'TIME_CREDITS_HELD' }]);
    });
  });

  describe('time credit donations', () => {
    let key = 0;
    const gift = (amount: number, extra: Record<string, unknown> = {}) =>
      ({ amount, idempotencyKey: `gift-key-${++key}`, ...extra }) as any;
    const toMember = (amount: number, extra: Record<string, unknown> = {}) =>
      gift(amount, {
        recipientOrganizationId: orgA,
        recipientMembershipNumber: 'KTB-OTHER',
        ...extra,
      });
    const balance = async (user: string) =>
      (
        await db.query(
          'SELECT balance_credits::float AS balance FROM universal_time_wallets WHERE user_id=$1',
          [user],
        )
      )[0]?.balance;
    const walletOf = async (user: string) =>
      (await db.query('SELECT id FROM universal_time_wallets WHERE user_id=$1', [user]))[0].id;
    const fund = (user: string, credits: number) =>
      db.query(
        `INSERT INTO universal_time_wallets(user_id,balance_credits) VALUES($1,$2)
         ON CONFLICT (user_id) DO UPDATE SET balance_credits=EXCLUDED.balance_credits`,
        [user, credits],
      );
    const verify = (user: string) =>
      db.query(
        "INSERT INTO verified_identities(user_id,verification_status) VALUES($1,'VERIFIED')",
        [user],
      );
    let pool: string;

    beforeEach(async () => {
      await db.query(
        "UPDATE organization_memberships SET membership_number='KTB-OTHER' WHERE id=$1",
        [otherMember],
      );
      await db.query(
        "UPDATE organization_memberships SET membership_number='KTB-VOL' WHERE id=$1",
        [memberA],
      );
      await verify(otherVolunteer);
      await verify(volunteer);
      await fund(volunteer, 3);
      pool = await id(
        "INSERT INTO community_credit_pools(organization_id,name) VALUES($1,'Elder care pool') RETURNING id",
        [orgB],
      );
    });

    it('uses the verified local route for a gift without an organization in the body', async () => {
      const dto = gift(1, { recipientMembershipNumber: 'KTB-OTHER', confirmedMembershipId: otherMember });
      await expect(donations.donate(orgA, volunteer, { ...dto, confirmedMembershipId: memberA }, undefined, true)).rejects.toThrow();
      await expect(donations.donate(orgA, volunteer, dto, undefined, true)).resolves.toMatchObject({
        balanceCredits: 2,
        recipient: { type: 'MEMBER', membershipNumber: 'KTB-OTHER' },
      });
      expect(await balance(otherVolunteer)).toBe(1);
    });

    it('moves credits to a verified member in two balanced ledger rows, once per key', async () => {
      const dto = toMember(1.25, { note: 'For the ward' });
      const sent = await donations.donate(orgA, volunteer, dto);
      expect(sent).toMatchObject({
        amount: 1.25,
        balanceCredits: 1.75,
        replayed: false,
        recipient: { type: 'MEMBER', membershipNumber: 'KTB-OTHER' },
      });
      expect(await balance(volunteer)).toBe(1.75);
      expect(await balance(otherVolunteer)).toBe(1.25);
      const legs = await db.query(
        'SELECT tx_type, amount::float AS amount, originating_org_id FROM time_credit_ledger WHERE donation_id=$1 ORDER BY amount',
        [sent.id],
      );
      expect(legs).toEqual([
        { tx_type: 'DONATION_SENT', amount: -1.25, originating_org_id: orgA },
        { tx_type: 'DONATION_RECEIVED', amount: 1.25, originating_org_id: orgA },
      ]);

      // The same key is a replay, not a second gift; a different gift with it is refused.
      const again = await donations.donate(orgA, volunteer, dto);
      expect(again).toMatchObject({ id: sent.id, replayed: true });
      expect(await balance(volunteer)).toBe(1.75);
      await expect(donations.donate(orgA, volunteer, { ...dto, amount: 1 })).rejects.toThrow(
        'already used for a different gift',
      );

      const mine = await ledger.listMyTransactions(volunteer);
      expect(mine.data[0]).toMatchObject({
        amount: -1.25,
        txType: 'DONATION_SENT',
        donation: {
          note: 'For the ward',
          recipient: { type: 'MEMBER', membershipNumber: 'KTB-OTHER' },
        },
      });
      const theirs = await ledger.listMyTransactions(otherVolunteer);
      expect(theirs.data[0]).toMatchObject({
        amount: 1.25,
        txType: 'DONATION_RECEIVED',
        organization: { id: orgA },
        donation: { note: 'For the ward', recipient: null },
      });
      expect(JSON.stringify(theirs)).not.toContain('KTB-VOL');
      const events = await db.query(
        "SELECT actor_id FROM audit_events WHERE event_type='CREDITS_DONATED'",
      );
      expect(events).toEqual([{ actor_id: volunteer }]);
    });

    it('gives across organizations into an approved community pool', async () => {
      const sent = await donations.donate(orgA, volunteer, gift(2, { poolId: pool }));
      expect(sent.recipient).toMatchObject({ type: 'POOL', id: pool, name: 'Elder care pool' });
      const [row] = await db.query(
        'SELECT balance_credits::float AS balance FROM community_credit_pools WHERE id=$1',
        [pool],
      );
      expect(row.balance).toBe(2);
      const [leg] = await db.query(
        "SELECT pool_id, wallet_id, balance_after::float AS after FROM time_credit_ledger WHERE donation_id=$1 AND tx_type='DONATION_RECEIVED'",
        [sent.id],
      );
      expect(leg).toEqual({ pool_id: pool, wallet_id: null, after: 2 });
      const listed = await donations.listPools();
      expect(listed.data).toEqual([
        expect.objectContaining({
          id: pool,
          balanceCredits: 2,
          organization: { id: orgB, name: expect.any(String) },
        }),
      ]);

      await db.query("UPDATE community_credit_pools SET status='CLOSED' WHERE id=$1", [pool]);
      await expect(donations.donate(orgA, volunteer, gift(1, { poolId: pool }))).rejects.toThrow(
        'not accepting credits',
      );
      expect((await donations.listPools()).data).toEqual([]);
    });

    it('refuses unverified, unknown and self recipients, overspending and frozen wallets', async () => {
      await db.query('DELETE FROM verified_identities WHERE user_id=$1', [otherVolunteer]);
      await expect(donations.donate(orgA, volunteer, toMember(1))).rejects.toThrow(
        'No verified member',
      );
      await verify(otherVolunteer);
      await expect(
        donations.donate(orgA, volunteer, toMember(1, { recipientMembershipNumber: 'KTB-NONE' })),
      ).rejects.toThrow('No verified member');
      await expect(
        donations.donate(orgA, volunteer, toMember(1, { recipientMembershipNumber: 'KTB-VOL' })),
      ).rejects.toThrow('cannot give credits to yourself');
      await expect(
        donations.donate(orgA, volunteer, toMember(1, { poolId: pool })),
      ).rejects.toThrow('Choose one recipient');
      await expect(donations.donate(orgA, volunteer, toMember(3.01))).rejects.toThrow(
        'You have 3 credits',
      );
      await expect(donations.donate(orgA, coordinator, toMember(1))).rejects.toThrow(
        'You have 0 credits',
      );

      await fund(otherVolunteer, 0);
      await db.query("UPDATE universal_time_wallets SET status='FROZEN' WHERE user_id=$1", [
        otherVolunteer,
      ]);
      await expect(donations.donate(orgA, volunteer, toMember(1))).rejects.toThrow(
        'cannot receive credits right now',
      );
      await db.query("UPDATE universal_time_wallets SET status='FROZEN' WHERE user_id=$1", [
        volunteer,
      ]);
      await expect(donations.donate(orgA, volunteer, gift(1, { poolId: pool }))).rejects.toThrow(
        'wallet is frozen',
      );
      expect(await balance(volunteer)).toBe(3);
      expect(await db.query('SELECT id FROM credit_donations')).toEqual([]);
    });

    it('lets only one of two simultaneous gifts spend the same credits', async () => {
      await fund(volunteer, 1);
      const results = await race(
        [
          () => donations.donate(orgA, volunteer, toMember(0.75)),
          () => donations.donate(orgA, volunteer, gift(0.75, { poolId: pool })),
        ],
        'universal_time_wallets',
        await walletOf(volunteer),
      );
      expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
      const failure = results.find((r) => r.status === 'rejected') as PromiseRejectedResult;
      expect(failure.reason.message).toContain('You have 0.25 credits');
      expect(await balance(volunteer)).toBe(0.25);
      const [{ total }] = await db.query(
        'SELECT sum(amount)::float AS total FROM time_credit_ledger WHERE donation_id IS NOT NULL',
      );
      expect(total).toBe(0);
    });

    it('does not deadlock when two members give to each other at once', async () => {
      await fund(otherVolunteer, 2);
      const first = [await walletOf(volunteer), await walletOf(otherVolunteer)].sort()[0];
      const results = await race(
        [
          () => donations.donate(orgA, volunteer, toMember(1)),
          () =>
            donations.donate(
              orgA,
              otherVolunteer,
              gift(0.5, { recipientOrganizationId: orgA, recipientMembershipNumber: 'KTB-VOL' }),
            ),
        ],
        'universal_time_wallets',
        first,
      );
      expect(results.map((r) => r.status)).toEqual(['fulfilled', 'fulfilled']);
      expect(await balance(volunteer)).toBe(2.5);
      expect(await balance(otherVolunteer)).toBe(2.5);
    });
  });

  describe('credit spending and reviewed corrections', () => {
    let controls: CreditControlsService;
    let admin: string;
    let source: string;
    let wallet: string;
    let completedRequest: string;
    const amount = (credits = 0.5) => ({
      amount: credits,
      idempotencyKey: randomUUID(),
      reason: 'Verified assistance funding',
    });
    const resolution = (decision: 'RELEASE' | 'CORRECT' = 'RELEASE') => ({
      decision,
      resolution: 'Evidence reviewed and decision authorized',
    });
    const open = (credits = 0.5) =>
      controls.openReview(orgA, coordinator, { ...amount(credits), sourceEntryId: source });
    const balances = async () =>
      (
        await db.query(
          'SELECT balance_credits::float AS balance, frozen_credits::float AS frozen FROM universal_time_wallets WHERE id=$1',
          [wallet],
        )
      )[0];

    beforeEach(async () => {
      controls = new CreditControlsService(db, audit);
      admin = await id("INSERT INTO users(phone_e164) VALUES('+919000000088') RETURNING id");
      const membership = await id(
        "INSERT INTO organization_memberships(organization_id,user_id,status) VALUES($1,$2,'APPROVED') RETURNING id",
        [orgA, admin],
      );
      await db.query(
        "INSERT INTO membership_role_grants(membership_id,role,granted_by) VALUES($1,'MUNICIPALITY_ADMIN',$2)",
        [membership, coordinator],
      );
      completedRequest = await request();
      const assignment = await offer(completedRequest);
      const entry = await db.transaction((m) =>
        ledger.postServiceEarning(m, {
          volunteerUserId: volunteer,
          organizationId: orgA,
          serviceRequestId: completedRequest,
          volunteerAssignmentId: assignment,
          minutes: 60,
          policy: { baseCreditRateHourly: 1, creditMultiplier: 1, allowPartialHours: true },
        }),
      );
      source = entry!.id;
      wallet = entry!.walletId!;
      await db.query("UPDATE service_requests SET status='COMPLETED' WHERE id=$1", [
        completedRequest,
      ]);
    });

    it('preserves free assistance without any debit, and funds only by explicit member consent', async () => {
      expect(await db.query('SELECT id FROM credit_operations')).toHaveLength(0);
      expect(await balances()).toEqual({ balance: 1, frozen: 0 });
      // The creator can voluntarily fund the service using only their own credits.
      await db.query('UPDATE service_requests SET created_by_user_id=$2 WHERE id=$1', [
        completedRequest,
        volunteer,
      ]);
      const dto = amount();
      const result = await controls.spend(orgA, volunteer, completedRequest, dto);
      expect(result).toMatchObject({ kind: 'ASSISTANCE_SPENT', replayed: false });
      expect(await balances()).toEqual({ balance: 0.5, frozen: 0 });
      expect((await controls.spend(orgA, volunteer, completedRequest, dto)).replayed).toBe(true);
      await expect(
        controls.spend(orgA, volunteer, completedRequest, { ...dto, amount: 0.2 }),
      ).rejects.toThrow('different operation');
      await expect(controls.spend(orgA, volunteer, completedRequest, amount())).rejects.toThrow(
        'already been funded',
      );
      const history = await ledger.listMyTransactions(volunteer);
      expect(history.data[0]).toMatchObject({
        txType: 'ASSISTANCE_SPENT',
        amount: -0.5,
        operationId: result.id,
      });
      await expect(
        db.query('UPDATE credit_operations SET amount=1 WHERE id=$1', [result.id]),
      ).rejects.toThrow('append-only');
    });

    it('requires completed service, verified funding limits, request privacy and current pool authority', async () => {
      await expect(controls.spend(orgA, volunteer, completedRequest, amount())).rejects.toThrow(
        'recipient or request creator',
      );
      await db.query('UPDATE service_requests SET created_by_user_id=$2 WHERE id=$1', [
        completedRequest,
        volunteer,
      ]);
      await expect(controls.spend(orgA, volunteer, completedRequest, amount(1.01))).rejects.toThrow(
        'exceeds verified',
      );
      await expect(controls.spend(orgB, volunteer, completedRequest, amount())).rejects.toThrow(
        'not found',
      );
      await db.query("UPDATE service_requests SET status='IN_PROGRESS' WHERE id=$1", [
        completedRequest,
      ]);
      await expect(controls.spend(orgA, volunteer, completedRequest, amount())).rejects.toThrow(
        'completed assistance',
      );
      const pool = await donations.createPool(orgA, admin, { name: 'Assistance fund' });
      await expect(
        controls.spend(orgA, coordinator, completedRequest, { ...amount(), poolId: pool.id }),
      ).rejects.toThrow('authority');
      expect(await balances()).toEqual({ balance: 1, frozen: 0 });
    });

    it('shows what the help earned to the member helped and to staff, never to other members', async () => {
      // A member who neither received the help nor asked for it learns nothing.
      await expect(controls.fundingSummary(orgA, volunteer, completedRequest)).rejects.toThrow(
        'not found',
      );
      expect(await controls.fundingSummary(orgA, admin, completedRequest)).toMatchObject({
        verifiedCredits: 1,
        funding: null,
      });
      await db.query('UPDATE service_requests SET created_by_user_id=$2 WHERE id=$1', [
        completedRequest,
        volunteer,
      ]);
      expect(await controls.fundingSummary(orgA, volunteer, completedRequest)).toMatchObject({
        status: 'COMPLETED',
        verifiedCredits: 1,
        funding: null,
      });
      await controls.spend(orgA, volunteer, completedRequest, amount());
      expect(await controls.fundingSummary(orgA, volunteer, completedRequest)).toMatchObject({
        funding: { amount: 0.5, source: 'Voluntary member contribution' },
      });
      await expect(controls.fundingSummary(orgB, volunteer, completedRequest)).rejects.toThrow();
    });

    it('spends donated pool credits once and never pays the volunteer twice', async () => {
      const pool = await donations.createPool(orgA, admin, { name: 'Assistance fund' });
      await donations.donate(orgA, volunteer, {
        amount: 1,
        poolId: pool.id,
        idempotencyKey: randomUUID(),
      });
      const dto = { ...amount(0.75), poolId: pool.id };
      await controls.spend(orgA, admin, completedRequest, dto);
      expect((await controls.spend(orgA, admin, completedRequest, dto)).replayed).toBe(true);
      expect(
        (await db.getRepository(CommunityCreditPool).findOneByOrFail({ id: pool.id }))
          .balanceCredits,
      ).toBe(0.25);
      expect(
        await db.query("SELECT id FROM time_credit_ledger WHERE tx_type='SERVICE_EARNED'"),
      ).toHaveLength(1);
      const [{ total }] = await db.query(
        "SELECT sum(amount)::float AS total FROM time_credit_ledger WHERE tx_type='ASSISTANCE_SPENT'",
      );
      expect(total).toBe(-0.75);
    });

    it('rejects another organization’s pool and inactive pools without spending', async () => {
      const pool = await donations.createPool(orgB, admin, { name: 'Other fund' });
      await expect(
        controls.spend(orgA, admin, completedRequest, { ...amount(), poolId: pool.id }),
      ).rejects.toThrow('Pool not found');
      const own = await donations.createPool(orgA, admin, { name: 'Closed fund' });
      await db.query("UPDATE community_credit_pools SET status='CLOSED' WHERE id=$1", [own.id]);
      await expect(
        controls.spend(orgA, admin, completedRequest, { ...amount(), poolId: own.id }),
      ).rejects.toThrow('frozen or closed');
    });

    it('holds disputed credits, requires investigation and independently releases them', async () => {
      const dto = { ...amount(), sourceEntryId: source };
      const review = await controls.openReview(orgA, coordinator, dto);
      expect((await controls.openReview(orgA, coordinator, dto)).replayed).toBe(true);
      expect(await balances()).toEqual({ balance: 0.5, frozen: 0.5 });
      await expect(
        db.query(
          `INSERT INTO time_credit_ledger(wallet_id,amount,balance_after,held,tx_type,originating_org_id,review_id,frozen_delta)
         VALUES($1,0.1,0.6,false,'FRAUD_RELEASED',$2,$3,0)`,
          [wallet, orgA, review.id],
        ),
      ).rejects.toThrow('chk_ledger_control_movement');
      await expect(controls.resolve(orgA, admin, review.id, resolution())).rejects.toThrow(
        'investigate first',
      );
      await expect(
        controls.investigate(orgA, admin, review.id, {
          investigation: 'Reviewed source documents',
        }),
      ).rejects.toThrow('authority');
      await controls.investigate(orgA, coordinator, review.id, {
        investigation: 'Reviewed source documents',
      });
      await expect(controls.resolve(orgA, coordinator, review.id, resolution())).rejects.toThrow(
        'authority',
      );
      await controls.resolve(orgA, admin, review.id, resolution());
      expect((await controls.resolve(orgA, admin, review.id, resolution())).replayed).toBe(true);
      expect(await balances()).toEqual({ balance: 1, frozen: 0 });
      expect((await controls.listReviews(orgA, coordinator)).data).toHaveLength(1);
      await expect(controls.listReviews(orgA, volunteer)).rejects.toThrow('authority');
      const original = await db
        .getRepository(TimeCreditLedgerEntry)
        .findOneByOrFail({ id: source });
      expect(original.amount).toBe(1);
    });

    it('corrects held credits with a compensating entry and preserves the immutable original', async () => {
      const review = await open();
      await controls.investigate(orgA, coordinator, review.id, {
        investigation: 'Evidence confirms fraudulent minutes',
      });
      await controls.resolve(orgA, admin, review.id, resolution('CORRECT'));
      expect(await balances()).toEqual({ balance: 0.5, frozen: 0 });
      await expect(controls.resolve(orgA, admin, review.id, resolution())).rejects.toThrow(
        'already resolved',
      );
      const [row] = await db.query(
        "SELECT amount::float, frozen_delta::float, held FROM time_credit_ledger WHERE tx_type='CREDIT_CORRECTED'",
      );
      expect(row).toEqual({ amount: -0.5, frozen_delta: -0.5, held: true });
      await expect(
        db.query('UPDATE time_credit_ledger SET amount=2 WHERE id=$1', [source]),
      ).rejects.toThrow('append-only');
      await expect(open(0.75)).rejects.toThrow('undisputed source');
    });

    it('denies wrong-tenant cases, over-holds, own-credit reviews and self-authorization', async () => {
      await expect(
        controls.openReview(orgB, coordinator, { ...amount(), sourceEntryId: source }),
      ).rejects.toThrow('authority');
      await expect(open(1.01)).rejects.toThrow('undisputed source');
      await expect(open(-1)).rejects.toThrow('hundredths');
      await db.query(
        "INSERT INTO membership_role_grants(membership_id,role,granted_by) VALUES($1,'COORDINATOR',$2)",
        [memberA, coordinator],
      );
      await expect(
        controls.openReview(orgA, volunteer, { ...amount(), sourceEntryId: source }),
      ).rejects.toThrow('own credits');
      const review = await open();
      await controls.investigate(orgA, coordinator, review.id, {
        investigation: 'Reviewed all source documents',
      });
      const coordMembership = (
        await db.query(
          'SELECT id FROM organization_memberships WHERE user_id=$1 AND organization_id=$2',
          [coordinator, orgA],
        )
      )[0].id;
      await db.query(
        "INSERT INTO membership_role_grants(membership_id,role,granted_by) VALUES($1,'MUNICIPALITY_ADMIN',$2)",
        [coordMembership, admin],
      );
      await expect(controls.resolve(orgA, coordinator, review.id, resolution())).rejects.toThrow(
        'different administrator',
      );
      await expect(controls.resolve(orgB, admin, review.id, resolution())).rejects.toThrow(
        'authority',
      );
    });

    it('does not release a fraud hold while the owner is suspended', async () => {
      const review = await open();
      await controls.investigate(orgA, coordinator, review.id, {
        investigation: 'Reviewed all source documents',
      });
      await db.query("UPDATE users SET status='SUSPENDED' WHERE id=$1", [volunteer]);
      await expect(controls.resolve(orgA, admin, review.id, resolution())).rejects.toThrow(
        'restricted',
      );
      expect(await balances()).toEqual({ balance: 0.5, frozen: 0.5 });
      await db.query("UPDATE users SET status='ACTIVE' WHERE id=$1", [volunteer]);
      await controls.resolve(orgA, admin, review.id, resolution());
      expect(await balances()).toEqual({ balance: 1, frozen: 0 });
    });

    it('releases only reinstated, locally earned frozen credits and preserves fraud holds', async () => {
      await open(0.25);
      await db.query("UPDATE users SET status='SUSPENDED' WHERE id=$1", [volunteer]);
      const req = await request();
      const assignment = await offer(req);
      await db.transaction((m) =>
        ledger.postServiceEarning(m, {
          volunteerUserId: volunteer,
          organizationId: orgA,
          serviceRequestId: req,
          volunteerAssignmentId: assignment,
          minutes: 60,
          policy: { baseCreditRateHourly: 1, creditMultiplier: 1, allowPartialHours: true },
        }),
      );
      expect(await balances()).toEqual({ balance: 0.75, frozen: 1.25 });
      const dto = amount(1);
      await expect(controls.releaseFrozen(orgA, admin, volunteer, dto)).rejects.toThrow(
        'restricted',
      );
      await db.query("UPDATE users SET status='ACTIVE' WHERE id=$1", [volunteer]);
      await controls.releaseFrozen(orgA, admin, volunteer, dto);
      expect((await controls.releaseFrozen(orgA, admin, volunteer, dto)).replayed).toBe(true);
      expect(await balances()).toEqual({ balance: 1.75, frozen: 0.25 });
      await expect(controls.releaseFrozen(orgA, admin, volunteer, amount(0.01))).rejects.toThrow(
        'held earnings',
      );
      await expect(
        controls.releaseFrozen(orgA, admin, volunteer, { ...dto, amount: 0.5 }),
      ).rejects.toThrow('different operation');
    });

    it('serializes two holds on one source and prevents double correction', async () => {
      const results = await race(
        [() => open(0.75), () => open(0.75)],
        'universal_time_wallets',
        wallet,
      );
      expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
      expect(await balances()).toEqual({ balance: 0.25, frozen: 0.75 });
      const review = (await db.query('SELECT id FROM credit_reviews'))[0];
      await controls.investigate(orgA, coordinator, review.id, {
        investigation: 'Reviewed all source documents',
      });
      const decisions = await race(
        [
          () => controls.resolve(orgA, admin, review.id, resolution('CORRECT')),
          () => controls.resolve(orgA, admin, review.id, resolution('CORRECT')),
        ],
        'credit_reviews',
        review.id,
      );
      expect(decisions.map((r) => r.status)).toEqual(['fulfilled', 'fulfilled']);
      expect(
        await db.query("SELECT id FROM time_credit_ledger WHERE tx_type='CREDIT_CORRECTED'"),
      ).toHaveLength(1);
    });

    it('serializes spending and donations against the same balance', async () => {
      await db.query('UPDATE service_requests SET created_by_user_id=$2 WHERE id=$1', [
        completedRequest,
        volunteer,
      ]);
      const pool = await donations.createPool(orgA, admin, { name: 'Donation fund' });
      const results = await race(
        [
          () => controls.spend(orgA, volunteer, completedRequest, amount(0.75)),
          () =>
            donations.donate(orgA, volunteer, {
              amount: 0.75,
              poolId: pool.id,
              idempotencyKey: randomUUID(),
            }),
        ],
        'universal_time_wallets',
        wallet,
      );
      expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
      expect(await balances()).toEqual({ balance: 0.25, frozen: 0 });
    });

    it('rolls back holds and spending when audit recording fails after insertion', async () => {
      const realLog = audit.logEvent.bind(audit);
      jest.spyOn(audit, 'logEvent').mockImplementation(async (input, manager) => {
        const event = await realLog(input, manager);
        if (['CREDIT_REVIEW_OPENED', 'ASSISTANCE_CREDITS_SPENT'].includes(input.eventType))
          throw new Error('late credit audit failure');
        return event;
      });
      await expect(open()).rejects.toThrow('late credit audit failure');
      await db.query('UPDATE service_requests SET created_by_user_id=$2 WHERE id=$1', [
        completedRequest,
        volunteer,
      ]);
      await expect(controls.spend(orgA, volunteer, completedRequest, amount())).rejects.toThrow(
        'late credit audit failure',
      );
      expect(await balances()).toEqual({ balance: 1, frozen: 0 });
      expect(await db.query('SELECT id FROM credit_reviews')).toHaveLength(0);
      expect(await db.query('SELECT id FROM credit_operations')).toHaveLength(0);
    });

    it('traces transferred disputed credits into a pool, caps holds, and resolves descendants first', async () => {
      const pool = await donations.createPool(orgA, admin, { name: 'Traceable pool' });
      const donation = await donations.donate(orgA, volunteer, {
        amount: 1,
        poolId: pool.id,
        idempotencyKey: randomUUID(),
      });
      const parent = await open(1);
      expect(Number(parent.held_amount)).toBe(0);
      const [received] = await db.query(
        "SELECT id FROM time_credit_ledger WHERE donation_id=$1 AND tx_type='DONATION_RECEIVED'",
        [donation.id],
      );
      expect((await controls.downstreamTransfers(orgA, coordinator, parent.id)).data).toEqual([
        expect.objectContaining({ source_entry_id: received.id, review_organization_id: orgA }),
      ]);
      const child = await controls.openReview(orgA, coordinator, {
        ...amount(1),
        sourceEntryId: received.id,
        parentReviewId: parent.id,
      });
      const account = await db.getRepository(CommunityCreditPool).findOneByOrFail({ id: pool.id });
      expect(account.balanceCredits).toBe(0);
      expect(account.frozenCredits).toBe(1);
      const history = await controls.poolHistory(orgA, coordinator, pool.id);
      expect(Number(history.frozen_credits)).toBe(1);
      expect(history.total).toBe(2);
      await expect(controls.poolHistory(orgA, volunteer, pool.id)).rejects.toThrow('authority');
      await expect(
        controls.openReview(orgA, coordinator, {
          ...amount(0.01),
          sourceEntryId: received.id,
          parentReviewId: parent.id,
        }),
      ).rejects.toThrow('unallocated');
      await controls.investigate(orgA, coordinator, parent.id, {
        investigation: 'Matched the source credit and the actual donation',
      });
      await controls.investigate(orgA, coordinator, child.id, {
        investigation: 'Matched the source credit and the actual donation',
      });
      await expect(controls.resolve(orgA, admin, parent.id, resolution('CORRECT'))).rejects.toThrow(
        'downstream',
      );
      await controls.resolve(orgA, admin, child.id, resolution('CORRECT'));
      await controls.resolve(orgA, admin, parent.id, resolution('CORRECT'));
      expect(await balances()).toEqual({ balance: 0, frozen: 0 });
      expect(
        (await db.getRepository(CommunityCreditPool).findOneByOrFail({ id: pool.id }))
          .frozenCredits,
      ).toBe(0);
      expect(
        await db.query("SELECT id FROM time_credit_ledger WHERE tx_type='CREDIT_CORRECTED'"),
      ).toHaveLength(1);
    });

    it('never holds more than unspent funds and rejects an unrelated downstream source', async () => {
      const pool = await donations.createPool(orgA, admin, { name: 'Partial transfer' });
      await donations.donate(orgA, volunteer, {
        amount: 0.75,
        poolId: pool.id,
        idempotencyKey: randomUUID(),
      });
      const parent = await open(1);
      expect(Number(parent.held_amount)).toBe(0.25);
      expect(await balances()).toEqual({ balance: 0, frozen: 0.25 });
      await expect(
        controls.openReview(orgA, coordinator, {
          ...amount(0.75),
          sourceEntryId: source,
          parentReviewId: parent.id,
        }),
      ).rejects.toThrow('not a downstream');
      await expect(controls.releaseFrozen(orgA, admin, volunteer, amount(0.25))).rejects.toThrow(
        'held earnings',
      );
    });

    it('checks active restrictions even when the account status still says ACTIVE', async () => {
      await db.query(
        "INSERT INTO global_account_restrictions(user_id,restriction_type,reason_code,authorized_by) VALUES($1,'TEMPORARY_SUSPENSION','REVIEW',$2)",
        [volunteer, admin],
      );
      await db.query('UPDATE service_requests SET created_by_user_id=$2 WHERE id=$1', [
        completedRequest,
        volunteer,
      ]);
      await expect(controls.spend(orgA, volunteer, completedRequest, amount())).rejects.toThrow(
        'active account',
      );
      const pool = await donations.createPool(orgA, admin, { name: 'Restricted gifts' });
      await expect(
        donations.donate(orgA, volunteer, {
          amount: 0.5,
          poolId: pool.id,
          idempotencyKey: randomUUID(),
        }),
      ).rejects.toThrow('wallet is frozen');
      expect(await balances()).toEqual({ balance: 1, frozen: 0 });
      const req = await request();
      const assignment = await offer(req);
      await db.transaction((m) =>
        ledger.postServiceEarning(m, {
          volunteerUserId: volunteer,
          organizationId: orgA,
          serviceRequestId: req,
          volunteerAssignmentId: assignment,
          minutes: 60,
          policy: { baseCreditRateHourly: 1, creditMultiplier: 1, allowPartialHours: true },
        }),
      );
      expect(await balances()).toEqual({ balance: 1, frozen: 1 });
    });

    it('allows only global authority to freeze and restore wallets, preserving all balances', async () => {
      const dto = {
        status: 'FROZEN' as const,
        reason: 'Pending global account review',
        idempotencyKey: randomUUID(),
      };
      await expect(controls.changeWalletStatus(orgA, admin, volunteer, dto)).rejects.toThrow(
        'authority',
      );
      const [membership] = await db.query(
        'SELECT id FROM organization_memberships WHERE user_id=$1',
        [admin],
      );
      await db.query(
        "INSERT INTO membership_role_grants(membership_id,role,granted_by) VALUES($1,'SUPER_ADMIN',$2)",
        [membership.id, coordinator],
      );
      await controls.changeWalletStatus(orgA, admin, volunteer, dto);
      expect((await controls.changeWalletStatus(orgA, admin, volunteer, dto)).replayed).toBe(true);
      await expect(
        controls.changeWalletStatus(orgA, admin, volunteer, { ...dto, status: 'ACTIVE' }),
      ).rejects.toThrow('different change');
      const pool = await donations.createPool(orgA, admin, { name: 'Frozen donation target' });
      await expect(
        donations.donate(orgA, volunteer, {
          amount: 0.5,
          poolId: pool.id,
          idempotencyKey: randomUUID(),
        }),
      ).rejects.toThrow('wallet is frozen');
      await db.query("UPDATE users SET status='PERMANENTLY_BANNED' WHERE id=$1", [volunteer]);
      const restore = { ...dto, status: 'ACTIVE' as const, idempotencyKey: randomUUID() };
      await expect(controls.changeWalletStatus(orgA, admin, volunteer, restore)).rejects.toThrow(
        'restricted',
      );
      await db.query("UPDATE users SET status='ACTIVE' WHERE id=$1", [volunteer]);
      await controls.changeWalletStatus(orgA, admin, volunteer, restore);
      expect(await balances()).toEqual({ balance: 1, frozen: 0 });
      expect(
        await db.query("SELECT id FROM audit_events WHERE event_type='TIME_WALLET_STATUS_CHANGED'"),
      ).toHaveLength(2);
    });

    it('reviews already-frozen earnings without double-moving funds or allowing release around the hold', async () => {
      await db.query("UPDATE users SET status='SUSPENDED' WHERE id=$1", [volunteer]);
      const req = await request();
      const assignment = await offer(req);
      const earned = await db.transaction((m) =>
        ledger.postServiceEarning(m, {
          volunteerUserId: volunteer,
          organizationId: orgA,
          serviceRequestId: req,
          volunteerAssignmentId: assignment,
          minutes: 60,
          policy: { baseCreditRateHourly: 1, creditMultiplier: 1, allowPartialHours: true },
        }),
      );
      const review = await controls.openReview(orgA, coordinator, {
        ...amount(0.5),
        sourceEntryId: earned!.id,
      });
      expect(Number(review.held_amount)).toBe(0.5);
      expect(Number(review.pre_frozen_amount)).toBe(0.5);
      expect(await balances()).toEqual({ balance: 1, frozen: 1 });
      await db.query("UPDATE users SET status='ACTIVE' WHERE id=$1", [volunteer]);
      await expect(controls.releaseFrozen(orgA, admin, volunteer, amount(1))).rejects.toThrow(
        'held earnings',
      );
      await controls.releaseFrozen(orgA, admin, volunteer, amount(0.5));
      expect(await balances()).toEqual({ balance: 1.5, frozen: 0.5 });
      await controls.investigate(orgA, coordinator, review.id, {
        investigation: 'The frozen service earning is fraudulent',
      });
      await controls.resolve(orgA, admin, review.id, resolution('CORRECT'));
      expect(await balances()).toEqual({ balance: 1.5, frozen: 0 });
      await expect(controls.releaseFrozen(orgA, admin, volunteer, amount(0.01))).rejects.toThrow(
        'held earnings',
      );
      // A partly released earning is still reviewed through its original source.
      const second = await controls.openReview(orgA, coordinator, {
        ...amount(0.5),
        sourceEntryId: earned!.id,
      });
      expect(Number(second.pre_frozen_amount)).toBe(0);
      expect(await balances()).toEqual({ balance: 1, frozen: 0.5 });
    });

    it('scopes staff wallet histories to approved local members and local credit origins', async () => {
      const req = await request(undefined, orgB);
      const assignment = await offer(req, memberB, orgB);
      await db.transaction((m) =>
        ledger.postServiceEarning(m, {
          volunteerUserId: volunteer,
          organizationId: orgB,
          serviceRequestId: req,
          volunteerAssignmentId: assignment,
          minutes: 120,
          policy: { baseCreditRateHourly: 1, creditMultiplier: 1, allowPartialHours: true },
        }),
      );
      const history = await controls.walletHistory(orgA, coordinator, volunteer);
      expect(history.total).toBe(1);
      expect(history.data[0].id).toBe(source);
      expect(history.wallet?.balanceCredits).toBe(3);
      await expect(controls.walletHistory(orgA, volunteer, otherVolunteer)).rejects.toThrow(
        'authority',
      );
      await expect(controls.walletHistory(orgA, coordinator, randomUUID())).rejects.toThrow(
        'Member not found',
      );
      await db.query("UPDATE organization_memberships SET status='APPLIED' WHERE id=$1", [memberA]);
      await expect(controls.walletHistory(orgA, coordinator, volunteer)).rejects.toThrow(
        'Member not found',
      );
    });

    it('shows verified funding totals and a recorded contribution without exposing the payer', async () => {
      const before = await controls.fundingSummary(orgA, coordinator, completedRequest);
      expect(before).toMatchObject({ verifiedCredits: 1, status: 'COMPLETED', funding: null });
      const pool = await donations.createPool(orgA, admin, { name: 'Dashboard fund' });
      await donations.donate(orgA, volunteer, {
        amount: 1,
        poolId: pool.id,
        idempotencyKey: randomUUID(),
      });
      await controls.spend(orgA, admin, completedRequest, { ...amount(0.5), poolId: pool.id });
      const after = await controls.fundingSummary(orgA, coordinator, completedRequest);
      expect(after.funding).toMatchObject({ amount: 0.5, source: 'Dashboard fund' });
      expect(after.funding).not.toHaveProperty('actor_id');
      // A member who neither received nor made the request is not told it exists.
      await expect(controls.fundingSummary(orgA, volunteer, completedRequest)).rejects.toThrow(
        'not found',
      );
    });

    it('applies signed HTTP authentication, real role guards and strict DTO validation to credit controls', async () => {
      const jwt = new JwtService({ secret: 'disposable-credit-http-test-secret' });
      const fixture = await Test.createTestingModule({
        controllers: [CreditControlsController],
        providers: [
          { provide: CreditControlsService, useValue: controls },
          { provide: AuthorizationService, useValue: authorization },
          { provide: JwtService, useValue: jwt },
          {
            provide: ConfigService,
            useValue: new ConfigService({
              NODE_ENV: 'test',
              JWT_SECRET: 'disposable-credit-http-test-secret',
              AUTH_ALLOW_DEV_HEADERS: 'false',
            }),
          },
          AuthGuard,
          OrganizationAccessGuard,
          RolesGuard,
        ],
      }).compile();
      const app = fixture.createNestApplication();
      app.setGlobalPrefix('api');
      app.useGlobalPipes(
        new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
      );
      await app.init();
      const token = (user: string) =>
        `Bearer ${jwt.sign({ sub: user, roles: ['SUPER_ADMIN'], isSuperAdmin: true })}`;
      const base = `/api/organizations/${orgA}`;
      try {
        await httpRequest(app.getHttpServer()).get(`${base}/credit-reviews`).expect(401);
        await httpRequest(app.getHttpServer())
          .get(`${base}/credit-reviews`)
          .set('Authorization', token(volunteer))
          .expect(403);
        await httpRequest(app.getHttpServer())
          .get(`${base}/wallets/${volunteer}/transactions`)
          .set('Authorization', token(coordinator))
          .expect(200);
        await httpRequest(app.getHttpServer())
          .get(`${base}/wallets/${volunteer}/transactions`)
          .set('Authorization', token(otherVolunteer))
          .expect(403);
        await httpRequest(app.getHttpServer())
          .get(`${base}/requests/${completedRequest}/credit-funding`)
          .set('Authorization', token(coordinator))
          .expect(200);
        await httpRequest(app.getHttpServer())
          .post(`${base}/credit-reviews`)
          .set('Authorization', token(coordinator))
          .send({ ...amount(0.001), sourceEntryId: source })
          .expect(400);
        await httpRequest(app.getHttpServer())
          .post(`${base}/credit-reviews`)
          .set('Authorization', token(coordinator))
          .send({ ...amount(), sourceEntryId: source, walletId: wallet })
          .expect(400);
        const opened = await httpRequest(app.getHttpServer())
          .post(`${base}/credit-reviews`)
          .set('Authorization', token(coordinator))
          .send({ ...amount(), sourceEntryId: source })
          .expect(201);
        const path = `${base}/credit-reviews/${opened.body.id}`;
        await httpRequest(app.getHttpServer())
          .post(`${path}/resolution`)
          .set('Authorization', token(coordinator))
          .send(resolution())
          .expect(403);
        await httpRequest(app.getHttpServer())
          .post(`${path}/investigation`)
          .set('Authorization', token(coordinator))
          .send({ investigation: 'Reviewed the HTTP verification evidence' })
          .expect(201);
        await httpRequest(app.getHttpServer())
          .post(`${path}/resolution`)
          .set('Authorization', token(admin))
          .send(resolution())
          .expect(201);
        await httpRequest(app.getHttpServer())
          .post(`${base}/wallets/${volunteer}/status`)
          .set('Authorization', token(admin))
          .send({ status: 'FROZEN', reason: 'HTTP role test', idempotencyKey: randomUUID() })
          .expect(403);
        const [membership] = await db.query(
          'SELECT id FROM organization_memberships WHERE user_id=$1',
          [admin],
        );
        await db.query(
          "UPDATE membership_role_grants SET status='REVOKED' WHERE membership_id=$1",
          [membership.id],
        );
        await httpRequest(app.getHttpServer())
          .post(`${path}/resolution`)
          .set('Authorization', token(admin))
          .send(resolution())
          .expect(403);
        expect(await balances()).toEqual({ balance: 1, frozen: 0 });
      } finally {
        await app.close();
      }
    });

    it('reverses the new schema only before credit-control records exist', async () => {
      const migration = new CreditControls1729118400010();
      // Account closures redefine the ledger's checks, so they come off first and go back last.
      const closures = new AccountClosures1729118400021();
      const coins = new LoyaltyAndMerchants1729118400023();
      const communityParticipation = new CommunityParticipation1729118400033();
      await db.transaction(async (m) => {
        // Achievement shares reference the loyalty ledger while it exists.
        await communityParticipation.down(m.queryRunner!);
        await coins.down(m.queryRunner!);
        await closures.down(m.queryRunner!);
        await migration.down(m.queryRunner!);
        await migration.up(m.queryRunner!);
        await closures.up(m.queryRunner!);
        await coins.up(m.queryRunner!);
        await communityParticipation.up(m.queryRunner!);
      });
      await open();
      await expect(db.transaction((m) => migration.down(m.queryRunner!))).rejects.toThrow(
        'requires empty',
      );
      expect(await balances()).toEqual({ balance: 0.5, frozen: 0.5 });
    });
  });

  describe('membership applications', () => {
    const memberships = () =>
      new MembershipsService(
        db.getRepository(Organization),
        db.getRepository(User),
        db.getRepository(OrganizationMembership),
        db.getRepository(MembershipRoleGrant),
        db.getRepository(MembershipApproval),
        db.getRepository(MembershipDocument),
        audit,
        authorization,
        new RoleHierarchyService(),
      );
    const applicant = () =>
      id(
        "INSERT INTO users(phone_e164,full_name) VALUES('+919000000099','Test Applicant') RETURNING id",
      );
    const requireFirstAid = () =>
      db.query('UPDATE global_service_definitions SET required_skill_codes = \'["FIRST_AID"]\'');
    const recordApprovedNoc = (membershipId: string) =>
      db.getRepository(MembershipDocument).insert({
        membershipId,
        documentType: 'WARD_NOC',
        storageKey: `test/noc/${membershipId}.pdf`,
        reviewStatus: 'APPROVED',
        reviewedByUserId: coordinator,
        reviewedAt: new Date(),
      });

    it('stores a volunteer application and seeds availability and unverified skills on approval', async () => {
      await requireFirstAid();
      const user = await applicant();
      const applied = await memberships().apply(orgA, user, {
        requestedRole: 'VOLUNTEER' as any,
        notes: 'Evenings near the market',
        volunteer: {
          maxTravelRadiusKm: 2.5,
          availableAtShortNotice: true,
          usualDays: ['SAT', 'SUN'],
          usualTimes: ['EVENING'],
          skillCodes: ['FIRST_AID'],
        },
      });
      const [row] = await db.query(
        'SELECT requested_role, application_notes, application_details FROM organization_memberships WHERE id=$1',
        [applied.id],
      );
      expect(row.requested_role).toBe('VOLUNTEER');
      expect(row.application_notes).toBe('Evenings near the market');
      expect(row.application_details.volunteer.usualDays).toEqual(['SAT', 'SUN']);

      await recordApprovedNoc(applied.id);
      await memberships().approveMembership(orgA, applied.id, coordinator, {});

      const [grant] = await db.query(
        'SELECT role FROM membership_role_grants WHERE membership_id=$1',
        [applied.id],
      );
      expect(grant.role).toBe('VOLUNTEER');
      const [availability] = await db.query(
        'SELECT max_travel_radius_km, is_available_immediate FROM volunteer_availabilities WHERE membership_id=$1',
        [applied.id],
      );
      expect(Number(availability.max_travel_radius_km)).toBe(2.5);
      expect(availability.is_available_immediate).toBe(true);
      const skills = await db.query(
        'SELECT skill_code, status FROM volunteer_skills WHERE membership_id=$1',
        [applied.id],
      );
      expect(skills).toEqual([{ skill_code: 'FIRST_AID', status: 'PENDING_VERIFICATION' }]);
    });

    it('grants the requested help role and leaves no volunteer profile', async () => {
      const user = await applicant();
      const applied = await memberships().apply(orgA, user, { requestedRole: 'CAREGIVER' as any });
      await recordApprovedNoc(applied.id);
      await memberships().approveMembership(orgA, applied.id, coordinator, {});
      const [grant] = await db.query(
        'SELECT role FROM membership_role_grants WHERE membership_id=$1',
        [applied.id],
      );
      expect(grant.role).toBe('CAREGIVER');
      const availability = await db.query(
        'SELECT 1 FROM volunteer_availabilities WHERE membership_id=$1',
        [applied.id],
      );
      expect(availability).toHaveLength(0);
    });

    it('refuses unknown skills and keeps the database checks on requested roles', async () => {
      await requireFirstAid();
      const user = await applicant();
      await expect(
        memberships().apply(orgA, user, {
          requestedRole: 'VOLUNTEER' as any,
          volunteer: { skillCodes: ['SURGERY'] },
        }),
      ).rejects.toThrow('Unknown skill codes: SURGERY');
      await expect(
        db.query(
          "INSERT INTO organization_memberships(organization_id,user_id,requested_role) VALUES($1,$2,'COORDINATOR')",
          [orgA, user],
        ),
      ).rejects.toThrow(/chk_membership_requested_role/);
      await expect(
        db.query(
          "INSERT INTO organization_memberships(organization_id,user_id,application_details) VALUES($1,$2,'[]')",
          [orgA, user],
        ),
      ).rejects.toThrow(/chk_membership_application_details/);
    });
  });

  describe('M6 loyalty and merchants', () => {
    let root: string, admin: string, merchant: string;
    let merchants: MerchantsService;
    const secret = 'm6-disposable-qa-secret-not-for-production';
    const policy = {
      enabled: true,
      coinsPerHour: 60,
      engagementCap: 50,
      campaignCapPerHour: 30,
      milestones: [{ minutes: 60, name: 'First verified hour', coins: 20 }],
    };
    const grant = async (phone: string, role: string) => {
      const user = await id('INSERT INTO users(phone_e164) VALUES($1) RETURNING id', [phone]);
      const member = await id(
        "INSERT INTO organization_memberships(organization_id,user_id,status) VALUES($1,$2,'APPROVED') RETURNING id",
        [orgA, user],
      );
      await db.query(
        'INSERT INTO membership_role_grants(membership_id,role,granted_by) VALUES($1,$2,$3)',
        [member, role, coordinator],
      );
      return user;
    };
    const wallet = async (user = volunteer, org = orgA) =>
      (
        await db.query(
          'SELECT balance_coins::float AS balance,frozen_coins::float AS frozen,status FROM loyalty_wallets WHERE user_id=$1 AND organization_id=$2',
          [user, org],
        )
      )[0];
    const started = async (minutes = 60, member = memberA, org = orgA) => {
      const now = new Date();
      const beginning = new Date(now.getTime() - minutes * 60000);
      const req = await request(beginning.toISOString(), org);
      const assignment = await offer(req, member, org);
      await service.acceptOffer(org, assignment, member, {});
      await service.startAssignment(org, assignment, member, undefined, beginning);
      return { req, assignment, now };
    };
    const paid = async (minutes = 60, member = memberA, org = orgA) => {
      const visit = await started(minutes, member, org);
      await service.finishAssignment(
        org,
        visit.assignment,
        member,
        { minutes },
        undefined,
        visit.now,
      );
      const beneficiary = (
        await db.query('SELECT user_id FROM organization_memberships WHERE id=$1', [
          org === orgA ? beneficiaryA : beneficiaryB,
        ])
      )[0].user_id;
      const context = await authorization.evaluateOrganizationAccess(beneficiary, org);
      await requests.confirmCompletion(
        org,
        visit.req,
        visit.assignment,
        beneficiary,
        context,
        { minutes },
        undefined,
        visit.now,
      );
      return visit;
    };
    const openOffer = async (limit = 5) => {
      const business = await merchants.apply(orgA, merchant, {
        name: 'QA merchant',
        address: 'QA market, shop 1',
        phone: '+919000000066',
      });
      await merchants.decideMerchant(orgA, admin, business.id, 'APPROVED');
      const offer = await merchants.proposeOffer(orgA, merchant, {
        title: 'Merchant-funded discount',
        description: 'Ten percent off a purchase',
        terms: 'Funded by the merchant. One use of this code.',
        coins: 10,
        startsAt: new Date(new Date().getTime() - 3600000).toISOString(),
        endsAt: new Date(new Date().getTime() + 86400000).toISOString(),
        redemptionLimit: limit,
        clientOperationId: randomUUID(),
      });
      await merchants.decideOffer(orgA, admin, offer.id, true);
      return offer;
    };
    const governance = async () => {
      const notifications = new NotificationsService(
        db.getRepository(PushDevice),
        db,
        new PushSender(new ConfigService()),
      );
      const restrictions = new RestrictionsService(
        db,
        notifications,
        audit,
        requests,
        new CreditControlsService(db, audit),
        {} as never,
        loyalty,
      );
      const closures = new ClosuresService(
        db,
        notifications,
        audit,
        restrictions,
        new CreditControlsService(db, audit),
        loyalty,
      );
      return {
        restrictions,
        closures,
        coordinator: await authorization.evaluateOrganizationAccess(coordinator, orgA),
        admin: await authorization.evaluateOrganizationAccess(admin, orgA),
        root: await authorization.evaluateOrganizationAccess(root, orgA),
      };
    };

    beforeEach(async () => {
      root = await grant('+919000000099', 'SUPER_ADMIN');
      admin = await grant('+919000000098', 'MUNICIPALITY_ADMIN');
      merchant = await grant('+919000000097', 'MERCHANT');
      merchants = new MerchantsService(db, loyalty, new ConfigService({ JWT_SECRET: secret }),
        new NotificationsService(db.getRepository(PushDevice), db, new PushSender(new ConfigService())));
      await loyalty.setPolicy(root, policy);
      await loyalty.setProgram(orgA, admin, { enabled: true, leaderboardEnabled: true });
    });

    it('onboards an approved shop owner and resolves only active offers for that shop', async () => {
      const details = {
        membershipId: memberA,
        name: 'QA print shop',
        address: 'QA market, shop 2',
        phone: '+919000000065',
      };
      await expect(merchants.onboard(orgA, merchant, details)).rejects.toThrow();
      const pending = await merchants.onboard(orgA, admin, details);
      expect(pending.status).toBe('PENDING');
      expect((await merchants.onboard(orgA, admin, details)).id).toBe(pending.id);
      await expect(merchants.shopOffers(orgA, merchant, pending.id)).rejects.toThrow();
      await merchants.decideMerchant(orgA, admin, pending.id, 'APPROVED');
      const printable = await merchants.shopQr(orgA, volunteer, pending.id);
      expect(printable.code).toBe(`ktb-shop:${pending.id}`);
      expect(printable.qrSvg).toContain('<svg');
      await expect(merchants.shopQr(orgA, merchant, pending.id)).rejects.toThrow();
      const offer = await openOffer();
      const otherShop = (await merchants.mine(orgA, merchant)).merchant;
      expect(await merchants.shopOffers(orgA, merchant, pending.id)).toMatchObject({
        name: details.name,
        offers: [],
      });
      expect(
        (await merchants.shopOffers(orgA, volunteer, otherShop.id)).offers.map(
          (row: { id: string }) => row.id,
        ),
      ).toEqual([offer.id]);
      await expect(merchants.shopOffers(orgB, volunteer, otherShop.id)).rejects.toThrow();
      await merchants.decideMerchant(orgA, admin, pending.id, 'SUSPENDED');
      await expect(merchants.shopOffers(orgA, merchant, pending.id)).rejects.toThrow();
    });

    it('awards service and a milestone atomically, separately from time credits, once per assignment', async () => {
      const visit = await paid();
      expect(await wallet()).toEqual({ balance: 80, frozen: 0, status: 'ACTIVE' });
      await Promise.all([
        db.transaction((m) => loyalty.awardVerifiedService(m, visit.assignment)),
        db.transaction((m) => loyalty.awardVerifiedService(m, visit.assignment)),
      ]);
      expect(await wallet()).toEqual({ balance: 80, frozen: 0, status: 'ACTIVE' });
      expect(await db.query('SELECT id FROM loyalty_ledger')).toHaveLength(2);
      expect(
        (
          await db.query(
            'SELECT balance_credits::float AS balance FROM universal_time_wallets WHERE user_id=$1',
            [volunteer],
          )
        )[0].balance,
      ).toBe(1);
      const monthly = await ledger.myMonthlyEarnings(volunteer);
      expect(
        monthly.points.reduce(
          (sum: number, row: { credits: string }) => sum + Number(row.credits),
          0,
        ),
      ).toBe(1);
      await paid();
      expect(await wallet()).toEqual({ balance: 140, frozen: 0, status: 'ACTIVE' });
    });

    it('earns coins even when whole-hour time-credit rules yield zero', async () => {
      await db.query('UPDATE global_service_definitions SET allow_partial_hours=false');
      await paid(30);
      expect(await wallet()).toEqual({ balance: 30, frozen: 0, status: 'ACTIVE' });
      expect(
        await db.query("SELECT id FROM time_credit_ledger WHERE tx_type='SERVICE_EARNED'"),
      ).toHaveLength(0);
    });

    it('records disabled service verification without retroactive minting after policy activation', async () => {
      await loyalty.setProgram(orgA, admin, { enabled: false, leaderboardEnabled: false });
      const visit = await paid();
      await loyalty.setProgram(orgA, admin, { enabled: true, leaderboardEnabled: true });
      await db.transaction((m) => loyalty.awardVerifiedService(m, visit.assignment));
      expect(await wallet()).toEqual({ balance: 0, frozen: 0, status: 'ACTIVE' });
    });

    it('does not award unconfirmed or replaced work, and keeps coins local', async () => {
      const visit = await started();
      await expect(
        db.transaction((m) => loyalty.awardVerifiedService(m, visit.assignment)),
      ).rejects.toThrow('confirmed');
      await db.query(
        "UPDATE volunteer_assignments SET status='REPLACED',finished_at=$2,reported_minutes=60 WHERE id=$1",
        [visit.assignment, visit.now],
      );
      await expect(
        db.transaction((m) => loyalty.awardVerifiedService(m, visit.assignment)),
      ).rejects.toThrow('confirmed');
      await paid(60, memberB, orgB);
      expect(await wallet(volunteer, orgB)).toEqual({ balance: 0, frozen: 0, status: 'ACTIVE' });
      expect(await wallet()).toBeUndefined();
    });

    it('rolls back confirmation, both ledgers and coin balances when loyalty audit fails', async () => {
      const visit = await started();
      await service.finishAssignment(
        orgA,
        visit.assignment,
        memberA,
        { minutes: 60 },
        undefined,
        visit.now,
      );
      const original = audit.logEvent.bind(audit);
      jest.spyOn(audit, 'logEvent').mockImplementation(async (event, manager) => {
        if (event.eventType === 'LOYALTY_SERVICE_VERIFIED')
          throw new Error('Forced loyalty audit failure');
        return original(event, manager);
      });
      const beneficiary = (
        await db.query('SELECT user_id FROM organization_memberships WHERE id=$1', [beneficiaryA])
      )[0].user_id;
      const context = await authorization.evaluateOrganizationAccess(beneficiary, orgA);
      await expect(
        requests.confirmCompletion(
          orgA,
          visit.req,
          visit.assignment,
          beneficiary,
          context,
          {},
          undefined,
          visit.now,
        ),
      ).rejects.toThrow('Forced loyalty');
      expect(await db.query('SELECT id FROM loyalty_ledger')).toHaveLength(0);
      expect(await db.query('SELECT id FROM time_credit_ledger')).toHaveLength(0);
      expect(
        (await db.getRepository(VolunteerAssignment).findOneByOrFail({ id: visit.assignment }))
          .confirmedAt,
      ).toBeNull();
    });

    it('requires central policy authority and independent engagement approval within its cap', async () => {
      await expect(loyalty.setPolicy(admin, policy)).rejects.toThrow(ForbiddenException);
      const award = await loyalty.proposeEngagement(orgA, coordinator, {
        userId: volunteer,
        coins: 25,
        reason: 'Verified community participation',
        clientOperationId: randomUUID(),
      });
      await expect(loyalty.decideEngagement(orgA, coordinator, award.id, true)).rejects.toThrow(
        ForbiddenException,
      );
      await loyalty.decideEngagement(orgA, admin, award.id, true);
      await expect(loyalty.decideEngagement(orgA, admin, award.id, true)).rejects.toThrow(
        ConflictException,
      );
      expect(await wallet()).toMatchObject({ balance: 25 });
      await expect(
        loyalty.proposeEngagement(orgA, coordinator, {
          userId: volunteer,
          coins: 51,
          reason: 'Above the central cap',
          clientOperationId: randomUUID(),
        }),
      ).rejects.toThrow(ConflictException);
    });

    it('publishes only independently approved merchant offers, and refuses wrong-community access', async () => {
      const business = await merchants.apply(orgA, merchant, {
        name: 'QA shop',
        address: 'Test community market',
        phone: '+919000000066',
      });
      await expect(
        merchants.decideMerchant(orgA, merchant, business.id, 'APPROVED'),
      ).rejects.toThrow(ForbiddenException);
      expect(await merchants.offers(orgA, volunteer)).toEqual([]);
      await merchants.decideMerchant(orgA, admin, business.id, 'APPROVED');
      await expect(merchants.review(orgB, admin)).rejects.toThrow(ForbiddenException);
      await expect(
        merchants.consume(orgB, merchant, { token: '1234567890123456' }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('records a shop scan once and handles repeat claims and concurrent merchant approvals', async () => {
      await paid();
      const offer = await openOffer();
      const visitId = randomUUID();
      await Promise.all([1,2].map(() => merchants.visit(orgA, volunteer, offer.merchant_id, visitId)));
      const claim = { visitId, offerId: offer.id, clientOperationId: randomUUID() };
      await expect(merchants.claim(orgA, otherVolunteer, claim)).rejects.toThrow(NotFoundException);
      const [one, two] = await Promise.all([
        merchants.claim(orgA, volunteer, claim),
        merchants.claim(orgA, volunteer, { ...claim, clientOperationId: randomUUID() }),
      ]);
      expect(two.id).toBe(one.id);
      expect((await merchants.activeClaim(orgA, volunteer)).claim.id).toBe(one.id);
      expect(await merchants.activity(orgA, merchant)).toMatchObject({
        pending: [{ id: one.id, member_name: expect.any(String) }], visitors: [{ id:visitId }], history: [],
      });
      expect(await db.getRepository(NotificationOutbox).countBy({ type:'SHOP_REWARD_CLAIM',userId:merchant })).toBe(1);
      const stranger = await grant('+919000000096','MERCHANT');
      await expect(merchants.approveClaim(orgA, stranger, one.id)).rejects.toThrow(NotFoundException);
      const approvals = await Promise.all([1,2].map(() => merchants.approveClaim(orgA,merchant,one.id)));
      expect(approvals.filter(r => !r.replayed)).toHaveLength(1);
      expect(await wallet()).toMatchObject({balance:70});
      expect((await merchants.claim(orgA,volunteer,claim)).status).toBe('REDEEMED');
      expect(await merchants.activity(orgA,merchant)).toMatchObject({pending:[], history:[{id:one.id,status:'REDEEMED'}]});
    });

    it('keeps expired and cancelled shop claims in history without spending coins', async () => {
      await paid();
      const offer = await openOffer();
      const visitId = randomUUID();
      await merchants.visit(orgA,volunteer,offer.merchant_id,visitId);
      const request = () => merchants.claim(orgA,volunteer,{ visitId,offerId:offer.id,clientOperationId:randomUUID() });
      const first = await request();
      await merchants.cancel(orgA,volunteer,first.id);
      await expect(merchants.approveClaim(orgA,merchant,first.id)).rejects.toThrow(ConflictException);
      const next = await request();
      await db.query("UPDATE loyalty_redemptions SET expires_at=now()-interval '1 second' WHERE id=$1",[next.id]);
      await expect(merchants.approveClaim(orgA,merchant,next.id)).rejects.toThrow(ConflictException);
      expect(await merchants.activeClaim(orgA,volunteer)).toEqual({claim:null});
      expect((await merchants.activity(orgA,merchant)).history.map((c: { status: string }) => c.status).sort()).toEqual(['CANCELLED','EXPIRED']);
      expect(await wallet()).toMatchObject({balance:80});
    });

    it('uses one debit for simultaneous QR/manual redemption retries and leaves time credits untouched', async () => {
      await paid();
      const offer = await openOffer();
      const operation = { offerId: offer.id, clientOperationId: randomUUID() };
      const issued = await merchants.issue(orgA, volunteer, operation);
      expect(issued.qrSvg).toContain('<svg');
      expect((await merchants.issue(orgA, volunteer, operation)).code).toBe(issued.code);
      const token = createHmac('sha256', secret)
        .update(`loyalty-qr:${issued.id}`)
        .digest('base64url');
      const results = await Promise.all([
        merchants.consume(orgA, merchant, { token: `ktb-loyalty:${token}` }),
        merchants.consume(orgA, merchant, { token: issued.code }),
      ]);
      expect(results.filter((row) => !row.replayed)).toHaveLength(1);
      expect(results.every((row) => row.redeemedAt instanceof Date)).toBe(true);
      expect(await wallet()).toMatchObject({ balance: 70 });
      expect(await db.query("SELECT id FROM loyalty_ledger WHERE tx_type='REDEEMED'")).toHaveLength(
        1,
      );
      expect(
        (
          await db.query(
            'SELECT balance_credits::float AS balance FROM universal_time_wallets WHERE user_id=$1',
            [volunteer],
          )
        )[0].balance,
      ).toBe(1);
      expect((await merchants.status(orgA, volunteer, issued.id)).status).toBe('REDEEMED');
    });

    it('serializes the final promotion slot and rejects cancelled tokens', async () => {
      await paid();
      await paid(60, otherMember);
      const offer = await openOffer(1);
      const one = await merchants.issue(orgA, volunteer, {
        offerId: offer.id,
        clientOperationId: randomUUID(),
      });
      const two = await merchants.issue(orgA, otherVolunteer, {
        offerId: offer.id,
        clientOperationId: randomUUID(),
      });
      const results = await Promise.allSettled([
        merchants.consume(orgA, merchant, { token: one.code }),
        merchants.consume(orgA, merchant, { token: two.code }),
      ]);
      expect(results.filter((row) => row.status === 'fulfilled')).toHaveLength(1);
      expect(
        (await db.query('SELECT redeemed_count FROM merchant_offers WHERE id=$1', [offer.id]))[0]
          .redeemed_count,
      ).toBe(1);
      const pending =
        (await merchants.status(orgA, volunteer, one.id)).status === 'PENDING' ? one : two;
      const owner = pending.id === one.id ? volunteer : otherVolunteer;
      await merchants.cancel(orgA, owner, pending.id);
      await expect(merchants.consume(orgA, merchant, { token: pending.code })).rejects.toThrow(
        ConflictException,
      );
    });

    it('rejects expired codes, wrong merchants and codes from another member without spending', async () => {
      await paid();
      const offer = await openOffer();
      const issued = await merchants.issue(orgA, volunteer, {
        offerId: offer.id,
        clientOperationId: randomUUID(),
      });
      const otherMerchant = await grant('+919000000096', 'MERCHANT');
      await expect(merchants.consume(orgA, otherMerchant, { token: issued.code })).rejects.toThrow(
        NotFoundException,
      );
      await expect(merchants.status(orgA, otherVolunteer, issued.id)).rejects.toThrow(
        NotFoundException,
      );
      await expect(merchants.cancel(orgA, otherVolunteer, issued.id)).rejects.toThrow(
        ConflictException,
      );
      await db.query(
        "UPDATE loyalty_redemptions SET expires_at=now()-interval '1 second' WHERE id=$1",
        [issued.id],
      );
      expect((await merchants.status(orgA, volunteer, issued.id)).status).toBe('EXPIRED');
      await expect(merchants.consume(orgA, merchant, { token: issued.code })).rejects.toThrow(
        ConflictException,
      );
      expect(await wallet()).toMatchObject({ balance: 80 });
    });

    it('rolls back a merchant debit, stock count and receipt when audit fails, then retries safely', async () => {
      await paid();
      const offer = await openOffer(1);
      const issued = await merchants.issue(orgA, volunteer, {
        offerId: offer.id,
        clientOperationId: randomUUID(),
      });
      const original = audit.logEvent.bind(audit);
      const spy = jest.spyOn(audit, 'logEvent').mockImplementation(async (event, manager) => {
        if (event.eventType === 'LOYALTY_REDEEMED')
          throw new Error('Forced redemption audit failure');
        return original(event, manager);
      });
      await expect(merchants.consume(orgA, merchant, { token: issued.code })).rejects.toThrow(
        'Forced redemption',
      );
      expect(await wallet()).toMatchObject({ balance: 80 });
      expect((await merchants.status(orgA, volunteer, issued.id)).status).toBe('PENDING');
      expect(
        (await db.query('SELECT redeemed_count FROM merchant_offers WHERE id=$1', [offer.id]))[0]
          .redeemed_count,
      ).toBe(0);
      spy.mockRestore();
      await merchants.consume(orgA, merchant, { token: issued.code });
      expect(await wallet()).toMatchObject({ balance: 70 });
    });

    it('hides a revoked shop and preserves claims even if its owner is also a Super Admin', async () => {
      await paid();
      const offer = await openOffer();
      const issued = await merchants.issue(orgA, volunteer, {
        offerId: offer.id, clientOperationId: randomUUID(),
      });
      const [grantRow] = await db.query(
        "SELECT g.id, g.membership_id FROM membership_role_grants g JOIN organization_memberships m ON m.id=g.membership_id WHERE m.user_id=$1 AND g.role='MERCHANT'",
        [merchant],
      );
      await db.query(
        "INSERT INTO membership_role_grants(membership_id,role,granted_by) VALUES($1,'SUPER_ADMIN',$2)",
        [grantRow.membership_id, root],
      );
      const memberships = new MembershipsService(
        db.getRepository(Organization), db.getRepository(User),
        db.getRepository(OrganizationMembership), db.getRepository(MembershipRoleGrant),
        db.getRepository(MembershipApproval), db.getRepository(MembershipDocument),
        audit, authorization, new RoleHierarchyService(),
      );
      await memberships.revokeRole(orgA, grantRow.membership_id, grantRow.id, { reason: 'Test revocation' }, root);
      await expect(merchants.mine(orgA, merchant)).rejects.toThrow(ForbiddenException);
      await expect(merchants.consume(orgA, merchant, { token: issued.code })).rejects.toThrow(ForbiddenException);
      expect(await merchants.offers(orgA, volunteer)).toEqual([]);
      expect((await merchants.status(orgA, volunteer, issued.id)).status).toBe('PENDING');
      expect((await db.query('SELECT title FROM merchant_offers WHERE id=$1', [offer.id]))[0].title)
        .toBe('Merchant-funded discount');
    });

    it('rechecks offer withdrawal and merchant authority at consumption time', async () => {
      await paid();
      const offer = await openOffer();
      const issued = await merchants.issue(orgA, volunteer, {
        offerId: offer.id,
        clientOperationId: randomUUID(),
      });
      await merchants.withdraw(orgA, merchant, offer.id);
      await expect(merchants.consume(orgA, merchant, { token: issued.code })).rejects.toThrow(
        ConflictException,
      );
      await db.query(
        "UPDATE membership_role_grants SET status='REVOKED' WHERE role='MERCHANT' AND membership_id IN (SELECT id FROM organization_memberships WHERE user_id=$1)",
        [merchant],
      );
      await expect(merchants.consume(orgA, merchant, { token: issued.code })).rejects.toThrow(
        ForbiddenException,
      );
      expect(await wallet()).toMatchObject({ balance: 80 });
    });

    it('requires independent central campaign approval and caps overlapping campaign bonuses', async () => {
      const input = {
        title: 'Community week',
        bonusPerHour: 20,
        startsAt: new Date(new Date().getTime() - 3600000).toISOString(),
        endsAt: new Date(new Date().getTime() + 86400000).toISOString(),
        clientOperationId: randomUUID(),
      };
      const [one, replay] = await Promise.all([
        merchants.proposeCampaign(orgA, admin, input),
        merchants.proposeCampaign(orgA, admin, input),
      ]);
      expect(one.id).toBe(replay.id);
      await expect(merchants.decideCampaign(orgA, admin, one.id, true)).rejects.toThrow(
        ForbiddenException,
      );
      const two = await merchants.proposeCampaign(orgA, admin, {
        ...input,
        clientOperationId: randomUUID(),
      });
      await merchants.decideCampaign(orgA, root, one.id, true);
      await merchants.decideCampaign(orgA, root, two.id, true);
      await paid();
      expect(await wallet()).toMatchObject({ balance: 110 });
      await loyalty.setPolicy(root, { ...policy, campaignCapPerHour: 5 });
      await paid();
      expect(await wallet()).toMatchObject({ balance: 175 });
    });

    it('resolves human member numbers for engagement and serializes repeated proposal and approval', async () => {
      await db.query(
        "UPDATE organization_memberships SET membership_number='QA-0042' WHERE id=$1",
        [memberA],
      );
      const input = {
        member: 'qa-0042',
        coins: 25,
        reason: 'Independently checked community work',
        clientOperationId: randomUUID(),
      };
      const [one, replay] = await Promise.all([
        loyalty.proposeEngagement(orgA, coordinator, input),
        loyalty.proposeEngagement(orgA, coordinator, input),
      ]);
      expect(one.id).toBe(replay.id);
      const result = await Promise.allSettled([
        loyalty.decideEngagement(orgA, admin, one.id, true),
        loyalty.decideEngagement(orgA, admin, one.id, true),
      ]);
      expect(result.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
      expect(await wallet()).toMatchObject({ balance: 25 });
      await expect(
        loyalty.proposeEngagement(orgA, coordinator, {
          ...input,
          member: 'another-community-member',
        }),
      ).rejects.toThrow(NotFoundException);
      const entries = await loyalty.engagement(orgA, admin);
      expect(entries[0]).toMatchObject({
        membership_number: 'QA-0042',
        member_phone: '+919000000001',
      });
    });

    it('protects coin, policy and verification history from update or deletion', async () => {
      await paid();
      for (const table of ['loyalty_ledger', 'loyalty_policies', 'loyalty_service_awards']) {
        await expect(db.query(`DELETE FROM ${table}`)).rejects.toThrow('append-only');
      }
      await expect(db.query('UPDATE loyalty_ledger SET amount=1000')).rejects.toThrow(
        'append-only',
      );
      expect(await wallet()).toMatchObject({ balance: 80 });
    });

    it('reports local coin flows separately and excludes retired test accounts', async () => {
      await paid();
      const offer = await openOffer();
      const issued = await merchants.issue(orgA, volunteer, {
        offerId: offer.id,
        clientOperationId: randomUUID(),
      });
      await merchants.consume(orgA, merchant, { token: issued.code });
      const [community] = await db.query('SELECT id,name,code FROM organizations WHERE id=$1', [
        orgA,
      ]);
      const figures = await staffFigures(
        db.manager,
        community,
        monthPeriod(new Date().toISOString().slice(0, 7)),
      );
      expect(figures.loyalty).toEqual({
        earned: 80,
        redeemed: 10,
        held: 0,
        retired: 0,
        restored: 0,
        approvedMerchants: 1,
      });
      expect(figures.credits.earned).toBe(1);
      expect(
        (await staffFigures(db.manager, null, monthPeriod(new Date().toISOString().slice(0, 7))))
          .loyalty.earned,
      ).toBe(80);
      await db.query("UPDATE users SET status='TEST_ACCOUNT_RETIRED' WHERE id=$1", [volunteer]);
      expect(
        (
          await staffFigures(
            db.manager,
            community,
            monthPeriod(new Date().toISOString().slice(0, 7)),
          )
        ).loyalty.earned,
      ).toBe(0);
    });

    it('returns a fresh application when a rejected merchant resubmits', async () => {
      const business = {
        name: 'Local QA shop',
        address: 'QA community market',
        phone: '+919000000066',
      };
      const first = await merchants.apply(orgA, merchant, business);
      await merchants.decideMerchant(orgA, admin, first.id, 'REJECTED');
      const second = await merchants.apply(orgA, merchant, {
        ...business,
        name: 'Revised QA shop',
      });
      expect(second).toMatchObject({ id: first.id, name: 'Revised QA shop', status: 'PENDING' });
      await expect(merchants.withdraw(orgA, merchant, randomUUID())).rejects.toThrow(
        ConflictException,
      );
    });

    it('awards each simultaneous team member only for their own independently confirmed minutes', async () => {
      const now = new Date(),
        beginning = new Date(now.getTime() - 3600000);
      const req = await request(beginning.toISOString(), orgA, 2);
      const one = await offer(req, memberA);
      const two = await id(
        `INSERT INTO volunteer_assignments(organization_id,service_request_id,volunteer_membership_id,matching_round_id,offer_expires_at)
        SELECT organization_id,service_request_id,$1,matching_round_id,offer_expires_at FROM volunteer_assignments WHERE id=$2 RETURNING id`,
        [otherMember, one],
      );
      await service.acceptOffer(orgA, one, memberA, {});
      await service.acceptOffer(orgA, two, otherMember, {});
      await service.startAssignment(orgA, one, memberA, undefined, beginning);
      await service.startAssignment(orgA, two, otherMember, undefined, beginning);
      await service.finishAssignment(orgA, one, memberA, { minutes: 60 }, undefined, now);
      await service.finishAssignment(orgA, two, otherMember, { minutes: 30 }, undefined, now);
      const [{ user_id: beneficiary }] = await db.query(
        'SELECT user_id FROM organization_memberships WHERE id=$1',
        [beneficiaryA],
      );
      const context = await authorization.evaluateOrganizationAccess(beneficiary, orgA);
      await requests.confirmCompletion(
        orgA,
        req,
        one,
        beneficiary,
        context,
        { minutes: 60 },
        undefined,
        now,
      );
      expect(await wallet()).toMatchObject({ balance: 80 });
      expect(await wallet(otherVolunteer)).toBeUndefined();
      await requests.confirmCompletion(
        orgA,
        req,
        two,
        beneficiary,
        context,
        { minutes: 30 },
        undefined,
        now,
      );
      expect(await wallet(otherVolunteer)).toMatchObject({ balance: 30 });
      expect(
        await db.query('SELECT assignment_id FROM loyalty_service_awards WHERE request_id=$1', [
          req,
        ]),
      ).toHaveLength(2);
    });

    it('retires late verified earnings after death and restores them once on mistaken reopening', async () => {
      await paid();
      const visit = await started();
      const g = await governance();
      const closure = await g.closures.report(orgA, g.coordinator, {
        kind: ClosureKind.DECEASED,
        member: '+919000000001',
        reason: 'Verified closure evidence',
        dateOfDeath: '2026-01-01',
        evidenceType: ClosureEvidenceType.DEATH_CERTIFICATE,
        evidenceLast4: '4321',
      });
      await g.closures.approve(orgA, closure.id, g.root, {
        notes: 'Checked evidence',
        memberMessage: 'Contact the coordinator.',
      });
      await requests.resolveServiceReview(
        orgA,
        visit.req,
        visit.assignment,
        coordinator,
        g.coordinator,
        {
          decision: AssignmentReviewDecision.PAY,
          minutes: 60,
          notes: 'Independently confirmed the work before closure',
        },
        undefined,
        visit.now,
      );
      expect(await wallet()).toEqual({ balance: 0, frozen: 0, status: 'RETIRED' });
      expect(
        (
          await db.query(
            "SELECT sum(-amount-frozen_delta)::int AS coins FROM loyalty_ledger WHERE tx_type='RETIRED'",
          )
        )[0].coins,
      ).toBe(140);
      await g.closures.reopen(orgA, closure.id, g.root, { notes: 'Closure was mistaken' });
      expect(await wallet()).toEqual({ balance: 140, frozen: 0, status: 'ACTIVE' });
      await expect(
        g.closures.reopen(orgA, closure.id, g.root, { notes: 'Repeated reopening' }),
      ).rejects.toThrow();
      expect(await wallet()).toMatchObject({ balance: 140 });
    });

    it('keeps recognition private until explicit opt-in, with owner-only certificates', async () => {
      await paid();
      expect(await loyalty.leaderboard(orgA, volunteer)).toEqual([]);
      await loyalty.preference(orgA, volunteer, { optIn: true, displayName: 'QA volunteer' });
      const listed = await loyalty.leaderboard(orgA, otherVolunteer);
      expect(listed).toEqual([{ name: 'QA volunteer', minutes: '60' }]);
      const own = await loyalty.wallet(orgA, volunteer);
      const certificate = await loyalty.certificate(orgA, volunteer, own.achievements[0].id);
      expect(certificate.bytes.subarray(0, 5).toString()).toBe('%PDF-');
      await expect(
        loyalty.certificate(orgA, otherVolunteer, own.achievements[0].id),
      ).rejects.toThrow(NotFoundException);
      await loyalty.preference(orgA, volunteer, { optIn: false });
      expect(await loyalty.leaderboard(orgA, otherVolunteer)).toEqual([]);
    });

    it.each([ClosureKind.DECEASED, ClosureKind.DUPLICATE])(
      'applies %s coin rules, cancels codes and restores mistaken closures',
      async (kind) => {
        await paid();
        const offer = await openOffer();
        const issued = await merchants.issue(orgA, volunteer, {
          offerId: offer.id,
          clientOperationId: randomUUID(),
        });
        const g = await governance();
        const closure = await g.closures.report(orgA, g.coordinator, {
          kind,
          member: '+919000000001',
          reason: 'Verified closure evidence',
          ...(kind === ClosureKind.DECEASED
            ? {
                dateOfDeath: '2026-01-01',
                evidenceType: ClosureEvidenceType.DEATH_CERTIFICATE,
                evidenceLast4: '4321',
              }
            : { primaryMember: '+919000000002' }),
        });
        await g.closures.approve(orgA, closure.id, g.root, {
          notes: 'Checked the evidence',
          memberMessage: 'Contact the coordinator.',
        });
        expect(await wallet()).toEqual({
          balance: kind === ClosureKind.DECEASED ? 0 : 80,
          frozen: 0,
          status: kind === ClosureKind.DECEASED ? 'RETIRED' : 'CLOSED',
        });
        await g.closures.reopen(orgA, closure.id, g.root, { notes: 'The closure was a mistake' });
        expect(await wallet()).toEqual({ balance: 80, frozen: 0, status: 'ACTIVE' });
        await expect(merchants.consume(orgA, merchant, { token: issued.code })).rejects.toThrow(
          ConflictException,
        );
      },
    );

    it('holds awards during global restrictions and releases them only after reinstatement', async () => {
      const visit = await started();
      const g = await governance();
      const recommendation = await g.restrictions.recommend(orgA, g.coordinator, {
        member: '+919000000001',
        restrictionType: GlobalRestrictionType.TEMPORARY_SUSPENSION,
        reason: 'Account review',
      });
      await g.restrictions.approve(orgA, recommendation.id, g.admin, {
        notes: 'Review needed',
        scope: RestrictionScope.PLATFORM,
        memberMessage: 'Contact your coordinator.',
      });
      await requests.resolveServiceReview(
        orgA,
        visit.req,
        visit.assignment,
        coordinator,
        g.coordinator,
        {
          decision: AssignmentReviewDecision.PAY,
          minutes: 60,
          notes: 'Confirmed the completed help',
        },
        undefined,
        visit.now,
      );
      expect(await wallet()).toEqual({ balance: 0, frozen: 80, status: 'ACTIVE' });
      await g.restrictions.reinstate(orgA, recommendation.id, g.root, {
        notes: 'Review completed',
      });
      expect(await wallet()).toEqual({ balance: 80, frozen: 0, status: 'ACTIVE' });
    });
  });

  describe('reports', () => {
    let reports: ReportsService;
    const october = monthPeriod('2029-10');
    const inOctober = '2029-10-15T10:00:00Z';
    const community = async (org: string) => {
      const [row] = await db.query('SELECT id,name,code FROM organizations WHERE id=$1', [org]);
      return row as { id: string; name: string; code: string };
    };
    const context = (org: string, role: UserRole, user = coordinator) => ({
      userId: user,
      organizationId: org,
      membershipId: 'test',
      membershipStatus: MembershipStatus.APPROVED,
      roles: [role],
      isSuperAdmin: false,
    });
    const admin = (org = orgA) => context(org, UserRole.MUNICIPALITY_ADMIN);
    const figures = async (org: string, period = october) =>
      staffFigures(db.manager, await community(org), period);

    /** A finished visit, confirmed at a chosen moment. The volunteer reported more than was confirmed. */
    async function visit(
      confirmedAt: string,
      options: { minutes?: number; ward?: string; member?: string; org?: string } = {},
    ) {
      const org = options.org ?? orgA;
      const req = await request('2030-01-01T10:00:00Z', org);
      if (options.ward !== undefined) {
        await db.query('UPDATE service_requests SET location_ward_number=$2 WHERE id=$1', [
          req,
          options.ward,
        ]);
      }
      const assignment = await offer(
        req,
        options.member ?? (org === orgA ? memberA : memberB),
        org,
      );
      await db.query(
        `UPDATE volunteer_assignments SET status='COMPLETED',accepted_at=$2,started_at=$2,finished_at=$2,
         reported_minutes=$3,confirmed_at=$2,confirmed_by_user_id=$4,confirmed_minutes=$5 WHERE id=$1`,
        [assignment, confirmedAt, 240, coordinator, options.minutes ?? 60],
      );
      await db.query("UPDATE service_requests SET status='COMPLETED' WHERE id=$1", [req]);
      return { req, assignment };
    }

    async function walletOf(user: string) {
      await db.query(
        'INSERT INTO universal_time_wallets(user_id) VALUES($1) ON CONFLICT DO NOTHING',
        [user],
      );
      return id('SELECT id FROM universal_time_wallets WHERE user_id=$1', [user]);
    }

    /** Credits paid for a visit. Held credits go to the frozen balance instead. */
    async function earned(
      wallet: string,
      amount: number,
      org: string,
      options: { held?: boolean; member?: string } = {},
    ) {
      const { req, assignment } = await visit(inOctober, {
        org,
        ...(options.member ? { member: options.member } : {}),
      });
      await db.query(
        `INSERT INTO time_credit_ledger(wallet_id,amount,balance_after,held,tx_type,originating_org_id,
         frozen_delta,service_request_id,volunteer_assignment_id,minutes,created_at)
         VALUES($1,$2,0,$3,'SERVICE_EARNED',$4,$5,$6,$7,60,$8)`,
        [
          wallet,
          amount,
          options.held ?? false,
          org,
          options.held ? amount : 0,
          req,
          assignment,
          inOctober,
        ],
      );
    }

    beforeEach(() => {
      reports = new ReportsService(db, audit);
    });

    it('counts a visit in the month it was confirmed, in India time, using confirmed minutes', async () => {
      await visit('2029-10-31T18:00:00Z', { minutes: 90 }); // 23:30 on 31 October in India.
      await visit('2029-10-31T19:00:00Z', { minutes: 30 }); // 00:30 on 1 November in India.
      const result = await figures(orgA);
      expect(result.help.visitsCompleted).toBe(1);
      expect(result.help.hoursConfirmed).toBe(1.5);
      expect((await figures(orgA, monthPeriod('2029-11'))).help.hoursConfirmed).toBe(0.5);
    });

    it('counts each person once per community, and once across all of them', async () => {
      await visit(inOctober);
      await visit(inOctober);
      await visit(inOctober, { org: orgB });
      const a = await figures(orgA);
      expect(a.help.visitsCompleted).toBe(2);
      expect(a.help.peopleHelped).toBe(1);
      expect(a.help.volunteersHelped).toBe(1);
      expect((await figures(orgB)).help.peopleHelped).toBe(1);
      const all = await summaryFigures(db.manager, october);
      expect(all.help.visitsCompleted).toBe(3);
      expect(all.help.peopleHelped).toBe(1);
      expect(all.communities.map((row) => row.code)).toEqual(['A', 'B']);
    });

    it('counts request outcomes and the typical wait, hiding a wait too few requests would expose', async () => {
      for (let i = 0; i < 4; i += 1) {
        const req = await request('2030-01-01T10:00:00Z');
        await db.query('UPDATE service_requests SET created_at=$2 WHERE id=$1', [req, inOctober]);
        const assignment = await offer(req);
        await db.query('UPDATE volunteer_assignments SET accepted_at=$2 WHERE id=$1', [
          assignment,
          new Date(new Date(inOctober).getTime() + (i + 1) * 10 * 60_000),
        ]);
      }
      expect((await figures(orgA)).speed.typicalMinutesToVolunteer).toBeNull();
      const fifth = await request('2030-01-01T10:00:00Z');
      await db.query('UPDATE service_requests SET created_at=$2 WHERE id=$1', [fifth, inOctober]);
      await db.query('UPDATE volunteer_assignments SET accepted_at=$2 WHERE id=$1', [
        await offer(fifth),
        new Date(new Date(inOctober).getTime() + 50 * 60_000),
      ]);
      const result = await figures(orgA);
      expect(result.help.requestsMade).toBe(5);
      expect(result.speed.typicalMinutesToVolunteer).toBe(30);

      const unmatched = await request('2030-01-01T10:00:00Z');
      await db.query(
        "UPDATE service_requests SET status='EXPIRED_UNMATCHED',updated_at=$2 WHERE id=$1",
        [unmatched, inOctober],
      );
      expect((await figures(orgA)).help.requestsUnmatched).toBe(1);
    });

    it('keeps credits under the community they came from, and does not count a nominee as earning', async () => {
      const wallet = await walletOf(volunteer);
      await earned(wallet, 2, orgA);
      await earned(wallet, 3, orgB);
      await earned(wallet, 1.5, orgA, { held: true });
      const donation = await id(
        `INSERT INTO credit_donations(donor_user_id,originating_org_id,recipient_user_id,recipient_membership_id,amount,idempotency_key)
         VALUES($1,$2,$3,$4,0.5,'report-test') RETURNING id`,
        [volunteer, orgA, otherVolunteer, otherMember],
      );
      await db.query(
        `INSERT INTO time_credit_ledger(wallet_id,amount,balance_after,held,tx_type,originating_org_id,
         donation_id,created_at) VALUES($1,-0.5,0,false,'DONATION_SENT',$2,$3,$4)`,
        [wallet, orgA, donation, inOctober],
      );
      const closure = await id(
        `INSERT INTO account_closures(reference,kind,organization_id,subject_user_id,level,status,reason,
         date_of_death,evidence_type,evidence_last4,reported_by_user_id,client_operation_id)
         VALUES('CL-1','DECEASED',$1,$2,'MUNICIPALITY_ADMIN','REPORTED','Report test','2029-10-01',
         'DEATH_CERTIFICATE','1234',$3,gen_random_uuid()) RETURNING id`,
        [orgA, otherVolunteer, coordinator],
      );
      for (const [type, amount] of [
        ['ESTATE_SENT', -9],
        ['ESTATE_RECEIVED', 9],
      ] as const) {
        await db.query(
          `INSERT INTO time_credit_ledger(wallet_id,amount,balance_after,held,tx_type,originating_org_id,
           closure_id,created_at) VALUES($1,$2,0,false,$3,$4,$5,$6)`,
          [wallet, amount, type, orgA, closure, inOctober],
        );
      }
      const a = (await figures(orgA)).credits;
      expect(a.earned).toBe(3.5);
      expect(a.donated).toBe(0.5);
      expect(a.held).toBe(1.5);
      expect((await figures(orgB)).credits.earned).toBe(3);
      expect((await summaryFigures(db.manager, october)).credits.earned).toBe(6.5);
    });

    it('leaves out retired test accounts', async () => {
      const wallet = await walletOf(otherVolunteer);
      await earned(wallet, 4, orgA, { member: otherMember });
      await visit(inOctober);
      await db.query("UPDATE users SET status='TEST_ACCOUNT_RETIRED' WHERE id=$1", [
        otherVolunteer,
      ]);
      const result = await figures(orgA);
      expect(result.help.visitsCompleted).toBe(1);
      expect(result.credits.earned).toBe(0);
      expect(result.people.volunteers).toBe(1);
    });

    it('hides small counts in a breakdown, plus the next smallest, and groups unclear wards', async () => {
      for (let i = 0; i < 7; i += 1) await visit(inOctober, { ward: '1' });
      for (let i = 0; i < 6; i += 1) await visit(inOctober, { ward: ' ward no. 02 ' });
      for (let i = 0; i < 2; i += 1) await visit(inOctober, { ward: "Near Fathima's house" });
      const { byWard, help, byService } = await figures(orgA);
      expect(byWard).toEqual([
        { label: 'Ward 1', visits: 7, hours: 7 },
        { label: 'Ward 2', visits: 'hidden', hours: 'hidden' },
        { label: 'Other', visits: '<5', hours: 'hidden' },
      ]);
      expect(help.visitsCompleted).toBe(15);
      expect(byService).toEqual([{ label: 'Test', visits: 15, hours: 15 }]);
    });

    it('saves each month once a month, keeps every version unchanged, and leaves out safety', async () => {
      await visit('2029-11-10T10:00:00Z');
      expect(await reports.saveMonthlyReports()).toBe(2);
      expect(await reports.saveMonthlyReports()).toBe(0);

      const [first] = await reports.listSponsorReports(orgA, admin());
      expect(first).toMatchObject({ month: '2029-11', version: 1, source: 'MONTHLY_JOB' });
      expect(first?.figures).toMatchObject({
        hoursOfHelp: 1,
        visitsCompleted: 1,
        peopleHelped: '<5',
        activeVolunteers: '<5',
        topServices: [{ label: 'Test', visits: '<5', hours: 'hidden' }],
      });
      for (const word of ['safety', 'complaint', 'restriction', 'closure', 'budget']) {
        expect(JSON.stringify(first?.figures).toLowerCase()).not.toContain(word);
      }

      // Later help counted in a past month only reaches a new version.
      await visit('2029-11-20T10:00:00Z');
      await reports.generateSponsorReport(orgA, admin(), { month: '2029-11' });
      const list = await reports.listSponsorReports(orgA, admin());
      expect(list.map((row) => [row.version, row.figures.visitsCompleted, row.source])).toEqual([
        [2, 2, 'STAFF'],
        [1, 1, 'MONTHLY_JOB'],
      ]);
      await expect(
        db.query("UPDATE sponsor_reports SET figures='{}'::jsonb WHERE id=$1", [first?.id]),
      ).rejects.toThrow('append-only');
      await expect(
        db.query('DELETE FROM sponsor_reports WHERE id=$1', [first?.id]),
      ).rejects.toThrow('append-only');
      await expect(
        reports.generateSponsorReport(orgA, admin(), { month: '2029-12' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('lets two servers run the monthly job without saving a month twice', async () => {
      await Promise.all([reports.saveMonthlyReports(), reports.saveMonthlyReports()]);
      const [row] = await db.query(
        'SELECT count(*)::int AS saved,max(version) AS latest FROM sponsor_reports',
      );
      expect(row).toEqual({ saved: 2, latest: 1 });
    });

    it('saves one consistent snapshot when help is confirmed between aggregate queries', async () => {
      for (let index = 0; index < 6; index += 1) await visit('2029-11-10T10:00:00Z');
      let inserted = false;
      const createRunner = db.createQueryRunner.bind(db);
      jest.spyOn(db, 'createQueryRunner').mockImplementation((mode) => {
        const runner = createRunner(mode);
        const query = runner.query.bind(runner);
        runner.query = async (sql: string, parameters?: any[], structured?: true): Promise<any> => {
          const result = structured
            ? await query(sql, parameters, true)
            : await query(sql, parameters);
          if (
            !inserted &&
            sql.includes('SELECT count(*) AS visits,COALESCE(sum(a.confirmed_minutes)')
          ) {
            inserted = true;
            await visit('2029-11-20T10:00:00Z');
          }
          return result;
        };
        return runner;
      });
      await reports.generateSponsorReport(orgA, admin(), { month: '2029-11' });
      expect(inserted).toBe(true);
      const [saved] = await reports.listSponsorReports(orgA, admin());
      expect(saved?.figures.visitsCompleted).toBe(6);
      expect(saved?.figures.topServices).toEqual([{ label: 'Test', visits: 6, hours: 6 }]);
      expect((await figures(orgA, monthPeriod('2029-11'))).help.visitsCompleted).toBe(7);
    });

    it('serializes concurrent staff versions without losing or duplicating a version', async () => {
      await Promise.all(
        Array.from({ length: 4 }, () =>
          reports.generateSponsorReport(orgA, admin(), { month: '2029-11' }),
        ),
      );
      expect((await reports.listSponsorReports(orgA, admin())).map((row) => row.version)).toEqual([
        4, 3, 2, 1,
      ]);
    });

    it('lets only Municipality Admins and Super Admins read, each within their reach', async () => {
      const coordinatorContext = context(orgA, UserRole.COORDINATOR);
      await expect(reports.staffReport(orgA, coordinatorContext, {})).rejects.toThrow(
        ForbiddenException,
      );
      await expect(
        reports.staffDownload(orgA, coordinatorContext, { format: 'csv' }),
      ).rejects.toThrow(ForbiddenException);
      await expect(reports.listSponsorReports(orgA, coordinatorContext)).rejects.toThrow(
        ForbiddenException,
      );
      await expect(
        reports.generateSponsorReport(orgA, coordinatorContext, { month: '2029-11' }),
      ).rejects.toThrow(ForbiddenException);
      await expect(
        reports.staffReport(orgA, { ...admin(), isSuperAdmin: true, roles: [] }, {}),
      ).resolves.toBeDefined();

      await reports.saveMonthlyReports();
      const [fromA] = await reports.listSponsorReports(orgA, admin());
      await expect(
        reports.sponsorDownload(orgB, fromA?.id as string, admin(orgB), 'csv'),
      ).rejects.toThrow(NotFoundException);
    });

    it('records every download, and its files hold counts and nothing private', async () => {
      const { req } = await visit('2029-11-10T10:00:00Z', { ward: 'Rahman villa' });
      const [row] = await db.query('SELECT request_number FROM service_requests WHERE id=$1', [
        req,
      ]);
      await reports.saveMonthlyReports();
      const [saved] = await reports.listSponsorReports(orgA, admin());
      const files = [
        await reports.staffDownload(orgA, admin(), { format: 'csv', month: '2029-11' }),
        await reports.staffDownload(orgA, admin(), { format: 'xlsx', month: '2029-11' }),
        await reports.staffDownload(orgA, admin(), { format: 'pdf', month: '2029-11' }),
        await reports.sponsorDownload(orgA, saved?.id as string, admin(), 'csv'),
        await reports.sponsorDownload(orgA, saved?.id as string, admin(), 'pdf'),
        await reports.summaryDownload(coordinator, { format: 'csv', month: '2029-11' }),
      ];
      expect(files.map((file) => file.fileName)).toEqual([
        'A-report-2029-11.csv',
        'A-report-2029-11.xlsx',
        'A-report-2029-11.pdf',
        'A-impact-2029-11-v1.csv',
        'A-impact-2029-11-v1.pdf',
        'all-communities-report-2029-11.csv',
      ]);
      for (const csv of [files[0], files[3], files[5]]) {
        const text = csv?.bytes.toString('utf8') ?? '';
        for (const secret of [
          '+91900',
          row.request_number,
          'Rahman',
          'Test community centre',
          '676503',
        ]) {
          expect(text).not.toContain(secret);
        }
      }
      const logged = await db.query(
        "SELECT payload FROM audit_events WHERE event_type='REPORT_DOWNLOADED' ORDER BY created_at",
      );
      expect(logged).toHaveLength(6);
      expect(logged[0].payload).toEqual({ kind: 'STAFF', period: 'November 2029', format: 'csv' });
      expect(logged[3].payload).toEqual({
        kind: 'SPONSOR',
        period: 'November 2029',
        format: 'csv',
        version: 1,
      });
    });
  });

  describe('safety alerts across team bookings', () => {
    it.each(['staff', 'beneficiary', 'last volunteer'])(
      'stops a late volunteer joining after the visit is ended by %s',
      async (ending) => {
        const visit = await request('2030-01-01T10:00:00Z', orgA, 2);
        const owner = (
          await db.query('SELECT user_id FROM organization_memberships WHERE id=$1', [beneficiaryA])
        )[0].user_id;
        await db.query('UPDATE service_requests SET created_by_user_id=$2 WHERE id=$1', [
          visit,
          owner,
        ]);
        const first = await offer(visit, memberA);
        const late = await id(
          `INSERT INTO volunteer_assignments(organization_id,service_request_id,volunteer_membership_id,matching_round_id,offer_expires_at)
           SELECT organization_id,service_request_id,$2,matching_round_id,offer_expires_at
           FROM volunteer_assignments WHERE id=$1 RETURNING id`,
          [first, otherMember],
        );
        await service.acceptOffer(orgA, first, memberA, {});
        await service.acceptOffer(orgA, late, otherMember, {});
        const started = new Date('2030-01-01T10:00:00Z');
        await service.startAssignment(orgA, first, memberA, undefined, started);
        const notifications = new NotificationsService(
          db.getRepository(PushDevice),
          db,
          new PushSender(new ConfigService()),
        );
        const safety = new SafetyService(db, notifications, audit, {} as never);
        const volunteerContext = await authorization.evaluateOrganizationAccess(volunteer, orgA);
        const ownerContext = await authorization.evaluateOrganizationAccess(owner, orgA);
        const actor = ending === 'beneficiary' ? owner : volunteer;
        const receipt = await safety.raiseAlert(
          orgA,
          visit,
          actor,
          ending === 'beneficiary' ? ownerContext : volunteerContext,
          {
            action: ending === 'staff' ? SafetyAlertAction.PAUSE : SafetyAlertAction.END,
            notes: 'Private safety note',
          },
          undefined,
          new Date('2030-01-01T10:20:00Z'),
        );
        if (ending === 'staff') {
          const context = await authorization.evaluateOrganizationAccess(coordinator, orgA);
          await safety.endVisit(
            orgA,
            receipt.id,
            context,
            'Ended after contacting the people',
            undefined,
            new Date('2030-01-01T10:25:00Z'),
          );
        }
        const pending = await db.getRepository(VolunteerAssignment).findOneByOrFail({ id: late });
        expect(pending.status).toBe(VolunteerAssignmentStatus.CANCELLED);
        await expect(
          service.startAssignment(
            orgA,
            late,
            otherMember,
            undefined,
            new Date('2030-01-01T10:26:00Z'),
          ),
        ).rejects.toThrow(ConflictException);
        const completed = await db
          .getRepository(VolunteerAssignment)
          .findOneByOrFail({ id: first });
        expect(completed.confirmedAt).toBeNull();
        expect(completed.reviewReason).toBe('SAFETY_ALERT');
        const notices = await db.query('SELECT body FROM notification_outbox WHERE user_id=$1', [
          otherVolunteer,
        ]);
        expect(
          notices.some((notice: { body: string }) => notice.body.includes('Private safety note')),
        ).toBe(false);
      },
    );
  });

  describe('account closures', () => {
    let controls: CreditControlsService;
    let closures: ClosuresService;
    let restrictions: RestrictionsService;
    let nominees: NomineeService;
    let admin: string;
    let superAdmin: string;
    let receiver: string;
    let earningSource: string;
    const receiverPhone = '+919000000077';
    const subjectPhone = '+919000000002';
    const DEATH = '2026-01-15';
    let nextEarning = 0;

    const staff = (userId: string, roles: UserRole[], isSuperAdmin = false) =>
      ({
        userId,
        organizationId: orgA,
        membershipId: 'membership',
        membershipStatus: MembershipStatus.APPROVED,
        roles,
        isSuperAdmin,
      }) as EvaluatedMembershipContext;
    const asCoordinator = () => staff(coordinator, [UserRole.COORDINATOR]);
    const asAdmin = () => staff(admin, [UserRole.MUNICIPALITY_ADMIN]);
    const asSuperAdmin = () => staff(superAdmin, [UserRole.SUPER_ADMIN], true);
    const notes = { notes: 'Checked by staff' };

    const reportDeath = (actor = asCoordinator(), member = subjectPhone) =>
      closures.report(orgA, actor, {
        kind: ClosureKind.DECEASED,
        member,
        reason: 'Certificate seen at the office',
        dateOfDeath: DEATH,
        evidenceType: ClosureEvidenceType.DEATH_CERTIFICATE,
        evidenceLast4: '4821',
      });
    const closedDeath = async () => {
      const made = await reportDeath();
      await closures.approve(orgA, made.id, asAdmin(), notes);
      return made;
    };
    const earn = async () => {
      const visit = await request(`2030-01-0${++nextEarning}T10:00:00Z`);
      const assignment = await offer(visit, otherMember);
      return db.transaction((m) =>
        ledger.postServiceEarning(m, {
          volunteerUserId: otherVolunteer,
          organizationId: orgA,
          serviceRequestId: visit,
          volunteerAssignmentId: assignment,
          minutes: 60,
          policy: { baseCreditRateHourly: 1, creditMultiplier: 1, allowPartialHours: true },
        }),
      );
    };
    const nominate = (phone = receiverPhone, namedOn = '2025-01-01') =>
      db.query(
        `INSERT INTO death_nominees(user_id,nominee_name,nominee_phone,created_at)
         VALUES($1,'Fathima Rahman',$2,$3)`,
        [otherVolunteer, phone, namedOn],
      );
    const verified = (userId: string, fingerprint: string | null = null) =>
      db.query(
        `INSERT INTO verified_identities(user_id,verification_status,verified_at,document_type,document_fingerprint)
         VALUES($1,'VERIFIED',now(),'AADHAAR_CARD',$2)`,
        [userId, fingerprint],
      );
    const wallet = async (userId: string) =>
      (
        await db.query(
          `SELECT balance_credits::float AS balance, frozen_credits::float AS frozen, status
           FROM universal_time_wallets WHERE user_id=$1`,
          [userId],
        )
      )[0];
    const statusOf = async (userId: string) =>
      (await db.query('SELECT status FROM users WHERE id=$1', [userId]))[0].status;

    beforeEach(async () => {
      nextEarning = 0;
      controls = new CreditControlsService(db, audit);
      const notifications = new NotificationsService(
        db.getRepository(PushDevice),
        db,
        new PushSender(new ConfigService()),
      );
      restrictions = new RestrictionsService(
        db,
        notifications,
        audit,
        requests,
        controls,
        {} as never,
        loyalty,
      );
      closures = new ClosuresService(db, notifications, audit, restrictions, controls, loyalty);
      nominees = new NomineeService(
        db,
        { confirmOwnPhoneCode: async (_: string, code: string) => code === '123456' } as never,
        { verifyPhoneToken: async (token: string) => token } as never,
        audit,
      );
      const grant = async (phone: string, role: string) => {
        const userId = await id('INSERT INTO users(phone_e164) VALUES($1) RETURNING id', [phone]);
        const membership = await id(
          "INSERT INTO organization_memberships(organization_id,user_id,status) VALUES($1,$2,'APPROVED') RETURNING id",
          [orgA, userId],
        );
        await db.query(
          'INSERT INTO membership_role_grants(membership_id,role,granted_by) VALUES($1,$2,$3)',
          [membership, role, coordinator],
        );
        return userId;
      };
      admin = await grant('+919000000088', 'MUNICIPALITY_ADMIN');
      superAdmin = await grant('+919000000089', 'SUPER_ADMIN');
      receiver = await grant(receiverPhone, 'VOLUNTEER');
      await verified(receiver);
      const earned = await earn();
      earningSource = earned!.id;
    });

    it('lets only one of two simultaneous reports through', async () => {
      const outcomes = await Promise.allSettled([reportDeath(), reportDeath()]);
      expect(outcomes.filter((o) => o.status === 'fulfilled')).toHaveLength(1);
      const [refused] = outcomes.filter((o) => o.status === 'rejected') as PromiseRejectedResult[];
      expect(refused!.reason).toBeInstanceOf(ConflictException);
      expect(await db.query('SELECT id FROM account_closures')).toHaveLength(1);
    });

    it('rechecks community membership added while a closure waits for approval', async () => {
      const made = await reportDeath();
      await db.query(
        "INSERT INTO organization_memberships(organization_id,user_id,status) VALUES($1,$2,'APPROVED')",
        [orgB, otherVolunteer],
      );
      await expect(closures.approve(orgA, made.id, asAdmin(), notes)).rejects.toThrow(
        ForbiddenException,
      );
      expect(await statusOf(otherVolunteer)).toBe(AccountStatus.ACTIVE);
      await closures.approve(orgA, made.id, asSuperAdmin(), notes);
      expect(await statusOf(otherVolunteer)).toBe(AccountStatus.DECEASED_CLOSED);
    });

    it('rechecks staff roles granted while a closure waits for approval', async () => {
      const made = await reportDeath();
      await db.query(
        "INSERT INTO membership_role_grants(membership_id,role,granted_by) VALUES($1,'MUNICIPALITY_ADMIN',$2)",
        [otherMember, superAdmin],
      );
      await expect(closures.approve(orgA, made.id, asAdmin(), notes)).rejects.toThrow(
        ForbiddenException,
      );
      expect(await statusOf(otherVolunteer)).toBe(AccountStatus.ACTIVE);
      await closures.approve(orgA, made.id, asSuperAdmin(), notes);
    });

    it.each([RestrictionScope.PLATFORM, RestrictionScope.COMMUNITY])(
      'does not restore an ended %s suspension when reopening an account',
      async (scope) => {
        const recommendation = await restrictions.recommend(orgA, asCoordinator(), {
          member: subjectPhone,
          restrictionType: GlobalRestrictionType.TEMPORARY_SUSPENSION,
          reason: 'Concern being reviewed',
        });
        await restrictions.approve(orgA, recommendation.id, asAdmin(), {
          ...notes,
          scope,
          memberMessage: 'Contact the coordinator.',
        });
        const made = await closedDeath();
        await restrictions.reinstate(orgA, recommendation.id, asSuperAdmin(), notes);
        await closures.reopen(orgA, made.id, asSuperAdmin(), notes);
        expect(await statusOf(otherVolunteer)).toBe(AccountStatus.ACTIVE);
        const membership = await db
          .getRepository(OrganizationMembership)
          .findOneByOrFail({ id: otherMember });
        expect(membership.status).toBe(MembershipStatus.APPROVED);
        expect(await wallet(otherVolunteer)).toEqual({ balance: 1, frozen: 0, status: 'ACTIVE' });
      },
    );

    it('releases earnings from the whole overlapping restriction period', async () => {
      const first = await restrictions.recommend(orgA, asCoordinator(), {
        member: subjectPhone,
        restrictionType: GlobalRestrictionType.TEMPORARY_SUSPENSION,
        reason: 'First concern being reviewed',
      });
      await restrictions.approve(orgA, first.id, asAdmin(), {
        ...notes,
        scope: RestrictionScope.PLATFORM,
        memberMessage: 'Contact the coordinator.',
      });
      await earn();
      const second = await restrictions.recommend(orgA, asCoordinator(), {
        member: subjectPhone,
        restrictionType: GlobalRestrictionType.PERMANENT_BAN,
        reason: 'Second concern being reviewed',
      });
      await restrictions.approve(orgA, second.id, asAdmin(), {
        ...notes,
        scope: RestrictionScope.PLATFORM,
        memberMessage: 'Contact the coordinator.',
      });
      await restrictions.reinstate(orgA, first.id, asSuperAdmin(), notes);
      expect(await wallet(otherVolunteer)).toEqual({ balance: 1, frozen: 1, status: 'ACTIVE' });
      await restrictions.reinstate(orgA, second.id, asSuperAdmin(), notes);
      expect(await wallet(otherVolunteer)).toEqual({ balance: 2, frozen: 0, status: 'ACTIVE' });
    });

    it.each([RestrictionScope.PLATFORM, RestrictionScope.COMMUNITY])(
      'preserves a still-active %s suspension when reopening an account',
      async (scope) => {
        const recommendation = await restrictions.recommend(orgA, asCoordinator(), {
          member: subjectPhone,
          restrictionType: GlobalRestrictionType.TEMPORARY_SUSPENSION,
          reason: 'Concern remains under review',
        });
        await restrictions.approve(orgA, recommendation.id, asAdmin(), {
          ...notes,
          scope,
          memberMessage: 'Contact the coordinator.',
        });
        const made = await closedDeath();
        await closures.reopen(orgA, made.id, asSuperAdmin(), notes);
        expect(await statusOf(otherVolunteer)).toBe(
          scope === RestrictionScope.PLATFORM ? AccountStatus.SUSPENDED : AccountStatus.ACTIVE,
        );
        const member = await db
          .getRepository(OrganizationMembership)
          .findOneByOrFail({ id: otherMember });
        expect(member.status).toBe(
          scope === RestrictionScope.COMMUNITY
            ? MembershipStatus.SUSPENDED
            : MembershipStatus.APPROVED,
        );
      },
    );

    it('keeps an independent earlier wallet hold when a later restriction ends', async () => {
      await controls.changeWalletStatus(orgA, superAdmin, otherVolunteer, {
        status: 'FROZEN',
        reason: 'Separate wallet investigation',
        idempotencyKey: randomUUID(),
      });
      await earn();
      await controls.changeWalletStatus(orgA, superAdmin, otherVolunteer, {
        status: 'ACTIVE',
        reason: 'Account access restored; earnings still need review',
        idempotencyKey: randomUUID(),
      });
      const recommendation = await restrictions.recommend(orgA, asCoordinator(), {
        member: subjectPhone,
        restrictionType: GlobalRestrictionType.TEMPORARY_SUSPENSION,
        reason: 'Later independent concern',
      });
      await restrictions.approve(orgA, recommendation.id, asAdmin(), {
        ...notes,
        scope: RestrictionScope.PLATFORM,
        memberMessage: 'Contact the coordinator.',
      });
      await earn();
      await restrictions.reinstate(orgA, recommendation.id, asSuperAdmin(), notes);
      expect(await wallet(otherVolunteer)).toEqual({ balance: 2, frozen: 1, status: 'ACTIVE' });
    });

    it('resolves a restriction only once when two older admin-route requests read it as active', async () => {
      await controls.changeWalletStatus(orgA, superAdmin, otherVolunteer, {
        status: 'FROZEN',
        reason: 'Independent hold',
        idempotencyKey: randomUUID(),
      });
      await earn();
      await controls.changeWalletStatus(orgA, superAdmin, otherVolunteer, {
        status: 'ACTIVE',
        reason: 'Access restored; hold needs separate release',
        idempotencyKey: randomUUID(),
      });
      const recommendation = await restrictions.recommend(orgA, asCoordinator(), {
        member: subjectPhone,
        restrictionType: GlobalRestrictionType.TEMPORARY_SUSPENSION,
        reason: 'Later concern',
      });
      await restrictions.approve(orgA, recommendation.id, asAdmin(), {
        ...notes,
        scope: RestrictionScope.PLATFORM,
        memberMessage: 'Contact the coordinator.',
      });
      await earn();
      const repository = db.getRepository(GlobalAccountRestriction);
      const snapshots = await Promise.all([
        repository.findOneByOrFail({
          userId: otherVolunteer,
          status: GlobalRestrictionStatus.ACTIVE,
        }),
        repository.findOneByOrFail({
          userId: otherVolunteer,
          status: GlobalRestrictionStatus.ACTIVE,
        }),
      ]);
      const outcomes = await Promise.allSettled(
        snapshots.map((restriction) =>
          db.transaction(async (manager) => {
            const result = await liftPlatformRestriction(manager, audit, {
              restriction,
              status: GlobalRestrictionStatus.RESOLVED,
              actorId: superAdmin,
              notes: 'Review complete',
            });
            await restrictions.afterDirectLift(
              manager,
              result.saved,
              result.accessRestored,
              superAdmin,
              'Review complete',
            );
            return result.saved;
          }),
        ),
      );
      expect(outcomes.filter((outcome) => outcome.status === 'fulfilled')).toHaveLength(1);
      const failed = outcomes.find(
        (outcome) => outcome.status === 'rejected',
      ) as PromiseRejectedResult;
      expect(failed.reason).toBeInstanceOf(ConflictException);
      expect(await wallet(otherVolunteer)).toEqual({ balance: 2, frozen: 1, status: 'ACTIVE' });
    });

    it('releases pre-closure earnings when an overlapping restriction ended while closed', async () => {
      const recommendation = await restrictions.recommend(orgA, asCoordinator(), {
        member: subjectPhone,
        restrictionType: GlobalRestrictionType.TEMPORARY_SUSPENSION,
        reason: 'Concern being reviewed',
      });
      await restrictions.approve(orgA, recommendation.id, asAdmin(), {
        ...notes,
        scope: RestrictionScope.PLATFORM,
        memberMessage: 'Contact the coordinator.',
      });
      await earn();
      const made = await closedDeath();
      await restrictions.reinstate(orgA, recommendation.id, asSuperAdmin(), notes);
      await closures.reopen(orgA, made.id, asSuperAdmin(), notes);
      expect(await wallet(otherVolunteer)).toEqual({ balance: 2, frozen: 0, status: 'ACTIVE' });
    });

    it('does not deadlock a closure against approval of a waiting restriction', async () => {
      const recommendation = await restrictions.recommend(orgA, asCoordinator(), {
        member: subjectPhone,
        restrictionType: GlobalRestrictionType.TEMPORARY_SUSPENSION,
        reason: 'Concern being reviewed',
      });
      const made = await reportDeath();
      const createRunner = db.createQueryRunner.bind(db);
      let paused = false;
      jest.spyOn(db, 'createQueryRunner').mockImplementation((mode) => {
        const runner = createRunner(mode);
        const query = runner.query.bind(runner);
        runner.query = async (sql: string, parameters?: any[], structured?: true): Promise<any> => {
          const result = structured
            ? await query(sql, parameters, true)
            : await query(sql, parameters);
          if (
            !paused &&
            sql.includes('FROM "restriction_cases"') &&
            sql.includes('FOR UPDATE') &&
            parameters?.includes(recommendation.id)
          ) {
            paused = true;
            // Let the closure advance while the approval holds its case lock.
            await new Promise((resolve) => setTimeout(resolve, 250));
          }
          return result;
        };
        return runner;
      });
      const outcomes = await Promise.allSettled([
        restrictions.approve(orgA, recommendation.id, asAdmin(), {
          ...notes,
          scope: RestrictionScope.PLATFORM,
          memberMessage: 'Contact the coordinator.',
        }),
        closures.approve(orgA, made.id, asAdmin(), notes),
      ]);
      expect(paused).toBe(true);
      for (const outcome of outcomes) {
        if (outcome.status === 'rejected') expect(outcome.reason).toBeInstanceOf(ConflictException);
      }
      expect(await statusOf(otherVolunteer)).toBe(AccountStatus.DECEASED_CLOSED);
    });

    it('keeps one primary account open when reciprocal duplicate closures are approved together', async () => {
      const report = (member: string, primaryMember: string) =>
        closures.report(orgA, asCoordinator(), {
          kind: ClosureKind.DUPLICATE,
          member,
          primaryMember,
          reason: 'The same person has two accounts',
        });
      const first = await report(subjectPhone, receiverPhone);
      const second = await report(receiverPhone, subjectPhone);
      const createRunner = db.createQueryRunner.bind(db);
      let paused = false;
      jest.spyOn(db, 'createQueryRunner').mockImplementation((mode) => {
        const runner = createRunner(mode);
        const query = runner.query.bind(runner);
        runner.query = async (sql: string, parameters?: any[], structured?: true): Promise<any> => {
          const result = structured
            ? await query(sql, parameters, true)
            : await query(sql, parameters);
          if (!paused && sql === 'SELECT status FROM users WHERE id = $1') {
            paused = true;
            await new Promise((resolve) => setTimeout(resolve, 250));
          }
          return result;
        };
        return runner;
      });
      const decision = { ...notes, memberMessage: 'Use the account that stays open.' };
      const outcomes = await Promise.allSettled([
        closures.approve(orgA, first.id, asAdmin(), decision),
        closures.approve(orgA, second.id, asAdmin(), decision),
      ]);
      expect(outcomes.filter((outcome) => outcome.status === 'fulfilled')).toHaveLength(1);
      const failed = outcomes.find(
        (outcome) => outcome.status === 'rejected',
      ) as PromiseRejectedResult;
      expect(failed.reason).toBeInstanceOf(ConflictException);
      const accounts = await db.query('SELECT status FROM users WHERE id=ANY($1)', [
        [otherVolunteer, receiver],
      ]);
      expect(accounts.map((account: { status: string }) => account.status).sort()).toEqual([
        'ACTIVE',
        'DUPLICATE_CLOSED',
      ]);
    });

    it('serializes an appeal decision against reinstatement without deadlocking', async () => {
      const recommendation = await restrictions.recommend(orgA, asCoordinator(), {
        member: subjectPhone,
        restrictionType: GlobalRestrictionType.TEMPORARY_SUSPENSION,
        reason: 'Concern being reviewed',
      });
      await restrictions.approve(orgA, recommendation.id, asAdmin(), {
        ...notes,
        scope: RestrictionScope.PLATFORM,
        memberMessage: 'Contact the coordinator.',
      });
      const notifications = new NotificationsService(
        db.getRepository(PushDevice),
        db,
        new PushSender(new ConfigService()),
      );
      const appeals = new AppealsService(
        db,
        restrictions,
        closures,
        {} as never,
        notifications,
        audit,
      );
      const appeal = await appeals.fileMine(otherVolunteer, recommendation.id, {
        grounds: 'Please review the decision',
      });
      const createRunner = db.createQueryRunner.bind(db);
      let paused = false;
      jest.spyOn(db, 'createQueryRunner').mockImplementation((mode) => {
        const runner = createRunner(mode);
        const query = runner.query.bind(runner);
        runner.query = async (sql: string, parameters?: any[], structured?: true): Promise<any> => {
          const result = structured
            ? await query(sql, parameters, true)
            : await query(sql, parameters);
          if (
            !paused &&
            sql.includes('FROM "restriction_cases"') &&
            sql.includes('FOR UPDATE') &&
            parameters?.includes(recommendation.id)
          ) {
            paused = true;
            await new Promise((resolve) => setTimeout(resolve, 250));
          }
          return result;
        };
        return runner;
      });
      const outcomes = await Promise.allSettled([
        appeals.decide(orgA, appeal.id, asSuperAdmin(), {
          outcome: AppealOutcome.OVERTURNED,
          notes: 'Checked the evidence',
          memberMessage: 'Access is restored.',
        }),
        restrictions.reinstate(orgA, recommendation.id, asSuperAdmin(), notes),
      ]);
      expect(paused).toBe(true);
      for (const outcome of outcomes) {
        if (outcome.status === 'rejected') expect(outcome.reason).toBeInstanceOf(ConflictException);
      }
      expect(await statusOf(otherVolunteer)).toBe(AccountStatus.ACTIVE);
    });

    it('serializes a duplicate closure appeal against reopening without deadlocking', async () => {
      const made = await closures.report(orgA, asCoordinator(), {
        kind: ClosureKind.DUPLICATE,
        member: subjectPhone,
        primaryMember: receiverPhone,
        reason: 'Duplicate account reported',
      });
      await closures.approve(orgA, made.id, asAdmin(), {
        ...notes,
        memberMessage: 'Use the other account.',
      });
      const notifications = new NotificationsService(
        db.getRepository(PushDevice),
        db,
        new PushSender(new ConfigService()),
      );
      const appeals = new AppealsService(
        db,
        restrictions,
        closures,
        {} as never,
        notifications,
        audit,
      );
      const appeal = await appeals.fileMine(otherVolunteer, made.id, {
        grounds: 'These are different people',
      });
      const createRunner = db.createQueryRunner.bind(db);
      let paused = false;
      jest.spyOn(db, 'createQueryRunner').mockImplementation((mode) => {
        const runner = createRunner(mode);
        const query = runner.query.bind(runner);
        runner.query = async (sql: string, parameters?: any[], structured?: true): Promise<any> => {
          const result = structured
            ? await query(sql, parameters, true)
            : await query(sql, parameters);
          if (
            !paused &&
            sql.includes('FROM "account_closures"') &&
            sql.includes('FOR UPDATE') &&
            parameters?.includes(made.id)
          ) {
            paused = true;
            await new Promise((resolve) => setTimeout(resolve, 250));
          }
          return result;
        };
        return runner;
      });
      const outcomes = await Promise.allSettled([
        appeals.decide(orgA, appeal.id, asSuperAdmin(), {
          outcome: AppealOutcome.OVERTURNED,
          notes: 'Checked the identity evidence',
          memberMessage: 'Your account is reopened.',
        }),
        closures.reopen(orgA, made.id, asSuperAdmin(), notes),
      ]);
      expect(paused).toBe(true);
      for (const outcome of outcomes) {
        if (outcome.status === 'rejected') expect(outcome.reason).toBeInstanceOf(ConflictException);
      }
      expect(await statusOf(otherVolunteer)).toBe(AccountStatus.ACTIVE);
    });

    it('pays once when two administrators approve the same transfer together', async () => {
      await nominate();
      const made = await closedDeath();
      await closures.recommendTransfer(orgA, made.id, asCoordinator(), {
        receiver: receiverPhone,
        notes: 'ID seen in person',
      });
      const outcomes = await Promise.allSettled([
        closures.approveTransfer(orgA, made.id, asAdmin(), notes),
        closures.approveTransfer(orgA, made.id, asSuperAdmin(), notes),
      ]);
      expect(outcomes.filter((o) => o.status === 'fulfilled')).toHaveLength(1);
      expect(await wallet(receiver)).toMatchObject({ balance: 1 });
      expect(await wallet(otherVolunteer)).toMatchObject({ balance: 0, status: 'CLOSED' });
      expect(
        await db.query('SELECT tx_type FROM time_credit_ledger WHERE closure_id=$1', [made.id]),
      ).toHaveLength(2);
    });

    it('leaves credits under an open review behind, and they can follow once it ends', async () => {
      await nominate();
      const review = await controls.openReview(orgA, coordinator, {
        amount: 0.5,
        idempotencyKey: randomUUID(),
        reason: 'Looking into this visit',
        sourceEntryId: earningSource,
      });
      const made = await closedDeath();
      const available = await db.transaction((m) => controls.estateAvailable(m, otherVolunteer));
      expect(available).toBe(0.5);
      const pass = async () => {
        await closures.recommendTransfer(orgA, made.id, asCoordinator(), {
          receiver: receiverPhone,
          notes: 'ID seen in person',
        });
        return closures.approveTransfer(orgA, made.id, asAdmin(), notes);
      };
      expect((await pass()).amount).toBe(0.5);
      expect(await wallet(receiver)).toMatchObject({ balance: 0.5 });
      expect(await wallet(otherVolunteer)).toMatchObject({ balance: 0, frozen: 0.5 });

      await controls.investigate(orgA, coordinator, review.id, { investigation: 'All in order' });
      await controls.resolve(orgA, admin, review.id, {
        decision: 'RELEASE',
        resolution: 'Evidence reviewed and decision authorized',
      });
      expect((await pass()).amount).toBe(0.5);
      expect(await wallet(receiver)).toMatchObject({ balance: 1 });
      const [closure] = await db.query(
        'SELECT transferred_credits::float AS moved FROM account_closures WHERE id=$1',
        [made.id],
      );
      expect(closure.moved).toBe(1);
    });

    it('passes on what a visit under way earned after the account closed', async () => {
      await nominate();
      const made = await closedDeath();
      const held = await earn();
      expect(held!.held).toBe(true);
      expect(await wallet(otherVolunteer)).toMatchObject({ balance: 1, frozen: 1 });
      await closures.recommendTransfer(orgA, made.id, asCoordinator(), {
        receiver: receiverPhone,
        notes: 'ID seen in person',
      });
      expect((await closures.approveTransfer(orgA, made.id, asAdmin(), notes)).amount).toBe(2);
      expect(await wallet(otherVolunteer)).toMatchObject({ balance: 0, frozen: 0 });
      expect(await wallet(receiver)).toMatchObject({ balance: 2 });
    });

    it('needs a Super Admin when the account’s phone is not the one the member named', async () => {
      await nominate('+919000000066');
      const made = await closedDeath();
      await closures.recommendTransfer(orgA, made.id, asCoordinator(), {
        receiver: receiverPhone,
        notes: 'They changed their number',
      });
      await expect(closures.approveTransfer(orgA, made.id, asAdmin(), notes)).rejects.toThrow(
        'A Super Admin must decide',
      );
      expect(await wallet(receiver)).toBeUndefined();
      await closures.approveTransfer(orgA, made.id, asSuperAdmin(), notes);
      expect(await wallet(receiver)).toMatchObject({ balance: 1 });
    });

    it('reviews a nominee named within 30 days of the death, but not one named long before', async () => {
      await nominate(receiverPhone, '2026-01-01');
      const late = await closedDeath();
      expect((await closures.detail(orgA, late.id, asCoordinator())).nomineeUnderReview).toBe(true);
      await closures.reopen(orgA, late.id, asSuperAdmin(), notes);

      await db.query('UPDATE death_nominees SET created_at=$1', ['2025-01-01']);
      const early = await closedDeath();
      expect((await closures.detail(orgA, early.id, asCoordinator())).nomineeUnderReview).toBe(
        false,
      );
    });

    it('will not close the last Super Admin', async () => {
      const other = staff(admin, [UserRole.SUPER_ADMIN], true);
      const made = await closures.report(orgA, other, {
        kind: ClosureKind.DECEASED,
        member: '+919000000089',
        reason: 'Certificate seen at the office',
        dateOfDeath: DEATH,
        evidenceType: ClosureEvidenceType.DEATH_CERTIFICATE,
        evidenceLast4: '4821',
      });
      expect(made.level).toBe('SUPER_ADMIN');
      const decider = staff(coordinator, [UserRole.SUPER_ADMIN], true);
      await expect(closures.approve(orgA, made.id, decider, notes)).rejects.toThrow(
        'no active Super Admin',
      );
      expect(await statusOf(superAdmin)).toBe('ACTIVE');
    });

    it('puts everything back on reopening, except staff roles', async () => {
      const staffMember = (
        await db.query('SELECT id FROM organization_memberships WHERE user_id=$1', [otherVolunteer])
      )[0].id;
      await db.query(
        "INSERT INTO membership_role_grants(membership_id,role,granted_by) VALUES($1,'COORDINATOR',$2)",
        [staffMember, coordinator],
      );
      const made = await closures.report(orgA, asAdmin(), {
        kind: ClosureKind.DECEASED,
        member: subjectPhone,
        reason: 'Certificate seen at the office',
        dateOfDeath: DEATH,
        evidenceType: ClosureEvidenceType.DEATH_CERTIFICATE,
        evidenceLast4: '4821',
      });
      await closures.approve(orgA, made.id, asSuperAdmin(), notes);
      expect(await statusOf(otherVolunteer)).toBe(AccountStatus.DECEASED_CLOSED);
      await earn();

      await expect(closures.reopen(orgA, made.id, asAdmin(), notes)).rejects.toThrow(
        ForbiddenException,
      );
      await closures.reopen(orgA, made.id, asSuperAdmin(), notes);
      expect(await statusOf(otherVolunteer)).toBe(AccountStatus.ACTIVE);
      // What they earned while closed comes back with the account.
      expect(await wallet(otherVolunteer)).toEqual({ balance: 2, frozen: 0, status: 'ACTIVE' });
      const grants = await db.query(
        'SELECT role, status FROM membership_role_grants WHERE membership_id=$1 ORDER BY role',
        [staffMember],
      );
      expect(grants).toEqual([
        { role: 'COORDINATOR', status: 'REVOKED' },
        { role: 'VOLUNTEER', status: 'ACTIVE' },
      ]);
      const [member] = await db.query('SELECT status FROM organization_memberships WHERE id=$1', [
        staffMember,
      ]);
      expect(member.status).toBe('APPROVED');
    });

    it('frees a duplicate’s ID, and returns it if nobody else has taken it', async () => {
      await verified(otherVolunteer, 'same-document');
      const made = await closures.report(orgA, asCoordinator(), {
        kind: ClosureKind.DUPLICATE,
        member: subjectPhone,
        primaryMember: receiverPhone,
        reason: 'Same person, same document',
      });
      await expect(closures.approve(orgA, made.id, asAdmin(), notes)).rejects.toThrow(
        'what the person is told',
      );
      await closures.approve(orgA, made.id, asAdmin(), {
        ...notes,
        memberMessage: 'You have another account, which stays open.',
      });
      const fingerprint = async () =>
        (
          await db.query(
            'SELECT document_fingerprint AS value FROM verified_identities WHERE user_id=$1',
            [otherVolunteer],
          )
        )[0].value;
      expect(await fingerprint()).toBeNull();
      await closures.reopen(orgA, made.id, asSuperAdmin(), notes);
      expect(await fingerprint()).toBe('same-document');
    });

    it('ends a waiting recommendation when the account closes', async () => {
      const recommended = await restrictions.recommend(orgA, asCoordinator(), {
        member: subjectPhone,
        restrictionType: GlobalRestrictionType.TEMPORARY_SUSPENSION,
        reason: 'A concern about a visit',
      });
      await closedDeath();
      const [found] = await db.query('SELECT status FROM restriction_cases WHERE id=$1', [
        recommended.id,
      ]);
      expect(found.status).toBe('REFUSED');
    });

    it('refuses an estate ledger entry with no closure behind it', async () => {
      const { id: walletId } = (
        await db.query('SELECT id FROM universal_time_wallets WHERE user_id=$1', [otherVolunteer])
      )[0];
      await expect(
        db.query(
          `INSERT INTO time_credit_ledger(wallet_id,amount,balance_after,held,tx_type,originating_org_id,frozen_delta)
           VALUES($1,1,2,false,'ESTATE_RECEIVED',$2,0)`,
          [walletId, orgA],
        ),
      ).rejects.toThrow('chk_ledger_estate');
    });

    describe('nominees', () => {
      const current = () =>
        db.query(
          'SELECT nominee_name AS name, nominee_phone AS phone, replaced_at FROM death_nominees WHERE user_id=$1 ORDER BY created_at',
          [otherVolunteer],
        );
      const set = (over: Record<string, string> = {}) =>
        nominees.set(otherVolunteer, {
          name: 'Fathima Rahman',
          phone: '9000000077',
          code: '123456',
          ...over,
        });

      it('keeps earlier nominees when changed, and does nothing for the same one', async () => {
        await set();
        await set();
        expect(await current()).toHaveLength(1);
        await set({ phone: '9000000066' });
        const rows = await current();
        expect(rows).toHaveLength(2);
        expect(rows[0].replaced_at).not.toBeNull();
        expect(rows[1].replaced_at).toBeNull();
        expect((await nominees.mine(otherVolunteer)).nominee?.phone).toBe('+919000000066');
        await nominees.remove(otherVolunteer, { code: '123456' });
        expect((await nominees.mine(otherVolunteer)).nominee).toBeNull();
        expect(await current()).toHaveLength(2);
      });

      it('refuses a wrong code, a token for another phone, and your own number', async () => {
        await expect(set({ code: '000000' })).rejects.toThrow(BadRequestException);
        await expect(
          nominees.set(otherVolunteer, { name: 'Fathima Rahman', phone: '9000000077' }),
        ).rejects.toThrow(BadRequestException);
        await expect(
          nominees.set(otherVolunteer, {
            name: 'Fathima Rahman',
            phone: '9000000077',
            idToken: '+919000000099',
          }),
        ).rejects.toThrow(ForbiddenException);
        await expect(set({ phone: subjectPhone })).rejects.toThrow('someone other than yourself');
        expect(await current()).toHaveLength(0);
        await nominees.set(otherVolunteer, {
          name: 'Fathima Rahman',
          phone: '9000000077',
          idToken: subjectPhone,
        });
        expect(await current()).toHaveLength(1);
      });

      it('cannot be changed once the account is closed or restricted', async () => {
        await db.query("UPDATE users SET status='DECEASED_CLOSED' WHERE id=$1", [otherVolunteer]);
        await expect(set()).rejects.toThrow(ForbiddenException);
      });
    });

    describe('after a move to a new number', () => {
      const moved = (oldPhone: string, newPhone: string, subject: string, decidedOn: string) =>
        db.query(
          `INSERT INTO phone_recovery_cases(reference,organization_id,subject_user_id,subject_membership_id,
             old_phone,new_phone,level,status,document_type,document_last4,document_result,reason,
             opened_by_user_id,confirmed_at,decided_by_user_id,decided_at)
           VALUES($1,$2,$3,(SELECT id FROM organization_memberships WHERE user_id=$3 LIMIT 1),$4,$5,
             'COORDINATOR','COMPLETED','AADHAAR_CARD','9012','MATCHED','Seen at the office',$6,$7,$6,$7)`,
          [`PHN-${oldPhone}`, orgA, subject, oldPhone, newPhone, coordinator, decidedOn],
        );

      it('no longer treats a number that has moved as the named nominee', async () => {
        await nominate();
        await moved(receiverPhone, '+919000000055', receiver, '2025-06-01');
        const made = await closedDeath();
        await closures.recommendTransfer(orgA, made.id, asCoordinator(), {
          receiver: receiverPhone,
          notes: 'A stranger later holds the number',
        });
        expect(
          (await closures.detail(orgA, made.id, asCoordinator())).transfer.receiverMatchesNominee,
        ).toBe(false);
        await expect(closures.approveTransfer(orgA, made.id, asAdmin(), notes)).rejects.toThrow(
          'A Super Admin must decide',
        );
        await closures.approveTransfer(orgA, made.id, asSuperAdmin(), notes);
        expect(await wallet(receiver)).toMatchObject({ balance: 1 });
      });

      it('still trusts a number that moved before the nominee was named', async () => {
        await moved(receiverPhone, '+919000000055', receiver, '2024-06-01');
        await nominate();
        const made = await closedDeath();
        await closures.recommendTransfer(orgA, made.id, asCoordinator(), {
          receiver: receiverPhone,
          notes: 'Checked',
        });
        await closures.approveTransfer(orgA, made.id, asAdmin(), notes);
        expect(await wallet(receiver)).toMatchObject({ balance: 1 });
      });

      it('reviews a nominee named within 30 days after the member’s own move', async () => {
        await nominate(receiverPhone, '2025-06-10');
        await moved(subjectPhone, '+919000000054', otherVolunteer, '2025-06-01');
        const made = await closedDeath();
        expect((await closures.detail(orgA, made.id, asCoordinator())).nomineeUnderReview).toBe(
          true,
        );
      });

      it('does not review a nominee named well after the move', async () => {
        await nominate(receiverPhone, '2025-09-10');
        await moved(subjectPhone, '+919000000054', otherVolunteer, '2025-06-01');
        const made = await closedDeath();
        expect((await closures.detail(orgA, made.id, asCoordinator())).nomineeUnderReview).toBe(
          false,
        );
      });
    });
  });

  describe('lost phone recovery', () => {
    const subjectPhone = '+919000000002';
    const newPhone = '+919000000050';
    const DOCUMENT = '123456789012';
    const notes = { notes: 'Checked by staff' };
    let recoveries: PhoneRecoveryService;
    let people: PeopleService;
    let closures: ClosuresService;
    let nominees: NomineeService;
    let auth: AuthService;
    let admin: string;
    let superAdmin: string;

    const staff = (userId: string, roles: UserRole[], isSuperAdmin = false) =>
      ({
        userId,
        organizationId: orgA,
        membershipId: 'membership',
        membershipStatus: MembershipStatus.APPROVED,
        roles,
        isSuperAdmin,
      }) as EvaluatedMembershipContext;
    const asCoordinator = () => staff(coordinator, [UserRole.COORDINATOR]);
    const asAdmin = () => staff(admin, [UserRole.MUNICIPALITY_ADMIN]);
    const asSuperAdmin = () => staff(superAdmin, [UserRole.SUPER_ADMIN], true);

    const verifyOnRecord = (membership = otherMember) =>
      people.decideIdentity(orgA, membership, coordinator, {
        decision: 'VERIFY',
        documentType: 'AADHAAR_CARD',
        documentNumber: DOCUMENT,
      });
    const open = (actor = asCoordinator(), overrides: Record<string, unknown> = {}) =>
      recoveries.open(orgA, actor, {
        member: subjectPhone,
        newPhone,
        documentType: IdentityDocumentType.AADHAAR_CARD,
        documentNumber: DOCUMENT,
        reason: 'Aadhaar card seen at the office',
        ...overrides,
      } as never);
    /** The person signs in with the new SIM, which makes an empty account, and confirms. */
    const confirmFromNewPhone = async (caseId: string, phone = newPhone) => {
      const session = await auth.signInVerifiedPhone(phone, {});
      await recoveries.confirm(session.user.id, caseId, { code: '123456' });
      return session.user.id;
    };
    const ready = async () => {
      await verifyOnRecord();
      const made = await open();
      const placeholder = await confirmFromNewPhone(made.id);
      return { made, placeholder };
    };
    const userRow = async (userId: string) =>
      (await db.query('SELECT phone_e164 AS phone, status FROM users WHERE id=$1', [userId]))[0];
    const liveSessions = async (userId: string) =>
      Number(
        (
          await db.query(
            'SELECT count(*) FROM authentication_sessions WHERE user_id=$1 AND revoked_at IS NULL',
            [userId],
          )
        )[0].count,
      );

    beforeEach(async () => {
      const notifications = new NotificationsService(
        db.getRepository(PushDevice),
        db,
        new PushSender(new ConfigService()),
      );
      const controls = new CreditControlsService(db, audit);
      const restrictions = new RestrictionsService(
        db,
        notifications,
        audit,
        requests,
        controls,
        {} as never,
        loyalty,
      );
      closures = new ClosuresService(db, notifications, audit, restrictions, controls, loyalty);
      people = new PeopleService(
        db,
        new ConfigService({ NODE_ENV: 'test', JWT_SECRET: 'disposable-integration-test-secret' }),
        audit,
      );
      const codes = { confirmOwnPhoneCode: async (_: string, code: string) => code === '123456' };
      const tokens = { verifyPhoneToken: async (token: string) => token };
      recoveries = new PhoneRecoveryService(
        db,
        notifications,
        audit,
        restrictions,
        people,
        codes as never,
        tokens as never,
      );
      nominees = new NomineeService(db, codes as never, tokens as never, audit);
      auth = new AuthService(
        db.getRepository(OtpChallenge),
        db.getRepository(AuthenticationSession),
        db.getRepository(User),
        db.getRepository(Organization),
        db.getRepository(OrganizationMembership),
        db,
        new JwtService({ secret: 'disposable-integration-test-secret' }),
        new ConfigService({ NODE_ENV: 'test', AUTH_ALLOW_MOCK_OTP: 'true' }),
        audit,
        { sendOtp: jest.fn() } as unknown as SmsService,
      );
      const grant = async (phone: string, role: string) => {
        const userId = await id('INSERT INTO users(phone_e164) VALUES($1) RETURNING id', [phone]);
        const membership = await id(
          "INSERT INTO organization_memberships(organization_id,user_id,status) VALUES($1,$2,'APPROVED') RETURNING id",
          [orgA, userId],
        );
        await db.query(
          'INSERT INTO membership_role_grants(membership_id,role,granted_by) VALUES($1,$2,$3)',
          [membership, role, coordinator],
        );
        return userId;
      };
      admin = await grant('+919000000088', 'MUNICIPALITY_ADMIN');
      superAdmin = await grant('+919000000089', 'SUPER_ADMIN');
      await db.query('INSERT INTO universal_time_wallets(user_id,balance_credits) VALUES($1,5)', [
        otherVolunteer,
      ]);
    });

    it('accepts an in-person identity check without storing document digits', async () => {
      const made = await recoveries.open(orgA, asCoordinator(), {
        member: subjectPhone,
        newPhone,
        verifiedInPerson: true,
        reason: 'Identity checked in person',
      });
      expect(made).toMatchObject({ documentResult: 'MANUALLY_VERIFIED', needsSuperAdmin: true });
      await confirmFromNewPhone(made.id);
      await expect(recoveries.approve(orgA, made.id, asAdmin(), notes)).rejects.toThrow(ForbiddenException);
      await recoveries.approve(orgA, made.id, asSuperAdmin(), notes);
      expect(await userRow(otherVolunteer)).toMatchObject({ phone: newPhone, status: 'ACTIVE' });
    });

    it('moves the number and keeps the same account, wallet and membership', async () => {
      const { made, placeholder } = await ready();
      const old = await auth.signInVerifiedPhone(subjectPhone, {});
      await db.query(
        "INSERT INTO push_devices(user_id,token,platform) VALUES($1,'old-phone','ANDROID'),($2,'new-phone','ANDROID')",
        [otherVolunteer, placeholder],
      );
      expect(old.user.id).toBe(otherVolunteer);

      await recoveries.approve(orgA, made.id, asAdmin(), notes);

      expect(await userRow(otherVolunteer)).toMatchObject({ phone: newPhone, status: 'ACTIVE' });
      const [wallet] = await db.query(
        'SELECT balance_credits::float AS balance, status FROM universal_time_wallets WHERE user_id=$1',
        [otherVolunteer],
      );
      expect(wallet).toEqual({ balance: 5, status: 'ACTIVE' });
      const [membership] = await db.query(
        'SELECT status FROM organization_memberships WHERE id=$1',
        [otherMember],
      );
      expect(membership.status).toBe('APPROVED');
      // Every phone signed in until now is signed out, on both accounts.
      expect(await liveSessions(otherVolunteer)).toBe(0);
      expect(await liveSessions(placeholder)).toBe(0);
      expect(await db.query('SELECT 1 FROM push_devices')).toHaveLength(0);
      // The empty account keeps its row, and gives up the number.
      expect(await userRow(placeholder)).toMatchObject({
        status: 'RECOVERY_PLACEHOLDER_RETIRED',
        phone: expect.stringMatching(/^retired-/),
      });
      const [emptyWallet] = await db.query(
        'SELECT status FROM universal_time_wallets WHERE user_id=$1',
        [placeholder],
      );
      expect(emptyWallet.status).toBe('CLOSED');
      // Signing in with the new number now reaches the original account.
      const next = await auth.signInVerifiedPhone(newPhone, {});
      expect(next.user.id).toBe(otherVolunteer);
      expect(next.roles).toEqual([]);
    });

    it('cancels a merchant code waiting on the old phone, and keeps the coins', async () => {
      const { made } = await ready();
      const wallet = await id(
        'INSERT INTO loyalty_wallets(organization_id,user_id,balance_coins) VALUES($1,$2,10) RETURNING id',
        [orgA, otherVolunteer],
      );
      const merchant = await id(
        `INSERT INTO organization_merchants(organization_id,owner_user_id,name,address,phone,status)
         VALUES($1,$2,'Tea shop','Beach Road','+919000000077','APPROVED') RETURNING id`,
        [orgA, coordinator],
      );
      const offer = await id(
        `INSERT INTO merchant_offers(organization_id,merchant_id,title,description,terms,coins,starts_at,
           ends_at,redemption_limit,status,proposed_by,client_operation_id)
         VALUES($1,$2,'Tea','A cup of tea','One a day',5,now()-interval '1 day',now()+interval '1 day',
           10,'APPROVED',$3,gen_random_uuid()) RETURNING id`,
        [orgA, merchant, coordinator],
      );
      const code = await id(
        `INSERT INTO loyalty_redemptions(organization_id,user_id,wallet_id,merchant_id,offer_id,coins,
           token_hash,code_hash,client_operation_id,expires_at)
         VALUES($1,$2,$3,$4,$5,5,repeat('a',64),repeat('b',64),gen_random_uuid(),now()+interval '5 minutes')
         RETURNING id`,
        [orgA, otherVolunteer, wallet, merchant, offer],
      );

      await recoveries.approve(orgA, made.id, asAdmin(), notes);

      const [redemption] = await db.query('SELECT status FROM loyalty_redemptions WHERE id=$1', [
        code,
      ]);
      expect(redemption.status).toBe('CANCELLED');
      const [coins] = await db.query(
        'SELECT balance_coins::float AS balance, status FROM loyalty_wallets WHERE id=$1',
        [wallet],
      );
      expect(coins).toEqual({ balance: 10, status: 'ACTIVE' });
    });

    it('warns the old phones when a case opens, and changes nothing yet', async () => {
      await verifyOnRecord();
      const session = await auth.signInVerifiedPhone(subjectPhone, {});
      await open();
      const [notice] = await db.query(
        "SELECT title, body FROM notification_outbox WHERE user_id=$1 AND type='PHONE_RECOVERY_OPENED'",
        [otherVolunteer],
      );
      expect(notice.body).not.toContain(newPhone);
      expect(notice.body).not.toContain('Aadhaar');
      expect(await userRow(otherVolunteer)).toMatchObject({ phone: subjectPhone });
      expect(await liveSessions(session.user.id)).toBe(1);
    });

    it('cannot be approved until the new number has proved itself', async () => {
      await verifyOnRecord();
      const made = await open();
      await expect(recoveries.approve(orgA, made.id, asAdmin(), notes)).rejects.toThrow(
        'has not confirmed',
      );
      const session = await auth.signInVerifiedPhone(newPhone, {});
      await expect(
        recoveries.confirm(session.user.id, made.id, { code: '000000' }),
      ).rejects.toThrow(BadRequestException);
      await expect(
        recoveries.confirm(session.user.id, made.id, { idToken: '+919000000051' }),
      ).rejects.toThrow(ForbiddenException);
      await recoveries.confirm(session.user.id, made.id, { idToken: newPhone });
      await recoveries.approve(orgA, made.id, asAdmin(), notes);
      expect(await userRow(otherVolunteer)).toMatchObject({ phone: newPhone });
    });

    it('lets only the holder of the new number confirm or decline', async () => {
      await verifyOnRecord();
      const made = await open();
      await expect(recoveries.confirm(volunteer, made.id, { code: '123456' })).rejects.toThrow(
        'Case not found',
      );
      await expect(recoveries.decline(volunteer, made.id)).rejects.toThrow('Case not found');
    });

    it('shows whoever holds the new number only a reference', async () => {
      await verifyOnRecord();
      const made = await open();
      const session = await auth.signInVerifiedPhone(newPhone, {});
      const seen = await recoveries.mine(session.user.id);
      expect(seen.pending).toEqual({
        id: made.id,
        reference: made.reference,
        communityName: 'Organization A',
        status: 'OPENED',
      });
      expect(JSON.stringify(seen)).not.toContain(subjectPhone);
      expect((await recoveries.mine(volunteer)).pending).toBeNull();
    });

    it('ends the case if the holder of the new number says it is not them', async () => {
      await verifyOnRecord();
      const made = await open();
      const session = await auth.signInVerifiedPhone(newPhone, {});
      await recoveries.decline(session.user.id, made.id);
      expect((await recoveries.detail(orgA, made.id, asAdmin())).status).toBe('REFUSED');
      expect(await userRow(otherVolunteer)).toMatchObject({ phone: subjectPhone });
      expect((await recoveries.mine(session.user.id)).pending).toBeNull();
      // The case has gone, so someone else can open one for that person.
      await open(asCoordinator(), { newPhone: '+919000000051' });
    });

    describe('who decides', () => {
      it('refuses a coordinator, and whoever opened the case', async () => {
        const { made } = await ready();
        await expect(recoveries.approve(orgA, made.id, asCoordinator(), notes)).rejects.toThrow(
          'Municipality Admin must decide',
        );
        const byAdmin = await recoveries.withdraw(orgA, made.id, asCoordinator(), notes);
        expect(byAdmin.status).toBe('WITHDRAWN');
        const second = await open(asAdmin());
        const session = await auth.signInVerifiedPhone(newPhone, {});
        await recoveries.confirm(session.user.id, second.id, { code: '123456' });
        await expect(recoveries.approve(orgA, second.id, asAdmin(), notes)).rejects.toThrow(
          'someone else must decide',
        );
        await recoveries.approve(orgA, second.id, asSuperAdmin(), notes);
      });

      it('sends a document that does not match to a Super Admin', async () => {
        await verifyOnRecord();
        const made = await open(asCoordinator(), { documentNumber: '999988887777' });
        expect(made).toMatchObject({ needsSuperAdmin: true, documentResult: 'DIFFERENT' });
        await confirmFromNewPhone(made.id);
        await expect(recoveries.approve(orgA, made.id, asAdmin(), notes)).rejects.toThrow(
          'A Super Admin must decide',
        );
        await recoveries.approve(orgA, made.id, asSuperAdmin(), notes);
      });

      it('sends an account with no document on record to a Super Admin', async () => {
        const made = await open();
        expect(made).toMatchObject({ needsSuperAdmin: true, documentResult: 'NONE_ON_RECORD' });
      });

      it('sends someone in several communities to a Super Admin', async () => {
        await verifyOnRecord(memberA);
        const made = await open(asCoordinator(), { member: '+919000000001' });
        expect(made).toMatchObject({ needsSuperAdmin: true, documentResult: 'MATCHED' });
      });

      it('refuses a document that verifies a different account, and records the attempt', async () => {
        await verifyOnRecord(memberA);
        await expect(open()).rejects.toThrow('already verifies another account');
        expect(await db.query('SELECT 1 FROM phone_recovery_cases')).toHaveLength(0);
        expect(
          await db.query(
            "SELECT 1 FROM audit_events WHERE event_type='PHONE_RECOVERY_DOCUMENT_REFUSED'",
          ),
        ).toHaveLength(1);
      });

      it('keeps a coordinator from opening a case about an administrator', async () => {
        await expect(open(asCoordinator(), { member: '+919000000088' })).rejects.toThrow(
          'higher level',
        );
      });

      it('never lets someone act on their own case, or read it', async () => {
        await expect(open(staff(otherVolunteer, [UserRole.COORDINATOR]))).rejects.toThrow(
          ForbiddenException,
        );
        await verifyOnRecord();
        const made = await open();
        const own = staff(otherVolunteer, [UserRole.MUNICIPALITY_ADMIN]);
        await expect(recoveries.detail(orgA, made.id, own)).rejects.toThrow('Case not found');
        await expect(recoveries.refuse(orgA, made.id, own, notes)).rejects.toThrow(
          'Case not found',
        );
        expect(await recoveries.list(orgA, own, true)).toHaveLength(0);
      });

      it('lets the only other Super Admin both open and approve for a Super Admin', async () => {
        const second = await id(
          "INSERT INTO users(phone_e164) VALUES('+919000000087') RETURNING id",
        );
        const membership = await id(
          "INSERT INTO organization_memberships(organization_id,user_id,status) VALUES($1,$2,'APPROVED') RETURNING id",
          [orgA, second],
        );
        await db.query(
          "INSERT INTO membership_role_grants(membership_id,role,granted_by) VALUES($1,'SUPER_ADMIN',$2)",
          [membership, coordinator],
        );
        const lost = await open(asSuperAdmin(), { member: '+919000000087' });
        await confirmFromNewPhone(lost.id);
        await recoveries.approve(orgA, lost.id, asSuperAdmin(), notes);
        expect(await userRow(second)).toMatchObject({ phone: newPhone });
      });

      it('holds the opener back when a third Super Admin could decide', async () => {
        const grantSuper = async (phone: string) => {
          const userId = await id('INSERT INTO users(phone_e164) VALUES($1) RETURNING id', [phone]);
          const membership = await id(
            "INSERT INTO organization_memberships(organization_id,user_id,status) VALUES($1,$2,'APPROVED') RETURNING id",
            [orgA, userId],
          );
          await db.query(
            "INSERT INTO membership_role_grants(membership_id,role,granted_by) VALUES($1,'SUPER_ADMIN',$2)",
            [membership, coordinator],
          );
          return userId;
        };
        await grantSuper('+919000000087');
        await grantSuper('+919000000086');
        const lost = await open(asSuperAdmin(), { member: '+919000000087' });
        await confirmFromNewPhone(lost.id);
        await expect(recoveries.approve(orgA, lost.id, asSuperAdmin(), notes)).rejects.toThrow(
          'someone else must decide',
        );
      });
    });

    describe('when the new number already has an account', () => {
      it('refuses an account with real standing', async () => {
        await verifyOnRecord();
        await expect(open(asCoordinator(), { newPhone: '+919000000001' })).rejects.toThrow(
          'its own account',
        );
      });

      it('refuses an account that has credit history, even with no membership', async () => {
        await verifyOnRecord();
        const other = await id('INSERT INTO users(phone_e164) VALUES($1) RETURNING id', [newPhone]);
        await db.query('INSERT INTO universal_time_wallets(user_id,balance_credits) VALUES($1,1)', [
          other,
        ]);
        await expect(open()).rejects.toThrow('its own account');
      });

      it.each([
        [
          'coins',
          (user: string) =>
            db.query(
              'INSERT INTO loyalty_wallets(organization_id,user_id,frozen_coins) VALUES($1,$2,3)',
              [orgA, user],
            ),
        ],
        [
          'coin history',
          async (user: string) => {
            const wallet = await id(
              'INSERT INTO loyalty_wallets(organization_id,user_id) VALUES($1,$2) RETURNING id',
              [orgA, user],
            );
            await db.query(
              `INSERT INTO loyalty_ledger(wallet_id,organization_id,user_id,amount,balance_after,frozen_after,
                 tx_type,event_key)
               VALUES($1,$2,$3,2,2,0,'ENGAGEMENT_EARNED','award-1')`,
              [wallet, orgA, user],
            );
          },
        ],
        [
          'a merchant',
          (user: string) =>
            db.query(
              `INSERT INTO organization_merchants(organization_id,owner_user_id,name,address,phone)
               VALUES($1,$2,'Tea shop','Beach Road',$3)`,
              [orgA, user, newPhone],
            ),
        ],
      ])('refuses an account with %s, even with no membership', async (_, add) => {
        await verifyOnRecord();
        const other = await id('INSERT INTO users(phone_e164) VALUES($1) RETURNING id', [newPhone]);
        await add(other);
        await expect(open()).rejects.toThrow('its own account');
      });

      it('asks staff to reject a waiting application first, then accepts the number', async () => {
        await verifyOnRecord();
        const other = await id('INSERT INTO users(phone_e164) VALUES($1) RETURNING id', [newPhone]);
        const application = await id(
          "INSERT INTO organization_memberships(organization_id,user_id,status) VALUES($1,$2,'APPLIED') RETURNING id",
          [orgA, other],
        );
        await expect(open()).rejects.toThrow('waiting membership application');
        await db.query("UPDATE organization_memberships SET status='REJECTED' WHERE id=$1", [
          application,
        ]);
        const made = await open();
        await recoveries.confirm(other, made.id, { code: '123456' });
        await recoveries.approve(orgA, made.id, asAdmin(), notes);
        expect(await userRow(other)).toMatchObject({ status: 'RECOVERY_PLACEHOLDER_RETIRED' });
      });

      it('looks again at approval, in case the number gained standing while waiting', async () => {
        const { made, placeholder } = await ready();
        await db.query(
          "INSERT INTO organization_memberships(organization_id,user_id,status) VALUES($1,$2,'APPROVED')",
          [orgA, placeholder],
        );
        await expect(recoveries.approve(orgA, made.id, asAdmin(), notes)).rejects.toThrow(
          'its own account',
        );
        expect(await userRow(otherVolunteer)).toMatchObject({ phone: subjectPhone });
      });
    });

    describe('the old number', () => {
      const moveAway = async () => {
        const { made } = await ready();
        await recoveries.approve(orgA, made.id, asAdmin(), notes);
        return made;
      };

      it('refuses sign-in for 90 days without creating an account', async () => {
        await moveAway();
        const before = await db.getRepository(User).count();
        await expect(auth.signInVerifiedPhone(subjectPhone, {})).rejects.toThrow(
          'cannot be used right now',
        );
        expect(await db.getRepository(User).count()).toBe(before);
      });

      it('is free again once 90 days have passed', async () => {
        const made = await moveAway();
        await db.query(
          "UPDATE phone_recovery_cases SET decided_at = now() - interval '91 days' WHERE id=$1",
          [made.id],
        );
        const session = await auth.signInVerifiedPhone(subjectPhone, {});
        expect(session.user.id).not.toBe(otherVolunteer);
      });

      it('cannot be used as someone else’s new number while held', async () => {
        await moveAway();
        await verifyOnRecord(memberA).catch(() => undefined);
        await expect(
          open(asCoordinator(), { member: '+919000000001', newPhone: subjectPhone }),
        ).rejects.toThrow(ConflictException);
      });
    });

    describe('undoing a move', () => {
      it('puts the old number back, signs everyone out, and frees the new one', async () => {
        const { made } = await ready();
        await recoveries.approve(orgA, made.id, asAdmin(), notes);
        const session = await auth.signInVerifiedPhone(newPhone, {});
        expect(session.user.id).toBe(otherVolunteer);

        await expect(recoveries.reverse(orgA, made.id, asAdmin(), notes)).rejects.toThrow(
          'A Super Admin must undo',
        );
        await recoveries.reverse(orgA, made.id, asSuperAdmin(), notes);

        expect(await userRow(otherVolunteer)).toMatchObject({ phone: subjectPhone });
        expect(await liveSessions(otherVolunteer)).toBe(0);
        expect((await auth.signInVerifiedPhone(subjectPhone, {})).user.id).toBe(otherVolunteer);
        expect((await auth.signInVerifiedPhone(newPhone, {})).user.id).not.toBe(otherVolunteer);
      });

      it('refuses whoever approved the move', async () => {
        const { made } = await ready();
        await recoveries.approve(orgA, made.id, asSuperAdmin(), notes);
        await expect(recoveries.reverse(orgA, made.id, asSuperAdmin(), notes)).rejects.toThrow(
          'someone else must undo',
        );
      });

      it('refuses once the old number is no longer held', async () => {
        const { made } = await ready();
        await recoveries.approve(orgA, made.id, asAdmin(), notes);
        await db.query(
          "UPDATE phone_recovery_cases SET decided_at = now() - interval '91 days' WHERE id=$1",
          [made.id],
        );
        await expect(recoveries.reverse(orgA, made.id, asSuperAdmin(), notes)).rejects.toThrow(
          'can no longer be undone',
        );
      });
    });

    describe('nominees', () => {
      it('ends the member’s nominee if they move onto that number, keeping the record', async () => {
        await db.query(
          "INSERT INTO death_nominees(user_id,nominee_name,nominee_phone) VALUES($1,'Fathima Rahman',$2)",
          [otherVolunteer, newPhone],
        );
        const { made } = await ready();
        const staffView = await recoveries.detail(orgA, made.id, asAdmin());
        expect(staffView.newNumberIsNominee).toBe(true);
        await recoveries.approve(orgA, made.id, asAdmin(), notes);
        const [row] = await db.query('SELECT replaced_at FROM death_nominees WHERE user_id=$1', [
          otherVolunteer,
        ]);
        expect(row.replaced_at).not.toBeNull();
        expect((await recoveries.mine(otherVolunteer)).nameNomineeAgain).toBe(true);
        expect(JSON.stringify(await db.query('SELECT payload FROM audit_events'))).not.toContain(
          'Fathima',
        );
      });

      it('leaves any other nominee alone, and takes codes on the new number', async () => {
        await db.query(
          "INSERT INTO death_nominees(user_id,nominee_name,nominee_phone) VALUES($1,'Fathima Rahman','+919000000060')",
          [otherVolunteer],
        );
        const { made } = await ready();
        await recoveries.approve(orgA, made.id, asAdmin(), notes);
        expect((await nominees.mine(otherVolunteer)).nominee?.phone).toBe('+919000000060');
        expect((await recoveries.mine(otherVolunteer)).nameNomineeAgain).toBe(false);
        await expect(nominees.remove(otherVolunteer, { idToken: subjectPhone })).rejects.toThrow(
          ForbiddenException,
        );
        await nominees.remove(otherVolunteer, { idToken: newPhone });
      });

      it('refuses nominee changes while a case is open', async () => {
        await verifyOnRecord();
        const made = await open();
        const set = () =>
          nominees.set(otherVolunteer, {
            name: 'Thief Name',
            phone: '+919000000061',
            code: '123456',
          });
        await expect(set()).rejects.toThrow('being moved to a new number');
        await recoveries.withdraw(orgA, made.id, asCoordinator(), notes);
        await set();
      });
    });

    describe('with closures', () => {
      const death = () =>
        closures.report(orgA, asCoordinator(), {
          kind: ClosureKind.DECEASED,
          member: subjectPhone,
          reason: 'Certificate seen at the office',
          dateOfDeath: '2026-01-15',
          evidenceType: ClosureEvidenceType.DEATH_CERTIFICATE,
          evidenceLast4: '4821',
        });

      it('cannot open while a closure report waits', async () => {
        await verifyOnRecord();
        await death();
        await expect(open()).rejects.toThrow('closure has been reported');
      });

      it('ends an open case when the account closes', async () => {
        await verifyOnRecord();
        const made = await open();
        const closure = await death();
        await closures.approve(orgA, closure.id, asAdmin(), notes);
        expect((await recoveries.detail(orgA, made.id, asAdmin())).status).toBe('REFUSED');
        await expect(open()).rejects.toThrow(/No member|closed/);
      });
    });

    describe('races', () => {
      it('lets only one of two simultaneous cases open', async () => {
        await verifyOnRecord();
        const outcomes = await Promise.allSettled([open(), open()]);
        expect(outcomes.filter((o) => o.status === 'fulfilled')).toHaveLength(1);
        const [refused] = outcomes.filter(
          (o) => o.status === 'rejected',
        ) as PromiseRejectedResult[];
        expect(refused!.reason).toBeInstanceOf(ConflictException);
      });

      it('moves once when two people approve together', async () => {
        const { made } = await ready();
        const outcomes = await Promise.allSettled([
          recoveries.approve(orgA, made.id, asAdmin(), notes),
          recoveries.approve(orgA, made.id, asSuperAdmin(), notes),
        ]);
        expect(outcomes.filter((o) => o.status === 'fulfilled')).toHaveLength(1);
        expect(
          await db.query("SELECT 1 FROM phone_recovery_events WHERE type='APPROVED'"),
        ).toHaveLength(1);
      });

      it('leaves no working session for a phone signing in on the old number during approval', async () => {
        const { made } = await ready();
        const [signIn] = await Promise.allSettled([
          auth.signInVerifiedPhone(subjectPhone, {}),
          recoveries.approve(orgA, made.id, asAdmin(), notes),
        ]);
        expect(await userRow(otherVolunteer)).toMatchObject({ phone: newPhone });
        expect(await liveSessions(otherVolunteer)).toBe(0);
        if (signIn.status === 'fulfilled') {
          await expect(
            auth.refreshToken({ refreshToken: signIn.value.refreshToken }),
          ).rejects.toThrow();
        }
      });

      it('ends with the real account on the number when a first sign-in races approval', async () => {
        await verifyOnRecord();
        const made = await open();
        const first = await auth.signInVerifiedPhone(newPhone, {});
        await recoveries.confirm(first.user.id, made.id, { code: '123456' });
        const [signIn] = await Promise.allSettled([
          auth.signInVerifiedPhone(newPhone, {}),
          recoveries.approve(orgA, made.id, asAdmin(), notes),
        ]);
        expect(await userRow(otherVolunteer)).toMatchObject({ phone: newPhone });
        expect(await liveSessions(first.user.id)).toBe(0);
        // Signing in just before approval is fine, as long as that session cannot carry on.
        if (signIn.status === 'fulfilled' && signIn.value.user.id === first.user.id) {
          await expect(
            auth.refreshToken({ refreshToken: signIn.value.refreshToken }),
          ).rejects.toThrow();
        }
      });
    });
  });
});
