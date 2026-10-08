from datetime import time, timedelta
import config
from onemorerep.services.schedule_service import is_rest_day

def _time(value):
    return time.fromisoformat(value) if isinstance(value, str) else value

def activity_period(start_time):
    value = _time(start_time)
    if _time(config.MORNING_START) <= value <= _time(config.MORNING_END): return "morning"
    if _time(config.EVENING_START) <= value <= _time(config.EVENING_END): return "evening"
    return None

def _period_award(duration, start_time):
    seconds = duration.total_seconds() if isinstance(duration, timedelta) else float(duration)
    period=activity_period(start_time)
    if not period or seconds<=1800: return period,0
    return period,30 if period=="morning" else 20

def qualifies_for_period(duration, start_time):
    return _period_award(duration,start_time)[1]>0

def calculate_exp(duration, start_time):
    return _period_award(duration,start_time)[1]

def get_daily_exp(records):
    return min(50, sum(int(r["exp_amount"] if isinstance(r, dict) else r) for r in records))

def award_exp(conn, user_id, workout_id, workout_date, start_time, duration):
    if is_rest_day(conn, user_id, workout_date): return 0
    period,amount=_period_award(duration,start_time)
    if not amount: return 0
    # Serialize point awards for one account so simultaneous sessions cannot pass the weekly cap.
    conn.execute("SELECT id FROM users WHERE id=%s FOR UPDATE",(user_id,))
    week_start=workout_date-timedelta(days=workout_date.weekday())
    week_end=week_start+timedelta(days=7)
    weekly=conn.execute("""SELECT
        (SELECT coalesce(sum(exp_amount),0) FROM exp_records WHERE user_id=%s AND activity_date>=%s AND activity_date<%s)+
        (SELECT coalesce(sum(amount+weekly_amount),0) FROM exp_adjustments
          WHERE user_id=%s AND created_at::date>=%s AND created_at::date<%s) total""",
        (user_id,week_start,week_end,user_id,week_start,week_end)).fetchone()["total"]
    amount=min(amount,max(0,250-int(weekly)))
    if not amount: return 0
    row = conn.execute("""INSERT INTO exp_records(user_id,workout_id,activity_date,activity_period,exp_amount)
        VALUES (%s,%s,%s,%s,%s) ON CONFLICT (user_id,activity_date,activity_period) DO NOTHING RETURNING id""",
        (user_id, workout_id, workout_date, period, amount)).fetchone()
    return amount if row else 0
