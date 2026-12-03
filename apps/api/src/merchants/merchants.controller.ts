import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Res,
  StreamableFile,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { CurrentUserId } from '../authorization/decorators/current-user.decorator';
import { AuthGuard } from '../auth/guards/auth.guard';
import { OrganizationAccessGuard } from '../authorization/guards/organization-access.guard';
import { PROFILE_PHOTO_MAX_BYTES } from '../identity/profile-photo.service';
import { LoyaltyDecisionDto } from '../loyalty/dto/loyalty.dto';
import {
  ShopClaimDto,
  ConsumeRedemptionDto,
  IssueRedemptionDto,
  LoyaltyCampaignDto,
  MerchantApplicationDto,
  MerchantOnboardingDto,
  MerchantOfferDto,
} from './dto/merchant.dto';
import { MerchantsService } from './merchants.service';

@Controller('organizations/:id/loyalty')
@UseGuards(AuthGuard, OrganizationAccessGuard)
export class MerchantsController {
  constructor(private readonly merchants: MerchantsService) {}
  @Post('merchant') apply(
    @Param('id', ParseUUIDPipe) org: string,
    @CurrentUserId() user: string,
    @Body() dto: MerchantApplicationDto,
  ) {
    return this.merchants.apply(org, user, dto);
  }
  @Get('merchant') mine(@Param('id', ParseUUIDPipe) org: string, @CurrentUserId() user: string) {
    return this.merchants.mine(org, user);
  }
  @Post('merchant/onboard') onboard(
    @Param('id', ParseUUIDPipe) org: string,
    @CurrentUserId() user: string,
    @Body() dto: MerchantOnboardingDto,
  ) {
    return this.merchants.onboard(org, user, dto);
  }
  @Get('shops') @Header('Cache-Control', 'no-store') shops(
    @Param('id', ParseUUIDPipe) org: string,
    @CurrentUserId() user: string,
  ) {
    return this.merchants.activeShops(org, user);
  }
  @Get('shops/:shopId/offers') @Header('Cache-Control', 'no-store') shopOffers(
    @Param('id', ParseUUIDPipe) org: string,
    @CurrentUserId() user: string,
    @Param('shopId', ParseUUIDPipe) shop: string,
  ) {
    return this.merchants.shopOffers(org, user, shop);
  }
  @Post('shops/:shopId/visits/:visitId') @Header('Cache-Control', 'no-store') visit(
    @Param('id', ParseUUIDPipe) org: string,
    @CurrentUserId() user: string,
    @Param('shopId', ParseUUIDPipe) shop: string,
    @Param('visitId', ParseUUIDPipe) visit: string,
  ) {
    return this.merchants.visit(org, user, shop, visit);
  }
  @Post('claims') claim(
    @Param('id', ParseUUIDPipe) org: string,
    @CurrentUserId() user: string,
    @Body() dto: ShopClaimDto,
  ) {
    return this.merchants.claim(org, user, dto);
  }
  @Get('claims/active') @Header('Cache-Control', 'no-store') activeClaim(
    @Param('id', ParseUUIDPipe) org: string,
    @CurrentUserId() user: string,
  ) {
    return this.merchants.activeClaim(org, user);
  }
  @Get('merchant/activity') @Header('Cache-Control', 'no-store') activity(
    @Param('id', ParseUUIDPipe) org: string,
    @CurrentUserId() user: string,
  ) {
    return this.merchants.activity(org, user);
  }
  @Post('claims/:claimId/approve') approveClaim(
    @Param('id', ParseUUIDPipe) org: string,
    @CurrentUserId() user: string,
    @Param('claimId', ParseUUIDPipe) id: string,
  ) {
    return this.merchants.approveClaim(org, user, id);
  }
  @Get('shops/:shopId/qr') @Header('Cache-Control', 'no-store') shopQr(
    @Param('id', ParseUUIDPipe) org: string,
    @CurrentUserId() user: string,
    @Param('shopId', ParseUUIDPipe) shop: string,
  ) {
    return this.merchants.shopQr(org, user, shop);
  }
  @Put('shops/:shopId/photo')
  @HttpCode(200)
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: PROFILE_PHOTO_MAX_BYTES, files: 1, fields: 0 } }),
  )
  uploadShopPhoto(
    @Param('id', ParseUUIDPipe) org: string,
    @CurrentUserId() user: string,
    @Param('shopId', ParseUUIDPipe) shop: string,
    @UploadedFile() file: { buffer: Buffer } | undefined,
  ) {
    return this.merchants.uploadShopPhoto(org, user, shop, file);
  }
  @Delete('shops/:shopId/photo')
  removeShopPhoto(
    @Param('id', ParseUUIDPipe) org: string,
    @CurrentUserId() user: string,
    @Param('shopId', ParseUUIDPipe) shop: string,
  ) {
    return this.merchants.removeShopPhoto(org, user, shop);
  }
  @Get('shops/:shopId/photo')
  async shopPhoto(
    @Param('id', ParseUUIDPipe) org: string,
    @CurrentUserId() user: string,
    @Param('shopId', ParseUUIDPipe) shop: string,
    @Res({ passthrough: true }) response: Response,
  ) {
    const bytes = await this.merchants.readShopPhoto(org, user, shop);
    response.set({
      'Content-Type': 'image/jpeg',
      'Content-Disposition': 'inline; filename="shop-photo.jpg"',
      'Cache-Control': 'private, max-age=3600',
      'X-Content-Type-Options': 'nosniff',
    });
    return new StreamableFile(bytes);
  }
  @Get('review') review(@Param('id', ParseUUIDPipe) org: string, @CurrentUserId() user: string) {
    return this.merchants.review(org, user);
  }
  @Post('merchants/:merchantId/decide') decide(
    @Param('id', ParseUUIDPipe) org: string,
    @CurrentUserId() user: string,
    @Param('merchantId', ParseUUIDPipe) id: string,
    @Body() dto: LoyaltyDecisionDto,
  ) {
    return this.merchants.decideMerchant(org, user, id, dto.approve ? 'APPROVED' : 'REJECTED');
  }
  @Post('merchants/:merchantId/suspend') suspend(
    @Param('id', ParseUUIDPipe) org: string,
    @CurrentUserId() user: string,
    @Param('merchantId', ParseUUIDPipe) id: string,
  ) {
    return this.merchants.decideMerchant(org, user, id, 'SUSPENDED');
  }
  @Post('offers') propose(
    @Param('id', ParseUUIDPipe) org: string,
    @CurrentUserId() user: string,
    @Body() dto: MerchantOfferDto,
  ) {
    return this.merchants.proposeOffer(org, user, dto);
  }
  @Get('offers') offers(@Param('id', ParseUUIDPipe) org: string, @CurrentUserId() user: string) {
    return this.merchants.offers(org, user);
  }
  @Post('offers/:offerId/decide') decideOffer(
    @Param('id', ParseUUIDPipe) org: string,
    @CurrentUserId() user: string,
    @Param('offerId', ParseUUIDPipe) id: string,
    @Body() dto: LoyaltyDecisionDto,
  ) {
    return this.merchants.decideOffer(org, user, id, dto.approve);
  }
  @Post('offers/:offerId/withdraw') withdraw(
    @Param('id', ParseUUIDPipe) org: string,
    @CurrentUserId() user: string,
    @Param('offerId', ParseUUIDPipe) id: string,
  ) {
    return this.merchants.withdraw(org, user, id);
  }
  @Post('redemptions') @Header('Cache-Control', 'no-store') issue(
    @Param('id', ParseUUIDPipe) org: string,
    @CurrentUserId() user: string,
    @Body() dto: IssueRedemptionDto,
  ) {
    return this.merchants.issue(org, user, dto);
  }
  @Get('redemptions/:redemptionId') @Header('Cache-Control', 'no-store') status(
    @Param('id', ParseUUIDPipe) org: string,
    @CurrentUserId() user: string,
    @Param('redemptionId', ParseUUIDPipe) id: string,
  ) {
    return this.merchants.status(org, user, id);
  }
  @Post('redemptions/consume') consume(
    @Param('id', ParseUUIDPipe) org: string,
    @CurrentUserId() user: string,
    @Body() dto: ConsumeRedemptionDto,
  ) {
    return this.merchants.consume(org, user, dto);
  }
  @Post('redemptions/:redemptionId/cancel') cancel(
    @Param('id', ParseUUIDPipe) org: string,
    @CurrentUserId() user: string,
    @Param('redemptionId', ParseUUIDPipe) id: string,
  ) {
    return this.merchants.cancel(org, user, id);
  }
  @Get('campaigns') campaigns(
    @Param('id', ParseUUIDPipe) org: string,
    @CurrentUserId() user: string,
  ) {
    return this.merchants.campaigns(org, user);
  }
  @Post('campaigns') proposeCampaign(
    @Param('id', ParseUUIDPipe) org: string,
    @CurrentUserId() user: string,
    @Body() dto: LoyaltyCampaignDto,
  ) {
    return this.merchants.proposeCampaign(org, user, dto);
  }
  @Post('campaigns/:campaignId/decide') decideCampaign(
    @Param('id', ParseUUIDPipe) org: string,
    @CurrentUserId() user: string,
    @Param('campaignId', ParseUUIDPipe) id: string,
    @Body() dto: LoyaltyDecisionDto,
  ) {
    return this.merchants.decideCampaign(org, user, id, dto.approve);
  }
}
