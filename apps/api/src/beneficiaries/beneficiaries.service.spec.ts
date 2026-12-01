import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import {
  BeneficiaryEligibilityStatus,
  BeneficiaryEligibilityType,
  CaregiverAuthorizationStatus,
  CaregiverRelationshipType,
  MembershipStatus,
  RoleGrantStatus,
  UserRole,
} from '@ktb/shared-types';

import { BeneficiariesService } from './beneficiaries.service';
import { BeneficiaryEligibility } from './entities/beneficiary-eligibility.entity';
import { CaregiverAuthorization } from './entities/caregiver-authorization.entity';
import { OrganizationMembership } from '../memberships/entities/organization-membership.entity';
import { ServiceRequest } from '../requests/entities/service-request.entity';
import { AuditService } from '../audit/audit.service';
import { AuthorizationService } from '../authorization/authorization.service';
import { MembershipDocument } from '../memberships/entities/membership-document.entity';

describe('BeneficiariesService', () => {
  let service: BeneficiariesService;

  const mockEligibilityRepo = {
    findOne: jest.fn(),
    create: jest.fn((dto) => ({ id: 'elig-1', ...dto })),
    save: jest.fn((entity) => Promise.resolve(entity)),
  };

  const mockCaregiverAuthRepo = {
    findOne: jest.fn(),
    create: jest.fn((dto) => ({ id: 'auth-1', ...dto })),
    save: jest.fn((entity) => Promise.resolve(entity)),
    find: jest.fn(),
  };

  const mockMembershipRepo = {
    findOne: jest.fn(),
  };

  const approvedBeneficiary = () => ({
    id: 'mem-1',
    organizationId: 'org-1',
    status: MembershipStatus.APPROVED,
    roleGrants: [{ role: UserRole.BENEFICIARY, status: RoleGrantStatus.ACTIVE }],
  });

  const mockRequestQueryBuilder = {
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    getCount: jest.fn(),
  };

  const mockRequestRepo = {
    createQueryBuilder: jest.fn(() => mockRequestQueryBuilder),
  };

  const mockAuditService = {
    logEvent: jest.fn().mockResolvedValue({ id: 'audit-1' }),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BeneficiariesService,
        { provide: getRepositoryToken(BeneficiaryEligibility), useValue: mockEligibilityRepo },
        { provide: getRepositoryToken(CaregiverAuthorization), useValue: mockCaregiverAuthRepo },
        { provide: getRepositoryToken(OrganizationMembership), useValue: mockMembershipRepo },
        { provide: getRepositoryToken(ServiceRequest), useValue: mockRequestRepo },
        { provide: AuditService, useValue: mockAuditService },
        {
          provide: AuthorizationService,
          useValue: {
            assertNoSelfEscalation: jest.fn((actorId: string, targetId: string) => {
              if (actorId === targetId) throw new ForbiddenException('Self-escalation denied');
            }),
            evaluateOrganizationAccess: jest.fn().mockResolvedValue({
              isSuperAdmin: true,
              roles: [],
              membershipId: 'staff-membership',
            }),
          },
        },
        { provide: getRepositoryToken(MembershipDocument), useValue: { findOne: jest.fn() } },
      ],
    }).compile();

    service = module.get<BeneficiariesService>(BeneficiariesService);
  });

  describe('grantEligibility (D#24, D#25)', () => {
    it('grants beneficiary eligibility with review due date and quota', async () => {
      mockMembershipRepo.findOne.mockResolvedValue({
        id: 'mem-1',
        organizationId: 'org-1',
        status: MembershipStatus.APPROVED,
      });
      mockEligibilityRepo.findOne.mockResolvedValue(null);

      const result = await service.grantEligibility(
        'org-1',
        {
          membershipId: 'mem-1',
          eligibilityType: BeneficiaryEligibilityType.ONGOING,
          reviewDueAt: '2027-10-18T00:00:00.000Z',
          monthlyRequestQuota: 10,
        },
        'user-coord-1',
      );

      expect(result.status).toBe(BeneficiaryEligibilityStatus.ACTIVE);
      expect(result.monthlyRequestQuota).toBe(10);
      expect(mockAuditService.logEvent).toHaveBeenCalledWith(
        expect.objectContaining({ eventType: 'BENEFICIARY_ELIGIBILITY_GRANTED' }),
      );
    });

    it('sets a request limit without requiring review date or category fields', async () => {
      mockMembershipRepo.findOne.mockResolvedValue({
        id: 'mem-1',
        organizationId: 'org-1',
        status: MembershipStatus.APPROVED,
      });
      mockEligibilityRepo.findOne.mockResolvedValue(null);

      const result = await service.grantEligibility(
        'org-1',
        { membershipId: 'mem-1', monthlyRequestQuota: 10 },
        'user-coord-1',
      );

      expect(result.monthlyRequestQuota).toBe(10);
      expect((result as BeneficiaryEligibility).approvedAssistanceCategories).toEqual(['*']);
      expect((result as BeneficiaryEligibility).reviewDueAt.getUTCFullYear()).toBe(9999);
    });

    it('updates existing beneficiary eligibility and review due date', async () => {
      mockMembershipRepo.findOne.mockResolvedValue({
        id: 'mem-1',
        organizationId: 'org-1',
        status: MembershipStatus.APPROVED,
      });
      const existing = {
        id: 'elig-1',
        membershipId: 'mem-1',
        organizationId: 'org-1',
        eligibilityType: BeneficiaryEligibilityType.TEMPORARY,
        status: BeneficiaryEligibilityStatus.ACTIVE,
        reviewDueAt: new Date(),
        monthlyRequestQuota: 5,
      };
      mockEligibilityRepo.findOne.mockResolvedValue(existing);

      const result = await service.grantEligibility(
        'org-1',
        {
          membershipId: 'mem-1',
          eligibilityType: BeneficiaryEligibilityType.ONGOING,
          reviewDueAt: '2028-01-01T00:00:00.000Z',
          monthlyRequestQuota: 12,
          quotaOverrideReason: 'Special chronic medical need',
        },
        'user-coord-1',
      );

      expect(result.monthlyRequestQuota).toBe(12);
      expect((result as BeneficiaryEligibility).quotaOverrideReason).toBe('Special chronic medical need');
    });

    it('throws NotFoundException if membership does not exist', async () => {
      mockMembershipRepo.findOne.mockResolvedValue(null);

      await expect(
        service.grantEligibility(
          'org-1',
          {
            membershipId: 'missing-mem',
            eligibilityType: BeneficiaryEligibilityType.ONGOING,
            reviewDueAt: '2027-10-18T00:00:00.000Z',
          },
          'user-coord-1',
        ),
      ).rejects.toThrow(NotFoundException);
    });

    it('throws BadRequestException if membership is not approved', async () => {
      mockMembershipRepo.findOne.mockResolvedValue({
        id: 'mem-1',
        status: MembershipStatus.APPLIED,
      });

      await expect(
        service.grantEligibility(
          'org-1',
          {
            membershipId: 'mem-1',
            eligibilityType: BeneficiaryEligibilityType.ONGOING,
            reviewDueAt: '2027-10-18T00:00:00.000Z',
          },
          'user-coord-1',
        ),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('getEligibility', () => {
    it('returns eligibility record if found', async () => {
      mockMembershipRepo.findOne.mockResolvedValue({ id: 'mem-1', organizationId: 'org-1' });
      const record = { id: 'elig-1', membershipId: 'mem-1' };
      mockEligibilityRepo.findOne.mockResolvedValue(record);

      const result = await service.getEligibility('org-1', 'mem-1', 'staff-1');
      expect(result).toBe(record);
    });

    it('throws NotFoundException if eligibility not found', async () => {
      mockMembershipRepo.findOne.mockResolvedValue({ id: 'missing-mem', organizationId: 'org-1' });
      mockEligibilityRepo.findOne.mockResolvedValue(null);

      await expect(service.getEligibility('org-1', 'missing-mem', 'staff-1')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('returns automatic eligibility for an approved beneficiary membership', async () => {
      mockEligibilityRepo.findOne.mockResolvedValue(null);
      mockMembershipRepo.findOne.mockResolvedValue(approvedBeneficiary());

      await expect(service.getEligibility('org-1', 'mem-1', 'staff-1')).resolves.toEqual(
        expect.objectContaining({
          status: BeneficiaryEligibilityStatus.ACTIVE,
          monthlyRequestQuota: 8,
          autoApproved: true,
        }),
      );
    });
  });

  describe('checkEligibilityAndQuota', () => {
    it('allows an approved beneficiary without a second eligibility record', async () => {
      mockMembershipRepo.findOne.mockResolvedValue(approvedBeneficiary());
      mockEligibilityRepo.findOne.mockResolvedValue(null);
      mockRequestQueryBuilder.getCount.mockResolvedValue(3);

      await expect(service.checkEligibilityAndQuota('org-1', 'mem-1')).resolves.toEqual({
        eligible: true,
        remainingQuota: 5,
      });
    });

    it('does not require a review date or per-category approval', async () => {
      mockMembershipRepo.findOne.mockResolvedValue(approvedBeneficiary());
      mockEligibilityRepo.findOne.mockResolvedValue({
        id: 'elig-1',
        status: BeneficiaryEligibilityStatus.SUSPENDED,
        reviewDueAt: new Date('2000-01-01'),
        monthlyRequestQuota: 8,
        approvedAssistanceCategories: ['cat-elderly'],
      });
      mockRequestQueryBuilder.getCount.mockResolvedValue(2);

      await expect(
        service.checkEligibilityAndQuota('org-1', 'mem-1', 'cat-unauthorized'),
      ).resolves.toEqual({ eligible: true, remainingQuota: 6 });
    });

    it('still enforces an explicitly configured monthly request limit', async () => {
      mockMembershipRepo.findOne.mockResolvedValue(approvedBeneficiary());
      mockEligibilityRepo.findOne.mockResolvedValue({
        id: 'elig-1',
        monthlyRequestQuota: 8,
      });
      mockRequestQueryBuilder.getCount.mockResolvedValue(8);

      await expect(service.checkEligibilityAndQuota('org-1', 'mem-1')).rejects.toThrow(
        'Monthly assistance request quota (8) reached',
      );
    });

    it('still requires an approved active beneficiary role', async () => {
      mockMembershipRepo.findOne.mockResolvedValue({
        ...approvedBeneficiary(),
        roleGrants: [{ role: UserRole.VOLUNTEER, status: RoleGrantStatus.ACTIVE }],
      });
      mockEligibilityRepo.findOne.mockResolvedValue(null);

      await expect(service.checkEligibilityAndQuota('org-1', 'mem-1')).rejects.toThrow(
        'An approved beneficiary membership is required',
      );
    });
  });

  describe('createCaregiverAuthorization (D#8, D#37)', () => {
    it('creates caregiver authorization in PENDING_REVIEW status', async () => {
      mockMembershipRepo.findOne
        .mockResolvedValueOnce({
          id: 'ben-mem',
          organizationId: 'org-1',
          status: MembershipStatus.APPROVED,
        })
        .mockResolvedValueOnce({
          id: 'cg-mem',
          organizationId: 'org-1',
          status: MembershipStatus.APPROVED,
        });
      mockCaregiverAuthRepo.findOne.mockResolvedValue(null);

      const result = await service.createCaregiverAuthorization(
        'org-1',
        {
          beneficiaryMembershipId: 'ben-mem',
          caregiverMembershipId: 'cg-mem',
          relationshipType: CaregiverRelationshipType.FAMILY_CHILD,
          canInitiateRequests: true,
          canVerifyCompletions: true,
        },
        'user-cg-1',
      );

      expect(result.status).toBe(CaregiverAuthorizationStatus.PENDING_REVIEW);
      expect(mockAuditService.logEvent).toHaveBeenCalledWith(
        expect.objectContaining({ eventType: 'CAREGIVER_AUTHORIZATION_REQUESTED' }),
      );
    });

    it('throws NotFoundException if beneficiary membership not approved', async () => {
      mockMembershipRepo.findOne.mockResolvedValue(null);

      await expect(
        service.createCaregiverAuthorization(
          'org-1',
          {
            beneficiaryMembershipId: 'missing-ben',
            caregiverMembershipId: 'cg-mem',
            relationshipType: CaregiverRelationshipType.FAMILY_CHILD,
          },
          'user-1',
        ),
      ).rejects.toThrow(NotFoundException);
    });

    it('throws BadRequestException if beneficiary and caregiver memberships are identical', async () => {
      mockMembershipRepo.findOne
        .mockResolvedValueOnce({
          id: 'same-mem',
          organizationId: 'org-1',
          status: MembershipStatus.APPROVED,
        })
        .mockResolvedValueOnce({
          id: 'same-mem',
          organizationId: 'org-1',
          status: MembershipStatus.APPROVED,
        });

      await expect(
        service.createCaregiverAuthorization(
          'org-1',
          {
            beneficiaryMembershipId: 'same-mem',
            caregiverMembershipId: 'same-mem',
            relationshipType: CaregiverRelationshipType.FAMILY_CHILD,
          },
          'user-1',
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws ConflictException if caregiver authorization already approved and active', async () => {
      mockMembershipRepo.findOne
        .mockResolvedValueOnce({
          id: 'ben-mem',
          organizationId: 'org-1',
          status: MembershipStatus.APPROVED,
        })
        .mockResolvedValueOnce({
          id: 'cg-mem',
          organizationId: 'org-1',
          status: MembershipStatus.APPROVED,
        });
      mockCaregiverAuthRepo.findOne.mockResolvedValue({
        id: 'auth-active',
        status: CaregiverAuthorizationStatus.APPROVED,
      });

      await expect(
        service.createCaregiverAuthorization(
          'org-1',
          {
            beneficiaryMembershipId: 'ben-mem',
            caregiverMembershipId: 'cg-mem',
            relationshipType: CaregiverRelationshipType.FAMILY_CHILD,
          },
          'user-1',
        ),
      ).rejects.toThrow(ConflictException);
    });

    const approvedPair = () =>
      mockMembershipRepo.findOne
        .mockResolvedValueOnce({
          id: 'ben-mem',
          organizationId: 'org-1',
          status: MembershipStatus.APPROVED,
        })
        .mockResolvedValueOnce({
          id: 'cg-mem',
          organizationId: 'org-1',
          status: MembershipStatus.APPROVED,
        });
    const request = () =>
      service.createCaregiverAuthorization(
        'org-1',
        {
          beneficiaryMembershipId: 'ben-mem',
          caregiverMembershipId: 'cg-mem',
          relationshipType: CaregiverRelationshipType.FAMILY_SPOUSE,
        },
        'user-1',
      );

    it('reopens a refused or ended relationship for a fresh review', async () => {
      approvedPair();
      const ended = {
        id: 'auth-old',
        organizationId: 'org-1',
        beneficiaryMembershipId: 'ben-mem',
        caregiverMembershipId: 'cg-mem',
        status: CaregiverAuthorizationStatus.REVOKED,
        approvedByUserId: 'coord',
        approvedAt: new Date(),
        revokedByUserId: 'coord',
        revokedAt: new Date(),
        revocationReason: 'Moved away',
      };
      mockCaregiverAuthRepo.findOne.mockResolvedValue(ended);

      const result = await request();

      expect(mockCaregiverAuthRepo.create).not.toHaveBeenCalled();
      expect(result).toMatchObject({
        id: 'auth-old',
        status: CaregiverAuthorizationStatus.PENDING_REVIEW,
        relationshipType: CaregiverRelationshipType.FAMILY_SPOUSE,
        approvedByUserId: null,
        approvedAt: null,
        revokedByUserId: null,
        revokedAt: null,
        revocationReason: null,
      });
      expect(mockAuditService.logEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          payload: expect.objectContaining({
            previous: {
              status: CaregiverAuthorizationStatus.REVOKED,
              revocationReason: 'Moved away',
            },
          }),
        }),
      );
    });

    it('refuses a second request while one is waiting for review', async () => {
      approvedPair();
      mockCaregiverAuthRepo.findOne.mockResolvedValue({
        id: 'auth-waiting',
        status: CaregiverAuthorizationStatus.PENDING_REVIEW,
      });

      await expect(request()).rejects.toThrow(ConflictException);
      expect(mockCaregiverAuthRepo.save).not.toHaveBeenCalled();
    });

    it('turns two simultaneous first requests into a conflict, not a server error', async () => {
      approvedPair();
      mockCaregiverAuthRepo.findOne.mockResolvedValue(null);
      mockCaregiverAuthRepo.save.mockRejectedValueOnce(
        Object.assign(new Error('duplicate key'), { code: '23505' }),
      );

      await expect(request()).rejects.toThrow(ConflictException);
    });
  });

  it('stops staff granting eligibility to themselves', async () => {
    mockMembershipRepo.findOne.mockResolvedValue({
      id: 'membership-1',
      userId: 'user-coord-1',
      status: MembershipStatus.APPROVED,
    });

    await expect(
      service.grantEligibility(
        'org-1',
        {
          membershipId: 'membership-1',
          eligibilityType: BeneficiaryEligibilityType.ONGOING,
          reviewDueAt: '2030-01-01',
        },
        'user-coord-1',
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  describe('reviewCaregiverAuthorization', () => {
    it('approves caregiver authorization', async () => {
      const existing = {
        id: 'auth-1',
        organizationId: 'org-1',
        status: CaregiverAuthorizationStatus.PENDING_REVIEW,
      };
      mockCaregiverAuthRepo.findOne.mockResolvedValue(existing);

      const result = await service.reviewCaregiverAuthorization(
        'org-1',
        'auth-1',
        { status: CaregiverAuthorizationStatus.APPROVED },
        'user-coord-1',
      );

      expect(result.status).toBe(CaregiverAuthorizationStatus.APPROVED);
      expect(result.approvedByUserId).toBe('user-coord-1');
      expect(mockAuditService.logEvent).toHaveBeenCalledWith(
        expect.objectContaining({ eventType: 'CAREGIVER_AUTHORIZATION_REVIEWED' }),
      );
    });

    it.each(['user-beneficiary', 'user-caregiver'])(
      'stops %s approving their own caregiver relationship',
      async (reviewer) => {
        mockCaregiverAuthRepo.findOne.mockResolvedValue({
          id: 'auth-1',
          organizationId: 'org-1',
          status: CaregiverAuthorizationStatus.PENDING_REVIEW,
          beneficiaryMembership: { userId: 'user-beneficiary' },
          caregiverMembership: { userId: 'user-caregiver' },
        });

        await expect(
          service.reviewCaregiverAuthorization(
            'org-1',
            'auth-1',
            { status: CaregiverAuthorizationStatus.APPROVED },
            reviewer,
          ),
        ).rejects.toThrow(ForbiddenException);
      },
    );

    it('does not bring a revoked caregiver back', async () => {
      mockCaregiverAuthRepo.findOne.mockResolvedValue({
        id: 'auth-1',
        organizationId: 'org-1',
        status: CaregiverAuthorizationStatus.REVOKED,
      });

      await expect(
        service.reviewCaregiverAuthorization(
          'org-1',
          'auth-1',
          { status: CaregiverAuthorizationStatus.APPROVED },
          'user-coord-1',
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('revokes caregiver authorization with reason', async () => {
      const existing = {
        id: 'auth-1',
        organizationId: 'org-1',
        status: CaregiverAuthorizationStatus.APPROVED,
      };
      mockCaregiverAuthRepo.findOne.mockResolvedValue(existing);

      const result = await service.reviewCaregiverAuthorization(
        'org-1',
        'auth-1',
        {
          status: CaregiverAuthorizationStatus.REVOKED,
          revocationReason: 'Family dispute resolved',
        },
        'user-coord-1',
      );

      expect(result.status).toBe(CaregiverAuthorizationStatus.REVOKED);
      expect(result.revocationReason).toBe('Family dispute resolved');
    });

    it('throws NotFoundException if caregiver authorization not found', async () => {
      mockCaregiverAuthRepo.findOne.mockResolvedValue(null);

      await expect(
        service.reviewCaregiverAuthorization(
          'org-1',
          'missing-auth',
          { status: CaregiverAuthorizationStatus.APPROVED },
          'user-coord-1',
        ),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('verifyCaregiverProxyAccess (AT-M3-06, AT-M3-07)', () => {
    it('permits authorized caregiver with active permission', async () => {
      mockCaregiverAuthRepo.findOne.mockResolvedValue({
        id: 'auth-1',
        status: CaregiverAuthorizationStatus.APPROVED,
        canInitiateRequests: true,
      });

      const result = await service.verifyCaregiverProxyAccess('org-1', 'caregiver-mem', 'ben-mem');
      expect(result.id).toBe('auth-1');
    });

    it('denies proxy access if caregiver authorization was revoked (AT-M3-07)', async () => {
      mockCaregiverAuthRepo.findOne.mockResolvedValue(null);

      await expect(
        service.verifyCaregiverProxyAccess('org-1', 'caregiver-mem', 'ben-mem'),
      ).rejects.toThrow(ForbiddenException);
    });

    it('denies proxy access if canInitiateRequests is false', async () => {
      mockCaregiverAuthRepo.findOne.mockResolvedValue({
        id: 'auth-1',
        status: CaregiverAuthorizationStatus.APPROVED,
        canInitiateRequests: false,
      });

      await expect(
        service.verifyCaregiverProxyAccess('org-1', 'caregiver-mem', 'ben-mem'),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  it('keeps caregiver creation and completion permissions independent', async () => {
    mockCaregiverAuthRepo.findOne.mockResolvedValue({
      id: 'auth',
      canInitiateRequests: true,
      canVerifyCompletions: false,
    });
    await expect(
      service.verifyCaregiverProxyAccess('org', 'caregiver', 'beneficiary', 'confirm'),
    ).rejects.toThrow(ForbiddenException);
    mockCaregiverAuthRepo.findOne.mockResolvedValue({
      id: 'auth',
      canInitiateRequests: false,
      canVerifyCompletions: true,
    });
    await expect(
      service.verifyCaregiverProxyAccess('org', 'caregiver', 'beneficiary'),
    ).rejects.toThrow(ForbiddenException);
    await expect(
      service.verifyCaregiverProxyAccess('org', 'caregiver', 'beneficiary', 'confirm'),
    ).resolves.toMatchObject({ id: 'auth' });
    await expect(
      service.verifyCaregiverProxyAccess('org', 'caregiver', 'beneficiary', 'view'),
    ).resolves.toMatchObject({ id: 'auth' });
  });

  describe('listCaregiversForBeneficiary', () => {
    it('lists caregivers for beneficiary', async () => {
      mockMembershipRepo.findOne.mockResolvedValue({ id: 'ben-mem', organizationId: 'org-1' });
      mockCaregiverAuthRepo.find.mockResolvedValue([{ id: 'auth-1' }]);

      const result = await service.listCaregiversForBeneficiary('org-1', 'ben-mem', 'staff-1');
      expect(result).toHaveLength(1);
      expect(mockCaregiverAuthRepo.find).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { organizationId: 'org-1', beneficiaryMembershipId: 'ben-mem' },
        }),
      );
    });
  });
});
