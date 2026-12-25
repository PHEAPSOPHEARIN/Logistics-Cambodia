import { Get, Global, Module } from '@nestjs/common';
import { AdminController } from '../../common/decorators/admin-controller.decorator';
import { ActivityService } from './activity.service';

@AdminController('activity')
class ActivityController {
  constructor(private readonly activity: ActivityService) {}

  @Get()
  recent() {
    return this.activity.recent();
  }
}

@Global()
@Module({ controllers: [ActivityController], providers: [ActivityService], exports: [ActivityService] })
export class ActivityModule {}
