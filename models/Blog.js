import mongoose from 'mongoose';

const blogSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    excerpt: { type: String, default: '', trim: true },
    content: { type: String, default: '' },
    coverImage: { type: String, default: '' },
    category: { type: String, default: 'General', trim: true },
    tags: [{ type: String, trim: true }],
    author: { type: String, default: 'Admin', trim: true },
    readTime: { type: String, default: '3 min read', trim: true },
    publishedAt: { type: Date, default: Date.now },
    status: { type: String, enum: ['published', 'draft'], default: 'published' },
    featured: { type: Boolean, default: false },
    views: { type: Number, default: 0 },
    faqs: [
      {
        question: { type: String, trim: true, default: '' },
        answer: { type: String, trim: true, default: '' },
      },
    ],

    // SEO Fields
    seoTitle: { type: String, default: '', trim: true },
    seoDescription: { type: String, default: '', trim: true },
    seoKeywords: { type: String, default: '', trim: true },
    ogImage: { type: String, default: '', trim: true },
    canonicalUrl: { type: String, default: '', trim: true },
  },
  { timestamps: true }
);

blogSchema.index({ slug: 1 });
blogSchema.index({ status: 1, createdAt: -1 });
blogSchema.index({ category: 1 });

export default mongoose.model('Blog', blogSchema);
