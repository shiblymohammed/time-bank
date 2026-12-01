import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import {
  BeneficiaryEligibilityStatus,
  BeneficiaryEligibilityType,
  CaregiverAuthorizationStatus,
  MembershipStatus,
  RoleGrantStatus,
  UserRole,
} from '@ktb/shared-types';

import { BeneficiaryEligibility } from './entities/beneficiary-eligibility.entity';
import { CaregiverAuthorization } from './entities/caregiver-authorization.entity';
import { OrganizationMembership } from '../memberships/entities/organization-membership.entity';
import { ServiceRequest } from '../requests/entities/service-request.entity';
import { AuditService } from '../audit/audit.service';
import {
  AuthorizationService,
  EvaluatedMembershipContext,
} from '../authorization/authorization.service';
import { MembershipDocument } from '../memberships/entities/membership-document.entity';

import { GrantBeneficiaryEligibilityDto } from './dto/grant-beneficiary-eligibility.dto';
import { CreateCaregiverAuthorizationDto } from './dto/create-caregiver-authorization.dto';
import { ReviewCaregiverAuthorizationDto } from './dto/review-caregiver-authorization.dto';

@Injectable()
export class BeneficiariesService {
  constructor(
    @InjectRepository(BeneficiaryEligibility)
    private readonly eligibilityRepo: Repository<BeneficiaryEligibility>,
    @InjectRepository(CaregiverAuthorization)
    private readonly caregiverAuthRepo: Repository<CaregiverAuthorization>,
    @InjectRepository(OrganizationMembership)
    private readonly membershipRepo: Repository<OrganizationMembership>,
    @InjectRepository(ServiceRequest)
    private readonly requestRepo: Repository<ServiceRequest>,
    private readonly auditService: AuditService,
    private readonly authorizationService: AuthorizationService,
    @InjectRepository(MembershipDocument)
    private readonly documentRepo: Repository<MembershipDocument>,
  ) {}

  // ─── Beneficiary Eligibility ────────────────────────────────────────────────
  async grantEligibility(
    orgId: string,
    dto: GrantBeneficiaryEligibilityDto,
    approverId: string,
    ipAddress?: string,
  ): Promise<BeneficiaryEligibility> {
    const membership = await this.membershipRepo.findOne({
      where: { id: dto.membershipId, organizationId: orgId },
    });
    if (!membership) {
      throw new NotFoundException(`Membership '${dto.membershipId}' not found in organization`);
    }

    if (membership.status !== MembershipStatus.APPROVED) {
      throw new BadRequestException('Cannot grant eligibility to unapproved membership');
    }
    this.authorizationService.assertNoSelfEscalation(approverId, membership.userId);

    let eligibility = await this.eligibilityRepo.findOne({
      where: { organizationId: orgId, membershipId: dto.membershipId },
    });

    const defaultReviewDueAt = new Date('9999-12-31T23:59:59.000Z');
    const eligibilityType = dto.eligibilityType ?? BeneficiaryEligibilityType.ONGOING;
    const reviewDueAt = dto.reviewDueAt ? new Date(dto.reviewDueAt) : defaultReviewDueAt;
    const approvedCategories = dto.approvedAssistanceCategories ?? ['*'];
    if (eligibility) {
      eligibility.eligibilityType = eligibilityType;
      eligibility.status = BeneficiaryEligibilityStatus.ACTIVE;
      eligibility.reviewDueAt = reviewDueAt;
      eligibility.approvedAssistanceCategories = approvedCategories;
      if (dto.monthlyRequestQuota !== undefined) {
        eligibility.monthlyRequestQuota = dto.monthlyRequestQuota;
      }
      if (dto.quotaOverrideReason !== undefined) {
        eligibility.quotaOverrideReason = dto.quotaOverrideReason ?? null;
      }
      eligibility.approvedByUserId = approverId;
      eligibility.approvedAt = new Date();
    } else {
      eligibility = this.eligibilityRepo.create({
        organizationId: orgId,
        membershipId: dto.membershipId,
        eligibilityType,
        status: BeneficiaryEligibilityStatus.ACTIVE,
        approvedAssistanceCategories: approvedCategories,
        reviewDueAt,
        approvedByUserId: approverId,
        monthlyRequestQuota: dto.monthlyRequestQuota ?? 8,
        quotaOverrideReason: dto.quotaOverrideReason ?? null,
      });
    }

    const saved = await this.eligibilityRepo.save(eligibility);

    await this.auditService.logEvent({
      eventType: 'BENEFICIARY_ELIGIBILITY_GRANTED',
      actorId: approverId,
      targetId: saved.id,
      targetType: 'beneficiary_eligibilities',
      organizationId: orgId,
      payload: {
        membershipId: saved.membershipId,
        eligibilityType: saved.eligibilityType,
        monthlyRequestQuota: saved.monthlyRequestQuota,
        reviewDueAt: saved.reviewDueAt,
      },
      ipAddress: ipAddress ?? null,
    });

    return saved;
  }

  async getEligibility(
    orgId: string,
    membershipId: string,
    actorId: string,
  ): Promise<BeneficiaryEligibility | {
    organizationId: string;
    membershipId: string;
    status: BeneficiaryEligibilityStatus;
    eligibilityType: BeneficiaryEligibilityType;
    monthlyRequestQuota: number;
    autoApproved: true;
  }> {
    await this.assertBeneficiaryAccess(orgId, membershipId, actorId);
    const eligibility = await this.eligibilityRepo.findOne({
      where: { organizationId: orgId, membershipId },
    });
    if (eligibility) return eligibility;
    const membership = await this.membershipRepo.findOne({
      where: { id: membershipId, organizationId: orgId },
      relations: ['roleGrants'],
    });
    const beneficiaryRole = membership?.roleGrants?.some(
      (grant) => grant.role === UserRole.BENEFICIARY && grant.status === RoleGrantStatus.ACTIVE,
    );
    if (membership?.status === MembershipStatus.APPROVED && beneficiaryRole) {
      return {
        organizationId: orgId,
        membershipId,
        status: BeneficiaryEligibilityStatus.ACTIVE,
        eligibilityType: BeneficiaryEligibilityType.ONGOING,
        monthlyRequestQuota: 8,
        autoApproved: true,
      };
    }
    throw new NotFoundException(
      `Beneficiary eligibility not found for membership '${membershipId}'`,
    );
  }

  async checkEligibilityAndQuota(
    orgId: string,
    membershipId: string,
    _serviceCategoryId?: string,
    manager?: EntityManager,
  ): Promise<{ eligible: boolean; remainingQuota: number }> {
    const membership = await (
      manager?.withRepository(this.membershipRepo) ?? this.membershipRepo
    ).findOne({
      where: { id: membershipId, organizationId: orgId },
      relations: ['roleGrants'],
    });
    const isApprovedBeneficiary =
      membership?.status === MembershipStatus.APPROVED &&
      membership.roleGrants?.some(
        (grant) => grant.role === UserRole.BENEFICIARY && grant.status === RoleGrantStatus.ACTIVE,
      );
    if (!isApprovedBeneficiary) {
      throw new ForbiddenException('An approved beneficiary membership is required to request help');
    }

    const eligibility = await (
      manager?.withRepository(this.eligibilityRepo) ?? this.eligibilityRepo
    ).findOne({
      where: { organizationId: orgId, membershipId },
    });
    // Membership approval and its active BENEFICIARY role are the single
    // eligibility decision. Older eligibility rows may still hold a custom
    // monthly cap, but their old expiry/category review fields no longer block
    // a request.
    const monthlyQuota = eligibility?.monthlyRequestQuota ?? 8;

    // Compute requests in current calendar month
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const monthCount = await (manager?.withRepository(this.requestRepo) ?? this.requestRepo)
      .createQueryBuilder('req')
      .where('req.organizationId = :orgId', { orgId })
      .andWhere('req.beneficiaryMembershipId = :membershipId', { membershipId })
      .andWhere('req.createdAt >= :startOfMonth', { startOfMonth })
      .andWhere('req.status NOT IN (:...unserved)', {
        unserved: ['CANCELLED', 'EXPIRED_UNMATCHED'],
      })
      .getCount();

    if (monthCount >= monthlyQuota) {
      throw new ForbiddenException(
        `Monthly assistance request quota (${monthlyQuota}) reached for this beneficiary`,
      );
    }

    return {
      eligible: true,
      remainingQuota: monthlyQuota - monthCount,
    };
  }

  // ─── Caregiver Authorizations ───────────────────────────────────────────────
  async createCaregiverAuthorization(
    orgId: string,
    dto: CreateCaregiverAuthorizationDto,
    actorId: string,
    ipAddress?: string,
  ): Promise<CaregiverAuthorization> {
    const beneficiaryMem = await this.membershipRepo.findOne({
      where: { id: dto.beneficiaryMembershipId, organizationId: orgId },
    });
    if (!beneficiaryMem || beneficiaryMem.status !== MembershipStatus.APPROVED) {
      throw new NotFoundException('Beneficiary membership not found or not approved');
    }

    const caregiverMem = await this.membershipRepo.findOne({
      where: { id: dto.caregiverMembershipId, organizationId: orgId },
    });
    if (!caregiverMem || caregiverMem.status !== MembershipStatus.APPROVED) {
      throw new NotFoundException('Caregiver membership not found or not approved');
    }

    if (dto.beneficiaryMembershipId === dto.caregiverMembershipId) {
      throw new BadRequestException('Beneficiary and caregiver cannot be the same membership');
    }

    const context = await this.authorizationService.evaluateOrganizationAccess(actorId, orgId);
    if (
      !this.isStaff(context) &&
      context.membershipId !== beneficiaryMem.id &&
      context.membershipId !== caregiverMem.id
    ) {
      throw new ForbiddenException(
        'Only the beneficiary, caregiver, or staff can request authorization',
      );
    }
    if (dto.authorizationDocumentId) {
      const document = await this.documentRepo.findOne({
        where: { id: dto.authorizationDocumentId },
        relations: ['membership'],
      });
      if (
        !document ||
        document.membership?.organizationId !== orgId ||
        ![beneficiaryMem.id, caregiverMem.id].includes(document.membershipId) ||
        (!this.isStaff(context) && document.membershipId !== context.membershipId)
      ) {
        throw new ForbiddenException(
          'Authorization document is not accessible for this relationship',
        );
      }
    }

    const existing = await this.caregiverAuthRepo.findOne({
      where: {
        organizationId: orgId,
        beneficiaryMembershipId: dto.beneficiaryMembershipId,
        caregiverMembershipId: dto.caregiverMembershipId,
      },
    });

    if (existing?.status === CaregiverAuthorizationStatus.APPROVED) {
      throw new ConflictException('Caregiver authorization already active');
    }
    if (existing?.status === CaregiverAuthorizationStatus.PENDING_REVIEW) {
      throw new ConflictException('This caregiver request is already waiting for review');
    }

    // One record per pair: a refused or ended relationship is reopened for a fresh review.
    // The earlier decision stays in the audit log.
    const fresh = {
      relationshipType: dto.relationshipType,
      status: CaregiverAuthorizationStatus.PENDING_REVIEW,
      authorizationDocumentId: dto.authorizationDocumentId ?? null,
      canInitiateRequests: dto.canInitiateRequests ?? true,
      canVerifyCompletions: dto.canVerifyCompletions ?? true,
      approvedByUserId: null,
      approvedAt: null,
      revokedByUserId: null,
      revokedAt: null,
      revocationReason: null,
    };
    const previous = existing
      ? { status: existing.status, revocationReason: existing.revocationReason ?? null }
      : null;
    const auth = existing
      ? Object.assign(existing, fresh)
      : this.caregiverAuthRepo.create({
          organizationId: orgId,
          beneficiaryMembershipId: dto.beneficiaryMembershipId,
          caregiverMembershipId: dto.caregiverMembershipId,
          ...fresh,
        });

    let saved: CaregiverAuthorization;
    try {
      saved = await this.caregiverAuthRepo.save(auth);
    } catch (error) {
      // Two requests for the same pair at once: the other one won.
      if ((error as { code?: string }).code === '23505') {
        throw new ConflictException('This caregiver request is already waiting for review');
      }
      throw error;
    }

    await this.auditService.logEvent({
      eventType: 'CAREGIVER_AUTHORIZATION_REQUESTED',
      actorId,
      targetId: saved.id,
      targetType: 'caregiver_authorizations',
      organizationId: orgId,
      payload: {
        beneficiaryMembershipId: saved.beneficiaryMembershipId,
        caregiverMembershipId: saved.caregiverMembershipId,
        relationshipType: saved.relationshipType,
        previous,
      },
      ipAddress: ipAddress ?? null,
    });

    return saved;
  }

  async reviewCaregiverAuthorization(
    orgId: string,
    authorizationId: string,
    dto: ReviewCaregiverAuthorizationDto,
    reviewerId: string,
    ipAddress?: string,
  ): Promise<CaregiverAuthorization> {
    const auth = await this.caregiverAuthRepo.findOne({
      where: { id: authorizationId, organizationId: orgId },
      relations: ['beneficiaryMembership', 'caregiverMembership'],
    });
    if (!auth) {
      throw new NotFoundException(`Caregiver authorization '${authorizationId}' not found`);
    }
    const allowed =
      auth.status === CaregiverAuthorizationStatus.PENDING_REVIEW
        ? [CaregiverAuthorizationStatus.APPROVED, CaregiverAuthorizationStatus.REVOKED]
        : auth.status === CaregiverAuthorizationStatus.APPROVED
          ? [CaregiverAuthorizationStatus.REVOKED]
          : [];
    if (!allowed.includes(dto.status)) {
      throw new BadRequestException(
        `Cannot change a caregiver authorization from ${auth.status} to ${dto.status}`,
      );
    }
    // Either side may end the relationship, but neither may approve it.
    if (dto.status === CaregiverAuthorizationStatus.APPROVED) {
      for (const member of [auth.beneficiaryMembership, auth.caregiverMembership]) {
        if (member) this.authorizationService.assertNoSelfEscalation(reviewerId, member.userId);
      }
    }

    auth.status = dto.status;
    if (dto.status === CaregiverAuthorizationStatus.APPROVED) {
      auth.approvedByUserId = reviewerId;
      auth.approvedAt = new Date();
    } else if (dto.status === CaregiverAuthorizationStatus.REVOKED) {
      auth.revokedByUserId = reviewerId;
      auth.revokedAt = new Date();
      auth.revocationReason = dto.revocationReason ?? dto.notes ?? 'Revoked by coordinator';
    }

    const saved = await this.caregiverAuthRepo.save(auth);

    await this.auditService.logEvent({
      eventType: 'CAREGIVER_AUTHORIZATION_REVIEWED',
      actorId: reviewerId,
      targetId: saved.id,
      targetType: 'caregiver_authorizations',
      organizationId: orgId,
      payload: { status: saved.status, reason: auth.revocationReason },
      ipAddress: ipAddress ?? null,
    });

    return saved;
  }

  async verifyCaregiverProxyAccess(
    orgId: string,
    caregiverMembershipId: string,
    beneficiaryMembershipId: string,
    permission: 'initiate' | 'confirm' | 'view' = 'initiate',
    manager?: EntityManager,
  ): Promise<CaregiverAuthorization> {
    const auth = await (
      manager?.withRepository(this.caregiverAuthRepo) ?? this.caregiverAuthRepo
    ).findOne({
      where: {
        organizationId: orgId,
        caregiverMembershipId,
        beneficiaryMembershipId,
        status: CaregiverAuthorizationStatus.APPROVED,
      },
    });

    const permitted =
      auth &&
      (permission === 'confirm'
        ? auth.canVerifyCompletions
        : permission === 'view'
          ? auth.canInitiateRequests || auth.canVerifyCompletions
          : auth.canInitiateRequests);
    if (!permitted) {
      throw new ForbiddenException(
        `Active caregiver authorization not found or ${permission} permission denied (D#8, D#37)`,
      );
    }

    return auth!;
  }

  async listCaregiversForBeneficiary(
    orgId: string,
    beneficiaryMembershipId: string,
    actorId: string,
  ): Promise<CaregiverAuthorization[]> {
    const context = await this.assertBeneficiaryAccess(orgId, beneficiaryMembershipId, actorId);
    return this.caregiverAuthRepo.find({
      where: {
        organizationId: orgId,
        beneficiaryMembershipId,
        ...(!this.isStaff(context) && context.membershipId !== beneficiaryMembershipId
          ? {
              caregiverMembershipId: context.membershipId,
              status: CaregiverAuthorizationStatus.APPROVED,
            }
          : {}),
      },
    });
  }

  async listCareRecipientsForCaregiver(
    orgId: string,
    caregiverMembershipId: string,
  ): Promise<CaregiverAuthorization[]> {
    return this.caregiverAuthRepo.find({
      where: {
        organizationId: orgId,
        caregiverMembershipId,
        status: CaregiverAuthorizationStatus.APPROVED,
      },
      relations: ['beneficiaryMembership', 'beneficiaryMembership.user'],
    });
  }

  async listMyCareRecipients(orgId: string, actorId: string) {
    const context = await this.authorizationService.evaluateOrganizationAccess(actorId, orgId);
    if (!context.roles.includes(UserRole.CAREGIVER)) {
      throw new ForbiddenException('Approved caregiver role required');
    }
    const authorizations = await this.caregiverAuthRepo.find({
      where: {
        organizationId: orgId,
        caregiverMembershipId: context.membershipId,
        status: CaregiverAuthorizationStatus.APPROVED,
        canInitiateRequests: true,
      },
      relations: ['beneficiaryMembership'],
      order: { createdAt: 'DESC' },
    });
    return authorizations.map((authorization) => ({
      id: authorization.id,
      organizationId: authorization.organizationId,
      beneficiaryMembershipId: authorization.beneficiaryMembershipId,
      caregiverMembershipId: authorization.caregiverMembershipId,
      relationshipType: authorization.relationshipType,
      status: authorization.status,
      canInitiateRequests: authorization.canInitiateRequests,
      canVerifyCompletions: authorization.canVerifyCompletions,
      beneficiaryMembership: authorization.beneficiaryMembership
        ? {
            id: authorization.beneficiaryMembership.id,
            membershipNumber: authorization.beneficiaryMembership.membershipNumber,
          }
        : null,
    }));
  }

  private isStaff(context: EvaluatedMembershipContext): boolean {
    return (
      context.isSuperAdmin ||
      context.roles.some((role) =>
        [UserRole.COORDINATOR, UserRole.MUNICIPALITY_ADMIN].includes(role),
      )
    );
  }

  private async assertBeneficiaryAccess(
    orgId: string,
    membershipId: string,
    actorId: string,
  ): Promise<EvaluatedMembershipContext> {
    const context = await this.authorizationService.evaluateOrganizationAccess(actorId, orgId);
    const membership = await this.membershipRepo.findOne({
      where: { id: membershipId, organizationId: orgId },
    });
    if (!membership) {
      throw new NotFoundException('Beneficiary membership not found in this organization');
    }
    if (this.isStaff(context) || context.membershipId === membershipId) return context;
    const relationship = await this.caregiverAuthRepo.findOne({
      where: {
        organizationId: orgId,
        beneficiaryMembershipId: membershipId,
        caregiverMembershipId: context.membershipId,
        status: CaregiverAuthorizationStatus.APPROVED,
      },
    });
    if (!relationship) {
      throw new ForbiddenException(
        'Beneficiary records require ownership, staff authority, or an approved caregiver relationship',
      );
    }
    return context;
  }
}
