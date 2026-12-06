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
      audit_logs: {
        Row: {
          action: string
          actor_email: string | null
          actor_id: string | null
          created_at: string
          details: NonNullable<Json>
          entity: string
          entity_id: string | null
          id: number
          property_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_email?: string | null
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          entity: string
          entity_id?: string | null
          id?: never
          property_id?: string | null
        }
        Update: {
          action?: string
          actor_email?: string | null
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          entity?: string
          entity_id?: string | null
          id?: never
          property_id?: string | null
        }
        Relationships: []
      }
      blocked_guest_emails: {
        Row: {
          blocked_by: string | null
          created_at: string
          email: string
          reason: string | null
        }
        ComputedFields: never
        Insert: {
          blocked_by?: string | null
          created_at?: string
          email: string
          reason?: string | null
        }
        Update: {
          blocked_by?: string | null
          created_at?: string
          email?: string
          reason?: string | null
        }
        Relationships: []
      }
      booking_notes: {
        Row: {
          author_id: string
          body: string
          booking_id: string
          created_at: string
          id: string
          property_id: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          body: string
          booking_id: string
          created_at?: string
          id?: string
          property_id: string
        }
        Update: {
          author_id?: string
          body?: string
          booking_id?: string
          created_at?: string
          id?: string
          property_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "booking_notes_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_notes_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      bookings: {
        Row: {
          amount_paid: number
          billing_city: string | null
          billing_country: string | null
          billing_street: string | null
          billing_zip: string | null
          cancellation_reason: string | null
          cancelled_at: string | null
          check_in: string
          check_out: string
          checked_in_at: string | null
          checked_out_at: string | null
          checkin_pin: string
          checkin_token: string
          children: number
          company_name: string | null
          company_vat_id: string | null
          created_at: string
          created_by: string
          customer_type: string
          extras: NonNullable<Json>
          guest_email: string
          guest_id: string | null
          guest_name: string
          guest_phone: string | null
          guests: number
          id: string
          invoice_number: string | null
          loyalty_member_number: string | null
          loyalty_percent: number
          meal_plan: string | null
          meal_total: number
          notes: string | null
          payment_method: string | null
          payment_status: string
          property_id: string
          rate_plan_id: string | null
          rate_plan_name: string | null
          room_id: string | null
          room_name: string | null
          status: string
          total_price: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_paid?: number
          billing_city?: string | null
          billing_country?: string | null
          billing_street?: string | null
          billing_zip?: string | null
          cancellation_reason?: string | null
          cancelled_at?: string | null
          check_in: string
          check_out: string
          checked_in_at?: string | null
          checked_out_at?: string | null
          checkin_pin?: string
          checkin_token?: string
          children?: number
          company_name?: string | null
          company_vat_id?: string | null
          created_at?: string
          created_by?: string
          customer_type?: string
          extras?: NonNullable<Json>
          guest_email: string
          guest_id?: string | null
          guest_name: string
          guest_phone?: string | null
          guests?: number
          id?: string
          invoice_number?: string | null
          loyalty_member_number?: string | null
          loyalty_percent?: number
          meal_plan?: string | null
          meal_total?: number
          notes?: string | null
          payment_method?: string | null
          payment_status?: string
          property_id: string
          rate_plan_id?: string | null
          rate_plan_name?: string | null
          room_id?: string | null
          room_name?: string | null
          status?: string
          total_price?: number | null
          updated_at?: string
        }
        Update: {
          amount_paid?: number
          billing_city?: string | null
          billing_country?: string | null
          billing_street?: string | null
          billing_zip?: string | null
          cancellation_reason?: string | null
          cancelled_at?: string | null
          check_in?: string
          check_out?: string
          checked_in_at?: string | null
          checked_out_at?: string | null
          checkin_pin?: string
          checkin_token?: string
          children?: number
          company_name?: string | null
          company_vat_id?: string | null
          created_at?: string
          created_by?: string
          customer_type?: string
          extras?: NonNullable<Json>
          guest_email?: string
          guest_id?: string | null
          guest_name?: string
          guest_phone?: string | null
          guests?: number
          id?: string
          invoice_number?: string | null
          loyalty_member_number?: string | null
          loyalty_percent?: number
          meal_plan?: string | null
          meal_total?: number
          notes?: string | null
          payment_method?: string | null
          payment_status?: string
          property_id?: string
          rate_plan_id?: string | null
          rate_plan_name?: string | null
          room_id?: string | null
          room_name?: string | null
          status?: string
          total_price?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bookings_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_rate_plan_id_fkey"
            columns: ["rate_plan_id"]
            isOneToOne: false
            referencedRelation: "rate_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      company_suspensions: {
        Row: {
          created_at: string
          created_by: string | null
          reason: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          reason?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          reason?: string | null
          user_id?: string
        }
        Relationships: []
      }
      content_translations: {
        Row: {
          created_at: string
          entity: string
          entity_id: string
          field: string
          id: string
          lang: string
          manual: boolean
          property_id: string
          source_hash: string
          text: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          entity: string
          entity_id: string
          field: string
          id?: string
          lang: string
          manual?: boolean
          property_id: string
          source_hash?: string
          text: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          entity?: string
          entity_id?: string
          field?: string
          id?: string
          lang?: string
          manual?: boolean
          property_id?: string
          source_hash?: string
          text?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "content_translations_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      domain_orders: {
        Row: {
          created_at: string
          decided_at: string | null
          domain: string
          id: string
          invoiced_at: string | null
          note: string | null
          owner_id: string
          price_cents: number
          property_id: string
          status: string
          tld: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          decided_at?: string | null
          domain: string
          id?: string
          invoiced_at?: string | null
          note?: string | null
          owner_id: string
          price_cents?: number
          property_id: string
          status?: string
          tld: string
        }
        Update: {
          created_at?: string
          decided_at?: string | null
          domain?: string
          id?: string
          invoiced_at?: string | null
          note?: string | null
          owner_id?: string
          price_cents?: number
          property_id?: string
          status?: string
          tld?: string
        }
        Relationships: [
          {
            foreignKeyName: "domain_orders_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      domain_prices: {
        Row: {
          active: boolean
          price_cents: number
          tld: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          price_cents: number
          tld: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          price_cents?: number
          tld?: string
          updated_at?: string
        }
        Relationships: []
      }
      fraud_flags: {
        Row: {
          details: string | null
          first_seen_at: string
          guest_email: string | null
          hits: number
          id: string
          kind: string
          last_seen_at: string
          property_id: string | null
          ref_key: string
          reviewed_at: string | null
          reviewed_by: string | null
          severity: string
          status: string
        }
        ComputedFields: never
        Insert: {
          details?: string | null
          first_seen_at?: string
          guest_email?: string | null
          hits?: number
          id?: string
          kind: string
          last_seen_at?: string
          property_id?: string | null
          ref_key: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          severity?: string
          status?: string
        }
        Update: {
          details?: string | null
          first_seen_at?: string
          guest_email?: string | null
          hits?: number
          id?: string
          kind?: string
          last_seen_at?: string
          property_id?: string | null
          ref_key?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          severity?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "fraud_flags_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      fraud_settings: {
        Row: {
          failed_payments: number
          high_amount: number
          id: boolean
          no_shows: number
          repeat_bookings: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          failed_payments?: number
          high_amount?: number
          id?: boolean
          no_shows?: number
          repeat_bookings?: number
          updated_at?: string
        }
        Update: {
          failed_payments?: number
          high_amount?: number
          id?: boolean
          no_shows?: number
          repeat_bookings?: number
          updated_at?: string
        }
        Relationships: []
      }
      invoices: {
        Row: {
          amount: number | null
          booking_id: string
          created_at: string
          file_name: string
          file_path: string
          id: string
          property_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number | null
          booking_id: string
          created_at?: string
          file_name: string
          file_path: string
          id?: string
          property_id: string
        }
        Update: {
          amount?: number | null
          booking_id?: string
          created_at?: string
          file_name?: string
          file_path?: string
          id?: string
          property_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "invoices_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      login_pins: {
        Row: {
          attempts: number
          created_at: string
          expires_at: string
          pin_hash: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          created_at?: string
          expires_at: string
          pin_hash: string
          user_id: string
        }
        Update: {
          attempts?: number
          created_at?: string
          expires_at?: string
          pin_hash?: string
          user_id?: string
        }
        Relationships: []
      }
      loyalty_members: {
        Row: {
          created_at: string
          guest_email: string | null
          guest_name: string | null
          id: string
          last_visit_at: string | null
          member_number: string
          property_id: string
          user_id: string
          visits: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          guest_email?: string | null
          guest_name?: string | null
          id?: string
          last_visit_at?: string | null
          member_number: string
          property_id: string
          user_id: string
          visits?: number
        }
        Update: {
          created_at?: string
          guest_email?: string | null
          guest_name?: string | null
          id?: string
          last_visit_at?: string | null
          member_number?: string
          property_id?: string
          user_id?: string
          visits?: number
        }
        Relationships: [
          {
            foreignKeyName: "loyalty_members_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      loyalty_visits: {
        Row: {
          booking_id: string | null
          created_at: string
          id: string
          member_id: string
          property_id: string
          reservation_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          booking_id?: string | null
          created_at?: string
          id?: string
          member_id: string
          property_id: string
          reservation_id?: string | null
          user_id: string
        }
        Update: {
          booking_id?: string | null
          created_at?: string
          id?: string
          member_id?: string
          property_id?: string
          reservation_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "loyalty_visits_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: true
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "loyalty_visits_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "loyalty_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "loyalty_visits_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "loyalty_visits_reservation_id_fkey"
            columns: ["reservation_id"]
            isOneToOne: true
            referencedRelation: "table_reservations"
            referencedColumns: ["id"]
          },
        ]
      }
      menu_items: {
        Row: {
          active: boolean
          additives: string[]
          allergens: string[]
          category: string
          created_at: string
          description: string | null
          id: string
          name: string
          price: number | null
          property_id: string
          sort_order: number
          updated_at: string
          vegan: boolean
          vegetarian: boolean
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          additives?: string[]
          allergens?: string[]
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          name: string
          price?: number | null
          property_id: string
          sort_order?: number
          updated_at?: string
          vegan?: boolean
          vegetarian?: boolean
        }
        Update: {
          active?: boolean
          additives?: string[]
          allergens?: string[]
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          price?: number | null
          property_id?: string
          sort_order?: number
          updated_at?: string
          vegan?: boolean
          vegetarian?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "menu_items_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          body: string
          created_at: string
          guest_email: string | null
          guest_id: string
          guest_name: string | null
          id: string
          property_id: string
          sender_id: string
          sender_role: string
          subject: string | null
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          guest_email?: string | null
          guest_id: string
          guest_name?: string | null
          id?: string
          property_id: string
          sender_id: string
          sender_role: string
          subject?: string | null
        }
        Update: {
          body?: string
          created_at?: string
          guest_email?: string | null
          guest_id?: string
          guest_name?: string | null
          id?: string
          property_id?: string
          sender_id?: string
          sender_role?: string
          subject?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "messages_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      mfa_sessions: {
        Row: {
          id: string
          session_id: string
          user_id: string
          verified_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          session_id: string
          user_id: string
          verified_at?: string
        }
        Update: {
          id?: string
          session_id?: string
          user_id?: string
          verified_at?: string
        }
        Relationships: []
      }
      mfa_settings: {
        Row: {
          enabled: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          enabled?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          enabled?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      offers: {
        Row: {
          active: boolean
          category: string
          created_at: string
          description: string | null
          id: string
          image_path: string | null
          name: string
          price: number
          price_unit: string
          property_id: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          image_path?: string | null
          name: string
          price?: number
          price_unit?: string
          property_id: string
          sort_order?: number
        }
        Update: {
          active?: boolean
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          image_path?: string | null
          name?: string
          price?: number
          price_unit?: string
          property_id?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "offers_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_accounts: {
        Row: {
          commission_percent: number
          created_at: string
          mollie_organization_id: string | null
          mollie_ready: boolean
          paypal_merchant_id: string | null
          paypal_ready: boolean
          property_id: string
          stripe_account_id: string | null
          stripe_ready: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          commission_percent?: number
          created_at?: string
          mollie_organization_id?: string | null
          mollie_ready?: boolean
          paypal_merchant_id?: string | null
          paypal_ready?: boolean
          property_id: string
          stripe_account_id?: string | null
          stripe_ready?: boolean
          updated_at?: string
        }
        Update: {
          commission_percent?: number
          created_at?: string
          mollie_organization_id?: string | null
          mollie_ready?: boolean
          paypal_merchant_id?: string | null
          paypal_ready?: boolean
          property_id?: string
          stripe_account_id?: string | null
          stripe_ready?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_accounts_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: true
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          booking_id: string
          created_at: string
          currency: string
          id: string
          paid_at: string | null
          platform_fee: number
          property_id: string
          provider: string
          provider_ref: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          booking_id: string
          created_at?: string
          currency?: string
          id?: string
          paid_at?: string | null
          platform_fee?: number
          property_id: string
          provider: string
          provider_ref?: string | null
          status?: string
        }
        Update: {
          amount?: number
          booking_id?: string
          created_at?: string
          currency?: string
          id?: string
          paid_at?: string | null
          platform_fee?: number
          property_id?: string
          provider?: string
          provider_ref?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_hero_images: {
        Row: {
          image_path: string
          slot: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          image_path: string
          slot: string
          updated_at?: string
        }
        Update: {
          image_path?: string
          slot?: string
          updated_at?: string
        }
        Relationships: []
      }
      platform_operators: {
        Row: {
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          user_id?: string
        }
        Relationships: []
      }
      platform_pages: {
        Row: {
          content: string
          created_at: string
          id: string
          published: boolean
          show_in_footer: boolean
          slug: string
          sort_order: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          content?: string
          created_at?: string
          id?: string
          published?: boolean
          show_in_footer?: boolean
          slug: string
          sort_order?: number
          title: string
          updated_at?: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          published?: boolean
          show_in_footer?: boolean
          slug?: string
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      platform_pricing_tiers: {
        Row: {
          active: boolean
          audience: string
          created_at: string
          cta_label: string
          features: string[]
          highlight: boolean
          id: string
          name: string
          price: string
          sort_order: number
          unit: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          audience?: string
          created_at?: string
          cta_label?: string
          features?: string[]
          highlight?: boolean
          id?: string
          name: string
          price: string
          sort_order?: number
          unit?: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          audience?: string
          created_at?: string
          cta_label?: string
          features?: string[]
          highlight?: boolean
          id?: string
          name?: string
          price?: string
          sort_order?: number
          unit?: string
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      properties: {
        Row: {
          about_text: string | null
          accent_color: string
          address: string | null
          arrival_text: string | null
          booking_cta_label: string | null
          booking_headline: string | null
          booking_info_text: string | null
          booking_require_phone: boolean
          booking_show_offers: boolean
          brand_color: string
          business_type: string
          chatbot_enabled: boolean
          check_in_time: string | null
          check_out_time: string | null
          checkin_enabled: boolean
          children_allowed: boolean
          children_max_age: number
          cover_path: string | null
          created_at: string
          custom_domain: string | null
          deposit_percent: number
          description: string | null
          directions_info: string | null
          domain_connected_at: string | null
          domain_dns_target: string | null
          domain_note: string | null
          domain_requested_at: string | null
          domain_status: string
          drinks_menu_path: string | null
          email: string | null
          email_footer: string | null
          email_notifications_enabled: boolean
          email_reply_to: string | null
          email_sender_name: string | null
          food_info_note: string | null
          gallery_captions: string[]
          gallery_paths: string[]
          has_parking: boolean
          house_rules: string | null
          id: string
          languages: string[]
          latitude: number | null
          legal_imprint: string | null
          legal_privacy: string | null
          legal_terms: string | null
          legal_travel_policy: string | null
          legal_withdrawal: string | null
          logo_path: string | null
          longitude: number | null
          loyalty_benefits: string | null
          loyalty_card_design: string
          loyalty_card_title: string | null
          loyalty_discount_percent: number
          loyalty_enabled: boolean
          loyalty_min_visits: number
          meal_breakfast_price: number | null
          meal_child_percent: number
          meal_full_board_price: number | null
          meal_half_board_price: number | null
          menu_path: string | null
          name: string
          og_image_path: string | null
          online_providers: string[]
          opening_hours: NonNullable<Json>
          owner_id: string
          parking_info: string | null
          payment_methods: string[]
          phone: string | null
          previous_slugs: string[]
          price_per_night: number
          public_transport_available: boolean
          public_transport_info: string | null
          reservation_closed_dates: string[]
          reservation_days_ahead: number
          reservation_duration_minutes: number
          reservation_enabled: boolean
          reservation_lead_minutes: number
          reservation_max_party: number
          reservation_note: string | null
          reservation_seats: number
          reservation_slot_minutes: number
          sender_email: string | null
          sender_verified: boolean
          seo_description: string | null
          seo_keywords: string | null
          seo_noindex: boolean
          seo_title: string | null
          showcase_enabled: boolean
          showcase_image_path: string | null
          showcase_text: string | null
          slug: string
          social_links: NonNullable<Json>
          suspended: boolean
          tagline: string | null
          transfer_available: boolean
          transfer_info: string | null
          updated_at: string
          verification_note: string | null
          verification_status: string
          verification_submitted_at: string | null
          verified_at: string | null
          weather_latitude: number | null
          weather_location: string | null
          weather_longitude: number | null
          wellness_cover_path: string | null
          wellness_enabled: boolean
          wellness_hours: string | null
          wellness_intro: string | null
          wellness_title: string | null
          wifi_available: boolean
          wifi_info: string | null
        }
        ComputedFields: never
        Insert: {
          about_text?: string | null
          accent_color?: string
          address?: string | null
          arrival_text?: string | null
          booking_cta_label?: string | null
          booking_headline?: string | null
          booking_info_text?: string | null
          booking_require_phone?: boolean
          booking_show_offers?: boolean
          brand_color?: string
          business_type?: string
          chatbot_enabled?: boolean
          check_in_time?: string | null
          check_out_time?: string | null
          checkin_enabled?: boolean
          children_allowed?: boolean
          children_max_age?: number
          cover_path?: string | null
          created_at?: string
          custom_domain?: string | null
          deposit_percent?: number
          description?: string | null
          directions_info?: string | null
          domain_connected_at?: string | null
          domain_dns_target?: string | null
          domain_note?: string | null
          domain_requested_at?: string | null
          domain_status?: string
          drinks_menu_path?: string | null
          email?: string | null
          email_footer?: string | null
          email_notifications_enabled?: boolean
          email_reply_to?: string | null
          email_sender_name?: string | null
          food_info_note?: string | null
          gallery_captions?: string[]
          gallery_paths?: string[]
          has_parking?: boolean
          house_rules?: string | null
          id?: string
          languages?: string[]
          latitude?: number | null
          legal_imprint?: string | null
          legal_privacy?: string | null
          legal_terms?: string | null
          legal_travel_policy?: string | null
          legal_withdrawal?: string | null
          logo_path?: string | null
          longitude?: number | null
          loyalty_benefits?: string | null
          loyalty_card_design?: string
          loyalty_card_title?: string | null
          loyalty_discount_percent?: number
          loyalty_enabled?: boolean
          loyalty_min_visits?: number
          meal_breakfast_price?: number | null
          meal_child_percent?: number
          meal_full_board_price?: number | null
          meal_half_board_price?: number | null
          menu_path?: string | null
          name: string
          og_image_path?: string | null
          online_providers?: string[]
          opening_hours?: NonNullable<Json>
          owner_id: string
          parking_info?: string | null
          payment_methods?: string[]
          phone?: string | null
          previous_slugs?: string[]
          price_per_night?: number
          public_transport_available?: boolean
          public_transport_info?: string | null
          reservation_closed_dates?: string[]
          reservation_days_ahead?: number
          reservation_duration_minutes?: number
          reservation_enabled?: boolean
          reservation_lead_minutes?: number
          reservation_max_party?: number
          reservation_note?: string | null
          reservation_seats?: number
          reservation_slot_minutes?: number
          sender_email?: string | null
          sender_verified?: boolean
          seo_description?: string | null
          seo_keywords?: string | null
          seo_noindex?: boolean
          seo_title?: string | null
          showcase_enabled?: boolean
          showcase_image_path?: string | null
          showcase_text?: string | null
          slug: string
          social_links?: NonNullable<Json>
          suspended?: boolean
          tagline?: string | null
          transfer_available?: boolean
          transfer_info?: string | null
          updated_at?: string
          verification_note?: string | null
          verification_status?: string
          verification_submitted_at?: string | null
          verified_at?: string | null
          weather_latitude?: number | null
          weather_location?: string | null
          weather_longitude?: number | null
          wellness_cover_path?: string | null
          wellness_enabled?: boolean
          wellness_hours?: string | null
          wellness_intro?: string | null
          wellness_title?: string | null
          wifi_available?: boolean
          wifi_info?: string | null
        }
        Update: {
          about_text?: string | null
          accent_color?: string
          address?: string | null
          arrival_text?: string | null
          booking_cta_label?: string | null
          booking_headline?: string | null
          booking_info_text?: string | null
          booking_require_phone?: boolean
          booking_show_offers?: boolean
          brand_color?: string
          business_type?: string
          chatbot_enabled?: boolean
          check_in_time?: string | null
          check_out_time?: string | null
          checkin_enabled?: boolean
          children_allowed?: boolean
          children_max_age?: number
          cover_path?: string | null
          created_at?: string
          custom_domain?: string | null
          deposit_percent?: number
          description?: string | null
          directions_info?: string | null
          domain_connected_at?: string | null
          domain_dns_target?: string | null
          domain_note?: string | null
          domain_requested_at?: string | null
          domain_status?: string
          drinks_menu_path?: string | null
          email?: string | null
          email_footer?: string | null
          email_notifications_enabled?: boolean
          email_reply_to?: string | null
          email_sender_name?: string | null
          food_info_note?: string | null
          gallery_captions?: string[]
          gallery_paths?: string[]
          has_parking?: boolean
          house_rules?: string | null
          id?: string
          languages?: string[]
          latitude?: number | null
          legal_imprint?: string | null
          legal_privacy?: string | null
          legal_terms?: string | null
          legal_travel_policy?: string | null
          legal_withdrawal?: string | null
          logo_path?: string | null
          longitude?: number | null
          loyalty_benefits?: string | null
          loyalty_card_design?: string
          loyalty_card_title?: string | null
          loyalty_discount_percent?: number
          loyalty_enabled?: boolean
          loyalty_min_visits?: number
          meal_breakfast_price?: number | null
          meal_child_percent?: number
          meal_full_board_price?: number | null
          meal_half_board_price?: number | null
          menu_path?: string | null
          name?: string
          og_image_path?: string | null
          online_providers?: string[]
          opening_hours?: NonNullable<Json>
          owner_id?: string
          parking_info?: string | null
          payment_methods?: string[]
          phone?: string | null
          previous_slugs?: string[]
          price_per_night?: number
          public_transport_available?: boolean
          public_transport_info?: string | null
          reservation_closed_dates?: string[]
          reservation_days_ahead?: number
          reservation_duration_minutes?: number
          reservation_enabled?: boolean
          reservation_lead_minutes?: number
          reservation_max_party?: number
          reservation_note?: string | null
          reservation_seats?: number
          reservation_slot_minutes?: number
          sender_email?: string | null
          sender_verified?: boolean
          seo_description?: string | null
          seo_keywords?: string | null
          seo_noindex?: boolean
          seo_title?: string | null
          showcase_enabled?: boolean
          showcase_image_path?: string | null
          showcase_text?: string | null
          slug?: string
          social_links?: NonNullable<Json>
          suspended?: boolean
          tagline?: string | null
          transfer_available?: boolean
          transfer_info?: string | null
          updated_at?: string
          verification_note?: string | null
          verification_status?: string
          verification_submitted_at?: string | null
          verified_at?: string | null
          weather_latitude?: number | null
          weather_location?: string | null
          weather_longitude?: number | null
          wellness_cover_path?: string | null
          wellness_enabled?: boolean
          wellness_hours?: string | null
          wellness_intro?: string | null
          wellness_title?: string | null
          wifi_available?: boolean
          wifi_info?: string | null
        }
        Relationships: []
      }
      property_blocked_dates: {
        Row: {
          created_at: string
          end_date: string
          id: string
          property_id: string
          reason: string | null
          room_id: string | null
          start_date: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          end_date: string
          id?: string
          property_id: string
          reason?: string | null
          room_id?: string | null
          start_date: string
        }
        Update: {
          created_at?: string
          end_date?: string
          id?: string
          property_id?: string
          reason?: string | null
          room_id?: string | null
          start_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "property_blocked_dates_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "property_blocked_dates_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      property_excursions: {
        Row: {
          active: boolean
          created_at: string
          description: string | null
          distance: string | null
          id: string
          image_path: string | null
          link_url: string | null
          property_id: string
          sort_order: number
          title: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          description?: string | null
          distance?: string | null
          id?: string
          image_path?: string | null
          link_url?: string | null
          property_id: string
          sort_order?: number
          title: string
        }
        Update: {
          active?: boolean
          created_at?: string
          description?: string | null
          distance?: string | null
          id?: string
          image_path?: string | null
          link_url?: string | null
          property_id?: string
          sort_order?: number
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "property_excursions_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      property_images: {
        Row: {
          created_at: string
          id: string
          kind: string
          path: string
          property_id: string
          sort_order: number
          subtitle: string | null
          title: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind?: string
          path: string
          property_id: string
          sort_order?: number
          subtitle?: string | null
          title?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          path?: string
          property_id?: string
          sort_order?: number
          subtitle?: string | null
          title?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "property_images_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      property_places: {
        Row: {
          active: boolean
          address: string | null
          category: string
          created_at: string
          description: string | null
          id: string
          latitude: number
          longitude: number
          name: string
          property_id: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          address?: string | null
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          latitude: number
          longitude: number
          name: string
          property_id: string
          sort_order?: number
        }
        Update: {
          active?: boolean
          address?: string | null
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          latitude?: number
          longitude?: number
          name?: string
          property_id?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "property_places_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      property_reviews: {
        Row: {
          author_name: string
          booking_id: string
          comment: string
          created_at: string
          guest_id: string
          id: string
          property_id: string
          rating: number
          reply: string | null
          reviewed_at: string | null
          status: string
          title: string | null
        }
        ComputedFields: never
        Insert: {
          author_name: string
          booking_id: string
          comment: string
          created_at?: string
          guest_id: string
          id?: string
          property_id: string
          rating: number
          reply?: string | null
          reviewed_at?: string | null
          status?: string
          title?: string | null
        }
        Update: {
          author_name?: string
          booking_id?: string
          comment?: string
          created_at?: string
          guest_id?: string
          id?: string
          property_id?: string
          rating?: number
          reply?: string | null
          reviewed_at?: string | null
          status?: string
          title?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "property_reviews_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: true
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "property_reviews_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      property_tax_details: {
        Row: {
          created_at: string
          legal_name: string | null
          property_id: string
          small_business: boolean
          tax_number: string
          updated_at: string
          vat_id: string | null
          vies_checked_at: string | null
          vies_name: string | null
          vies_valid: boolean | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          legal_name?: string | null
          property_id: string
          small_business?: boolean
          tax_number: string
          updated_at?: string
          vat_id?: string | null
          vies_checked_at?: string | null
          vies_name?: string | null
          vies_valid?: boolean | null
        }
        Update: {
          created_at?: string
          legal_name?: string | null
          property_id?: string
          small_business?: boolean
          tax_number?: string
          updated_at?: string
          vat_id?: string | null
          vies_checked_at?: string | null
          vies_name?: string | null
          vies_valid?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "property_tax_details_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: true
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      property_transit_links: {
        Row: {
          created_at: string
          id: string
          kind: string
          label: string
          note: string | null
          property_id: string
          sort_order: number
          url: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind?: string
          label: string
          note?: string | null
          property_id: string
          sort_order?: number
          url?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          label?: string
          note?: string | null
          property_id?: string
          sort_order?: number
          url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "property_transit_links_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      rate_plans: {
        Row: {
          active: boolean
          breakfast_included: boolean
          created_at: string
          description: string | null
          free_cancellation: boolean
          id: string
          name: string
          price_adjustment: number
          property_id: string
          room_id: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          breakfast_included?: boolean
          created_at?: string
          description?: string | null
          free_cancellation?: boolean
          id?: string
          name: string
          price_adjustment?: number
          property_id: string
          room_id?: string | null
        }
        Update: {
          active?: boolean
          breakfast_included?: boolean
          created_at?: string
          description?: string | null
          free_cancellation?: boolean
          id?: string
          name?: string
          price_adjustment?: number
          property_id?: string
          room_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "rate_plans_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rate_plans_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      rooms: {
        Row: {
          active: boolean
          base_price: number
          capacity: number
          created_at: string
          description: string | null
          gallery_captions: string[]
          gallery_paths: string[]
          id: string
          image_path: string | null
          name: string
          property_id: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          base_price?: number
          capacity?: number
          created_at?: string
          description?: string | null
          gallery_captions?: string[]
          gallery_paths?: string[]
          id?: string
          image_path?: string | null
          name: string
          property_id: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          base_price?: number
          capacity?: number
          created_at?: string
          description?: string | null
          gallery_captions?: string[]
          gallery_paths?: string[]
          id?: string
          image_path?: string | null
          name?: string
          property_id?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rooms_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_roles: {
        Row: {
          created_at: string
          granted_by: string | null
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          granted_by?: string | null
          role: string
          user_id: string
        }
        Update: {
          created_at?: string
          granted_by?: string | null
          role?: string
          user_id?: string
        }
        Relationships: []
      }
      support_messages: {
        Row: {
          body: string
          created_at: string
          id: string
          sender_id: string
          sender_role: string
          ticket_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          sender_id: string
          sender_role: string
          ticket_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          sender_id?: string
          sender_role?: string
          ticket_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_messages_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "support_tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      support_tickets: {
        Row: {
          category: string
          created_at: string
          id: string
          owner_id: string
          property_id: string | null
          status: string
          subject: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          id?: string
          owner_id: string
          property_id?: string | null
          status?: string
          subject: string
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          owner_id?: string
          property_id?: string | null
          status?: string
          subject?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_tickets_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      table_reservations: {
        Row: {
          checked_in_at: string | null
          checked_out_at: string | null
          checkin_token: string
          created_at: string
          created_by: string
          guest_email: string
          guest_id: string | null
          guest_name: string
          guest_phone: string | null
          id: string
          note: string | null
          party_size: number
          property_id: string
          reservation_date: string
          start_time: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          checked_in_at?: string | null
          checked_out_at?: string | null
          checkin_token?: string
          created_at?: string
          created_by?: string
          guest_email: string
          guest_id?: string | null
          guest_name: string
          guest_phone?: string | null
          id?: string
          note?: string | null
          party_size: number
          property_id: string
          reservation_date: string
          start_time: string
          status?: string
          updated_at?: string
        }
        Update: {
          checked_in_at?: string | null
          checked_out_at?: string | null
          checkin_token?: string
          created_at?: string
          created_by?: string
          guest_email?: string
          guest_id?: string | null
          guest_name?: string
          guest_phone?: string | null
          id?: string
          note?: string | null
          party_size?: number
          property_id?: string
          reservation_date?: string
          start_time?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "table_reservations_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: string
          user_id?: string
        }
        Relationships: []
      }
      wellness_offers: {
        Row: {
          active: boolean
          category: string
          created_at: string
          description: string | null
          duration_minutes: number | null
          id: string
          image_path: string | null
          name: string
          price: number | null
          property_id: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          category?: string
          created_at?: string
          description?: string | null
          duration_minutes?: number | null
          id?: string
          image_path?: string | null
          name: string
          price?: number | null
          property_id: string
          sort_order?: number
        }
        Update: {
          active?: boolean
          category?: string
          created_at?: string
          description?: string | null
          duration_minutes?: number | null
          id?: string
          image_path?: string | null
          name?: string
          price?: number | null
          property_id?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "wellness_offers_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      can_manage_property_media: { Args: { _folder: string }; Returns: boolean }
      guest_email_blocked: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      guest_rate_ok: { Args: { _kind: string }; Returns: boolean }
      has_role: { Args: { _role: string }; Returns: boolean }
      has_staff_role: { Args: { _role: string }; Returns: boolean }
      is_operator: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_stay_blocked: {
        Args: {
          _check_in: string
          _check_out: string
          _property_id: string
          _room_id: string
        }
        Returns: boolean
      }
      reservation_fits: {
        Args: {
          _date: string
          _party: number
          _property: string
          _time: string
        }
        Returns: boolean
      }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
