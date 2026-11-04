from contextlib import nullcontext
from onemorerep.database import connect
from onemorerep.services.exp_service import activity_period
from onemorerep.services.streak_service import available_streak_freezes, update_streak
from onemorerep.services.schedule_service import get_rest_days

def dashboard(user_id, conn=None):
    with (connect() if conn is None else nullcontext(conn)) as c:
        today_date=c.execute("SELECT (now() AT TIME ZONE 'Asia/Kolkata')::date today").fetchone()["today"]
        freezes=available_streak_freezes(c,user_id)
        freeze_row=c.execute(
            "SELECT coalesce(last_freeze_date=%s-1,FALSE) used FROM streaks WHERE user_id=%s",
            (today_date,user_id),
        ).fetchone()
        user=c.execute("SELECT display_name FROM users WHERE id=%s",(user_id,)).fetchone()
        preferences=c.execute("SELECT rest_days,rest_days_changed FROM user_preferences WHERE user_id=%s",(user_id,)).fetchone()
        rest_days=sorted(preferences["rest_days"]) if preferences else get_rest_days(c,user_id)
        today_weekday=(today_date.weekday()+1)%7
        today_is_rest_day=today_weekday in rest_days
        weekly=c.execute("""SELECT greatest(0,least(250,
            (SELECT coalesce(sum(exp_amount),0) FROM exp_records WHERE user_id=%s
              AND activity_date>=date_trunc('week',current_date)::date AND activity_date<date_trunc('week',current_date)::date+7
              AND date_trunc('month',activity_date)=date_trunc('month',current_date))
            +(SELECT coalesce(sum(amount+weekly_amount),0) FROM exp_adjustments WHERE user_id=%s
              AND created_at::date>=date_trunc('week',current_date)::date
              AND date_trunc('week',created_at::date)=date_trunc('week',current_date)
              AND date_trunc('month',created_at)=date_trunc('month',current_timestamp)))) total""",(user_id,user_id)).fetchone()
        exam_week=c.execute("""SELECT id,label,start_date,end_date FROM exam_weeks
            WHERE end_date>=(now() AT TIME ZONE 'Asia/Kolkata')::date ORDER BY start_date,id LIMIT 1""").fetchone()
        streak=c.execute("""SELECT coalesce(s.current_streak,0)+
            coalesce(x.current_streak_delta,0) current_streak,
            coalesce(s.longest_streak,0)+coalesce(x.longest_streak_delta,0) longest_streak,s.last_workout_date
            FROM (SELECT %s::bigint user_id) u LEFT JOIN streaks s ON s.user_id=u.user_id
            LEFT JOIN (SELECT user_id,sum(current_streak_delta) current_streak_delta,
                sum(longest_streak_delta) longest_streak_delta FROM exp_adjustments WHERE user_id=%s GROUP BY user_id) x
                ON x.user_id=u.user_id""",(user_id,user_id)).fetchone()
        today=c.execute("SELECT coalesce(sum(exp_amount),0) exp FROM exp_records WHERE user_id=%s AND activity_date=%s",(user_id,today_date)).fetchone()
        total=c.execute("""SELECT coalesce((SELECT sum(exp_amount) FROM exp_records WHERE user_id=%s),0) +
            coalesce((SELECT sum(amount) FROM exp_adjustments WHERE user_id=%s),0) exp,
            coalesce((SELECT sum(exp_amount) FROM exp_records WHERE user_id=%s
              AND date_trunc('month',activity_date)=date_trunc('month',current_date)),0) +
            coalesce((SELECT sum(amount+monthly_amount) FROM exp_adjustments WHERE user_id=%s
              AND date_trunc('month',created_at)=date_trunc('month',current_timestamp)),0) monthly_exp""",
            (user_id,user_id,user_id,user_id)).fetchone()
        periods=c.execute("""SELECT e.activity_period,e.exp_amount,w.duration FROM exp_records e
            JOIN workouts w ON w.id=e.workout_id WHERE e.user_id=%s AND e.activity_date=%s""",(user_id,today_date)).fetchall()
        today_workouts=c.execute("""SELECT start_time,duration FROM workouts
            WHERE user_id=%s AND workout_date=%s ORDER BY start_time DESC,id DESC""",(user_id,today_date)).fetchall()
        ranks=c.execute("""WITH circle AS (
            SELECT %s::bigint user_id UNION
            SELECT CASE WHEN user1_id=%s THEN user2_id ELSE user1_id END
            FROM friendships WHERE status='accepted' AND (user1_id=%s OR user2_id=%s)
          ), totals AS (SELECT c.user_id,
            coalesce((SELECT sum(e.exp_amount) FROM exp_records e WHERE e.user_id=c.user_id
              AND date_trunc('month',e.activity_date)=date_trunc('month',current_date)),0) +
            coalesce((SELECT sum(x.amount+x.monthly_amount) FROM exp_adjustments x WHERE x.user_id=c.user_id
              AND date_trunc('month',x.created_at)=date_trunc('month',current_timestamp)),0) monthly_exp
            FROM circle c)
          SELECT user_id,rank() OVER(ORDER BY monthly_exp DESC) rank FROM totals""",
          (user_id,user_id,user_id,user_id)).fetchall()
    by={"morning":{"exp":0,"duration":0},"evening":{"exp":0,"duration":0}}
    for workout in today_workouts:
        period=activity_period(workout["start_time"],workout["duration"])
        if period and by[period]["duration"]==0:
            by[period]["duration"]=workout["duration"]
    for period in periods:
        by[period["activity_period"]]={"exp":period["exp_amount"],"duration":period["duration"]}
    rank=next((r["rank"] for r in ranks if r["user_id"]==user_id),None)
    return {"name":user["display_name"],"streak":streak,"streak_freezes":freezes,
        "streak_freeze_active":bool(freeze_row and freeze_row["used"] and not today_workouts),
        "rest_days":rest_days,"rest_days_change_available":not bool(preferences and preferences["rest_days_changed"]),
        "today_is_rest_day":today_is_rest_day,
        "weekly_exp":int(weekly["total"]),"exam_week":exam_week,
        "today":today["exp"],"total":total["exp"],"monthly_exp":total["monthly_exp"],
        "morning":by["morning"]["exp"],"morning_duration":by["morning"]["duration"],
        "evening":by["evening"]["exp"],"evening_duration":by["evening"]["duration"],"rank":rank}

def history(user_id,exp_only=False,conn=None,limit=None):
    with (connect() if conn is None else nullcontext(conn)) as c:
        if exp_only:
            return c.execute("""SELECT activity_date,activity_period,workout_type,duration,exp_amount,
                source,reason,admin_username FROM (
              SELECT e.activity_date,e.activity_period,w.workout_type,w.duration,e.exp_amount,
                'workout'::text source,NULL::text reason,NULL::text admin_username,e.earned_at created_at
              FROM exp_records e JOIN workouts w ON w.id=e.workout_id WHERE e.user_id=%s
              UNION ALL
              SELECT x.created_at::date,'admin_adjustment'::text,'EXP adjustment'::text,
                NULL::integer,x.amount,'admin_adjustment'::text,x.reason,x.admin_username,x.created_at
              FROM exp_adjustments x WHERE x.user_id=%s AND x.amount<>0
            ) records ORDER BY created_at DESC""",(user_id,user_id)).fetchall()
        query="""SELECT w.id,w.workout_date,w.workout_type,w.duration,w.start_time,e.exp_amount,
            EXISTS(SELECT 1 FROM workout_images i WHERE i.workout_id=w.id) has_image
            FROM workouts w LEFT JOIN exp_records e ON e.workout_id=w.id
            WHERE w.user_id=%s ORDER BY w.workout_date DESC,w.start_time DESC"""
        params=(user_id,)
        if limit is not None:
            query+=" LIMIT %s"
            params+=(max(1,int(limit)),)
        return c.execute(query,params).fetchall()

def statistics(user_id):
    with connect() as c:
        update_streak(c,user_id)
        return c.execute("""SELECT (SELECT coalesce(sum(exp_amount),0) FROM exp_records WHERE user_id=%s) +
        (SELECT coalesce(sum(amount),0) FROM exp_adjustments WHERE user_id=%s) total_exp,
        (SELECT count(*) FROM workouts WHERE user_id=%s) +
        (SELECT coalesce(sum(workout_delta),0) FROM exp_adjustments WHERE user_id=%s) total_workouts,
        (SELECT count(*) FROM friendships WHERE status='accepted' AND (user1_id=%s OR user2_id=%s)) total_friends,
        (SELECT count(DISTINCT workout_date) FROM workouts WHERE user_id=%s) active_days,
        (SELECT count(*) FROM workouts WHERE user_id=%s AND workout_type='Strength') strength_workouts,
        (SELECT count(*) FROM workouts WHERE user_id=%s AND workout_type='Walking') walking_sessions,
        (SELECT count(*) FROM workouts WHERE user_id=%s AND workout_type='Cycling') cycling_sessions,
        (SELECT count(*) FROM workouts WHERE user_id=%s AND workout_type='Sports') sports_sessions,
        coalesce((SELECT sum(reps) FROM exercises e JOIN workouts w ON w.id=e.workout_id WHERE w.user_id=%s),0) total_reps,
        coalesce((SELECT sum(sets) FROM exercises e JOIN workouts w ON w.id=e.workout_id WHERE w.user_id=%s),0) total_sets,
        coalesce((SELECT sum(weight*reps*sets) FROM exercises e JOIN workouts w ON w.id=e.workout_id WHERE w.user_id=%s),0) total_weight,
        coalesce((SELECT sum(distance) FROM walking x JOIN workouts w ON w.id=x.workout_id WHERE w.user_id=%s),0) total_distance,
        coalesce((SELECT sum(distance) FROM cycling x JOIN workouts w ON w.id=x.workout_id WHERE w.user_id=%s),0) cycling_distance,
        coalesce((SELECT sum(steps) FROM walking x JOIN workouts w ON w.id=x.workout_id WHERE w.user_id=%s),0) total_steps,
        coalesce((SELECT longest_streak FROM streaks WHERE user_id=%s),0) +
        (SELECT coalesce(sum(longest_streak_delta),0) FROM exp_adjustments WHERE user_id=%s) longest_streak,
        coalesce((SELECT current_streak FROM streaks WHERE user_id=%s),0) +
        (SELECT coalesce(sum(current_streak_delta),0) FROM exp_adjustments WHERE user_id=%s) current_streak""",
        (user_id,user_id,user_id,user_id,user_id,user_id,user_id,user_id,user_id,user_id,user_id,user_id,user_id,user_id,user_id,user_id,user_id,user_id,user_id,user_id,user_id)).fetchone()
