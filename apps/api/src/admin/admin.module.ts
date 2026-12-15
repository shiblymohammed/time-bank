import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { User } from '../identity/entities/user.entity';
import { UniversalTimeWallet } from '../identity/entities/universal-time-wallet.entity';
import { GlobalAccountRestriction } from '../identity/entities/global-account-restriction.entity';
import { Organization } from '../organizations/entities/organization.entity';
import { OrganizationMembership } from '../memberships/entities/organization-membership.entity';
import { MembershipRoleGrant } from '../memberships/entities/membership-role-grant.entity';
import { AuditEvent } from '../audit/entities/audit-event.entity';

import { RestrictionsModule } from '../restrictions/restrictions.module';
import { AdminService } from './admin.service';
import { AdminController } from './admin.controller';
import { WelcomeSlidesService } from './welcome-slides.service';
import {
  AdminWelcomeSlidesController,
  PublicWelcomeSlidesController,
} from './welcome-slides.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      User,
      UniversalTimeWallet,
      GlobalAccountRestriction,
      Organization,
      OrganizationMembership,
      MembershipRoleGrant,
      AuditEvent,
    ]),
    RestrictionsModule,
  ],
  controllers: [AdminController, AdminWelcomeSlidesController, PublicWelcomeSlidesController],
  providers: [AdminService, WelcomeSlidesService],
  exports: [AdminService],
})
export class AdminModule {}
