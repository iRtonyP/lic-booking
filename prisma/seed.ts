import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  // Admin user
  const hashedPassword = await bcrypt.hash('licnails2024', 10)
  await prisma.adminUser.upsert({
    where: { email: 'admin@licnails.com' },
    update: {},
    create: { email: 'admin@licnails.com', password: hashedPassword, name: 'Admin' },
  })

  // Services — matching full LiC Nails price list
  const services = [
    // Acrylic Enhancements
    { name: 'Regular Acrylic Full Set', duration: 75, price: 55, category: 'Acrylic', color: '#7B2D8B', description: 'Classic acrylic full set with regular polish.' },
    { name: 'Regular Acrylic Fill', duration: 45, price: 45, category: 'Acrylic', color: '#7B2D8B', description: 'Fill for existing regular acrylic set.' },
    { name: 'Solar Full Set (One Color)', duration: 75, price: 60, category: 'Acrylic', color: '#7B2D8B', description: 'Solar powder full set in one color.' },
    { name: 'Solar Color Change (One Color)', duration: 30, price: 55, category: 'Acrylic', color: '#7B2D8B', description: 'Color change on existing solar set.' },
    { name: 'Solar French Full Set', duration: 90, price: 65, category: 'Acrylic', color: '#7B2D8B', description: 'Solar powder full set with French tip.' },
    { name: 'Solar French Fill', duration: 60, price: 60, category: 'Acrylic', color: '#7B2D8B', description: 'Fill for existing solar French set.' },
    { name: 'Solar Ombré Full Set', duration: 90, price: 65, category: 'Acrylic', color: '#7B2D8B', description: 'Solar powder full set with ombré fade.' },
    { name: 'Solar Ombré Fill', duration: 60, price: 60, category: 'Acrylic', color: '#7B2D8B', description: 'Fill for existing solar ombré set.' },
    // Gel Enhancements
    { name: 'Gel-X / Builder Full Set', duration: 90, price: 65, category: 'Gel', color: '#E91E8C', description: 'Full set using Gel-X or builder gel extensions.' },
    { name: 'Gel-X / Builder Fill', duration: 60, price: 50, category: 'Gel', color: '#E91E8C', description: 'Fill for existing Gel-X or builder gel set.' },
    { name: 'Poly Gel Full Set', duration: 90, price: 65, category: 'Gel', color: '#E91E8C', description: 'Full set using poly gel for strong flexible extensions.' },
    { name: 'Poly Gel Fill', duration: 60, price: 50, category: 'Gel', color: '#E91E8C', description: 'Fill for existing poly gel set.' },
    // Natural Nails
    { name: 'Regular Manicure', duration: 30, price: 30, category: 'Manicure', color: '#C9A96E', description: 'Classic manicure with shaping, cuticle care, and regular polish.' },
    { name: 'Gel Manicure', duration: 45, price: 40, category: 'Manicure', color: '#C9A96E', description: 'Manicure with long-lasting gel polish.' },
    { name: 'Builder Gel Overlay', duration: 60, price: 45, category: 'Manicure', color: '#C9A96E', description: 'Strengthening builder gel overlay on natural nails.' },
    { name: 'Dip Powder Overlay', duration: 60, price: 45, category: 'Manicure', color: '#C9A96E', description: 'Dip powder applied over natural nails for strength and color.' },
    // Pedicures
    { name: 'Regular Pedicure', duration: 45, price: 40, category: 'Pedicure', color: '#C9A96E', description: 'Classic pedicure with soak, trim, shape, and regular polish.' },
    { name: 'Gel Pedicure', duration: 60, price: 58, category: 'Pedicure', color: '#C9A96E', description: 'Pedicure with long-lasting gel polish finish.' },
    // Other / Add-ons
    { name: 'Polish Change (Hands)', duration: 20, price: 15, category: 'Add-On', color: '#C9A96E', description: 'Regular polish change on hands only.' },
    { name: 'Polish Change (Toes)', duration: 20, price: 20, category: 'Add-On', color: '#C9A96E', description: 'Regular polish change on toes only.' },
    { name: 'Gel Change (Hands)', duration: 30, price: 28, category: 'Add-On', color: '#C9A96E', description: 'Gel polish change on hands.' },
    { name: 'Gel Change (Toes)', duration: 30, price: 30, category: 'Add-On', color: '#C9A96E', description: 'Gel polish change on toes.' },
    { name: 'Removal', duration: 20, price: 15, category: 'Add-On', color: '#E91E8C', description: 'Safe removal of acrylic, gel, or dip powder.' },
    { name: 'Repairs', duration: 15, price: 5, category: 'Add-On', color: '#E91E8C', description: 'Per nail repair.' },
    { name: 'Design Work', duration: 15, price: 10, category: 'Add-On', color: '#E91E8C', description: 'Custom nail art design work. Price starts at $10+.' },
    { name: 'French', duration: 15, price: 5, category: 'Add-On', color: '#C9A96E', description: 'French tip add-on.' },
    { name: 'Deep French', duration: 20, price: 10, category: 'Add-On', color: '#C9A96E', description: 'Deep French tip add-on.' },
    { name: 'Chrome / Cat Eye', duration: 15, price: 10, category: 'Add-On', color: '#E91E8C', description: 'Chrome powder or cat eye effect add-on.' },
  ]

  const createdServices = []
  for (const s of services) {
    const svc = await prisma.service.create({ data: s })
    createdServices.push(svc)
  }

  // Staff
  const staff1 = await prisma.staff.create({ data: { name: 'Lisa', email: 'lisa@licnails.com' } })
  const staff2 = await prisma.staff.create({ data: { name: 'Kim', email: 'kim@licnails.com' } })

  // Assign all services to both staff
  for (const svc of createdServices) {
    await prisma.staffService.create({ data: { staffId: staff1.id, serviceId: svc.id } })
    await prisma.staffService.create({ data: { staffId: staff2.id, serviceId: svc.id } })
  }

  // Working hours Mon-Sat 10:00-19:00, Sunday off
  for (const staff of [staff1, staff2]) {
    for (let day = 0; day <= 6; day++) {
      await prisma.workingHours.create({
        data: {
          staffId: staff.id,
          dayOfWeek: day,
          startTime: '10:00',
          endTime: '19:00',
          isOff: day === 0, // Sunday off
        },
      })
    }
  }

  console.log('✅ Seed complete')
}

main()
  .catch((e) => { console.error(e); process.exit(1) })
  .finally(() => prisma.$disconnect())
