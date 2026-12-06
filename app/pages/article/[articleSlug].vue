<script setup>
import { articleService } from '@/services/article.service'
import ArticleShow from '@/views/page/articles/ArticleShow.vue'

definePageMeta({
  name: "article-show",
})

const route = useRoute()

const { data: ssrArticleData } = await useAsyncData(
  () => `article-show-${route.params.articleSlug}`,
  async () => {
    try {
      const slug = route.params.articleSlug
      if (!slug) return null
      const [showRes, relatedRes, navRes] = await Promise.all([
        articleService.show(slug),
        articleService.related(slug, { limit: 12 }),
        articleService.prevNext(slug),
      ])
      return {
        slug,
        article: showRes.data?.article || null,
        related: relatedRes.data?.articles || [],
        relatedCourses: relatedRes.data?.courses || [],
        relatedQuestions: relatedRes.data?.questions || [],
        previous: navRes.data?.previous || null,
        next: navRes.data?.next || null,
      }
    } catch {
      return null
    }
  },
)

provide('ssrArticleData', ssrArticleData)
</script>

<template>
  <ArticleShow :article-slug="route.params.articleSlug" />
</template>
