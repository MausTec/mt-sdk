import { defineCollection } from "astro:content";
import { z } from "astro/zod";
import { docsLoader } from "@astrojs/starlight/loaders";
import { docsSchema } from "@astrojs/starlight/schema";

export const collections = {
  docs: defineCollection({
    loader: docsLoader(),
    schema: docsSchema({
      extend: z.object({
        // Registry entries (see scripts/docs-loader.mjs): an id that differs from the file name,
        // and the ids of related entries, shown as "See also".
        docId: z.string().optional(),
        related: z.array(z.string()).optional(),
      }),
    }),
  }),
};
