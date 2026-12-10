// src/routes/graphic-design.gallery.tsx
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { ArrowRight, Heart, Loader2, User as UserIcon } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/graphic-design/gallery")({
  component: GalleryPage,
});

interface Post {
  id: string;
  owner_id: string;
  image_url: string;
  caption: string | null;
  likes_count: number;
  created_at: string;
}

function GalleryPage() {
  const { user } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [likedPostIds, setLikedPostIds] = useState<Set<string>>(new Set());
  const [likingPostIds, setLikingPostIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    void (async () => {
      const { data } = await supabase
        .from("gd_feed_posts")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(60);
      if (!active) return;
      if (data) setPosts(data as Post[]);
      if (user?.id) {
        const { data: likes } = await supabase
          .from("gd_feed_likes" as any)
          .select("post_id")
          .eq("user_id", user.id);
        if (active && likes) {
          const likeRows = likes as unknown as { post_id: string }[];
          setLikedPostIds(new Set(likeRows.map((like) => like.post_id)));
        }
      } else {
        setLikedPostIds(new Set());
      }
      if (active) setLoading(false);
    })();
    return () => { active = false; };
  }, [user?.id]);

  async function like(postId: string) {
    if (!user) {
      toast.error("سجّل دخولك للإعجاب بالتصميم");
      return;
    }
    if (likingPostIds.has(postId)) return;
    const alreadyLiked = likedPostIds.has(postId);
    setLikingPostIds((previous) => new Set(previous).add(postId));
    try {
      const request = alreadyLiked
        ? supabase.from("gd_feed_likes" as any).delete().eq("post_id", postId).eq("user_id", user.id)
        : supabase.from("gd_feed_likes" as any).insert({ post_id: postId, user_id: user.id });
      const { error } = await request;
      if (error) throw error;
      setLikedPostIds((previous) => {
        const next = new Set(previous);
        if (alreadyLiked) next.delete(postId);
        else next.add(postId);
        return next;
      });
      setPosts((previous) => previous.map((post) => (
        post.id === postId
          ? { ...post, likes_count: Math.max(0, post.likes_count + (alreadyLiked ? -1 : 1)) }
          : post
      )));
    } catch {
      toast.error("تعذّر تحديث الإعجاب، حاول مرة أخرى");
    } finally {
      setLikingPostIds((previous) => {
        const next = new Set(previous);
        next.delete(postId);
        return next;
      });
    }
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-border/50 bg-background/70 backdrop-blur-md px-4 py-4">
        <div className="container mx-auto flex items-center justify-between">
          <Link to="/graphic-design" className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
            <ArrowRight className="h-4 w-4" /> جرافيك ديزاين
          </Link>
          <Link to="/graphic-design/editor" className="rounded-lg bg-red-600 px-4 py-2 text-xs font-black text-white">
            صمّم ونشر عملك
          </Link>
        </div>
      </header>

      <div className="container mx-auto px-4 py-6">
        <h1 className="mb-6 text-2xl font-black">معرض المجتمع</h1>

        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-6 w-6 animate-spin text-red-500" />
          </div>
        ) : posts.length === 0 ? (
          <p className="py-20 text-center text-sm text-muted-foreground">لسه محدش نشر تصاميم — كن أول واحد</p>
        ) : (
          <div className="columns-2 gap-4 md:columns-4 [&>*]:mb-4">
            {posts.map((post) => (
              <div key={post.id} className="break-inside-avoid overflow-hidden rounded-2xl border border-border bg-card">
                <img src={post.image_url} alt={post.caption || ""} className="w-full object-cover" />
                <div className="p-3">
                  {post.caption && <p className="text-xs text-muted-foreground">{post.caption}</p>}
                  <div className="mt-2 flex items-center justify-between">
                    <Link
                      to="/graphic-design/profile/$userId"
                      params={{ userId: post.owner_id }}
                      className="flex items-center gap-1 text-[10px] text-muted-foreground hover:text-foreground"
                    >
                      <UserIcon className="h-3 w-3" /> المصمم
                    </Link>
                    <button onClick={() => like(post.id)} disabled={likingPostIds.has(post.id)} className="flex items-center gap-1 text-[10px] text-red-500 disabled:opacity-60">
                      <Heart className={`h-3.5 w-3.5 ${likedPostIds.has(post.id) ? "fill-current" : ""}`} /> {post.likes_count}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

