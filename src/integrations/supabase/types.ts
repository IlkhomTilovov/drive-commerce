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
          product_id: string
          purchase_price: number | null
          quantity: number
          reason: Database["public"]["Enums"]["stock_out_reason"] | null
          reason_in: Database["public"]["Enums"]["stock_in_reason"] | null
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
          product_id: string
          purchase_price?: number | null
          quantity: number
          reason?: Database["public"]["Enums"]["stock_out_reason"] | null
          reason_in?: Database["public"]["Enums"]["stock_in_reason"] | null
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
          product_id?: string
          purchase_price?: number | null
          quantity?: number
          reason?: Database["public"]["Enums"]["stock_out_reason"] | null
          reason_in?: Database["public"]["Enums"]["stock_in_reason"] | null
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
          {
            foreignKeyName: "stock_movements_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products_public"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      products_public: {
        Row: {
          brand_id: string | null
          category_id: string | null
          created_at: string | null
          description_en: string | null
          description_ru: string | null
          description_uz: string | null
          id: string | null
          images: string[] | null
          in_stock: boolean | null
          is_active: boolean | null
          name_en: string | null
          name_ru: string | null
          name_uz: string | null
          selling_price: number | null
          seo_description_en: string | null
          seo_description_ru: string | null
          seo_description_uz: string | null
          seo_title_en: string | null
          seo_title_ru: string | null
          seo_title_uz: string | null
          sku: string | null
          slug: string | null
          updated_at: string | null
        }
        Insert: {
          brand_id?: string | null
          category_id?: string | null
          created_at?: string | null
          description_en?: string | null
          description_ru?: string | null
          description_uz?: string | null
          id?: string | null
          images?: string[] | null
          in_stock?: never
          is_active?: boolean | null
          name_en?: string | null
          name_ru?: string | null
          name_uz?: string | null
          selling_price?: number | null
          seo_description_en?: string | null
          seo_description_ru?: string | null
          seo_description_uz?: string | null
          seo_title_en?: string | null
          seo_title_ru?: string | null
          seo_title_uz?: string | null
          sku?: string | null
          slug?: string | null
          updated_at?: string | null
        }
        Update: {
          brand_id?: string | null
          category_id?: string | null
          created_at?: string | null
          description_en?: string | null
          description_ru?: string | null
          description_uz?: string | null
          id?: string | null
          images?: string[] | null
          in_stock?: never
          is_active?: boolean | null
          name_en?: string | null
          name_ru?: string | null
          name_uz?: string | null
          selling_price?: number | null
          seo_description_en?: string | null
          seo_description_ru?: string | null
          seo_description_uz?: string | null
          seo_title_en?: string | null
          seo_title_ru?: string | null
          seo_title_uz?: string | null
          sku?: string | null
          slug?: string | null
          updated_at?: string | null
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
    }
    Functions: {
      has_admin_role: { Args: { _user_id: string }; Returns: boolean }
    }
    Enums: {
      app_role: "admin" | "moderator"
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
      app_role: ["admin", "moderator"],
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
