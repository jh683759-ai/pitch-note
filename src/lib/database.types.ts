export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      coaches: {
        Row: {
          created_at: string;
          display_name: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          display_name: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          display_name?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      event_tags: {
        Row: {
          code: string;
          created_at: string;
          id: number;
          is_active: boolean;
          kind: string;
          label: string;
          sort_order: number;
        };
        ComputedFields: never;
        Insert: {
          code: string;
          created_at?: string;
          id?: never;
          is_active?: boolean;
          kind: string;
          label: string;
          sort_order?: number;
        };
        Update: {
          code?: string;
          created_at?: string;
          id?: never;
          is_active?: boolean;
          kind?: string;
          label?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
      goal_event_on_court: {
        Row: {
          event_id: string;
          player_id: string;
        };
        ComputedFields: never;
        Insert: {
          event_id: string;
          player_id: string;
        };
        Update: {
          event_id?: string;
          player_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "goal_event_on_court_event_id_fkey";
            columns: ["event_id"];
            isOneToOne: false;
            referencedRelation: "goal_events";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "goal_event_on_court_player_id_fkey";
            columns: ["player_id"];
            isOneToOne: false;
            referencedRelation: "players";
            referencedColumns: ["id"];
          },
        ];
      };
      goal_event_tags: {
        Row: {
          event_id: string;
          tag_id: number;
        };
        ComputedFields: never;
        Insert: {
          event_id: string;
          tag_id: number;
        };
        Update: {
          event_id?: string;
          tag_id?: number;
        };
        Relationships: [
          {
            foreignKeyName: "goal_event_tags_event_id_fkey";
            columns: ["event_id"];
            isOneToOne: false;
            referencedRelation: "goal_events";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "goal_event_tags_tag_id_fkey";
            columns: ["tag_id"];
            isOneToOne: false;
            referencedRelation: "event_tags";
            referencedColumns: ["id"];
          },
        ];
      };
      goal_events: {
        Row: {
          created_by: string | null;
          updated_by: string | null;
          assist_id: string | null;
          created_at: string;
          goalkeeper_id: string | null;
          id: string;
          is_own_goal: boolean;
          match_id: string;
          minute: number | null;
          note: string | null;
          period: number | null;
          scorer_id: string | null;
          seq: number;
          side: string;
        };
        ComputedFields: never;
        Insert: {
          created_by?: string | null;
          updated_by?: string | null;
          assist_id?: string | null;
          created_at?: string;
          goalkeeper_id?: string | null;
          id?: string;
          is_own_goal?: boolean;
          match_id: string;
          minute?: number | null;
          note?: string | null;
          period?: number | null;
          scorer_id?: string | null;
          seq: number;
          side: string;
        };
        Update: {
          created_by?: string | null;
          updated_by?: string | null;
          assist_id?: string | null;
          created_at?: string;
          goalkeeper_id?: string | null;
          id?: string;
          is_own_goal?: boolean;
          match_id?: string;
          minute?: number | null;
          note?: string | null;
          period?: number | null;
          scorer_id?: string | null;
          seq?: number;
          side?: string;
        };
        Relationships: [
          {
            foreignKeyName: "goal_events_assist_id_fkey";
            columns: ["assist_id"];
            isOneToOne: false;
            referencedRelation: "players";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "goal_events_goalkeeper_id_fkey";
            columns: ["goalkeeper_id"];
            isOneToOne: false;
            referencedRelation: "players";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "goal_events_match_id_fkey";
            columns: ["match_id"];
            isOneToOne: false;
            referencedRelation: "match_summary";
            referencedColumns: ["match_id"];
          },
          {
            foreignKeyName: "goal_events_match_id_fkey";
            columns: ["match_id"];
            isOneToOne: false;
            referencedRelation: "matches";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "goal_events_match_id_fkey";
            columns: ["match_id"];
            isOneToOne: false;
            referencedRelation: "tag_counts";
            referencedColumns: ["match_id"];
          },
          {
            foreignKeyName: "goal_events_scorer_id_fkey";
            columns: ["scorer_id"];
            isOneToOne: false;
            referencedRelation: "players";
            referencedColumns: ["id"];
          },
        ];
      };
      match_checkins: {
        Row: {
          body: string;
          created_at: string;
          match_id: string;
          minutes: number | null;
          player_id: string;
          rpe: number;
          sore_parts: string[];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          body: string;
          created_at?: string;
          match_id: string;
          minutes?: number | null;
          player_id: string;
          rpe: number;
          sore_parts?: string[];
          updated_at?: string;
        };
        Update: {
          body?: string;
          created_at?: string;
          match_id?: string;
          minutes?: number | null;
          player_id?: string;
          rpe?: number;
          sore_parts?: string[];
          updated_at?: string;
        };
        Relationships: [];
      };
      match_attendance: {
        Row: {
          created_at: string;
          match_id: string;
          membership: string;
          note: string | null;
          player_id: string;
          status: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          match_id: string;
          membership: string;
          note?: string | null;
          player_id: string;
          status?: string;
        };
        Update: {
          created_at?: string;
          match_id?: string;
          membership?: string;
          note?: string | null;
          player_id?: string;
          status?: string;
        };
        Relationships: [
          {
            foreignKeyName: "match_attendance_match_id_fkey";
            columns: ["match_id"];
            isOneToOne: false;
            referencedRelation: "match_summary";
            referencedColumns: ["match_id"];
          },
          {
            foreignKeyName: "match_attendance_match_id_fkey";
            columns: ["match_id"];
            isOneToOne: false;
            referencedRelation: "matches";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "match_attendance_match_id_fkey";
            columns: ["match_id"];
            isOneToOne: false;
            referencedRelation: "tag_counts";
            referencedColumns: ["match_id"];
          },
          {
            foreignKeyName: "match_attendance_player_id_fkey";
            columns: ["player_id"];
            isOneToOne: false;
            referencedRelation: "players";
            referencedColumns: ["id"];
          },
        ];
      };
      match_notes: {
        Row: {
          body: string;
          created_at: string;
          id: string;
          kind: string;
          match_id: string;
          player_id: string | null;
          sort_order: number;
          updated_at: string;
          visibility: string;
        };
        ComputedFields: never;
        Insert: {
          body: string;
          created_at?: string;
          id?: string;
          kind: string;
          match_id: string;
          player_id?: string | null;
          sort_order?: number;
          updated_at?: string;
          visibility?: string;
        };
        Update: {
          body?: string;
          created_at?: string;
          id?: string;
          kind?: string;
          match_id?: string;
          player_id?: string | null;
          sort_order?: number;
          updated_at?: string;
          visibility?: string;
        };
        Relationships: [
          {
            foreignKeyName: "match_notes_match_id_fkey";
            columns: ["match_id"];
            isOneToOne: false;
            referencedRelation: "match_summary";
            referencedColumns: ["match_id"];
          },
          {
            foreignKeyName: "match_notes_match_id_fkey";
            columns: ["match_id"];
            isOneToOne: false;
            referencedRelation: "matches";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "match_notes_match_id_fkey";
            columns: ["match_id"];
            isOneToOne: false;
            referencedRelation: "tag_counts";
            referencedColumns: ["match_id"];
          },
          {
            foreignKeyName: "match_notes_player_id_fkey";
            columns: ["player_id"];
            isOneToOne: false;
            referencedRelation: "players";
            referencedColumns: ["id"];
          },
        ];
      };
      match_lineup: {
        Row: {
          match_id: string;
          player_id: string;
          position: string | null;
          squad: number | null;
        };
        ComputedFields: never;
        Insert: {
          match_id: string;
          player_id: string;
          position?: string | null;
          squad?: number | null;
        };
        Update: {
          match_id?: string;
          player_id?: string;
          position?: string | null;
          squad?: number | null;
        };
        Relationships: [];
      };
      match_requests: {
        Row: {
          body: string;
          match_id: string;
          player_id: string;
          updated_at: string;
        };
        Insert: {
          body: string;
          match_id: string;
          player_id: string;
          updated_at?: string;
        };
        Update: {
          body?: string;
          match_id?: string;
          player_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "match_requests_match_id_fkey";
            columns: ["match_id"];
            isOneToOne: false;
            referencedRelation: "matches";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "match_requests_player_id_fkey";
            columns: ["player_id"];
            isOneToOne: false;
            referencedRelation: "players";
            referencedColumns: ["id"];
          },
        ];
      };
      match_resources: {
        Row: {
          match_id: string;
          resource_id: string;
          sort_order: number;
        };
        ComputedFields: never;
        Insert: {
          match_id: string;
          resource_id: string;
          sort_order?: number;
        };
        Update: {
          match_id?: string;
          resource_id?: string;
          sort_order?: number;
        };
        Relationships: [
          {
            foreignKeyName: "match_resources_resource_id_fkey";
            columns: ["resource_id"];
            isOneToOne: false;
            referencedRelation: "resources";
            referencedColumns: ["id"];
          },
        ];
      };
      coach_guide_daily: {
        Row: {
          card_id: string;
          context: string | null;
          created_at: string;
          day: string;
          match_id: string | null;
          model: string | null;
          question: string;
          stage: string;
        };
        ComputedFields: never;
        Insert: {
          card_id: string;
          context?: string | null;
          created_at?: string;
          day: string;
          match_id?: string | null;
          model?: string | null;
          question: string;
          stage: string;
        };
        Update: {
          card_id?: string;
          context?: string | null;
          created_at?: string;
          day?: string;
          match_id?: string | null;
          model?: string | null;
          question?: string;
          stage?: string;
        };
        Relationships: [
          {
            foreignKeyName: "coach_guide_daily_match_id_fkey";
            columns: ["match_id"];
            isOneToOne: false;
            referencedRelation: "matches";
            referencedColumns: ["id"];
          },
        ];
      };
      coach_reflections: {
        Row: {
          body: string;
          card_id: string;
          created_at: string;
          created_by: string | null;
          id: string;
          match_id: string | null;
          question: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          body: string;
          card_id: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          match_id?: string | null;
          question: string;
          updated_at?: string;
        };
        Update: {
          body?: string;
          card_id?: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          match_id?: string | null;
          question?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "coach_reflections_match_id_fkey";
            columns: ["match_id"];
            isOneToOne: false;
            referencedRelation: "matches";
            referencedColumns: ["id"];
          },
        ];
      };
      tactic_boards: {
        Row: {
          created_at: string;
          formation: string;
          id: string;
          match_id: string;
          note: string | null;
          players: number;
          extras: Json;
          quarter: number | null;
          sort_order: number;
          title: string;
          updated_at: string;
          visibility: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          formation?: string;
          id?: string;
          match_id: string;
          note?: string | null;
          players?: number;
          extras?: Json;
          quarter?: number | null;
          sort_order?: number;
          title?: string;
          updated_at?: string;
          visibility?: string;
        };
        Update: {
          created_at?: string;
          formation?: string;
          id?: string;
          match_id?: string;
          note?: string | null;
          players?: number;
          extras?: Json;
          quarter?: number | null;
          sort_order?: number;
          title?: string;
          updated_at?: string;
          visibility?: string;
        };
        Relationships: [
          {
            foreignKeyName: "tactic_boards_match_id_fkey";
            columns: ["match_id"];
            isOneToOne: false;
            referencedRelation: "matches";
            referencedColumns: ["id"];
          },
        ];
      };
      tactic_board_spots: {
        Row: {
          arrow_x: number | null;
          arrow_y: number | null;
          board_id: string;
          moves: Json;
          player_id: string | null;
          position: string;
          role: string | null;
          slot: number;
          sub_player_ids: string[];
          x: number;
          y: number;
        };
        ComputedFields: never;
        Insert: {
          arrow_x?: number | null;
          arrow_y?: number | null;
          board_id: string;
          moves?: Json;
          player_id?: string | null;
          position: string;
          role?: string | null;
          slot: number;
          sub_player_ids?: string[];
          x: number;
          y: number;
        };
        Update: {
          arrow_x?: number | null;
          arrow_y?: number | null;
          board_id?: string;
          moves?: Json;
          player_id?: string | null;
          position?: string;
          role?: string | null;
          slot?: number;
          sub_player_ids?: string[];
          x?: number;
          y?: number;
        };
        Relationships: [
          {
            foreignKeyName: "tactic_board_spots_board_id_fkey";
            columns: ["board_id"];
            isOneToOne: false;
            referencedRelation: "tactic_boards";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tactic_board_spots_player_id_fkey";
            columns: ["player_id"];
            isOneToOne: false;
            referencedRelation: "players";
            referencedColumns: ["id"];
          },
        ];
      };
      match_rsvp: {
        Row: {
          answer: string;
          answered_by: string | null;
          match_id: string;
          note: string | null;
          player_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          answer: string;
          answered_by?: string | null;
          match_id: string;
          note?: string | null;
          player_id: string;
          updated_at?: string;
        };
        Update: {
          answer?: string;
          answered_by?: string | null;
          match_id?: string;
          note?: string | null;
          player_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "match_rsvp_match_id_fkey";
            columns: ["match_id"];
            isOneToOne: false;
            referencedRelation: "matches";
            referencedColumns: ["id"];
          },
        ];
      };
      matches: {
        Row: {
          created_by: string | null;
          updated_by: string | null;
          created_at: string;
          id: string;
          kickoff_time: string | null;
          match_type: string;
          media_url: string | null;
          mvp_player_id: string | null;
          opponent: string;
          our_score: number | null;
          played_on: string;
          progress: number;
          season_id: string;
          status: string;
          their_score: number | null;
          updated_at: string;
          venue: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_by?: string | null;
          updated_by?: string | null;
          created_at?: string;
          id?: string;
          kickoff_time?: string | null;
          match_type?: string;
          media_url?: string | null;
          mvp_player_id?: string | null;
          opponent: string;
          our_score?: number | null;
          played_on: string;
          progress?: number;
          season_id: string;
          status?: string;
          their_score?: number | null;
          updated_at?: string;
          venue?: string | null;
        };
        Update: {
          created_by?: string | null;
          updated_by?: string | null;
          created_at?: string;
          id?: string;
          kickoff_time?: string | null;
          match_type?: string;
          media_url?: string | null;
          mvp_player_id?: string | null;
          opponent?: string;
          our_score?: number | null;
          played_on?: string;
          progress?: number;
          season_id?: string;
          status?: string;
          their_score?: number | null;
          updated_at?: string;
          venue?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "matches_mvp_player_id_fkey";
            columns: ["mvp_player_id"];
            isOneToOne: false;
            referencedRelation: "players";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "matches_season_id_fkey";
            columns: ["season_id"];
            isOneToOne: false;
            referencedRelation: "seasons";
            referencedColumns: ["id"];
          },
        ];
      };
      members: {
        Row: {
          approved_at: string | null;
          approved_by: string | null;
          can_record: boolean;
          display_name: string;
          email: string | null;
          player_id: string | null;
          requested_at: string;
          status: string;
          user_id: string;
          wants: string;
        };
        ComputedFields: never;
        Insert: {
          approved_at?: string | null;
          approved_by?: string | null;
          can_record?: boolean;
          display_name: string;
          email?: string | null;
          player_id?: string | null;
          requested_at?: string;
          status?: string;
          user_id: string;
          wants?: string;
        };
        Update: {
          approved_at?: string | null;
          approved_by?: string | null;
          can_record?: boolean;
          display_name?: string;
          email?: string | null;
          player_id?: string | null;
          requested_at?: string;
          status?: string;
          user_id?: string;
          wants?: string;
        };
        Relationships: [];
      };
      player_notes: {
        Row: {
          body: string;
          created_at: string;
          id: string;
          kind: string;
          match_id: string;
          player_id: string;
          sort_order: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          body: string;
          created_at?: string;
          id?: string;
          kind: string;
          match_id: string;
          player_id: string;
          sort_order?: number;
          updated_at?: string;
        };
        Update: {
          body?: string;
          created_at?: string;
          id?: string;
          kind?: string;
          match_id?: string;
          player_id?: string;
          sort_order?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      players: {
        Row: {
          coach_note: string | null;
          created_at: string;
          id: string;
          is_active: boolean;
          jersey_number: number | null;
          joined_on: string | null;
          main_position: string | null;
          membership: string;
          name: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          coach_note?: string | null;
          created_at?: string;
          id?: string;
          is_active?: boolean;
          jersey_number?: number | null;
          joined_on?: string | null;
          main_position?: string | null;
          membership?: string;
          name: string;
          updated_at?: string;
        };
        Update: {
          coach_note?: string | null;
          created_at?: string;
          id?: string;
          is_active?: boolean;
          jersey_number?: number | null;
          joined_on?: string | null;
          main_position?: string | null;
          membership?: string;
          name?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      resources: {
        Row: {
          audience: string;
          created_at: string;
          created_by: string | null;
          id: string;
          is_archived: boolean;
          note: string | null;
          player_id: string | null;
          position: string | null;
          title: string;
          updated_at: string;
          url: string;
        };
        ComputedFields: never;
        Insert: {
          audience?: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          is_archived?: boolean;
          note?: string | null;
          player_id?: string | null;
          position?: string | null;
          title: string;
          updated_at?: string;
          url: string;
        };
        Update: {
          audience?: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          is_archived?: boolean;
          note?: string | null;
          player_id?: string | null;
          position?: string | null;
          title?: string;
          updated_at?: string;
          url?: string;
        };
        Relationships: [];
      };
      resource_views: {
        Row: {
          player_id: string;
          resource_id: string;
          seen_at: string;
        };
        ComputedFields: never;
        Insert: {
          player_id: string;
          resource_id: string;
          seen_at?: string;
        };
        Update: {
          player_id?: string;
          resource_id?: string;
          seen_at?: string;
        };
        Relationships: [];
      };
      seasons: {
        Row: {
          created_at: string;
          ends_on: string;
          id: string;
          name: string;
          starts_on: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          ends_on: string;
          id?: string;
          name: string;
          starts_on: string;
        };
        Update: {
          created_at?: string;
          ends_on?: string;
          id?: string;
          name?: string;
          starts_on?: string;
        };
        Relationships: [];
      };
      set_plays: {
        Row: {
          board: Json;
          created_at: string;
          id: string;
          side: string;
          situation: string;
          sort_order: number;
          steps: string[];
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          board?: Json;
          created_at?: string;
          id?: string;
          side: string;
          situation: string;
          sort_order?: number;
          steps: string[];
          title: string;
          updated_at?: string;
        };
        Update: {
          board?: Json;
          created_at?: string;
          id?: string;
          side?: string;
          situation?: string;
          sort_order?: number;
          steps?: string[];
          title?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      team_settings: {
        Row: {
          id: boolean;
          players: number | null;
          style: string | null;
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          id?: boolean;
          players?: number | null;
          style?: string | null;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          id?: boolean;
          players?: number | null;
          style?: string | null;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [];
      };
      share_links: {
        Row: {
          created_at: string;
          id: string;
          label: string | null;
          revoked_at: string | null;
          token: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          label?: string | null;
          revoked_at?: string | null;
          token?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          label?: string | null;
          revoked_at?: string | null;
          token?: string;
        };
        Relationships: [];
      };
      training_logs: {
        Row: {
          body: string | null;
          created_at: string;
          focus_match_id: string | null;
          focus_orders: number[];
          id: string;
          minutes: number | null;
          player_id: string;
          trained_on: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          body?: string | null;
          created_at?: string;
          focus_match_id?: string | null;
          focus_orders?: number[];
          id?: string;
          minutes?: number | null;
          player_id: string;
          trained_on?: string;
          updated_at?: string;
        };
        Update: {
          body?: string | null;
          created_at?: string;
          focus_match_id?: string | null;
          focus_orders?: number[];
          id?: string;
          minutes?: number | null;
          player_id?: string;
          trained_on?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      lineup_goal_diff: {
        Row: {
          events: number | null;
          goal_diff: number | null;
          goals_against: number | null;
          goals_for: number | null;
          player_ids: string[] | null;
          season_id: string;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "matches_season_id_fkey";
            columns: ["season_id"];
            isOneToOne: false;
            referencedRelation: "seasons";
            referencedColumns: ["id"];
          },
        ];
      };
      match_summary: {
        Row: {
          concedes_logged: number | null;
          events_missing: number | null;
          goals_logged: number | null;
          guests_played: number | null;
          match_id: string;
          opponent: string;
          our_score: number | null;
          played_on: string;
          players_played: number | null;
          result: string | null;
          season_id: string;
          status: string;
          their_score: number | null;
        };
        ComputedFields: never;
        Insert: {
          concedes_logged?: never;
          events_missing?: never;
          goals_logged?: never;
          guests_played?: never;
          match_id?: string | null;
          opponent?: string | null;
          our_score?: number | null;
          played_on?: string | null;
          players_played?: never;
          result?: never;
          season_id?: string | null;
          status?: string | null;
          their_score?: number | null;
        };
        Update: {
          concedes_logged?: never;
          events_missing?: never;
          goals_logged?: never;
          guests_played?: never;
          match_id?: string | null;
          opponent?: string | null;
          our_score?: number | null;
          played_on?: string | null;
          players_played?: never;
          result?: never;
          season_id?: string | null;
          status?: string | null;
          their_score?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "matches_season_id_fkey";
            columns: ["season_id"];
            isOneToOne: false;
            referencedRelation: "seasons";
            referencedColumns: ["id"];
          },
        ];
      };
      pair_goal_diff: {
        Row: {
          events: number | null;
          goal_diff: number | null;
          goals_against: number | null;
          goals_for: number | null;
          player_a: string;
          player_b: string;
          season_id: string;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "matches_season_id_fkey";
            columns: ["season_id"];
            isOneToOne: false;
            referencedRelation: "seasons";
            referencedColumns: ["id"];
          },
        ];
      };
      player_match_log: {
        Row: {
          assists: number | null;
          conceded_as_gk: number | null;
          goals: number | null;
          match_id: string;
          membership: string;
          on_court_against: number | null;
          on_court_for: number | null;
          opponent: string;
          played_on: string;
          player_id: string;
          season_id: string;
          status: string;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "matches_season_id_fkey";
            columns: ["season_id"];
            isOneToOne: false;
            referencedRelation: "seasons";
            referencedColumns: ["id"];
          },
        ];
      };
      player_on_court_stats: {
        Row: {
          events: number | null;
          name: string;
          on_court_against: number | null;
          on_court_diff: number | null;
          on_court_for: number | null;
          player_id: string;
          season_id: string;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "matches_season_id_fkey";
            columns: ["season_id"];
            isOneToOne: false;
            referencedRelation: "seasons";
            referencedColumns: ["id"];
          },
        ];
      };
      player_season_stats: {
        Row: {
          appearances: number | null;
          assists: number | null;
          attack_points: number | null;
          attendance_rate: number | null;
          attended: number | null;
          goals: number | null;
          membership: string;
          name: string;
          player_id: string;
          regular_matches: number | null;
          season_id: string;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "match_attendance_player_id_fkey";
            columns: ["player_id"];
            isOneToOne: false;
            referencedRelation: "players";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "matches_season_id_fkey";
            columns: ["season_id"];
            isOneToOne: false;
            referencedRelation: "seasons";
            referencedColumns: ["id"];
          },
        ];
      };
      tag_counts: {
        Row: {
          code: string;
          events: number | null;
          kind: string;
          label: string;
          match_id: string;
          played_on: string;
          season_id: string;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "matches_season_id_fkey";
            columns: ["season_id"];
            isOneToOne: false;
            referencedRelation: "seasons";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Functions: {
      get_meets: { Args: Record<PropertyKey, never>; Returns: Json };
      vote_meet: { Args: { p_meet_id: string; p_answer: string; p_player_id?: string }; Returns: undefined };
      set_meet_guests: { Args: { p_meet_id: string; p_guests: number }; Returns: undefined };
      set_meet_result: { Args: { p_meet_id: string; p_result: string | null }; Returns: undefined };
      save_meet_settings: {
        Args: { p_min_match: number; p_min_train: number; p_low_action: string; p_open_days: number; p_series: Json };
        Returns: undefined;
      };
      save_meet_push: { Args: { p_endpoint: string; p_p256dh: string; p_auth: string }; Returns: undefined };
      delete_meet_push: { Args: { p_endpoint: string }; Returns: undefined };
      meet_push_queue: {
        Args: { p_secret: string };
        Returns: {
          endpoint: string;
          p256dh: string;
          auth: string;
          kind: string;
          is_coach: boolean;
          meet_id: string;
          meet_on: string;
          start_time: string;
          venue: string | null;
          result: string | null;
          going: number;
        }[];
      };
      meet_push_gone: { Args: { p_secret: string; p_endpoints: string[] }; Returns: undefined };
      delete_player_with_records: { Args: { p_player_id: string; p_confirm_name: string }; Returns: undefined };
      approve_player_as_new: { Args: { p_user_id: string; p_name: string; p_membership?: string }; Returns: string };
      ensure_season_for: { Args: { p_date: string }; Returns: string };
      is_coach: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_recorder: { Args: Record<PropertyKey, never>; Returns: boolean };
      my_role: { Args: Record<PropertyKey, never>; Returns: string };
      my_player_id: { Args: Record<PropertyKey, never>; Returns: string };
      my_page: { Args: Record<PropertyKey, never>; Returns: Json };
      my_checkin: { Args: Record<PropertyKey, never>; Returns: Json };
      save_checkin: {
        Args: { p_match_id: string; p_rpe: number; p_minutes: number | null; p_body: string; p_parts: string[] };
        Returns: undefined;
      };
      save_set_plays: { Args: { p_plays: Json }; Returns: undefined };
      set_team_style: { Args: { p_style: string | null }; Returns: undefined };
      set_team_settings: { Args: { p_style: string | null; p_players: number | null }; Returns: undefined };
      today_kst: { Args: Record<PropertyKey, never>; Returns: string };
      my_prep: { Args: Record<PropertyKey, never>; Returns: Json };
      my_next_match: { Args: Record<PropertyKey, never>; Returns: Json };
      save_tactic_boards: { Args: { p_match_id: string; p_boards: Json }; Returns: undefined };
      save_match_plan: {
        Args: { p_match_id: string; p_points: Json; p_scout: Json; p_resources: string[]; p_lineup: Json };
        Returns: undefined;
      };
      my_position: { Args: Record<PropertyKey, never>; Returns: string };
      prep_summary: {
        Args: Record<PropertyKey, never>;
        Returns: {
          player_id: string;
          trainings: number;
          minutes: number;
          focus_set: number;
          focus_practiced: number;
          resources: number;
          resources_seen: number;
          last_trained_on: string | null;
        }[];
      };
      my_match: { Args: { p_match_id: string }; Returns: Json };
      save_my_notes: { Args: { p_match_id: string; p_notes: Json }; Returns: number };
      staff_names: { Args: Record<PropertyKey, never>; Returns: { display_name: string; user_id: string }[] };
      previous_attendance: {
        Args: { p_match_id: string };
        Returns: {
          player_id: string;
          source_match_id: string;
          source_opponent: string;
          source_played_on: string;
          status: string;
        }[];
      };
      save_goal_event: {
        Args: {
          p_assist_id?: string | null;
          p_event_id?: string | null;
          p_goalkeeper_id?: string | null;
          p_is_own_goal?: boolean;
          p_match_id: string;
          p_note?: string | null;
          p_on_court?: string[];
          p_scorer_id?: string | null;
          p_side: string;
          p_tag_ids?: number[];
        };
        Returns: string;
      };
      save_match_review: {
        Args: { p_match_id: string; p_notes: Json; p_mvp_player_id?: string | null };
        Returns: number;
      };
      set_attendance: { Args: { p_match_id: string; p_rows: Json }; Returns: number };
      shared_match: { Args: { p_token: string; p_match_id: string }; Returns: Json };
      shared_overview: { Args: { p_token: string }; Returns: Json };
      shared_player: { Args: { p_token: string; p_player_id: string }; Returns: Json };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "public"
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
