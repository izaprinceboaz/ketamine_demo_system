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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      appointments: {
        Row: {
          admin_note: string | null
          clinician_id: string
          created_at: string
          created_by: string | null
          id: string
          is_urgent: boolean
          patient_id: string
          rescheduled_from_id: string | null
          scheduled_at: string
          service: Database["public"]["Enums"]["service_type"]
          status: Database["public"]["Enums"]["appointment_status"]
          status_recorded_at: string | null
          status_recorded_by: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          clinician_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_urgent?: boolean
          patient_id: string
          rescheduled_from_id?: string | null
          scheduled_at: string
          service: Database["public"]["Enums"]["service_type"]
          status?: Database["public"]["Enums"]["appointment_status"]
          status_recorded_at?: string | null
          status_recorded_by?: string | null
          updated_at?: string
        }
        Update: {
          admin_note?: string | null
          clinician_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_urgent?: boolean
          patient_id?: string
          rescheduled_from_id?: string | null
          scheduled_at?: string
          service?: Database["public"]["Enums"]["service_type"]
          status?: Database["public"]["Enums"]["appointment_status"]
          status_recorded_at?: string | null
          status_recorded_by?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointments_clinician_id_fkey"
            columns: ["clinician_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "v_patient_progress"
            referencedColumns: ["patient_id"]
          },
          {
            foreignKeyName: "appointments_rescheduled_from_id_fkey"
            columns: ["rescheduled_from_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_rescheduled_from_id_fkey"
            columns: ["rescheduled_from_id"]
            isOneToOne: false
            referencedRelation: "v_appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_rescheduled_from_id_fkey"
            columns: ["rescheduled_from_id"]
            isOneToOne: false
            referencedRelation: "v_patient_progress"
            referencedColumns: ["evaluation_id"]
          },
        ]
      }
      audit_log: {
        Row: {
          action: string
          changed_at: string
          changed_by: string | null
          id: number
          new_data: Json | null
          old_data: Json | null
          record_id: string
          table_name: string
        }
        ComputedFields: never
        Insert: {
          action: string
          changed_at?: string
          changed_by?: string | null
          id?: never
          new_data?: Json | null
          old_data?: Json | null
          record_id: string
          table_name: string
        }
        Update: {
          action?: string
          changed_at?: string
          changed_by?: string | null
          id?: never
          new_data?: Json | null
          old_data?: Json | null
          record_id?: string
          table_name?: string
        }
        Relationships: []
      }
      follow_ups: {
        Row: {
          contacted_on: string
          created_at: string
          created_by: string | null
          evaluation_id: string
          id: string
          note: string | null
          outcome: Database["public"]["Enums"]["follow_up_outcome"]
          patient_id: string
        }
        ComputedFields: never
        Insert: {
          contacted_on: string
          created_at?: string
          created_by?: string | null
          evaluation_id: string
          id?: string
          note?: string | null
          outcome: Database["public"]["Enums"]["follow_up_outcome"]
          patient_id: string
        }
        Update: {
          contacted_on?: string
          created_at?: string
          created_by?: string | null
          evaluation_id?: string
          id?: string
          note?: string | null
          outcome?: Database["public"]["Enums"]["follow_up_outcome"]
          patient_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "follow_ups_evaluation_id_fkey"
            columns: ["evaluation_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "follow_ups_evaluation_id_fkey"
            columns: ["evaluation_id"]
            isOneToOne: false
            referencedRelation: "v_appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "follow_ups_evaluation_id_fkey"
            columns: ["evaluation_id"]
            isOneToOne: false
            referencedRelation: "v_patient_progress"
            referencedColumns: ["evaluation_id"]
          },
          {
            foreignKeyName: "follow_ups_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "follow_ups_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "v_patient_progress"
            referencedColumns: ["patient_id"]
          },
        ]
      }
      patients: {
        Row: {
          care_status: Database["public"]["Enums"]["care_status"]
          clinic_number: number
          created_at: string
          created_by: string | null
          date_of_birth: string
          emergency_contact: string | null
          full_name: string
          gender: string
          id: string
          mrn: string
          national_id: string | null
          nationality: string
          phone: string | null
          referral_source: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          care_status?: Database["public"]["Enums"]["care_status"]
          clinic_number?: never
          created_at?: string
          created_by?: string | null
          date_of_birth: string
          emergency_contact?: string | null
          full_name: string
          gender: string
          id?: string
          mrn: string
          national_id?: string | null
          nationality: string
          phone?: string | null
          referral_source?: string | null
          updated_at?: string
        }
        Update: {
          care_status?: Database["public"]["Enums"]["care_status"]
          clinic_number?: never
          created_at?: string
          created_by?: string | null
          date_of_birth?: string
          emergency_contact?: string | null
          full_name?: string
          gender?: string
          id?: string
          mrn?: string
          national_id?: string | null
          nationality?: string
          phone?: string | null
          referral_source?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      staff: {
        Row: {
          active: boolean
          created_at: string
          full_name: string
          holds_admin_role: boolean
          id: string
          is_center_head: boolean
          role: Database["public"]["Enums"]["staff_role"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          full_name: string
          holds_admin_role?: boolean
          id?: string
          is_center_head?: boolean
          role: Database["public"]["Enums"]["staff_role"]
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          full_name?: string
          holds_admin_role?: boolean
          id?: string
          is_center_head?: boolean
          role?: Database["public"]["Enums"]["staff_role"]
          updated_at?: string
        }
        Relationships: []
      }
      user_profiles: {
        Row: {
          active: boolean
          app_role: Database["public"]["Enums"]["app_role"]
          created_at: string
          staff_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          app_role: Database["public"]["Enums"]["app_role"]
          created_at?: string
          staff_id?: string | null
          user_id: string
        }
        Update: {
          active?: boolean
          app_role?: Database["public"]["Enums"]["app_role"]
          created_at?: string
          staff_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_profiles_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      v_appointments: {
        Row: {
          admin_note: string | null
          awaiting_confirmation: boolean | null
          care_status: Database["public"]["Enums"]["care_status"] | null
          clinic_number: number | null
          clinician_id: string | null
          clinician_name: string | null
          clinician_role: Database["public"]["Enums"]["staff_role"] | null
          created_at: string | null
          created_by: string | null
          id: string | null
          is_booster: boolean | null
          is_urgent: boolean | null
          local_date: string | null
          mrn: string | null
          patient_id: string | null
          patient_name: string | null
          rescheduled_from_id: string | null
          scheduled_at: string | null
          service: Database["public"]["Enums"]["service_type"] | null
          session_number: number | null
          status: Database["public"]["Enums"]["appointment_status"] | null
          status_recorded_at: string | null
          status_recorded_by: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "appointments_clinician_id_fkey"
            columns: ["clinician_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "v_patient_progress"
            referencedColumns: ["patient_id"]
          },
          {
            foreignKeyName: "appointments_rescheduled_from_id_fkey"
            columns: ["rescheduled_from_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_rescheduled_from_id_fkey"
            columns: ["rescheduled_from_id"]
            isOneToOne: false
            referencedRelation: "v_appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_rescheduled_from_id_fkey"
            columns: ["rescheduled_from_id"]
            isOneToOne: false
            referencedRelation: "v_patient_progress"
            referencedColumns: ["evaluation_id"]
          },
        ]
      }
      v_patient_progress: {
        Row: {
          boosters_completed: number | null
          care_status: Database["public"]["Enums"]["care_status"] | null
          clinic_number: number | null
          evaluation_booked_at: string | null
          evaluation_completed_at: string | null
          evaluation_id: string | null
          evaluation_status: string | null
          evaluation_target_date: string | null
          follow_up_due_on: string | null
          follow_up_status: string | null
          full_name: string | null
          initial_infusions_completed: number | null
          integrations_completed: number | null
          last_follow_up_on: string | null
          last_follow_up_outcome:
            | Database["public"]["Enums"]["follow_up_outcome"]
            | null
          mrn: string | null
          next_infusion_at: string | null
          patient_id: string | null
          sixth_infusion_at: string | null
          third_integration_at: string | null
          unconfirmed_past_infusions: number | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      current_app_role: {
        Args: Record<PropertyKey, never>
        Returns: Database["public"]["Enums"]["app_role"]
      }
    }
    Enums: {
      app_role: "receptionist" | "administrator" | "operations_manager"
      appointment_status: "booked" | "completed" | "missed" | "cancelled"
      care_status: "active" | "discontinued" | "discharged"
      follow_up_outcome:
        | "doing_well"
        | "needs_clinical_review"
        | "booster_requested"
        | "not_reached"
        | "declined"
      service_type:
        | "psychiatric_consultation"
        | "psychologist_consultation"
        | "ketamine_preparation"
        | "ketamine_infusion"
        | "somatic_experience"
        | "integration"
        | "psychiatric_evaluation"
      staff_role:
        | "psychiatrist"
        | "psychologist"
        | "general_practitioner"
        | "nurse"
        | "receptionist"
        | "cashier"
        | "operations_manager"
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
      app_role: ["receptionist", "administrator", "operations_manager"],
      appointment_status: ["booked", "completed", "missed", "cancelled"],
      care_status: ["active", "discontinued", "discharged"],
      follow_up_outcome: [
        "doing_well",
        "needs_clinical_review",
        "booster_requested",
        "not_reached",
        "declined",
      ],
      service_type: [
        "psychiatric_consultation",
        "psychologist_consultation",
        "ketamine_preparation",
        "ketamine_infusion",
        "somatic_experience",
        "integration",
        "psychiatric_evaluation",
      ],
      staff_role: [
        "psychiatrist",
        "psychologist",
        "general_practitioner",
        "nurse",
        "receptionist",
        "cashier",
        "operations_manager",
      ],
    },
  },
} as const
