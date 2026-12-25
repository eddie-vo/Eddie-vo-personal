import type { MetadataRoute } from 'next'
import { getAllPosts } from '@/lib/posts'

export const dynamic = 'force-static'

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: 'https://eddievo.com/',
      changeFrequency: 'monthly',
      priority: 1,
    },
    {
      url: 'https://eddievo.com/about/',
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: 'https://eddievo.com/blog/',
      changeFrequency: 'weekly',
      priority: 0.9,
    },
  ]

  const postRoutes: MetadataRoute.Sitemap = getAllPosts().map((post) => ({
    url: `https://eddievo.com/blog/${post.slug}/`,
    lastModified: post.publishedAt,
    changeFrequency: 'monthly',
    priority: 0.7,
  }))

  return [...staticRoutes, ...postRoutes]
}
