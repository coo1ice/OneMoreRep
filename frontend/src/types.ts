export type User = { id: number; username: string; display_name: string; role: 'user' | 'admin' };
export type RoutineDay = { day: number; title: string; focus: string; exercises: string[]; is_rest: boolean };
export type AdminAccount = User & { created_at: string; total_exp:number; weekly_exp:number; monthly_exp:number; current_streak:number; longest_streak:number; workout_count: number; progress_count: number; post_count: number };
export type LeaderboardChanges = {amount:number;weekly_amount:number;monthly_amount:number;current_streak_delta:number;longest_streak_delta:number;workout_delta:number};
export type AdminReport = {
  user: AdminAccount;
  rest_days:number[];
  exp_adjustments:Array<LeaderboardChanges & {reason:string;admin_username:string;created_at:string}>;
  streak_freezes:number;
  inventory_adjustments:Array<{previous_quantity:number;quantity:number;reason:string;admin_username:string;created_at:string}>;
  workouts: Array<{ id:number; workout_type:string; workout_date:string; start_time:string; duration:number; notes:string; exp_amount:number|null; sport_name:string|null; walking:{distance:number;steps:number;calories:number;avg_speed:number}|null; cycling:{distance:number;calories:number;avg_speed:number}|null; exercises:Array<{exercise_name:string;weight:number;reps:number;sets:number}>; image_url:string|null }>;
  progress_reports: Array<{ id:number; report_date:string; notes:string; image_url:string|null }>;
  posts: Array<{ id:number; caption:string; created_at:string; workout_id:number|null; achievement_name:string|null; image_url:string|null; likes_count:number; comments_count:number }>;
  comments: Array<{ id:number; post_id:number; commenter:string; body:string; created_at:string }>;
  likes: Array<{ post_id:number; liker:string; created_at:string }>;
};
export type Dashboard = {
  name: string; streak: { current_streak: number; longest_streak: number } | null;
  streak_freezes: number;
  streak_freeze_active: boolean;
  rest_days:number[];
  rest_days_change_available:boolean;
  today_is_rest_day:boolean;
  weekly_exp:number;
  exam_week:Pick<ExamWeek,'id'|'label'|'start_date'|'end_date'>|null;
  today: number; total: number; monthly_exp:number; morning: number; morning_duration: number;
  evening: number; evening_duration: number; rank: number | null;
};
export type ExamWeek = {id:number;label:string;start_date:string;end_date:string;admin_username:string;created_at:string};
export type Workout = {
  id: number; workout_date: string; workout_type: "Strength" | "Walking" | "Cycling" | "Sports";
  duration: number; start_time: string; exp_amount: number | null; has_image: boolean;
};
export type ExpRecord = {
  activity_date: string; activity_period: "morning" | "evening" | "admin_adjustment";
  workout_type: string; duration: number | null; exp_amount: number;
  source:"workout"|"admin_adjustment"; reason:string|null; admin_username:string|null;
};
export type FeedPost = {
  id: number; user_id: number; display_name: string; workout_id: number | null;
  achievement_id: number | null; achievement_name: string | null;
  caption: string; created_at: string; workout_type: string | null;
  workout_date: string | null; duration: number | null; exp_amount: number | null;
  image_url: string | null; likes_count: number; liked_by_me: boolean; comments_count: number;
};
export type FeedComment = { id: number; user_id: number; display_name: string; body: string; created_at: string };
export type ProgressReport = {
  id: number; report_date: string; notes: string; image_url: string | null;
  created_at: string; updated_at: string;
};
export type Friend = { username: string; display_name: string };
export type FriendRequest = Friend & { id: number };
export type FriendList = { incoming: FriendRequest[]; outgoing: Friend[]; friends: Friend[] };
export type FriendGroup = { id:number; name:string; owner_id:number; is_owner:boolean; members:Array<{id:number;username?:string;display_name?:string;is_me?:boolean}> };
export type Statistics = {
  total_exp: number; total_workouts: number; total_friends:number; active_days:number; strength_workouts: number;
  walking_sessions: number; cycling_sessions: number; sports_sessions: number; total_reps: number; total_sets: number;
  total_weight: number; total_distance: number; cycling_distance: number;
  total_steps: number; longest_streak: number; current_streak: number;
};
export type LeaderboardRow = {
  id: number; display_name: string; rank: number; total_exp: number; weekly_exp: number;
  monthly_exp: number; current_streak: number; longest_streak: number; total_workouts: number;
};
export type Achievement = { id: number; badge_name: string; earned_at: string };
export type WorkoutDetail = {
  workout_type: "Strength" | "Walking" | "Cycling" | "Sports";
  details: Array<Record<string, string | number>>;
};
