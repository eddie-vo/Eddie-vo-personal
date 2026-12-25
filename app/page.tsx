import { EddieVoHero } from "@/components/eddie-vo-hero"
import { getAllPosts } from "@/lib/posts"

export default function Page() {
  const posts = getAllPosts().map(({ markdown: _markdown, ...post }) => post)
  return <EddieVoHero posts={posts} />
}
