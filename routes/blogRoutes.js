import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import Blog from '../models/Blog.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const blogUploadDir = path.join(__dirname, '..', 'public', 'uploads', 'blogs');
if (!fs.existsSync(blogUploadDir)) {
  fs.mkdirSync(blogUploadDir, { recursive: true });
}

const router = express.Router();

// POST /api/blogs/upload (accepts JSON { filename, data } base64 data URL)
router.post('/upload', (req, res) => {
  try {
    const { filename, data } = req.body || {};
    if (!data || typeof data !== 'string') {
      return res.status(400).json({ success: false, message: 'No image data provided' });
    }
    const matches = data.match(/^data:image\/([a-zA-Z0-9+.-]+);base64,(.+)$/);
    if (!matches) {
      return res.status(400).json({ success: false, message: 'Invalid base64 image format' });
    }
    const ext = matches[1] === 'jpeg' ? 'jpg' : matches[1].replace(/[^a-zA-Z0-9]/g, '');
    const buffer = Buffer.from(matches[2], 'base64');
    const safeName = `blog-${Date.now()}-${Math.round(Math.random() * 1e6)}.${ext || 'jpg'}`;
    fs.writeFileSync(path.join(blogUploadDir, safeName), buffer);
    res.json({ success: true, url: `/uploads/blogs/${safeName}` });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message || 'Upload failed' });
  }
});

const slugify = (text) =>
  String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

// GET /api/blogs
router.get('/', async (req, res) => {
  try {
    const { all, category, search } = req.query;
    const filter = {};
    if (all !== 'true') {
      filter.status = 'published';
    }
    if (category && category !== 'All') {
      filter.category = category;
    }
    if (search) {
      const regex = new RegExp(String(search), 'i');
      filter.$or = [{ title: regex }, { excerpt: regex }, { category: regex }, { tags: regex }];
    }
    const blogs = await Blog.find(filter).sort({ featured: -1, createdAt: -1 }).lean();
    res.json({ success: true, data: blogs });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message || 'Failed to fetch blogs' });
  }
});

// GET /api/blogs/:slugOrId
router.get('/:slugOrId', async (req, res) => {
  try {
    const { slugOrId } = req.params;
    const isObjectId = /^[0-9a-fA-F]{24}$/.test(slugOrId);
    const query = isObjectId ? { _id: slugOrId } : { slug: slugOrId.toLowerCase() };
    const blog = await Blog.findOneAndUpdate(query, { $inc: { views: 1 } }, { new: true }).lean();
    if (!blog) {
      return res.status(404).json({ success: false, message: 'Blog not found' });
    }
    res.json({ success: true, data: blog });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message || 'Failed to fetch blog' });
  }
});

// POST /api/blogs
router.post('/', async (req, res) => {
  try {
    const body = req.body || {};
    if (!body.title || !String(body.title).trim()) {
      return res.status(400).json({ success: false, message: 'Title is required' });
    }
    let slug = slugify(body.slug || body.title);
    if (!slug) slug = `blog-${Date.now()}`;

    const existing = await Blog.findOne({ slug });
    if (existing) {
      slug = `${slug}-${Date.now().toString().slice(-4)}`;
    }

    const tags = Array.isArray(body.tags)
      ? body.tags.map((t) => String(t).trim()).filter(Boolean)
      : typeof body.tags === 'string'
      ? body.tags.split(',').map((t) => t.trim()).filter(Boolean)
      : [];

    const blog = await Blog.create({
      title: String(body.title).trim(),
      slug,
      excerpt: body.excerpt || '',
      content: body.content || '',
      coverImage: body.coverImage || '',
      category: body.category || 'General',
      tags,
      author: body.author || 'Admin',
      readTime: body.readTime || '3 min read',
      publishedAt: body.publishedAt ? new Date(body.publishedAt) : new Date(),
      status: body.status === 'draft' ? 'draft' : 'published',
      featured: Boolean(body.featured),
      seoTitle: body.seoTitle || '',
      seoDescription: body.seoDescription || '',
      seoKeywords: body.seoKeywords || '',
      ogImage: body.ogImage || '',
      canonicalUrl: body.canonicalUrl || '',
    });

    res.status(201).json({ success: true, data: blog });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message || 'Failed to create blog' });
  }
});

// PUT /api/blogs/:id
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const body = { ...(req.body || {}) };
    if (body.slug) {
      body.slug = slugify(body.slug);
    }
    if (typeof body.tags === 'string') {
      body.tags = body.tags.split(',').map((t) => t.trim()).filter(Boolean);
    }
    const updated = await Blog.findByIdAndUpdate(id, body, { new: true, runValidators: true }).lean();
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Blog not found' });
    }
    res.json({ success: true, data: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message || 'Failed to update blog' });
  }
});

// DELETE /api/blogs/:id
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await Blog.findByIdAndDelete(id).lean();
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Blog not found' });
    }
    res.json({ success: true, message: 'Blog deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message || 'Failed to delete blog' });
  }
});

export default router;
