import { Module } from '@nestjs/common';
import { AuthorizationModule } from '../authorization/authorization.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { LoyaltyModule } from '../loyalty/loyalty.module';
import { MerchantsService } from './merchants.service';
import { MerchantsController } from './merchants.controller';
@Module({
  imports: [AuthorizationModule, LoyaltyModule, NotificationsModule],
  controllers: [MerchantsController],
  providers: [MerchantsService],
  exports: [MerchantsService],
})
export class MerchantsModule {}
