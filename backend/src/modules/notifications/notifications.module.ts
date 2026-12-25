import { InjectQueue, Processor, WorkerHost, BullModule } from '@nestjs/bullmq';
import { Injectable, Logger, Module } from '@nestjs/common';
import { Job, Queue } from 'bullmq';

const QUEUE = 'notifications';

export interface Sms {
  phone: string;
  text: string;
}

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(@InjectQueue(QUEUE) private readonly queue: Queue<Sms>) {}

  /** Best effort: a queue outage must not undo a review that is already saved. */
  async sms(name: 'shop-approval' | 'shop-rejection', message: Sms): Promise<void> {
    try {
      await this.queue.add(name, message, {
        attempts: 3,
        backoff: { type: 'exponential', delay: 5000 },
        removeOnComplete: true,
        removeOnFail: 1000,
      });
    } catch (error) {
      this.logger.error(`Could not queue ${name}`, error);
    }
  }
}

@Processor(QUEUE)
class NotificationsProcessor extends WorkerHost {
  private readonly logger = new Logger(NotificationsProcessor.name);

  /** No SMS provider is connected yet, so this only logs. */
  async process(job: Job<Sms>): Promise<void> {
    this.logger.warn(`SMS NOT SENT (no provider): ${job.name} to ${job.data.phone}`);
  }
}

@Module({
  imports: [BullModule.registerQueue({ name: QUEUE })],
  providers: [NotificationsService, NotificationsProcessor],
  exports: [NotificationsService],
})
export class NotificationsModule {}
