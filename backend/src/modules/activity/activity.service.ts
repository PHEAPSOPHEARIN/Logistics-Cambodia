import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class ActivityService {
  constructor(private readonly prisma: PrismaService) {}

  log(
    causerId: number,
    event: string,
    subject?: { type: string; id: number },
    properties?: Prisma.InputJsonValue,
    db: Prisma.TransactionClient = this.prisma,
  ) {
    return db.activityLog.create({
      data: { causerId, event, subjectType: subject?.type, subjectId: subject?.id, properties },
    });
  }

  recent() {
    return this.prisma.activityLog.findMany({
      orderBy: { id: 'desc' },
      take: 100,
      select: { id: true, event: true, properties: true, createdAt: true, causer: { select: { name: true } } },
    });
  }
}
