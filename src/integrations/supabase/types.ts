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
      cars: {
        Row: {
          car_number: string
          category: string
          color: string | null
          country: string | null
          created_at: string
          id: string
          manufacturer_id: string
          model: string | null
          season_id: string
          source_document: string
          source_read_at: string | null
          source_url: string | null
          team_name: string
        }
        ComputedFields: never
        Insert: {
          car_number: string
          category: string
          color?: string | null
          country?: string | null
          created_at?: string
          id?: string
          manufacturer_id: string
          model?: string | null
          season_id: string
          source_document: string
          source_read_at?: string | null
          source_url?: string | null
          team_name: string
        }
        Update: {
          car_number?: string
          category?: string
          color?: string | null
          country?: string | null
          created_at?: string
          id?: string
          manufacturer_id?: string
          model?: string | null
          season_id?: string
          source_document?: string
          source_read_at?: string | null
          source_url?: string | null
          team_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "cars_manufacturer_id_fkey"
            columns: ["manufacturer_id"]
            isOneToOne: false
            referencedRelation: "manufacturers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cars_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
            referencedColumns: ["id"]
          },
        ]
      }
      championship_positions: {
        Row: {
          category: string
          driver_ids: string[] | null
          points: number
          position: number
          season_id: string
          source_document: string
          source_read_at: string
          source_url: string
          subject: string
          subject_key: string
        }
        ComputedFields: never
        Insert: {
          category: string
          driver_ids?: string[] | null
          points: number
          position: number
          season_id: string
          source_document: string
          source_read_at: string
          source_url: string
          subject: string
          subject_key: string
        }
        Update: {
          category?: string
          driver_ids?: string[] | null
          points?: number
          position?: number
          season_id?: string
          source_document?: string
          source_read_at?: string
          source_url?: string
          subject?: string
          subject_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "championship_positions_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
            referencedColumns: ["id"]
          },
        ]
      }
      circuits: {
        Row: {
          country: string | null
          country_code: string | null
          created_at: string
          description: string | null
          first_wec_year: number | null
          flag: string | null
          id: string
          lap_record: string | null
          lap_record_car: string | null
          lap_record_year: number | null
          length_km: number | null
          location: string | null
          name: string
          short_name: string | null
          source_document: string
          source_read_at: string | null
          source_url: string | null
          timezone: string | null
          turns: number | null
        }
        ComputedFields: never
        Insert: {
          country?: string | null
          country_code?: string | null
          created_at?: string
          description?: string | null
          first_wec_year?: number | null
          flag?: string | null
          id?: string
          lap_record?: string | null
          lap_record_car?: string | null
          lap_record_year?: number | null
          length_km?: number | null
          location?: string | null
          name: string
          short_name?: string | null
          source_document: string
          source_read_at?: string | null
          source_url?: string | null
          timezone?: string | null
          turns?: number | null
        }
        Update: {
          country?: string | null
          country_code?: string | null
          created_at?: string
          description?: string | null
          first_wec_year?: number | null
          flag?: string | null
          id?: string
          lap_record?: string | null
          lap_record_car?: string | null
          lap_record_year?: number | null
          length_km?: number | null
          location?: string | null
          name?: string
          short_name?: string | null
          source_document?: string
          source_read_at?: string | null
          source_url?: string | null
          timezone?: string | null
          turns?: number | null
        }
        Relationships: []
      }
      driver_lineups: {
        Row: {
          car_id: string
          created_at: string
          driver_id: string
          id: string
          lineup_order: number | null
          race_id: string
          source_document: string
          source_read_at: string | null
          source_url: string | null
        }
        ComputedFields: never
        Insert: {
          car_id: string
          created_at?: string
          driver_id: string
          id?: string
          lineup_order?: number | null
          race_id: string
          source_document: string
          source_read_at?: string | null
          source_url?: string | null
        }
        Update: {
          car_id?: string
          created_at?: string
          driver_id?: string
          id?: string
          lineup_order?: number | null
          race_id?: string
          source_document?: string
          source_read_at?: string | null
          source_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "driver_lineups_car_id_fkey"
            columns: ["car_id"]
            isOneToOne: false
            referencedRelation: "cars"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "driver_lineups_car_id_fkey"
            columns: ["car_id"]
            isOneToOne: false
            referencedRelation: "v_car_season_stats"
            referencedColumns: ["car_id"]
          },
          {
            foreignKeyName: "driver_lineups_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "drivers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "driver_lineups_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "v_hypercar_driver_standings"
            referencedColumns: ["driver_id"]
          },
          {
            foreignKeyName: "driver_lineups_race_id_fkey"
            columns: ["race_id"]
            isOneToOne: false
            referencedRelation: "races"
            referencedColumns: ["id"]
          },
        ]
      }
      driver_profiles: {
        Row: {
          bio: string | null
          career_highlights: string[] | null
          championships: number | null
          created_at: string | null
          date_of_birth: string | null
          full_name: string
          id: string
          le_mans_wins: number | null
          nationality: string | null
          nationality_code: string | null
          photo_url: string | null
          place_of_birth: string | null
          source_document: string
          source_read_at: string | null
          source_url: string | null
          total_le_mans_starts: number | null
          total_le_mans_wins: number | null
          total_wec_podiums: number | null
          total_wec_starts: number | null
          total_wec_wins: number | null
          wec_wins: number | null
        }
        ComputedFields: never
        Insert: {
          bio?: string | null
          career_highlights?: string[] | null
          championships?: number | null
          created_at?: string | null
          date_of_birth?: string | null
          full_name: string
          id?: string
          le_mans_wins?: number | null
          nationality?: string | null
          nationality_code?: string | null
          photo_url?: string | null
          place_of_birth?: string | null
          source_document: string
          source_read_at?: string | null
          source_url?: string | null
          total_le_mans_starts?: number | null
          total_le_mans_wins?: number | null
          total_wec_podiums?: number | null
          total_wec_starts?: number | null
          total_wec_wins?: number | null
          wec_wins?: number | null
        }
        Update: {
          bio?: string | null
          career_highlights?: string[] | null
          championships?: number | null
          created_at?: string | null
          date_of_birth?: string | null
          full_name?: string
          id?: string
          le_mans_wins?: number | null
          nationality?: string | null
          nationality_code?: string | null
          photo_url?: string | null
          place_of_birth?: string | null
          source_document?: string
          source_read_at?: string | null
          source_url?: string | null
          total_le_mans_starts?: number | null
          total_le_mans_wins?: number | null
          total_wec_podiums?: number | null
          total_wec_starts?: number | null
          total_wec_wins?: number | null
          wec_wins?: number | null
        }
        Relationships: []
      }
      driver_round_points: {
        Row: {
          car_id: string | null
          created_at: string
          driver_id: string
          points: number
          race_id: string
          source_document: string | null
        }
        ComputedFields: never
        Insert: {
          car_id?: string | null
          created_at?: string
          driver_id: string
          points?: number
          race_id: string
          source_document?: string | null
        }
        Update: {
          car_id?: string | null
          created_at?: string
          driver_id?: string
          points?: number
          race_id?: string
          source_document?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "driver_round_points_car_id_fkey"
            columns: ["car_id"]
            isOneToOne: false
            referencedRelation: "cars"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "driver_round_points_car_id_fkey"
            columns: ["car_id"]
            isOneToOne: false
            referencedRelation: "v_car_season_stats"
            referencedColumns: ["car_id"]
          },
          {
            foreignKeyName: "driver_round_points_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "drivers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "driver_round_points_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "v_hypercar_driver_standings"
            referencedColumns: ["driver_id"]
          },
          {
            foreignKeyName: "driver_round_points_race_id_fkey"
            columns: ["race_id"]
            isOneToOne: false
            referencedRelation: "races"
            referencedColumns: ["id"]
          },
        ]
      }
      drivers: {
        Row: {
          car_id: string
          created_at: string
          full_name: string
          id: string
          source_document: string
          source_read_at: string | null
          source_url: string | null
        }
        ComputedFields: never
        Insert: {
          car_id: string
          created_at?: string
          full_name: string
          id?: string
          source_document: string
          source_read_at?: string | null
          source_url?: string | null
        }
        Update: {
          car_id?: string
          created_at?: string
          full_name?: string
          id?: string
          source_document?: string
          source_read_at?: string | null
          source_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "drivers_car_id_fkey"
            columns: ["car_id"]
            isOneToOne: false
            referencedRelation: "cars"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "drivers_car_id_fkey"
            columns: ["car_id"]
            isOneToOne: false
            referencedRelation: "v_car_season_stats"
            referencedColumns: ["car_id"]
          },
        ]
      }
      fact_provenance: {
        Row: {
          column_name: string
          recorded_at: string
          row_id: string
          source_document: string
          source_read_at: string | null
          source_url: string | null
          table_name: string
        }
        ComputedFields: never
        Insert: {
          column_name: string
          recorded_at?: string
          row_id: string
          source_document: string
          source_read_at?: string | null
          source_url?: string | null
          table_name: string
        }
        Update: {
          column_name?: string
          recorded_at?: string
          row_id?: string
          source_document?: string
          source_read_at?: string | null
          source_url?: string | null
          table_name?: string
        }
        Relationships: []
      }
      favorite_teams: {
        Row: {
          car_class: string
          created_at: string
          id: string
          team_id: string
          team_name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          car_class: string
          created_at?: string
          id?: string
          team_id: string
          team_name: string
          user_id: string
        }
        Update: {
          car_class?: string
          created_at?: string
          id?: string
          team_id?: string
          team_name?: string
          user_id?: string
        }
        Relationships: []
      }
      manufacturers: {
        Row: {
          created_at: string
          id: string
          name: string
          source_document: string
          source_read_at: string | null
          source_url: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          source_document: string
          source_read_at?: string | null
          source_url?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          source_document?: string
          source_read_at?: string | null
          source_url?: string | null
        }
        Relationships: []
      }
      notification_subscriptions: {
        Row: {
          created_at: string
          email_notifications: boolean
          favorite_team_alerts: boolean
          id: string
          push_notifications: boolean
          push_subscription: Json | null
          race_start_alerts: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email_notifications?: boolean
          favorite_team_alerts?: boolean
          id?: string
          push_notifications?: boolean
          push_subscription?: Json | null
          race_start_alerts?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          email_notifications?: boolean
          favorite_team_alerts?: boolean
          id?: string
          push_notifications?: boolean
          push_subscription?: Json | null
          race_start_alerts?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      points_scales: {
        Row: {
          created_at: string
          duration_hours: number
          finish_position: number
          id: string
          points: number
          source_document: string
          source_read_at: string | null
          source_url: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          duration_hours: number
          finish_position: number
          id?: string
          points: number
          source_document: string
          source_read_at?: string | null
          source_url?: string | null
        }
        Update: {
          created_at?: string
          duration_hours?: number
          finish_position?: number
          id?: string
          points?: number
          source_document?: string
          source_read_at?: string | null
          source_url?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          display_name: string | null
          id: string
          marketing_emails: boolean
          updated_at: string
          user_id: string
          username: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          marketing_emails?: boolean
          updated_at?: string
          user_id: string
          username?: string | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          marketing_emails?: boolean
          updated_at?: string
          user_id?: string
          username?: string | null
        }
        Relationships: []
      }
      race_results: {
        Row: {
          bonus_points_drivers: number
          bonus_points_manufacturers: number
          car_id: string
          classified: boolean
          created_at: string
          fastest_lap: boolean
          fastest_lap_car_id: string | null
          fastest_lap_time: string | null
          finish_position: number | null
          gap: string | null
          had_fastest_lap: boolean
          had_pole_position: boolean
          id: string
          is_fastest_lap: boolean
          is_pole_position: boolean
          laps_completed: number | null
          points_drivers: number
          points_manufacturers: number
          points_teams: number
          pole_position: boolean
          pole_time: string | null
          race_id: string
          source_document: string
          source_read_at: string | null
          source_url: string | null
          status: string
          total_time: string | null
        }
        ComputedFields: never
        Insert: {
          bonus_points_drivers?: number
          bonus_points_manufacturers?: number
          car_id: string
          classified?: boolean
          created_at?: string
          fastest_lap?: boolean
          fastest_lap_car_id?: string | null
          fastest_lap_time?: string | null
          finish_position?: number | null
          gap?: string | null
          had_fastest_lap?: boolean
          had_pole_position?: boolean
          id?: string
          is_fastest_lap?: boolean
          is_pole_position?: boolean
          laps_completed?: number | null
          points_drivers?: number
          points_manufacturers?: number
          points_teams?: number
          pole_position?: boolean
          pole_time?: string | null
          race_id: string
          source_document: string
          source_read_at?: string | null
          source_url?: string | null
          status?: string
          total_time?: string | null
        }
        Update: {
          bonus_points_drivers?: number
          bonus_points_manufacturers?: number
          car_id?: string
          classified?: boolean
          created_at?: string
          fastest_lap?: boolean
          fastest_lap_car_id?: string | null
          fastest_lap_time?: string | null
          finish_position?: number | null
          gap?: string | null
          had_fastest_lap?: boolean
          had_pole_position?: boolean
          id?: string
          is_fastest_lap?: boolean
          is_pole_position?: boolean
          laps_completed?: number | null
          points_drivers?: number
          points_manufacturers?: number
          points_teams?: number
          pole_position?: boolean
          pole_time?: string | null
          race_id?: string
          source_document?: string
          source_read_at?: string | null
          source_url?: string | null
          status?: string
          total_time?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "race_results_car_id_fkey"
            columns: ["car_id"]
            isOneToOne: false
            referencedRelation: "cars"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "race_results_car_id_fkey"
            columns: ["car_id"]
            isOneToOne: false
            referencedRelation: "v_car_season_stats"
            referencedColumns: ["car_id"]
          },
          {
            foreignKeyName: "race_results_fastest_lap_car_id_fkey"
            columns: ["fastest_lap_car_id"]
            isOneToOne: false
            referencedRelation: "cars"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "race_results_fastest_lap_car_id_fkey"
            columns: ["fastest_lap_car_id"]
            isOneToOne: false
            referencedRelation: "v_car_season_stats"
            referencedColumns: ["car_id"]
          },
          {
            foreignKeyName: "race_results_race_id_fkey"
            columns: ["race_id"]
            isOneToOne: false
            referencedRelation: "races"
            referencedColumns: ["id"]
          },
        ]
      }
      race_sessions: {
        Row: {
          created_at: string
          duration_minutes: number | null
          ends_at: string | null
          id: string
          race_id: string
          session_type: string
          source_document: string
          source_read_at: string | null
          source_url: string | null
          starts_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          duration_minutes?: number | null
          ends_at?: string | null
          id?: string
          race_id: string
          session_type: string
          source_document: string
          source_read_at?: string | null
          source_url?: string | null
          starts_at?: string | null
        }
        Update: {
          created_at?: string
          duration_minutes?: number | null
          ends_at?: string | null
          id?: string
          race_id?: string
          session_type?: string
          source_document?: string
          source_read_at?: string | null
          source_url?: string | null
          starts_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "race_sessions_race_id_fkey"
            columns: ["race_id"]
            isOneToOne: false
            referencedRelation: "races"
            referencedColumns: ["id"]
          },
        ]
      }
      races: {
        Row: {
          circuit: string
          country_code: string
          created_at: string
          duration_hours: number | null
          end_date: string | null
          id: string
          laps: number | null
          name: string
          round_number: number | null
          scheduled_date: string
          season_id: string
          source_document: string
          source_read_at: string | null
          source_url: string | null
          start_time_utc: string | null
          status: string
          track_length_km: number | null
        }
        ComputedFields: never
        Insert: {
          circuit: string
          country_code: string
          created_at?: string
          duration_hours?: number | null
          end_date?: string | null
          id?: string
          laps?: number | null
          name: string
          round_number?: number | null
          scheduled_date: string
          season_id: string
          source_document: string
          source_read_at?: string | null
          source_url?: string | null
          start_time_utc?: string | null
          status?: string
          track_length_km?: number | null
        }
        Update: {
          circuit?: string
          country_code?: string
          created_at?: string
          duration_hours?: number | null
          end_date?: string | null
          id?: string
          laps?: number | null
          name?: string
          round_number?: number | null
          scheduled_date?: string
          season_id?: string
          source_document?: string
          source_read_at?: string | null
          source_url?: string | null
          start_time_utc?: string | null
          status?: string
          track_length_km?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "races_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
            referencedColumns: ["id"]
          },
        ]
      }
      seasons: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          name: string
          source_document: string
          source_read_at: string | null
          source_url: string | null
          year: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          source_document: string
          source_read_at?: string | null
          source_url?: string | null
          year: number
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          source_document?: string
          source_read_at?: string | null
          source_url?: string | null
          year?: number
        }
        Relationships: []
      }
      team_profiles: {
        Row: {
          about: string | null
          bio: string | null
          chassis: string | null
          color: string | null
          country: string | null
          country_flag: string | null
          created_at: string | null
          engine: string | null
          facts: string[] | null
          founded_year: number | null
          headquarters: string | null
          id: string
          logo_url: string | null
          principal: string | null
          source_document: string
          source_read_at: string | null
          source_url: string | null
          team_name: string
          total_le_mans_wins: number | null
          total_wec_wins: number | null
          wec_debut: number | null
        }
        ComputedFields: never
        Insert: {
          about?: string | null
          bio?: string | null
          chassis?: string | null
          color?: string | null
          country?: string | null
          country_flag?: string | null
          created_at?: string | null
          engine?: string | null
          facts?: string[] | null
          founded_year?: number | null
          headquarters?: string | null
          id?: string
          logo_url?: string | null
          principal?: string | null
          source_document: string
          source_read_at?: string | null
          source_url?: string | null
          team_name: string
          total_le_mans_wins?: number | null
          total_wec_wins?: number | null
          wec_debut?: number | null
        }
        Update: {
          about?: string | null
          bio?: string | null
          chassis?: string | null
          color?: string | null
          country?: string | null
          country_flag?: string | null
          created_at?: string | null
          engine?: string | null
          facts?: string[] | null
          founded_year?: number | null
          headquarters?: string | null
          id?: string
          logo_url?: string | null
          principal?: string | null
          source_document?: string
          source_read_at?: string | null
          source_url?: string | null
          team_name?: string
          total_le_mans_wins?: number | null
          total_wec_wins?: number | null
          wec_debut?: number | null
        }
        Relationships: []
      }
    }
    Views: {
      v_car_season_stats: {
        Row: {
          car_id: string | null
          car_number: string | null
          category: string | null
          fastest_laps: number | null
          manufacturer: string | null
          podiums: number | null
          poles: number | null
          races_entered: number | null
          season_id: string | null
          team_name: string | null
          total_points: number | null
          wins: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "cars_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
            referencedColumns: ["id"]
          },
        ]
      }
      v_historical_driver_standings: {
        Row: {
          car_numbers: string | null
          category: string | null
          driver_name: string | null
          official_points: number | null
          points_from_rounds: number | null
          position: number | null
          season_id: string | null
        }
        ComputedFields: never
        Insert: {
          car_numbers?: never
          category?: string | null
          driver_name?: never
          official_points?: number | null
          points_from_rounds?: never
          position?: number | null
          season_id?: string | null
        }
        Update: {
          car_numbers?: never
          category?: string | null
          driver_name?: never
          official_points?: number | null
          points_from_rounds?: never
          position?: number | null
          season_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "championship_positions_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
            referencedColumns: ["id"]
          },
        ]
      }
      v_hypercar_driver_standings: {
        Row: {
          car_number: string | null
          driver_id: string | null
          driver_name: string | null
          manufacturer: string | null
          position: number | null
          rounds_scored: number | null
          season_id: string | null
          team_name: string | null
          total_points: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "cars_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
            referencedColumns: ["id"]
          },
        ]
      }
      v_hypercar_drivers_standings: {
        Row: {
          car_number: string | null
          fastest_laps: number | null
          manufacturer: string | null
          podiums: number | null
          poles: number | null
          position: number | null
          races_entered: number | null
          season_id: string | null
          team_name: string | null
          total_points: number | null
          wins: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "cars_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
            referencedColumns: ["id"]
          },
        ]
      }
      v_hypercar_manufacturers_standings: {
        Row: {
          manufacturer: string | null
          position: number | null
          season_id: string | null
          total_points: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "cars_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
            referencedColumns: ["id"]
          },
        ]
      }
      v_lmgt3_drivers_standings: {
        Row: {
          car_number: string | null
          fastest_laps: number | null
          podiums: number | null
          poles: number | null
          position: number | null
          races_entered: number | null
          season_id: string | null
          team_name: string | null
          total_points: number | null
          wins: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "cars_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
            referencedColumns: ["id"]
          },
        ]
      }
      v_lmgt3_teams_standings: {
        Row: {
          car_number: string | null
          fastest_laps: number | null
          podiums: number | null
          poles: number | null
          position: number | null
          races_entered: number | null
          season_id: string | null
          team_name: string | null
          total_points: number | null
          wins: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "cars_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      is_username_available: { Args: { uname: string }; Returns: boolean }
      mark_completed_races: {
        Args: Record<PropertyKey, never>
        Returns: undefined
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
