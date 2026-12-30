// AVOID UPDATING THIS FILE DIRECTLY. It is automatically generated.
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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      admin_referral_test_runs: {
        Row: {
          admin_user_id: string
          created_at: string
          execution_id: string | null
          id: string
          internal_notification_status: string | null
          is_test_data: boolean | null
          mode: string
          payload: Json | null
          points_reward: number | null
          push_delivery_status: string | null
          push_reports: Json | null
          referred_id: string | null
          referrer_id: string | null
          result_summary: string | null
          target_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          admin_user_id: string
          created_at?: string
          execution_id?: string | null
          id?: string
          internal_notification_status?: string | null
          is_test_data?: boolean | null
          mode: string
          payload?: Json | null
          points_reward?: number | null
          push_delivery_status?: string | null
          push_reports?: Json | null
          referred_id?: string | null
          referrer_id?: string | null
          result_summary?: string | null
          target_user_id?: string | null
        }
        Update: {
          admin_user_id?: string
          created_at?: string
          execution_id?: string | null
          id?: string
          internal_notification_status?: string | null
          is_test_data?: boolean | null
          mode?: string
          payload?: Json | null
          points_reward?: number | null
          push_delivery_status?: string | null
          push_reports?: Json | null
          referred_id?: string | null
          referrer_id?: string | null
          result_summary?: string | null
          target_user_id?: string | null
        }
        Relationships: []
      }
      admin_users: {
        Row: {
          created_at: string
          granted_by: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          granted_by?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          granted_by?: string | null
          user_id?: string
        }
        Relationships: []
      }
      analytics_events: {
        Row: {
          created_at: string
          event_name: string
          id: string
          metadata: NonNullable<Json>
          session_id: string | null
          target_id: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_name: string
          id?: string
          metadata?: NonNullable<Json>
          session_id?: string | null
          target_id?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          event_name?: string
          id?: string
          metadata?: NonNullable<Json>
          session_id?: string | null
          target_id?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      app_configs: {
        Row: {
          description: string | null
          key: string
          updated_at: string
          value_int: number | null
          value_text: string | null
        }
        ComputedFields: never
        Insert: {
          description?: string | null
          key: string
          updated_at?: string
          value_int?: number | null
          value_text?: string | null
        }
        Update: {
          description?: string | null
          key?: string
          updated_at?: string
          value_int?: number | null
          value_text?: string | null
        }
        Relationships: []
      }
      arena_broadcasts: {
        Row: {
          access_type: string | null
          broadcaster: string | null
          championship: string | null
          channel: string | null
          created_at: string
          created_by: string | null
          event_date: string | null
          event_name: string | null
          event_time: string | null
          id: string
          is_active: boolean
          platform: string | null
          source_note: string | null
          sport: string
          status: string
          stream_url: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          access_type?: string | null
          broadcaster?: string | null
          championship?: string | null
          channel?: string | null
          created_at?: string
          created_by?: string | null
          event_date?: string | null
          event_name?: string | null
          event_time?: string | null
          id?: string
          is_active?: boolean
          platform?: string | null
          source_note?: string | null
          sport: string
          status?: string
          stream_url?: string | null
          updated_at?: string
        }
        Update: {
          access_type?: string | null
          broadcaster?: string | null
          championship?: string | null
          channel?: string | null
          created_at?: string
          created_by?: string | null
          event_date?: string | null
          event_name?: string | null
          event_time?: string | null
          id?: string
          is_active?: boolean
          platform?: string | null
          source_note?: string | null
          sport?: string
          status?: string
          stream_url?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      arena_categories: {
        Row: {
          applies_to_area: string | null
          classification_source: string
          created_at: string
          description: string | null
          dimension: string
          id: string
          is_active: boolean
          label: string
          sort_order: number
          sport_slug: string | null
          updated_at: string
          value: string
        }
        ComputedFields: never
        Insert: {
          applies_to_area?: string | null
          classification_source?: string
          created_at?: string
          description?: string | null
          dimension: string
          id?: string
          is_active?: boolean
          label: string
          sort_order?: number
          sport_slug?: string | null
          updated_at?: string
          value: string
        }
        Update: {
          applies_to_area?: string | null
          classification_source?: string
          created_at?: string
          description?: string | null
          dimension?: string
          id?: string
          is_active?: boolean
          label?: string
          sort_order?: number
          sport_slug?: string | null
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      arena_competitions: {
        Row: {
          age_group: string | null
          category: string | null
          city: string | null
          claim_status: string
          claimed_by: string | null
          country: string
          created_at: string
          created_by: string | null
          description: string | null
          disclosure_channel: string | null
          discovery_source: string | null
          division: string | null
          end_date: string | null
          evidences: NonNullable<Json>
          gender: string | null
          id: string
          last_checked_at: string | null
          level: string | null
          name: string
          name_normalized: string
          official_url: string | null
          organizer: string | null
          public_page_url: string | null
          region: string | null
          regulation_url: string | null
          season: string | null
          situation: string
          source_name: string | null
          source_url: string | null
          sport: string
          start_date: string | null
          state: string
          updated_at: string
          validation_state: string
          validation_status: string
          verified: boolean
        }
        ComputedFields: never
        Insert: {
          age_group?: string | null
          category?: string | null
          city?: string | null
          claim_status?: string
          claimed_by?: string | null
          country?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          disclosure_channel?: string | null
          discovery_source?: string | null
          division?: string | null
          end_date?: string | null
          evidences?: NonNullable<Json>
          gender?: string | null
          id?: string
          last_checked_at?: string | null
          level?: string | null
          name: string
          name_normalized: string
          official_url?: string | null
          organizer?: string | null
          public_page_url?: string | null
          region?: string | null
          regulation_url?: string | null
          season?: string | null
          situation?: string
          source_name?: string | null
          source_url?: string | null
          sport?: string
          start_date?: string | null
          state?: string
          updated_at?: string
          validation_state?: string
          validation_status?: string
          verified?: boolean
        }
        Update: {
          age_group?: string | null
          category?: string | null
          city?: string | null
          claim_status?: string
          claimed_by?: string | null
          country?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          disclosure_channel?: string | null
          discovery_source?: string | null
          division?: string | null
          end_date?: string | null
          evidences?: NonNullable<Json>
          gender?: string | null
          id?: string
          last_checked_at?: string | null
          level?: string | null
          name?: string
          name_normalized?: string
          official_url?: string | null
          organizer?: string | null
          public_page_url?: string | null
          region?: string | null
          regulation_url?: string | null
          season?: string | null
          situation?: string
          source_name?: string | null
          source_url?: string | null
          sport?: string
          start_date?: string | null
          state?: string
          updated_at?: string
          validation_state?: string
          validation_status?: string
          verified?: boolean
        }
        Relationships: []
      }
      arena_sport_images: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          slug: string
          source_note: string
          sport: string
          status: string
          storage_path: string
          updated_at: string
          uploaded_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          slug: string
          source_note?: string
          sport: string
          status?: string
          storage_path: string
          updated_at?: string
          uploaded_at?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          slug?: string
          source_note?: string
          sport?: string
          status?: string
          storage_path?: string
          updated_at?: string
          uploaded_at?: string | null
        }
        Relationships: []
      }
      arena_sports: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          name: string
          slug: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          slug: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          slug?: string
          sort_order?: number
        }
        Relationships: []
      }
      athlete_stats: {
        Row: {
          created_at: string
          draws: number | null
          id: string
          info_status: string
          losses: number | null
          matches: number | null
          mvp: number | null
          notes: string | null
          season: string
          season_normalized: string | null
          sport: string
          updated_at: string
          user_id: string
          wins: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          draws?: number | null
          id?: string
          info_status?: string
          losses?: number | null
          matches?: number | null
          mvp?: number | null
          notes?: string | null
          season: string
          season_normalized?: string | null
          sport: string
          updated_at?: string
          user_id: string
          wins?: number | null
        }
        Update: {
          created_at?: string
          draws?: number | null
          id?: string
          info_status?: string
          losses?: number | null
          matches?: number | null
          mvp?: number | null
          notes?: string | null
          season?: string
          season_normalized?: string | null
          sport?: string
          updated_at?: string
          user_id?: string
          wins?: number | null
        }
        Relationships: []
      }
      birthday_art_library: {
        Row: {
          approved_by: string | null
          created_at: string
          file_path: string | null
          format: string | null
          height: number | null
          id: string
          modality_key: string
          notes: string | null
          origin: string
          size_bytes: number | null
          status: string
          updated_at: string
          version: number
          width: number | null
        }
        ComputedFields: never
        Insert: {
          approved_by?: string | null
          created_at?: string
          file_path?: string | null
          format?: string | null
          height?: number | null
          id?: string
          modality_key: string
          notes?: string | null
          origin?: string
          size_bytes?: number | null
          status?: string
          updated_at?: string
          version?: number
          width?: number | null
        }
        Update: {
          approved_by?: string | null
          created_at?: string
          file_path?: string | null
          format?: string | null
          height?: number | null
          id?: string
          modality_key?: string
          notes?: string | null
          origin?: string
          size_bytes?: number | null
          status?: string
          updated_at?: string
          version?: number
          width?: number | null
        }
        Relationships: []
      }
      birthday_art_requests: {
        Row: {
          cost_cents: number | null
          created_at: string
          error: string | null
          id: string
          modality_key: string
          prompt_used: string | null
          requested_by: string | null
          retries: number
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cost_cents?: number | null
          created_at?: string
          error?: string | null
          id?: string
          modality_key: string
          prompt_used?: string | null
          requested_by?: string | null
          retries?: number
          status?: string
          updated_at?: string
        }
        Update: {
          cost_cents?: number | null
          created_at?: string
          error?: string | null
          id?: string
          modality_key?: string
          prompt_used?: string | null
          requested_by?: string | null
          retries?: number
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      conversations: {
        Row: {
          created_at: string
          id: string
          last_message_at: string
          last_message_text: string | null
          participant1_id: string
          participant2_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          last_message_at?: string
          last_message_text?: string | null
          participant1_id: string
          participant2_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          last_message_at?: string
          last_message_text?: string | null
          participant1_id?: string
          participant2_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      direct_messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          file_name: string | null
          id: string
          media_url: string | null
          message_type: string
          metadata: Json | null
          read_at: string | null
          sender_id: string
          story_id: string | null
        }
        ComputedFields: never
        Insert: {
          content?: string
          conversation_id: string
          created_at?: string
          file_name?: string | null
          id?: string
          media_url?: string | null
          message_type?: string
          metadata?: Json | null
          read_at?: string | null
          sender_id: string
          story_id?: string | null
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          file_name?: string | null
          id?: string
          media_url?: string | null
          message_type?: string
          metadata?: Json | null
          read_at?: string | null
          sender_id?: string
          story_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "direct_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "direct_messages_story_id_fkey"
            columns: ["story_id"]
            isOneToOne: false
            referencedRelation: "stories"
            referencedColumns: ["id"]
          },
        ]
      }
      email_campaign_recipients: {
        Row: {
          campaign_id: string
          created_at: string
          error_message: string | null
          id: string
          recipient_email: string
          recipient_id: string
          recipient_name: string | null
          sent_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          created_at?: string
          error_message?: string | null
          id?: string
          recipient_email: string
          recipient_id: string
          recipient_name?: string | null
          sent_at?: string | null
          status?: string
        }
        Update: {
          campaign_id?: string
          created_at?: string
          error_message?: string | null
          id?: string
          recipient_email?: string
          recipient_id?: string
          recipient_name?: string | null
          sent_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_campaign_recipients_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "email_campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      email_campaigns: {
        Row: {
          body_html: string
          body_text: string
          created_at: string
          error_message: string | null
          failed_count: number
          id: string
          metadata: NonNullable<Json>
          sender_id: string
          sent_count: number
          status: string
          subject: string
          target_audience: string
          target_event_id: string | null
          target_user_id: string | null
          title: string
          total_recipients: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body_html?: string
          body_text?: string
          created_at?: string
          error_message?: string | null
          failed_count?: number
          id?: string
          metadata?: NonNullable<Json>
          sender_id: string
          sent_count?: number
          status?: string
          subject: string
          target_audience: string
          target_event_id?: string | null
          target_user_id?: string | null
          title: string
          total_recipients?: number
          updated_at?: string
        }
        Update: {
          body_html?: string
          body_text?: string
          created_at?: string
          error_message?: string | null
          failed_count?: number
          id?: string
          metadata?: NonNullable<Json>
          sender_id?: string
          sent_count?: number
          status?: string
          subject?: string
          target_audience?: string
          target_event_id?: string | null
          target_user_id?: string | null
          title?: string
          total_recipients?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_campaigns_target_event_id_fkey"
            columns: ["target_event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      event_evaluations: {
        Row: {
          athlete_id: string
          club_id: string
          created_at: string
          event_id: string
          id: string
          improvements: string | null
          internal_notes: string | null
          rating: number | null
          strengths: string | null
          updated_at: string
          visible_to_athlete: boolean
        }
        ComputedFields: never
        Insert: {
          athlete_id: string
          club_id: string
          created_at?: string
          event_id: string
          id?: string
          improvements?: string | null
          internal_notes?: string | null
          rating?: number | null
          strengths?: string | null
          updated_at?: string
          visible_to_athlete?: boolean
        }
        Update: {
          athlete_id?: string
          club_id?: string
          created_at?: string
          event_id?: string
          id?: string
          improvements?: string | null
          internal_notes?: string | null
          rating?: number | null
          strengths?: string | null
          updated_at?: string
          visible_to_athlete?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "event_evaluations_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      event_registrations: {
        Row: {
          athlete_status: string | null
          attendance: string | null
          created_at: string
          event_id: string
          id: string
          notes: string | null
          status: string
          status_updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          athlete_status?: string | null
          attendance?: string | null
          created_at?: string
          event_id: string
          id?: string
          notes?: string | null
          status?: string
          status_updated_at?: string | null
          user_id: string
        }
        Update: {
          athlete_status?: string | null
          attendance?: string | null
          created_at?: string
          event_id?: string
          id?: string
          notes?: string | null
          status?: string
          status_updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_registrations_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          address: string | null
          banner_url: string | null
          category: string
          city: string
          created_at: string
          creator_id: string
          description: string
          event_date: string
          event_time: string
          id: string
          instructions: string | null
          location_name: string
          max_participants: number | null
          price: number
          registration_deadline: string | null
          requirements: string | null
          sport: string
          state: string
          status: string
          title: string
          type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          banner_url?: string | null
          category?: string
          city: string
          created_at?: string
          creator_id: string
          description?: string
          event_date: string
          event_time?: string
          id?: string
          instructions?: string | null
          location_name: string
          max_participants?: number | null
          price?: number
          registration_deadline?: string | null
          requirements?: string | null
          sport: string
          state: string
          status?: string
          title: string
          type?: string
          updated_at?: string
        }
        Update: {
          address?: string | null
          banner_url?: string | null
          category?: string
          city?: string
          created_at?: string
          creator_id?: string
          description?: string
          event_date?: string
          event_time?: string
          id?: string
          instructions?: string | null
          location_name?: string
          max_participants?: number | null
          price?: number
          registration_deadline?: string | null
          requirements?: string | null
          sport?: string
          state?: string
          status?: string
          title?: string
          type?: string
          updated_at?: string
        }
        Relationships: []
      }
      flyer_ai_requests: {
        Row: {
          created_at: string
          id: string
          kind: string
          prompt_length: number | null
          rejected_reason: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind: string
          prompt_length?: number | null
          rejected_reason?: string | null
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          prompt_length?: number | null
          rejected_reason?: string | null
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      food_moderation_log: {
        Row: {
          action: string
          admin_id: string
          content_id: string
          content_type: string
          created_at: string
          id: string
          justification: string
          report_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          admin_id: string
          content_id: string
          content_type: string
          created_at?: string
          id?: string
          justification: string
          report_id?: string | null
        }
        Update: {
          action?: string
          admin_id?: string
          content_id?: string
          content_type?: string
          created_at?: string
          id?: string
          justification?: string
          report_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "food_moderation_log_admin_id_fkey"
            columns: ["admin_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "food_moderation_log_admin_id_fkey"
            columns: ["admin_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "food_moderation_log_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "food_reports"
            referencedColumns: ["id"]
          },
        ]
      }
      food_post_comments: {
        Row: {
          content: string
          created_at: string
          id: string
          is_deleted: boolean
          parent_id: string | null
          post_id: string
          status: Database["public"]["Enums"]["food_moderation_status"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          is_deleted?: boolean
          parent_id?: string | null
          post_id: string
          status?: Database["public"]["Enums"]["food_moderation_status"]
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          is_deleted?: boolean
          parent_id?: string | null
          post_id?: string
          status?: Database["public"]["Enums"]["food_moderation_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "food_post_comments_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "food_post_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "food_post_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "food_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "food_post_comments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "food_post_comments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      food_post_favorites: {
        Row: {
          created_at: string
          id: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "food_post_favorites_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "food_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "food_post_favorites_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "food_post_favorites_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      food_post_reactions: {
        Row: {
          created_at: string
          id: string
          post_id: string
          reaction_type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          post_id: string
          reaction_type: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          post_id?: string
          reaction_type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "food_post_reactions_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "food_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "food_post_reactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "food_post_reactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      food_posts: {
        Row: {
          author_id: string
          category: string | null
          content: string
          content_type: Database["public"]["Enums"]["food_content_type"]
          created_at: string
          id: string
          is_deleted: boolean
          media_urls: string[]
          source_type: string | null
          source_url: string | null
          sport: string | null
          status: Database["public"]["Enums"]["food_moderation_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          category?: string | null
          content?: string
          content_type?: Database["public"]["Enums"]["food_content_type"]
          created_at?: string
          id?: string
          is_deleted?: boolean
          media_urls?: string[]
          source_type?: string | null
          source_url?: string | null
          sport?: string | null
          status?: Database["public"]["Enums"]["food_moderation_status"]
          updated_at?: string
        }
        Update: {
          author_id?: string
          category?: string | null
          content?: string
          content_type?: Database["public"]["Enums"]["food_content_type"]
          created_at?: string
          id?: string
          is_deleted?: boolean
          media_urls?: string[]
          source_type?: string | null
          source_url?: string | null
          sport?: string | null
          status?: Database["public"]["Enums"]["food_moderation_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "food_posts_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "food_posts_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      food_reports: {
        Row: {
          content_id: string
          content_type: string
          created_at: string
          description: string | null
          id: string
          reason: string
          reporter_id: string
          resolved_at: string | null
          resolved_by: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          content_id: string
          content_type: string
          created_at?: string
          description?: string | null
          id?: string
          reason: string
          reporter_id: string
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
        }
        Update: {
          content_id?: string
          content_type?: string
          created_at?: string
          description?: string | null
          id?: string
          reason?: string
          reporter_id?: string
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "food_reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "food_reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "food_reports_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "food_reports_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      goplay_wallets: {
        Row: {
          created_at: string
          promo_balance_cents: number
          purchased_balance_cents: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          promo_balance_cents?: number
          purchased_balance_cents?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          promo_balance_cents?: number
          purchased_balance_cents?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      live_join_requests: {
        Row: {
          created_at: string
          id: string
          live_stream_id: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["live_join_request_status"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          live_stream_id: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["live_join_request_status"]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          live_stream_id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["live_join_request_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "live_join_requests_live_stream_id_fkey"
            columns: ["live_stream_id"]
            isOneToOne: false
            referencedRelation: "live_streams"
            referencedColumns: ["id"]
          },
        ]
      }
      live_participants: {
        Row: {
          created_at: string
          id: string
          invited_at: string
          invited_by: string
          joined_at: string | null
          left_at: string | null
          live_stream_id: string
          role: string
          status: Database["public"]["Enums"]["live_participant_status"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          invited_at?: string
          invited_by: string
          joined_at?: string | null
          left_at?: string | null
          live_stream_id: string
          role?: string
          status?: Database["public"]["Enums"]["live_participant_status"]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          invited_at?: string
          invited_by?: string
          joined_at?: string | null
          left_at?: string | null
          live_stream_id?: string
          role?: string
          status?: Database["public"]["Enums"]["live_participant_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "live_participants_live_stream_id_fkey"
            columns: ["live_stream_id"]
            isOneToOne: false
            referencedRelation: "live_streams"
            referencedColumns: ["id"]
          },
        ]
      }
      live_streams: {
        Row: {
          cloudflare_video_id: string | null
          created_at: string
          description: string | null
          ended_at: string | null
          event_id: string | null
          id: string
          organizer_id: string
          playback_url: string | null
          rtmps_url: string | null
          sport: string | null
          started_at: string | null
          status: Database["public"]["Enums"]["live_stream_status"]
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cloudflare_video_id?: string | null
          created_at?: string
          description?: string | null
          ended_at?: string | null
          event_id?: string | null
          id?: string
          organizer_id: string
          playback_url?: string | null
          rtmps_url?: string | null
          sport?: string | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["live_stream_status"]
          title: string
          updated_at?: string
        }
        Update: {
          cloudflare_video_id?: string | null
          created_at?: string
          description?: string | null
          ended_at?: string | null
          event_id?: string | null
          id?: string
          organizer_id?: string
          playback_url?: string | null
          rtmps_url?: string | null
          sport?: string | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["live_stream_status"]
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "live_streams_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      news_articles: {
        Row: {
          age_category: string
          area: string
          author: string
          broadcaster: string | null
          canonical_url: string | null
          category: string
          city: string | null
          competition: string | null
          content: string
          content_type: string | null
          country: string | null
          created_at: string
          dedupe_hash: string | null
          division: string | null
          editorial_hub: string
          event_date: string | null
          event_time: string | null
          food_categories: string[]
          food_editorial_type: string | null
          food_relevance: string | null
          food_sports: string[]
          gender: string
          id: string
          image_url: string | null
          is_featured: boolean
          is_regional: boolean
          level: string
          published_at: string | null
          raw_guid: string | null
          region: string | null
          regional_scope: string | null
          source_id: string | null
          source_name: string
          source_url: string | null
          sport: string
          state: string | null
          status: string
          summary: string
          team_name: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          age_category?: string
          area?: string
          author?: string
          broadcaster?: string | null
          canonical_url?: string | null
          category: string
          city?: string | null
          competition?: string | null
          content?: string
          content_type?: string | null
          country?: string | null
          created_at?: string
          dedupe_hash?: string | null
          division?: string | null
          editorial_hub?: string
          event_date?: string | null
          event_time?: string | null
          food_categories?: string[]
          food_editorial_type?: string | null
          food_relevance?: string | null
          food_sports?: string[]
          gender?: string
          id?: string
          image_url?: string | null
          is_featured?: boolean
          is_regional?: boolean
          level?: string
          published_at?: string | null
          raw_guid?: string | null
          region?: string | null
          regional_scope?: string | null
          source_id?: string | null
          source_name: string
          source_url?: string | null
          sport: string
          state?: string | null
          status?: string
          summary?: string
          team_name?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          age_category?: string
          area?: string
          author?: string
          broadcaster?: string | null
          canonical_url?: string | null
          category?: string
          city?: string | null
          competition?: string | null
          content?: string
          content_type?: string | null
          country?: string | null
          created_at?: string
          dedupe_hash?: string | null
          division?: string | null
          editorial_hub?: string
          event_date?: string | null
          event_time?: string | null
          food_categories?: string[]
          food_editorial_type?: string | null
          food_relevance?: string | null
          food_sports?: string[]
          gender?: string
          id?: string
          image_url?: string | null
          is_featured?: boolean
          is_regional?: boolean
          level?: string
          published_at?: string | null
          raw_guid?: string | null
          region?: string | null
          regional_scope?: string | null
          source_id?: string | null
          source_name?: string
          source_url?: string | null
          sport?: string
          state?: string | null
          status?: string
          summary?: string
          team_name?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "news_articles_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "news_sources"
            referencedColumns: ["id"]
          },
        ]
      }
      news_ingestion_runs: {
        Row: {
          completed_at: string | null
          created_at: string
          duration_ms: number | null
          errors_summary: NonNullable<Json>
          failed_sources: number
          id: string
          items_collected: number
          items_drafted: number
          items_duplicated: number
          items_published: number
          started_at: string
          status: string
          successful_sources: number
          total_sources: number
          triggered_by: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          duration_ms?: number | null
          errors_summary?: NonNullable<Json>
          failed_sources?: number
          id?: string
          items_collected?: number
          items_drafted?: number
          items_duplicated?: number
          items_published?: number
          started_at?: string
          status?: string
          successful_sources?: number
          total_sources?: number
          triggered_by?: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          duration_ms?: number | null
          errors_summary?: NonNullable<Json>
          failed_sources?: number
          id?: string
          items_collected?: number
          items_drafted?: number
          items_duplicated?: number
          items_published?: number
          started_at?: string
          status?: string
          successful_sources?: number
          total_sources?: number
          triggered_by?: string
        }
        Relationships: []
      }
      news_source_runs: {
        Row: {
          created_at: string
          error: string | null
          feed_url: string | null
          fetched_at: string
          id: string
          items_found: number
          items_ignored_duplicates: number
          items_imported: number
          items_published: number
          retry_attempts: number
          run_id: string | null
          source_id: string | null
          source_name: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error?: string | null
          feed_url?: string | null
          fetched_at?: string
          id?: string
          items_found?: number
          items_ignored_duplicates?: number
          items_imported?: number
          items_published?: number
          retry_attempts?: number
          run_id?: string | null
          source_id?: string | null
          source_name: string
          status?: string
        }
        Update: {
          created_at?: string
          error?: string | null
          feed_url?: string | null
          fetched_at?: string
          id?: string
          items_found?: number
          items_ignored_duplicates?: number
          items_imported?: number
          items_published?: number
          retry_attempts?: number
          run_id?: string | null
          source_id?: string | null
          source_name?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "news_source_runs_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "news_ingestion_runs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "news_source_runs_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "news_sources"
            referencedColumns: ["id"]
          },
        ]
      }
      news_sources: {
        Row: {
          approval_status: string
          auto_publish: boolean
          collection_method: string
          consecutive_errors: number
          coverage_city: string | null
          coverage_region: string | null
          coverage_state: string | null
          created_at: string
          feed_url: string | null
          id: string
          is_active: boolean
          last_error: string | null
          last_fetched_at: string | null
          last_status: string | null
          max_age_days: number
          name: string
          source_type: string
          sport_categories: string[] | null
          update_frequency_hours: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          approval_status?: string
          auto_publish?: boolean
          collection_method?: string
          consecutive_errors?: number
          coverage_city?: string | null
          coverage_region?: string | null
          coverage_state?: string | null
          created_at?: string
          feed_url?: string | null
          id?: string
          is_active?: boolean
          last_error?: string | null
          last_fetched_at?: string | null
          last_status?: string | null
          max_age_days?: number
          name: string
          source_type?: string
          sport_categories?: string[] | null
          update_frequency_hours?: number
          updated_at?: string
        }
        Update: {
          approval_status?: string
          auto_publish?: boolean
          collection_method?: string
          consecutive_errors?: number
          coverage_city?: string | null
          coverage_region?: string | null
          coverage_state?: string | null
          created_at?: string
          feed_url?: string | null
          id?: string
          is_active?: boolean
          last_error?: string | null
          last_fetched_at?: string | null
          last_status?: string | null
          max_age_days?: number
          name?: string
          source_type?: string
          sport_categories?: string[] | null
          update_frequency_hours?: number
          updated_at?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          actor_id: string | null
          created_at: string
          id: string
          link: string | null
          message: string
          read: boolean
          reason: string | null
          source_id: string | null
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          created_at?: string
          id?: string
          link?: string | null
          message: string
          read?: boolean
          reason?: string | null
          source_id?: string | null
          title: string
          type: string
          user_id: string
        }
        Update: {
          actor_id?: string | null
          created_at?: string
          id?: string
          link?: string | null
          message?: string
          read?: boolean
          reason?: string | null
          source_id?: string | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      opportunity_application_history: {
        Row: {
          application_id: string
          created_at: string
          decided_by: string | null
          id: string
          new_status: Database["public"]["Enums"]["application_status"]
          previous_status:
            | Database["public"]["Enums"]["application_status"]
            | null
          reason: string | null
        }
        ComputedFields: never
        Insert: {
          application_id: string
          created_at?: string
          decided_by?: string | null
          id?: string
          new_status: Database["public"]["Enums"]["application_status"]
          previous_status?:
            | Database["public"]["Enums"]["application_status"]
            | null
          reason?: string | null
        }
        Update: {
          application_id?: string
          created_at?: string
          decided_by?: string | null
          id?: string
          new_status?: Database["public"]["Enums"]["application_status"]
          previous_status?:
            | Database["public"]["Enums"]["application_status"]
            | null
          reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "opportunity_application_history_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "opportunity_applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunity_application_history_decided_by_fkey"
            columns: ["decided_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunity_application_history_decided_by_fkey"
            columns: ["decided_by"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      opportunity_applications: {
        Row: {
          applicant_id: string
          contact_email: string | null
          contact_phone: string | null
          created_at: string
          document_urls: string[] | null
          guardian_consent: boolean
          guardian_contact: string | null
          guardian_name: string | null
          id: string
          message: string | null
          minor: boolean
          opportunity_id: string
          passport_share_consent: boolean
          passport_share_consent_at: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["application_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          applicant_id: string
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          document_urls?: string[] | null
          guardian_consent?: boolean
          guardian_contact?: string | null
          guardian_name?: string | null
          id?: string
          message?: string | null
          minor?: boolean
          opportunity_id: string
          passport_share_consent?: boolean
          passport_share_consent_at?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["application_status"]
          updated_at?: string
        }
        Update: {
          applicant_id?: string
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          document_urls?: string[] | null
          guardian_consent?: boolean
          guardian_contact?: string | null
          guardian_name?: string | null
          id?: string
          message?: string | null
          minor?: boolean
          opportunity_id?: string
          passport_share_consent?: boolean
          passport_share_consent_at?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["application_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "opportunity_applications_applicant_id_fkey"
            columns: ["applicant_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunity_applications_applicant_id_fkey"
            columns: ["applicant_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunity_applications_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "sport_opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunity_applications_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunity_applications_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      opportunity_decision_history: {
        Row: {
          action: Database["public"]["Enums"]["opportunity_action"]
          actor_id: string | null
          admin_id: string | null
          created_at: string
          id: string
          justification: string | null
          new_status: Database["public"]["Enums"]["opportunity_status"] | null
          opportunity_id: string
          previous_status:
            | Database["public"]["Enums"]["opportunity_status"]
            | null
        }
        ComputedFields: never
        Insert: {
          action: Database["public"]["Enums"]["opportunity_action"]
          actor_id?: string | null
          admin_id?: string | null
          created_at?: string
          id?: string
          justification?: string | null
          new_status?: Database["public"]["Enums"]["opportunity_status"] | null
          opportunity_id: string
          previous_status?:
            | Database["public"]["Enums"]["opportunity_status"]
            | null
        }
        Update: {
          action?: Database["public"]["Enums"]["opportunity_action"]
          actor_id?: string | null
          admin_id?: string | null
          created_at?: string
          id?: string
          justification?: string | null
          new_status?: Database["public"]["Enums"]["opportunity_status"] | null
          opportunity_id?: string
          previous_status?:
            | Database["public"]["Enums"]["opportunity_status"]
            | null
        }
        Relationships: [
          {
            foreignKeyName: "opportunity_decision_history_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunity_decision_history_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunity_decision_history_admin_id_fkey"
            columns: ["admin_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunity_decision_history_admin_id_fkey"
            columns: ["admin_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunity_decision_history_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "sport_opportunities"
            referencedColumns: ["id"]
          },
        ]
      }
      organizer_profiles: {
        Row: {
          city: string | null
          country: string
          created_at: string
          description: string | null
          id: string
          institutional_contact: string | null
          logo_url: string | null
          organization_name: string | null
          organizer_name: string
          profile_id: string
          rejection_reason: string | null
          social_links: NonNullable<Json>
          sports: string[]
          state: string | null
          suspension_reason: string | null
          updated_at: string
          validated_at: string | null
          validated_by: string | null
          validation_state: Database["public"]["Enums"]["organizer_validation_state"]
          website_url: string | null
        }
        ComputedFields: never
        Insert: {
          city?: string | null
          country?: string
          created_at?: string
          description?: string | null
          id?: string
          institutional_contact?: string | null
          logo_url?: string | null
          organization_name?: string | null
          organizer_name: string
          profile_id: string
          rejection_reason?: string | null
          social_links?: NonNullable<Json>
          sports?: string[]
          state?: string | null
          suspension_reason?: string | null
          updated_at?: string
          validated_at?: string | null
          validated_by?: string | null
          validation_state?: Database["public"]["Enums"]["organizer_validation_state"]
          website_url?: string | null
        }
        Update: {
          city?: string | null
          country?: string
          created_at?: string
          description?: string | null
          id?: string
          institutional_contact?: string | null
          logo_url?: string | null
          organization_name?: string | null
          organizer_name?: string
          profile_id?: string
          rejection_reason?: string | null
          social_links?: NonNullable<Json>
          sports?: string[]
          state?: string | null
          suspension_reason?: string | null
          updated_at?: string
          validated_at?: string | null
          validated_by?: string | null
          validation_state?: Database["public"]["Enums"]["organizer_validation_state"]
          website_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "organizer_profiles_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organizer_profiles_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      organizer_validation_history: {
        Row: {
          action: string
          created_at: string
          id: string
          justification: string | null
          new_state: string
          organizer_id: string
          performed_by: string
          previous_state: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          id?: string
          justification?: string | null
          new_state: string
          organizer_id: string
          performed_by: string
          previous_state?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          id?: string
          justification?: string | null
          new_state?: string
          organizer_id?: string
          performed_by?: string
          previous_state?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "organizer_validation_history_organizer_id_fkey"
            columns: ["organizer_id"]
            isOneToOne: false
            referencedRelation: "organizer_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      passport_certifications: {
        Row: {
          created_at: string
          credential_id: string | null
          date: string
          expiry: string | null
          id: string
          issuer: string
          name: string
          updated_at: string
          user_id: string
          verified: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          credential_id?: string | null
          date: string
          expiry?: string | null
          id?: string
          issuer: string
          name: string
          updated_at?: string
          user_id: string
          verified?: boolean
        }
        Update: {
          created_at?: string
          credential_id?: string | null
          date?: string
          expiry?: string | null
          id?: string
          issuer?: string
          name?: string
          updated_at?: string
          user_id?: string
          verified?: boolean
        }
        Relationships: []
      }
      passport_competitions: {
        Row: {
          created_at: string
          date: string
          id: string
          location: string | null
          name: string
          organizer: string | null
          result: string | null
          role: string
          updated_at: string
          user_id: string
          verified: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date: string
          id?: string
          location?: string | null
          name: string
          organizer?: string | null
          result?: string | null
          role?: string
          updated_at?: string
          user_id: string
          verified?: boolean
        }
        Update: {
          created_at?: string
          date?: string
          id?: string
          location?: string | null
          name?: string
          organizer?: string | null
          result?: string | null
          role?: string
          updated_at?: string
          user_id?: string
          verified?: boolean
        }
        Relationships: []
      }
      passport_goals: {
        Row: {
          category: string
          created_at: string
          id: string
          status: string
          target_date: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          id?: string
          status?: string
          target_date: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          status?: string
          target_date?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      point_transactions: {
        Row: {
          amount: number
          created_at: string
          id: string
          reason: string
          source_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          reason: string
          source_id: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          reason?: string
          source_id?: string
          user_id?: string
        }
        Relationships: []
      }
      post_comments: {
        Row: {
          content: string
          created_at: string
          id: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          post_id: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      post_likes: {
        Row: {
          created_at: string
          id: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_likes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      posts: {
        Row: {
          audio_url: string | null
          content: string
          created_at: string
          id: string
          media_urls: string[] | null
          mentions: Json | null
          music_link: Json | null
          post_type: string
          updated_at: string
          user_id: string
          video_url: string | null
        }
        ComputedFields: never
        Insert: {
          audio_url?: string | null
          content?: string
          created_at?: string
          id?: string
          media_urls?: string[] | null
          mentions?: Json | null
          music_link?: Json | null
          post_type?: string
          updated_at?: string
          user_id: string
          video_url?: string | null
        }
        Update: {
          audio_url?: string | null
          content?: string
          created_at?: string
          id?: string
          media_urls?: string[] | null
          mentions?: Json | null
          music_link?: Json | null
          post_type?: string
          updated_at?: string
          user_id?: string
          video_url?: string | null
        }
        Relationships: []
      }
      profile_private_info: {
        Row: {
          contact_info: string | null
          created_at: string
          id: string
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          contact_info?: string | null
          created_at?: string
          id: string
          phone?: string | null
          updated_at?: string
        }
        Update: {
          contact_info?: string | null
          created_at?: string
          id?: string
          phone?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_private_info_id_fkey"
            columns: ["id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profile_private_info_id_fkey"
            columns: ["id"]
            isOneToOne: true
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_unlocks: {
        Row: {
          accessor_id: string
          athlete_id: string
          created_at: string
          id: string
          mode: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accessor_id: string
          athlete_id: string
          created_at?: string
          id?: string
          mode?: string
          status?: string
          updated_at?: string
        }
        Update: {
          accessor_id?: string
          athlete_id?: string
          created_at?: string
          id?: string
          mode?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          account_type: Database["public"]["Enums"]["account_type_enum"]
          avatar_url: string | null
          bio: string | null
          birth_date: string | null
          categories: string | null
          certifications: string | null
          city: string | null
          club_name: string | null
          contact_info: string | null
          cover_position_x: number | null
          cover_position_y: number | null
          cover_type: string | null
          cover_url: string | null
          cover_zoom: number | null
          created_at: string
          email_unsubscribed: boolean
          email_unsubscribed_at: string | null
          experience: string | null
          full_name: string | null
          id: string
          institutional_description: string | null
          is_admin: boolean
          is_demo: boolean
          phone: string | null
          position: string | null
          previous_clubs: string | null
          pro_info_enabled: boolean
          referral_code: string | null
          search_normalized: string | null
          specialties: string | null
          sport: string | null
          sports_goals: string | null
          state: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_type?: Database["public"]["Enums"]["account_type_enum"]
          avatar_url?: string | null
          bio?: string | null
          birth_date?: string | null
          categories?: string | null
          certifications?: string | null
          city?: string | null
          club_name?: string | null
          contact_info?: string | null
          cover_position_x?: number | null
          cover_position_y?: number | null
          cover_type?: string | null
          cover_url?: string | null
          cover_zoom?: number | null
          created_at?: string
          email_unsubscribed?: boolean
          email_unsubscribed_at?: string | null
          experience?: string | null
          full_name?: string | null
          id: string
          institutional_description?: string | null
          is_admin?: boolean
          is_demo?: boolean
          phone?: string | null
          position?: string | null
          previous_clubs?: string | null
          pro_info_enabled?: boolean
          referral_code?: string | null
          search_normalized?: never
          specialties?: string | null
          sport?: string | null
          sports_goals?: string | null
          state?: string | null
          updated_at?: string
        }
        Update: {
          account_type?: Database["public"]["Enums"]["account_type_enum"]
          avatar_url?: string | null
          bio?: string | null
          birth_date?: string | null
          categories?: string | null
          certifications?: string | null
          city?: string | null
          club_name?: string | null
          contact_info?: string | null
          cover_position_x?: number | null
          cover_position_y?: number | null
          cover_type?: string | null
          cover_url?: string | null
          cover_zoom?: number | null
          created_at?: string
          email_unsubscribed?: boolean
          email_unsubscribed_at?: string | null
          experience?: string | null
          full_name?: string | null
          id?: string
          institutional_description?: string | null
          is_admin?: boolean
          is_demo?: boolean
          phone?: string | null
          position?: string | null
          previous_clubs?: string | null
          pro_info_enabled?: boolean
          referral_code?: string | null
          search_normalized?: never
          specialties?: string | null
          sport?: string | null
          sports_goals?: string | null
          state?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          p256dh: string
          updated_at: string
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          p256dh: string
          updated_at?: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          p256dh?: string
          updated_at?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      referrals: {
        Row: {
          code: string
          created_at: string
          id: string
          points_awarded: number
          referred_id: string
          referrer_id: string
          registered_at: string
          status: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          id?: string
          points_awarded?: number
          referred_id: string
          referrer_id: string
          registered_at?: string
          status?: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          points_awarded?: number
          referred_id?: string
          referrer_id?: string
          registered_at?: string
          status?: string
        }
        Relationships: []
      }
      reports: {
        Row: {
          content_id: string | null
          content_type: string
          created_at: string
          description: string | null
          id: string
          reason: string
          reported_user_id: string | null
          reporter_id: string
          resolved_at: string | null
          resolved_by: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          content_id?: string | null
          content_type: string
          created_at?: string
          description?: string | null
          id?: string
          reason: string
          reported_user_id?: string | null
          reporter_id: string
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
        }
        Update: {
          content_id?: string | null
          content_type?: string
          created_at?: string
          description?: string | null
          id?: string
          reason?: string
          reported_user_id?: string | null
          reporter_id?: string
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
        }
        Relationships: []
      }
      reward_order_history: {
        Row: {
          changed_by: string | null
          created_at: string
          id: string
          new_status: string
          note: string | null
          order_id: string
          previous_status: string | null
        }
        ComputedFields: never
        Insert: {
          changed_by?: string | null
          created_at?: string
          id?: string
          new_status: string
          note?: string | null
          order_id: string
          previous_status?: string | null
        }
        Update: {
          changed_by?: string | null
          created_at?: string
          id?: string
          new_status?: string
          note?: string | null
          order_id?: string
          previous_status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reward_order_history_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "reward_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      reward_orders: {
        Row: {
          admin_notes: string | null
          created_at: string
          delivery_notes: string | null
          id: string
          idempotency_key: string | null
          order_number: string
          point_transaction_id: string | null
          points_cost: number
          refund_transaction_id: string | null
          reward_category: string
          reward_id: string
          reward_image_url: string
          reward_name: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          created_at?: string
          delivery_notes?: string | null
          id?: string
          idempotency_key?: string | null
          order_number: string
          point_transaction_id?: string | null
          points_cost: number
          refund_transaction_id?: string | null
          reward_category: string
          reward_id: string
          reward_image_url?: string
          reward_name: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          admin_notes?: string | null
          created_at?: string
          delivery_notes?: string | null
          id?: string
          idempotency_key?: string | null
          order_number?: string
          point_transaction_id?: string | null
          points_cost?: number
          refund_transaction_id?: string | null
          reward_category?: string
          reward_id?: string
          reward_image_url?: string
          reward_name?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reward_orders_point_transaction_id_fkey"
            columns: ["point_transaction_id"]
            isOneToOne: false
            referencedRelation: "point_transactions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reward_orders_refund_transaction_id_fkey"
            columns: ["refund_transaction_id"]
            isOneToOne: false
            referencedRelation: "point_transactions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reward_orders_reward_id_fkey"
            columns: ["reward_id"]
            isOneToOne: false
            referencedRelation: "rewards"
            referencedColumns: ["id"]
          },
        ]
      }
      rewards: {
        Row: {
          category: string
          created_at: string
          description: string
          expires_at: string | null
          id: string
          image_url: string
          is_active: boolean
          name: string
          points_cost: number
          rules: string
          stock: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          description?: string
          expires_at?: string | null
          id?: string
          image_url?: string
          is_active?: boolean
          name: string
          points_cost: number
          rules?: string
          stock?: number
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string
          expires_at?: string | null
          id?: string
          image_url?: string
          is_active?: boolean
          name?: string
          points_cost?: number
          rules?: string
          stock?: number
          updated_at?: string
        }
        Relationships: []
      }
      sport_alert_preferences: {
        Row: {
          alerts_enabled: boolean
          categories: string[]
          city: string | null
          created_at: string
          frequency: string
          opportunity_types: string[]
          radius_km: number | null
          sports: string[]
          state: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          alerts_enabled?: boolean
          categories?: string[]
          city?: string | null
          created_at?: string
          frequency?: string
          opportunity_types?: string[]
          radius_km?: number | null
          sports?: string[]
          state?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          alerts_enabled?: boolean
          categories?: string[]
          city?: string | null
          created_at?: string
          frequency?: string
          opportunity_types?: string[]
          radius_km?: number | null
          sports?: string[]
          state?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      sport_athlete_seekings: {
        Row: {
          additional_info: string | null
          availability_games: string | null
          availability_trainings: string | null
          category: string | null
          city: string | null
          created_at: string
          experience: string | null
          gender: string | null
          id: string
          level: string | null
          owner_id: string
          passport_linked: boolean
          position_other: string | null
          position_sought: string
          preferred_team_types: string[]
          region_radius_km: number | null
          sport: string
          state: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          additional_info?: string | null
          availability_games?: string | null
          availability_trainings?: string | null
          category?: string | null
          city?: string | null
          created_at?: string
          experience?: string | null
          gender?: string | null
          id?: string
          level?: string | null
          owner_id: string
          passport_linked?: boolean
          position_other?: string | null
          position_sought: string
          preferred_team_types?: string[]
          region_radius_km?: number | null
          sport: string
          state?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          additional_info?: string | null
          availability_games?: string | null
          availability_trainings?: string | null
          category?: string | null
          city?: string | null
          created_at?: string
          experience?: string | null
          gender?: string | null
          id?: string
          level?: string | null
          owner_id?: string
          passport_linked?: boolean
          position_other?: string | null
          position_sought?: string
          preferred_team_types?: string[]
          region_radius_km?: number | null
          sport?: string
          state?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      sport_interests: {
        Row: {
          athlete_seeking_id: string
          created_at: string
          direction: string
          from_user: string
          id: string
          message: string | null
          responded_at: string | null
          status: string
          team_seeking_id: string
          to_user: string
        }
        ComputedFields: never
        Insert: {
          athlete_seeking_id: string
          created_at?: string
          direction: string
          from_user: string
          id?: string
          message?: string | null
          responded_at?: string | null
          status?: string
          team_seeking_id: string
          to_user: string
        }
        Update: {
          athlete_seeking_id?: string
          created_at?: string
          direction?: string
          from_user?: string
          id?: string
          message?: string | null
          responded_at?: string | null
          status?: string
          team_seeking_id?: string
          to_user?: string
        }
        Relationships: [
          {
            foreignKeyName: "sport_interests_athlete_seeking_id_fkey"
            columns: ["athlete_seeking_id"]
            isOneToOne: false
            referencedRelation: "sport_athlete_seekings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sport_interests_team_seeking_id_fkey"
            columns: ["team_seeking_id"]
            isOneToOne: false
            referencedRelation: "sport_team_seekings"
            referencedColumns: ["id"]
          },
        ]
      }
      sport_listing_reports: {
        Row: {
          created_at: string
          details: string | null
          entity_id: string
          entity_type: string
          id: string
          reason: string
          reporter_id: string
          resolution_note: string | null
          resolved_at: string | null
          resolved_by: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          details?: string | null
          entity_id: string
          entity_type: string
          id?: string
          reason: string
          reporter_id: string
          resolution_note?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          details?: string | null
          entity_id?: string
          entity_type?: string
          id?: string
          reason?: string
          reporter_id?: string
          resolution_note?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
        }
        Relationships: []
      }
      sport_opportunities: {
        Row: {
          age_max: number | null
          age_min: number | null
          application_deadline: string | null
          application_instructions: string | null
          application_url: string | null
          category: string | null
          city: string | null
          correction_requested: string | null
          country: string | null
          created_at: string
          description: string
          document_urls: string[] | null
          expires_at: string | null
          gender: string | null
          id: string
          image_urls: string[] | null
          legitimacy_evidence: string
          level: Database["public"]["Enums"]["opportunity_level"]
          opportunity_type: Database["public"]["Enums"]["opportunity_type"]
          opportunity_type_other: string | null
          organization_name: string
          organizer_profile_id: string | null
          requirements: string | null
          review_justification: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          source: string | null
          sport: string
          state: string | null
          status: Database["public"]["Enums"]["opportunity_status"]
          submitted_by: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          age_max?: number | null
          age_min?: number | null
          application_deadline?: string | null
          application_instructions?: string | null
          application_url?: string | null
          category?: string | null
          city?: string | null
          correction_requested?: string | null
          country?: string | null
          created_at?: string
          description: string
          document_urls?: string[] | null
          expires_at?: string | null
          gender?: string | null
          id?: string
          image_urls?: string[] | null
          legitimacy_evidence: string
          level?: Database["public"]["Enums"]["opportunity_level"]
          opportunity_type?: Database["public"]["Enums"]["opportunity_type"]
          opportunity_type_other?: string | null
          organization_name: string
          organizer_profile_id?: string | null
          requirements?: string | null
          review_justification?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          source?: string | null
          sport: string
          state?: string | null
          status?: Database["public"]["Enums"]["opportunity_status"]
          submitted_by: string
          title: string
          updated_at?: string
        }
        Update: {
          age_max?: number | null
          age_min?: number | null
          application_deadline?: string | null
          application_instructions?: string | null
          application_url?: string | null
          category?: string | null
          city?: string | null
          correction_requested?: string | null
          country?: string | null
          created_at?: string
          description?: string
          document_urls?: string[] | null
          expires_at?: string | null
          gender?: string | null
          id?: string
          image_urls?: string[] | null
          legitimacy_evidence?: string
          level?: Database["public"]["Enums"]["opportunity_level"]
          opportunity_type?: Database["public"]["Enums"]["opportunity_type"]
          opportunity_type_other?: string | null
          organization_name?: string
          organizer_profile_id?: string | null
          requirements?: string | null
          review_justification?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          source?: string | null
          sport?: string
          state?: string | null
          status?: Database["public"]["Enums"]["opportunity_status"]
          submitted_by?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sport_opportunities_organizer_profile_id_fkey"
            columns: ["organizer_profile_id"]
            isOneToOne: false
            referencedRelation: "organizer_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sport_opportunities_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sport_opportunities_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sport_opportunities_submitted_by_fkey"
            columns: ["submitted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sport_opportunities_submitted_by_fkey"
            columns: ["submitted_by"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      sport_opportunity_favorites: {
        Row: {
          created_at: string
          id: string
          opportunity_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          opportunity_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          opportunity_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sport_opportunity_favorites_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "sport_opportunities"
            referencedColumns: ["id"]
          },
        ]
      }
      sport_positions: {
        Row: {
          created_at: string
          created_by: string | null
          id: number
          is_custom: boolean
          modality: string
          position: string
          position_label: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: never
          is_custom?: boolean
          modality: string
          position: string
          position_label: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: never
          is_custom?: boolean
          modality?: string
          position?: string
          position_label?: string
        }
        Relationships: []
      }
      sport_seeking_history: {
        Row: {
          action: string
          created_at: string
          entity_id: string
          entity_type: string
          id: string
          justification: string | null
          new_state: string | null
          performed_by: string | null
          previous_state: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          entity_id: string
          entity_type: string
          id?: string
          justification?: string | null
          new_state?: string | null
          performed_by?: string | null
          previous_state?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          entity_id?: string
          entity_type?: string
          id?: string
          justification?: string | null
          new_state?: string | null
          performed_by?: string | null
          previous_state?: string | null
        }
        Relationships: []
      }
      sport_team_seekings: {
        Row: {
          accepts_beginners: boolean
          additional_info: string | null
          age_max: number | null
          age_min: number | null
          category: string | null
          city: string | null
          compensation_type: string
          correction_requested: string | null
          country: string
          created_at: string
          experience_required: string | null
          expires_at: string | null
          game_availability: string | null
          gender: string | null
          id: string
          legitimacy_evidence: string
          level: string | null
          owner_id: string
          position_other: string | null
          position_sought: string
          quantity: number
          responsible_name: string
          responsible_role: string | null
          review_justification: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          sport: string
          state: string | null
          status: string
          team_name: string
          team_type: string
          technical_requirements: string | null
          training_days: string | null
          training_location: string | null
          training_time: string | null
          updated_at: string
          verification_state: string
        }
        ComputedFields: never
        Insert: {
          accepts_beginners?: boolean
          additional_info?: string | null
          age_max?: number | null
          age_min?: number | null
          category?: string | null
          city?: string | null
          compensation_type?: string
          correction_requested?: string | null
          country?: string
          created_at?: string
          experience_required?: string | null
          expires_at?: string | null
          game_availability?: string | null
          gender?: string | null
          id?: string
          legitimacy_evidence: string
          level?: string | null
          owner_id: string
          position_other?: string | null
          position_sought: string
          quantity?: number
          responsible_name: string
          responsible_role?: string | null
          review_justification?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          sport: string
          state?: string | null
          status?: string
          team_name: string
          team_type?: string
          technical_requirements?: string | null
          training_days?: string | null
          training_location?: string | null
          training_time?: string | null
          updated_at?: string
          verification_state?: string
        }
        Update: {
          accepts_beginners?: boolean
          additional_info?: string | null
          age_max?: number | null
          age_min?: number | null
          category?: string | null
          city?: string | null
          compensation_type?: string
          correction_requested?: string | null
          country?: string
          created_at?: string
          experience_required?: string | null
          expires_at?: string | null
          game_availability?: string | null
          gender?: string | null
          id?: string
          legitimacy_evidence?: string
          level?: string | null
          owner_id?: string
          position_other?: string | null
          position_sought?: string
          quantity?: number
          responsible_name?: string
          responsible_role?: string | null
          review_justification?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          sport?: string
          state?: string | null
          status?: string
          team_name?: string
          team_type?: string
          technical_requirements?: string | null
          training_days?: string | null
          training_location?: string | null
          training_time?: string | null
          updated_at?: string
          verification_state?: string
        }
        Relationships: []
      }
      store_cart_items: {
        Row: {
          created_at: string
          id: string
          product_id: string
          quantity: number
          updated_at: string
          user_id: string
          variant_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          product_id: string
          quantity?: number
          updated_at?: string
          user_id: string
          variant_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          product_id?: string
          quantity?: number
          updated_at?: string
          user_id?: string
          variant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "store_cart_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "store_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_cart_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "store_product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      store_categories: {
        Row: {
          created_at: string
          is_active: boolean
          label: string
          slug: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          is_active?: boolean
          label: string
          slug: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          is_active?: boolean
          label?: string
          slug?: string
          sort_order?: number
        }
        Relationships: []
      }
      store_favorites: {
        Row: {
          created_at: string
          id: string
          product_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          product_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          product_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_favorites_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "store_products"
            referencedColumns: ["id"]
          },
        ]
      }
      store_order_events: {
        Row: {
          changed_by: string | null
          created_at: string
          id: string
          new_status: string
          note: string
          order_id: string
          previous_status: string | null
        }
        ComputedFields: never
        Insert: {
          changed_by?: string | null
          created_at?: string
          id?: string
          new_status: string
          note?: string
          order_id: string
          previous_status?: string | null
        }
        Update: {
          changed_by?: string | null
          created_at?: string
          id?: string
          new_status?: string
          note?: string
          order_id?: string
          previous_status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "store_order_events_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "store_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      store_order_idempotency: {
        Row: {
          created_at: string
          idempotency_key: string
          order_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          idempotency_key: string
          order_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          idempotency_key?: string
          order_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_order_idempotency_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "store_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      store_orders: {
        Row: {
          checkout_group_id: string | null
          created_at: string
          external_paid_at: string | null
          external_payment_id: string | null
          external_payment_method: string | null
          external_payment_preference_id: string | null
          external_payment_ref: string | null
          external_payment_status: string
          id: string
          idempotency_key: string | null
          order_number: string
          paid_with_external_cents: number
          paid_with_goplay_card_cents: number
          paid_with_my_points: number
          points_to_cents_rate: number
          product_category: string
          product_id: string
          product_image: string
          product_name: string
          quantity: number
          status: string
          total_cents: number
          unit_price_cents: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          checkout_group_id?: string | null
          created_at?: string
          external_paid_at?: string | null
          external_payment_id?: string | null
          external_payment_method?: string | null
          external_payment_preference_id?: string | null
          external_payment_ref?: string | null
          external_payment_status?: string
          id?: string
          idempotency_key?: string | null
          order_number: string
          paid_with_external_cents?: number
          paid_with_goplay_card_cents?: number
          paid_with_my_points?: number
          points_to_cents_rate?: number
          product_category: string
          product_id: string
          product_image?: string
          product_name: string
          quantity?: number
          status?: string
          total_cents: number
          unit_price_cents: number
          updated_at?: string
          user_id: string
        }
        Update: {
          checkout_group_id?: string | null
          created_at?: string
          external_paid_at?: string | null
          external_payment_id?: string | null
          external_payment_method?: string | null
          external_payment_preference_id?: string | null
          external_payment_ref?: string | null
          external_payment_status?: string
          id?: string
          idempotency_key?: string | null
          order_number?: string
          paid_with_external_cents?: number
          paid_with_goplay_card_cents?: number
          paid_with_my_points?: number
          points_to_cents_rate?: number
          product_category?: string
          product_id?: string
          product_image?: string
          product_name?: string
          quantity?: number
          status?: string
          total_cents?: number
          unit_price_cents?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_orders_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "store_products"
            referencedColumns: ["id"]
          },
        ]
      }
      store_product_variants: {
        Row: {
          color: string
          created_at: string
          id: string
          is_active: boolean
          price_delta_cents: number
          product_id: string
          size: string
          stock: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          id?: string
          is_active?: boolean
          price_delta_cents?: number
          product_id: string
          size?: string
          stock?: number
          updated_at?: string
        }
        Update: {
          color?: string
          created_at?: string
          id?: string
          is_active?: boolean
          price_delta_cents?: number
          product_id?: string
          size?: string
          stock?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_product_variants_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "store_products"
            referencedColumns: ["id"]
          },
        ]
      }
      store_products: {
        Row: {
          accepted_payment_methods: NonNullable<Json>
          available_from: string | null
          available_until: string | null
          category: string
          created_at: string
          description: string
          id: string
          images: NonNullable<Json>
          is_featured: boolean
          min_my_points: number
          modality: string
          name: string
          points_conversion_factor: string | null
          price_cents: number
          status: string
          stock: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accepted_payment_methods?: NonNullable<Json>
          available_from?: string | null
          available_until?: string | null
          category: string
          created_at?: string
          description?: string
          id?: string
          images?: NonNullable<Json>
          is_featured?: boolean
          min_my_points?: number
          modality?: string
          name: string
          points_conversion_factor?: string | null
          price_cents: number
          status?: string
          stock?: number
          updated_at?: string
        }
        Update: {
          accepted_payment_methods?: NonNullable<Json>
          available_from?: string | null
          available_until?: string | null
          category?: string
          created_at?: string
          description?: string
          id?: string
          images?: NonNullable<Json>
          is_featured?: boolean
          min_my_points?: number
          modality?: string
          name?: string
          points_conversion_factor?: string | null
          price_cents?: number
          status?: string
          stock?: number
          updated_at?: string
        }
        Relationships: []
      }
      stories: {
        Row: {
          caption: string | null
          created_at: string
          deleted_at: string | null
          elements: Json | null
          expires_at: string
          id: string
          media_path: string
          media_path_thumb: string | null
          media_type: string
          sport: string | null
          user_id: string
          visibility: string
        }
        ComputedFields: never
        Insert: {
          caption?: string | null
          created_at?: string
          deleted_at?: string | null
          elements?: Json | null
          expires_at?: string
          id?: string
          media_path: string
          media_path_thumb?: string | null
          media_type: string
          sport?: string | null
          user_id: string
          visibility?: string
        }
        Update: {
          caption?: string | null
          created_at?: string
          deleted_at?: string | null
          elements?: Json | null
          expires_at?: string
          id?: string
          media_path?: string
          media_path_thumb?: string | null
          media_type?: string
          sport?: string | null
          user_id?: string
          visibility?: string
        }
        Relationships: []
      }
      story_likes: {
        Row: {
          created_at: string
          id: string
          story_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          story_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          story_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "story_likes_story_id_fkey"
            columns: ["story_id"]
            isOneToOne: false
            referencedRelation: "stories"
            referencedColumns: ["id"]
          },
        ]
      }
      story_views: {
        Row: {
          id: string
          story_id: string
          viewed_at: string
          viewer_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          story_id: string
          viewed_at?: string
          viewer_id: string
        }
        Update: {
          id?: string
          story_id?: string
          viewed_at?: string
          viewer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "story_views_story_id_fkey"
            columns: ["story_id"]
            isOneToOne: false
            referencedRelation: "stories"
            referencedColumns: ["id"]
          },
        ]
      }
      unlock_payments: {
        Row: {
          accessor_id: string
          amount_cents: number
          athlete_id: string
          created_at: string
          currency: string
          gateway: string | null
          gateway_reference: string
          id: string
          paid_at: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accessor_id: string
          amount_cents: number
          athlete_id: string
          created_at?: string
          currency?: string
          gateway?: string | null
          gateway_reference: string
          id?: string
          paid_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          accessor_id?: string
          amount_cents?: number
          athlete_id?: string
          created_at?: string
          currency?: string
          gateway?: string | null
          gateway_reference?: string
          id?: string
          paid_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      user_blocks: {
        Row: {
          blocked_id: string
          blocker_id: string
          created_at: string
          id: string
        }
        ComputedFields: never
        Insert: {
          blocked_id: string
          blocker_id: string
          created_at?: string
          id?: string
        }
        Update: {
          blocked_id?: string
          blocker_id?: string
          created_at?: string
          id?: string
        }
        Relationships: []
      }
      user_follows: {
        Row: {
          created_at: string
          follower_id: string
          following_id: string
          id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          follower_id: string
          following_id: string
          id?: string
        }
        Update: {
          created_at?: string
          follower_id?: string
          following_id?: string
          id?: string
        }
        Relationships: []
      }
      wallet_transactions: {
        Row: {
          amount_cents: number
          balance_after_promo_cents: number | null
          balance_after_purchased_cents: number | null
          created_at: string
          description: string
          entry_kind: string
          id: string
          origin: string
          reference_id: string
          reference_table: string
          user_id: string
          wallet_kind: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          balance_after_promo_cents?: number | null
          balance_after_purchased_cents?: number | null
          created_at?: string
          description?: string
          entry_kind: string
          id?: string
          origin: string
          reference_id: string
          reference_table: string
          user_id: string
          wallet_kind: string
        }
        Update: {
          amount_cents?: number
          balance_after_promo_cents?: number | null
          balance_after_purchased_cents?: number | null
          created_at?: string
          description?: string
          entry_kind?: string
          id?: string
          origin?: string
          reference_id?: string
          reference_table?: string
          user_id?: string
          wallet_kind?: string
        }
        Relationships: []
      }
    }
    Views: {
      public_profiles: {
        Row: {
          account_type: Database["public"]["Enums"]["account_type_enum"] | null
          avatar_url: string | null
          bio: string | null
          categories: string | null
          certifications: string | null
          city: string | null
          club_name: string | null
          cover_position_x: number | null
          cover_position_y: number | null
          cover_type: string | null
          cover_url: string | null
          cover_zoom: number | null
          created_at: string | null
          experience: string | null
          full_name: string | null
          id: string | null
          institutional_description: string | null
          is_demo: boolean | null
          position: string | null
          previous_clubs: string | null
          pro_info_enabled: boolean | null
          referral_code: string | null
          specialties: string | null
          sport: string | null
          sports_goals: string | null
          state: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          account_type?: Database["public"]["Enums"]["account_type_enum"] | null
          avatar_url?: string | null
          bio?: string | null
          categories?: string | null
          certifications?: string | null
          city?: string | null
          club_name?: string | null
          cover_position_x?: number | null
          cover_position_y?: number | null
          cover_type?: string | null
          cover_url?: string | null
          cover_zoom?: number | null
          created_at?: string | null
          experience?: string | null
          full_name?: string | null
          id?: string | null
          institutional_description?: string | null
          is_demo?: boolean | null
          position?: string | null
          previous_clubs?: string | null
          pro_info_enabled?: boolean | null
          referral_code?: string | null
          specialties?: string | null
          sport?: string | null
          sports_goals?: string | null
          state?: string | null
          updated_at?: string | null
        }
        Update: {
          account_type?: Database["public"]["Enums"]["account_type_enum"] | null
          avatar_url?: string | null
          bio?: string | null
          categories?: string | null
          certifications?: string | null
          city?: string | null
          club_name?: string | null
          cover_position_x?: number | null
          cover_position_y?: number | null
          cover_type?: string | null
          cover_url?: string | null
          cover_zoom?: number | null
          created_at?: string | null
          experience?: string | null
          full_name?: string | null
          id?: string | null
          institutional_description?: string | null
          is_demo?: boolean | null
          position?: string | null
          previous_clubs?: string | null
          pro_info_enabled?: boolean | null
          referral_code?: string | null
          specialties?: string | null
          sport?: string | null
          sports_goals?: string | null
          state?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      admin_cancel_store_order: {
        Args: { p_note?: string; p_order_id: string }
        Returns: Json
      }
      admin_cleanup_referral_test_artifacts:
        | {
            Args: {
              p_execution_id?: string
              p_referred_id?: string
              p_referrer_id?: string
            }
            Returns: Json
          }
        | {
            Args: { p_referred_id: string; p_referrer_id: string }
            Returns: Json
          }
      admin_dispatch_referral_test_notification: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      admin_get_referral_notification_payload: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      admin_grant_wallet_credit: {
        Args: {
          p_amount_cents: number
          p_description?: string
          p_target_user_id: string
        }
        Returns: Json
      }
      admin_list_reward_orders: {
        Args: { p_limit?: number; p_offset?: number; p_status_filter?: string }
        Returns: Json
      }
      admin_list_store_orders: {
        Args: { p_limit?: number; p_offset?: number; p_status_filter?: string }
        Returns: Json
      }
      admin_opportunity_dashboard: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      admin_record_push_test_result: {
        Args: {
          p_execution_id: string
          p_push_reports: Json
          p_push_status: string
          p_summary?: string
        }
        Returns: Json
      }
      admin_referral_flow_status: {
        Args: { p_referred_id: string; p_referrer_id: string }
        Returns: Json
      }
      admin_referral_notification_payload: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      admin_referral_test_center_enabled: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      admin_referral_tests_assert_admin: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      admin_refund_store_order: {
        Args: { p_note?: string; p_order_id: string }
        Returns: Json
      }
      admin_store_indicators: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      admin_update_reward_order_status: {
        Args: {
          p_new_status: string
          p_note?: string
          p_order_id: string
          p_refund_points?: boolean
        }
        Returns: Json
      }
      alert_notify_new_opportunity: {
        Args: { p_opportunity_id: string }
        Returns: number
      }
      alert_preferences_get: { Args: Record<PropertyKey, never>; Returns: Json }
      alert_preferences_upsert: { Args: { p_prefs: Json }; Returns: Json }
      application_cancel: {
        Args: { p_application_id: string }
        Returns: undefined
      }
      application_status_update: {
        Args: {
          p_application_id: string
          p_new_status: Database["public"]["Enums"]["application_status"]
          p_reason?: string
        }
        Returns: undefined
      }
      application_submit: {
        Args: {
          p_contact_email?: string
          p_contact_phone?: string
          p_document_urls?: string[]
          p_guardian_consent?: boolean
          p_guardian_contact?: string
          p_guardian_name?: string
          p_message?: string
          p_opportunity_id: string
          p_passport_share_consent?: boolean
        }
        Returns: string
      }
      arena_city_alias_normalized: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      arena_extract_location: { Args: { "": string }; Returns: Json }
      athlete_seeking_set_status: {
        Args: { p_seeking_id: string; p_status: string }
        Returns: Json
      }
      athlete_seeking_submit: { Args: { p_payload: Json }; Returns: Json }
      award_referral_points: {
        Args: { p_code: string; p_referred_id: string }
        Returns: Json
      }
      can_manage_email_campaigns: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      claim_referral_code: { Args: { p_code: string }; Returns: Json }
      cleanup_security_test_artifacts: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      confirm_store_external_payment: {
        Args: {
          p_expected_currency?: string
          p_expected_total_cents: number
          p_note?: string
          p_order_id: string
          p_paid_at?: string
          p_payment_id: string
          p_status?: string
        }
        Returns: Json
      }
      create_reserved_store_order: {
        Args: {
          p_external_method?: string
          p_idempotency_key?: string
          p_product_id: string
          p_quantity?: number
        }
        Returns: Json
      }
      current_organizer_profile_id: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      decide_event_registration: {
        Args: { p_new_status: string; p_registration_id: string }
        Returns: Json
      }
      execute_full_security_audit: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      flyer_ai_claim_slot: {
        Args: {
          p_global_cap?: number
          p_kind: string
          p_prompt_length: number
          p_user_id: string
          p_user_limit?: number
        }
        Returns: Json
      }
      food_comment_create: {
        Args: { p_content: string; p_parent_id?: string; p_post_id: string }
        Returns: Json
      }
      food_comment_delete: { Args: { p_comment_id: string }; Returns: Json }
      food_comment_update: {
        Args: { p_comment_id: string; p_content: string }
        Returns: Json
      }
      food_editorial_admin_list: {
        Args: { p_limit?: number; p_offset?: number; p_status?: string }
        Returns: {
          author: string
          content: string
          created_at: string
          food_categories: string[]
          food_editorial_type: string
          food_relevance: string
          food_sports: string[]
          id: string
          image_url: string
          published_at: string
          source_name: string
          source_url: string
          status: string
          summary: string
          title: string
        }[]
      }
      food_editorial_feed: {
        Args: {
          p_categories?: string[]
          p_limit?: number
          p_offset?: number
          p_search?: string
          p_sport?: string
        }
        Returns: {
          author: string
          food_categories: string[]
          food_editorial_type: string
          food_sports: string[]
          id: string
          image_url: string
          published_at: string
          source_name: string
          source_url: string
          sport: string
          summary: string
          title: string
        }[]
      }
      food_editorial_review: {
        Args: {
          p_action: string
          p_article_id: string
          p_summary?: string
          p_title?: string
        }
        Returns: Json
      }
      food_favorite_toggle: { Args: { p_post_id: string }; Returns: Json }
      food_notify_once: {
        Args: {
          p_actor_id: string
          p_link: string
          p_message: string
          p_reason: string
          p_source_id: string
          p_title: string
          p_type: string
          p_user_id: string
        }
        Returns: undefined
      }
      food_post_archive: { Args: { p_post_id: string }; Returns: Json }
      food_post_create: {
        Args: {
          p_category?: string
          p_content?: string
          p_content_type?: string
          p_media_urls?: string[]
          p_source_type?: string
          p_source_url?: string
          p_sport?: string
        }
        Returns: Json
      }
      food_post_delete: { Args: { p_post_id: string }; Returns: Json }
      food_post_react: {
        Args: { p_post_id: string; p_reaction_type: string }
        Returns: Json
      }
      food_post_stats: { Args: { p_post_ids?: string[] }; Returns: Json }
      food_post_unreact: { Args: { p_post_id: string }; Returns: Json }
      food_post_update: {
        Args: {
          p_category?: string
          p_content?: string
          p_media_urls?: string[]
          p_post_id: string
          p_sport?: string
        }
        Returns: Json
      }
      food_report_content: {
        Args: { p_content_id: string; p_content_type: string }
        Returns: Json
      }
      food_report_create: {
        Args: {
          p_content_id: string
          p_content_type: string
          p_description?: string
          p_reason: string
        }
        Returns: Json
      }
      food_report_dangerous_content: {
        Args: { p_content_id: string; p_content_type: string }
        Returns: Json
      }
      food_report_decide: {
        Args: { p_action: string; p_justification: string; p_report_id: string }
        Returns: Json
      }
      food_reports_admin_list: {
        Args: Record<PropertyKey, never>
        Returns: {
          action: string
          content_id: string
          content_type: string
          created_at: string
          description: string
          id: string
          justification: string
          reason: string
          reporter_name: string
          resolved_at: string
          status: string
        }[]
      }
      generate_reward_order_number: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      generate_store_order_number: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      generate_unique_referral_code: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_arena_ingestion_status: {
        Args: Record<PropertyKey, never>
        Returns: {
          active_sources_count: number
          auto_publish_sources_count: number
          ingestion_frequency_hours: number
          last_run_collected: number
          last_run_completed_at: string
          last_run_errors: Json
          last_run_id: string
          last_run_published: number
          last_run_started_at: string
          last_run_status: string
          total_draft_articles: number
          total_published_articles: number
        }[]
      }
      get_athlete_pro_details: { Args: { p_athlete_id: string }; Returns: Json }
      get_audience_count: {
        Args: {
          p_audience: string
          p_target_event_id?: string
          p_target_user_id?: string
        }
        Returns: number
      }
      get_inviter_info: { Args: { p_code: string }; Returns: Json }
      get_my_points_summary: { Args: Record<PropertyKey, never>; Returns: Json }
      get_my_private_profile: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_my_reward_orders: { Args: Record<PropertyKey, never>; Returns: Json }
      get_my_store_orders: { Args: Record<PropertyKey, never>; Returns: Json }
      get_my_wallet: { Args: Record<PropertyKey, never>; Returns: Json }
      get_or_create_conversation: {
        Args: { other_user_id: string }
        Returns: string
      }
      get_points_conversion_rate: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      get_public_athlete_stats: {
        Args: { p_athlete_id: string }
        Returns: {
          created_at: string
          draws: number
          id: string
          info_status: string
          losses: number
          matches: number
          mvp: number
          season: string
          season_normalized: string
          sport: string
          updated_at: string
          user_id: string
          wins: number
        }[]
      }
      get_ranking: {
        Args: {
          p_city?: string
          p_limit?: number
          p_min_matches?: number
          p_offset?: number
          p_season?: string
          p_sport: string
          p_state?: string
        }
        Returns: {
          avatar_url: string
          city: string
          draws: number
          full_name: string
          info_status: string
          losses: number
          matches: number
          mvp: number
          rank_position: number
          seasons_count: number
          sport: string
          state: string
          total_points: number
          user_id: string
          wins: number
        }[]
      }
      get_ranking_filters: { Args: { p_sport?: string }; Returns: Json }
      get_store_catalog: { Args: Record<PropertyKey, never>; Returns: Json }
      immutable_unaccent: { Args: { "": string }; Returns: string }
      ingest_news_item: {
        Args: {
          p_author: string
          p_canonical_url: string
          p_category: string
          p_content: string
          p_dedupe_hash: string
          p_image_url: string
          p_is_regional: boolean
          p_published_at: string
          p_raw_guid: string
          p_regional_scope: string
          p_source_id: string
          p_source_name: string
          p_source_url: string
          p_sport: string
          p_status: string
          p_summary: string
          p_title: string
        }
        Returns: Json
      }
      interest_cancel: { Args: { p_interest_id: string }; Returns: Json }
      interest_respond: {
        Args: { p_accept: boolean; p_interest_id: string }
        Returns: Json
      }
      interest_send: {
        Args: {
          p_athlete_seeking_id: string
          p_direction: string
          p_message?: string
          p_team_seeking_id: string
        }
        Returns: Json
      }
      is_current_user_admin: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      match_find: {
        Args: { p_kind: string; p_limit?: number; p_seeking_id: string }
        Returns: Json
      }
      opportunities_for_you: {
        Args: {
          p_age?: number
          p_category?: string
          p_city?: string
          p_gender?: string
          p_limit?: number
          p_position?: string
          p_radius_km?: number
          p_sport?: string
          p_state?: string
        }
        Returns: Json
      }
      opportunity_admin_stats: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      opportunity_auto_expire: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      opportunity_expire: { Args: { p_opportunity_id: string }; Returns: Json }
      opportunity_favorite_toggle: {
        Args: { p_opportunity_id: string }
        Returns: Json
      }
      opportunity_favorites_list: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      opportunity_mark_verified: {
        Args: { p_opportunity_id: string }
        Returns: Json
      }
      opportunity_notify_once: {
        Args: {
          p_body: string
          p_kind: string
          p_link: string
          p_origin: string
          p_title: string
          p_user_id: string
        }
        Returns: undefined
      }
      opportunity_publish: { Args: { p_opportunity_id: string }; Returns: Json }
      opportunity_reject: {
        Args: { p_justification: string; p_opportunity_id: string }
        Returns: Json
      }
      opportunity_request_correction: {
        Args: { p_justification: string; p_opportunity_id: string }
        Returns: Json
      }
      opportunity_start_review: {
        Args: { p_opportunity_id: string }
        Returns: Json
      }
      opportunity_submit_for_validation: {
        Args: { p_justification?: string; p_opportunity_id: string }
        Returns: Json
      }
      opportunity_suspend: {
        Args: { p_justification: string; p_opportunity_id: string }
        Returns: Json
      }
      opportunity_track_event: {
        Args: {
          p_event_name: string
          p_session_id?: string
          p_target_id?: string
        }
        Returns: boolean
      }
      organizer_admin_decide: {
        Args: {
          p_action: string
          p_justification?: string
          p_organizer_id: string
        }
        Returns: Json
      }
      organizer_submit_for_validation: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      populate_campaign_recipients: {
        Args: { p_campaign_id: string }
        Returns: Json
      }
      purchase_store_product: {
        Args: {
          p_external_method?: string
          p_idempotency_key?: string
          p_product_id: string
          p_quantity?: number
          p_use_goplay_card?: boolean
          p_use_my_points?: number
        }
        Returns: Json
      }
      record_ingestion_run_finish: {
        Args: {
          p_errors_summary: Json
          p_failed_sources: number
          p_items_collected: number
          p_items_drafted: number
          p_items_duplicated: number
          p_items_published: number
          p_run_id: string
          p_status: string
          p_successful_sources: number
          p_total_sources: number
        }
        Returns: undefined
      }
      record_ingestion_run_start: {
        Args: { p_triggered_by?: string }
        Returns: string
      }
      redeem_reward: {
        Args: { p_idempotency_key?: string; p_reward_id: string }
        Returns: Json
      }
      release_reserved_store_order: {
        Args: {
          p_note?: string
          p_order_id: string
          p_payment_id?: string
          p_terminal_status?: string
        }
        Returns: Json
      }
      reply_to_story: {
        Args: {
          p_content: string
          p_idempotency_key?: string
          p_story_id: string
        }
        Returns: Json
      }
      report_resolve: {
        Args: { p_note?: string; p_report_id: string; p_status: string }
        Returns: Json
      }
      report_submit: {
        Args: {
          p_details?: string
          p_entity_id: string
          p_entity_type: string
          p_reason: string
        }
        Returns: Json
      }
      request_pro_contact: { Args: { p_athlete_id: string }; Returns: Json }
      request_pro_unlock: { Args: { p_athlete_id: string }; Returns: Json }
      run_birthday_art_security_tests_readonly: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      run_purchase_security_test_suite: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      seeking_admin_decide: {
        Args: {
          p_action: string
          p_entity_id: string
          p_entity_type: string
          p_justification?: string
        }
        Returns: Json
      }
      set_arena_ingestion_frequency: {
        Args: { p_hours: number }
        Returns: number
      }
      sport_match_admin_stats: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      sport_seeking_auto_expire: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      strip_html_pg: { Args: { input: string }; Returns: string }
      team_seeking_set_status: {
        Args: { p_seeking_id: string; p_status: string }
        Returns: Json
      }
      team_seeking_submit: { Args: { p_payload: Json }; Returns: Json }
      test_run_marketplace_concurrency: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      trigger_arena_news_ingestion: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      trigger_arena_seed_images: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      unaccent: { Args: { "": string }; Returns: string }
      unsubscribe_user_email: {
        Args: { target_user_id: string }
        Returns: Json
      }
    }
    Enums: {
      account_type_enum: "athlete" | "club" | "coach"
      application_status:
        | "rascunho"
        | "enviada"
        | "em_analise"
        | "aprovada"
        | "reprovada"
        | "cancelada"
        | "pre_selecionada"
        | "convocada"
        | "selecionada"
        | "nao_selecionada"
        | "encerrada"
      food_content_type:
        | "texto"
        | "imagem"
        | "video"
        | "receita"
        | "noticia"
        | "estudo"
        | "experiencia"
      food_moderation_status:
        | "publicado"
        | "em_analise"
        | "rejeitado"
        | "removido"
        | "arquivado"
      live_join_request_status:
        | "pending"
        | "approved"
        | "rejected"
        | "cancelled"
      live_participant_status:
        | "invited"
        | "accepted"
        | "active"
        | "left"
        | "removed"
        | "declined"
      live_stream_status: "scheduled" | "created" | "live" | "ended" | "failed"
      opportunity_action:
        | "enviada_verificacao"
        | "iniciada_analise"
        | "verificada"
        | "publicada"
        | "rejeitada"
        | "solicitada_correcao"
        | "suspensa"
        | "reativada"
        | "atualizada"
        | "expirada"
        | "corrigida"
      opportunity_level:
        | "profissional"
        | "semiprofissional"
        | "amador"
        | "recreativo"
        | "escolar"
        | "universitario"
      opportunity_status:
        | "rascunho"
        | "aguardando_verificacao"
        | "em_analise"
        | "verificada"
        | "publicada"
        | "rejeitada"
        | "expirada"
        | "suspensa"
      opportunity_type:
        | "peneira"
        | "bolsa_esportiva"
        | "recrutamento_atletas"
        | "vaga_profissional"
        | "patrocinio"
        | "projeto_esportivo"
        | "outra"
      organizer_validation_state:
        | "iniciado"
        | "aguardando_validacao"
        | "validado"
        | "rejeitado"
        | "suspenso"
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
      account_type_enum: ["athlete", "club", "coach"],
      application_status: [
        "rascunho",
        "enviada",
        "em_analise",
        "aprovada",
        "reprovada",
        "cancelada",
        "pre_selecionada",
        "convocada",
        "selecionada",
        "nao_selecionada",
        "encerrada",
      ],
      food_content_type: [
        "texto",
        "imagem",
        "video",
        "receita",
        "noticia",
        "estudo",
        "experiencia",
      ],
      food_moderation_status: [
        "publicado",
        "em_analise",
        "rejeitado",
        "removido",
        "arquivado",
      ],
      live_join_request_status: [
        "pending",
        "approved",
        "rejected",
        "cancelled",
      ],
      live_participant_status: [
        "invited",
        "accepted",
        "active",
        "left",
        "removed",
        "declined",
      ],
      live_stream_status: ["scheduled", "created", "live", "ended", "failed"],
      opportunity_action: [
        "enviada_verificacao",
        "iniciada_analise",
        "verificada",
        "publicada",
        "rejeitada",
        "solicitada_correcao",
        "suspensa",
        "reativada",
        "atualizada",
        "expirada",
        "corrigida",
      ],
      opportunity_level: [
        "profissional",
        "semiprofissional",
        "amador",
        "recreativo",
        "escolar",
        "universitario",
      ],
      opportunity_status: [
        "rascunho",
        "aguardando_verificacao",
        "em_analise",
        "verificada",
        "publicada",
        "rejeitada",
        "expirada",
        "suspensa",
      ],
      opportunity_type: [
        "peneira",
        "bolsa_esportiva",
        "recrutamento_atletas",
        "vaga_profissional",
        "patrocinio",
        "projeto_esportivo",
        "outra",
      ],
      organizer_validation_state: [
        "iniciado",
        "aguardando_validacao",
        "validado",
        "rejeitado",
        "suspenso",
      ],
    },
  },
} as const

