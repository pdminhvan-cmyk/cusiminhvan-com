import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';
import { site } from '../config';

export async function GET(context) {
  // SEO: chi bai da mo index va da toi ngay (kho index:false / bai hen ngay khong vao RSS)
  const posts = (await getCollection('blog', ({ data }) => !data.draft && data.index !== false && data.pubDate <= new Date()))
    .sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());
  return rss({
    title: site.name,
    description: site.description,
    site: context.site,
    items: posts.map((p) => ({
      title: p.data.title,
      description: p.data.description,
      pubDate: p.data.pubDate,
      link: `/blog/${p.slug}/`,
    })),
    customData: `<language>vi-VN</language>`,
  });
}
