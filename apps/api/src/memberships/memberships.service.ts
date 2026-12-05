import { cleanPersonName } from '../identity/person-name';
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, In, Repository } from 'typeorm';
import {
  MembershipStatus,
  MembershipApprovalAction,
  SkillVerificationStatus,
  RoleGrantStatus,
  UserRole,
  OrganizationStatus,
  DocumentReviewStatus,
} from '@ktb/shared-types';
import { Ward } from '../wards/entities/ward.entity';
import { WARD_NOC, currentNoc, nocView } from '../wards/wards.service';

import { Organization } from '../organizations/entities/organization.entity';
import { User } from '../identity/entities/user.entity';
import {
  MembershipApplicationDetails,
  OrganizationMembership,
} from './entities/organization-membership.entity';
import { MembershipRoleGrant } from './entities/membership-role-grant.entity';
import { MembershipApproval } from './entities/membership-approval.entity';
import { MembershipDocument } from './entities/membership-document.entity';
import { AuditService } from '../audit/audit.service';
import { AuthorizationService } from '../authorization/authorization.service';
import { RoleHierarchyService } from '../authorization/role-hierarchy.service';
import { GlobalServiceDefinition } from '../catalogue/entities/global-service-definition.entity';
import { VolunteerAvailability } from '../matching/entities/volunteer-availability.entity';
import { VolunteerSkill } from '../matching/entities/volunteer-skill.entity';

import { ApplyMembershipDto } from './dto/apply-membership.dto';
import { ApproveMembershipDto } from './dto/approve-membership.dto';
import { RejectMembershipDto } from './dto/reject-membership.dto';
import { UploadMembershipDocDto } from './dto/upload-membership-doc.dto';
import { ReviewMembershipDocDto } from './dto/review-membership-doc.dto';
import { GrantRoleDto } from './dto/grant-role.dto';
import { RevokeRoleDto } from './dto/revoke-role.dto';
import { MembershipQueryDto } from './dto/membership-query.dto';

@Injectable()
export class MembershipsService {
  constructor(
    @InjectRepository(Organization)
    private readonly orgRepo: Repository<Organization>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(OrganizationMembership)
    private readonly membershipRepo: Repository<OrganizationMembership>,
    @InjectRepository(MembershipRoleGrant)
    private readonly roleGrantRepo: Repository<MembershipRoleGrant>,
    @InjectRepository(MembershipApproval)
    private readonly approvalRepo: Repository<MembershipApproval>,
    @InjectRepository(MembershipDocument)
    private readonly documentRepo: Repository<MembershipDocument>,
    private readonly auditService: AuditService,
    private readonly authorizationService: AuthorizationService,
    private readonly roleHierarchyService: RoleHierarchyService,
  ) {}

  /**
   * Apply for membership in an organization (M2-14, ITB-005, ITB-007).
   */
  async apply(
    organizationId: string,
    userId: string,
    dto: ApplyMembershipDto,
    ipAddress?: string,
  ): Promise<OrganizationMembership> {
    const org = await this.orgRepo.findOne({ where: { id: organizationId } });
    if (!org) {
      throw new NotFoundException('Organization not found');
    }

    if (org.status !== OrganizationStatus.ACTIVE) {
      throw new BadRequestException('Organization is not accepting new membership applications');
    }

    // A name is needed once; joining another community later can reuse it.
    const applicant = await this.userRepo.findOne({ where: { id: userId } });
    if (!applicant) throw new NotFoundException('User not found');
    if (dto.fullName !== undefined) {
      applicant.fullName = cleanPersonName(dto.fullName);
      await this.userRepo.save(applicant);
    } else if (!applicant.fullName) {
      throw new BadRequestException('Enter your full name to join');
    }

    const existing = await this.membershipRepo.findOne({
      where: { organizationId, userId },
      relations: ['roleGrants'],
    });

    if (existing) {
      if (existing.status === MembershipStatus.APPROVED) {
        throw new ConflictException('You are already an approved member of this organization');
      }

      if (
        existing.status === MembershipStatus.APPLIED ||
        existing.status === MembershipStatus.PENDING_REVIEW
      ) {
        // A pending applicant may correct what they asked for; nothing else changes.
        if (
          dto.requestedRole === undefined &&
          dto.participationIntent === undefined &&
          dto.helpFor === undefined &&
          dto.notes === undefined &&
          !dto.volunteer &&
          dto.wardId === undefined
        )
          return existing;
        Object.assign(existing, await this.applicationFields(dto, organizationId, existing));
        return this.membershipRepo.save(existing);
      }

      // Re-apply if previously rejected
      if (existing.status === MembershipStatus.REJECTED) {
        existing.status = MembershipStatus.APPLIED;
        existing.appliedAt = new Date();
        existing.rejectionReason = null;
        Object.assign(existing, await this.applicationFields(dto, organizationId, existing));
        const reApplied = await this.membershipRepo.save(existing);

        await this.auditService.logEvent({
          eventType: 'MEMBERSHIP_APPLIED',
          actorId: userId,
          targetId: reApplied.id,
          targetType: 'ORGANIZATION_MEMBERSHIP',
          organizationId,
          ipAddress,
          payload: {
            reapplication: true,
            requestedRole: reApplied.requestedRole ?? null,
            notes: dto.notes ?? null,
          },
        });

        return reApplied;
      }
    }

    // Create new application
    const membership = this.membershipRepo.create({
      organizationId,
      userId,
      status: MembershipStatus.APPLIED,
      ...(await this.applicationFields(dto, organizationId)),
    });
    const saved = await this.membershipRepo.save(membership);

    // If user has no primary organization set, designate this one
    if (!applicant.primaryOrgId) {
      applicant.primaryOrgId = organizationId;
      await this.userRepo.save(applicant);
    }

    // Audit record
    await this.auditService.logEvent({
      eventType: 'MEMBERSHIP_APPLIED',
      actorId: userId,
      targetId: saved.id,
      targetType: 'ORGANIZATION_MEMBERSHIP',
      organizationId,
      ipAddress,
      payload: { requestedRole: saved.requestedRole ?? null, notes: dto.notes ?? null },
    });

    return saved;
  }

  /** What the applicant asked for. Volunteer answers need the volunteer role and known skills. */
  private async applicationFields(
    dto: ApplyMembershipDto,
    organizationId: string,
    existing?: OrganizationMembership,
  ): Promise<{
    requestedRole: UserRole | null;
    applicationNotes: string | null;
    applicationDetails: MembershipApplicationDetails;
    wardId?: string | null;
  }> {
    const wardId = await this.applicationWard(dto.wardId, organizationId, existing);
    const requestedRole = dto.requestedRole ?? null;
    if (dto.volunteer && requestedRole !== UserRole.VOLUNTEER)
      throw new BadRequestException('Volunteer details need requestedRole VOLUNTEER');
    const details: MembershipApplicationDetails = {};
    if (dto.participationIntent) {
      const helping = dto.participationIntent === 'HELP' || dto.participationIntent === 'BOTH';
      const expectedRole = dto.participationIntent === 'HELP' ? dto.helpFor : UserRole.VOLUNTEER;
      if (requestedRole !== expectedRole || (helping ? !dto.helpFor : !!dto.helpFor)) {
        throw new BadRequestException('Choose a consistent participation type and who needs help');
      }
      details.participationIntent = dto.participationIntent;
      if (dto.helpFor) details.helpFor = dto.helpFor;
    } else if (dto.helpFor) {
      throw new BadRequestException('Who needs help requires a participation type');
    }
    if (dto.volunteer) {
      const skillCodes = [...new Set(dto.volunteer.skillCodes ?? [])];
      if (skillCodes.length) {
        const services = await this.membershipRepo.manager
          .getRepository(GlobalServiceDefinition)
          .find({ where: { isActive: true }, select: { id: true, requiredSkillCodes: true } });
        const known = new Set(services.flatMap((service) => service.requiredSkillCodes ?? []));
        const unknown = skillCodes.filter((code) => !known.has(code));
        if (unknown.length)
          throw new BadRequestException(`Unknown skill codes: ${unknown.join(', ')}`);
      }
      details.volunteer = {
        maxTravelRadiusKm: dto.volunteer.maxTravelRadiusKm ?? 5,
        availableAtShortNotice: dto.volunteer.availableAtShortNotice ?? false,
        usualDays: dto.volunteer.usualDays ?? [],
        usualTimes: dto.volunteer.usualTimes ?? [],
        skillCodes,
      };
    }
    return {
      requestedRole,
      applicationNotes: dto.notes ?? null,
      applicationDetails: details,
      ...(wardId !== undefined ? { wardId } : {}),
    };
  }

  /**
   * The ward named on an application: an active ward of this organization. Changing it after the
   * NOC for the old ward was accepted is refused; a NOC still waiting no longer counts.
   */
  private async applicationWard(
    wardId: string | undefined,
    organizationId: string,
    existing?: OrganizationMembership,
  ): Promise<string | undefined> {
    if (wardId === undefined || wardId === existing?.wardId) return undefined;
    const ward = await this.membershipRepo.manager
      .getRepository(Ward)
      .findOne({ where: { id: wardId, organizationId } });
    if (!ward || ward.status !== 'ACTIVE')
      throw new BadRequestException('Choose one of your community’s wards');
    if (existing) {
      const documents = await this.documentRepo.find({ where: { membershipId: existing.id } });
      if (currentNoc(documents)?.reviewStatus === DocumentReviewStatus.APPROVED)
        throw new ConflictException(
          'Your NOC has been accepted for your ward. Ask your coordinator to change your ward.',
        );
      await this.documentRepo.update(
        { membershipId: existing.id, documentType: WARD_NOC, reviewStatus: 'PENDING' },
        { reviewStatus: DocumentReviewStatus.SUPERSEDED },
      );
    }
    return ward.id;
  }

  /**
   * Turns a volunteer's application answers into matching preferences and unverified skills.
   * The app no longer asks for availability when joining, so missing answers get the same
   * defaults matching uses (5 km, available at short notice); the ward is still recorded.
   */
  private async seedVolunteerProfile(
    membership: OrganizationMembership,
    manager: EntityManager = this.membershipRepo.manager,
  ): Promise<void> {
    const answers = membership.applicationDetails?.volunteer ?? {
      maxTravelRadiusKm: 5,
      availableAtShortNotice: true,
      usualDays: [],
      usualTimes: [],
      skillCodes: [],
    };
    const availabilityRepo = manager.getRepository(VolunteerAvailability);
    const existing = await availabilityRepo.findOne({
      where: { organizationId: membership.organizationId, membershipId: membership.id },
    });
    // Matching treats the volunteer's own ward as nearby.
    const ward = membership.wardId
      ? await manager.getRepository(Ward).findOne({ where: { id: membership.wardId } })
      : null;
    if (!existing)
      await availabilityRepo.save(
        availabilityRepo.create({
          organizationId: membership.organizationId,
          membershipId: membership.id,
          maxTravelRadiusKm: answers.maxTravelRadiusKm,
          isAvailableImmediate: answers.availableAtShortNotice,
          residentialWardNumber: ward?.wardNumber ?? null,
        }),
      );
    if (answers.skillCodes.length)
      await manager
        .createQueryBuilder()
        .insert()
        .into(VolunteerSkill)
        .values(
          answers.skillCodes.map((skillCode) => ({
            organizationId: membership.organizationId,
            membershipId: membership.id,
            skillCode,
            status: SkillVerificationStatus.PENDING_VERIFICATION,
          })),
        )
        .orIgnore()
        .execute();
  }

  /** Each call takes the next number atomically, so simultaneous approvals never share one. */
  private async nextMembershipSequence(
    organizationId: string,
    repository: Repository<Organization>,
  ): Promise<number> {
    const result = await repository
      .createQueryBuilder()
      .update(Organization)
      .set({ membershipSequence: () => 'membership_sequence + 1' })
      .where('id = :organizationId', { organizationId })
      .returning('membership_sequence')
      .execute();
    return Number((result.raw as { membership_sequence: number }[])[0]!.membership_sequence);
  }

  /**
   * Approve a membership application and grant initial operational role (M2-14, D#2).
   */
  async approveMembership(
    organizationId: string,
    membershipId: string,
    approverId: string,
    dto: ApproveMembershipDto,
    ipAddress?: string,
  ): Promise<OrganizationMembership> {
    const membership = await this.membershipRepo.findOne({
      where: { id: membershipId, organizationId },
      relations: ['roleGrants'],
    });

    if (!membership) {
      throw new NotFoundException('Membership application not found in this organization');
    }

    if (membership.status === MembershipStatus.APPROVED) {
      throw new BadRequestException('Membership is already approved');
    }
    const previousStatus = membership.status;
    if (
      ![
        MembershipStatus.APPLIED,
        MembershipStatus.PENDING_REVIEW,
        MembershipStatus.REJECTED,
      ].includes(previousStatus)
    ) {
      throw new BadRequestException(`A ${previousStatus} membership cannot be approved`);
    }

    const initialRole = dto.initialRole ?? membership.requestedRole ?? UserRole.VOLUNTEER;
    this.authorizationService.assertNoSelfEscalation(approverId, membership.userId, initialRole);
    await this.assertCanManageRole(organizationId, approverId, initialRole);

    await this.membershipRepo.manager.transaction(async (manager) => {
      const memberships = manager.getRepository(OrganizationMembership);
      const organizations = manager.getRepository(Organization);
      const documentsRepo = manager.getRepository(MembershipDocument);
      const roleGrants = manager.getRepository(MembershipRoleGrant);
      const approvals = manager.getRepository(MembershipApproval);
      const org = await organizations.findOne({ where: { id: organizationId } });
      if (!org) {
        throw new NotFoundException('Organization not found');
      }

      // Generate formatted sequential membership number: {ORG_CODE}-{YEAR}-{INDEX}
      const year = new Date().getFullYear();
      const sequence = await this.nextMembershipSequence(organizationId, organizations);
      const membershipNumber = `${org.code}-${year}-${String(sequence).padStart(4, '0')}`;

      const approvedFields = {
        status: MembershipStatus.APPROVED,
        approvedAt: new Date(),
        approvedBy: approverId,
        membershipNumber,
        rejectionReason: null,
      };
      // Only one of two simultaneous approvals may go on to grant the role.
      const claimed = await memberships.update(
        { id: membershipId, organizationId, status: previousStatus },
        approvedFields,
      );
      if (!claimed.affected) throw new ConflictException('Membership was already reviewed');
      // Every new member uploads a ward NOC. Approving the membership accepts it in the same step,
      // so staff only click Approve (simplified flow, 22 Nov 2026).
      const documents = await documentsRepo.find({ where: { membershipId } });
      const noc = currentNoc(documents);
      if (!noc || noc.reviewStatus === DocumentReviewStatus.SUPERSEDED) {
        throw new ConflictException('This member has not uploaded their ward NOC yet');
      }
      if (noc.reviewStatus !== DocumentReviewStatus.APPROVED) {
        noc.reviewStatus = DocumentReviewStatus.APPROVED;
        noc.reviewNotes = null;
        noc.reviewedByUserId = approverId;
        noc.reviewedAt = new Date();
        await documentsRepo.save(noc);
      }

      const saved = Object.assign(membership, approvedFields);

      // Grant initial role (default: VOLUNTEER)
      const existingGrant = await roleGrants.findOne({
        where: {
          membershipId: saved.id,
          role: initialRole,
          status: RoleGrantStatus.ACTIVE,
        },
      });

      if (!existingGrant) {
        const grant = roleGrants.create({
          membershipId: saved.id,
          role: initialRole,
          status: RoleGrantStatus.ACTIVE,
          grantedBy: approverId,
        });
        await roleGrants.save(grant);
      }
      if (initialRole === UserRole.VOLUNTEER) await this.seedVolunteerProfile(saved, manager);

      // Record approval audit trail
      const approval = approvals.create({
        membershipId: saved.id,
        action: MembershipApprovalAction.MEMBERSHIP_APPROVED,
        actorId: approverId,
        notes: dto.notes ?? 'Application approved',
      });
      await approvals.save(approval);

      await this.auditService.logEvent({
        eventType: 'MEMBERSHIP_APPROVED',
        actorId: approverId,
        targetId: saved.id,
        targetType: 'ORGANIZATION_MEMBERSHIP',
        organizationId,
        ipAddress,
        payload: {
          membershipNumber,
          initialRole,
          notes: dto.notes ?? null,
        },
      }, manager);
    });

    const updated = await this.membershipRepo.findOne({
      where: { id: membership.id },
      relations: ['roleGrants', 'approvals'],
    });
    return updated!;
  }

  /**
   * Reject a membership application (M2-14).
   */
  async rejectMembership(
    organizationId: string,
    membershipId: string,
    rejecterId: string,
    dto: RejectMembershipDto,
    ipAddress?: string,
  ): Promise<OrganizationMembership> {
    const membership = await this.membershipRepo.findOne({
      where: { id: membershipId, organizationId },
    });

    if (!membership) {
      throw new NotFoundException('Membership application not found in this organization');
    }

    if (membership.status === MembershipStatus.APPROVED) {
      throw new BadRequestException(
        'Cannot reject an approved membership; suspend or revoke instead',
      );
    }

    membership.status = MembershipStatus.REJECTED;
    membership.rejectionReason = dto.reason;
    const saved = await this.membershipRepo.save(membership);

    const approval = this.approvalRepo.create({
      membershipId: saved.id,
      action: MembershipApprovalAction.MEMBERSHIP_REJECTED,
      actorId: rejecterId,
      notes: dto.reason,
    });
    await this.approvalRepo.save(approval);

    await this.auditService.logEvent({
      eventType: 'MEMBERSHIP_REJECTED',
      actorId: rejecterId,
      targetId: saved.id,
      targetType: 'ORGANIZATION_MEMBERSHIP',
      organizationId,
      ipAddress,
      payload: { reason: dto.reason },
    });

    return saved;
  }

  /**
   * Upload a supporting document for an organization membership (M2-15).
   */
  async uploadDocument(
    organizationId: string,
    membershipId: string,
    userId: string,
    dto: UploadMembershipDocDto,
    ipAddress?: string,
  ): Promise<MembershipDocument> {
    const membership = await this.membershipRepo.findOne({
      where: { id: membershipId, organizationId },
    });

    if (!membership) {
      throw new NotFoundException('Membership not found in this organization');
    }

    if (membership.userId !== userId) {
      throw new ForbiddenException('You can only submit documents for your own membership');
    }
    // A NOC is only ever the uploaded file itself (POST :membershipId/noc), never a typed reference.
    if (dto.documentType.trim().toUpperCase() === WARD_NOC) {
      throw new BadRequestException('Upload the signed NOC itself as a photo or PDF');
    }

    const doc = this.documentRepo.create({
      membershipId,
      documentType: dto.documentType,
      storageKey: dto.storageKey,
      reviewStatus: 'PENDING',
    });
    const saved = await this.documentRepo.save(doc);

    await this.auditService.logEvent({
      eventType: 'MEMBERSHIP_DOCUMENT_UPLOADED',
      actorId: userId,
      targetId: saved.id,
      targetType: 'MEMBERSHIP_DOCUMENT',
      organizationId,
      ipAddress,
      payload: { documentType: dto.documentType },
    });

    return saved;
  }

  /**
   * Review a membership supporting document (M2-15).
   */
  async reviewDocument(
    organizationId: string,
    documentId: string,
    reviewerId: string,
    dto: ReviewMembershipDocDto,
    ipAddress?: string,
  ): Promise<MembershipDocument> {
    const doc = await this.documentRepo.findOne({
      where: { id: documentId },
      relations: ['membership'],
    });

    if (!doc || doc.membership?.organizationId !== organizationId) {
      throw new NotFoundException('Document not found in this organization');
    }
    this.authorizationService.assertNoSelfEscalation(reviewerId, doc.membership!.userId);
    const notes = dto.notes?.trim() || null;
    if (doc.documentType === WARD_NOC) {
      if (doc.reviewStatus !== DocumentReviewStatus.PENDING)
        throw new ConflictException('Only a NOC waiting for review can be decided');
      if (
        dto.status !== DocumentReviewStatus.APPROVED &&
        dto.status !== DocumentReviewStatus.REJECTED
      )
        throw new BadRequestException('Accept or reject the NOC');
      if (dto.status === DocumentReviewStatus.REJECTED && (notes?.length ?? 0) < 3)
        throw new BadRequestException('Say why the NOC is not accepted, so the member can fix it');
    }

    doc.reviewStatus = dto.status;
    doc.reviewNotes = notes?.slice(0, 500) ?? null;
    doc.reviewedByUserId = reviewerId;
    doc.reviewedAt = new Date();
    const saved = await this.documentRepo.save(doc);

    await this.auditService.logEvent({
      eventType: 'MEMBERSHIP_DOCUMENT_REVIEWED',
      actorId: reviewerId,
      targetId: saved.id,
      targetType: 'MEMBERSHIP_DOCUMENT',
      organizationId,
      ipAddress,
      payload: {
        reviewStatus: dto.status,
        notes: dto.notes ?? null,
      },
    });

    return saved;
  }

  /**
   * Grant an operational role to an approved member (M2-16).
   */
  async grantRole(
    organizationId: string,
    membershipId: string,
    dto: GrantRoleDto,
    granterId: string,
    ipAddress?: string,
  ): Promise<MembershipRoleGrant> {
    const membership = await this.membershipRepo.findOne({
      where: { id: membershipId, organizationId },
      relations: ['user'],
    });

    if (!membership) {
      throw new NotFoundException('Membership not found in this organization');
    }

    if (membership.status !== MembershipStatus.APPROVED) {
      throw new BadRequestException('Cannot grant roles to an unapproved membership');
    }

    this.authorizationService.assertNoSelfEscalation(granterId, membership.userId, dto.role);
    await this.assertCanManageRole(organizationId, granterId, dto.role, true);

    const existingGrant = await this.roleGrantRepo.findOne({
      where: {
        membershipId,
        role: dto.role,
        status: RoleGrantStatus.ACTIVE,
      },
    });

    if (existingGrant) {
      throw new ConflictException('Member already holds an active grant for this role');
    }

    const grant = this.roleGrantRepo.create({
      membershipId,
      role: dto.role,
      status: RoleGrantStatus.ACTIVE,
      grantedBy: granterId,
    });
    const saved = await this.roleGrantRepo.save(grant);

    await this.auditService.logEvent({
      eventType: 'MEMBERSHIP_ROLE_GRANTED',
      actorId: granterId,
      targetId: saved.id,
      targetType: 'MEMBERSHIP_ROLE_GRANT',
      organizationId,
      ipAddress,
      payload: {
        role: dto.role,
        membershipId,
      },
    });

    return saved;
  }

  /**
   * Revoke an active role grant within an organization (M2-16).
   */
  async revokeRole(
    organizationId: string,
    membershipId: string,
    roleGrantId: string,
    dto: RevokeRoleDto,
    revokerId: string,
    ipAddress?: string,
  ): Promise<MembershipRoleGrant> {
    const grant = await this.roleGrantRepo.findOne({
      where: { id: roleGrantId, membershipId },
      relations: ['membership'],
    });

    if (!grant || grant.membership?.organizationId !== organizationId) {
      throw new NotFoundException('Role grant not found in this organization');
    }

    await this.assertCanManageRole(organizationId, revokerId, grant.role, true);

    const audit = {
      eventType: 'MEMBERSHIP_ROLE_REVOKED',
      actorId: revokerId,
      targetId: grant.id,
      targetType: 'MEMBERSHIP_ROLE_GRANT',
      organizationId,
      ipAddress,
      payload: {
        role: grant.role,
        membershipId,
        reason: dto.reason ?? null,
      },
    };
    const revoke = async (current: MembershipRoleGrant, repository: Repository<MembershipRoleGrant>) => {
      if (current.status === RoleGrantStatus.REVOKED) {
        throw new BadRequestException('Role grant is already revoked');
      }
      current.status = RoleGrantStatus.REVOKED;
      current.revokedAt = new Date();
      current.revokedBy = revokerId;
      current.revocationReason = dto.reason ?? null;
      return repository.save(current);
    };

    if (grant.role === UserRole.MERCHANT) {
      return this.roleGrantRepo.manager.transaction(async (manager) => {
        // Merchant writes and redemption approval take this same account lock before checking access.
        await manager.query('SELECT id FROM users WHERE id=$1 FOR NO KEY UPDATE', [grant.membership.userId]);
        const repository = manager.getRepository(MembershipRoleGrant);
        const current = await repository.findOneBy({ id: roleGrantId, membershipId });
        if (!current) throw new NotFoundException('Role grant not found in this organization');
        const saved = await revoke(current, repository);
        await this.auditService.logEvent(audit, manager);
        return saved;
      });
    }

    const saved = await revoke(grant, this.roleGrantRepo);
    await this.auditService.logEvent(audit);
    return saved;
  }

  /**
   * List and filter organization memberships (M2-17).
   */
  async listMemberships(
    organizationId: string,
    query: MembershipQueryDto,
  ): Promise<{ memberships: OrganizationMembership[]; total: number }> {
    const qb = this.membershipRepo
      .createQueryBuilder('m')
      .innerJoinAndSelect('m.user', 'user')
      .leftJoinAndSelect('user.verifiedIdentity', 'verifiedIdentity')
      .leftJoinAndSelect('m.roleGrants', 'roleGrants')
      .leftJoinAndSelect('m.ward', 'ward')
      .where('m.organizationId = :organizationId', { organizationId });

    if (query.status) {
      qb.andWhere('m.status = :status', { status: query.status });
    }

    if (query.role)
      qb.andWhere(
        'EXISTS (SELECT 1 FROM membership_role_grants selected_role WHERE selected_role.membership_id = m.id AND selected_role.role = :selectedRole AND selected_role.status = :activeRole)',
        { selectedRole: query.role, activeRole: RoleGrantStatus.ACTIVE },
      );
    if (query.canRequestHelp) {
      qb.leftJoin('user.universalWallet', 'wallet');
      qb.andWhere(
        `(EXISTS (SELECT 1 FROM membership_role_grants ben WHERE ben.membership_id = m.id AND ben.role = 'BENEFICIARY' AND ben.status = 'ACTIVE') OR
          (EXISTS (SELECT 1 FROM membership_role_grants vol WHERE vol.membership_id = m.id AND vol.role = 'VOLUNTEER' AND vol.status = 'ACTIVE') AND COALESCE(wallet.balance_credits, 0) > 0))`,
      );
    }
    if (query.search?.trim())
      qb.andWhere(
        '(m.membershipNumber ILIKE :search OR user.phoneE164 ILIKE :search OR user.fullName ILIKE :search)',
        {
          search: `%${query.search.trim()}%`,
        },
      );

    qb.orderBy('m.createdAt', 'DESC');
    qb.take(Math.min(query.limit ?? 50, 100));
    qb.skip(query.offset ?? 0);

    const [memberships, total] = await qb.getManyAndCount();
    // The current ward NOC of each member on this page, so staff can see who is missing one.
    const documents = memberships.length
      ? await this.documentRepo.find({
          where: { membershipId: In(memberships.map((m) => m.id)), documentType: WARD_NOC },
        })
      : [];
    for (const membership of memberships) {
      const noc = currentNoc(documents.filter((d) => d.membershipId === membership.id));
      Object.assign(membership, { nocStatus: noc?.reviewStatus ?? null });
    }
    return { memberships, total };
  }

  /**
   * Get membership details with role grants, documents, and approvals (M2-17).
   */
  async getMembershipById(
    organizationId: string,
    membershipId: string,
    viewerId?: string,
    ipAddress?: string,
  ): Promise<OrganizationMembership> {
    const membership = await this.membershipRepo.findOne({
      where: { id: membershipId, organizationId },
      relations: ['user', 'user.verifiedIdentity', 'roleGrants', 'approvals', 'documents', 'ward'],
    });

    if (!membership) {
      throw new NotFoundException('Membership not found in this organization');
    }
    Object.assign(membership, { noc: nocView(currentNoc(membership.documents)) });

    await this.logStaffView(
      'MEMBER_RECORD_VIEWED',
      organizationId,
      membership,
      viewerId,
      ipAddress,
    );
    return membership;
  }

  async getMembershipUserId(organizationId: string, membershipId: string): Promise<string> {
    const membership = await this.membershipRepo.findOne({
      where: { id: membershipId, organizationId },
      select: ['id', 'userId'],
    });
    if (!membership) {
      throw new NotFoundException('Membership not found in this organization');
    }
    return membership.userId;
  }

  async listMembershipDocuments(
    organizationId: string,
    membershipId: string,
    viewerId?: string,
    ipAddress?: string,
  ): Promise<MembershipDocument[]> {
    const membership = await this.membershipRepo.findOne({
      where: { id: membershipId, organizationId },
    });
    if (!membership) throw new NotFoundException('Membership not found in this organization');
    await this.logStaffView(
      'MEMBER_DOCUMENTS_VIEWED',
      organizationId,
      membership,
      viewerId,
      ipAddress,
    );
    return this.documentRepo.find({ where: { membershipId }, order: { createdAt: 'DESC' } });
  }

  /** Staff reading someone else's phone number, address or papers leaves a trace. */
  private async logStaffView(
    eventType: string,
    organizationId: string,
    membership: OrganizationMembership,
    viewerId: string | undefined,
    ipAddress: string | undefined,
  ): Promise<void> {
    if (!viewerId || viewerId === membership.userId) return;
    await this.auditService.logEvent({
      eventType,
      actorId: viewerId,
      targetId: membership.id,
      targetType: 'organization_memberships',
      organizationId,
      ipAddress: ipAddress ?? null,
    });
  }

  private async assertCanManageRole(
    organizationId: string,
    actorId: string,
    role: UserRole,
    requiresAdmin = false,
  ): Promise<void> {
    this.roleHierarchyService.assertValidMembershipRole(role);
    const context = await this.authorizationService.evaluateOrganizationAccess(
      actorId,
      organizationId,
    );
    if (
      requiresAdmin &&
      !context.isSuperAdmin &&
      !context.roles.includes(UserRole.MUNICIPALITY_ADMIN)
    ) {
      throw new ForbiddenException('Municipality administrator required to manage roles');
    }
    this.roleHierarchyService.assertCanGrantRole(this.getHighestRole(context.roles), role);
  }

  /**
   * Helper: determines the highest privilege level from a set of roles.
   * Role hierarchy: SUPER_ADMIN > MUNICIPALITY_ADMIN > COORDINATOR > VOLUNTEER/BENEFICIARY/CAREGIVER/MERCHANT
   */
  private getHighestRole(roles: UserRole[]): UserRole {
    if (roles.includes(UserRole.SUPER_ADMIN)) return UserRole.SUPER_ADMIN;
    if (roles.includes(UserRole.MUNICIPALITY_ADMIN)) return UserRole.MUNICIPALITY_ADMIN;
    if (roles.includes(UserRole.COORDINATOR)) return UserRole.COORDINATOR;
    if (roles.includes(UserRole.VOLUNTEER)) return UserRole.VOLUNTEER;
    if (roles.includes(UserRole.BENEFICIARY)) return UserRole.BENEFICIARY;
    if (roles.includes(UserRole.CAREGIVER)) return UserRole.CAREGIVER;
    if (roles.includes(UserRole.MERCHANT)) return UserRole.MERCHANT;

    throw new ForbiddenException('User has no recognized roles');
  }
}
