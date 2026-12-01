import { Module } from '@nestjs/common';
import { NearbyController } from './nearby.controller';
import { NearbyService } from './nearby.service';
import { NearbySessionGuard } from './nearby-session.guard';
import { NearbyRequestsService } from './nearby-requests.service';
import { NearbyRequestsController, StaffRequestMemberPhotoController } from './nearby-requests.controller';
import { MatchingModule } from '../matching/matching.module';
@Module({
  imports: [MatchingModule],
  controllers: [NearbyController, NearbyRequestsController, StaffRequestMemberPhotoController],
  providers: [NearbyService, NearbySessionGuard, NearbyRequestsService],
})
export class NearbyModule {}
