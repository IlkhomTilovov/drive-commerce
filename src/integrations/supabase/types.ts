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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      admin_audit_log: {
        Row: {
          action: string
          created_at: string
          details: Json | null
          id: string
          performed_by: string | null
          target_user_id: string | null
        }
        Insert: {
          action: string
          created_at?: string
          details?: Json | null
          id?: string
          performed_by?: string | null
          target_user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          details?: Json | null
          id?: string
          performed_by?: string | null
          target_user_id?: string | null
        }
        Relationships: []
      }
      admin_profiles: {
        Row: {
          created_at: string
          created_by: string | null
          full_name: string
          id: string
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          full_name: string
          id?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          full_name?: string
          id?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      admin_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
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
      brands: {
        Row: {
          created_at: string
          description_en: string | null
          description_ru: string | null
          description_uz: string | null
          id: string
          is_active: boolean
          is_indexable: boolean
          logo_url: string | null
          name_en: string
          name_ru: string
          name_uz: string
          seo_description_en: string | null
          seo_description_ru: string | null
          seo_description_uz: string | null
          seo_title_en: string | null
          seo_title_ru: string | null
          seo_title_uz: string | null
          slug: string
          sort_order: number | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          description_en?: string | null
          description_ru?: string | null
          description_uz?: string | null
          id?: string
          is_active?: boolean
          is_indexable?: boolean
          logo_url?: string | null
          name_en: string
          name_ru: string
          name_uz: string
          seo_description_en?: string | null
          seo_description_ru?: string | null
          seo_description_uz?: string | null
          seo_title_en?: string | null
          seo_title_ru?: string | null
          seo_title_uz?: string | null
          slug: string
          sort_order?: number | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          description_en?: string | null
          description_ru?: string | null
          description_uz?: string | null
          id?: string
          is_active?: boolean
          is_indexable?: boolean
          logo_url?: string | null
          name_en?: string
          name_ru?: string
          name_uz?: string
          seo_description_en?: string | null
          seo_description_ru?: string | null
          seo_description_uz?: string | null
          seo_title_en?: string | null
          seo_title_ru?: string | null
          seo_title_uz?: string | null
          slug?: string
          sort_order?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      categories: {
        Row: {
          brand_id: string
          created_at: string
          description_en: string | null
          description_ru: string | null
          description_uz: string | null
          id: string
          image_url: string | null
          is_active: boolean
          is_indexable: boolean
          name_en: string
          name_ru: string
          name_uz: string
          seo_description_en: string | null
          seo_description_ru: string | null
          seo_description_uz: string | null
          seo_title_en: string | null
          seo_title_ru: string | null
          seo_title_uz: string | null
          slug: string
          sort_order: number | null
          updated_at: string
        }
        Insert: {
          brand_id: string
          created_at?: string
          description_en?: string | null
          description_ru?: string | null
          description_uz?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          is_indexable?: boolean
          name_en: string
          name_ru: string
          name_uz: string
          seo_description_en?: string | null
          seo_description_ru?: string | null
          seo_description_uz?: string | null
          seo_title_en?: string | null
          seo_title_ru?: string | null
          seo_title_uz?: string | null
          slug: string
          sort_order?: number | null
          updated_at?: string
        }
        Update: {
          brand_id?: string
          created_at?: string
          description_en?: string | null
          description_ru?: string | null
          description_uz?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          is_indexable?: boolean
          name_en?: string
          name_ru?: string
          name_uz?: string
          seo_description_en?: string | null
          seo_description_ru?: string | null
          seo_description_uz?: string | null
          seo_title_en?: string | null
          seo_title_ru?: string | null
          seo_title_uz?: string | null
          slug?: string
          sort_order?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "categories_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_audit_log: {
        Row: {
          action: string
          changed_fields: string[] | null
          created_at: string
          customer_id: string
          id: string
          new_data: Json | null
          old_data: Json | null
          performed_by: string | null
        }
        Insert: {
          action: string
          changed_fields?: string[] | null
          created_at?: string
          customer_id: string
          id?: string
          new_data?: Json | null
          old_data?: Json | null
          performed_by?: string | null
        }
        Update: {
          action?: string
          changed_fields?: string[] | null
          created_at?: string
          customer_id?: string
          id?: string
          new_data?: Json | null
          old_data?: Json | null
          performed_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "customer_audit_log_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      customers: {
        Row: {
          address: string | null
          city: string | null
          created_at: string
          created_by: string | null
          credit_limit: number | null
          date_of_birth: string | null
          email: string | null
          full_name: string
          guarantor_address: string | null
          guarantor_full_name: string | null
          guarantor_phone: string | null
          housing_type: string | null
          id: string
          initial_payment_percentage: number | null
          max_credit_duration_months: number | null
          monthly_income: number | null
          notes: string | null
          passport_issue_date: string | null
          passport_issuing_authority: string | null
          passport_number: string | null
          passport_series: string | null
          phone: string
          position: string | null
          remaining_debt: number
          risk_level: string | null
          role: string | null
          secondary_phone: string | null
          sms_verified: boolean | null
          status: string
          total_debt: number
          total_paid: number
          updated_at: string
          updated_by: string | null
          user_id: string | null
          workplace: string | null
        }
        Insert: {
          address?: string | null
          city?: string | null
          created_at?: string
          created_by?: string | null
          credit_limit?: number | null
          date_of_birth?: string | null
          email?: string | null
          full_name: string
          guarantor_address?: string | null
          guarantor_full_name?: string | null
          guarantor_phone?: string | null
          housing_type?: string | null
          id?: string
          initial_payment_percentage?: number | null
          max_credit_duration_months?: number | null
          monthly_income?: number | null
          notes?: string | null
          passport_issue_date?: string | null
          passport_issuing_authority?: string | null
          passport_number?: string | null
          passport_series?: string | null
          phone: string
          position?: string | null
          remaining_debt?: number
          risk_level?: string | null
          role?: string | null
          secondary_phone?: string | null
          sms_verified?: boolean | null
          status?: string
          total_debt?: number
          total_paid?: number
          updated_at?: string
          updated_by?: string | null
          user_id?: string | null
          workplace?: string | null
        }
        Update: {
          address?: string | null
          city?: string | null
          created_at?: string
          created_by?: string | null
          credit_limit?: number | null
          date_of_birth?: string | null
          email?: string | null
          full_name?: string
          guarantor_address?: string | null
          guarantor_full_name?: string | null
          guarantor_phone?: string | null
          housing_type?: string | null
          id?: string
          initial_payment_percentage?: number | null
          max_credit_duration_months?: number | null
          monthly_income?: number | null
          notes?: string | null
          passport_issue_date?: string | null
          passport_issuing_authority?: string | null
          passport_number?: string | null
          passport_series?: string | null
          phone?: string
          position?: string | null
          remaining_debt?: number
          risk_level?: string | null
          role?: string | null
          secondary_phone?: string | null
          sms_verified?: boolean | null
          status?: string
          total_debt?: number
          total_paid?: number
          updated_at?: string
          updated_by?: string | null
          user_id?: string | null
          workplace?: string | null
        }
        Relationships: []
      }
      expenses: {
        Row: {
          amount: number
          confirmed_at: string | null
          confirmed_by: string | null
          created_at: string
          created_by: string | null
          description: string
          expense_date: string
          expense_type: Database["public"]["Enums"]["expense_type"]
          id: string
          payment_method: Database["public"]["Enums"]["payment_method_type"]
          status: Database["public"]["Enums"]["expense_status"]
          updated_at: string
        }
        Insert: {
          amount: number
          confirmed_at?: string | null
          confirmed_by?: string | null
          created_at?: string
          created_by?: string | null
          description: string
          expense_date?: string
          expense_type: Database["public"]["Enums"]["expense_type"]
          id?: string
          payment_method?: Database["public"]["Enums"]["payment_method_type"]
          status?: Database["public"]["Enums"]["expense_status"]
          updated_at?: string
        }
        Update: {
          amount?: number
          confirmed_at?: string | null
          confirmed_by?: string | null
          created_at?: string
          created_by?: string | null
          description?: string
          expense_date?: string
          expense_type?: Database["public"]["Enums"]["expense_type"]
          id?: string
          payment_method?: Database["public"]["Enums"]["payment_method_type"]
          status?: Database["public"]["Enums"]["expense_status"]
          updated_at?: string
        }
        Relationships: []
      }
      nasiya_audit_log: {
        Row: {
          action: string
          created_at: string
          entity_id: string
          entity_type: string
          id: string
          new_data: Json | null
          old_data: Json | null
          performed_by: string | null
        }
        Insert: {
          action: string
          created_at?: string
          entity_id: string
          entity_type: string
          id?: string
          new_data?: Json | null
          old_data?: Json | null
          performed_by?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          entity_id?: string
          entity_type?: string
          id?: string
          new_data?: Json | null
          old_data?: Json | null
          performed_by?: string | null
        }
        Relationships: []
      }
      nasiya_contracts: {
        Row: {
          cancellation_reason: string | null
          cancelled_at: string | null
          cancelled_by: string | null
          contract_number: string
          created_at: string
          created_by: string | null
          customer_id: string
          duration_months: number
          end_date: string
          id: string
          initial_payment: number
          monthly_payment: number
          notes: string | null
          order_id: string | null
          refundable_amount: number | null
          remaining_amount: number
          start_date: string
          status: string
          total_amount: number
          updated_at: string
        }
        Insert: {
          cancellation_reason?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          contract_number: string
          created_at?: string
          created_by?: string | null
          customer_id: string
          duration_months?: number
          end_date: string
          id?: string
          initial_payment?: number
          monthly_payment: number
          notes?: string | null
          order_id?: string | null
          refundable_amount?: number | null
          remaining_amount: number
          start_date?: string
          status?: string
          total_amount: number
          updated_at?: string
        }
        Update: {
          cancellation_reason?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          contract_number?: string
          created_at?: string
          created_by?: string | null
          customer_id?: string
          duration_months?: number
          end_date?: string
          id?: string
          initial_payment?: number
          monthly_payment?: number
          notes?: string | null
          order_id?: string | null
          refundable_amount?: number | null
          remaining_amount?: number
          start_date?: string
          status?: string
          total_amount?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "nasiya_contracts_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nasiya_contracts_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      nasiya_payments: {
        Row: {
          amount: number
          confirmed_at: string | null
          confirmed_by: string | null
          contract_id: string
          created_at: string
          customer_id: string
          id: string
          notes: string | null
          payment_method: string
          status: string
        }
        Insert: {
          amount: number
          confirmed_at?: string | null
          confirmed_by?: string | null
          contract_id: string
          created_at?: string
          customer_id: string
          id?: string
          notes?: string | null
          payment_method?: string
          status?: string
        }
        Update: {
          amount?: number
          confirmed_at?: string | null
          confirmed_by?: string | null
          contract_id?: string
          created_at?: string
          customer_id?: string
          id?: string
          notes?: string | null
          payment_method?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "nasiya_payments_contract_id_fkey"
            columns: ["contract_id"]
            isOneToOne: false
            referencedRelation: "nasiya_contracts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nasiya_payments_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          created_at: string
          id: string
          order_id: string
          price: number
          product_id: string
          product_name: string
          product_sku: string
          purchase_price: number
          quantity: number
          subtotal: number
        }
        Insert: {
          created_at?: string
          id?: string
          order_id: string
          price: number
          product_id: string
          product_name: string
          product_sku: string
          purchase_price?: number
          quantity?: number
          subtotal: number
        }
        Update: {
          created_at?: string
          id?: string
          order_id?: string
          price?: number
          product_id?: string
          product_name?: string
          product_sku?: string
          purchase_price?: number
          quantity?: number
          subtotal?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          address: string | null
          city: string | null
          comment: string | null
          created_at: string
          customer_id: string | null
          customer_name: string
          delivery_type: string
          email: string | null
          id: string
          payment_method: string | null
          phone: string
          status: string
          total_amount: number
          updated_at: string
        }
        Insert: {
          address?: string | null
          city?: string | null
          comment?: string | null
          created_at?: string
          customer_id?: string | null
          customer_name: string
          delivery_type?: string
          email?: string | null
          id?: string
          payment_method?: string | null
          phone: string
          status?: string
          total_amount?: number
          updated_at?: string
        }
        Update: {
          address?: string | null
          city?: string | null
          comment?: string | null
          created_at?: string
          customer_id?: string | null
          customer_name?: string
          delivery_type?: string
          email?: string | null
          id?: string
          payment_method?: string | null
          phone?: string
          status?: string
          total_amount?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_schedule: {
        Row: {
          amount: number
          contract_id: string
          created_at: string
          due_date: string
          id: string
          paid_amount: number
          paid_at: string | null
          status: string
        }
        Insert: {
          amount: number
          contract_id: string
          created_at?: string
          due_date: string
          id?: string
          paid_amount?: number
          paid_at?: string | null
          status?: string
        }
        Update: {
          amount?: number
          contract_id?: string
          created_at?: string
          due_date?: string
          id?: string
          paid_amount?: number
          paid_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_schedule_contract_id_fkey"
            columns: ["contract_id"]
            isOneToOne: false
            referencedRelation: "nasiya_contracts"
            referencedColumns: ["id"]
          },
        ]
      }
      product_returns: {
        Row: {
          created_at: string
          id: string
          order_id: string
          order_item_id: string
          processed_at: string | null
          processed_by: string | null
          product_id: string
          quantity: number
          reason: string
          reason_details: string | null
          return_amount: number
          status: string
        }
        Insert: {
          created_at?: string
          id?: string
          order_id: string
          order_item_id: string
          processed_at?: string | null
          processed_by?: string | null
          product_id: string
          quantity?: number
          reason: string
          reason_details?: string | null
          return_amount: number
          status?: string
        }
        Update: {
          created_at?: string
          id?: string
          order_id?: string
          order_item_id?: string
          processed_at?: string | null
          processed_by?: string | null
          product_id?: string
          quantity?: number
          reason?: string
          reason_details?: string | null
          return_amount?: number
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_returns_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_returns_order_item_id_fkey"
            columns: ["order_item_id"]
            isOneToOne: false
            referencedRelation: "order_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_returns_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          brand_id: string
          category_id: string
          created_at: string
          description_en: string | null
          description_ru: string | null
          description_uz: string | null
          id: string
          images: string[] | null
          is_active: boolean
          min_stock_level: number
          name_en: string
          name_ru: string
          name_uz: string
          purchase_price: number
          quantity: number
          selling_price: number
          seo_description_en: string | null
          seo_description_ru: string | null
          seo_description_uz: string | null
          seo_title_en: string | null
          seo_title_ru: string | null
          seo_title_uz: string | null
          sku: string
          slug: string
          updated_at: string
        }
        Insert: {
          brand_id: string
          category_id: string
          created_at?: string
          description_en?: string | null
          description_ru?: string | null
          description_uz?: string | null
          id?: string
          images?: string[] | null
          is_active?: boolean
          min_stock_level?: number
          name_en: string
          name_ru: string
          name_uz: string
          purchase_price?: number
          quantity?: number
          selling_price?: number
          seo_description_en?: string | null
          seo_description_ru?: string | null
          seo_description_uz?: string | null
          seo_title_en?: string | null
          seo_title_ru?: string | null
          seo_title_uz?: string | null
          sku: string
          slug: string
          updated_at?: string
        }
        Update: {
          brand_id?: string
          category_id?: string
          created_at?: string
          description_en?: string | null
          description_ru?: string | null
          description_uz?: string | null
          id?: string
          images?: string[] | null
          is_active?: boolean
          min_stock_level?: number
          name_en?: string
          name_ru?: string
          name_uz?: string
          purchase_price?: number
          quantity?: number
          selling_price?: number
          seo_description_en?: string | null
          seo_description_ru?: string | null
          seo_description_uz?: string | null
          seo_title_en?: string | null
          seo_title_ru?: string | null
          seo_title_uz?: string | null
          sku?: string
          slug?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      site_content: {
        Row: {
          content_en: string | null
          content_key: string
          content_ru: string | null
          content_type: string | null
          content_uz: string | null
          id: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          content_en?: string | null
          content_key: string
          content_ru?: string | null
          content_type?: string | null
          content_uz?: string | null
          id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          content_en?: string | null
          content_key?: string
          content_ru?: string | null
          content_type?: string | null
          content_uz?: string | null
          id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      stock_movements: {
        Row: {
          comment: string | null
          created_at: string
          created_by: string | null
          document_number: string | null
          id: string
          movement_type: Database["public"]["Enums"]["stock_movement_type"]
          paid_amount: number | null
          payment_status: string | null
          product_id: string
          purchase_price: number | null
          quantity: number
          reason: Database["public"]["Enums"]["stock_out_reason"] | null
          reason_in: Database["public"]["Enums"]["stock_in_reason"] | null
          remaining_debt: number | null
          selling_price: number | null
          stock_date: string | null
          supplier: string | null
          total_amount: number | null
        }
        Insert: {
          comment?: string | null
          created_at?: string
          created_by?: string | null
          document_number?: string | null
          id?: string
          movement_type: Database["public"]["Enums"]["stock_movement_type"]
          paid_amount?: number | null
          payment_status?: string | null
          product_id: string
          purchase_price?: number | null
          quantity: number
          reason?: Database["public"]["Enums"]["stock_out_reason"] | null
          reason_in?: Database["public"]["Enums"]["stock_in_reason"] | null
          remaining_debt?: number | null
          selling_price?: number | null
          stock_date?: string | null
          supplier?: string | null
          total_amount?: number | null
        }
        Update: {
          comment?: string | null
          created_at?: string
          created_by?: string | null
          document_number?: string | null
          id?: string
          movement_type?: Database["public"]["Enums"]["stock_movement_type"]
          paid_amount?: number | null
          payment_status?: string | null
          product_id?: string
          purchase_price?: number | null
          quantity?: number
          reason?: Database["public"]["Enums"]["stock_out_reason"] | null
          reason_in?: Database["public"]["Enums"]["stock_in_reason"] | null
          remaining_debt?: number | null
          selling_price?: number | null
          stock_date?: string | null
          supplier?: string | null
          total_amount?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "stock_movements_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      telegram_settings: {
        Row: {
          bot_token: string | null
          chat_id: string | null
          id: string
          is_enabled: boolean | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          bot_token?: string | null
          chat_id?: string | null
          id?: string
          is_enabled?: boolean | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          bot_token?: string | null
          chat_id?: string | null
          id?: string
          is_enabled?: boolean | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      cancel_nasiya_contract: {
        Args: {
          p_cancellation_reason: string
          p_cancelled_by: string
          p_contract_id: string
        }
        Returns: Json
      }
      check_overdue_contracts: { Args: never; Returns: undefined }
      generate_contract_number: { Args: never; Returns: string }
      get_order_items_with_profit: {
        Args: { p_order_id: string }
        Returns: {
          created_at: string
          id: string
          order_id: string
          price: number
          product_id: string
          product_name: string
          product_sku: string
          profit: number
          purchase_price: number
          quantity: number
          subtotal: number
        }[]
      }
      get_public_products: {
        Args: never
        Returns: {
          brand_id: string
          category_id: string
          created_at: string
          description_en: string
          description_ru: string
          description_uz: string
          id: string
          images: string[]
          in_stock: boolean
          is_active: boolean
          name_en: string
          name_ru: string
          name_uz: string
          selling_price: number
          seo_description_en: string
          seo_description_ru: string
          seo_description_uz: string
          seo_title_en: string
          seo_title_ru: string
          seo_title_uz: string
          sku: string
          slug: string
          updated_at: string
        }[]
      }
      has_admin_role: { Args: { _user_id: string }; Returns: boolean }
      is_director: { Args: { _user_id: string }; Returns: boolean }
      is_seller: { Args: { _user_id: string }; Returns: boolean }
      is_super_admin: { Args: { _user_id: string }; Returns: boolean }
      is_warehouse_manager: { Args: { _user_id: string }; Returns: boolean }
    }
    Enums: {
      app_role: "admin" | "moderator" | "super_admin"
      expense_status: "pending" | "confirmed"
      expense_type:
        | "rent"
        | "salary"
        | "transport"
        | "advertising"
        | "utilities"
        | "other"
        | "tax"
        | "delivery"
        | "office_expenses"
        | "supplier_debt"
      payment_method_type: "cash" | "card" | "bank"
      stock_in_reason:
        | "supplier_purchase"
        | "returned_product"
        | "warehouse_refill"
        | "inventory_adjustment"
        | "other"
      stock_movement_type: "in" | "out"
      stock_out_reason: "sale" | "damaged" | "transfer" | "other"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      app_role: ["admin", "moderator", "super_admin"],
      expense_status: ["pending", "confirmed"],
      expense_type: [
        "rent",
        "salary",
        "transport",
        "advertising",
        "utilities",
        "other",
        "tax",
        "delivery",
        "office_expenses",
        "supplier_debt",
      ],
      payment_method_type: ["cash", "card", "bank"],
      stock_in_reason: [
        "supplier_purchase",
        "returned_product",
        "warehouse_refill",
        "inventory_adjustment",
        "other",
      ],
      stock_movement_type: ["in", "out"],
      stock_out_reason: ["sale", "damaged", "transfer", "other"],
    },
  },
} as const
