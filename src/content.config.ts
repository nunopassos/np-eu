import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const briefings = defineCollection({
  loader: glob({ pattern: '**/[^_]*.md', base: './src/content/briefings' }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    publishedDate: z.coerce.date(),
    updatedDate: z.coerce.date(),
    category: z.enum([
      'Day-Zero Infrastructure',
      'Mortgage Mechanics',
      'Documentation & Compliance',
      'Tax & Cash-to-Close',
      'Transaction Safeguards',
      'Ownership Lifecycle',
      'Insurance & Protection',
    ]),
    order: z.number().int().positive(),
    readingTime: z.string(),
    statusBadge: z.enum([
      'In Force',
      'In Force + OE 2027 Pending',
      'In Force + OE 2027 Promulgated',
      'Regulatory Briefing',
    ]),
    authorityScope: z.enum(['statute-regulator', 'mixed']).default('mixed'),
    reviewCadenceDays: z.number().int().positive().default(90),
    keyTakeaways: z.array(z.string()).min(3),
    sources: z
      .array(
        z.object({
          label: z.string(),
          citation: z.string(),
          url: z.url().optional(),
        }),
      )
      .min(2),
    faqs: z
      .array(
        z.object({
          q: z.string(),
          a: z.string(),
        }),
      )
      .min(2),
  }),
});

export const collections = { briefings };
