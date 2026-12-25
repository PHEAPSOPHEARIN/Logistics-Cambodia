import { ConflictException, Injectable } from '@nestjs/common';
import { Prisma, User } from '@prisma/client';
import { randomBytes } from 'node:crypto';
import { pageArgs, toPage } from '../../common/pagination/page';
import { PrismaService } from '../../prisma/prisma.service';
import { ActivityService } from '../activity/activity.service';
import { hashPassword } from '../auth/password';
import { NotificationsService } from '../notifications/notifications.module';
import { ApplicationQuery, ReviewApplicationDto, SubmitApplicationDto } from './shop-application.dto';

const include = {
  province: { select: { uuid: true, name: true } },
  reviewer: { select: { name: true } },
} satisfies Prisma.ShopApplicationInclude;

type Row = Prisma.ShopApplicationGetPayload<{ include: typeof include }>;

export const applicationView = (a: Row) => ({
  uuid: a.uuid,
  applicantName: a.applicantName,
  phone: a.phone,
  email: a.email,
  businessName: a.businessName,
  registrationNumber: a.registrationNumber,
  provinceName: a.province?.name ?? null,
  address: a.address,
  referralSource: a.referralSource,
  status: a.status,
  reviewNote: a.reviewNote,
  reviewedBy: a.reviewer?.name ?? null,
  submittedAt: a.submittedAt,
  reviewedAt: a.reviewedAt,
});

@Injectable()
export class ApplicationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activity: ActivityService,
    private readonly notifications: NotificationsService,
  ) {}

  async submit({ provinceUuid, ...dto }: SubmitApplicationDto, userId: number | null) {
    const open = await this.prisma.shopApplication.count({ where: { phone: dto.phone, status: 'pending' } });
    if (open) throw new ConflictException('This phone already has an application waiting for review');
    const row = await this.prisma.shopApplication.create({
      data: {
        ...dto,
        submittedAt: new Date(),
        applicant: userId ? { connect: { id: userId } } : undefined,
        province: provinceUuid ? { connect: { uuid: provinceUuid } } : undefined,
      },
      include,
    });
    return applicationView(row);
  }

  async list(query: ApplicationQuery) {
    const rows = await this.prisma.shopApplication.findMany({
      ...pageArgs(query),
      where: {
        status: query.status,
        referralSource: query.referralSource,
        province: query.provinceUuid ? { uuid: query.provinceUuid } : undefined,
        OR: query.search
          ? [
              { businessName: { contains: query.search } },
              { applicantName: { contains: query.search } },
              { phone: { contains: query.search } },
            ]
          : undefined,
      },
      include,
      orderBy: { id: 'desc' },
    });
    return toPage(rows, query, applicationView);
  }

  async show(uuid: string) {
    return applicationView(await this.prisma.shopApplication.findUniqueOrThrow({ where: { uuid }, include }));
  }

  async review(uuid: string, { status, note }: ReviewApplicationDto, reviewerId: number) {
    // Hashed outside the transaction, which must stay short.
    const temporaryPassword = randomBytes(9).toString('base64url');
    const passwordHash = status === 'approved' ? await hashPassword(temporaryPassword) : '';

    const result = await this.prisma.$transaction(async (tx) => {
      // Only one reviewer can move an application out of pending.
      const { count } = await tx.shopApplication.updateMany({
        where: { uuid, status: 'pending' },
        data: { status, reviewNote: note ?? null, reviewedBy: reviewerId, reviewedAt: new Date() },
      });
      const application = await tx.shopApplication.findUniqueOrThrow({ where: { uuid }, include });
      if (!count) throw new ConflictException('This application was already reviewed');

      let newAccount = false;
      if (status === 'approved') {
        const { user, created } = await this.ownerFor(tx, application, passwordHash);
        newAccount = created;
        const shop = {
          name: application.businessName,
          registrationNumber: application.registrationNumber,
          provinceId: application.provinceId,
          address: application.address,
          shopApplicationId: application.id,
          status: 'active',
          billingCycle: 'monthly',
          deletedAt: null,
        };
        // A previously deleted shop of this owner is reopened: one user has one shop.
        await tx.shop.upsert({ where: { ownerUserId: user.id }, create: { ...shop, ownerUserId: user.id }, update: shop });
      }
      await this.activity.log(
        reviewerId,
        `shop_application.${status}`,
        { type: 'shop_application', id: application.id },
        { business: application.businessName },
        tx,
      );
      return { application, newAccount };
    });

    const { application, newAccount } = result;
    await this.notifications.sms(status === 'approved' ? 'shop-approval' : 'shop-rejection', {
      phone: application.phone,
      text:
        status === 'approved'
          ? `${application.businessName} is approved.`
          : `${application.businessName} was not approved: ${note}`,
    });
    return {
      ...applicationView(application),
      // Shown to the reviewer once, to pass on while SMS is not connected.
      temporaryPassword: newAccount ? temporaryPassword : null,
    };
  }

  private async ownerFor(
    tx: Prisma.TransactionClient,
    application: { phone: string; applicantName: string },
    passwordHash: string,
  ): Promise<{ user: User; created: boolean }> {
    const existing = await tx.user.findUnique({ where: { phone: application.phone }, include: { shop: true } });
    if (!existing) {
      const user = await tx.user.create({
        data: {
          phone: application.phone,
          name: application.applicantName,
          password: passwordHash,
          mustChangePassword: true,
          role: 'shop',
        },
      });
      return { user, created: true };
    }
    if (existing.shop && !existing.shop.deletedAt) throw new ConflictException('This phone already owns a shop');
    if (existing.role !== 'general' && existing.role !== 'shop') {
      throw new ConflictException(`This phone belongs to a ${existing.role} account`);
    }
    const user = await tx.user.update({ where: { id: existing.id }, data: { role: 'shop' } });
    return { user, created: false };
  }
}
