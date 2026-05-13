import { Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../database/prisma.service'
import { CreateAddressDto } from './dto/create-address.dto'
import { UpdateAddressDto } from './dto/update-address.dto'

const DEV_USER_OPENID = 'dev_putong_user'

@Injectable()
export class AddressesService {
  constructor(private readonly prisma: PrismaService) {}

  private async getCurrentUserId() {
    const user = await this.prisma.users.upsert({
      where: { wx_openid: DEV_USER_OPENID },
      update: {
        last_login_at: new Date(),
      },
      create: {
        wx_openid: DEV_USER_OPENID,
        source: 'wechat_miniprogram',
        status: 'active',
        last_login_at: new Date(),
      },
      select: {
        id: true,
      },
    })

    return user.id
  }

  private formatAddress(address: {
    id: string
    contact_name: string
    mobile: string
    region_text: string | null
    address_detail: string
    tag: string
    is_default: boolean
    latitude: unknown
    longitude: unknown
    created_at: Date
    updated_at: Date
  }) {
    return {
      id: address.id,
      contactName: address.contact_name,
      phone: address.mobile,
      region: address.region_text || '',
      detail: address.address_detail,
      tag: address.tag,
      isDefault: address.is_default,
      latitude: address.latitude,
      longitude: address.longitude,
      createdAt: address.created_at,
      updatedAt: address.updated_at,
    }
  }

  async list() {
    const userId = await this.getCurrentUserId()
    const items = await this.prisma.user_addresses.findMany({
      where: {
        user_id: userId,
        status: 'active',
      },
      orderBy: [
        { is_default: 'desc' },
        { updated_at: 'desc' },
      ],
    })

    return {
      items: items.map((item) => this.formatAddress(item)),
    }
  }

  async findOne(id: string) {
    const userId = await this.getCurrentUserId()
    const item = await this.prisma.user_addresses.findFirst({
      where: {
        id,
        user_id: userId,
        status: 'active',
      },
    })

    if (!item) {
      throw new NotFoundException('地址不存在')
    }

    return {
      item: this.formatAddress(item),
    }
  }

  async create(dto: CreateAddressDto) {
    const userId = await this.getCurrentUserId()

    if (dto.isDefault) {
      await this.prisma.user_addresses.updateMany({
        where: { user_id: userId },
        data: { is_default: false },
      })
    }

    const created = await this.prisma.user_addresses.create({
      data: {
        user_id: userId,
        contact_name: dto.contactName.trim(),
        mobile: dto.mobile.trim(),
        region_text: (dto.regionText || '').trim(),
        address_detail: dto.addressDetail.trim(),
        tag: (dto.tag || '家').trim() || '家',
        is_default: Boolean(dto.isDefault),
        status: 'active',
      },
    })

    return {
      item: this.formatAddress(created),
    }
  }

  async update(id: string, dto: UpdateAddressDto) {
    const userId = await this.getCurrentUserId()
    const existing = await this.prisma.user_addresses.findFirst({
      where: {
        id,
        user_id: userId,
        status: 'active',
      },
    })

    if (!existing) {
      throw new NotFoundException('地址不存在')
    }

    if (dto.isDefault) {
      await this.prisma.user_addresses.updateMany({
        where: { user_id: userId },
        data: { is_default: false },
      })
    }

    const updated = await this.prisma.user_addresses.update({
      where: { id },
      data: {
        contact_name: dto.contactName?.trim(),
        mobile: dto.mobile?.trim(),
        region_text: dto.regionText?.trim(),
        address_detail: dto.addressDetail?.trim(),
        tag: dto.tag?.trim(),
        is_default: dto.isDefault,
      },
    })

    return {
      item: this.formatAddress(updated),
    }
  }

  async setDefault(id: string) {
    const userId = await this.getCurrentUserId()
    const existing = await this.prisma.user_addresses.findFirst({
      where: {
        id,
        user_id: userId,
        status: 'active',
      },
    })

    if (!existing) {
      throw new NotFoundException('地址不存在')
    }

    await this.prisma.$transaction([
      this.prisma.user_addresses.updateMany({
        where: { user_id: userId },
        data: { is_default: false },
      }),
      this.prisma.user_addresses.update({
        where: { id },
        data: { is_default: true },
      }),
    ])

    return {
      success: true,
      id,
    }
  }

  async remove(id: string) {
    const userId = await this.getCurrentUserId()
    const existing = await this.prisma.user_addresses.findFirst({
      where: {
        id,
        user_id: userId,
        status: 'active',
      },
    })

    if (!existing) {
      throw new NotFoundException('地址不存在')
    }

    await this.prisma.user_addresses.update({
      where: { id },
      data: {
        status: 'deleted',
        is_default: false,
      },
    })

    return {
      success: true,
      id,
    }
  }
}
