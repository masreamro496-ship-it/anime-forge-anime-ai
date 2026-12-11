export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      admin_messages: {
        Row: {
          body: string
          created_at: string
          id: string
          is_read: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          is_read?: boolean
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          is_read?: boolean
          user_id?: string
        }
        Relationships: []
      }
      anime_episodes: {
        Row: {
          anime_slug: string
          anime_title: string
          created_at: string
          embed_url: string
          episode_number: number
          id: string
        }
        ComputedFields: never
        Insert: {
          anime_slug: string
          anime_title: string
          created_at?: string
          embed_url: string
          episode_number: number
          id?: string
        }
        Update: {
          anime_slug?: string
          anime_title?: string
          created_at?: string
          embed_url?: string
          episode_number?: number
          id?: string
        }
        Relationships: []
      }
      anime_media: {
        Row: {
          author_is_moderator: boolean
          author_is_pro: boolean
          author_name: string | null
          created_at: string
          description: string | null
          duration_seconds: number
          id: string
          kind: Database["public"]["Enums"]["anime_media_kind"]
          price_credits: number
          purchases_count: number
          thumbnail_path: string | null
          title: string
          updated_at: string
          user_id: string
          video_path: string
        }
        ComputedFields: never
        Insert: {
          author_is_moderator?: boolean
          author_is_pro?: boolean
          author_name?: string | null
          created_at?: string
          description?: string | null
          duration_seconds?: number
          id?: string
          kind: Database["public"]["Enums"]["anime_media_kind"]
          price_credits: number
          purchases_count?: number
          thumbnail_path?: string | null
          title: string
          updated_at?: string
          user_id: string
          video_path: string
        }
        Update: {
          author_is_moderator?: boolean
          author_is_pro?: boolean
          author_name?: string | null
          created_at?: string
          description?: string | null
          duration_seconds?: number
          id?: string
          kind?: Database["public"]["Enums"]["anime_media_kind"]
          price_credits?: number
          purchases_count?: number
          thumbnail_path?: string | null
          title?: string
          updated_at?: string
          user_id?: string
          video_path?: string
        }
        Relationships: []
      }
      anime_media_purchases: {
        Row: {
          buyer_id: string
          created_at: string
          id: string
          media_id: string
          price_credits: number
          seller_credits: number
          seller_id: string
        }
        ComputedFields: never
        Insert: {
          buyer_id: string
          created_at?: string
          id?: string
          media_id: string
          price_credits: number
          seller_credits: number
          seller_id: string
        }
        Update: {
          buyer_id?: string
          created_at?: string
          id?: string
          media_id?: string
          price_credits?: number
          seller_credits?: number
          seller_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "anime_media_purchases_media_id_fkey"
            columns: ["media_id"]
            isOneToOne: false
            referencedRelation: "anime_media"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "anime_media_purchases_media_id_fkey"
            columns: ["media_id"]
            isOneToOne: false
            referencedRelation: "anime_media_public"
            referencedColumns: ["id"]
          },
        ]
      }
      api_credit_logs: {
        Row: {
          amount: number
          created_at: string
          email: string | null
          error: string | null
          id: string
          reason: string | null
          source: string
          success: boolean
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          email?: string | null
          error?: string | null
          id?: string
          reason?: string | null
          source: string
          success?: boolean
          user_id?: string | null
        }
        Update: {
          amount?: number
          created_at?: string
          email?: string | null
          error?: string | null
          id?: string
          reason?: string | null
          source?: string
          success?: boolean
          user_id?: string | null
        }
        Relationships: []
      }
      audio_clips: {
        Row: {
          audio_url: string
          created_at: string
          description: string
          download_cost: number
          duration_seconds: number | null
          id: string
          title: string
          uploader_id: string
        }
        ComputedFields: never
        Insert: {
          audio_url: string
          created_at?: string
          description?: string
          download_cost?: number
          duration_seconds?: number | null
          id?: string
          title?: string
          uploader_id: string
        }
        Update: {
          audio_url?: string
          created_at?: string
          description?: string
          download_cost?: number
          duration_seconds?: number | null
          id?: string
          title?: string
          uploader_id?: string
        }
        Relationships: []
      }
      audio_downloads: {
        Row: {
          clip_id: string
          cost: number
          created_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          clip_id: string
          cost: number
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          clip_id?: string
          cost?: number
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "audio_downloads_clip_id_fkey"
            columns: ["clip_id"]
            isOneToOne: false
            referencedRelation: "audio_clips"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_messages: {
        Row: {
          content: string
          created_at: string
          id: string
          image_url: string | null
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          image_url?: string | null
          role: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          image_url?: string | null
          role?: string
          user_id?: string
        }
        Relationships: []
      }
      chat_room_messages: {
        Row: {
          avatar_url: string | null
          content: string | null
          created_at: string
          display_name: string
          expires_at: string
          id: string
          is_admin: boolean
          is_moderator: boolean
          is_pro: boolean
          media_path: string | null
          media_type: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          content?: string | null
          created_at?: string
          display_name: string
          expires_at?: string
          id?: string
          is_admin?: boolean
          is_moderator?: boolean
          is_pro?: boolean
          media_path?: string | null
          media_type?: string | null
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          content?: string | null
          created_at?: string
          display_name?: string
          expires_at?: string
          id?: string
          is_admin?: boolean
          is_moderator?: boolean
          is_pro?: boolean
          media_path?: string | null
          media_type?: string | null
          user_id?: string
        }
        Relationships: []
      }
      credit_transactions: {
        Row: {
          amount: number
          created_at: string
          description: string | null
          id: string
          kind: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          description?: string | null
          id?: string
          kind: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          description?: string | null
          id?: string
          kind?: string
          user_id?: string
        }
        Relationships: []
      }
      credits: {
        Row: {
          balance: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          balance?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          balance?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      daily_gifts: {
        Row: {
          amount: number
          claimed_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          claimed_at?: string
          id?: string
          user_id: string
        }
        Update: {
          amount?: number
          claimed_at?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      domain_requests: {
        Row: {
          created_at: string
          credits_paid: number
          domain_name: string
          id: string
          status: string
          target_url: string
          user_id: string
          year_no: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          credits_paid: number
          domain_name: string
          id?: string
          status?: string
          target_url: string
          user_id: string
          year_no: number
        }
        Update: {
          created_at?: string
          credits_paid?: number
          domain_name?: string
          id?: string
          status?: string
          target_url?: string
          user_id?: string
          year_no?: number
        }
        Relationships: []
      }
      donations: {
        Row: {
          amount_egp: number
          created_at: string
          donor_name: string | null
          id: string
          note: string | null
          op_number: string | null
          status: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount_egp?: number
          created_at?: string
          donor_name?: string | null
          id?: string
          note?: string | null
          op_number?: string | null
          status?: string
          user_id?: string | null
        }
        Update: {
          amount_egp?: number
          created_at?: string
          donor_name?: string | null
          id?: string
          note?: string | null
          op_number?: string | null
          status?: string
          user_id?: string | null
        }
        Relationships: []
      }
      feature_passes: {
        Row: {
          created_at: string
          expires_at: string
          feature_key: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at: string
          feature_key: string
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          feature_key?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      gd_feed_likes: {
        Row: {
          created_at: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "gd_feed_likes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "gd_feed_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      gd_feed_posts: {
        Row: {
          caption: string | null
          created_at: string
          id: string
          image_url: string
          likes_count: number
          owner_id: string
        }
        ComputedFields: never
        Insert: {
          caption?: string | null
          created_at?: string
          id?: string
          image_url: string
          likes_count?: number
          owner_id: string
        }
        Update: {
          caption?: string | null
          created_at?: string
          id?: string
          image_url?: string
          likes_count?: number
          owner_id?: string
        }
        Relationships: []
      }
      gd_follows: {
        Row: {
          created_at: string
          designer_id: string
          follower_id: string
          id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          designer_id: string
          follower_id: string
          id?: string
        }
        Update: {
          created_at?: string
          designer_id?: string
          follower_id?: string
          id?: string
        }
        Relationships: []
      }
      gd_listings: {
        Row: {
          created_at: string
          description: string | null
          downloads_count: number
          file_path: string | null
          id: string
          license: string
          listing_type: string
          owner_id: string
          preview_image_url: string | null
          price_usd: number
          project_id: string | null
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          downloads_count?: number
          file_path?: string | null
          id?: string
          license?: string
          listing_type?: string
          owner_id: string
          preview_image_url?: string | null
          price_usd?: number
          project_id?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          downloads_count?: number
          file_path?: string | null
          id?: string
          license?: string
          listing_type?: string
          owner_id?: string
          preview_image_url?: string | null
          price_usd?: number
          project_id?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "gd_listings_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "gd_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      gd_projects: {
        Row: {
          canvas_json: NonNullable<Json>
          created_at: string
          height: number
          id: string
          owner_id: string
          thumbnail_url: string | null
          title: string
          updated_at: string
          width: number
        }
        ComputedFields: never
        Insert: {
          canvas_json?: NonNullable<Json>
          created_at?: string
          height?: number
          id?: string
          owner_id: string
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
          width?: number
        }
        Update: {
          canvas_json?: NonNullable<Json>
          created_at?: string
          height?: number
          id?: string
          owner_id?: string
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
          width?: number
        }
        Relationships: []
      }
      gd_purchases: {
        Row: {
          buyer_id: string
          completed_at: string | null
          copied_project_id: string | null
          created_at: string
          id: string
          listing_id: string
          payment_method: string
          price_usd: number
          seller_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          buyer_id: string
          completed_at?: string | null
          copied_project_id?: string | null
          created_at?: string
          id?: string
          listing_id: string
          payment_method?: string
          price_usd?: number
          seller_id: string
          status?: string
        }
        Update: {
          buyer_id?: string
          completed_at?: string | null
          copied_project_id?: string | null
          created_at?: string
          id?: string
          listing_id?: string
          payment_method?: string
          price_usd?: number
          seller_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "gd_purchases_copied_project_id_fkey"
            columns: ["copied_project_id"]
            isOneToOne: false
            referencedRelation: "gd_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gd_purchases_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "gd_listings"
            referencedColumns: ["id"]
          },
        ]
      }
      gd_vodafone_payments: {
        Row: {
          amount_egp: number
          approved_by: string | null
          approved_by_role: string | null
          buyer_note: string | null
          buyer_phone: string
          created_at: string
          id: string
          purchase_id: string
          resolved_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          amount_egp?: number
          approved_by?: string | null
          approved_by_role?: string | null
          buyer_note?: string | null
          buyer_phone: string
          created_at?: string
          id?: string
          purchase_id: string
          resolved_at?: string | null
          status?: string
        }
        Update: {
          amount_egp?: number
          approved_by?: string | null
          approved_by_role?: string | null
          buyer_note?: string | null
          buyer_phone?: string
          created_at?: string
          id?: string
          purchase_id?: string
          resolved_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "gd_vodafone_payments_purchase_id_fkey"
            columns: ["purchase_id"]
            isOneToOne: false
            referencedRelation: "gd_purchases"
            referencedColumns: ["id"]
          },
        ]
      }
      generation_requests: {
        Row: {
          admin_notes: string | null
          charge_reserved: boolean
          created_at: string
          credits_charged: number
          duration_seconds: number | null
          end_image_url: string | null
          id: string
          prompt: string
          provider: string | null
          provider_task_id: string | null
          result_url: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          start_image_url: string | null
          status: Database["public"]["Enums"]["gen_status"]
          type: Database["public"]["Enums"]["gen_type"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          charge_reserved?: boolean
          created_at?: string
          credits_charged?: number
          duration_seconds?: number | null
          end_image_url?: string | null
          id?: string
          prompt: string
          provider?: string | null
          provider_task_id?: string | null
          result_url?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          start_image_url?: string | null
          status?: Database["public"]["Enums"]["gen_status"]
          type: Database["public"]["Enums"]["gen_type"]
          updated_at?: string
          user_id: string
        }
        Update: {
          admin_notes?: string | null
          charge_reserved?: boolean
          created_at?: string
          credits_charged?: number
          duration_seconds?: number | null
          end_image_url?: string | null
          id?: string
          prompt?: string
          provider?: string | null
          provider_task_id?: string | null
          result_url?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          start_image_url?: string | null
          status?: Database["public"]["Enums"]["gen_status"]
          type?: Database["public"]["Enums"]["gen_type"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      lv_admin_messages: {
        Row: {
          body: string
          created_at: string
          email: string | null
          id: string
          is_read: boolean
          kind: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          email?: string | null
          id?: string
          is_read?: boolean
          kind?: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          email?: string | null
          id?: string
          is_read?: boolean
          kind?: string
          user_id?: string
        }
        Relationships: []
      }
      lv_feature_passes: {
        Row: {
          expires_at: string
          feature_key: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          expires_at: string
          feature_key: string
          user_id: string
        }
        Update: {
          expires_at?: string
          feature_key?: string
          user_id?: string
        }
        Relationships: []
      }
      lv_free_trials: {
        Row: {
          feature_key: string
          used_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          feature_key: string
          used_at?: string
          user_id: string
        }
        Update: {
          feature_key?: string
          used_at?: string
          user_id?: string
        }
        Relationships: []
      }
      lv_guess_attempts: {
        Row: {
          answer: string | null
          character_id: string
          created_at: string
          credits_awarded: number
          id: string
          is_correct: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          answer?: string | null
          character_id: string
          created_at?: string
          credits_awarded?: number
          id?: string
          is_correct?: boolean
          user_id: string
        }
        Update: {
          answer?: string | null
          character_id?: string
          created_at?: string
          credits_awarded?: number
          id?: string
          is_correct?: boolean
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lv_guess_attempts_character_id_fkey"
            columns: ["character_id"]
            isOneToOne: false
            referencedRelation: "lv_guess_characters"
            referencedColumns: ["id"]
          },
        ]
      }
      lv_guess_characters: {
        Row: {
          anime: string | null
          created_at: string
          focus_x: number
          focus_y: number
          id: string
          image_url: string
          is_active: boolean
          name: string
          reward: number
          zoom: number
        }
        ComputedFields: never
        Insert: {
          anime?: string | null
          created_at?: string
          focus_x?: number
          focus_y?: number
          id?: string
          image_url: string
          is_active?: boolean
          name: string
          reward?: number
          zoom?: number
        }
        Update: {
          anime?: string | null
          created_at?: string
          focus_x?: number
          focus_y?: number
          id?: string
          image_url?: string
          is_active?: boolean
          name?: string
          reward?: number
          zoom?: number
        }
        Relationships: []
      }
      lv_project_purchases: {
        Row: {
          buyer_email: string | null
          buyer_id: string
          created_at: string
          id: string
          project_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          buyer_email?: string | null
          buyer_id: string
          created_at?: string
          id?: string
          project_id: string
          status?: string
        }
        Update: {
          buyer_email?: string | null
          buyer_id?: string
          created_at?: string
          id?: string
          project_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "lv_project_purchases_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "lv_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      lv_projects: {
        Row: {
          author_email: string | null
          cover_url: string | null
          created_at: string
          description: string
          duration_seconds: number
          id: string
          price_usd: number
          title: string
          user_id: string
          video_url: string
          views_count: number
          wallet_phone: string
          wallet_type: string
        }
        ComputedFields: never
        Insert: {
          author_email?: string | null
          cover_url?: string | null
          created_at?: string
          description: string
          duration_seconds?: number
          id?: string
          price_usd: number
          title: string
          user_id: string
          video_url: string
          views_count?: number
          wallet_phone: string
          wallet_type: string
        }
        Update: {
          author_email?: string | null
          cover_url?: string | null
          created_at?: string
          description?: string
          duration_seconds?: number
          id?: string
          price_usd?: number
          title?: string
          user_id?: string
          video_url?: string
          views_count?: number
          wallet_phone?: string
          wallet_type?: string
        }
        Relationships: []
      }
      lv_purchase_requests: {
        Row: {
          admin_note: string | null
          amount_egp: number
          created_at: string
          credits: number
          email: string | null
          id: string
          kind: string
          method: string
          proof_path: string
          reviewed_at: string | null
          spins: number
          status: string
          transaction_number: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          amount_egp: number
          created_at?: string
          credits?: number
          email?: string | null
          id?: string
          kind: string
          method: string
          proof_path: string
          reviewed_at?: string | null
          spins?: number
          status?: string
          transaction_number: string
          user_id: string
        }
        Update: {
          admin_note?: string | null
          amount_egp?: number
          created_at?: string
          credits?: number
          email?: string | null
          id?: string
          kind?: string
          method?: string
          proof_path?: string
          reviewed_at?: string | null
          spins?: number
          status?: string
          transaction_number?: string
          user_id?: string
        }
        Relationships: []
      }
      lv_ranks: {
        Row: {
          email: string | null
          is_admin: boolean
          is_moderator: boolean
          is_pro: boolean
          pro_expires_at: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          email?: string | null
          is_admin?: boolean
          is_moderator?: boolean
          is_pro?: boolean
          pro_expires_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          email?: string | null
          is_admin?: boolean
          is_moderator?: boolean
          is_pro?: boolean
          pro_expires_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      lv_task_submissions: {
        Row: {
          created_at: string
          email: string | null
          id: string
          proof_link: string | null
          proof_path: string | null
          reviewed_at: string | null
          reward: number
          status: string
          task_id: string
          task_title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          id?: string
          proof_link?: string | null
          proof_path?: string | null
          reviewed_at?: string | null
          reward: number
          status?: string
          task_id: string
          task_title: string
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
          proof_link?: string | null
          proof_path?: string | null
          reviewed_at?: string | null
          reward?: number
          status?: string
          task_id?: string
          task_title?: string
          user_id?: string
        }
        Relationships: []
      }
      lv_transactions: {
        Row: {
          amount: number
          created_at: string
          id: string
          reason: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          reason: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          reason?: string
          user_id?: string
        }
        Relationships: []
      }
      lv_wallets: {
        Row: {
          balance: number
          created_at: string
          updated_at: string
          user_id: string
          welcome_claimed: boolean
        }
        ComputedFields: never
        Insert: {
          balance?: number
          created_at?: string
          updated_at?: string
          user_id: string
          welcome_claimed?: boolean
        }
        Update: {
          balance?: number
          created_at?: string
          updated_at?: string
          user_id?: string
          welcome_claimed?: boolean
        }
        Relationships: []
      }
      lv_wheel_extra: {
        Row: {
          spins: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          spins?: number
          user_id: string
        }
        Update: {
          spins?: number
          user_id?: string
        }
        Relationships: []
      }
      lv_wheel_spins: {
        Row: {
          amount: number
          card_status: string | null
          created_at: string
          id: string
          phone: string | null
          prize_kind: string
          used_extra: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          card_status?: string | null
          created_at?: string
          id?: string
          phone?: string | null
          prize_kind: string
          used_extra?: boolean
          user_id: string
        }
        Update: {
          amount?: number
          card_status?: string | null
          created_at?: string
          id?: string
          phone?: string | null
          prize_kind?: string
          used_extra?: boolean
          user_id?: string
        }
        Relationships: []
      }
      media_servers: {
        Row: {
          created_at: string
          embed_url: string
          id: string
          media_id: string
          quality: number
          server_no: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          embed_url: string
          id?: string
          media_id: string
          quality: number
          server_no: number
        }
        Update: {
          created_at?: string
          embed_url?: string
          id?: string
          media_id?: string
          quality?: number
          server_no?: number
        }
        Relationships: [
          {
            foreignKeyName: "media_servers_media_id_fkey"
            columns: ["media_id"]
            isOneToOne: false
            referencedRelation: "anime_media"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "media_servers_media_id_fkey"
            columns: ["media_id"]
            isOneToOne: false
            referencedRelation: "anime_media_public"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string
          created_at: string
          id: string
          is_read: boolean
          link: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          id?: string
          is_read?: boolean
          link?: string | null
          title: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          is_read?: boolean
          link?: string | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      pending_payments: {
        Row: {
          admin_notes: string | null
          amount: number
          created_at: string
          id: string
          op_number: string
          receipt_url: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["payment_status"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          amount?: number
          created_at?: string
          id?: string
          op_number: string
          receipt_url: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
          updated_at?: string
          user_id: string
        }
        Update: {
          admin_notes?: string | null
          amount?: number
          created_at?: string
          id?: string
          op_number?: string
          receipt_url?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      pro_codes: {
        Row: {
          code: string
          created_at: string
          expires_at: string
          id: string
          user_id: string
          uses_remaining: number
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          expires_at: string
          id?: string
          user_id: string
          uses_remaining?: number
        }
        Update: {
          code?: string
          created_at?: string
          expires_at?: string
          id?: string
          user_id?: string
          uses_remaining?: number
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          credits: number
          display_name: string | null
          earnings_usd: number
          id: string
          is_pro: boolean
          pro_expires_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          credits?: number
          display_name?: string | null
          earnings_usd?: number
          id: string
          is_pro?: boolean
          pro_expires_at?: string | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          credits?: number
          display_name?: string | null
          earnings_usd?: number
          id?: string
          is_pro?: boolean
          pro_expires_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      project_purchases: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          buyer_id: string
          created_at: string
          id: string
          price_usd: number
          project_id: string
          seller_id: string
          status: Database["public"]["Enums"]["purchase_status"]
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          buyer_id: string
          created_at?: string
          id?: string
          price_usd: number
          project_id: string
          seller_id: string
          status?: Database["public"]["Enums"]["purchase_status"]
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          buyer_id?: string
          created_at?: string
          id?: string
          price_usd?: number
          project_id?: string
          seller_id?: string
          status?: Database["public"]["Enums"]["purchase_status"]
        }
        Relationships: [
          {
            foreignKeyName: "project_purchases_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "shorts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_purchases_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "shorts_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_purchases_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "shorts_public_index"
            referencedColumns: ["id"]
          },
        ]
      }
      shorts: {
        Row: {
          comments_count: number
          created_at: string
          description: string
          duration_seconds: number | null
          id: string
          kind: string
          likes_count: number
          price_usd: number
          published_at: string | null
          scheduled_publish_at: string
          status: Database["public"]["Enums"]["short_status"]
          thumbnail_path: string | null
          title: string
          updated_at: string
          user_id: string
          video_path: string
          views_count: number
          vodafone_phone: string
        }
        ComputedFields: never
        Insert: {
          comments_count?: number
          created_at?: string
          description?: string
          duration_seconds?: number | null
          id?: string
          kind?: string
          likes_count?: number
          price_usd?: number
          published_at?: string | null
          scheduled_publish_at?: string
          status?: Database["public"]["Enums"]["short_status"]
          thumbnail_path?: string | null
          title?: string
          updated_at?: string
          user_id: string
          video_path: string
          views_count?: number
          vodafone_phone?: string
        }
        Update: {
          comments_count?: number
          created_at?: string
          description?: string
          duration_seconds?: number | null
          id?: string
          kind?: string
          likes_count?: number
          price_usd?: number
          published_at?: string | null
          scheduled_publish_at?: string
          status?: Database["public"]["Enums"]["short_status"]
          thumbnail_path?: string | null
          title?: string
          updated_at?: string
          user_id?: string
          video_path?: string
          views_count?: number
          vodafone_phone?: string
        }
        Relationships: []
      }
      shorts_comments: {
        Row: {
          body: string
          created_at: string
          id: string
          short_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          short_id: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          short_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shorts_comments_short_id_fkey"
            columns: ["short_id"]
            isOneToOne: false
            referencedRelation: "shorts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shorts_comments_short_id_fkey"
            columns: ["short_id"]
            isOneToOne: false
            referencedRelation: "shorts_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shorts_comments_short_id_fkey"
            columns: ["short_id"]
            isOneToOne: false
            referencedRelation: "shorts_public_index"
            referencedColumns: ["id"]
          },
        ]
      }
      shorts_likes: {
        Row: {
          created_at: string
          short_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          short_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          short_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shorts_likes_short_id_fkey"
            columns: ["short_id"]
            isOneToOne: false
            referencedRelation: "shorts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shorts_likes_short_id_fkey"
            columns: ["short_id"]
            isOneToOne: false
            referencedRelation: "shorts_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shorts_likes_short_id_fkey"
            columns: ["short_id"]
            isOneToOne: false
            referencedRelation: "shorts_public_index"
            referencedColumns: ["id"]
          },
        ]
      }
      shorts_views: {
        Row: {
          created_at: string
          short_id: string
          viewer_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          short_id: string
          viewer_id: string
        }
        Update: {
          created_at?: string
          short_id?: string
          viewer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shorts_views_short_id_fkey"
            columns: ["short_id"]
            isOneToOne: false
            referencedRelation: "shorts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shorts_views_short_id_fkey"
            columns: ["short_id"]
            isOneToOne: false
            referencedRelation: "shorts_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shorts_views_short_id_fkey"
            columns: ["short_id"]
            isOneToOne: false
            referencedRelation: "shorts_public_index"
            referencedColumns: ["id"]
          },
        ]
      }
      site_locks: {
        Row: {
          is_locked: boolean
          locked_at: string | null
          locked_by: string | null
          message: string | null
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          is_locked?: boolean
          locked_at?: string | null
          locked_by?: string | null
          message?: string | null
          slug: string
          updated_at?: string
        }
        Update: {
          is_locked?: boolean
          locked_at?: string | null
          locked_by?: string | null
          message?: string | null
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      staff_applications: {
        Row: {
          age: number | null
          created_at: string
          full_name: string
          id: string
          info: string
          kind: string
          phone: string | null
          requested_credits: number | null
          skills: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          age?: number | null
          created_at?: string
          full_name: string
          id?: string
          info: string
          kind: string
          phone?: string | null
          requested_credits?: number | null
          skills?: string | null
          status?: string
          user_id: string
        }
        Update: {
          age?: number | null
          created_at?: string
          full_name?: string
          id?: string
          info?: string
          kind?: string
          phone?: string | null
          requested_credits?: number | null
          skills?: string | null
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      task_submissions: {
        Row: {
          admin_note: string | null
          created_at: string
          credits_awarded: number
          id: string
          proof_link: string | null
          proof_path: string | null
          status: string
          task_id: string
          task_title: string
          updated_at: string
          user_email: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          created_at?: string
          credits_awarded?: number
          id?: string
          proof_link?: string | null
          proof_path?: string | null
          status?: string
          task_id: string
          task_title: string
          updated_at?: string
          user_email?: string | null
          user_id: string
        }
        Update: {
          admin_note?: string | null
          created_at?: string
          credits_awarded?: number
          id?: string
          proof_link?: string | null
          proof_path?: string | null
          status?: string
          task_id?: string
          task_title?: string
          updated_at?: string
          user_email?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_models: {
        Row: {
          created_at: string
          id: string
          images: string[]
          model_url: string | null
          name: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          images?: string[]
          model_url?: string | null
          name: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          images?: string[]
          model_url?: string | null
          name?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      watermark_jobs: {
        Row: {
          cost: number
          created_at: string
          duration_seconds: number | null
          id: string
          processed_url: string
          source_url: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cost?: number
          created_at?: string
          duration_seconds?: number | null
          id?: string
          processed_url: string
          source_url: string
          user_id: string
        }
        Update: {
          cost?: number
          created_at?: string
          duration_seconds?: number | null
          id?: string
          processed_url?: string
          source_url?: string
          user_id?: string
        }
        Relationships: []
      }
      wc_matches: {
        Row: {
          created_at: string
          created_by: string | null
          finished_at: string | null
          id: string
          match_time: string | null
          result_a: number | null
          result_b: number | null
          reward_credits: number
          status: string
          team_a: string
          team_b: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          finished_at?: string | null
          id?: string
          match_time?: string | null
          result_a?: number | null
          result_b?: number | null
          reward_credits?: number
          status?: string
          team_a: string
          team_b: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          finished_at?: string | null
          id?: string
          match_time?: string | null
          result_a?: number | null
          result_b?: number | null
          reward_credits?: number
          status?: string
          team_a?: string
          team_b?: string
        }
        Relationships: []
      }
      wc_predictions: {
        Row: {
          awarded: boolean
          created_at: string
          guess_a: number
          guess_b: number
          id: string
          match_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          awarded?: boolean
          created_at?: string
          guess_a: number
          guess_b: number
          id?: string
          match_id: string
          user_id: string
        }
        Update: {
          awarded?: boolean
          created_at?: string
          guess_a?: number
          guess_b?: number
          id?: string
          match_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wc_predictions_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "wc_matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wc_predictions_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "wc_matches_public"
            referencedColumns: ["id"]
          },
        ]
      }
      wc_pvp_matches: {
        Row: {
          created_at: string
          finished_at: string | null
          id: string
          players: NonNullable<Json>
          room_id: string
          score_a: number
          score_b: number
          winner_team: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          finished_at?: string | null
          id?: string
          players?: NonNullable<Json>
          room_id: string
          score_a?: number
          score_b?: number
          winner_team?: string | null
        }
        Update: {
          created_at?: string
          finished_at?: string | null
          id?: string
          players?: NonNullable<Json>
          room_id?: string
          score_a?: number
          score_b?: number
          winner_team?: string | null
        }
        Relationships: []
      }
      wheel_claims: {
        Row: {
          created_at: string
          id: string
          phone: string
          spin_id: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          phone: string
          spin_id: string
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          phone?: string
          spin_id?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wheel_claims_spin_id_fkey"
            columns: ["spin_id"]
            isOneToOne: false
            referencedRelation: "wheel_spins"
            referencedColumns: ["id"]
          },
        ]
      }
      wheel_extra_spins: {
        Row: {
          created_at: string
          spins: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          spins?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          spins?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      wheel_purchases: {
        Row: {
          amount_egp: number
          created_at: string
          id: string
          op_number: string
          receipt_path: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          spins: number
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount_egp?: number
          created_at?: string
          id?: string
          op_number: string
          receipt_path?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          spins?: number
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount_egp?: number
          created_at?: string
          id?: string
          op_number?: string
          receipt_path?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          spins?: number
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      wheel_spins: {
        Row: {
          amount: number
          created_at: string
          id: string
          prize_kind: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          created_at?: string
          id?: string
          prize_kind: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          prize_kind?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      anime_media_public: {
        Row: {
          author_is_moderator: boolean | null
          author_is_pro: boolean | null
          author_name: string | null
          description: string | null
          duration_seconds: number | null
          id: string | null
          kind: Database["public"]["Enums"]["anime_media_kind"] | null
          price_credits: number | null
          purchases_count: number | null
          thumbnail_path: string | null
          title: string | null
        }
        ComputedFields: never
        Insert: {
          author_is_moderator?: boolean | null
          author_is_pro?: boolean | null
          author_name?: string | null
          description?: string | null
          duration_seconds?: number | null
          id?: string | null
          kind?: Database["public"]["Enums"]["anime_media_kind"] | null
          price_credits?: number | null
          purchases_count?: number | null
          thumbnail_path?: string | null
          title?: string | null
        }
        Update: {
          author_is_moderator?: boolean | null
          author_is_pro?: boolean | null
          author_name?: string | null
          description?: string | null
          duration_seconds?: number | null
          id?: string | null
          kind?: Database["public"]["Enums"]["anime_media_kind"] | null
          price_credits?: number | null
          purchases_count?: number | null
          thumbnail_path?: string | null
          title?: string | null
        }
        Relationships: []
      }
      shorts_public: {
        Row: {
          comments_count: number | null
          created_at: string | null
          description: string | null
          duration_seconds: number | null
          id: string | null
          likes_count: number | null
          price_usd: number | null
          published_at: string | null
          status: Database["public"]["Enums"]["short_status"] | null
          thumbnail_path: string | null
          title: string | null
          user_id: string | null
          views_count: number | null
        }
        ComputedFields: never
        Insert: {
          comments_count?: number | null
          created_at?: string | null
          description?: string | null
          duration_seconds?: number | null
          id?: string | null
          likes_count?: number | null
          price_usd?: number | null
          published_at?: string | null
          status?: Database["public"]["Enums"]["short_status"] | null
          thumbnail_path?: string | null
          title?: string | null
          user_id?: string | null
          views_count?: number | null
        }
        Update: {
          comments_count?: number | null
          created_at?: string | null
          description?: string | null
          duration_seconds?: number | null
          id?: string | null
          likes_count?: number | null
          price_usd?: number | null
          published_at?: string | null
          status?: Database["public"]["Enums"]["short_status"] | null
          thumbnail_path?: string | null
          title?: string | null
          user_id?: string | null
          views_count?: number | null
        }
        Relationships: []
      }
      shorts_public_index: {
        Row: {
          id: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string | null
        }
        Update: {
          id?: string | null
        }
        Relationships: []
      }
      wc_matches_public: {
        Row: {
          created_at: string | null
          finished_at: string | null
          id: string | null
          match_time: string | null
          result_a: number | null
          result_b: number | null
          reward_credits: number | null
          status: string | null
          team_a: string | null
          team_b: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          finished_at?: string | null
          id?: string | null
          match_time?: string | null
          result_a?: number | null
          result_b?: number | null
          reward_credits?: number | null
          status?: string | null
          team_a?: string | null
          team_b?: string | null
        }
        Update: {
          created_at?: string | null
          finished_at?: string | null
          id?: string | null
          match_time?: string | null
          result_a?: number | null
          result_b?: number | null
          reward_credits?: number | null
          status?: string | null
          team_a?: string | null
          team_b?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      admin_grant_credits:
        | {
            Args: { _amount: number; _email: string; _note?: string }
            Returns: Json
          }
        | {
            Args: { _amount: number; _note?: string; _target_user: string }
            Returns: undefined
          }
      admin_set_wc_result: {
        Args: { _match_id: string; _result_a: number; _result_b: number }
        Returns: number
      }
      api_deduct_credits: {
        Args: {
          _amount: number
          _email: string
          _reason?: string
          _source: string
        }
        Returns: Json
      }
      api_deduct_credits_by_user: {
        Args: {
          _amount: number
          _reason?: string
          _source: string
          _user_id: string
        }
        Returns: Json
      }
      approve_purchase: { Args: { _purchase_id: string }; Returns: undefined }
      approve_wheel_purchase: {
        Args: { _approve?: boolean; _id: string }
        Returns: undefined
      }
      can_access_anime_media_servers: {
        Args: { _media_id: string }
        Returns: boolean
      }
      can_view_project_video: {
        Args: { _project_id: string; _user_id: string }
        Returns: boolean
      }
      claim_daily_gift: { Args: Record<PropertyKey, never>; Returns: number }
      convert_cash_card: { Args: { _spin_id: string }; Returns: number }
      create_free_short: {
        Args: {
          _description: string
          _duration_seconds: number
          _thumbnail_path: string
          _title: string
          _video_path: string
        }
        Returns: string
      }
      create_project: {
        Args: {
          _description: string
          _duration_seconds: number
          _price_usd: number
          _thumbnail_path: string
          _title: string
          _video_path: string
          _vodafone_phone: string
        }
        Returns: string
      }
      demote_moderator: { Args: { _email: string }; Returns: string }
      finalize_novita_video: {
        Args: {
          _admin_notes: string
          _provider_task_id: string
          _request_id: string
          _status: string
          _uid: string
        }
        Returns: undefined
      }
      gd_copy_template_to_buyer: {
        Args: { p_purchase_id: string }
        Returns: string
      }
      gd_publish_listing: {
        Args: {
          p_description: string
          p_file_path: string
          p_license: string
          p_listing_type: string
          p_owner_id: string
          p_preview_image_url: string
          p_price_usd: number
          p_project_id: string
          p_publish_cost_credits: number
          p_title: string
        }
        Returns: string
      }
      generate_pro_code: { Args: Record<PropertyKey, never>; Returns: string }
      get_anime_media_video_path: {
        Args: { _media_id: string }
        Returns: string
      }
      get_project_video_path: { Args: { _project_id: string }; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      lv_adjust: {
        Args: { _amount: number; _reason: string; _uid: string }
        Returns: number
      }
      lv_card_action: {
        Args: { _action: string; _phone: string; _spin: string; _uid: string }
        Returns: Json
      }
      lv_claim_welcome: { Args: { _uid: string }; Returns: Json }
      lv_ensure_wallet: {
        Args: { _initial: number; _uid: string }
        Returns: number
      }
      lv_free_trial: { Args: { _key: string; _uid: string }; Returns: Json }
      lv_review_purchase: {
        Args: { _approve: boolean; _id: string; _note: string }
        Returns: Json
      }
      lv_review_task: {
        Args: { _approve: boolean; _id: string }
        Returns: Json
      }
      lv_spin: { Args: { _uid: string }; Returns: Json }
      lv_submit_guess: {
        Args: { _answer: string; _character_id: string; _uid: string }
        Returns: Json
      }
      lv_unlock: {
        Args: { _hours: number; _key: string; _uid: string }
        Returns: Json
      }
      post_bot_greeting: { Args: Record<PropertyKey, never>; Returns: boolean }
      promote_scheduled_shorts: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      promote_to_moderator: { Args: { _email: string }; Returns: string }
      purchase_anime_media: { Args: { _media_id: string }; Returns: string }
      purchase_audio_download: { Args: { _clip_id: string }; Returns: string }
      purge_expired_chat: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      request_domain: {
        Args: { _domain: string; _url: string; _year: number }
        Returns: Json
      }
      request_purchase: { Args: { _project_id: string }; Returns: string }
      reserve_novita_video: {
        Args: {
          _duration: number
          _end_image: string
          _prompt: string
          _start_image: string
          _uid: string
        }
        Returns: string
      }
      spend_chat_credits: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      spend_watermark_credits: {
        Args: {
          _duration_seconds: number
          _processed_url: string
          _source_url: string
        }
        Returns: string
      }
      spin_wheel: { Args: Record<PropertyKey, never>; Returns: Json }
      submit_goku_voice_request: {
        Args: { _prompt: string; _uid: string }
        Returns: string
      }
      submit_novita_video: {
        Args: {
          _admin_notes: string
          _duration: number
          _end_image: string
          _prompt: string
          _provider_task_id: string
          _start_image: string
          _status: string
        }
        Returns: string
      }
      unlock_feature: { Args: { _key: string }; Returns: Json }
      wc_finish_match: {
        Args: {
          _players: Json
          _room_id: string
          _score_a: number
          _score_b: number
          _winner_team: string
          _winners: string[]
        }
        Returns: undefined
      }
      wc_pay_entry: { Args: { _room_id: string }; Returns: undefined }
      wc_refund_entry: { Args: { _room_id: string }; Returns: undefined }
    }
    Enums: {
      anime_media_kind: "anime_video" | "anime_movie"
      app_role: "admin" | "moderator" | "pro" | "user"
      gen_status:
        | "pending"
        | "in_review"
        | "completed"
        | "rejected"
        | "processing"
        | "failed"
      gen_type: "video" | "goku_voice"
      payment_status: "pending" | "approved" | "rejected"
      purchase_status: "pending" | "approved" | "rejected"
      short_status: "processing" | "test_queue" | "published" | "expired"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      anime_media_kind: ["anime_video", "anime_movie"],
      app_role: ["admin", "moderator", "pro", "user"],
      gen_status: [
        "pending",
        "in_review",
        "completed",
        "rejected",
        "processing",
        "failed",
      ],
      gen_type: ["video", "goku_voice"],
      payment_status: ["pending", "approved", "rejected"],
      purchase_status: ["pending", "approved", "rejected"],
      short_status: ["processing", "test_queue", "published", "expired"],
    },
  },
} as const
