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
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      intervention_actions: {
        Row: {
          action_by: string
          action_role: string
          action_type: string
          created_at: string
          id: string
          remarks: string | null
          status: string
          student_id: string
        }
        Insert: {
          action_by: string
          action_role: string
          action_type: string
          created_at?: string
          id?: string
          remarks?: string | null
          status?: string
          student_id: string
        }
        Update: {
          action_by?: string
          action_role?: string
          action_type?: string
          created_at?: string
          id?: string
          remarks?: string | null
          status?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "intervention_actions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      interventions: {
        Row: {
          case_status: string
          date: string
          id: string
          notes: string
          officer: string
          status: string
          student_id: string
          type: string
        }
        Insert: {
          case_status?: string
          date: string
          id: string
          notes: string
          officer: string
          status: string
          student_id: string
          type: string
        }
        Update: {
          case_status?: string
          date?: string
          id?: string
          notes?: string
          officer?: string
          status?: string
          student_id?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "interventions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string
          emis_id: string | null
          id: string
          is_read: boolean
          link_url: string | null
          message: string
          risk_level: string | null
          risk_score: number | null
          school_name: string | null
          student_id: string | null
          student_name: string | null
          taluk: string | null
          target_role: string
          target_taluk: string | null
          title: string
          type: string
        }
        Insert: {
          created_at?: string
          emis_id?: string | null
          id?: string
          is_read?: boolean
          link_url?: string | null
          message: string
          risk_level?: string | null
          risk_score?: number | null
          school_name?: string | null
          student_id?: string | null
          student_name?: string | null
          taluk?: string | null
          target_role: string
          target_taluk?: string | null
          title: string
          type: string
        }
        Update: {
          created_at?: string
          emis_id?: string | null
          id?: string
          is_read?: boolean
          link_url?: string | null
          message?: string
          risk_level?: string | null
          risk_score?: number | null
          school_name?: string | null
          student_id?: string | null
          student_name?: string | null
          taluk?: string | null
          target_role?: string
          target_taluk?: string | null
          title?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      risk_predictions: {
        Row: {
          dropout_probability: number
          feature_importance: Json
          id: string
          model_accuracy: number
          precision_val: number
          recall: number
          risk_category: string
          risk_explanation: string
          student_id: string | null
        }
        Insert: {
          dropout_probability?: number
          feature_importance?: Json
          id?: string
          model_accuracy?: number
          precision_val?: number
          recall?: number
          risk_category: string
          risk_explanation?: string
          student_id?: string | null
        }
        Update: {
          dropout_probability?: number
          feature_importance?: Json
          id?: string
          model_accuracy?: number
          precision_val?: number
          recall?: number
          risk_category?: string
          risk_explanation?: string
          student_id?: string | null
        }
        Relationships: []
      }
      schools: {
        Row: {
          block: string
          id: string
          infrastructure_score: number
          name: string
          total_students: number
          total_teachers: number
          transport_availability: boolean
          type: string
        }
        Insert: {
          block: string
          id: string
          infrastructure_score?: number
          name: string
          total_students?: number
          total_teachers?: number
          transport_availability?: boolean
          type: string
        }
        Update: {
          block?: string
          id?: string
          infrastructure_score?: number
          name?: string
          total_students?: number
          total_teachers?: number
          transport_availability?: boolean
          type?: string
        }
        Relationships: []
      }
      students: {
        Row: {
          address: string
          age: number
          attendance_percentage: number
          block: string
          class: number
          community: string
          continuation_probability: number
          continuation_status: string
          current_marks_percentage: number
          distance_from_school: number
          dob: string
          dropout_flag: boolean
          dropout_reason: string | null
          email: string
          emis_id: string
          failed_subjects_count: number
          gender: string
          id: string
          mobile: string
          name: string
          parent_income_category: string
          parent_name: string
          parent_occupation: string
          present_days: number
          previous_year_result: string
          risk_category: string
          risk_factors: string[]
          risk_score: number
          school_id: string
          school_name: string
          section: string
          siblings: number
          single_parent: boolean
          total_working_days: number
          transport_facility: boolean
          tribal_status: boolean
        }
        Insert: {
          address: string
          age: number
          attendance_percentage: number
          block: string
          class: number
          community: string
          continuation_probability: number
          continuation_status: string
          current_marks_percentage: number
          distance_from_school: number
          dob: string
          dropout_flag?: boolean
          dropout_reason?: string | null
          email: string
          emis_id: string
          failed_subjects_count?: number
          gender: string
          id: string
          mobile: string
          name: string
          parent_income_category: string
          parent_name: string
          parent_occupation: string
          present_days: number
          previous_year_result: string
          risk_category: string
          risk_factors?: string[]
          risk_score: number
          school_id: string
          school_name: string
          section: string
          siblings?: number
          single_parent?: boolean
          total_working_days?: number
          transport_facility?: boolean
          tribal_status?: boolean
        }
        Update: {
          address?: string
          age?: number
          attendance_percentage?: number
          block?: string
          class?: number
          community?: string
          continuation_probability?: number
          continuation_status?: string
          current_marks_percentage?: number
          distance_from_school?: number
          dob?: string
          dropout_flag?: boolean
          dropout_reason?: string | null
          email?: string
          emis_id?: string
          failed_subjects_count?: number
          gender?: string
          id?: string
          mobile?: string
          name?: string
          parent_income_category?: string
          parent_name?: string
          parent_occupation?: string
          present_days?: number
          previous_year_result?: string
          risk_category?: string
          risk_factors?: string[]
          risk_score?: number
          school_id?: string
          school_name?: string
          section?: string
          siblings?: number
          single_parent?: boolean
          total_working_days?: number
          transport_facility?: boolean
          tribal_status?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "students_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      users: {
        Row: {
          block: string | null
          email: string
          id: string
          name: string
          role: string
          school: string | null
        }
        Insert: {
          block?: string | null
          email: string
          id: string
          name: string
          role: string
          school?: string | null
        }
        Update: {
          block?: string | null
          email?: string
          id?: string
          name?: string
          role?: string
          school?: string | null
        }
        Relationships: []
      }
      verification_documents: {
        Row: {
          comments: string | null
          created_at: string
          file_name: string | null
          file_url: string | null
          id: string
          status: string
          student_id: string
          submitted_by: string
          submitted_school: string | null
          submitted_taluk: string | null
          verification_type: string
        }
        Insert: {
          comments?: string | null
          created_at?: string
          file_name?: string | null
          file_url?: string | null
          id?: string
          status?: string
          student_id: string
          submitted_by: string
          submitted_school?: string | null
          submitted_taluk?: string | null
          verification_type: string
        }
        Update: {
          comments?: string | null
          created_at?: string
          file_name?: string | null
          file_url?: string | null
          id?: string
          status?: string
          student_id?: string
          submitted_by?: string
          submitted_school?: string | null
          submitted_taluk?: string | null
          verification_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "verification_documents_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
