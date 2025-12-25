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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      accounting_sync_status: {
        Row: {
          created_at: string
          deal_id: string | null
          error_message: string | null
          id: string
          last_sync_at: string | null
          metadata: Json | null
          provider: string
          records_synced: number | null
          status: string | null
          sync_type: string
        }
        Insert: {
          created_at?: string
          deal_id?: string | null
          error_message?: string | null
          id?: string
          last_sync_at?: string | null
          metadata?: Json | null
          provider: string
          records_synced?: number | null
          status?: string | null
          sync_type: string
        }
        Update: {
          created_at?: string
          deal_id?: string | null
          error_message?: string | null
          id?: string
          last_sync_at?: string | null
          metadata?: Json | null
          provider?: string
          records_synced?: number | null
          status?: string | null
          sync_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "accounting_sync_status_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "accounting_sync_status_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
        ]
      }
      aip_agent_sessions: {
        Row: {
          artifacts: Json | null
          created_at: string | null
          deal_id: string | null
          id: string
          query: string | null
          response: Json | null
          session_type: string
          user_id: string | null
        }
        Insert: {
          artifacts?: Json | null
          created_at?: string | null
          deal_id?: string | null
          id?: string
          query?: string | null
          response?: Json | null
          session_type: string
          user_id?: string | null
        }
        Update: {
          artifacts?: Json | null
          created_at?: string | null
          deal_id?: string | null
          id?: string
          query?: string | null
          response?: Json | null
          session_type?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "aip_agent_sessions_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "aip_agent_sessions_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
          {
            foreignKeyName: "aip_agent_sessions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_log: {
        Row: {
          action_description: string
          action_type: string
          created_at: string
          deal_id: string | null
          entity_id: string | null
          entity_type: string | null
          id: string
          metadata: Json | null
          user_id: string
        }
        Insert: {
          action_description: string
          action_type: string
          created_at?: string
          deal_id?: string | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          metadata?: Json | null
          user_id: string
        }
        Update: {
          action_description?: string
          action_type?: string
          created_at?: string
          deal_id?: string | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          metadata?: Json | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_log_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_log_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
          {
            foreignKeyName: "audit_log_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      autonomous_workflow_runs: {
        Row: {
          actions_taken: Json | null
          approved_at: string | null
          approved_by: string | null
          completed_at: string | null
          created_at: string | null
          deal_id: string | null
          error_message: string | null
          id: string
          requires_human_approval: boolean | null
          status: string | null
          trigger_condition: Json | null
          trigger_type: string
          workflow_type: string
        }
        Insert: {
          actions_taken?: Json | null
          approved_at?: string | null
          approved_by?: string | null
          completed_at?: string | null
          created_at?: string | null
          deal_id?: string | null
          error_message?: string | null
          id?: string
          requires_human_approval?: boolean | null
          status?: string | null
          trigger_condition?: Json | null
          trigger_type: string
          workflow_type: string
        }
        Update: {
          actions_taken?: Json | null
          approved_at?: string | null
          approved_by?: string | null
          completed_at?: string | null
          created_at?: string | null
          deal_id?: string | null
          error_message?: string | null
          id?: string
          requires_human_approval?: boolean | null
          status?: string | null
          trigger_condition?: Json | null
          trigger_type?: string
          workflow_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "autonomous_workflow_runs_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "autonomous_workflow_runs_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "autonomous_workflow_runs_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
        ]
      }
      bai2_files: {
        Row: {
          account_number: string | null
          as_of_date: string | null
          bank_id: string | null
          created_at: string | null
          deal_id: string | null
          file_name: string
          file_path: string
          id: string
          processed_at: string | null
          total_credits: number | null
          total_debits: number | null
          transaction_count: number | null
        }
        Insert: {
          account_number?: string | null
          as_of_date?: string | null
          bank_id?: string | null
          created_at?: string | null
          deal_id?: string | null
          file_name: string
          file_path: string
          id?: string
          processed_at?: string | null
          total_credits?: number | null
          total_debits?: number | null
          transaction_count?: number | null
        }
        Update: {
          account_number?: string | null
          as_of_date?: string | null
          bank_id?: string | null
          created_at?: string | null
          deal_id?: string | null
          file_name?: string
          file_path?: string
          id?: string
          processed_at?: string | null
          total_credits?: number | null
          total_debits?: number | null
          transaction_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "bai2_files_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bai2_files_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
        ]
      }
      bai2_transactions: {
        Row: {
          amount: number
          bai2_file_id: string | null
          bank_reference: string | null
          created_at: string | null
          customer_reference: string | null
          funds_type: string | null
          id: string
          match_confidence: number | null
          match_status: string | null
          matched_payment_id: string | null
          text_description: string | null
          transaction_date: string | null
          type_code: string
        }
        Insert: {
          amount: number
          bai2_file_id?: string | null
          bank_reference?: string | null
          created_at?: string | null
          customer_reference?: string | null
          funds_type?: string | null
          id?: string
          match_confidence?: number | null
          match_status?: string | null
          matched_payment_id?: string | null
          text_description?: string | null
          transaction_date?: string | null
          type_code: string
        }
        Update: {
          amount?: number
          bai2_file_id?: string | null
          bank_reference?: string | null
          created_at?: string | null
          customer_reference?: string | null
          funds_type?: string | null
          id?: string
          match_confidence?: number | null
          match_status?: string | null
          matched_payment_id?: string | null
          text_description?: string | null
          transaction_date?: string | null
          type_code?: string
        }
        Relationships: [
          {
            foreignKeyName: "bai2_transactions_bai2_file_id_fkey"
            columns: ["bai2_file_id"]
            isOneToOne: false
            referencedRelation: "bai2_files"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bai2_transactions_matched_payment_id_fkey"
            columns: ["matched_payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
        ]
      }
      bank_accounts: {
        Row: {
          account_name: string
          account_number_encrypted: string | null
          account_type: Database["public"]["Enums"]["account_type"]
          bank_name: string
          created_at: string
          id: string
          is_verified: boolean | null
          party_id: string
          routing_number_encrypted: string | null
          updated_at: string
          verification_method:
            | Database["public"]["Enums"]["verification_method"]
            | null
          verified_at: string | null
          wire_instructions: string | null
        }
        Insert: {
          account_name: string
          account_number_encrypted?: string | null
          account_type?: Database["public"]["Enums"]["account_type"]
          bank_name: string
          created_at?: string
          id?: string
          is_verified?: boolean | null
          party_id: string
          routing_number_encrypted?: string | null
          updated_at?: string
          verification_method?:
            | Database["public"]["Enums"]["verification_method"]
            | null
          verified_at?: string | null
          wire_instructions?: string | null
        }
        Update: {
          account_name?: string
          account_number_encrypted?: string | null
          account_type?: Database["public"]["Enums"]["account_type"]
          bank_name?: string
          created_at?: string
          id?: string
          is_verified?: boolean | null
          party_id?: string
          routing_number_encrypted?: string | null
          updated_at?: string
          verification_method?:
            | Database["public"]["Enums"]["verification_method"]
            | null
          verified_at?: string | null
          wire_instructions?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bank_accounts_party_id_fkey"
            columns: ["party_id"]
            isOneToOne: false
            referencedRelation: "parties"
            referencedColumns: ["id"]
          },
        ]
      }
      calculations: {
        Row: {
          calculation_type: string
          created_at: string
          created_by: string | null
          deal_id: string
          formula: string
          id: string
          inputs: Json
          output_data_point_id: string | null
          result: number
          waterfall_tier_id: string | null
        }
        Insert: {
          calculation_type: string
          created_at?: string
          created_by?: string | null
          deal_id: string
          formula: string
          id?: string
          inputs?: Json
          output_data_point_id?: string | null
          result: number
          waterfall_tier_id?: string | null
        }
        Update: {
          calculation_type?: string
          created_at?: string
          created_by?: string | null
          deal_id?: string
          formula?: string
          id?: string
          inputs?: Json
          output_data_point_id?: string | null
          result?: number
          waterfall_tier_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "calculations_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calculations_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calculations_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
          {
            foreignKeyName: "calculations_output_data_point_id_fkey"
            columns: ["output_data_point_id"]
            isOneToOne: false
            referencedRelation: "data_points"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calculations_waterfall_tier_id_fkey"
            columns: ["waterfall_tier_id"]
            isOneToOne: false
            referencedRelation: "waterfall_tiers"
            referencedColumns: ["id"]
          },
        ]
      }
      cap_table_entries: {
        Row: {
          created_at: string
          deal_id: string
          id: string
          is_participating: boolean | null
          liquidation_preference_multiple: number | null
          ownership_percentage: number | null
          participation_cap: number | null
          party_id: string
          seniority: number | null
          share_class: string
          shares_owned: number
          source_document_id: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          deal_id: string
          id?: string
          is_participating?: boolean | null
          liquidation_preference_multiple?: number | null
          ownership_percentage?: number | null
          participation_cap?: number | null
          party_id: string
          seniority?: number | null
          share_class: string
          shares_owned: number
          source_document_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          deal_id?: string
          id?: string
          is_participating?: boolean | null
          liquidation_preference_multiple?: number | null
          ownership_percentage?: number | null
          participation_cap?: number | null
          party_id?: string
          seniority?: number | null
          share_class?: string
          shares_owned?: number
          source_document_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cap_table_entries_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cap_table_entries_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
          {
            foreignKeyName: "cap_table_entries_party_id_fkey"
            columns: ["party_id"]
            isOneToOne: false
            referencedRelation: "parties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cap_table_entries_source_document_id_fkey"
            columns: ["source_document_id"]
            isOneToOne: false
            referencedRelation: "deal_documents"
            referencedColumns: ["id"]
          },
        ]
      }
      carta_sync_status: {
        Row: {
          completed_at: string | null
          deal_id: string | null
          errors: Json | null
          id: string
          records_synced: number | null
          started_at: string | null
          status: string | null
          sync_type: string
        }
        Insert: {
          completed_at?: string | null
          deal_id?: string | null
          errors?: Json | null
          id?: string
          records_synced?: number | null
          started_at?: string | null
          status?: string | null
          sync_type: string
        }
        Update: {
          completed_at?: string | null
          deal_id?: string | null
          errors?: Json | null
          id?: string
          records_synced?: number | null
          started_at?: string | null
          status?: string | null
          sync_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "carta_sync_status_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "carta_sync_status_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
        ]
      }
      cash_flow_projections: {
        Row: {
          amount: number
          category: string
          created_at: string
          deal_id: string | null
          description: string | null
          id: string
          lp_reportable: boolean | null
          probability: number | null
          projection_date: string
          source_id: string | null
          source_type: string | null
        }
        Insert: {
          amount: number
          category: string
          created_at?: string
          deal_id?: string | null
          description?: string | null
          id?: string
          lp_reportable?: boolean | null
          probability?: number | null
          projection_date: string
          source_id?: string | null
          source_type?: string | null
        }
        Update: {
          amount?: number
          category?: string
          created_at?: string
          deal_id?: string | null
          description?: string | null
          id?: string
          lp_reportable?: boolean | null
          probability?: number | null
          projection_date?: string
          source_id?: string | null
          source_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cash_flow_projections_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cash_flow_projections_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
        ]
      }
      closing_binder_items: {
        Row: {
          created_at: string | null
          deal_id: string | null
          document_id: string | null
          document_status: string | null
          document_title: string
          due_date: string | null
          id: string
          notes: string | null
          responsible_party: string | null
          section_name: string
          section_number: string | null
          sort_order: number | null
        }
        Insert: {
          created_at?: string | null
          deal_id?: string | null
          document_id?: string | null
          document_status?: string | null
          document_title: string
          due_date?: string | null
          id?: string
          notes?: string | null
          responsible_party?: string | null
          section_name: string
          section_number?: string | null
          sort_order?: number | null
        }
        Update: {
          created_at?: string | null
          deal_id?: string | null
          document_id?: string | null
          document_status?: string | null
          document_title?: string
          due_date?: string | null
          id?: string
          notes?: string | null
          responsible_party?: string | null
          section_name?: string
          section_number?: string | null
          sort_order?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "closing_binder_items_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "closing_binder_items_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
          {
            foreignKeyName: "closing_binder_items_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "deal_documents"
            referencedColumns: ["id"]
          },
        ]
      }
      closing_conditions: {
        Row: {
          ai_confidence: number | null
          auto_synced: boolean | null
          category: string
          condition_name: string
          created_at: string | null
          deal_id: string | null
          due_date: string | null
          evidence_document_id: string | null
          id: string
          ironclad_contract_id: string | null
          ironclad_field_id: string | null
          notes: string | null
          priority: number | null
          responsible_email: string | null
          responsible_party: string | null
          satisfied_date: string | null
          status: string | null
          updated_at: string | null
        }
        Insert: {
          ai_confidence?: number | null
          auto_synced?: boolean | null
          category: string
          condition_name: string
          created_at?: string | null
          deal_id?: string | null
          due_date?: string | null
          evidence_document_id?: string | null
          id?: string
          ironclad_contract_id?: string | null
          ironclad_field_id?: string | null
          notes?: string | null
          priority?: number | null
          responsible_email?: string | null
          responsible_party?: string | null
          satisfied_date?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          ai_confidence?: number | null
          auto_synced?: boolean | null
          category?: string
          condition_name?: string
          created_at?: string | null
          deal_id?: string | null
          due_date?: string | null
          evidence_document_id?: string | null
          id?: string
          ironclad_contract_id?: string | null
          ironclad_field_id?: string | null
          notes?: string | null
          priority?: number | null
          responsible_email?: string | null
          responsible_party?: string | null
          satisfied_date?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "closing_conditions_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "closing_conditions_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
        ]
      }
      closing_predictions: {
        Row: {
          bottleneck_conditions: Json | null
          confidence_interval_days: number | null
          created_at: string | null
          critical_path: Json | null
          deal_id: string | null
          id: string
          ml_model_version: string | null
          predicted_close_date: string | null
          risk_factors: Json | null
        }
        Insert: {
          bottleneck_conditions?: Json | null
          confidence_interval_days?: number | null
          created_at?: string | null
          critical_path?: Json | null
          deal_id?: string | null
          id?: string
          ml_model_version?: string | null
          predicted_close_date?: string | null
          risk_factors?: Json | null
        }
        Update: {
          bottleneck_conditions?: Json | null
          confidence_interval_days?: number | null
          created_at?: string | null
          critical_path?: Json | null
          deal_id?: string | null
          id?: string
          ml_model_version?: string | null
          predicted_close_date?: string | null
          risk_factors?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "closing_predictions_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "closing_predictions_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
        ]
      }
      compliance_journeys: {
        Row: {
          alloy_journey_token: string | null
          aml_status: string | null
          completed_at: string | null
          created_at: string | null
          deal_id: string | null
          entity_type: string
          id: string
          kyb_status: string | null
          kyc_status: string | null
          party_id: string | null
          risk_factors: Json | null
          risk_score: number | null
          sanctions_status: string | null
          status: string | null
        }
        Insert: {
          alloy_journey_token?: string | null
          aml_status?: string | null
          completed_at?: string | null
          created_at?: string | null
          deal_id?: string | null
          entity_type: string
          id?: string
          kyb_status?: string | null
          kyc_status?: string | null
          party_id?: string | null
          risk_factors?: Json | null
          risk_score?: number | null
          sanctions_status?: string | null
          status?: string | null
        }
        Update: {
          alloy_journey_token?: string | null
          aml_status?: string | null
          completed_at?: string | null
          created_at?: string | null
          deal_id?: string | null
          entity_type?: string
          id?: string
          kyb_status?: string | null
          kyc_status?: string | null
          party_id?: string | null
          risk_factors?: Json | null
          risk_score?: number | null
          sanctions_status?: string | null
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "compliance_journeys_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compliance_journeys_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
          {
            foreignKeyName: "compliance_journeys_party_id_fkey"
            columns: ["party_id"]
            isOneToOne: false
            referencedRelation: "parties"
            referencedColumns: ["id"]
          },
        ]
      }
      compliance_remediations: {
        Row: {
          action_data: Json | null
          auto_triggered: boolean | null
          completed_at: string | null
          created_at: string | null
          deal_id: string | null
          entity_id: string
          entity_type: string
          expires_at: string | null
          id: string
          remediation_type: string
          sent_at: string | null
          status: string | null
          trigger_reason: string | null
        }
        Insert: {
          action_data?: Json | null
          auto_triggered?: boolean | null
          completed_at?: string | null
          created_at?: string | null
          deal_id?: string | null
          entity_id: string
          entity_type: string
          expires_at?: string | null
          id?: string
          remediation_type: string
          sent_at?: string | null
          status?: string | null
          trigger_reason?: string | null
        }
        Update: {
          action_data?: Json | null
          auto_triggered?: boolean | null
          completed_at?: string | null
          created_at?: string | null
          deal_id?: string | null
          entity_id?: string
          entity_type?: string
          expires_at?: string | null
          id?: string
          remediation_type?: string
          sent_at?: string | null
          status?: string | null
          trigger_reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "compliance_remediations_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compliance_remediations_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
        ]
      }
      covenant_approvals: {
        Row: {
          calculation_discrepancies: Json | null
          calculation_verified_at: string | null
          calculation_verifier_id: string | null
          created_at: string
          current_step: number | null
          extraction_id: string
          extraction_review_notes: string | null
          extraction_reviewed_at: string | null
          extraction_reviewer_id: string | null
          final_approval_notes: string | null
          final_approved_at: string | null
          final_approver_id: string | null
          id: string
          rejection_reason: string | null
          revision_comments: string | null
          total_steps: number | null
          updated_at: string
          workflow_status: string | null
        }
        Insert: {
          calculation_discrepancies?: Json | null
          calculation_verified_at?: string | null
          calculation_verifier_id?: string | null
          created_at?: string
          current_step?: number | null
          extraction_id: string
          extraction_review_notes?: string | null
          extraction_reviewed_at?: string | null
          extraction_reviewer_id?: string | null
          final_approval_notes?: string | null
          final_approved_at?: string | null
          final_approver_id?: string | null
          id?: string
          rejection_reason?: string | null
          revision_comments?: string | null
          total_steps?: number | null
          updated_at?: string
          workflow_status?: string | null
        }
        Update: {
          calculation_discrepancies?: Json | null
          calculation_verified_at?: string | null
          calculation_verifier_id?: string | null
          created_at?: string
          current_step?: number | null
          extraction_id?: string
          extraction_review_notes?: string | null
          extraction_reviewed_at?: string | null
          extraction_reviewer_id?: string | null
          final_approval_notes?: string | null
          final_approved_at?: string | null
          final_approver_id?: string | null
          id?: string
          rejection_reason?: string | null
          revision_comments?: string | null
          total_steps?: number | null
          updated_at?: string
          workflow_status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "covenant_approvals_extraction_id_fkey"
            columns: ["extraction_id"]
            isOneToOne: false
            referencedRelation: "covenant_extractions"
            referencedColumns: ["id"]
          },
        ]
      }
      covenant_calculations: {
        Row: {
          calculated_by: string | null
          calculated_value: number | null
          calculation_date: string
          compliance_status: string | null
          created_at: string
          formula_applied: string | null
          headroom: number | null
          id: string
          input_citations: Json | null
          input_values: Json
          period_label: string | null
          reported_value: number | null
          term_id: string
          variance: number | null
          variance_percentage: number | null
          verification_notes: string | null
          verified_by: string | null
        }
        Insert: {
          calculated_by?: string | null
          calculated_value?: number | null
          calculation_date: string
          compliance_status?: string | null
          created_at?: string
          formula_applied?: string | null
          headroom?: number | null
          id?: string
          input_citations?: Json | null
          input_values: Json
          period_label?: string | null
          reported_value?: number | null
          term_id: string
          variance?: number | null
          variance_percentage?: number | null
          verification_notes?: string | null
          verified_by?: string | null
        }
        Update: {
          calculated_by?: string | null
          calculated_value?: number | null
          calculation_date?: string
          compliance_status?: string | null
          created_at?: string
          formula_applied?: string | null
          headroom?: number | null
          id?: string
          input_citations?: Json | null
          input_values?: Json
          period_label?: string | null
          reported_value?: number | null
          term_id?: string
          variance?: number | null
          variance_percentage?: number | null
          verification_notes?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "covenant_calculations_term_id_fkey"
            columns: ["term_id"]
            isOneToOne: false
            referencedRelation: "covenant_terms"
            referencedColumns: ["id"]
          },
        ]
      }
      covenant_extractions: {
        Row: {
          borrower_name: string
          created_at: string
          deal_id: string | null
          document_id: string | null
          extracted_at: string
          extracted_by: string | null
          extraction_model: string | null
          id: string
          overall_confidence: number | null
          raw_extraction: Json | null
          status: string | null
        }
        Insert: {
          borrower_name: string
          created_at?: string
          deal_id?: string | null
          document_id?: string | null
          extracted_at?: string
          extracted_by?: string | null
          extraction_model?: string | null
          id?: string
          overall_confidence?: number | null
          raw_extraction?: Json | null
          status?: string | null
        }
        Update: {
          borrower_name?: string
          created_at?: string
          deal_id?: string | null
          document_id?: string | null
          extracted_at?: string
          extracted_by?: string | null
          extraction_model?: string | null
          id?: string
          overall_confidence?: number | null
          raw_extraction?: Json | null
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "covenant_extractions_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "covenant_extractions_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
          {
            foreignKeyName: "covenant_extractions_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "deal_documents"
            referencedColumns: ["id"]
          },
        ]
      }
      covenant_terms: {
        Row: {
          bounding_box: Json | null
          confidence_factors: Json | null
          confidence_score: number | null
          covenant_name: string
          covenant_type: string
          created_at: string
          cure_period_days: number | null
          extraction_id: string
          formula: string | null
          id: string
          is_verified: boolean | null
          review_notes: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          source_page: number | null
          source_section: string | null
          source_text: string | null
          test_frequency: string | null
          threshold_type: string | null
          threshold_unit: string | null
          threshold_value: number | null
        }
        Insert: {
          bounding_box?: Json | null
          confidence_factors?: Json | null
          confidence_score?: number | null
          covenant_name: string
          covenant_type: string
          created_at?: string
          cure_period_days?: number | null
          extraction_id: string
          formula?: string | null
          id?: string
          is_verified?: boolean | null
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          source_page?: number | null
          source_section?: string | null
          source_text?: string | null
          test_frequency?: string | null
          threshold_type?: string | null
          threshold_unit?: string | null
          threshold_value?: number | null
        }
        Update: {
          bounding_box?: Json | null
          confidence_factors?: Json | null
          confidence_score?: number | null
          covenant_name?: string
          covenant_type?: string
          created_at?: string
          cure_period_days?: number | null
          extraction_id?: string
          formula?: string | null
          id?: string
          is_verified?: boolean | null
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          source_page?: number | null
          source_section?: string | null
          source_text?: string | null
          test_frequency?: string | null
          threshold_type?: string | null
          threshold_unit?: string | null
          threshold_value?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "covenant_terms_extraction_id_fkey"
            columns: ["extraction_id"]
            isOneToOne: false
            referencedRelation: "covenant_extractions"
            referencedColumns: ["id"]
          },
        ]
      }
      credential_access_log: {
        Row: {
          action: string
          created_at: string | null
          credential_id: string | null
          error_message: string | null
          id: string
          ip_address: string | null
          success: boolean | null
          user_agent: string | null
          user_id: string
        }
        Insert: {
          action: string
          created_at?: string | null
          credential_id?: string | null
          error_message?: string | null
          id?: string
          ip_address?: string | null
          success?: boolean | null
          user_agent?: string | null
          user_id: string
        }
        Update: {
          action?: string
          created_at?: string | null
          credential_id?: string | null
          error_message?: string | null
          id?: string
          ip_address?: string | null
          success?: boolean | null
          user_agent?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "credential_access_log_credential_id_fkey"
            columns: ["credential_id"]
            isOneToOne: false
            referencedRelation: "integration_credentials"
            referencedColumns: ["id"]
          },
        ]
      }
      credit_facilities: {
        Row: {
          archived_at: string | null
          available: number | null
          borrower_name: string | null
          commitment: number
          created_at: string
          created_by: string | null
          deal_id: string | null
          drawn: number
          id: string
          maturity: string | null
          name: string
          rate: string | null
          sponsor: string | null
          status: string | null
          type: string
          updated_at: string
        }
        Insert: {
          archived_at?: string | null
          available?: number | null
          borrower_name?: string | null
          commitment?: number
          created_at?: string
          created_by?: string | null
          deal_id?: string | null
          drawn?: number
          id?: string
          maturity?: string | null
          name: string
          rate?: string | null
          sponsor?: string | null
          status?: string | null
          type?: string
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          available?: number | null
          borrower_name?: string | null
          commitment?: number
          created_at?: string
          created_by?: string | null
          deal_id?: string | null
          drawn?: number
          id?: string
          maturity?: string | null
          name?: string
          rate?: string | null
          sponsor?: string | null
          status?: string | null
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "credit_facilities_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credit_facilities_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
        ]
      }
      data_points: {
        Row: {
          created_at: string
          deal_id: string
          document_id: string | null
          extraction_confidence: number | null
          field_name: string
          field_type: string
          field_value: string
          id: string
          is_verified: boolean | null
          location_in_document: Json | null
          page_number: number | null
          refers_to_id: string | null
          refers_to_type: string | null
          updated_at: string
          verified_at: string | null
          verified_by: string | null
        }
        Insert: {
          created_at?: string
          deal_id: string
          document_id?: string | null
          extraction_confidence?: number | null
          field_name: string
          field_type: string
          field_value: string
          id?: string
          is_verified?: boolean | null
          location_in_document?: Json | null
          page_number?: number | null
          refers_to_id?: string | null
          refers_to_type?: string | null
          updated_at?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          created_at?: string
          deal_id?: string
          document_id?: string | null
          extraction_confidence?: number | null
          field_name?: string
          field_type?: string
          field_value?: string
          id?: string
          is_verified?: boolean | null
          location_in_document?: Json | null
          page_number?: number | null
          refers_to_id?: string | null
          refers_to_type?: string | null
          updated_at?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "data_points_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "data_points_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
          {
            foreignKeyName: "data_points_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "deal_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "data_points_verified_by_fkey"
            columns: ["verified_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      deal_critical_path: {
        Row: {
          blocked_entity_id: string | null
          blocked_entity_type: string | null
          blocker_description: string | null
          blocking_entity_id: string | null
          blocking_entity_type: string | null
          created_at: string | null
          deal_id: string | null
          id: string
          priority: number | null
        }
        Insert: {
          blocked_entity_id?: string | null
          blocked_entity_type?: string | null
          blocker_description?: string | null
          blocking_entity_id?: string | null
          blocking_entity_type?: string | null
          created_at?: string | null
          deal_id?: string | null
          id?: string
          priority?: number | null
        }
        Update: {
          blocked_entity_id?: string | null
          blocked_entity_type?: string | null
          blocker_description?: string | null
          blocking_entity_id?: string | null
          blocking_entity_type?: string | null
          created_at?: string | null
          deal_id?: string | null
          id?: string
          priority?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "deal_critical_path_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_critical_path_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
        ]
      }
      deal_data_sources: {
        Row: {
          created_at: string | null
          credentials_id: string | null
          deal_id: string | null
          id: string
          last_sync: string | null
          metadata: Json | null
          name: string
          provider: string | null
          record_count: number | null
          source_type: string
          status: string | null
        }
        Insert: {
          created_at?: string | null
          credentials_id?: string | null
          deal_id?: string | null
          id?: string
          last_sync?: string | null
          metadata?: Json | null
          name: string
          provider?: string | null
          record_count?: number | null
          source_type: string
          status?: string | null
        }
        Update: {
          created_at?: string | null
          credentials_id?: string | null
          deal_id?: string | null
          id?: string
          last_sync?: string | null
          metadata?: Json | null
          name?: string
          provider?: string | null
          record_count?: number | null
          source_type?: string
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "deal_data_sources_credentials_id_fkey"
            columns: ["credentials_id"]
            isOneToOne: false
            referencedRelation: "integration_credentials"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_data_sources_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_data_sources_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
        ]
      }
      deal_discrepancies: {
        Row: {
          created_at: string
          deal_id: string
          description: string
          field: string
          id: string
          recipient_id: string | null
          resolution_notes: string | null
          resolved_at: string | null
          resolved_by: string | null
          severity: Database["public"]["Enums"]["discrepancy_severity"]
          source_a_label: string
          source_a_value: string
          source_b_label: string
          source_b_value: string
          status: Database["public"]["Enums"]["discrepancy_status"]
          type: Database["public"]["Enums"]["discrepancy_type"]
          updated_at: string
          variance: number | null
          variance_description: string | null
        }
        Insert: {
          created_at?: string
          deal_id: string
          description: string
          field: string
          id?: string
          recipient_id?: string | null
          resolution_notes?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          severity: Database["public"]["Enums"]["discrepancy_severity"]
          source_a_label: string
          source_a_value: string
          source_b_label: string
          source_b_value: string
          status?: Database["public"]["Enums"]["discrepancy_status"]
          type: Database["public"]["Enums"]["discrepancy_type"]
          updated_at?: string
          variance?: number | null
          variance_description?: string | null
        }
        Update: {
          created_at?: string
          deal_id?: string
          description?: string
          field?: string
          id?: string
          recipient_id?: string | null
          resolution_notes?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          severity?: Database["public"]["Enums"]["discrepancy_severity"]
          source_a_label?: string
          source_a_value?: string
          source_b_label?: string
          source_b_value?: string
          status?: Database["public"]["Enums"]["discrepancy_status"]
          type?: Database["public"]["Enums"]["discrepancy_type"]
          updated_at?: string
          variance?: number | null
          variance_description?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "deal_discrepancies_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_discrepancies_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
          {
            foreignKeyName: "deal_discrepancies_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "recipients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_discrepancies_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      deal_documents: {
        Row: {
          alternative_extractions: Json | null
          auto_classified: boolean | null
          category: string | null
          classification_confidence: number | null
          created_at: string
          deal_id: string
          description: string | null
          diff_summary: string | null
          document_type: string | null
          extracted_data: Json | null
          extracted_fields_count: number | null
          extraction_confidence: number | null
          extraction_methods: Json | null
          extraction_status: string | null
          field_confidence_map: Json | null
          file_name: string
          file_path: string
          file_size: number
          file_type: string
          id: string
          intelligence_processed_at: string | null
          parent_document_id: string | null
          source_hash: string | null
          trust_priority: number | null
          updated_at: string
          uploaded_at: string
          uploaded_by: string
          version: number | null
        }
        Insert: {
          alternative_extractions?: Json | null
          auto_classified?: boolean | null
          category?: string | null
          classification_confidence?: number | null
          created_at?: string
          deal_id: string
          description?: string | null
          diff_summary?: string | null
          document_type?: string | null
          extracted_data?: Json | null
          extracted_fields_count?: number | null
          extraction_confidence?: number | null
          extraction_methods?: Json | null
          extraction_status?: string | null
          field_confidence_map?: Json | null
          file_name: string
          file_path: string
          file_size: number
          file_type: string
          id?: string
          intelligence_processed_at?: string | null
          parent_document_id?: string | null
          source_hash?: string | null
          trust_priority?: number | null
          updated_at?: string
          uploaded_at?: string
          uploaded_by: string
          version?: number | null
        }
        Update: {
          alternative_extractions?: Json | null
          auto_classified?: boolean | null
          category?: string | null
          classification_confidence?: number | null
          created_at?: string
          deal_id?: string
          description?: string | null
          diff_summary?: string | null
          document_type?: string | null
          extracted_data?: Json | null
          extracted_fields_count?: number | null
          extraction_confidence?: number | null
          extraction_methods?: Json | null
          extraction_status?: string | null
          field_confidence_map?: Json | null
          file_name?: string
          file_path?: string
          file_size?: number
          file_type?: string
          id?: string
          intelligence_processed_at?: string | null
          parent_document_id?: string | null
          source_hash?: string | null
          trust_priority?: number | null
          updated_at?: string
          uploaded_at?: string
          uploaded_by?: string
          version?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "deal_documents_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_documents_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
        ]
      }
      deal_financials: {
        Row: {
          adjustment_type: string | null
          adjustments_applied: Json | null
          base_metric_id: string | null
          canonical_reason: string | null
          confidence_factors: Json | null
          confidence_score: number | null
          created_at: string | null
          created_by: string | null
          currency: string | null
          deal_id: string
          deleted_at: string | null
          deleted_by: string | null
          deletion_reason: string | null
          derivation_formula: string | null
          exchange_rate: number | null
          exchange_rate_date: string | null
          extraction_method: string | null
          extraction_model: string | null
          extraction_notes: string | null
          extraction_timestamp: string | null
          id: string
          is_adjusted: boolean | null
          is_canonical: boolean | null
          is_derived: boolean | null
          is_verified: boolean | null
          metric_subtype: string | null
          metric_type: string
          original_currency: string | null
          period: string | null
          period_end_date: string | null
          period_type: string | null
          source_cell_reference: string | null
          source_document_id: string | null
          source_excerpt: string | null
          source_metric_ids: string[] | null
          source_page: number | null
          source_page_end: number | null
          source_page_start: number | null
          source_table_name: string | null
          superseded_by: string | null
          updated_at: string | null
          updated_by: string | null
          value: number
          value_high: number | null
          value_low: number | null
          verification_method: string | null
          verification_notes: string | null
          verified_at: string | null
          verified_by: string | null
        }
        Insert: {
          adjustment_type?: string | null
          adjustments_applied?: Json | null
          base_metric_id?: string | null
          canonical_reason?: string | null
          confidence_factors?: Json | null
          confidence_score?: number | null
          created_at?: string | null
          created_by?: string | null
          currency?: string | null
          deal_id: string
          deleted_at?: string | null
          deleted_by?: string | null
          deletion_reason?: string | null
          derivation_formula?: string | null
          exchange_rate?: number | null
          exchange_rate_date?: string | null
          extraction_method?: string | null
          extraction_model?: string | null
          extraction_notes?: string | null
          extraction_timestamp?: string | null
          id?: string
          is_adjusted?: boolean | null
          is_canonical?: boolean | null
          is_derived?: boolean | null
          is_verified?: boolean | null
          metric_subtype?: string | null
          metric_type: string
          original_currency?: string | null
          period?: string | null
          period_end_date?: string | null
          period_type?: string | null
          source_cell_reference?: string | null
          source_document_id?: string | null
          source_excerpt?: string | null
          source_metric_ids?: string[] | null
          source_page?: number | null
          source_page_end?: number | null
          source_page_start?: number | null
          source_table_name?: string | null
          superseded_by?: string | null
          updated_at?: string | null
          updated_by?: string | null
          value: number
          value_high?: number | null
          value_low?: number | null
          verification_method?: string | null
          verification_notes?: string | null
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          adjustment_type?: string | null
          adjustments_applied?: Json | null
          base_metric_id?: string | null
          canonical_reason?: string | null
          confidence_factors?: Json | null
          confidence_score?: number | null
          created_at?: string | null
          created_by?: string | null
          currency?: string | null
          deal_id?: string
          deleted_at?: string | null
          deleted_by?: string | null
          deletion_reason?: string | null
          derivation_formula?: string | null
          exchange_rate?: number | null
          exchange_rate_date?: string | null
          extraction_method?: string | null
          extraction_model?: string | null
          extraction_notes?: string | null
          extraction_timestamp?: string | null
          id?: string
          is_adjusted?: boolean | null
          is_canonical?: boolean | null
          is_derived?: boolean | null
          is_verified?: boolean | null
          metric_subtype?: string | null
          metric_type?: string
          original_currency?: string | null
          period?: string | null
          period_end_date?: string | null
          period_type?: string | null
          source_cell_reference?: string | null
          source_document_id?: string | null
          source_excerpt?: string | null
          source_metric_ids?: string[] | null
          source_page?: number | null
          source_page_end?: number | null
          source_page_start?: number | null
          source_table_name?: string | null
          superseded_by?: string | null
          updated_at?: string | null
          updated_by?: string | null
          value?: number
          value_high?: number | null
          value_low?: number | null
          verification_method?: string | null
          verification_notes?: string | null
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "deal_financials_base_metric_id_fkey"
            columns: ["base_metric_id"]
            isOneToOne: false
            referencedRelation: "deal_financials"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_financials_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_financials_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_financials_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
          {
            foreignKeyName: "deal_financials_deleted_by_fkey"
            columns: ["deleted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_financials_source_document_id_fkey"
            columns: ["source_document_id"]
            isOneToOne: false
            referencedRelation: "deal_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_financials_superseded_by_fkey"
            columns: ["superseded_by"]
            isOneToOne: false
            referencedRelation: "deal_financials"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_financials_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_financials_verified_by_fkey"
            columns: ["verified_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      deal_insights: {
        Row: {
          acknowledged_at: string | null
          acknowledged_by: string | null
          action_deadline: string | null
          assigned_to: string | null
          category: string
          confidence_score: number | null
          created_at: string | null
          deal_id: string
          description: string
          evidence: Json | null
          generated_at: string | null
          generated_by: string
          generation_model: string | null
          id: string
          insight_type: string
          recommended_action: string | null
          related_discrepancy_ids: string[] | null
          related_document_ids: string[] | null
          related_metric_ids: string[] | null
          resolution_notes: string | null
          severity: string | null
          status: string
          title: string
          updated_at: string | null
        }
        Insert: {
          acknowledged_at?: string | null
          acknowledged_by?: string | null
          action_deadline?: string | null
          assigned_to?: string | null
          category: string
          confidence_score?: number | null
          created_at?: string | null
          deal_id: string
          description: string
          evidence?: Json | null
          generated_at?: string | null
          generated_by?: string
          generation_model?: string | null
          id?: string
          insight_type: string
          recommended_action?: string | null
          related_discrepancy_ids?: string[] | null
          related_document_ids?: string[] | null
          related_metric_ids?: string[] | null
          resolution_notes?: string | null
          severity?: string | null
          status?: string
          title: string
          updated_at?: string | null
        }
        Update: {
          acknowledged_at?: string | null
          acknowledged_by?: string | null
          action_deadline?: string | null
          assigned_to?: string | null
          category?: string
          confidence_score?: number | null
          created_at?: string | null
          deal_id?: string
          description?: string
          evidence?: Json | null
          generated_at?: string | null
          generated_by?: string
          generation_model?: string | null
          id?: string
          insight_type?: string
          recommended_action?: string | null
          related_discrepancy_ids?: string[] | null
          related_document_ids?: string[] | null
          related_metric_ids?: string[] | null
          resolution_notes?: string | null
          severity?: string | null
          status?: string
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "deal_insights_acknowledged_by_fkey"
            columns: ["acknowledged_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_insights_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_insights_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_insights_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
        ]
      }
      deal_intelligence_insights: {
        Row: {
          acknowledged_at: string | null
          affected_entities: string[] | null
          causal_chain: Json | null
          created_at: string | null
          deal_id: string | null
          description: string
          id: string
          recommended_actions: Json | null
          resolved_at: string | null
          severity: string
          source_system: string | null
          status: string | null
          title: string
          type: string
        }
        Insert: {
          acknowledged_at?: string | null
          affected_entities?: string[] | null
          causal_chain?: Json | null
          created_at?: string | null
          deal_id?: string | null
          description: string
          id?: string
          recommended_actions?: Json | null
          resolved_at?: string | null
          severity: string
          source_system?: string | null
          status?: string | null
          title: string
          type: string
        }
        Update: {
          acknowledged_at?: string | null
          affected_entities?: string[] | null
          causal_chain?: Json | null
          created_at?: string | null
          deal_id?: string | null
          description?: string
          id?: string
          recommended_actions?: Json | null
          resolved_at?: string | null
          severity?: string
          source_system?: string | null
          status?: string | null
          title?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "deal_intelligence_insights_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_intelligence_insights_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
        ]
      }
      deal_invites: {
        Row: {
          accepted: boolean | null
          accepted_at: string | null
          created_at: string
          deal_id: string | null
          email: string
          id: string
          invited_by: string | null
          role: string
        }
        Insert: {
          accepted?: boolean | null
          accepted_at?: string | null
          created_at?: string
          deal_id?: string | null
          email: string
          id?: string
          invited_by?: string | null
          role?: string
        }
        Update: {
          accepted?: boolean | null
          accepted_at?: string | null
          created_at?: string
          deal_id?: string | null
          email?: string
          id?: string
          invited_by?: string | null
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "deal_invites_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_invites_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
          {
            foreignKeyName: "deal_invites_invited_by_fkey"
            columns: ["invited_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      deal_multiples: {
        Row: {
          calculation_timestamp: string | null
          created_at: string | null
          deal_id: string
          denominator_metric_id: string | null
          denominator_metric_type: string | null
          denominator_value: number | null
          id: string
          is_implied: boolean | null
          multiple_type: string
          numerator_metric_id: string | null
          numerator_metric_type: string | null
          numerator_value: number | null
          source_document_id: string | null
          updated_at: string | null
          value: number
        }
        Insert: {
          calculation_timestamp?: string | null
          created_at?: string | null
          deal_id: string
          denominator_metric_id?: string | null
          denominator_metric_type?: string | null
          denominator_value?: number | null
          id?: string
          is_implied?: boolean | null
          multiple_type: string
          numerator_metric_id?: string | null
          numerator_metric_type?: string | null
          numerator_value?: number | null
          source_document_id?: string | null
          updated_at?: string | null
          value: number
        }
        Update: {
          calculation_timestamp?: string | null
          created_at?: string | null
          deal_id?: string
          denominator_metric_id?: string | null
          denominator_metric_type?: string | null
          denominator_value?: number | null
          id?: string
          is_implied?: boolean | null
          multiple_type?: string
          numerator_metric_id?: string | null
          numerator_metric_type?: string | null
          numerator_value?: number | null
          source_document_id?: string | null
          updated_at?: string | null
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "deal_multiples_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_multiples_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
          {
            foreignKeyName: "deal_multiples_denominator_metric_id_fkey"
            columns: ["denominator_metric_id"]
            isOneToOne: false
            referencedRelation: "deal_financials"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_multiples_numerator_metric_id_fkey"
            columns: ["numerator_metric_id"]
            isOneToOne: false
            referencedRelation: "deal_financials"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_multiples_source_document_id_fkey"
            columns: ["source_document_id"]
            isOneToOne: false
            referencedRelation: "deal_documents"
            referencedColumns: ["id"]
          },
        ]
      }
      deal_timeline_milestones: {
        Row: {
          completed_date: string | null
          created_at: string | null
          deal_id: string | null
          document_id: string | null
          id: string
          label: string
          metadata: Json | null
          milestone_type: string
          party_id: string | null
          status: string
          target_date: string | null
        }
        Insert: {
          completed_date?: string | null
          created_at?: string | null
          deal_id?: string | null
          document_id?: string | null
          id?: string
          label: string
          metadata?: Json | null
          milestone_type: string
          party_id?: string | null
          status: string
          target_date?: string | null
        }
        Update: {
          completed_date?: string | null
          created_at?: string | null
          deal_id?: string | null
          document_id?: string | null
          id?: string
          label?: string
          metadata?: Json | null
          milestone_type?: string
          party_id?: string | null
          status?: string
          target_date?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "deal_timeline_milestones_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_timeline_milestones_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
          {
            foreignKeyName: "deal_timeline_milestones_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "deal_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_timeline_milestones_party_id_fkey"
            columns: ["party_id"]
            isOneToOne: false
            referencedRelation: "parties"
            referencedColumns: ["id"]
          },
        ]
      }
      deal_versions: {
        Row: {
          cap_table_snapshot: Json | null
          change_summary: string | null
          created_at: string
          created_by: string | null
          deal_id: string | null
          id: string
          terms_snapshot: Json | null
          version_number: number
          waterfall_snapshot: Json | null
        }
        Insert: {
          cap_table_snapshot?: Json | null
          change_summary?: string | null
          created_at?: string
          created_by?: string | null
          deal_id?: string | null
          id?: string
          terms_snapshot?: Json | null
          version_number?: number
          waterfall_snapshot?: Json | null
        }
        Update: {
          cap_table_snapshot?: Json | null
          change_summary?: string | null
          created_at?: string
          created_by?: string | null
          deal_id?: string | null
          id?: string
          terms_snapshot?: Json | null
          version_number?: number
          waterfall_snapshot?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "deal_versions_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_versions_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_versions_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
        ]
      }
      deals: {
        Row: {
          actual_close_date: string | null
          archived_at: string | null
          buyer_name: string | null
          closing_date: string
          conversion_date: string | null
          created_at: string
          created_by: string
          currency: string | null
          deal_type: Database["public"]["Enums"]["deal_type"] | null
          escrow_percentage: number | null
          escrow_period_months: number | null
          expected_close_date: string | null
          id: string
          metadata: Json | null
          module_type: string | null
          name: string
          organization_id: string | null
          per_share_price: number | null
          status: Database["public"]["Enums"]["deal_status"]
          target_company: string | null
          total_consideration: number
          trial_expires_at: string | null
          trial_last_active_at: string | null
          trial_started_at: string | null
          trial_status: string | null
          updated_at: string
          waterfall_approved_buyer: boolean | null
          waterfall_approved_buyer_at: string | null
          waterfall_approved_buyer_by: string | null
          waterfall_approved_seller: boolean | null
          waterfall_approved_seller_at: string | null
          waterfall_approved_seller_by: string | null
        }
        Insert: {
          actual_close_date?: string | null
          archived_at?: string | null
          buyer_name?: string | null
          closing_date: string
          conversion_date?: string | null
          created_at?: string
          created_by: string
          currency?: string | null
          deal_type?: Database["public"]["Enums"]["deal_type"] | null
          escrow_percentage?: number | null
          escrow_period_months?: number | null
          expected_close_date?: string | null
          id?: string
          metadata?: Json | null
          module_type?: string | null
          name: string
          organization_id?: string | null
          per_share_price?: number | null
          status?: Database["public"]["Enums"]["deal_status"]
          target_company?: string | null
          total_consideration: number
          trial_expires_at?: string | null
          trial_last_active_at?: string | null
          trial_started_at?: string | null
          trial_status?: string | null
          updated_at?: string
          waterfall_approved_buyer?: boolean | null
          waterfall_approved_buyer_at?: string | null
          waterfall_approved_buyer_by?: string | null
          waterfall_approved_seller?: boolean | null
          waterfall_approved_seller_at?: string | null
          waterfall_approved_seller_by?: string | null
        }
        Update: {
          actual_close_date?: string | null
          archived_at?: string | null
          buyer_name?: string | null
          closing_date?: string
          conversion_date?: string | null
          created_at?: string
          created_by?: string
          currency?: string | null
          deal_type?: Database["public"]["Enums"]["deal_type"] | null
          escrow_percentage?: number | null
          escrow_period_months?: number | null
          expected_close_date?: string | null
          id?: string
          metadata?: Json | null
          module_type?: string | null
          name?: string
          organization_id?: string | null
          per_share_price?: number | null
          status?: Database["public"]["Enums"]["deal_status"]
          target_company?: string | null
          total_consideration?: number
          trial_expires_at?: string | null
          trial_last_active_at?: string | null
          trial_started_at?: string | null
          trial_status?: string | null
          updated_at?: string
          waterfall_approved_buyer?: boolean | null
          waterfall_approved_buyer_at?: string | null
          waterfall_approved_buyer_by?: string | null
          waterfall_approved_seller?: boolean | null
          waterfall_approved_seller_at?: string | null
          waterfall_approved_seller_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "deals_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deals_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deals_waterfall_approved_buyer_by_fkey"
            columns: ["waterfall_approved_buyer_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deals_waterfall_approved_seller_by_fkey"
            columns: ["waterfall_approved_seller_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      detected_conflicts: {
        Row: {
          conflict_type: string
          created_at: string | null
          deal_id: string | null
          description: string | null
          entity_a_id: string | null
          entity_a_type: string | null
          entity_b_id: string | null
          entity_b_type: string | null
          evidence: Json | null
          id: string
          resolved_at: string | null
          resolved_by: string | null
          severity: string
          status: string | null
        }
        Insert: {
          conflict_type: string
          created_at?: string | null
          deal_id?: string | null
          description?: string | null
          entity_a_id?: string | null
          entity_a_type?: string | null
          entity_b_id?: string | null
          entity_b_type?: string | null
          evidence?: Json | null
          id?: string
          resolved_at?: string | null
          resolved_by?: string | null
          severity: string
          status?: string | null
        }
        Update: {
          conflict_type?: string
          created_at?: string | null
          deal_id?: string | null
          description?: string | null
          entity_a_id?: string | null
          entity_a_type?: string | null
          entity_b_id?: string | null
          entity_b_type?: string | null
          evidence?: Json | null
          id?: string
          resolved_at?: string | null
          resolved_by?: string | null
          severity?: string
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "detected_conflicts_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "detected_conflicts_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
          {
            foreignKeyName: "detected_conflicts_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      document_comparisons: {
        Row: {
          comparison_type: string
          created_at: string | null
          document_a_id: string | null
          document_b_id: string | null
          id: string
          material_changes: Json | null
          reviewed_at: string | null
          reviewed_by: string | null
          risk_level: string | null
          semantic_diff: Json | null
        }
        Insert: {
          comparison_type: string
          created_at?: string | null
          document_a_id?: string | null
          document_b_id?: string | null
          id?: string
          material_changes?: Json | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          risk_level?: string | null
          semantic_diff?: Json | null
        }
        Update: {
          comparison_type?: string
          created_at?: string | null
          document_a_id?: string | null
          document_b_id?: string | null
          id?: string
          material_changes?: Json | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          risk_level?: string | null
          semantic_diff?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "document_comparisons_document_a_id_fkey"
            columns: ["document_a_id"]
            isOneToOne: false
            referencedRelation: "deal_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_comparisons_document_b_id_fkey"
            columns: ["document_b_id"]
            isOneToOne: false
            referencedRelation: "deal_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_comparisons_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      document_requests: {
        Row: {
          created_at: string | null
          deal_id: string | null
          document_type: string
          escalation_level: number | null
          id: string
          last_reminder_at: string | null
          next_reminder_at: string | null
          received_document_id: string | null
          reminder_count: number | null
          request_message: string | null
          requested_by: string | null
          requested_from_email: string
          requested_from_name: string | null
          status: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          deal_id?: string | null
          document_type: string
          escalation_level?: number | null
          id?: string
          last_reminder_at?: string | null
          next_reminder_at?: string | null
          received_document_id?: string | null
          reminder_count?: number | null
          request_message?: string | null
          requested_by?: string | null
          requested_from_email: string
          requested_from_name?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          deal_id?: string | null
          document_type?: string
          escalation_level?: number | null
          id?: string
          last_reminder_at?: string | null
          next_reminder_at?: string | null
          received_document_id?: string | null
          reminder_count?: number | null
          request_message?: string | null
          requested_by?: string | null
          requested_from_email?: string
          requested_from_name?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "document_requests_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_requests_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
          {
            foreignKeyName: "document_requests_received_document_id_fkey"
            columns: ["received_document_id"]
            isOneToOne: false
            referencedRelation: "deal_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_requests_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      document_requirements: {
        Row: {
          created_at: string | null
          deal_type: string
          default_responsible_role: string | null
          description: string | null
          document_type: string
          id: string
          is_required: boolean | null
          priority: number | null
          typical_days_to_obtain: number | null
        }
        Insert: {
          created_at?: string | null
          deal_type: string
          default_responsible_role?: string | null
          description?: string | null
          document_type: string
          id?: string
          is_required?: boolean | null
          priority?: number | null
          typical_days_to_obtain?: number | null
        }
        Update: {
          created_at?: string | null
          deal_type?: string
          default_responsible_role?: string | null
          description?: string | null
          document_type?: string
          id?: string
          is_required?: boolean | null
          priority?: number | null
          typical_days_to_obtain?: number | null
        }
        Relationships: []
      }
      document_trust_hierarchy: {
        Row: {
          created_at: string | null
          description: string | null
          display_name: string
          document_type: string
          extraction_priority: number | null
          id: string
          is_authoritative_for: string[] | null
          trust_priority: number
          typical_metrics: string[] | null
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          display_name: string
          document_type: string
          extraction_priority?: number | null
          id?: string
          is_authoritative_for?: string[] | null
          trust_priority: number
          typical_metrics?: string[] | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          display_name?: string
          document_type?: string
          extraction_priority?: number | null
          id?: string
          is_authoritative_for?: string[] | null
          trust_priority?: number
          typical_metrics?: string[] | null
        }
        Relationships: []
      }
      document_validations: {
        Row: {
          confidence_scores: Json | null
          created_at: string
          deal_id: string
          document_id: string | null
          document_type: string
          failed_checks: number
          file_name: string
          id: string
          outreach_sent: boolean | null
          outreach_sent_at: string | null
          outreach_sent_by: string | null
          resolution_notes: string | null
          resolution_status: string
          resolved_at: string | null
          resolved_by: string | null
          total_checks: number
          updated_at: string
          uploaded_at: string
          uploaded_by: string
          validation_passed: boolean
          validation_results: Json
        }
        Insert: {
          confidence_scores?: Json | null
          created_at?: string
          deal_id: string
          document_id?: string | null
          document_type: string
          failed_checks?: number
          file_name: string
          id?: string
          outreach_sent?: boolean | null
          outreach_sent_at?: string | null
          outreach_sent_by?: string | null
          resolution_notes?: string | null
          resolution_status?: string
          resolved_at?: string | null
          resolved_by?: string | null
          total_checks?: number
          updated_at?: string
          uploaded_at?: string
          uploaded_by: string
          validation_passed: boolean
          validation_results: Json
        }
        Update: {
          confidence_scores?: Json | null
          created_at?: string
          deal_id?: string
          document_id?: string | null
          document_type?: string
          failed_checks?: number
          file_name?: string
          id?: string
          outreach_sent?: boolean | null
          outreach_sent_at?: string | null
          outreach_sent_by?: string | null
          resolution_notes?: string | null
          resolution_status?: string
          resolved_at?: string | null
          resolved_by?: string | null
          total_checks?: number
          updated_at?: string
          uploaded_at?: string
          uploaded_by?: string
          validation_passed?: boolean
          validation_results?: Json
        }
        Relationships: [
          {
            foreignKeyName: "document_validations_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_validations_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
          {
            foreignKeyName: "document_validations_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "deal_documents"
            referencedColumns: ["id"]
          },
        ]
      }
      docusign_envelopes: {
        Row: {
          completed_at: string | null
          created_at: string
          deal_id: string | null
          documents: Json | null
          envelope_id: string
          id: string
          message: string | null
          recipients: Json | null
          sent_at: string | null
          status: string | null
          subject: string | null
          updated_at: string
          voided_at: string | null
          webhook_events: Json | null
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          deal_id?: string | null
          documents?: Json | null
          envelope_id: string
          id?: string
          message?: string | null
          recipients?: Json | null
          sent_at?: string | null
          status?: string | null
          subject?: string | null
          updated_at?: string
          voided_at?: string | null
          webhook_events?: Json | null
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          deal_id?: string | null
          documents?: Json | null
          envelope_id?: string
          id?: string
          message?: string | null
          recipients?: Json | null
          sent_at?: string | null
          status?: string | null
          subject?: string | null
          updated_at?: string
          voided_at?: string | null
          webhook_events?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "docusign_envelopes_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "docusign_envelopes_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
        ]
      }
      earnout_milestones: {
        Row: {
          created_at: string | null
          current_value: number | null
          deal_id: string | null
          id: string
          is_at_risk: boolean | null
          measurement_end_date: string | null
          measurement_start_date: string | null
          metric_type: string
          milestone_name: string
          notes: string | null
          payment_due_date: string | null
          payout_amount: number | null
          progress_percentage: number | null
          risk_factors: string[] | null
          status: string | null
          target_value: number | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          current_value?: number | null
          deal_id?: string | null
          id?: string
          is_at_risk?: boolean | null
          measurement_end_date?: string | null
          measurement_start_date?: string | null
          metric_type: string
          milestone_name: string
          notes?: string | null
          payment_due_date?: string | null
          payout_amount?: number | null
          progress_percentage?: number | null
          risk_factors?: string[] | null
          status?: string | null
          target_value?: number | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          current_value?: number | null
          deal_id?: string | null
          id?: string
          is_at_risk?: boolean | null
          measurement_end_date?: string | null
          measurement_start_date?: string | null
          metric_type?: string
          milestone_name?: string
          notes?: string | null
          payment_due_date?: string | null
          payout_amount?: number | null
          progress_percentage?: number | null
          risk_factors?: string[] | null
          status?: string | null
          target_value?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "earnout_milestones_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "earnout_milestones_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
        ]
      }
      earnout_schedules: {
        Row: {
          actual_value: number | null
          created_at: string | null
          data_source: string | null
          deal_id: string | null
          id: string
          measurement_notes: string | null
          milestone_id: string | null
          projected_value: number | null
          schedule_date: string
          variance: number | null
          variance_percentage: number | null
        }
        Insert: {
          actual_value?: number | null
          created_at?: string | null
          data_source?: string | null
          deal_id?: string | null
          id?: string
          measurement_notes?: string | null
          milestone_id?: string | null
          projected_value?: number | null
          schedule_date: string
          variance?: number | null
          variance_percentage?: number | null
        }
        Update: {
          actual_value?: number | null
          created_at?: string | null
          data_source?: string | null
          deal_id?: string | null
          id?: string
          measurement_notes?: string | null
          milestone_id?: string | null
          projected_value?: number | null
          schedule_date?: string
          variance?: number | null
          variance_percentage?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "earnout_schedules_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "earnout_schedules_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
          {
            foreignKeyName: "earnout_schedules_milestone_id_fkey"
            columns: ["milestone_id"]
            isOneToOne: false
            referencedRelation: "earnout_milestones"
            referencedColumns: ["id"]
          },
        ]
      }
      entity_hierarchy: {
        Row: {
          child_entity_id: string
          created_at: string
          effective_date: string | null
          id: string
          metadata: Json | null
          ownership_percentage: number | null
          parent_entity_id: string | null
          relationship_type: string | null
        }
        Insert: {
          child_entity_id: string
          created_at?: string
          effective_date?: string | null
          id?: string
          metadata?: Json | null
          ownership_percentage?: number | null
          parent_entity_id?: string | null
          relationship_type?: string | null
        }
        Update: {
          child_entity_id?: string
          created_at?: string
          effective_date?: string | null
          id?: string
          metadata?: Json | null
          ownership_percentage?: number | null
          parent_entity_id?: string | null
          relationship_type?: string | null
        }
        Relationships: []
      }
      entity_matches: {
        Row: {
          confidence_score: number
          created_at: string | null
          entity_a_id: string
          entity_b_id: string
          entity_type: string
          id: string
          match_evidence: Json | null
          merged_to_id: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string | null
        }
        Insert: {
          confidence_score: number
          created_at?: string | null
          entity_a_id: string
          entity_b_id: string
          entity_type: string
          id?: string
          match_evidence?: Json | null
          merged_to_id?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string | null
        }
        Update: {
          confidence_score?: number
          created_at?: string | null
          entity_a_id?: string
          entity_b_id?: string
          entity_type?: string
          id?: string
          match_evidence?: Json | null
          merged_to_id?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "entity_matches_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      entity_network: {
        Row: {
          connected_entity_id: string
          connected_entity_type: string
          connection_strength: number | null
          connection_type: string
          deal_ids: string[] | null
          discovered_at: string | null
          entity_id: string
          entity_type: string
          evidence: Json | null
          id: string
          verified_at: string | null
          verified_by: string | null
        }
        Insert: {
          connected_entity_id: string
          connected_entity_type: string
          connection_strength?: number | null
          connection_type: string
          deal_ids?: string[] | null
          discovered_at?: string | null
          entity_id: string
          entity_type: string
          evidence?: Json | null
          id?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          connected_entity_id?: string
          connected_entity_type?: string
          connection_strength?: number | null
          connection_type?: string
          deal_ids?: string[] | null
          discovered_at?: string | null
          entity_id?: string
          entity_type?: string
          evidence?: Json | null
          id?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "entity_network_verified_by_fkey"
            columns: ["verified_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      esg_scores: {
        Row: {
          assessment_date: string | null
          assessor: string | null
          created_at: string
          deal_id: string | null
          environmental_score: number | null
          governance_score: number | null
          id: string
          improvement_areas: Json | null
          key_findings: Json | null
          methodology: string | null
          overall_score: number | null
          portfolio_company_id: string | null
          social_score: number | null
          updated_at: string
        }
        Insert: {
          assessment_date?: string | null
          assessor?: string | null
          created_at?: string
          deal_id?: string | null
          environmental_score?: number | null
          governance_score?: number | null
          id?: string
          improvement_areas?: Json | null
          key_findings?: Json | null
          methodology?: string | null
          overall_score?: number | null
          portfolio_company_id?: string | null
          social_score?: number | null
          updated_at?: string
        }
        Update: {
          assessment_date?: string | null
          assessor?: string | null
          created_at?: string
          deal_id?: string | null
          environmental_score?: number | null
          governance_score?: number | null
          id?: string
          improvement_areas?: Json | null
          key_findings?: Json | null
          methodology?: string | null
          overall_score?: number | null
          portfolio_company_id?: string | null
          social_score?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "esg_scores_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "esg_scores_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
        ]
      }
      extraction_corrections: {
        Row: {
          corrected_extraction: Json
          correction_notes: string | null
          created_at: string
          document_type: string
          id: string
          original_extraction: Json
          user_id: string
        }
        Insert: {
          corrected_extraction: Json
          correction_notes?: string | null
          created_at?: string
          document_type: string
          id?: string
          original_extraction: Json
          user_id: string
        }
        Update: {
          corrected_extraction?: Json
          correction_notes?: string | null
          created_at?: string
          document_type?: string
          id?: string
          original_extraction?: Json
          user_id?: string
        }
        Relationships: []
      }
      funds_flow_items: {
        Row: {
          amount: number
          category: string | null
          created_at: string | null
          deal_id: string | null
          description: string
          destination_account: string | null
          flow_order: number
          id: string
          notes: string | null
          payment_method: string | null
          source_account: string | null
          status: string | null
          wire_reference: string | null
        }
        Insert: {
          amount: number
          category?: string | null
          created_at?: string | null
          deal_id?: string | null
          description: string
          destination_account?: string | null
          flow_order: number
          id?: string
          notes?: string | null
          payment_method?: string | null
          source_account?: string | null
          status?: string | null
          wire_reference?: string | null
        }
        Update: {
          amount?: number
          category?: string | null
          created_at?: string | null
          deal_id?: string | null
          description?: string
          destination_account?: string | null
          flow_order?: number
          id?: string
          notes?: string | null
          payment_method?: string | null
          source_account?: string | null
          status?: string | null
          wire_reference?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "funds_flow_items_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "funds_flow_items_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
        ]
      }
      funds_flow_line_items: {
        Row: {
          amount: number
          category: string
          created_at: string | null
          description: string
          formula: string | null
          funds_flow_id: string | null
          id: string
          line_number: number
          party_id: string | null
          recipient_id: string | null
          source_document_id: string | null
          source_field: string | null
          verified: boolean | null
          verified_at: string | null
          verified_by: string | null
        }
        Insert: {
          amount: number
          category: string
          created_at?: string | null
          description: string
          formula?: string | null
          funds_flow_id?: string | null
          id?: string
          line_number: number
          party_id?: string | null
          recipient_id?: string | null
          source_document_id?: string | null
          source_field?: string | null
          verified?: boolean | null
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          amount?: number
          category?: string
          created_at?: string | null
          description?: string
          formula?: string | null
          funds_flow_id?: string | null
          id?: string
          line_number?: number
          party_id?: string | null
          recipient_id?: string | null
          source_document_id?: string | null
          source_field?: string | null
          verified?: boolean | null
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "funds_flow_line_items_funds_flow_id_fkey"
            columns: ["funds_flow_id"]
            isOneToOne: false
            referencedRelation: "smart_funds_flow"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "funds_flow_line_items_party_id_fkey"
            columns: ["party_id"]
            isOneToOne: false
            referencedRelation: "parties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "funds_flow_line_items_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "recipients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "funds_flow_line_items_source_document_id_fkey"
            columns: ["source_document_id"]
            isOneToOne: false
            referencedRelation: "deal_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "funds_flow_line_items_verified_by_fkey"
            columns: ["verified_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      indemnification_claims: {
        Row: {
          approved_amount: number | null
          arbitration_required: boolean | null
          basket_threshold: number | null
          basket_type: string | null
          cap_amount: number | null
          cap_type: string | null
          claim_amount: number
          claim_category: string | null
          claim_description: string
          claim_type: string
          claiming_party_id: string | null
          created_at: string | null
          deal_id: string | null
          dispute_notes: string | null
          escrow_account_id: string | null
          id: string
          indemnifying_party_id: string | null
          resolution_date: string | null
          response_deadline: string | null
          status: string | null
          submission_date: string
          supporting_documents: string[] | null
          survival_expiration: string | null
          survival_period_months: number | null
          updated_at: string | null
        }
        Insert: {
          approved_amount?: number | null
          arbitration_required?: boolean | null
          basket_threshold?: number | null
          basket_type?: string | null
          cap_amount?: number | null
          cap_type?: string | null
          claim_amount: number
          claim_category?: string | null
          claim_description: string
          claim_type: string
          claiming_party_id?: string | null
          created_at?: string | null
          deal_id?: string | null
          dispute_notes?: string | null
          escrow_account_id?: string | null
          id?: string
          indemnifying_party_id?: string | null
          resolution_date?: string | null
          response_deadline?: string | null
          status?: string | null
          submission_date: string
          supporting_documents?: string[] | null
          survival_expiration?: string | null
          survival_period_months?: number | null
          updated_at?: string | null
        }
        Update: {
          approved_amount?: number | null
          arbitration_required?: boolean | null
          basket_threshold?: number | null
          basket_type?: string | null
          cap_amount?: number | null
          cap_type?: string | null
          claim_amount?: number
          claim_category?: string | null
          claim_description?: string
          claim_type?: string
          claiming_party_id?: string | null
          created_at?: string | null
          deal_id?: string | null
          dispute_notes?: string | null
          escrow_account_id?: string | null
          id?: string
          indemnifying_party_id?: string | null
          resolution_date?: string | null
          response_deadline?: string | null
          status?: string | null
          submission_date?: string
          supporting_documents?: string[] | null
          survival_expiration?: string | null
          survival_period_months?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "indemnification_claims_claiming_party_id_fkey"
            columns: ["claiming_party_id"]
            isOneToOne: false
            referencedRelation: "parties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "indemnification_claims_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "indemnification_claims_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
          {
            foreignKeyName: "indemnification_claims_indemnifying_party_id_fkey"
            columns: ["indemnifying_party_id"]
            isOneToOne: false
            referencedRelation: "parties"
            referencedColumns: ["id"]
          },
        ]
      }
      integration_credentials: {
        Row: {
          access_token: string | null
          api_key_encrypted: string | null
          created_at: string | null
          credential_type: string
          environment: string | null
          expires_at: string | null
          id: string
          integration_id: string
          last_sync_at: string | null
          metadata: Json | null
          provider: string
          refresh_token: string | null
          scopes: string[] | null
          secret_key_encrypted: string | null
          status: string | null
          unified_platform: string | null
          updated_at: string | null
          user_id: string | null
          webhook_url: string | null
        }
        Insert: {
          access_token?: string | null
          api_key_encrypted?: string | null
          created_at?: string | null
          credential_type: string
          environment?: string | null
          expires_at?: string | null
          id?: string
          integration_id: string
          last_sync_at?: string | null
          metadata?: Json | null
          provider: string
          refresh_token?: string | null
          scopes?: string[] | null
          secret_key_encrypted?: string | null
          status?: string | null
          unified_platform?: string | null
          updated_at?: string | null
          user_id?: string | null
          webhook_url?: string | null
        }
        Update: {
          access_token?: string | null
          api_key_encrypted?: string | null
          created_at?: string | null
          credential_type?: string
          environment?: string | null
          expires_at?: string | null
          id?: string
          integration_id?: string
          last_sync_at?: string | null
          metadata?: Json | null
          provider?: string
          refresh_token?: string | null
          scopes?: string[] | null
          secret_key_encrypted?: string | null
          status?: string | null
          unified_platform?: string | null
          updated_at?: string | null
          user_id?: string | null
          webhook_url?: string | null
        }
        Relationships: []
      }
      jpmorgan_approvals: {
        Row: {
          approval_type: string
          approved: boolean | null
          approved_at: string | null
          approver_id: string | null
          id: string
          notes: string | null
          wire_request_id: string | null
        }
        Insert: {
          approval_type: string
          approved?: boolean | null
          approved_at?: string | null
          approver_id?: string | null
          id?: string
          notes?: string | null
          wire_request_id?: string | null
        }
        Update: {
          approval_type?: string
          approved?: boolean | null
          approved_at?: string | null
          approver_id?: string | null
          id?: string
          notes?: string | null
          wire_request_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "jpmorgan_approvals_approver_id_fkey"
            columns: ["approver_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jpmorgan_approvals_wire_request_id_fkey"
            columns: ["wire_request_id"]
            isOneToOne: false
            referencedRelation: "jpmorgan_wire_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      jpmorgan_wire_requests: {
        Row: {
          amount: number
          beneficiary_account: string
          beneficiary_bank_code: string | null
          beneficiary_name: string
          created_at: string | null
          currency: string | null
          deal_id: string | null
          fx_rate: number | null
          id: string
          jpm_reference_id: string | null
          payment_id: string | null
          status: string | null
          wire_type: string | null
        }
        Insert: {
          amount: number
          beneficiary_account: string
          beneficiary_bank_code?: string | null
          beneficiary_name: string
          created_at?: string | null
          currency?: string | null
          deal_id?: string | null
          fx_rate?: number | null
          id?: string
          jpm_reference_id?: string | null
          payment_id?: string | null
          status?: string | null
          wire_type?: string | null
        }
        Update: {
          amount?: number
          beneficiary_account?: string
          beneficiary_bank_code?: string | null
          beneficiary_name?: string
          created_at?: string | null
          currency?: string | null
          deal_id?: string | null
          fx_rate?: number | null
          id?: string
          jpm_reference_id?: string | null
          payment_id?: string | null
          status?: string | null
          wire_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "jpmorgan_wire_requests_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jpmorgan_wire_requests_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
          {
            foreignKeyName: "jpmorgan_wire_requests_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
        ]
      }
      kyc_approvals: {
        Row: {
          approval_type: string
          approved_at: string | null
          approved_by: string | null
          created_at: string
          deal_id: string
          id: string
          notes: string | null
          status: string
          updated_at: string
        }
        Insert: {
          approval_type: string
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          deal_id: string
          id?: string
          notes?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          approval_type?: string
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          deal_id?: string
          id?: string
          notes?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "kyc_approvals_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kyc_approvals_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kyc_approvals_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
        ]
      }
      kyc_bank_accounts: {
        Row: {
          account_last4: string | null
          bank_name: string | null
          country: string | null
          created_at: string
          currency: string | null
          id: string
          kyc_recipient_id: string
          method: string
          routing_last4: string | null
          status: string
          updated_at: string
          verified_at: string | null
          verified_by: string | null
        }
        Insert: {
          account_last4?: string | null
          bank_name?: string | null
          country?: string | null
          created_at?: string
          currency?: string | null
          id?: string
          kyc_recipient_id: string
          method?: string
          routing_last4?: string | null
          status?: string
          updated_at?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          account_last4?: string | null
          bank_name?: string | null
          country?: string | null
          created_at?: string
          currency?: string | null
          id?: string
          kyc_recipient_id?: string
          method?: string
          routing_last4?: string | null
          status?: string
          updated_at?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "kyc_bank_accounts_kyc_recipient_id_fkey"
            columns: ["kyc_recipient_id"]
            isOneToOne: false
            referencedRelation: "kyc_recipients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kyc_bank_accounts_verified_by_fkey"
            columns: ["verified_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      kyc_data: {
        Row: {
          account_number: string | null
          address_line1: string | null
          address_line2: string | null
          bank_name: string | null
          city: string | null
          country: string | null
          created_at: string
          date_of_birth: string | null
          full_name: string
          iban: string | null
          id: string
          phone: string | null
          postal_code: string | null
          recipient_id: string
          reviewed_at: string | null
          reviewed_by: string | null
          routing_number: string | null
          state: string | null
          submitted_at: string | null
          swift_bic: string | null
          tax_id: string | null
          updated_at: string
        }
        Insert: {
          account_number?: string | null
          address_line1?: string | null
          address_line2?: string | null
          bank_name?: string | null
          city?: string | null
          country?: string | null
          created_at?: string
          date_of_birth?: string | null
          full_name: string
          iban?: string | null
          id?: string
          phone?: string | null
          postal_code?: string | null
          recipient_id: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          routing_number?: string | null
          state?: string | null
          submitted_at?: string | null
          swift_bic?: string | null
          tax_id?: string | null
          updated_at?: string
        }
        Update: {
          account_number?: string | null
          address_line1?: string | null
          address_line2?: string | null
          bank_name?: string | null
          city?: string | null
          country?: string | null
          created_at?: string
          date_of_birth?: string | null
          full_name?: string
          iban?: string | null
          id?: string
          phone?: string | null
          postal_code?: string | null
          recipient_id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          routing_number?: string | null
          state?: string | null
          submitted_at?: string | null
          swift_bic?: string | null
          tax_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "kyc_data_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: true
            referencedRelation: "recipients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kyc_data_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      kyc_documents: {
        Row: {
          ai_extracted_fields: Json | null
          document_type: string
          extraction_confidence: Json | null
          extraction_status: string | null
          file_name: string
          file_path: string
          id: string
          recipient_confirmed_at: string | null
          recipient_id: string
          uploaded_at: string
        }
        Insert: {
          ai_extracted_fields?: Json | null
          document_type: string
          extraction_confidence?: Json | null
          extraction_status?: string | null
          file_name: string
          file_path: string
          id?: string
          recipient_confirmed_at?: string | null
          recipient_id: string
          uploaded_at?: string
        }
        Update: {
          ai_extracted_fields?: Json | null
          document_type?: string
          extraction_confidence?: Json | null
          extraction_status?: string | null
          file_name?: string
          file_path?: string
          id?: string
          recipient_confirmed_at?: string | null
          recipient_id?: string
          uploaded_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "kyc_documents_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "recipients"
            referencedColumns: ["id"]
          },
        ]
      }
      kyc_portal_sessions: {
        Row: {
          created_at: string
          device_meta: Json | null
          id: string
          ip_address: string | null
          kyc_link_id: string | null
          otp_attempts: number | null
          otp_code_hash: string | null
          otp_sent_at: string | null
          otp_verified_at: string | null
          session_expires_at: string | null
          session_token: string | null
        }
        Insert: {
          created_at?: string
          device_meta?: Json | null
          id?: string
          ip_address?: string | null
          kyc_link_id?: string | null
          otp_attempts?: number | null
          otp_code_hash?: string | null
          otp_sent_at?: string | null
          otp_verified_at?: string | null
          session_expires_at?: string | null
          session_token?: string | null
        }
        Update: {
          created_at?: string
          device_meta?: Json | null
          id?: string
          ip_address?: string | null
          kyc_link_id?: string | null
          otp_attempts?: number | null
          otp_code_hash?: string | null
          otp_sent_at?: string | null
          otp_verified_at?: string | null
          session_expires_at?: string | null
          session_token?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "kyc_portal_sessions_kyc_link_id_fkey"
            columns: ["kyc_link_id"]
            isOneToOne: false
            referencedRelation: "kyc_secure_links"
            referencedColumns: ["id"]
          },
        ]
      }
      kyc_recipients: {
        Row: {
          assigned_reviewer: string | null
          blockers: string[] | null
          created_at: string
          deal_id: string | null
          id: string
          kyc_status: string
          payout_amount: number | null
          payout_percent: number | null
          recipient_id: string | null
          recipient_name: string
          recipient_type: string
          risk_level: string | null
          updated_at: string
          verified_at: string | null
          verified_by: string | null
        }
        Insert: {
          assigned_reviewer?: string | null
          blockers?: string[] | null
          created_at?: string
          deal_id?: string | null
          id?: string
          kyc_status?: string
          payout_amount?: number | null
          payout_percent?: number | null
          recipient_id?: string | null
          recipient_name: string
          recipient_type?: string
          risk_level?: string | null
          updated_at?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          assigned_reviewer?: string | null
          blockers?: string[] | null
          created_at?: string
          deal_id?: string | null
          id?: string
          kyc_status?: string
          payout_amount?: number | null
          payout_percent?: number | null
          recipient_id?: string | null
          recipient_name?: string
          recipient_type?: string
          risk_level?: string | null
          updated_at?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "kyc_recipients_assigned_reviewer_fkey"
            columns: ["assigned_reviewer"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kyc_recipients_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kyc_recipients_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
          {
            foreignKeyName: "kyc_recipients_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "recipients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kyc_recipients_verified_by_fkey"
            columns: ["verified_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      kyc_screenings: {
        Row: {
          created_at: string
          dismissal_reason: string | null
          id: string
          kyc_recipient_id: string
          match_candidates: Json | null
          results: Json | null
          reviewed_at: string | null
          reviewed_by: string | null
          run_at: string
          screening_type: string
          status: string
        }
        Insert: {
          created_at?: string
          dismissal_reason?: string | null
          id?: string
          kyc_recipient_id: string
          match_candidates?: Json | null
          results?: Json | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          run_at?: string
          screening_type: string
          status?: string
        }
        Update: {
          created_at?: string
          dismissal_reason?: string | null
          id?: string
          kyc_recipient_id?: string
          match_candidates?: Json | null
          results?: Json | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          run_at?: string
          screening_type?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "kyc_screenings_kyc_recipient_id_fkey"
            columns: ["kyc_recipient_id"]
            isOneToOne: false
            referencedRelation: "kyc_recipients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kyc_screenings_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      kyc_secure_links: {
        Row: {
          accessed_at: string | null
          created_at: string
          created_by: string | null
          email_sent_at: string | null
          expires_at: string
          id: string
          kyc_recipient_id: string
          recipient_email: string | null
          reminder_count: number | null
          token: string
        }
        Insert: {
          accessed_at?: string | null
          created_at?: string
          created_by?: string | null
          email_sent_at?: string | null
          expires_at: string
          id?: string
          kyc_recipient_id: string
          recipient_email?: string | null
          reminder_count?: number | null
          token: string
        }
        Update: {
          accessed_at?: string | null
          created_at?: string
          created_by?: string | null
          email_sent_at?: string | null
          expires_at?: string
          id?: string
          kyc_recipient_id?: string
          recipient_email?: string | null
          reminder_count?: number | null
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "kyc_secure_links_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kyc_secure_links_kyc_recipient_id_fkey"
            columns: ["kyc_recipient_id"]
            isOneToOne: false
            referencedRelation: "kyc_recipients"
            referencedColumns: ["id"]
          },
        ]
      }
      kyc_submissions: {
        Row: {
          bank_data: Json | null
          consent_accepted_at: string | null
          created_at: string
          current_step: number | null
          id: string
          identity_data: Json | null
          kyc_recipient_id: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          reviewer_notes: string | null
          status: string
          submission_ip: string | null
          submitted_at: string | null
          tax_data: Json | null
          updated_at: string
        }
        Insert: {
          bank_data?: Json | null
          consent_accepted_at?: string | null
          created_at?: string
          current_step?: number | null
          id?: string
          identity_data?: Json | null
          kyc_recipient_id?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          reviewer_notes?: string | null
          status?: string
          submission_ip?: string | null
          submitted_at?: string | null
          tax_data?: Json | null
          updated_at?: string
        }
        Update: {
          bank_data?: Json | null
          consent_accepted_at?: string | null
          created_at?: string
          current_step?: number | null
          id?: string
          identity_data?: Json | null
          kyc_recipient_id?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          reviewer_notes?: string | null
          status?: string
          submission_ip?: string | null
          submitted_at?: string | null
          tax_data?: Json | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "kyc_submissions_kyc_recipient_id_fkey"
            columns: ["kyc_recipient_id"]
            isOneToOne: false
            referencedRelation: "kyc_recipients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kyc_submissions_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      lp_performance: {
        Row: {
          calculated_at: string | null
          created_at: string | null
          deal_id: string | null
          dpi: number | null
          fund_id: string | null
          geography: string | null
          id: string
          invested_capital: number | null
          irr: number | null
          moic: number | null
          origination_channel: string | null
          performance_quartile: number | null
          realized_value: number | null
          sector: string | null
          tvpi: number | null
          unrealized_value: number | null
          vintage_year: number | null
        }
        Insert: {
          calculated_at?: string | null
          created_at?: string | null
          deal_id?: string | null
          dpi?: number | null
          fund_id?: string | null
          geography?: string | null
          id?: string
          invested_capital?: number | null
          irr?: number | null
          moic?: number | null
          origination_channel?: string | null
          performance_quartile?: number | null
          realized_value?: number | null
          sector?: string | null
          tvpi?: number | null
          unrealized_value?: number | null
          vintage_year?: number | null
        }
        Update: {
          calculated_at?: string | null
          created_at?: string | null
          deal_id?: string | null
          dpi?: number | null
          fund_id?: string | null
          geography?: string | null
          id?: string
          invested_capital?: number | null
          irr?: number | null
          moic?: number | null
          origination_channel?: string | null
          performance_quartile?: number | null
          realized_value?: number | null
          sector?: string | null
          tvpi?: number | null
          unrealized_value?: number | null
          vintage_year?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "lp_performance_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lp_performance_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
        ]
      }
      messages: {
        Row: {
          content: string
          conversation_type: string
          created_at: string
          deal_id: string
          id: string
          reference_id: string | null
          reference_type: string | null
          user_id: string
        }
        Insert: {
          content: string
          conversation_type: string
          created_at?: string
          deal_id: string
          id?: string
          reference_id?: string | null
          reference_type?: string | null
          user_id: string
        }
        Update: {
          content?: string
          conversation_type?: string
          created_at?: string
          deal_id?: string
          id?: string
          reference_id?: string | null
          reference_type?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
          {
            foreignKeyName: "messages_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      metric_definitions: {
        Row: {
          category: Database["public"]["Enums"]["metric_category"]
          created_at: string | null
          description: string | null
          display_format: string | null
          display_name: string
          display_precision: number | null
          is_additive: boolean | null
          metric_type: string
          related_metrics: string[] | null
          sign_convention: string | null
          typical_sources: string[] | null
          validation_rules: Json | null
        }
        Insert: {
          category: Database["public"]["Enums"]["metric_category"]
          created_at?: string | null
          description?: string | null
          display_format?: string | null
          display_name: string
          display_precision?: number | null
          is_additive?: boolean | null
          metric_type: string
          related_metrics?: string[] | null
          sign_convention?: string | null
          typical_sources?: string[] | null
          validation_rules?: Json | null
        }
        Update: {
          category?: Database["public"]["Enums"]["metric_category"]
          created_at?: string | null
          description?: string | null
          display_format?: string | null
          display_name?: string
          display_precision?: number | null
          is_additive?: boolean | null
          metric_type?: string
          related_metrics?: string[] | null
          sign_convention?: string | null
          typical_sources?: string[] | null
          validation_rules?: Json | null
        }
        Relationships: []
      }
      metric_discrepancies: {
        Row: {
          conflicting_metric_id: string | null
          conflicting_source_id: string | null
          conflicting_source_name: string | null
          conflicting_value: number
          created_at: string | null
          deal_id: string
          detected_at: string | null
          discrepancy_type: string | null
          id: string
          likely_explanation: string | null
          metric_type: string
          period_end_date: string | null
          period_type: string | null
          primary_metric_id: string | null
          primary_source_id: string | null
          primary_source_name: string | null
          primary_value: number
          resolution_note: string | null
          resolution_type: string | null
          resolved_at: string | null
          resolved_by: string | null
          resolved_value: number | null
          severity: string | null
          status: string | null
          updated_at: string | null
          variance_amount: number | null
          variance_direction: string | null
          variance_percent: number | null
        }
        Insert: {
          conflicting_metric_id?: string | null
          conflicting_source_id?: string | null
          conflicting_source_name?: string | null
          conflicting_value: number
          created_at?: string | null
          deal_id: string
          detected_at?: string | null
          discrepancy_type?: string | null
          id?: string
          likely_explanation?: string | null
          metric_type: string
          period_end_date?: string | null
          period_type?: string | null
          primary_metric_id?: string | null
          primary_source_id?: string | null
          primary_source_name?: string | null
          primary_value: number
          resolution_note?: string | null
          resolution_type?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          resolved_value?: number | null
          severity?: string | null
          status?: string | null
          updated_at?: string | null
          variance_amount?: number | null
          variance_direction?: string | null
          variance_percent?: number | null
        }
        Update: {
          conflicting_metric_id?: string | null
          conflicting_source_id?: string | null
          conflicting_source_name?: string | null
          conflicting_value?: number
          created_at?: string | null
          deal_id?: string
          detected_at?: string | null
          discrepancy_type?: string | null
          id?: string
          likely_explanation?: string | null
          metric_type?: string
          period_end_date?: string | null
          period_type?: string | null
          primary_metric_id?: string | null
          primary_source_id?: string | null
          primary_source_name?: string | null
          primary_value?: number
          resolution_note?: string | null
          resolution_type?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          resolved_value?: number | null
          severity?: string | null
          status?: string | null
          updated_at?: string | null
          variance_amount?: number | null
          variance_direction?: string | null
          variance_percent?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "metric_discrepancies_conflicting_metric_id_fkey"
            columns: ["conflicting_metric_id"]
            isOneToOne: false
            referencedRelation: "deal_financials"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "metric_discrepancies_conflicting_source_id_fkey"
            columns: ["conflicting_source_id"]
            isOneToOne: false
            referencedRelation: "deal_financials"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "metric_discrepancies_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "metric_discrepancies_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
          {
            foreignKeyName: "metric_discrepancies_primary_metric_id_fkey"
            columns: ["primary_metric_id"]
            isOneToOne: false
            referencedRelation: "deal_financials"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "metric_discrepancies_primary_source_id_fkey"
            columns: ["primary_source_id"]
            isOneToOne: false
            referencedRelation: "deal_financials"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "metric_discrepancies_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      metric_history: {
        Row: {
          change_source: string | null
          change_type: string
          changed_at: string | null
          changed_by: string | null
          deal_id: string
          field_changed: string | null
          id: string
          ip_address: unknown
          metric_id: string
          new_value: Json | null
          old_value: Json | null
          session_id: string | null
          user_agent: string | null
        }
        Insert: {
          change_source?: string | null
          change_type: string
          changed_at?: string | null
          changed_by?: string | null
          deal_id: string
          field_changed?: string | null
          id?: string
          ip_address?: unknown
          metric_id: string
          new_value?: Json | null
          old_value?: Json | null
          session_id?: string | null
          user_agent?: string | null
        }
        Update: {
          change_source?: string | null
          change_type?: string
          changed_at?: string | null
          changed_by?: string | null
          deal_id?: string
          field_changed?: string | null
          id?: string
          ip_address?: unknown
          metric_id?: string
          new_value?: Json | null
          old_value?: Json | null
          session_id?: string | null
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "metric_history_changed_by_fkey"
            columns: ["changed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "metric_history_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "metric_history_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
          {
            foreignKeyName: "metric_history_metric_id_fkey"
            columns: ["metric_id"]
            isOneToOne: false
            referencedRelation: "deal_financials"
            referencedColumns: ["id"]
          },
        ]
      }
      mt_ledger_accounts: {
        Row: {
          account_type: string
          amount: number
          category: string
          created_at: string | null
          id: string
          ledger_id: string | null
          metadata: Json | null
          mt_account_id: string | null
          name: string
          normal_balance: string | null
          status: string | null
          updated_at: string | null
        }
        Insert: {
          account_type: string
          amount?: number
          category: string
          created_at?: string | null
          id?: string
          ledger_id?: string | null
          metadata?: Json | null
          mt_account_id?: string | null
          name: string
          normal_balance?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          account_type?: string
          amount?: number
          category?: string
          created_at?: string | null
          id?: string
          ledger_id?: string | null
          metadata?: Json | null
          mt_account_id?: string | null
          name?: string
          normal_balance?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mt_ledger_accounts_ledger_id_fkey"
            columns: ["ledger_id"]
            isOneToOne: false
            referencedRelation: "mt_ledgers"
            referencedColumns: ["id"]
          },
        ]
      }
      mt_ledgers: {
        Row: {
          created_at: string | null
          currency: string | null
          deal_id: string | null
          id: string
          is_balanced: boolean | null
          mt_ledger_id: string
          name: string
          status: string | null
          total_sources: number | null
          total_uses: number | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          currency?: string | null
          deal_id?: string | null
          id?: string
          is_balanced?: boolean | null
          mt_ledger_id: string
          name: string
          status?: string | null
          total_sources?: number | null
          total_uses?: number | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          currency?: string | null
          deal_id?: string | null
          id?: string
          is_balanced?: boolean | null
          mt_ledger_id?: string
          name?: string
          status?: string | null
          total_sources?: number | null
          total_uses?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mt_ledgers_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: true
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mt_ledgers_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: true
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
        ]
      }
      newton_agent_runs: {
        Row: {
          agent_id: string
          completed_at: string | null
          error_message: string | null
          execution_time_ms: number | null
          id: string
          result_data: Json | null
          started_at: string
          status: Database["public"]["Enums"]["agent_run_status"]
        }
        Insert: {
          agent_id: string
          completed_at?: string | null
          error_message?: string | null
          execution_time_ms?: number | null
          id?: string
          result_data?: Json | null
          started_at?: string
          status?: Database["public"]["Enums"]["agent_run_status"]
        }
        Update: {
          agent_id?: string
          completed_at?: string | null
          error_message?: string | null
          execution_time_ms?: number | null
          id?: string
          result_data?: Json | null
          started_at?: string
          status?: Database["public"]["Enums"]["agent_run_status"]
        }
        Relationships: [
          {
            foreignKeyName: "newton_agent_runs_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "newton_agents"
            referencedColumns: ["id"]
          },
        ]
      }
      newton_agents: {
        Row: {
          created_at: string
          description: string | null
          flow_definition: Json | null
          id: string
          last_run_at: string | null
          name: string
          run_count: number | null
          status: Database["public"]["Enums"]["agent_status"]
          success_count: number | null
          trigger_config: Json | null
          trigger_type: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          flow_definition?: Json | null
          id?: string
          last_run_at?: string | null
          name: string
          run_count?: number | null
          status?: Database["public"]["Enums"]["agent_status"]
          success_count?: number | null
          trigger_config?: Json | null
          trigger_type: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          flow_definition?: Json | null
          id?: string
          last_run_at?: string | null
          name?: string
          run_count?: number | null
          status?: Database["public"]["Enums"]["agent_status"]
          success_count?: number | null
          trigger_config?: Json | null
          trigger_type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      newton_conversations: {
        Row: {
          context_page: string | null
          created_at: string
          id: string
          title: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          context_page?: string | null
          created_at?: string
          id?: string
          title?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          context_page?: string | null
          created_at?: string
          id?: string
          title?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      newton_messages: {
        Row: {
          action: Json | null
          content: string
          conversation_id: string
          created_at: string
          id: string
          role: string
        }
        Insert: {
          action?: Json | null
          content: string
          conversation_id: string
          created_at?: string
          id?: string
          role: string
        }
        Update: {
          action?: Json | null
          content?: string
          conversation_id?: string
          created_at?: string
          id?: string
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "newton_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "newton_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      newton_preferences: {
        Row: {
          created_at: string
          frequently_used_queries: string[] | null
          preferences: Json
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          frequently_used_queries?: string[] | null
          preferences?: Json
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          frequently_used_queries?: string[] | null
          preferences?: Json
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          created_at: string
          deal_id: string | null
          id: string
          message: string
          read: boolean | null
          read_at: string | null
          title: string
          type: Database["public"]["Enums"]["notification_type"]
          user_id: string
        }
        Insert: {
          created_at?: string
          deal_id?: string | null
          id?: string
          message: string
          read?: boolean | null
          read_at?: string | null
          title: string
          type: Database["public"]["Enums"]["notification_type"]
          user_id: string
        }
        Update: {
          created_at?: string
          deal_id?: string | null
          id?: string
          message?: string
          read?: boolean | null
          read_at?: string | null
          title?: string
          type?: Database["public"]["Enums"]["notification_type"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ofac_screening_results: {
        Row: {
          blocked_reason: string | null
          created_at: string | null
          deal_id: string | null
          id: string
          match_found: boolean | null
          match_score: number | null
          matched_entity: string | null
          matched_list: string | null
          matched_program: string | null
          party_id: string | null
          recipient_id: string | null
          review_notes: string | null
          review_status: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          screen_type: string
          screened_at: string | null
          screened_name: string
        }
        Insert: {
          blocked_reason?: string | null
          created_at?: string | null
          deal_id?: string | null
          id?: string
          match_found?: boolean | null
          match_score?: number | null
          matched_entity?: string | null
          matched_list?: string | null
          matched_program?: string | null
          party_id?: string | null
          recipient_id?: string | null
          review_notes?: string | null
          review_status?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          screen_type: string
          screened_at?: string | null
          screened_name: string
        }
        Update: {
          blocked_reason?: string | null
          created_at?: string | null
          deal_id?: string | null
          id?: string
          match_found?: boolean | null
          match_score?: number | null
          matched_entity?: string | null
          matched_list?: string | null
          matched_program?: string | null
          party_id?: string | null
          recipient_id?: string | null
          review_notes?: string | null
          review_status?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          screen_type?: string
          screened_at?: string | null
          screened_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "ofac_screening_results_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ofac_screening_results_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
          {
            foreignKeyName: "ofac_screening_results_party_id_fkey"
            columns: ["party_id"]
            isOneToOne: false
            referencedRelation: "parties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ofac_screening_results_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "recipients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ofac_screening_results_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ontology_capital_call_allocations: {
        Row: {
          allocated_amount: number
          capital_call_id: string
          created_at: string
          funded_amount: number | null
          funded_at: string | null
          id: string
          lp_id: string
          metadata: Json | null
          status: string | null
          updated_at: string
          wire_reference: string | null
        }
        Insert: {
          allocated_amount: number
          capital_call_id: string
          created_at?: string
          funded_amount?: number | null
          funded_at?: string | null
          id?: string
          lp_id: string
          metadata?: Json | null
          status?: string | null
          updated_at?: string
          wire_reference?: string | null
        }
        Update: {
          allocated_amount?: number
          capital_call_id?: string
          created_at?: string
          funded_amount?: number | null
          funded_at?: string | null
          id?: string
          lp_id?: string
          metadata?: Json | null
          status?: string | null
          updated_at?: string
          wire_reference?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ontology_capital_call_allocations_capital_call_id_fkey"
            columns: ["capital_call_id"]
            isOneToOne: false
            referencedRelation: "ontology_capital_calls"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ontology_capital_call_allocations_lp_id_fkey"
            columns: ["lp_id"]
            isOneToOne: false
            referencedRelation: "ontology_limited_partners"
            referencedColumns: ["id"]
          },
        ]
      }
      ontology_capital_calls: {
        Row: {
          call_number: number
          created_at: string
          due_date: string
          fund_id: string
          funded_amount: number | null
          funded_at: string | null
          id: string
          investment_name: string | null
          metadata: Json | null
          notice_sent_at: string | null
          outstanding_amount: number | null
          purpose: string | null
          reminder_sent_at: string | null
          status: string | null
          total_amount: number
          updated_at: string
        }
        Insert: {
          call_number: number
          created_at?: string
          due_date: string
          fund_id: string
          funded_amount?: number | null
          funded_at?: string | null
          id?: string
          investment_name?: string | null
          metadata?: Json | null
          notice_sent_at?: string | null
          outstanding_amount?: number | null
          purpose?: string | null
          reminder_sent_at?: string | null
          status?: string | null
          total_amount: number
          updated_at?: string
        }
        Update: {
          call_number?: number
          created_at?: string
          due_date?: string
          fund_id?: string
          funded_amount?: number | null
          funded_at?: string | null
          id?: string
          investment_name?: string | null
          metadata?: Json | null
          notice_sent_at?: string | null
          outstanding_amount?: number | null
          purpose?: string | null
          reminder_sent_at?: string | null
          status?: string | null
          total_amount?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ontology_capital_calls_fund_id_fkey"
            columns: ["fund_id"]
            isOneToOne: false
            referencedRelation: "ontology_funds"
            referencedColumns: ["id"]
          },
        ]
      }
      ontology_edges: {
        Row: {
          created_at: string
          created_by: string | null
          deal_id: string | null
          edge_type: Database["public"]["Enums"]["ontology_edge_type"]
          fund_id: string | null
          id: string
          is_active: boolean | null
          label: string | null
          properties: Json | null
          source_node_id: string
          source_node_type: string
          target_node_id: string
          target_node_type: string
          weight: number | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          deal_id?: string | null
          edge_type: Database["public"]["Enums"]["ontology_edge_type"]
          fund_id?: string | null
          id?: string
          is_active?: boolean | null
          label?: string | null
          properties?: Json | null
          source_node_id: string
          source_node_type: string
          target_node_id: string
          target_node_type: string
          weight?: number | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          deal_id?: string | null
          edge_type?: Database["public"]["Enums"]["ontology_edge_type"]
          fund_id?: string | null
          id?: string
          is_active?: boolean | null
          label?: string | null
          properties?: Json | null
          source_node_id?: string
          source_node_type?: string
          target_node_id?: string
          target_node_type?: string
          weight?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "ontology_edges_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ontology_edges_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ontology_edges_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
          {
            foreignKeyName: "ontology_edges_fund_id_fkey"
            columns: ["fund_id"]
            isOneToOne: false
            referencedRelation: "ontology_funds"
            referencedColumns: ["id"]
          },
        ]
      }
      ontology_founders: {
        Row: {
          created_at: string
          email: string | null
          employment_status: string | null
          id: string
          is_key_person: boolean | null
          metadata: Json | null
          name: string
          ownership_percentage: number | null
          role: string
          shares_owned: number | null
          target_company_id: string
          updated_at: string
          vesting_remaining_months: number | null
        }
        Insert: {
          created_at?: string
          email?: string | null
          employment_status?: string | null
          id?: string
          is_key_person?: boolean | null
          metadata?: Json | null
          name: string
          ownership_percentage?: number | null
          role: string
          shares_owned?: number | null
          target_company_id: string
          updated_at?: string
          vesting_remaining_months?: number | null
        }
        Update: {
          created_at?: string
          email?: string | null
          employment_status?: string | null
          id?: string
          is_key_person?: boolean | null
          metadata?: Json | null
          name?: string
          ownership_percentage?: number | null
          role?: string
          shares_owned?: number | null
          target_company_id?: string
          updated_at?: string
          vesting_remaining_months?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "ontology_founders_target_company_id_fkey"
            columns: ["target_company_id"]
            isOneToOne: false
            referencedRelation: "ontology_target_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      ontology_fund_bank_accounts: {
        Row: {
          account_last_four: string | null
          account_type: string
          balance: number | null
          bank_name: string
          created_at: string
          currency: string | null
          fund_id: string
          id: string
          is_primary: boolean | null
          is_verified: boolean | null
          metadata: Json | null
          routing_last_four: string | null
          updated_at: string
          verified_at: string | null
        }
        Insert: {
          account_last_four?: string | null
          account_type: string
          balance?: number | null
          bank_name: string
          created_at?: string
          currency?: string | null
          fund_id: string
          id?: string
          is_primary?: boolean | null
          is_verified?: boolean | null
          metadata?: Json | null
          routing_last_four?: string | null
          updated_at?: string
          verified_at?: string | null
        }
        Update: {
          account_last_four?: string | null
          account_type?: string
          balance?: number | null
          bank_name?: string
          created_at?: string
          currency?: string | null
          fund_id?: string
          id?: string
          is_primary?: boolean | null
          is_verified?: boolean | null
          metadata?: Json | null
          routing_last_four?: string | null
          updated_at?: string
          verified_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ontology_fund_bank_accounts_fund_id_fkey"
            columns: ["fund_id"]
            isOneToOne: false
            referencedRelation: "ontology_funds"
            referencedColumns: ["id"]
          },
        ]
      }
      ontology_funds: {
        Row: {
          aum: number | null
          carried_interest_percent: number | null
          created_at: string
          current_size: number | null
          fund_term_years: number | null
          fund_type: string
          hurdle_rate: number | null
          id: string
          investment_period_years: number | null
          management_fee_percent: number | null
          metadata: Json | null
          name: string
          organization_id: string
          status: string | null
          strategy: string | null
          target_size: number | null
          updated_at: string
          vintage_year: number | null
        }
        Insert: {
          aum?: number | null
          carried_interest_percent?: number | null
          created_at?: string
          current_size?: number | null
          fund_term_years?: number | null
          fund_type: string
          hurdle_rate?: number | null
          id?: string
          investment_period_years?: number | null
          management_fee_percent?: number | null
          metadata?: Json | null
          name: string
          organization_id: string
          status?: string | null
          strategy?: string | null
          target_size?: number | null
          updated_at?: string
          vintage_year?: number | null
        }
        Update: {
          aum?: number | null
          carried_interest_percent?: number | null
          created_at?: string
          current_size?: number | null
          fund_term_years?: number | null
          fund_type?: string
          hurdle_rate?: number | null
          id?: string
          investment_period_years?: number | null
          management_fee_percent?: number | null
          metadata?: Json | null
          name?: string
          organization_id?: string
          status?: string | null
          strategy?: string | null
          target_size?: number | null
          updated_at?: string
          vintage_year?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "ontology_funds_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      ontology_investors: {
        Row: {
          contact_email: string | null
          contact_phone: string | null
          created_at: string
          deal_id: string | null
          has_board_seat: boolean | null
          id: string
          investment_amount: number | null
          investor_type: string
          lead_investor: boolean | null
          metadata: Json | null
          name: string
          organization_id: string | null
          stake_percentage: number | null
          updated_at: string
        }
        Insert: {
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          deal_id?: string | null
          has_board_seat?: boolean | null
          id?: string
          investment_amount?: number | null
          investor_type: string
          lead_investor?: boolean | null
          metadata?: Json | null
          name: string
          organization_id?: string | null
          stake_percentage?: number | null
          updated_at?: string
        }
        Update: {
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          deal_id?: string | null
          has_board_seat?: boolean | null
          id?: string
          investment_amount?: number | null
          investor_type?: string
          lead_investor?: boolean | null
          metadata?: Json | null
          name?: string
          organization_id?: string | null
          stake_percentage?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ontology_investors_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ontology_investors_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
          {
            foreignKeyName: "ontology_investors_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      ontology_limited_partners: {
        Row: {
          address: Json | null
          called_amount: number | null
          commitment_amount: number
          contact_email: string | null
          contact_name: string | null
          contact_phone: string | null
          created_at: string
          distributed_amount: number | null
          fund_id: string
          funded_amount: number | null
          id: string
          is_funded: boolean | null
          is_overdue: boolean | null
          lp_type: string
          metadata: Json | null
          name: string
          overdue_amount: number | null
          ownership_percentage: number | null
          status: string | null
          unfunded_commitment: number | null
          updated_at: string
        }
        Insert: {
          address?: Json | null
          called_amount?: number | null
          commitment_amount: number
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string
          distributed_amount?: number | null
          fund_id: string
          funded_amount?: number | null
          id?: string
          is_funded?: boolean | null
          is_overdue?: boolean | null
          lp_type: string
          metadata?: Json | null
          name: string
          overdue_amount?: number | null
          ownership_percentage?: number | null
          status?: string | null
          unfunded_commitment?: number | null
          updated_at?: string
        }
        Update: {
          address?: Json | null
          called_amount?: number | null
          commitment_amount?: number
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string
          distributed_amount?: number | null
          fund_id?: string
          funded_amount?: number | null
          id?: string
          is_funded?: boolean | null
          is_overdue?: boolean | null
          lp_type?: string
          metadata?: Json | null
          name?: string
          overdue_amount?: number | null
          ownership_percentage?: number | null
          status?: string | null
          unfunded_commitment?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ontology_limited_partners_fund_id_fkey"
            columns: ["fund_id"]
            isOneToOne: false
            referencedRelation: "ontology_funds"
            referencedColumns: ["id"]
          },
        ]
      }
      ontology_node_positions: {
        Row: {
          context_id: string | null
          context_type: string
          created_at: string
          graph_mode: string
          id: string
          is_collapsed: boolean | null
          is_pinned: boolean | null
          node_id: string
          node_type: string
          position_x: number
          position_y: number
          updated_at: string
          user_id: string
        }
        Insert: {
          context_id?: string | null
          context_type: string
          created_at?: string
          graph_mode: string
          id?: string
          is_collapsed?: boolean | null
          is_pinned?: boolean | null
          node_id: string
          node_type: string
          position_x: number
          position_y: number
          updated_at?: string
          user_id: string
        }
        Update: {
          context_id?: string | null
          context_type?: string
          created_at?: string
          graph_mode?: string
          id?: string
          is_collapsed?: boolean | null
          is_pinned?: boolean | null
          node_id?: string
          node_type?: string
          position_x?: number
          position_y?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ontology_node_positions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ontology_relationships: {
        Row: {
          created_at: string
          from_id: string
          from_type: string
          id: string
          metadata: Json | null
          relationship_type: Database["public"]["Enums"]["relationship_type"]
          to_id: string
          to_type: string
        }
        Insert: {
          created_at?: string
          from_id: string
          from_type: string
          id?: string
          metadata?: Json | null
          relationship_type: Database["public"]["Enums"]["relationship_type"]
          to_id: string
          to_type: string
        }
        Update: {
          created_at?: string
          from_id?: string
          from_type?: string
          id?: string
          metadata?: Json | null
          relationship_type?: Database["public"]["Enums"]["relationship_type"]
          to_id?: string
          to_type?: string
        }
        Relationships: []
      }
      ontology_risk_alerts: {
        Row: {
          created_at: string
          deal_id: string | null
          description: string | null
          detected_at: string
          due_date: string | null
          estimated_exposure: number | null
          id: string
          metadata: Json | null
          resolved_at: string | null
          resolved_by: string | null
          risk_type: string
          severity: string
          status: string | null
          target_company_id: string | null
          title: string
        }
        Insert: {
          created_at?: string
          deal_id?: string | null
          description?: string | null
          detected_at?: string
          due_date?: string | null
          estimated_exposure?: number | null
          id?: string
          metadata?: Json | null
          resolved_at?: string | null
          resolved_by?: string | null
          risk_type: string
          severity?: string
          status?: string | null
          target_company_id?: string | null
          title: string
        }
        Update: {
          created_at?: string
          deal_id?: string | null
          description?: string | null
          detected_at?: string
          due_date?: string | null
          estimated_exposure?: number | null
          id?: string
          metadata?: Json | null
          resolved_at?: string | null
          resolved_by?: string | null
          risk_type?: string
          severity?: string
          status?: string | null
          target_company_id?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "ontology_risk_alerts_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ontology_risk_alerts_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
          {
            foreignKeyName: "ontology_risk_alerts_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ontology_risk_alerts_target_company_id_fkey"
            columns: ["target_company_id"]
            isOneToOne: false
            referencedRelation: "ontology_target_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      ontology_target_companies: {
        Row: {
          created_at: string
          deal_id: string | null
          ebitda: number | null
          employee_count: number | null
          headquarters: string | null
          id: string
          metadata: Json | null
          name: string
          revenue: number | null
          risk_level: string | null
          sector: string | null
          status: string | null
          updated_at: string
          valuation: number | null
        }
        Insert: {
          created_at?: string
          deal_id?: string | null
          ebitda?: number | null
          employee_count?: number | null
          headquarters?: string | null
          id?: string
          metadata?: Json | null
          name: string
          revenue?: number | null
          risk_level?: string | null
          sector?: string | null
          status?: string | null
          updated_at?: string
          valuation?: number | null
        }
        Update: {
          created_at?: string
          deal_id?: string | null
          ebitda?: number | null
          employee_count?: number | null
          headquarters?: string | null
          id?: string
          metadata?: Json | null
          name?: string
          revenue?: number | null
          risk_level?: string | null
          sector?: string | null
          status?: string | null
          updated_at?: string
          valuation?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "ontology_target_companies_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ontology_target_companies_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
        ]
      }
      option_exercise_scenarios: {
        Row: {
          cash_required: number | null
          created_at: string | null
          deal_id: string | null
          deal_price_per_share: number
          exercise_method: string | null
          exercise_price: number
          federal_withholding: number | null
          fica_withholding: number | null
          golden_cap_table_entry_id: string | null
          id: string
          is_in_the_money: boolean | null
          net_proceeds: number | null
          option_shares: number
          shares_after_exercise: number | null
          spread_per_share: number | null
          stakeholder_name: string
          state_withholding: number | null
          tax_type: string | null
          total_spread_value: number | null
        }
        Insert: {
          cash_required?: number | null
          created_at?: string | null
          deal_id?: string | null
          deal_price_per_share: number
          exercise_method?: string | null
          exercise_price: number
          federal_withholding?: number | null
          fica_withholding?: number | null
          golden_cap_table_entry_id?: string | null
          id?: string
          is_in_the_money?: boolean | null
          net_proceeds?: number | null
          option_shares: number
          shares_after_exercise?: number | null
          spread_per_share?: number | null
          stakeholder_name: string
          state_withholding?: number | null
          tax_type?: string | null
          total_spread_value?: number | null
        }
        Update: {
          cash_required?: number | null
          created_at?: string | null
          deal_id?: string | null
          deal_price_per_share?: number
          exercise_method?: string | null
          exercise_price?: number
          federal_withholding?: number | null
          fica_withholding?: number | null
          golden_cap_table_entry_id?: string | null
          id?: string
          is_in_the_money?: boolean | null
          net_proceeds?: number | null
          option_shares?: number
          shares_after_exercise?: number | null
          spread_per_share?: number | null
          stakeholder_name?: string
          state_withholding?: number | null
          tax_type?: string | null
          total_spread_value?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "option_exercise_scenarios_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "option_exercise_scenarios_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
        ]
      }
      org_integrations: {
        Row: {
          created_at: string
          credentials_encrypted: Json | null
          id: string
          last_sync_at: string | null
          organization_id: string
          provider: Database["public"]["Enums"]["integration_provider"]
          status: Database["public"]["Enums"]["integration_status"]
          sync_status: Database["public"]["Enums"]["sync_status"] | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          credentials_encrypted?: Json | null
          id?: string
          last_sync_at?: string | null
          organization_id: string
          provider: Database["public"]["Enums"]["integration_provider"]
          status?: Database["public"]["Enums"]["integration_status"]
          sync_status?: Database["public"]["Enums"]["sync_status"] | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          credentials_encrypted?: Json | null
          id?: string
          last_sync_at?: string | null
          organization_id?: string
          provider?: Database["public"]["Enums"]["integration_provider"]
          status?: Database["public"]["Enums"]["integration_status"]
          sync_status?: Database["public"]["Enums"]["sync_status"] | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "org_integrations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_invites: {
        Row: {
          accepted_at: string | null
          created_at: string
          email: string
          expires_at: string
          id: string
          invited_by: string | null
          organization_id: string | null
          role: Database["public"]["Enums"]["app_role"]
          token: string
        }
        Insert: {
          accepted_at?: string | null
          created_at?: string
          email: string
          expires_at?: string
          id?: string
          invited_by?: string | null
          organization_id?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          token?: string
        }
        Update: {
          accepted_at?: string | null
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          invited_by?: string | null
          organization_id?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_invites_invited_by_fkey"
            columns: ["invited_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_invites_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          created_at: string
          id: string
          name: string
          settings: Json | null
          type: Database["public"]["Enums"]["organization_type"]
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          settings?: Json | null
          type: Database["public"]["Enums"]["organization_type"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          settings?: Json | null
          type?: Database["public"]["Enums"]["organization_type"]
          updated_at?: string
        }
        Relationships: []
      }
      parties: {
        Row: {
          address: Json | null
          contact_email: string | null
          contact_phone: string | null
          created_at: string
          deal_id: string
          entity_name: string | null
          entity_type: Database["public"]["Enums"]["entity_type"] | null
          id: string
          kyc_status: string | null
          kyc_verified_at: string | null
          metadata: Json | null
          name: string
          phone: string | null
          role: Database["public"]["Enums"]["party_role"]
          tax_id_encrypted: string | null
          tax_id_type: Database["public"]["Enums"]["tax_id_type"] | null
          updated_at: string
        }
        Insert: {
          address?: Json | null
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          deal_id: string
          entity_name?: string | null
          entity_type?: Database["public"]["Enums"]["entity_type"] | null
          id?: string
          kyc_status?: string | null
          kyc_verified_at?: string | null
          metadata?: Json | null
          name: string
          phone?: string | null
          role: Database["public"]["Enums"]["party_role"]
          tax_id_encrypted?: string | null
          tax_id_type?: Database["public"]["Enums"]["tax_id_type"] | null
          updated_at?: string
        }
        Update: {
          address?: Json | null
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          deal_id?: string
          entity_name?: string | null
          entity_type?: Database["public"]["Enums"]["entity_type"] | null
          id?: string
          kyc_status?: string | null
          kyc_verified_at?: string | null
          metadata?: Json | null
          name?: string
          phone?: string | null
          role?: Database["public"]["Enums"]["party_role"]
          tax_id_encrypted?: string | null
          tax_id_type?: Database["public"]["Enums"]["tax_id_type"] | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "parties_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parties_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
        ]
      }
      payment_blockers: {
        Row: {
          blocker_type: Database["public"]["Enums"]["blocker_type"]
          created_at: string
          description: string
          id: string
          payment_id: string
          resolved: boolean | null
          resolved_at: string | null
          resolved_by: string | null
          severity: Database["public"]["Enums"]["blocker_severity"]
        }
        Insert: {
          blocker_type: Database["public"]["Enums"]["blocker_type"]
          created_at?: string
          description: string
          id?: string
          payment_id: string
          resolved?: boolean | null
          resolved_at?: string | null
          resolved_by?: string | null
          severity?: Database["public"]["Enums"]["blocker_severity"]
        }
        Update: {
          blocker_type?: Database["public"]["Enums"]["blocker_type"]
          created_at?: string
          description?: string
          id?: string
          payment_id?: string
          resolved?: boolean | null
          resolved_at?: string | null
          resolved_by?: string | null
          severity?: Database["public"]["Enums"]["blocker_severity"]
        }
        Relationships: [
          {
            foreignKeyName: "payment_blockers_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_blockers_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_webhook_events: {
        Row: {
          event_id: string
          event_type: string
          id: string
          payload: Json
          processed: boolean | null
          processed_at: string | null
          processing_error: string | null
          provider: string
          received_at: string | null
          retry_count: number | null
          signature: string | null
          workflow_id: string | null
        }
        Insert: {
          event_id: string
          event_type: string
          id?: string
          payload: Json
          processed?: boolean | null
          processed_at?: string | null
          processing_error?: string | null
          provider: string
          received_at?: string | null
          retry_count?: number | null
          signature?: string | null
          workflow_id?: string | null
        }
        Update: {
          event_id?: string
          event_type?: string
          id?: string
          payload?: Json
          processed?: boolean | null
          processed_at?: string | null
          processing_error?: string | null
          provider?: string
          received_at?: string | null
          retry_count?: number | null
          signature?: string | null
          workflow_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payment_webhook_events_workflow_id_fkey"
            columns: ["workflow_id"]
            isOneToOne: false
            referencedRelation: "payment_workflows"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_workflow_steps: {
        Row: {
          compensation_data: Json | null
          compensation_executed: boolean | null
          completed_at: string | null
          duration_ms: number | null
          error_message: string | null
          id: string
          input_data: Json | null
          is_compensatable: boolean | null
          output_data: Json | null
          started_at: string | null
          status: string
          step_name: string
          step_order: number
          workflow_id: string
        }
        Insert: {
          compensation_data?: Json | null
          compensation_executed?: boolean | null
          completed_at?: string | null
          duration_ms?: number | null
          error_message?: string | null
          id?: string
          input_data?: Json | null
          is_compensatable?: boolean | null
          output_data?: Json | null
          started_at?: string | null
          status?: string
          step_name: string
          step_order: number
          workflow_id: string
        }
        Update: {
          compensation_data?: Json | null
          compensation_executed?: boolean | null
          completed_at?: string | null
          duration_ms?: number | null
          error_message?: string | null
          id?: string
          input_data?: Json | null
          is_compensatable?: boolean | null
          output_data?: Json | null
          started_at?: string | null
          status?: string
          step_name?: string
          step_order?: number
          workflow_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_workflow_steps_workflow_id_fkey"
            columns: ["workflow_id"]
            isOneToOne: false
            referencedRelation: "payment_workflows"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_workflows: {
        Row: {
          bank_confirmation_id: string | null
          compensated_at: string | null
          compensation_action: string | null
          compensation_needed: boolean | null
          completed_at: string | null
          created_at: string | null
          deal_id: string | null
          fraud_check_at: string | null
          fraud_check_passed: boolean | null
          fraud_score: number | null
          gross_amount: number
          id: string
          idempotency_key: string
          last_error: string | null
          max_retries: number | null
          modern_treasury_id: string | null
          net_amount: number | null
          payment_id: string | null
          recipient_id: string | null
          retry_count: number | null
          started_at: string | null
          state: Database["public"]["Enums"]["payment_workflow_state"]
          state_history: Json
          timeout_at: string | null
          updated_at: string | null
          wire_reference: string | null
          withholding_amount: number | null
        }
        Insert: {
          bank_confirmation_id?: string | null
          compensated_at?: string | null
          compensation_action?: string | null
          compensation_needed?: boolean | null
          completed_at?: string | null
          created_at?: string | null
          deal_id?: string | null
          fraud_check_at?: string | null
          fraud_check_passed?: boolean | null
          fraud_score?: number | null
          gross_amount: number
          id?: string
          idempotency_key: string
          last_error?: string | null
          max_retries?: number | null
          modern_treasury_id?: string | null
          net_amount?: number | null
          payment_id?: string | null
          recipient_id?: string | null
          retry_count?: number | null
          started_at?: string | null
          state?: Database["public"]["Enums"]["payment_workflow_state"]
          state_history?: Json
          timeout_at?: string | null
          updated_at?: string | null
          wire_reference?: string | null
          withholding_amount?: number | null
        }
        Update: {
          bank_confirmation_id?: string | null
          compensated_at?: string | null
          compensation_action?: string | null
          compensation_needed?: boolean | null
          completed_at?: string | null
          created_at?: string | null
          deal_id?: string | null
          fraud_check_at?: string | null
          fraud_check_passed?: boolean | null
          fraud_score?: number | null
          gross_amount?: number
          id?: string
          idempotency_key?: string
          last_error?: string | null
          max_retries?: number | null
          modern_treasury_id?: string | null
          net_amount?: number | null
          payment_id?: string | null
          recipient_id?: string | null
          retry_count?: number | null
          started_at?: string | null
          state?: Database["public"]["Enums"]["payment_workflow_state"]
          state_history?: Json
          timeout_at?: string | null
          updated_at?: string | null
          wire_reference?: string | null
          withholding_amount?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "payment_workflows_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_workflows_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
          {
            foreignKeyName: "payment_workflows_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_workflows_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "recipients"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          bank_account_id: string | null
          completed_at: string | null
          created_at: string
          created_by: string | null
          currency: string | null
          deal_id: string
          external_reference_id: string | null
          failure_reason: string | null
          gross_amount: number | null
          id: string
          initiated_at: string | null
          net_amount: number | null
          notes: string | null
          payment_date: string
          payment_method: string | null
          payment_method_type:
            | Database["public"]["Enums"]["payment_method"]
            | null
          recipient_id: string
          reference_number: string | null
          status: string
          updated_at: string
          waterfall_calculation_id: string | null
          withholding_amount: number | null
        }
        Insert: {
          amount: number
          bank_account_id?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string | null
          deal_id: string
          external_reference_id?: string | null
          failure_reason?: string | null
          gross_amount?: number | null
          id?: string
          initiated_at?: string | null
          net_amount?: number | null
          notes?: string | null
          payment_date?: string
          payment_method?: string | null
          payment_method_type?:
            | Database["public"]["Enums"]["payment_method"]
            | null
          recipient_id: string
          reference_number?: string | null
          status?: string
          updated_at?: string
          waterfall_calculation_id?: string | null
          withholding_amount?: number | null
        }
        Update: {
          amount?: number
          bank_account_id?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string | null
          deal_id?: string
          external_reference_id?: string | null
          failure_reason?: string | null
          gross_amount?: number | null
          id?: string
          initiated_at?: string | null
          net_amount?: number | null
          notes?: string | null
          payment_date?: string
          payment_method?: string | null
          payment_method_type?:
            | Database["public"]["Enums"]["payment_method"]
            | null
          recipient_id?: string
          reference_number?: string | null
          status?: string
          updated_at?: string
          waterfall_calculation_id?: string | null
          withholding_amount?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "payments_bank_account_id_fkey"
            columns: ["bank_account_id"]
            isOneToOne: false
            referencedRelation: "bank_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
          {
            foreignKeyName: "payments_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "recipients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_waterfall_calculation_id_fkey"
            columns: ["waterfall_calculation_id"]
            isOneToOne: false
            referencedRelation: "waterfall_calculations"
            referencedColumns: ["id"]
          },
        ]
      }
      pii_access_log: {
        Row: {
          access_reason: string | null
          access_type: string
          accessor_id: string
          created_at: string | null
          fields_accessed: string[] | null
          id: string
          ip_address: unknown
          shareholder_id: string
          user_agent: string | null
        }
        Insert: {
          access_reason?: string | null
          access_type: string
          accessor_id: string
          created_at?: string | null
          fields_accessed?: string[] | null
          id?: string
          ip_address?: unknown
          shareholder_id: string
          user_agent?: string | null
        }
        Update: {
          access_reason?: string | null
          access_type?: string
          accessor_id?: string
          created_at?: string | null
          fields_accessed?: string[] | null
          id?: string
          ip_address?: unknown
          shareholder_id?: string
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pii_access_log_shareholder_id_fkey"
            columns: ["shareholder_id"]
            isOneToOne: false
            referencedRelation: "recipients"
            referencedColumns: ["id"]
          },
        ]
      }
      policy_approvals: {
        Row: {
          approval_type: string | null
          approver_id: string | null
          change_request_id: string | null
          comments: string | null
          created_at: string | null
          id: string
          status: string | null
        }
        Insert: {
          approval_type?: string | null
          approver_id?: string | null
          change_request_id?: string | null
          comments?: string | null
          created_at?: string | null
          id?: string
          status?: string | null
        }
        Update: {
          approval_type?: string | null
          approver_id?: string | null
          change_request_id?: string | null
          comments?: string | null
          created_at?: string | null
          id?: string
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "policy_approvals_approver_id_fkey"
            columns: ["approver_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "policy_approvals_change_request_id_fkey"
            columns: ["change_request_id"]
            isOneToOne: false
            referencedRelation: "policy_change_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      policy_branches: {
        Row: {
          created_at: string | null
          head_commit_id: string | null
          id: string
          is_protected: boolean | null
          name: string
          repository_id: string | null
        }
        Insert: {
          created_at?: string | null
          head_commit_id?: string | null
          id?: string
          is_protected?: boolean | null
          name: string
          repository_id?: string | null
        }
        Update: {
          created_at?: string | null
          head_commit_id?: string | null
          id?: string
          is_protected?: boolean | null
          name?: string
          repository_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "policy_branches_head_commit_id_fkey"
            columns: ["head_commit_id"]
            isOneToOne: false
            referencedRelation: "policy_commits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "policy_branches_repository_id_fkey"
            columns: ["repository_id"]
            isOneToOne: false
            referencedRelation: "policy_repositories"
            referencedColumns: ["id"]
          },
        ]
      }
      policy_change_requests: {
        Row: {
          created_at: string | null
          created_by: string | null
          description: string | null
          id: string
          merged_at: string | null
          repository_id: string | null
          reviewed_by: string | null
          source_branch: string
          status: string | null
          target_branch: string
          title: string
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          merged_at?: string | null
          repository_id?: string | null
          reviewed_by?: string | null
          source_branch: string
          status?: string | null
          target_branch: string
          title: string
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          merged_at?: string | null
          repository_id?: string | null
          reviewed_by?: string | null
          source_branch?: string
          status?: string | null
          target_branch?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "policy_change_requests_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "policy_change_requests_repository_id_fkey"
            columns: ["repository_id"]
            isOneToOne: false
            referencedRelation: "policy_repositories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "policy_change_requests_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      policy_commits: {
        Row: {
          author_id: string | null
          commit_hash: string
          created_at: string | null
          id: string
          message: string
          parent_hash: string | null
          policy_content: Json
          policy_schema_version: string
          repository_id: string | null
          signature: string | null
        }
        Insert: {
          author_id?: string | null
          commit_hash: string
          created_at?: string | null
          id?: string
          message: string
          parent_hash?: string | null
          policy_content: Json
          policy_schema_version?: string
          repository_id?: string | null
          signature?: string | null
        }
        Update: {
          author_id?: string | null
          commit_hash?: string
          created_at?: string | null
          id?: string
          message?: string
          parent_hash?: string | null
          policy_content?: Json
          policy_schema_version?: string
          repository_id?: string | null
          signature?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "policy_commits_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "policy_commits_repository_id_fkey"
            columns: ["repository_id"]
            isOneToOne: false
            referencedRelation: "policy_repositories"
            referencedColumns: ["id"]
          },
        ]
      }
      policy_deployments: {
        Row: {
          commit_id: string | null
          deployed_at: string | null
          deployed_by: string | null
          environment: string
          id: string
          repository_id: string | null
          rollback_from_id: string | null
          status: string | null
        }
        Insert: {
          commit_id?: string | null
          deployed_at?: string | null
          deployed_by?: string | null
          environment: string
          id?: string
          repository_id?: string | null
          rollback_from_id?: string | null
          status?: string | null
        }
        Update: {
          commit_id?: string | null
          deployed_at?: string | null
          deployed_by?: string | null
          environment?: string
          id?: string
          repository_id?: string | null
          rollback_from_id?: string | null
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "policy_deployments_commit_id_fkey"
            columns: ["commit_id"]
            isOneToOne: false
            referencedRelation: "policy_commits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "policy_deployments_deployed_by_fkey"
            columns: ["deployed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "policy_deployments_repository_id_fkey"
            columns: ["repository_id"]
            isOneToOne: false
            referencedRelation: "policy_repositories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "policy_deployments_rollback_from_id_fkey"
            columns: ["rollback_from_id"]
            isOneToOne: false
            referencedRelation: "policy_deployments"
            referencedColumns: ["id"]
          },
        ]
      }
      policy_repositories: {
        Row: {
          created_at: string | null
          created_by: string | null
          deal_id: string | null
          description: string | null
          facility_id: string | null
          id: string
          name: string
          type: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          deal_id?: string | null
          description?: string | null
          facility_id?: string | null
          id?: string
          name: string
          type: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          deal_id?: string | null
          description?: string | null
          facility_id?: string | null
          id?: string
          name?: string
          type?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "policy_repositories_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "policy_repositories_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "policy_repositories_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
        ]
      }
      policy_test_runs: {
        Row: {
          commit_id: string | null
          duration_ms: number | null
          failed_count: number | null
          id: string
          passed_count: number | null
          results: Json | null
          run_at: string | null
          run_by: string | null
          status: string | null
          suite_id: string | null
        }
        Insert: {
          commit_id?: string | null
          duration_ms?: number | null
          failed_count?: number | null
          id?: string
          passed_count?: number | null
          results?: Json | null
          run_at?: string | null
          run_by?: string | null
          status?: string | null
          suite_id?: string | null
        }
        Update: {
          commit_id?: string | null
          duration_ms?: number | null
          failed_count?: number | null
          id?: string
          passed_count?: number | null
          results?: Json | null
          run_at?: string | null
          run_by?: string | null
          status?: string | null
          suite_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "policy_test_runs_commit_id_fkey"
            columns: ["commit_id"]
            isOneToOne: false
            referencedRelation: "policy_commits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "policy_test_runs_run_by_fkey"
            columns: ["run_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "policy_test_runs_suite_id_fkey"
            columns: ["suite_id"]
            isOneToOne: false
            referencedRelation: "policy_test_suites"
            referencedColumns: ["id"]
          },
        ]
      }
      policy_test_suites: {
        Row: {
          created_at: string | null
          created_by: string | null
          description: string | null
          id: string
          name: string
          repository_id: string | null
          test_cases: Json
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          name: string
          repository_id?: string | null
          test_cases?: Json
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          name?: string
          repository_id?: string | null
          test_cases?: Json
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "policy_test_suites_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "policy_test_suites_repository_id_fkey"
            columns: ["repository_id"]
            isOneToOne: false
            referencedRelation: "policy_repositories"
            referencedColumns: ["id"]
          },
        ]
      }
      portfolio_companies: {
        Row: {
          acquisition_date: string | null
          company_name: string
          created_at: string
          deal_id: string | null
          exit_date: string | null
          exit_value: number | null
          id: string
          investment_amount: number | null
          irr: number | null
          metadata: Json | null
          moic: number | null
          ownership_percentage: number | null
          sector: string | null
          status: string | null
          updated_at: string
        }
        Insert: {
          acquisition_date?: string | null
          company_name: string
          created_at?: string
          deal_id?: string | null
          exit_date?: string | null
          exit_value?: number | null
          id?: string
          investment_amount?: number | null
          irr?: number | null
          metadata?: Json | null
          moic?: number | null
          ownership_percentage?: number | null
          sector?: string | null
          status?: string | null
          updated_at?: string
        }
        Update: {
          acquisition_date?: string | null
          company_name?: string
          created_at?: string
          deal_id?: string | null
          exit_date?: string | null
          exit_value?: number | null
          id?: string
          investment_amount?: number | null
          irr?: number | null
          metadata?: Json | null
          moic?: number | null
          ownership_percentage?: number | null
          sector?: string | null
          status?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "portfolio_companies_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "portfolio_companies_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
        ]
      }
      post_closing_obligations: {
        Row: {
          category: string
          completed_date: string | null
          created_at: string | null
          deal_id: string | null
          due_date: string | null
          evidence_document_id: string | null
          id: string
          notes: string | null
          obligation_name: string
          obligee_party: string | null
          obligor_party: string
          priority: string | null
          recurrence_pattern: string | null
          recurring: boolean | null
          reminder_days: number[] | null
          status: string | null
          updated_at: string | null
        }
        Insert: {
          category: string
          completed_date?: string | null
          created_at?: string | null
          deal_id?: string | null
          due_date?: string | null
          evidence_document_id?: string | null
          id?: string
          notes?: string | null
          obligation_name: string
          obligee_party?: string | null
          obligor_party: string
          priority?: string | null
          recurrence_pattern?: string | null
          recurring?: boolean | null
          reminder_days?: number[] | null
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          category?: string
          completed_date?: string | null
          created_at?: string | null
          deal_id?: string | null
          due_date?: string | null
          evidence_document_id?: string | null
          id?: string
          notes?: string | null
          obligation_name?: string
          obligee_party?: string | null
          obligor_party?: string
          priority?: string | null
          recurrence_pattern?: string | null
          recurring?: boolean | null
          reminder_days?: number[] | null
          status?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "post_closing_obligations_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_closing_obligations_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          email: string
          first_name: string | null
          full_name: string | null
          id: string
          last_login: string | null
          last_name: string | null
          organization_id: string | null
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          email: string
          first_name?: string | null
          full_name?: string | null
          id: string
          last_login?: string | null
          last_name?: string | null
          organization_id?: string | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          email?: string
          first_name?: string | null
          full_name?: string | null
          id?: string
          last_login?: string | null
          last_name?: string | null
          organization_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      quarantined_payments: {
        Row: {
          amount: number
          created_at: string | null
          deal_id: string | null
          id: string
          reason: string
          recipient_id: string | null
          release_notes: string | null
          released_at: string | null
          released_by: string | null
          screening_result_id: string | null
          status: string | null
          updated_at: string | null
        }
        Insert: {
          amount: number
          created_at?: string | null
          deal_id?: string | null
          id?: string
          reason: string
          recipient_id?: string | null
          release_notes?: string | null
          released_at?: string | null
          released_by?: string | null
          screening_result_id?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          amount?: number
          created_at?: string | null
          deal_id?: string | null
          id?: string
          reason?: string
          recipient_id?: string | null
          release_notes?: string | null
          released_at?: string | null
          released_by?: string | null
          screening_result_id?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "quarantined_payments_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quarantined_payments_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
          {
            foreignKeyName: "quarantined_payments_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "recipients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quarantined_payments_screening_result_id_fkey"
            columns: ["screening_result_id"]
            isOneToOne: false
            referencedRelation: "ofac_screening_results"
            referencedColumns: ["id"]
          },
        ]
      }
      recipients: {
        Row: {
          account_number: string | null
          affiliated_recipient_ids: string[] | null
          bank_name: string | null
          bank_validated: boolean | null
          created_at: string
          deal_id: string
          email: string
          employment_type: string | null
          fraud_score: number | null
          fraud_score_factors: Json | null
          fraud_score_updated_at: string | null
          full_name: string
          gross_amount: number | null
          id: string
          kyc_status: Database["public"]["Enums"]["kyc_status"]
          mt_counterparty_id: string | null
          mt_verification_status: string | null
          mt_verified_at: string | null
          name_variations: string[] | null
          net_amount: number | null
          ownership_percentage: number | null
          payroll_provider_id: string | null
          percentage: number | null
          recipient_type: string | null
          routing_number: string | null
          share_class: string | null
          shareholder_type: string | null
          shares: number | null
          tax_treatment: string | null
          tax_withheld: number | null
          updated_at: string
          user_id: string | null
          verification_score: number | null
          verification_status: string | null
          waterfall_tier_id: string | null
        }
        Insert: {
          account_number?: string | null
          affiliated_recipient_ids?: string[] | null
          bank_name?: string | null
          bank_validated?: boolean | null
          created_at?: string
          deal_id: string
          email: string
          employment_type?: string | null
          fraud_score?: number | null
          fraud_score_factors?: Json | null
          fraud_score_updated_at?: string | null
          full_name: string
          gross_amount?: number | null
          id?: string
          kyc_status?: Database["public"]["Enums"]["kyc_status"]
          mt_counterparty_id?: string | null
          mt_verification_status?: string | null
          mt_verified_at?: string | null
          name_variations?: string[] | null
          net_amount?: number | null
          ownership_percentage?: number | null
          payroll_provider_id?: string | null
          percentage?: number | null
          recipient_type?: string | null
          routing_number?: string | null
          share_class?: string | null
          shareholder_type?: string | null
          shares?: number | null
          tax_treatment?: string | null
          tax_withheld?: number | null
          updated_at?: string
          user_id?: string | null
          verification_score?: number | null
          verification_status?: string | null
          waterfall_tier_id?: string | null
        }
        Update: {
          account_number?: string | null
          affiliated_recipient_ids?: string[] | null
          bank_name?: string | null
          bank_validated?: boolean | null
          created_at?: string
          deal_id?: string
          email?: string
          employment_type?: string | null
          fraud_score?: number | null
          fraud_score_factors?: Json | null
          fraud_score_updated_at?: string | null
          full_name?: string
          gross_amount?: number | null
          id?: string
          kyc_status?: Database["public"]["Enums"]["kyc_status"]
          mt_counterparty_id?: string | null
          mt_verification_status?: string | null
          mt_verified_at?: string | null
          name_variations?: string[] | null
          net_amount?: number | null
          ownership_percentage?: number | null
          payroll_provider_id?: string | null
          percentage?: number | null
          recipient_type?: string | null
          routing_number?: string | null
          share_class?: string | null
          shareholder_type?: string | null
          shares?: number | null
          tax_treatment?: string | null
          tax_withheld?: number | null
          updated_at?: string
          user_id?: string | null
          verification_score?: number | null
          verification_status?: string | null
          waterfall_tier_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "recipients_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recipients_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
          {
            foreignKeyName: "recipients_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recipients_waterfall_tier_id_fkey"
            columns: ["waterfall_tier_id"]
            isOneToOne: false
            referencedRelation: "waterfall_tiers"
            referencedColumns: ["id"]
          },
        ]
      }
      regulatory_alerts: {
        Row: {
          alert_data: Json | null
          alert_source: string | null
          alert_type: string
          auto_quarantined: boolean | null
          created_at: string | null
          deal_id: string | null
          entity_id: string
          entity_type: string
          id: string
          reviewed_at: string | null
          reviewed_by: string | null
          severity: string
          status: string | null
        }
        Insert: {
          alert_data?: Json | null
          alert_source?: string | null
          alert_type: string
          auto_quarantined?: boolean | null
          created_at?: string | null
          deal_id?: string | null
          entity_id: string
          entity_type: string
          id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          severity: string
          status?: string | null
        }
        Update: {
          alert_data?: Json | null
          alert_source?: string | null
          alert_type?: string
          auto_quarantined?: boolean | null
          created_at?: string | null
          deal_id?: string | null
          entity_id?: string
          entity_type?: string
          id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          severity?: string
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "regulatory_alerts_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "regulatory_alerts_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
          {
            foreignKeyName: "regulatory_alerts_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      rollover_equity: {
        Row: {
          acceleration_terms: string | null
          anti_dilution_protection: string | null
          board_seat_rights: boolean | null
          created_at: string | null
          deal_id: string | null
          drag_along_obligations: boolean | null
          id: string
          lockup_end_date: string | null
          lockup_period_months: number | null
          original_cost_basis: number | null
          ownership_percentage: number | null
          party_id: string | null
          rollover_value: number | null
          security_class: string
          share_count: number
          status: string | null
          tag_along_rights: boolean | null
          transfer_restrictions: string | null
          updated_at: string | null
          vesting_cliff_months: number | null
          vesting_schedule: Json | null
        }
        Insert: {
          acceleration_terms?: string | null
          anti_dilution_protection?: string | null
          board_seat_rights?: boolean | null
          created_at?: string | null
          deal_id?: string | null
          drag_along_obligations?: boolean | null
          id?: string
          lockup_end_date?: string | null
          lockup_period_months?: number | null
          original_cost_basis?: number | null
          ownership_percentage?: number | null
          party_id?: string | null
          rollover_value?: number | null
          security_class: string
          share_count: number
          status?: string | null
          tag_along_rights?: boolean | null
          transfer_restrictions?: string | null
          updated_at?: string | null
          vesting_cliff_months?: number | null
          vesting_schedule?: Json | null
        }
        Update: {
          acceleration_terms?: string | null
          anti_dilution_protection?: string | null
          board_seat_rights?: boolean | null
          created_at?: string | null
          deal_id?: string | null
          drag_along_obligations?: boolean | null
          id?: string
          lockup_end_date?: string | null
          lockup_period_months?: number | null
          original_cost_basis?: number | null
          ownership_percentage?: number | null
          party_id?: string | null
          rollover_value?: number | null
          security_class?: string
          share_count?: number
          status?: string | null
          tag_along_rights?: boolean | null
          transfer_restrictions?: string | null
          updated_at?: string | null
          vesting_cliff_months?: number | null
          vesting_schedule?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "rollover_equity_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rollover_equity_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
          {
            foreignKeyName: "rollover_equity_party_id_fkey"
            columns: ["party_id"]
            isOneToOne: false
            referencedRelation: "parties"
            referencedColumns: ["id"]
          },
        ]
      }
      security_holdings: {
        Row: {
          carta_stakeholder_id: string | null
          created_at: string | null
          deal_id: string | null
          exercise_price: number | null
          holder_name: string
          id: string
          payment_preference: Json | null
          security_class: string
          share_count: number
          synced_at: string | null
          tax_form_status: string | null
          vesting_schedule: Json | null
          vesting_status: string | null
        }
        Insert: {
          carta_stakeholder_id?: string | null
          created_at?: string | null
          deal_id?: string | null
          exercise_price?: number | null
          holder_name: string
          id?: string
          payment_preference?: Json | null
          security_class: string
          share_count: number
          synced_at?: string | null
          tax_form_status?: string | null
          vesting_schedule?: Json | null
          vesting_status?: string | null
        }
        Update: {
          carta_stakeholder_id?: string | null
          created_at?: string | null
          deal_id?: string | null
          exercise_price?: number | null
          holder_name?: string
          id?: string
          payment_preference?: Json | null
          security_class?: string
          share_count?: number
          synced_at?: string | null
          tax_form_status?: string | null
          vesting_schedule?: Json | null
          vesting_status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "security_holdings_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "security_holdings_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
        ]
      }
      seller_note_payments: {
        Row: {
          actual_amount_paid: number | null
          actual_payment_date: string | null
          created_at: string | null
          id: string
          interest_amount: number
          notes: string | null
          payment_number: number
          principal_amount: number
          scheduled_date: string
          seller_note_id: string | null
          status: string | null
          total_payment: number
          wire_reference: string | null
        }
        Insert: {
          actual_amount_paid?: number | null
          actual_payment_date?: string | null
          created_at?: string | null
          id?: string
          interest_amount: number
          notes?: string | null
          payment_number: number
          principal_amount: number
          scheduled_date: string
          seller_note_id?: string | null
          status?: string | null
          total_payment: number
          wire_reference?: string | null
        }
        Update: {
          actual_amount_paid?: number | null
          actual_payment_date?: string | null
          created_at?: string | null
          id?: string
          interest_amount?: number
          notes?: string | null
          payment_number?: number
          principal_amount?: number
          scheduled_date?: string
          seller_note_id?: string | null
          status?: string | null
          total_payment?: number
          wire_reference?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "seller_note_payments_seller_note_id_fkey"
            columns: ["seller_note_id"]
            isOneToOne: false
            referencedRelation: "seller_notes"
            referencedColumns: ["id"]
          },
        ]
      }
      seller_notes: {
        Row: {
          collateral: string | null
          created_at: string | null
          current_accrued_interest: number | null
          current_outstanding_principal: number | null
          deal_id: string | null
          id: string
          interest_rate: number | null
          interest_type: string | null
          maturity_date: string
          note_name: string
          payee_party_id: string | null
          payment_frequency: string | null
          payor_party_id: string | null
          prepayment_allowed: boolean | null
          prepayment_penalty_percentage: number | null
          principal_amount: number
          start_date: string
          status: string | null
          subordination_terms: string | null
          term_months: number
          updated_at: string | null
        }
        Insert: {
          collateral?: string | null
          created_at?: string | null
          current_accrued_interest?: number | null
          current_outstanding_principal?: number | null
          deal_id?: string | null
          id?: string
          interest_rate?: number | null
          interest_type?: string | null
          maturity_date: string
          note_name: string
          payee_party_id?: string | null
          payment_frequency?: string | null
          payor_party_id?: string | null
          prepayment_allowed?: boolean | null
          prepayment_penalty_percentage?: number | null
          principal_amount: number
          start_date: string
          status?: string | null
          subordination_terms?: string | null
          term_months: number
          updated_at?: string | null
        }
        Update: {
          collateral?: string | null
          created_at?: string | null
          current_accrued_interest?: number | null
          current_outstanding_principal?: number | null
          deal_id?: string | null
          id?: string
          interest_rate?: number | null
          interest_type?: string | null
          maturity_date?: string
          note_name?: string
          payee_party_id?: string | null
          payment_frequency?: string | null
          payor_party_id?: string | null
          prepayment_allowed?: boolean | null
          prepayment_penalty_percentage?: number | null
          principal_amount?: number
          start_date?: string
          status?: string | null
          subordination_terms?: string | null
          term_months?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "seller_notes_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "seller_notes_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
          {
            foreignKeyName: "seller_notes_payee_party_id_fkey"
            columns: ["payee_party_id"]
            isOneToOne: false
            referencedRelation: "parties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "seller_notes_payor_party_id_fkey"
            columns: ["payor_party_id"]
            isOneToOne: false
            referencedRelation: "parties"
            referencedColumns: ["id"]
          },
        ]
      }
      semantic_verifications: {
        Row: {
          auto_resolved: boolean | null
          created_at: string | null
          deal_id: string | null
          evidence: Json | null
          id: string
          match_confidence: number | null
          resolution: Json | null
          resolved_at: string | null
          resolved_by: string | null
          source_document_id: string | null
          source_entity: string | null
          status: string | null
          target_document_id: string | null
          target_entity: string | null
          verification_type: string
        }
        Insert: {
          auto_resolved?: boolean | null
          created_at?: string | null
          deal_id?: string | null
          evidence?: Json | null
          id?: string
          match_confidence?: number | null
          resolution?: Json | null
          resolved_at?: string | null
          resolved_by?: string | null
          source_document_id?: string | null
          source_entity?: string | null
          status?: string | null
          target_document_id?: string | null
          target_entity?: string | null
          verification_type: string
        }
        Update: {
          auto_resolved?: boolean | null
          created_at?: string | null
          deal_id?: string | null
          evidence?: Json | null
          id?: string
          match_confidence?: number | null
          resolution?: Json | null
          resolved_at?: string | null
          resolved_by?: string | null
          source_document_id?: string | null
          source_entity?: string | null
          status?: string | null
          target_document_id?: string | null
          target_entity?: string | null
          verification_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "semantic_verifications_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "semantic_verifications_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
          {
            foreignKeyName: "semantic_verifications_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "semantic_verifications_source_document_id_fkey"
            columns: ["source_document_id"]
            isOneToOne: false
            referencedRelation: "deal_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "semantic_verifications_target_document_id_fkey"
            columns: ["target_document_id"]
            isOneToOne: false
            referencedRelation: "deal_documents"
            referencedColumns: ["id"]
          },
        ]
      }
      shareholder_pii: {
        Row: {
          created_at: string | null
          enc_address_full: string | null
          enc_bank_account_full: string | null
          enc_date_of_birth: string | null
          enc_passport_number: string | null
          enc_tax_id: string
          encryption_key_id: string | null
          idx_account_number: string | null
          idx_email_hash: string
          idx_tax_id: string
          shareholder_id: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          enc_address_full?: string | null
          enc_bank_account_full?: string | null
          enc_date_of_birth?: string | null
          enc_passport_number?: string | null
          enc_tax_id: string
          encryption_key_id?: string | null
          idx_account_number?: string | null
          idx_email_hash: string
          idx_tax_id: string
          shareholder_id: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          enc_address_full?: string | null
          enc_bank_account_full?: string | null
          enc_date_of_birth?: string | null
          enc_passport_number?: string | null
          enc_tax_id?: string
          encryption_key_id?: string | null
          idx_account_number?: string | null
          idx_email_hash?: string
          idx_tax_id?: string
          shareholder_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "shareholder_pii_shareholder_id_fkey"
            columns: ["shareholder_id"]
            isOneToOne: true
            referencedRelation: "recipients"
            referencedColumns: ["id"]
          },
        ]
      }
      signature_requirements: {
        Row: {
          created_at: string | null
          deal_id: string | null
          document_name: string
          document_type: string | null
          docusign_envelope_id: string | null
          due_date: string | null
          id: string
          is_blocking: boolean | null
          sent_at: string | null
          signature_status: string | null
          signed_at: string | null
          signer_email: string | null
          signer_name: string
          signer_role: string | null
        }
        Insert: {
          created_at?: string | null
          deal_id?: string | null
          document_name: string
          document_type?: string | null
          docusign_envelope_id?: string | null
          due_date?: string | null
          id?: string
          is_blocking?: boolean | null
          sent_at?: string | null
          signature_status?: string | null
          signed_at?: string | null
          signer_email?: string | null
          signer_name: string
          signer_role?: string | null
        }
        Update: {
          created_at?: string | null
          deal_id?: string | null
          document_name?: string
          document_type?: string | null
          docusign_envelope_id?: string | null
          due_date?: string | null
          id?: string
          is_blocking?: boolean | null
          sent_at?: string | null
          signature_status?: string | null
          signed_at?: string | null
          signer_email?: string | null
          signer_name?: string
          signer_role?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "signature_requirements_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "signature_requirements_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
        ]
      }
      simulation_scenarios: {
        Row: {
          created_at: string | null
          created_by: string | null
          deal_id: string | null
          id: string
          input_parameters: Json
          output_results: Json | null
          recipient_impacts: Json | null
          scenario_name: string
          scenario_type: string
          waterfall_impact: Json | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          deal_id?: string | null
          id?: string
          input_parameters: Json
          output_results?: Json | null
          recipient_impacts?: Json | null
          scenario_name: string
          scenario_type: string
          waterfall_impact?: Json | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          deal_id?: string | null
          id?: string
          input_parameters?: Json
          output_results?: Json | null
          recipient_impacts?: Json | null
          scenario_name?: string
          scenario_type?: string
          waterfall_impact?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "simulation_scenarios_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "simulation_scenarios_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "simulation_scenarios_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
        ]
      }
      smart_funds_flow: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          created_at: string | null
          created_by: string | null
          deal_id: string | null
          executed_at: string | null
          id: string
          net_to_sellers: number | null
          notes: string | null
          status: string | null
          total_consideration: number | null
          updated_at: string | null
          version: number | null
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string | null
          created_by?: string | null
          deal_id?: string | null
          executed_at?: string | null
          id?: string
          net_to_sellers?: number | null
          notes?: string | null
          status?: string | null
          total_consideration?: number | null
          updated_at?: string | null
          version?: number | null
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string | null
          created_by?: string | null
          deal_id?: string | null
          executed_at?: string | null
          id?: string
          net_to_sellers?: number | null
          notes?: string | null
          status?: string | null
          total_consideration?: number | null
          updated_at?: string | null
          version?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "smart_funds_flow_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "smart_funds_flow_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "smart_funds_flow_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "smart_funds_flow_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
        ]
      }
      sync_history: {
        Row: {
          completed_at: string | null
          deal_id: string | null
          error_message: string | null
          id: string
          metadata: Json | null
          records_created: number | null
          records_failed: number | null
          records_updated: number | null
          started_at: string
          status: string
          sync_type: string
          user_id: string
        }
        Insert: {
          completed_at?: string | null
          deal_id?: string | null
          error_message?: string | null
          id?: string
          metadata?: Json | null
          records_created?: number | null
          records_failed?: number | null
          records_updated?: number | null
          started_at?: string
          status?: string
          sync_type?: string
          user_id: string
        }
        Update: {
          completed_at?: string | null
          deal_id?: string | null
          error_message?: string | null
          id?: string
          metadata?: Json | null
          records_created?: number | null
          records_failed?: number | null
          records_updated?: number | null
          started_at?: string
          status?: string
          sync_type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sync_history_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sync_history_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
        ]
      }
      tax_form_signatures: {
        Row: {
          consent_checkbox_checked: boolean
          created_at: string | null
          form_data_hash: string
          form_pdf_path: string | null
          form_type: string
          id: string
          invalidated_at: string | null
          invalidation_reason: string | null
          recipient_id: string
          signature_timestamp: string
          signer_ip_address: unknown
          signer_user_agent: string
        }
        Insert: {
          consent_checkbox_checked?: boolean
          created_at?: string | null
          form_data_hash: string
          form_pdf_path?: string | null
          form_type: string
          id?: string
          invalidated_at?: string | null
          invalidation_reason?: string | null
          recipient_id: string
          signature_timestamp: string
          signer_ip_address: unknown
          signer_user_agent: string
        }
        Update: {
          consent_checkbox_checked?: boolean
          created_at?: string | null
          form_data_hash?: string
          form_pdf_path?: string | null
          form_type?: string
          id?: string
          invalidated_at?: string | null
          invalidation_reason?: string | null
          recipient_id?: string
          signature_timestamp?: string
          signer_ip_address?: unknown
          signer_user_agent?: string
        }
        Relationships: [
          {
            foreignKeyName: "tax_form_signatures_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "recipients"
            referencedColumns: ["id"]
          },
        ]
      }
      tax_withholding_determinations: {
        Row: {
          amount: number | null
          applies: boolean | null
          created_at: string | null
          deal_id: string | null
          determination_reason: string | null
          id: string
          rate: number | null
          recipient_id: string | null
          treaty_country: string | null
          treaty_rate: number | null
          updated_at: string | null
          usrphc_analysis: string | null
          usrphc_determination: boolean | null
          w8_form_type: string | null
          w9_received: boolean | null
          withholding_certificate_received: boolean | null
          withholding_certificate_requested: boolean | null
          withholding_type: string
        }
        Insert: {
          amount?: number | null
          applies?: boolean | null
          created_at?: string | null
          deal_id?: string | null
          determination_reason?: string | null
          id?: string
          rate?: number | null
          recipient_id?: string | null
          treaty_country?: string | null
          treaty_rate?: number | null
          updated_at?: string | null
          usrphc_analysis?: string | null
          usrphc_determination?: boolean | null
          w8_form_type?: string | null
          w9_received?: boolean | null
          withholding_certificate_received?: boolean | null
          withholding_certificate_requested?: boolean | null
          withholding_type: string
        }
        Update: {
          amount?: number | null
          applies?: boolean | null
          created_at?: string | null
          deal_id?: string | null
          determination_reason?: string | null
          id?: string
          rate?: number | null
          recipient_id?: string | null
          treaty_country?: string | null
          treaty_rate?: number | null
          updated_at?: string | null
          usrphc_analysis?: string | null
          usrphc_determination?: boolean | null
          w8_form_type?: string | null
          w9_received?: boolean | null
          withholding_certificate_received?: boolean | null
          withholding_certificate_requested?: boolean | null
          withholding_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "tax_withholding_determinations_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tax_withholding_determinations_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
          {
            foreignKeyName: "tax_withholding_determinations_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "recipients"
            referencedColumns: ["id"]
          },
        ]
      }
      treasury_funds: {
        Row: {
          archived_at: string | null
          called_capital: number | null
          created_at: string
          created_by: string | null
          distributed: number | null
          id: string
          irr: number | null
          lp_count: number | null
          name: string
          nav: number | null
          status: string | null
          total_commitment: number
          tvpi: number | null
          uncalled_capital: number | null
          updated_at: string
          vintage: number | null
        }
        Insert: {
          archived_at?: string | null
          called_capital?: number | null
          created_at?: string
          created_by?: string | null
          distributed?: number | null
          id?: string
          irr?: number | null
          lp_count?: number | null
          name: string
          nav?: number | null
          status?: string | null
          total_commitment?: number
          tvpi?: number | null
          uncalled_capital?: number | null
          updated_at?: string
          vintage?: number | null
        }
        Update: {
          archived_at?: string | null
          called_capital?: number | null
          created_at?: string
          created_by?: string | null
          distributed?: number | null
          id?: string
          irr?: number | null
          lp_count?: number | null
          name?: string
          nav?: number | null
          status?: string | null
          total_commitment?: number
          tvpi?: number | null
          uncalled_capital?: number | null
          updated_at?: string
          vintage?: number | null
        }
        Relationships: []
      }
      trial_events: {
        Row: {
          created_at: string
          deal_id: string | null
          event_name: string
          id: string
          meta: Json | null
          user_id: string | null
        }
        Insert: {
          created_at?: string
          deal_id?: string | null
          event_name: string
          id?: string
          meta?: Json | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          deal_id?: string | null
          event_name?: string
          id?: string
          meta?: Json | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "trial_events_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trial_events_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
          {
            foreignKeyName: "trial_events_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      unified_platform_configs: {
        Row: {
          api_key_encrypted: string
          created_at: string | null
          enabled_integrations: string[] | null
          environment: string | null
          id: string
          platform: string
          status: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          api_key_encrypted: string
          created_at?: string | null
          enabled_integrations?: string[] | null
          environment?: string | null
          id?: string
          platform: string
          status?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          api_key_encrypted?: string
          created_at?: string | null
          enabled_integrations?: string[] | null
          environment?: string | null
          id?: string
          platform?: string
          status?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          deal_id: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          deal_id?: string | null
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          deal_id?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_deal_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_roles_deal_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
          {
            foreignKeyName: "user_roles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      vdr_connections: {
        Row: {
          api_key_encrypted: string | null
          created_at: string | null
          deal_id: string | null
          id: string
          last_sync_at: string | null
          project_id: string
          provider: string
          status: string | null
          updated_at: string | null
          webhook_secret: string | null
        }
        Insert: {
          api_key_encrypted?: string | null
          created_at?: string | null
          deal_id?: string | null
          id?: string
          last_sync_at?: string | null
          project_id: string
          provider: string
          status?: string | null
          updated_at?: string | null
          webhook_secret?: string | null
        }
        Update: {
          api_key_encrypted?: string | null
          created_at?: string | null
          deal_id?: string | null
          id?: string
          last_sync_at?: string | null
          project_id?: string
          provider?: string
          status?: string | null
          updated_at?: string | null
          webhook_secret?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "vdr_connections_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vdr_connections_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
        ]
      }
      vdr_document_events: {
        Row: {
          classification_result: Json | null
          completeness_impact: number | null
          connection_id: string | null
          created_at: string | null
          error_message: string | null
          event_type: string
          file_name: string | null
          file_path: string | null
          id: string
          is_new_version: boolean | null
          pivt_document_id: string | null
          previous_version_id: string | null
          processed: boolean | null
          vdr_document_id: string
        }
        Insert: {
          classification_result?: Json | null
          completeness_impact?: number | null
          connection_id?: string | null
          created_at?: string | null
          error_message?: string | null
          event_type: string
          file_name?: string | null
          file_path?: string | null
          id?: string
          is_new_version?: boolean | null
          pivt_document_id?: string | null
          previous_version_id?: string | null
          processed?: boolean | null
          vdr_document_id: string
        }
        Update: {
          classification_result?: Json | null
          completeness_impact?: number | null
          connection_id?: string | null
          created_at?: string | null
          error_message?: string | null
          event_type?: string
          file_name?: string | null
          file_path?: string | null
          id?: string
          is_new_version?: boolean | null
          pivt_document_id?: string | null
          previous_version_id?: string | null
          processed?: boolean | null
          vdr_document_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vdr_document_events_connection_id_fkey"
            columns: ["connection_id"]
            isOneToOne: false
            referencedRelation: "vdr_connections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vdr_document_events_pivt_document_id_fkey"
            columns: ["pivt_document_id"]
            isOneToOne: false
            referencedRelation: "deal_documents"
            referencedColumns: ["id"]
          },
        ]
      }
      vesting_accelerations: {
        Row: {
          accelerated_shares: number | null
          acceleration_date: string | null
          acceleration_percentage: number | null
          created_at: string | null
          deal_id: string | null
          golden_cap_table_entry_id: string | null
          id: string
          new_total_vested: number | null
          original_unvested_shares: number | null
          original_vested_shares: number | null
          reason: string | null
          stakeholder_name: string
          trigger_type: string | null
        }
        Insert: {
          accelerated_shares?: number | null
          acceleration_date?: string | null
          acceleration_percentage?: number | null
          created_at?: string | null
          deal_id?: string | null
          golden_cap_table_entry_id?: string | null
          id?: string
          new_total_vested?: number | null
          original_unvested_shares?: number | null
          original_vested_shares?: number | null
          reason?: string | null
          stakeholder_name: string
          trigger_type?: string | null
        }
        Update: {
          accelerated_shares?: number | null
          acceleration_date?: string | null
          acceleration_percentage?: number | null
          created_at?: string | null
          deal_id?: string | null
          golden_cap_table_entry_id?: string | null
          id?: string
          new_total_vested?: number | null
          original_unvested_shares?: number | null
          original_vested_shares?: number | null
          reason?: string | null
          stakeholder_name?: string
          trigger_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "vesting_accelerations_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vesting_accelerations_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
        ]
      }
      waterfall_calculations: {
        Row: {
          calculated_at: string
          calculated_by: string | null
          calculation_data: Json
          created_at: string
          deal_id: string
          id: string
          is_current: boolean | null
          notes: string | null
          total_proceeds: number
          version: number
        }
        Insert: {
          calculated_at?: string
          calculated_by?: string | null
          calculation_data?: Json
          created_at?: string
          deal_id: string
          id?: string
          is_current?: boolean | null
          notes?: string | null
          total_proceeds: number
          version?: number
        }
        Update: {
          calculated_at?: string
          calculated_by?: string | null
          calculation_data?: Json
          created_at?: string
          deal_id?: string
          id?: string
          is_current?: boolean | null
          notes?: string | null
          total_proceeds?: number
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "waterfall_calculations_calculated_by_fkey"
            columns: ["calculated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "waterfall_calculations_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "waterfall_calculations_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
        ]
      }
      waterfall_tiers: {
        Row: {
          amount_remaining: number | null
          created_at: string
          deal_id: string
          description: string | null
          distribution_rule: string | null
          id: string
          tier_name: string
          tier_number: number
          tier_type: Database["public"]["Enums"]["tier_type"]
          total_amount: number
          updated_at: string
        }
        Insert: {
          amount_remaining?: number | null
          created_at?: string
          deal_id: string
          description?: string | null
          distribution_rule?: string | null
          id?: string
          tier_name: string
          tier_number: number
          tier_type: Database["public"]["Enums"]["tier_type"]
          total_amount: number
          updated_at?: string
        }
        Update: {
          amount_remaining?: number | null
          created_at?: string
          deal_id?: string
          description?: string | null
          distribution_rule?: string | null
          id?: string
          tier_name?: string
          tier_number?: number
          tier_type?: Database["public"]["Enums"]["tier_type"]
          total_amount?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "waterfall_tiers_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "waterfall_tiers_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
        ]
      }
      wire_monitoring_events: {
        Row: {
          action_taken: string | null
          action_taken_at: string | null
          action_taken_by: string | null
          anomaly_factors: Json | null
          anomaly_score: number | null
          created_at: string | null
          deal_id: string | null
          event_data: Json | null
          event_type: string
          id: string
          payment_id: string | null
          requires_action: boolean | null
        }
        Insert: {
          action_taken?: string | null
          action_taken_at?: string | null
          action_taken_by?: string | null
          anomaly_factors?: Json | null
          anomaly_score?: number | null
          created_at?: string | null
          deal_id?: string | null
          event_data?: Json | null
          event_type: string
          id?: string
          payment_id?: string | null
          requires_action?: boolean | null
        }
        Update: {
          action_taken?: string | null
          action_taken_at?: string | null
          action_taken_by?: string | null
          anomaly_factors?: Json | null
          anomaly_score?: number | null
          created_at?: string | null
          deal_id?: string | null
          event_data?: Json | null
          event_type?: string
          id?: string
          payment_id?: string | null
          requires_action?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "wire_monitoring_events_action_taken_by_fkey"
            columns: ["action_taken_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wire_monitoring_events_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wire_monitoring_events_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
          {
            foreignKeyName: "wire_monitoring_events_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
        ]
      }
      wire_verifications: {
        Row: {
          account_last_four: string | null
          account_ownership_verified: boolean | null
          bank_name: string | null
          created_at: string | null
          deal_id: string | null
          expires_at: string | null
          id: string
          plaid_access_token: string | null
          recipient_id: string | null
          routing_number_verified: boolean | null
          verification_method: string
          verification_status: string | null
          verified_at: string | null
        }
        Insert: {
          account_last_four?: string | null
          account_ownership_verified?: boolean | null
          bank_name?: string | null
          created_at?: string | null
          deal_id?: string | null
          expires_at?: string | null
          id?: string
          plaid_access_token?: string | null
          recipient_id?: string | null
          routing_number_verified?: boolean | null
          verification_method: string
          verification_status?: string | null
          verified_at?: string | null
        }
        Update: {
          account_last_four?: string | null
          account_ownership_verified?: boolean | null
          bank_name?: string | null
          created_at?: string | null
          deal_id?: string | null
          expires_at?: string | null
          id?: string
          plaid_access_token?: string | null
          recipient_id?: string | null
          routing_number_verified?: boolean | null
          verification_method?: string
          verification_status?: string | null
          verified_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "wire_verifications_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wire_verifications_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
          {
            foreignKeyName: "wire_verifications_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "recipients"
            referencedColumns: ["id"]
          },
        ]
      }
      working_capital_adjustments: {
        Row: {
          accountant_review_date: string | null
          actual_working_capital: number | null
          adjustment_amount: number | null
          calculation_methodology: string | null
          created_at: string | null
          deal_id: string | null
          dispute_deadline: string | null
          estimated_working_capital: number | null
          id: string
          line_items: Json | null
          measurement_date: string | null
          status: string | null
          target_working_capital: number | null
          updated_at: string | null
        }
        Insert: {
          accountant_review_date?: string | null
          actual_working_capital?: number | null
          adjustment_amount?: number | null
          calculation_methodology?: string | null
          created_at?: string | null
          deal_id?: string | null
          dispute_deadline?: string | null
          estimated_working_capital?: number | null
          id?: string
          line_items?: Json | null
          measurement_date?: string | null
          status?: string | null
          target_working_capital?: number | null
          updated_at?: string | null
        }
        Update: {
          accountant_review_date?: string | null
          actual_working_capital?: number | null
          adjustment_amount?: number | null
          calculation_methodology?: string | null
          created_at?: string | null
          deal_id?: string | null
          dispute_deadline?: string | null
          estimated_working_capital?: number | null
          id?: string
          line_items?: Json | null
          measurement_date?: string | null
          status?: string | null
          target_working_capital?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "working_capital_adjustments_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "working_capital_adjustments_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
        ]
      }
      working_capital_true_ups: {
        Row: {
          accountant_id: string | null
          adjustment_amount: number | null
          adjustment_direction: string | null
          created_at: string | null
          deal_id: string | null
          dispute_deadline: string | null
          dispute_filed: boolean | null
          dispute_resolution: string | null
          estimated_closing_working_capital: number | null
          final_working_capital: number | null
          id: string
          line_items: Json | null
          measurement_date: string | null
          status: string | null
          target_working_capital: number | null
          true_up_deadline: string | null
          updated_at: string | null
        }
        Insert: {
          accountant_id?: string | null
          adjustment_amount?: number | null
          adjustment_direction?: string | null
          created_at?: string | null
          deal_id?: string | null
          dispute_deadline?: string | null
          dispute_filed?: boolean | null
          dispute_resolution?: string | null
          estimated_closing_working_capital?: number | null
          final_working_capital?: number | null
          id?: string
          line_items?: Json | null
          measurement_date?: string | null
          status?: string | null
          target_working_capital?: number | null
          true_up_deadline?: string | null
          updated_at?: string | null
        }
        Update: {
          accountant_id?: string | null
          adjustment_amount?: number | null
          adjustment_direction?: string | null
          created_at?: string | null
          deal_id?: string | null
          dispute_deadline?: string | null
          dispute_filed?: boolean | null
          dispute_resolution?: string | null
          estimated_closing_working_capital?: number | null
          final_working_capital?: number | null
          id?: string
          line_items?: Json | null
          measurement_date?: string | null
          status?: string | null
          target_working_capital?: number | null
          true_up_deadline?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "working_capital_true_ups_accountant_id_fkey"
            columns: ["accountant_id"]
            isOneToOne: false
            referencedRelation: "parties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "working_capital_true_ups_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "working_capital_true_ups_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
        ]
      }
    }
    Views: {
      kyc_data_secure: {
        Row: {
          account_number: string | null
          address_line1: string | null
          address_line2: string | null
          bank_name: string | null
          city: string | null
          country: string | null
          created_at: string | null
          date_of_birth: string | null
          full_name: string | null
          iban: string | null
          id: string | null
          phone: string | null
          postal_code: string | null
          recipient_id: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          routing_number: string | null
          state: string | null
          submitted_at: string | null
          swift_bic: string | null
          tax_id: string | null
          updated_at: string | null
        }
        Insert: {
          account_number?: never
          address_line1?: never
          address_line2?: never
          bank_name?: string | null
          city?: string | null
          country?: string | null
          created_at?: string | null
          date_of_birth?: string | null
          full_name?: string | null
          iban?: never
          id?: string | null
          phone?: string | null
          postal_code?: never
          recipient_id?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          routing_number?: never
          state?: string | null
          submitted_at?: string | null
          swift_bic?: never
          tax_id?: never
          updated_at?: string | null
        }
        Update: {
          account_number?: never
          address_line1?: never
          address_line2?: never
          bank_name?: string | null
          city?: string | null
          country?: string | null
          created_at?: string | null
          date_of_birth?: string | null
          full_name?: string | null
          iban?: never
          id?: string | null
          phone?: string | null
          postal_code?: never
          recipient_id?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          routing_number?: never
          state?: string | null
          submitted_at?: string | null
          swift_bic?: never
          tax_id?: never
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "kyc_data_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: true
            referencedRelation: "recipients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kyc_data_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      v_deal_canonical_metrics: {
        Row: {
          adjustment_type: string | null
          canonical_reason: string | null
          confidence_score: number | null
          currency: string | null
          deal_id: string | null
          derivation_formula: string | null
          discrepancy_count: number | null
          extraction_method: string | null
          has_open_discrepancy: boolean | null
          is_adjusted: boolean | null
          is_derived: boolean | null
          is_verified: boolean | null
          metric_type: string | null
          period_end_date: string | null
          period_label: string | null
          period_type: string | null
          source_document_id: string | null
          source_document_name: string | null
          source_document_type: string | null
          source_excerpt: string | null
          updated_at: string | null
          value: number | null
          value_high: number | null
          value_low: number | null
        }
        Relationships: [
          {
            foreignKeyName: "deal_financials_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_financials_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "v_deal_extraction_coverage"
            referencedColumns: ["deal_id"]
          },
          {
            foreignKeyName: "deal_financials_source_document_id_fkey"
            columns: ["source_document_id"]
            isOneToOne: false
            referencedRelation: "deal_documents"
            referencedColumns: ["id"]
          },
        ]
      }
      v_deal_extraction_coverage: {
        Row: {
          confidence_score: number | null
          deal_id: string | null
          is_extracted: boolean | null
          metric_type: string | null
          source_document_id: string | null
          source_document_name: string | null
        }
        Relationships: [
          {
            foreignKeyName: "deal_financials_source_document_id_fkey"
            columns: ["source_document_id"]
            isOneToOne: false
            referencedRelation: "deal_documents"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      can_view_unmasked_kyc: {
        Args: { _recipient_id: string; _user_id: string }
        Returns: boolean
      }
      get_connected_nodes: {
        Args: { p_max_depth?: number; p_node_id: string; p_node_type: string }
        Returns: {
          depth: number
          direction: string
          edge_type: Database["public"]["Enums"]["ontology_edge_type"]
          node_id: string
          node_type: string
        }[]
      }
      get_deal_ontology_graph: {
        Args: { p_deal_id: string }
        Returns: {
          edges: Json
          nodes: Json
        }[]
      }
      get_deal_participant_name: { Args: { _user_id: string }; Returns: string }
      get_fund_ontology_graph: {
        Args: { p_fund_id: string }
        Returns: {
          edges: Json
          nodes: Json
        }[]
      }
      get_user_organization_id: { Args: { _user_id: string }; Returns: string }
      has_deal_access: {
        Args: { _deal_id: string; _user_id: string }
        Returns: boolean
      }
      has_deal_role: {
        Args: {
          _deal_id: string
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_deal_participant: {
        Args: { _deal_id: string; _user_id: string }
        Returns: boolean
      }
      mask_sensitive_field: { Args: { value: string }; Returns: string }
      same_organization: { Args: { _user_id: string }; Returns: string }
      shares_deal_with: {
        Args: { _current_user_id: string; _other_user_id: string }
        Returns: boolean
      }
      user_belongs_to_org: {
        Args: { _org_id: string; _user_id: string }
        Returns: boolean
      }
    }
    Enums: {
      account_type: "checking" | "savings" | "brokerage"
      agent_run_status: "running" | "success" | "failed" | "cancelled"
      agent_status: "active" | "paused" | "draft"
      app_role:
        | "deal_admin"
        | "legal_buyer"
        | "legal_seller"
        | "finance"
        | "compliance"
        | "recipient"
      blocker_severity: "critical" | "warning" | "info"
      blocker_type:
        | "missing_kyc"
        | "missing_tax_doc"
        | "missing_bank_info"
        | "missing_signature"
        | "waterfall_discrepancy"
        | "escrow_hold"
        | "manual_hold"
        | "other"
      deal_status: "setup" | "in_progress" | "ready" | "executed" | "completed"
      deal_type:
        | "ma_acquisition"
        | "ma_merger"
        | "spac"
        | "fund_liquidation"
        | "secondary"
        | "earnout"
      discrepancy_severity: "critical" | "warning" | "info"
      discrepancy_status: "pending" | "resolved" | "ignored"
      discrepancy_type:
        | "payment_amount_mismatch"
        | "name_mismatch"
        | "missing_recipient"
        | "share_count_mismatch"
        | "purchase_price_mismatch"
        | "per_share_price_error"
        | "escrow_amount_mismatch"
        | "duplicate_recipient"
        | "invalid_bank_details"
      document_status_v2:
        | "uploaded"
        | "processing"
        | "parsed"
        | "verified"
        | "expired"
      document_type_v2:
        | "cap_table"
        | "purchase_agreement"
        | "side_letter"
        | "closing_statement"
        | "w9"
        | "w8ben"
        | "w8bene"
        | "bank_letter"
        | "consent"
        | "other"
      entity_type:
        | "individual"
        | "corporation"
        | "llc"
        | "lp"
        | "trust"
        | "other"
      integration_provider:
        | "carta"
        | "pulley"
        | "plaid"
        | "persona"
        | "salesforce"
        | "quickbooks"
        | "docusign"
        | "modern_treasury"
      integration_status: "connected" | "disconnected" | "error"
      kyc_status:
        | "not_started"
        | "submitted"
        | "in_review"
        | "approved"
        | "rejected"
      metric_category:
        | "income_statement"
        | "balance_sheet"
        | "cash_flow"
        | "valuation"
        | "transaction"
        | "operational"
        | "quality_of_earnings"
        | "working_capital"
        | "debt_equity"
      notification_type:
        | "payment_ready"
        | "document_expired"
        | "kyc_failed"
        | "deal_closing"
        | "blocker_resolved"
        | "deal_created"
        | "payment_completed"
        | "signature_required"
      ontology_edge_type:
        | "cap_table"
        | "founded"
        | "affects"
        | "invested_in"
        | "board_seat"
        | "key_person"
        | "litigation"
        | "regulatory"
        | "committed"
        | "funds"
        | "banks_at"
        | "escrow_at"
        | "custody_at"
        | "allocated_to"
        | "distributed_to"
        | "owned_by"
        | "managed_by"
        | "related_to"
        | "part_of"
        | "depends_on"
      organization_type: "law_firm" | "pe_fund" | "escrow_agent" | "company"
      party_role:
        | "buyer"
        | "seller"
        | "target"
        | "buyer_counsel"
        | "seller_counsel"
        | "escrow_agent"
        | "advisor"
        | "shareholder"
      payment_method: "wire" | "ach" | "check"
      payment_status_v2:
        | "calculated"
        | "pending_approval"
        | "approved"
        | "pending_docs"
        | "ready"
        | "initiated"
        | "processing"
        | "completed"
        | "failed"
        | "cancelled"
      payment_workflow_state:
        | "pending"
        | "ofac_screening"
        | "ofac_cleared"
        | "tax_withholding"
        | "tax_calculated"
        | "wire_initiated"
        | "wire_pending"
        | "wire_confirmed"
        | "ledger_updated"
        | "completed"
        | "failed"
        | "compensation_needed"
        | "compensated"
      relationship_type:
        | "HAS_PARTY"
        | "HAS_RECIPIENT"
        | "HAS_DOCUMENT"
        | "HAS_WATERFALL"
        | "HAS_DISCREPANCY"
        | "HAS_ESCROW"
        | "PARTY_TO"
        | "REPRESENTS"
        | "RECEIVES_FROM"
        | "HAS_BANK_ACCOUNT"
        | "MENTIONED_IN"
        | "RECEIVES_VIA"
        | "AFFILIATED_WITH"
        | "BELONGS_TO"
        | "SOURCED_FROM"
        | "CONTAINS"
        | "CONFLICTS_WITH"
        | "EXTRACTED_FROM"
        | "REFERS_TO"
        | "USED_IN"
        | "HAS_TIER"
        | "PART_OF"
        | "DISTRIBUTES_TO"
        | "FUNDED_BY"
        | "CALCULATED_FROM"
        | "HELD_FROM"
        | "MANAGED_BY"
        | "AFFECTS"
        | "FOUND_BETWEEN"
        | "RELATED_TO"
        | "PRODUCES"
      sync_status: "idle" | "syncing" | "error"
      tax_id_type: "ssn" | "ein" | "foreign_tin"
      tier_type: "debt" | "preferred_equity" | "common_equity" | "other"
      verification_method: "plaid" | "micro_deposit" | "bank_letter" | "manual"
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
      account_type: ["checking", "savings", "brokerage"],
      agent_run_status: ["running", "success", "failed", "cancelled"],
      agent_status: ["active", "paused", "draft"],
      app_role: [
        "deal_admin",
        "legal_buyer",
        "legal_seller",
        "finance",
        "compliance",
        "recipient",
      ],
      blocker_severity: ["critical", "warning", "info"],
      blocker_type: [
        "missing_kyc",
        "missing_tax_doc",
        "missing_bank_info",
        "missing_signature",
        "waterfall_discrepancy",
        "escrow_hold",
        "manual_hold",
        "other",
      ],
      deal_status: ["setup", "in_progress", "ready", "executed", "completed"],
      deal_type: [
        "ma_acquisition",
        "ma_merger",
        "spac",
        "fund_liquidation",
        "secondary",
        "earnout",
      ],
      discrepancy_severity: ["critical", "warning", "info"],
      discrepancy_status: ["pending", "resolved", "ignored"],
      discrepancy_type: [
        "payment_amount_mismatch",
        "name_mismatch",
        "missing_recipient",
        "share_count_mismatch",
        "purchase_price_mismatch",
        "per_share_price_error",
        "escrow_amount_mismatch",
        "duplicate_recipient",
        "invalid_bank_details",
      ],
      document_status_v2: [
        "uploaded",
        "processing",
        "parsed",
        "verified",
        "expired",
      ],
      document_type_v2: [
        "cap_table",
        "purchase_agreement",
        "side_letter",
        "closing_statement",
        "w9",
        "w8ben",
        "w8bene",
        "bank_letter",
        "consent",
        "other",
      ],
      entity_type: ["individual", "corporation", "llc", "lp", "trust", "other"],
      integration_provider: [
        "carta",
        "pulley",
        "plaid",
        "persona",
        "salesforce",
        "quickbooks",
        "docusign",
        "modern_treasury",
      ],
      integration_status: ["connected", "disconnected", "error"],
      kyc_status: [
        "not_started",
        "submitted",
        "in_review",
        "approved",
        "rejected",
      ],
      metric_category: [
        "income_statement",
        "balance_sheet",
        "cash_flow",
        "valuation",
        "transaction",
        "operational",
        "quality_of_earnings",
        "working_capital",
        "debt_equity",
      ],
      notification_type: [
        "payment_ready",
        "document_expired",
        "kyc_failed",
        "deal_closing",
        "blocker_resolved",
        "deal_created",
        "payment_completed",
        "signature_required",
      ],
      ontology_edge_type: [
        "cap_table",
        "founded",
        "affects",
        "invested_in",
        "board_seat",
        "key_person",
        "litigation",
        "regulatory",
        "committed",
        "funds",
        "banks_at",
        "escrow_at",
        "custody_at",
        "allocated_to",
        "distributed_to",
        "owned_by",
        "managed_by",
        "related_to",
        "part_of",
        "depends_on",
      ],
      organization_type: ["law_firm", "pe_fund", "escrow_agent", "company"],
      party_role: [
        "buyer",
        "seller",
        "target",
        "buyer_counsel",
        "seller_counsel",
        "escrow_agent",
        "advisor",
        "shareholder",
      ],
      payment_method: ["wire", "ach", "check"],
      payment_status_v2: [
        "calculated",
        "pending_approval",
        "approved",
        "pending_docs",
        "ready",
        "initiated",
        "processing",
        "completed",
        "failed",
        "cancelled",
      ],
      payment_workflow_state: [
        "pending",
        "ofac_screening",
        "ofac_cleared",
        "tax_withholding",
        "tax_calculated",
        "wire_initiated",
        "wire_pending",
        "wire_confirmed",
        "ledger_updated",
        "completed",
        "failed",
        "compensation_needed",
        "compensated",
      ],
      relationship_type: [
        "HAS_PARTY",
        "HAS_RECIPIENT",
        "HAS_DOCUMENT",
        "HAS_WATERFALL",
        "HAS_DISCREPANCY",
        "HAS_ESCROW",
        "PARTY_TO",
        "REPRESENTS",
        "RECEIVES_FROM",
        "HAS_BANK_ACCOUNT",
        "MENTIONED_IN",
        "RECEIVES_VIA",
        "AFFILIATED_WITH",
        "BELONGS_TO",
        "SOURCED_FROM",
        "CONTAINS",
        "CONFLICTS_WITH",
        "EXTRACTED_FROM",
        "REFERS_TO",
        "USED_IN",
        "HAS_TIER",
        "PART_OF",
        "DISTRIBUTES_TO",
        "FUNDED_BY",
        "CALCULATED_FROM",
        "HELD_FROM",
        "MANAGED_BY",
        "AFFECTS",
        "FOUND_BETWEEN",
        "RELATED_TO",
        "PRODUCES",
      ],
      sync_status: ["idle", "syncing", "error"],
      tax_id_type: ["ssn", "ein", "foreign_tin"],
      tier_type: ["debt", "preferred_equity", "common_equity", "other"],
      verification_method: ["plaid", "micro_deposit", "bank_letter", "manual"],
    },
  },
} as const
