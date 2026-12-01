import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '../auth/guards/auth.guard';
import { CurrentUserId } from '../authorization/decorators/current-user.decorator';
import { RegisterPushDeviceDto, RemovePushDeviceDto } from './dto/push-device.dto';
import { NotificationsService } from './notifications.service';

@ApiTags('Notifications')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  @Get('inbox')
  @ApiOperation({ summary: 'List recent notifications and unread count for the signed-in user' })
  async inbox(@CurrentUserId() userId: string) {
    return this.notifications.inbox(userId);
  }

  @Post('read-all')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Mark all notifications as read for the signed-in user' })
  async markAllRead(@CurrentUserId() userId: string) {
    return this.notifications.markAllRead(userId);
  }

  @Post(':id/read')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Mark a single notification as read' })
  async markRead(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUserId() userId: string,
  ) {
    return this.notifications.markRead(userId, id);
  }

  @Put('devices')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Register this phone for push messages' })
  async register(
    @Body() dto: RegisterPushDeviceDto,
    @CurrentUserId() userId: string,
    @Req() request: { user?: { appOrganizationId?: string } },
  ) {
    await this.notifications.registerDevice(
      userId,
      dto.token,
      dto.platform,
      request.user?.appOrganizationId ?? null,
    );
  }

  @Delete('devices')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Stop push messages to this phone, used when signing out' })
  async remove(@Body() dto: RemovePushDeviceDto, @CurrentUserId() userId: string) {
    await this.notifications.removeDevice(userId, dto.token);
  }
}
