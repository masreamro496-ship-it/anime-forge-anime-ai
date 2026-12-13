import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL_2 = "https://mmuglsgykzauelqhgfjm.supabase.co";
const SUPABASE_PUBLISHABLE_KEY_2 = "sb_publishable_Er2IFvSAzq_3WmiL2Cjdtg_rscXK9zb";

// كلاينت مخصص للسيرفر (من غير تخزين جلسات)
function getDb() {
  return createClient(SUPABASE_URL_2, SUPABASE_PUBLISHABLE_KEY_2, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function slugify(title: string) {
  return title
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");
}

// قائمة كل الأنميات المضافة (متجمّعة بالاسم) مع عدد الحلقات
export const listAnimeTitles = createServerFn({ method: "GET" }).handler(async () => {
  const { data, error } = await getDb()
    .from("anime_episodes")
    .select("anime_title, slug")
    .order("anime_title", { ascending: true });

  if (error) {
    console.error("listAnimeTitles failed:", error);
    throw new Error(`تعذر تحميل قائمة الأنميات: ${error.message}`);
  }

  const map = new Map<string, { title: string; slug: string; episodesCount: number }>();
  for (const row of data ?? []) {
    const existing = map.get(row.slug);
    if (existing) existing.episodesCount += 1;
    else map.set(row.slug, { title: row.anime_title, slug: row.slug, episodesCount: 1 });
  }
  return Array.from(map.values());
});

// كل حلقات أنمي معيّن
export const getAnimeEpisodesBySlug = createServerFn({ method: "GET" })
  .inputValidator((d: { slug: string }) => d)
  .handler(async ({ data }) => {
    const { data: rows, error } = await getDb()
      .from("anime_episodes")
      .select("id, anime_title, episode_number")
      .eq("slug", data.slug)
      .order("episode_number", { ascending: true });

    if (error) {
      console.error("getAnimeEpisodesBySlug failed:", error);
      throw new Error(`تعذر تحميل الحلقات: ${error.message}`);
    }
    if (!rows || rows.length === 0) throw new Error("الأنمي غير موجود");

    return {
      title: rows[0].anime_title as string,
      episodes: rows.map((r) => ({ id: r.id as string, number: r.episode_number as number })),
    };
  });

// رابط مشاهدة (iframe) حلقة معيّنة
export const getEpisodeEmbed = createServerFn({ method: "GET" })
  .inputValidator((d: { slug: string; episodeNumber: number }) => d)
  .handler(async ({ data }) => {
    const { data: row, error } = await getDb()
      .from("anime_episodes")
      .select("anime_title, episode_number, embed_url")
      .eq("slug", data.slug)
      .eq("episode_number", data.episodeNumber)
      .maybeSingle();

    if (error) {
      console.error("getEpisodeEmbed failed:", error);
      throw new Error(`تعذر تحميل الحلقة: ${error.message}`);
    }
    if (!row) throw new Error("الحلقة غير موجودة");
    return row as { anime_title: string; episode_number: number; embed_url: string };
  });

// إضافة حلقة جديدة (من صفحة الرفع) — تظهر فورًا على الموقع
export const addAnimeEpisode = createServerFn({ method: "POST" })
  .inputValidator((d: { animeTitle: string; episodeNumber: number; embedUrl: string }) => d)
  .handler(async ({ data }) => {
    const title = data.animeTitle.trim();
    const url = data.embedUrl.trim();

    if (!title) throw new Error("اكتب اسم الأنمي");
    if (!url.startsWith("http")) throw new Error("رابط الـ iframe غير صالح");
    if (!Number.isFinite(data.episodeNumber) || data.episodeNumber < 1) {
      throw new Error("رقم حلقة غير صالح");
    }

    const slug = slugify(title);
    if (!slug) throw new Error("اسم الأنمي غير صالح");

    const { error } = await getDb().from("anime_episodes").insert({
      anime_title: title,
      slug,
      episode_number: data.episodeNumber,
      embed_url: url,
    });

    if (error) {
      console.error("addAnimeEpisode failed:", error);
      if (error.code === "23505") throw new Error("الحلقة دي مضافة قبل كده لنفس الأنمي");
      throw new Error(`تعذر حفظ الحلقة: ${error.message}`);
    }

    return { slug, episodeNumber: data.episodeNumber };
  });
