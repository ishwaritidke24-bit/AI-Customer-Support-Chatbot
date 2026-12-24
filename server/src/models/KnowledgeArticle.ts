import mongoose, { Schema, type Document, type Types } from 'mongoose'

export interface IKnowledgeArticle extends Document {
  title: string
  slug: string
  content: string
  category: string
  tags: string[]
  isPublished: boolean
  authorId: Types.ObjectId
  metadata: {
    sourceUrl?: string
    version: string
    embeddingReady: boolean
    chunkCount: number
  }
  createdAt: Date
  updatedAt: Date
}

const knowledgeArticleSchema = new Schema<IKnowledgeArticle>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    content: {
      type: String,
      required: true,
      trim: true,
      maxlength: 50000,
    },
    category: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
      index: true,
    },
    tags: {
      type: [String],
      default: [],
    },
    isPublished: {
      type: Boolean,
      default: true,
      index: true,
    },
    authorId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    metadata: {
      sourceUrl: { type: String, trim: true },
      version: { type: String, default: '1.0.0' },
      embeddingReady: { type: Boolean, default: false },
      chunkCount: { type: Number, default: 0 },
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        delete ret.__v
        return ret
      },
    },
  }
)

knowledgeArticleSchema.index({ title: 'text', content: 'text', tags: 'text' })

export const KnowledgeArticle = mongoose.model<IKnowledgeArticle>(
  'KnowledgeArticle',
  knowledgeArticleSchema
)
