from datetime import time, timedelta
import config

def _time(value):
    return time.fromisoformat(value) if isinstance(value, str) else value

def activity_period(start_time, duration=None):
    value = _time(start_time)
    if duration is None:
        if _time(config.MORNING_START) <= value <= _time(config.MORNING_END): return "morning"
        if _time(config.EVENING_START) <= value <= _time(config.EVENING_END): return "evening"
        return None

    start_seconds = value.hour * 3600 + value.minute * 60 + value.second
    duration_seconds = duration.total_seconds() if isinstance(duration, timedelta) else float(duration)
    end_seconds = start_seconds + duration_seconds
    windows = (
        ("morning", _time(config.MORNING_START), _time(config.MORNING_END)),
        ("evening", _time(config.EVENING_START), _time(config.EVENING_END)),
    )
    overlaps = []
    for period, window_start, window_end in windows:
        window_start_seconds = window_start.hour * 3600 + window_start.minute * 60 + window_start.second
        window_end_seconds = window_end.hour * 3600 + window_end.minute * 60 + window_end.second
        overlap = min(end_seconds, window_end_seconds) - max(start_seconds, window_start_seconds)
        if overlap > 0:
            overlaps.append((overlap, period))
    if overlaps:
        return max(overlaps)[1]
    return None

def _period_award(duration, start_time):
    seconds = duration.total_seconds() if isinstance(duration, timedelta) else float(duration)
    period=activity_period(start_time, seconds)
    if not period or seconds<1800: return period,0
    return period,30 if period=="morning" else 20

def qualifies_for_period(duration, start_time):
    return _period_award(duration,start_time)[1]>0

def calculate_exp(duration, start_time):
    return _period_award(duration,start_time)[1]

def get_daily_exp(records):
    return min(50, sum(int(r["exp_amount"] if isinstance(r, dict) else r) for r in records))

def award_exp(conn, user_id, workout_id, workout_date, start_time, duration):
    period,amount=_period_award(duration,start_time)
    if not amount: return 0
    conn.execute("SELECT id FROM users WHERE id=%s FOR UPDATE",(user_id,))
    week_start=workout_date-timedelta(days=workout_date.weekday())
    week_end=week_start+timedelta(days=7)
    month_start=workout_date.replace(day=1)
    month_end=(month_start.replace(day=28)+timedelta(days=4)).replace(day=1)
    period_start=max(week_start,month_start)
    period_end=min(week_end,month_end)
    weekly=conn.execute("""SELECT
        (SELECT coalesce(sum(exp_amount),0) FROM exp_records WHERE user_id=%s AND activity_date>=%s AND activity_date<%s)+
        (SELECT coalesce(sum(amount+weekly_amount),0) FROM exp_adjustments
          WHERE user_id=%s AND created_at::date>=%s AND created_at::date<%s) total""",
        (user_id,period_start,period_end,user_id,period_start,period_end)).fetchone()["total"]
    amount=min(amount,max(0,250-int(weekly)))
    if not amount: return 0
    row = conn.execute("""INSERT INTO exp_records(user_id,workout_id,activity_date,activity_period,exp_amount)
        VALUES (%s,%s,%s,%s,%s) ON CONFLICT (user_id,activity_date,activity_period) DO NOTHING RETURNING id""",
        (user_id, workout_id, workout_date, period, amount)).fetchone()
    return amount if row else 0
