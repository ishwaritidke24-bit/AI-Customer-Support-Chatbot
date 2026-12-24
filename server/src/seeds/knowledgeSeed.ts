import bcrypt from 'bcryptjs'
import dotenv from 'dotenv'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { connectDB, disconnectDB } from '../config/db.js'
import { KnowledgeArticle } from '../models/KnowledgeArticle.js'
import { User } from '../models/User.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.resolve(__dirname, '../../.env') })

export const KAIRO_CLOUD_ARTICLES = [
  {
    title: 'Account & Login Troubleshooting',
    slug: 'kairo-account-login-troubleshooting',
    category: 'Account & Login',
    tags: ['login', 'password', 'reset', 'account', 'access', 'sign in'],
    content:
      'If you cannot log in to your Kairo Cloud account, first check that your email address is spelled correctly and that Caps Lock is off. If you forgot your password, use the password reset option on the sign-in page or clear your browser cache and cookies and try again. If your account is still locked or you cannot regain access, please raise a support request so our team can verify your account and assist you.',
  },
  {
    title: 'Payments, Invoices & Duplicate Charges',
    slug: 'kairo-payments-billing-duplicate-charges',
    category: 'Payments & Billing',
    tags: ['payment', 'billing', 'charged twice', 'duplicate', 'invoice', 'card'],
    content:
      'If you notice a failed payment or believe you were charged twice for the same billing period, check your recent billing history and invoice numbers in your Kairo Cloud billing settings. Sometimes a temporary bank authorization appears alongside a completed charge. If both charges remain posted or you need a billing review, raise a support request with your invoice number so our billing team can investigate.',
  },
  {
    title: 'Managing Subscriptions & Plan Changes',
    slug: 'kairo-subscriptions-upgrade-cancel',
    category: 'Subscriptions & Plans',
    tags: ['subscription', 'plan', 'upgrade', 'downgrade', 'cancel', 'limits'],
    content:
      'You can upgrade, downgrade, or cancel your Kairo Cloud subscription from your Workspace Billing settings at any time. Upgrades take effect right away so you can use higher plan limits, while downgrades or cancellations apply at the end of your current billing cycle. If you need help choosing a plan or adjusting workspace limits, ask here or raise a support request.',
  },
  {
    title: 'Getting Started with Kairo Cloud Features',
    slug: 'kairo-product-features-guide',
    category: 'Product Features',
    tags: ['features', 'plan', 'workspace', 'how to use', 'guide', 'dashboard'],
    content:
      'Kairo Cloud includes team workspaces, shared project boards, activity tracking, and automated reporting tools depending on your plan. To use the features included in your plan, open the main workspace menu and select the tool you need. Role permissions for team members can be managed by a workspace admin under Team Settings.',
  },
  {
    title: 'Troubleshooting Application & Technical Issues',
    slug: 'kairo-technical-issues-troubleshooting',
    category: 'Technical Issues',
    tags: ['error', 'bug', 'not working', 'broken', 'slow', 'application', 'issue'],
    content:
      'If Kairo Cloud is not working properly, loading slowly, or showing an error message, try refreshing the page, signing out and back in, or testing in an incognito browser window to rule out browser extensions. If the problem continues, note what you were doing when the error appeared and raise a support request so our technical team can look into it.',
  },
  {
    title: 'How to Create & Track a Support Ticket',
    slug: 'kairo-create-track-support-ticket',
    category: 'Support Requests',
    tags: ['ticket', 'support request', 'track', 'status', 'open', 'help'],
    content:
      'You can create a support ticket directly from the Support Requests panel on the right side of the chat, or by clicking Get More Help in your active conversation. Give your request a clear subject and short description. Every ticket receives a unique tracking number (such as KAI-1001) and shows its live status (Open, In Progress, Resolved, or Escalated) in your Support Requests list.',
  },
]

async function seed() {
  const uri = process.env.MONGODB_URI
  if (!uri) {
    throw new Error('MONGODB_URI is required to seed knowledge articles')
  }

  await connectDB(uri)
  await KnowledgeArticle.createIndexes()

  let author = await User.findOne({ email: 'kb-seed@kairo.test' })
  if (!author) {
    const passwordHash = await bcrypt.hash('SeedAuthorPass123!', 10)
    author = await User.create({
      name: 'Kairo Help Team',
      email: 'kb-seed@kairo.test',
      passwordHash,
      role: 'admin',
    })
  }

  for (const article of KAIRO_CLOUD_ARTICLES) {
    await KnowledgeArticle.findOneAndUpdate(
      { slug: article.slug },
      {
        $set: {
          title: article.title,
          slug: article.slug,
          category: article.category,
          tags: article.tags,
          content: article.content,
          isPublished: true,
          authorId: author._id,
        },
      },
      { upsert: true, returnDocument: 'after' }
    )
  }

  console.log(`Seeded ${KAIRO_CLOUD_ARTICLES.length} Kairo Cloud help articles.`)
  await disconnectDB()
}

if (process.argv[1] && process.argv[1].endsWith('knowledgeSeed.ts')) {
  seed().catch((err) => {
    console.error('Seed failed:', err)
    process.exit(1)
  })
}
