import mongoose from 'mongoose';
import { env } from '../src/config/env.js';
import { connectDB } from '../src/config/db.js';
import { User } from '../src/models/User.js';
import { Contract } from '../src/models/Contract.js';
import { Milestone } from '../src/models/Milestone.js';
import { Submission } from '../src/models/Submission.js';
import { ActivityLog } from '../src/models/ActivityLog.js';
import { Notification } from '../src/models/Notification.js';
import ACTION from '../src/utils/activityActions.js';
import { recordEvent } from '../src/services/eventService.js';

const daysFromNow = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);

async function seed() {
  if (env.NODE_ENV === 'production' && !env.ALLOW_SEED) {
    console.error(
      'REFUSED: Cannot run seed script in production unless ALLOW_SEED=true is explicitly set.'
    );
    process.exit(1);
  }

  await connectDB();

  console.log('Clearing existing Contract Tracker collections...');
  await Promise.all([
    Notification.deleteMany({}),
    ActivityLog.deleteMany({}),
    Submission.deleteMany({}),
    Milestone.deleteMany({}),
    Contract.deleteMany({}),
    User.deleteMany({}),
  ]);

  console.log('Creating demo users...');
  const freelancer = await User.create({
    name: 'Aarav Sharma',
    email: 'demo.freelancer@example.com',
    password: 'Demo@1234',
    role: 'freelancer',
  });

  const client = await User.create({
    name: 'Priya Nair',
    email: 'demo.client@example.com',
    password: 'Demo@1234',
    role: 'client',
  });

  // 1. DRAFT contract (partially allocated so builder remaining indicator can be explored)
  const draftContract = await Contract.create({
    title: 'SaaS Marketing Landing Page',
    description: 'Design and build a responsive marketing site with pricing and FAQ sections.',
    freelancer: freelancer._id,
    client: client._id,
    clientEmail: client.email,
    totalAmount: 35000,
    currency: 'INR',
    startDate: daysFromNow(2),
    endDate: daysFromNow(25),
    status: 'draft',
  });
  const draftM1 = await Milestone.create({
    contract: draftContract._id,
    title: 'Wireframes & Copy Structure',
    description: 'Low-fidelity wireframes and section copy deck.',
    amount: 15000,
    dueDate: daysFromNow(10),
    order: 1,
    status: 'pending',
  });
  await recordEvent({
    action: ACTION.CONTRACT_CREATED,
    contractDoc: draftContract,
    actor: freelancer,
    message: `${freelancer.name} created contract "${draftContract.title}"`,
    notify: { to: 'none' },
  });
  await recordEvent({
    action: ACTION.MILESTONE_ADDED,
    contractDoc: draftContract,
    milestoneDoc: draftM1,
    actor: freelancer,
    message: `${freelancer.name} added milestone "${draftM1.title}"`,
    notify: { to: 'none' },
  });

  // 2. PENDING contract (awaiting client acceptance)
  const pendingContract = await Contract.create({
    title: 'Mobile Checkout Optimization',
    description: 'Audit and streamline the 3-step checkout flow for higher mobile conversion.',
    freelancer: freelancer._id,
    client: client._id,
    clientEmail: client.email,
    totalAmount: 45000,
    currency: 'INR',
    startDate: daysFromNow(1),
    endDate: daysFromNow(28),
    status: 'pending',
    sentAt: daysFromNow(-1),
  });
  await Milestone.create([
    {
      contract: pendingContract._id,
      title: 'UX Audit & Funnel Diagnosis',
      amount: 15000,
      dueDate: daysFromNow(8),
      order: 1,
      status: 'pending',
    },
    {
      contract: pendingContract._id,
      title: 'Frontend Checkout Implementation',
      amount: 30000,
      dueDate: daysFromNow(22),
      order: 2,
      status: 'pending',
    },
  ]);
  await recordEvent({
    action: ACTION.CONTRACT_CREATED,
    contractDoc: pendingContract,
    actor: freelancer,
    message: `${freelancer.name} created contract "${pendingContract.title}"`,
    notify: { to: 'none' },
  });
  await recordEvent({
    action: ACTION.CONTRACT_SENT,
    contractDoc: pendingContract,
    actor: freelancer,
    message: `${freelancer.name} sent contract "${pendingContract.title}" to client`,
    notify: { to: 'client' },
  });

  // 3. ACTIVE contract with milestones in paid, submitted (overdue), in_progress (upcoming), pending (upcoming)
  const activeContract = await Contract.create({
    title: 'B2B Analytics Dashboard Redesign',
    description:
      'End-to-end redesign and React implementation of customer analytics workspace with role-based views.',
    freelancer: freelancer._id,
    client: client._id,
    clientEmail: client.email,
    totalAmount: 100000,
    currency: 'INR',
    startDate: daysFromNow(-18),
    endDate: daysFromNow(16),
    status: 'active',
    sentAt: daysFromNow(-20),
    acceptedAt: daysFromNow(-18),
  });

  const activeM1 = await Milestone.create({
    contract: activeContract._id,
    title: 'Design System & Tokens',
    description: 'Typography scale, color palette, and reusable component library.',
    amount: 25000,
    dueDate: daysFromNow(-10),
    order: 1,
    status: 'paid',
    startedAt: daysFromNow(-17),
    submittedAt: daysFromNow(-13),
    approvedAt: daysFromNow(-12),
    paidAt: daysFromNow(-11),
    submissionNote: 'Published Figma design system library.',
    paymentReference: 'UPI-2026-88412',
  });

  const activeM2 = await Milestone.create({
    contract: activeContract._id,
    title: 'Executive KPI & Revenue Charts',
    description: 'Interactive chart widgets with date-range filtering.',
    amount: 30000,
    dueDate: daysFromNow(-2), // Overdue so dashboards reflect overdue items
    order: 2,
    status: 'submitted',
    startedAt: daysFromNow(-10),
    submittedAt: daysFromNow(-1),
    submissionNote: 'Deployed preview branch and attached interactive demo link.',
  });

  const activeM3 = await Milestone.create({
    contract: activeContract._id,
    title: 'CSV Export & Role Permissions UI',
    description: 'Permission matrix controls and client-side data export.',
    amount: 25000,
    dueDate: daysFromNow(4), // Upcoming deadline
    order: 3,
    status: 'in_progress',
    startedAt: daysFromNow(-1),
  });

  await Milestone.create({
    contract: activeContract._id,
    title: 'Accessibility QA & Production Handoff',
    description: 'WCAG AA verification and final documentation.',
    amount: 20000,
    dueDate: daysFromNow(14), // Upcoming deadline
    order: 4,
    status: 'pending',
  });

  await Submission.create([
    {
      contract: activeContract._id,
      milestone: activeM1._id,
      submittedBy: freelancer._id,
      type: 'link',
      linkUrl: 'https://www.figma.com/community',
      note: 'Design system component kit v1',
      revisionRound: 1,
    },
    {
      contract: activeContract._id,
      milestone: activeM2._id,
      submittedBy: freelancer._id,
      type: 'link',
      linkUrl: 'https://github.com/vercel/next.js',
      note: 'Staging preview PR with KPI widgets',
      revisionRound: 1,
    },
    {
      contract: activeContract._id,
      milestone: activeM3._id,
      submittedBy: freelancer._id,
      type: 'link',
      linkUrl: 'https://developer.mozilla.org',
      note: 'Work-in-progress permissions spec',
      revisionRound: 1,
    },
  ]);

  await recordEvent({
    action: ACTION.CONTRACT_CREATED,
    contractDoc: activeContract,
    actor: freelancer,
    message: `${freelancer.name} created contract "${activeContract.title}"`,
    notify: { to: 'none' },
  });
  await recordEvent({
    action: ACTION.CONTRACT_ACCEPTED,
    contractDoc: activeContract,
    actor: client,
    message: `${client.name} accepted contract "${activeContract.title}"`,
    notify: { to: 'freelancer' },
  });
  await recordEvent({
    action: ACTION.MILESTONE_PAID,
    contractDoc: activeContract,
    milestoneDoc: activeM1,
    actor: client,
    message: `${client.name} marked milestone "${activeM1.title}" as paid`,
    notify: { to: 'freelancer' },
  });
  await recordEvent({
    action: ACTION.MILESTONE_SUBMITTED,
    contractDoc: activeContract,
    milestoneDoc: activeM2,
    actor: freelancer,
    message: `Milestone "${activeM2.title}" was submitted for your approval`,
    notify: { to: 'client' },
  });
  await recordEvent({
    action: ACTION.MILESTONE_STARTED,
    contractDoc: activeContract,
    milestoneDoc: activeM3,
    actor: freelancer,
    message: `${freelancer.name} started milestone "${activeM3.title}"`,
    notify: { to: 'none' },
  });

  // 4. COMPLETED contract (all milestones paid)
  const completedContract = await Contract.create({
    title: 'Developer Portal API Docs Site',
    description: 'Interactive documentation portal with search and code examples.',
    freelancer: freelancer._id,
    client: client._id,
    clientEmail: client.email,
    totalAmount: 60000,
    currency: 'INR',
    startDate: daysFromNow(-45),
    endDate: daysFromNow(-15),
    status: 'completed',
    sentAt: daysFromNow(-47),
    acceptedAt: daysFromNow(-45),
    completedAt: daysFromNow(-16),
  });

  const compM1 = await Milestone.create({
    contract: completedContract._id,
    title: 'Information Architecture & Theme',
    amount: 25000,
    dueDate: daysFromNow(-30),
    order: 1,
    status: 'paid',
    startedAt: daysFromNow(-44),
    submittedAt: daysFromNow(-34),
    approvedAt: daysFromNow(-32),
    paidAt: daysFromNow(-31),
    paymentReference: 'NEFT-90012',
  });
  const compM2 = await Milestone.create({
    contract: completedContract._id,
    title: 'OpenAPI Reference & Launch',
    amount: 35000,
    dueDate: daysFromNow(-16),
    order: 2,
    status: 'paid',
    startedAt: daysFromNow(-30),
    submittedAt: daysFromNow(-18),
    approvedAt: daysFromNow(-17),
    paidAt: daysFromNow(-16),
    paymentReference: 'NEFT-90455',
  });

  await Submission.create([
    {
      contract: completedContract._id,
      milestone: compM1._id,
      submittedBy: freelancer._id,
      type: 'link',
      linkUrl: 'https://swagger.io/specification/',
      note: 'Portal navigation structure',
      revisionRound: 1,
    },
    {
      contract: completedContract._id,
      milestone: compM2._id,
      submittedBy: freelancer._id,
      type: 'link',
      linkUrl: 'https://react.dev',
      note: 'Production docs release',
      revisionRound: 1,
    },
  ]);

  await recordEvent({
    action: ACTION.MILESTONE_PAID,
    contractDoc: completedContract,
    milestoneDoc: compM2,
    actor: client,
    message: `${client.name} marked milestone "${compM2.title}" as paid`,
    notify: { to: 'freelancer' },
  });
  await recordEvent({
    action: ACTION.CONTRACT_COMPLETED,
    contractDoc: completedContract,
    actor: client,
    actorRole: 'system',
    message: `Contract "${completedContract.title}" was completed`,
    meta: { totalAmount: completedContract.totalAmount, currency: 'INR' },
    notify: { to: 'both' },
  });

  // 5. REJECTED contract (with rejectionReason)
  const rejectedContract = await Contract.create({
    title: 'Legacy CRM Data Migration',
    description: 'Automated export and transformation pipeline from legacy spreadsheets.',
    freelancer: freelancer._id,
    client: client._id,
    clientEmail: client.email,
    totalAmount: 50000,
    currency: 'INR',
    startDate: daysFromNow(-10),
    endDate: daysFromNow(10),
    status: 'rejected',
    sentAt: daysFromNow(-12),
    rejectedAt: daysFromNow(-11),
    rejectionReason: 'Timeline did not align with our internal engineering freeze.',
  });
  await Milestone.create({
    contract: rejectedContract._id,
    title: 'ETL Script & Validation Report',
    amount: 50000,
    dueDate: daysFromNow(10),
    order: 1,
    status: 'pending',
  });
  await recordEvent({
    action: ACTION.CONTRACT_REJECTED,
    contractDoc: rejectedContract,
    actor: client,
    message: `${client.name} rejected contract "${rejectedContract.title}"`,
    meta: { reason: rejectedContract.rejectionReason },
    notify: { to: 'freelancer' },
  });

  // 6. CANCELLED contract
  const cancelledContract = await Contract.create({
    title: 'Email Template Kit',
    description: 'Set of 6 transactional HTML email templates.',
    freelancer: freelancer._id,
    client: client._id,
    clientEmail: client.email,
    totalAmount: 20000,
    currency: 'INR',
    startDate: daysFromNow(-25),
    endDate: daysFromNow(-5),
    status: 'cancelled',
    sentAt: daysFromNow(-26),
    cancelledAt: daysFromNow(-22),
  });
  await Milestone.create({
    contract: cancelledContract._id,
    title: 'Responsive MJML Templates',
    amount: 20000,
    dueDate: daysFromNow(-5),
    order: 1,
    status: 'pending',
  });
  await recordEvent({
    action: ACTION.CONTRACT_CANCELLED,
    contractDoc: cancelledContract,
    actor: freelancer,
    message: `${freelancer.name} cancelled contract "${cancelledContract.title}"`,
    notify: { to: 'other' },
  });

  console.log('\nSeed completed successfully!');
  console.log('---------------------------------------------');
  console.log('Demo Freelancer: demo.freelancer@example.com / Demo@1234');
  console.log('Demo Client:     demo.client@example.com     / Demo@1234');
  console.log('---------------------------------------------');

  await mongoose.connection.close();
}

seed().catch(async (err) => {
  console.error('Seed failed:', err);
  await mongoose.connection.close().catch(() => {});
  process.exit(1);
});
