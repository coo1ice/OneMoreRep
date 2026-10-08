from datetime import timedelta
from onemorerep.services.schedule_service import get_rest_days

STREAK_FREEZE = "Streak Freeze"
MONTHLY_FREEZES = 2


def update_streak(conn, user_id, activity_date=None):
    """Apply each unprocessed missed day once, consuming freezes to preserve streaks."""
    today_row = conn.execute(
        "SELECT current_date today,date_trunc('month',current_date)::date month_start"
    ).fetchone()
    today, month_start = today_row["today"], today_row["month_start"]
    rest_days = set(get_rest_days(conn, user_id))

    conn.execute(
        """INSERT INTO inventory(user_id,item_name,quantity,last_monthly_grant)
           VALUES(%s,%s,%s,%s) ON CONFLICT(user_id,item_name) DO NOTHING""",
        (user_id, STREAK_FREEZE, MONTHLY_FREEZES, month_start),
    )
    inventory = conn.execute(
        "SELECT quantity,last_monthly_grant FROM inventory WHERE user_id=%s AND item_name=%s FOR UPDATE",
        (user_id, STREAK_FREEZE),
    ).fetchone()
    granted = inventory["last_monthly_grant"]
    months_elapsed = (month_start.year - granted.year) * 12 + month_start.month - granted.month
    freezes = inventory["quantity"] + max(0, months_elapsed) * MONTHLY_FREEZES
    if months_elapsed > 0:
        conn.execute(
            "UPDATE inventory SET quantity=%s,last_monthly_grant=%s WHERE user_id=%s AND item_name=%s",
            (freezes, month_start, user_id, STREAK_FREEZE),
        )

    streak = conn.execute(
        "SELECT current_streak,longest_streak,last_workout_date,last_evaluated_date,last_freeze_date "
        "FROM streaks WHERE user_id=%s FOR UPDATE",
        (user_id,),
    ).fetchone()
    if streak is None:
        cursor = today - timedelta(days=1)
        current = longest = 0
        last_workout = None
        last_freeze = None
    else:
        cursor = streak["last_evaluated_date"] or today - timedelta(days=1)
        current = streak["current_streak"]
        longest = streak["longest_streak"]
        last_workout = streak["last_workout_date"]
        last_freeze = streak.get("last_freeze_date")

    # Evaluate today only when an eligible session exists; otherwise today is not missed yet.
    has_today_activity = activity_date == today or conn.execute(
        "SELECT 1 FROM workouts WHERE user_id=%s AND workout_date=current_date AND streak_eligible=TRUE LIMIT 1",
        (user_id,),
    ).fetchone() is not None
    target = today if has_today_activity else today - timedelta(days=1)
    exam_ranges = conn.execute(
        "SELECT start_date,end_date FROM exam_weeks WHERE start_date<=%s AND end_date>=%s",
        (target, cursor + timedelta(days=1)),
    ).fetchall()
    workout_days = {
        row["activity_date"]
        for row in conn.execute(
            """SELECT DISTINCT workout_date activity_date FROM workouts
               WHERE user_id=%s AND streak_eligible=TRUE AND workout_date>%s AND workout_date<=%s""",
            (user_id, cursor, target),
        ).fetchall()
    }

    while cursor < target:
        cursor += timedelta(days=1)
        weekday = (cursor.weekday() + 1) % 7
        if weekday in rest_days or any(item["start_date"] <= cursor <= item["end_date"] for item in exam_ranges):
            continue
        if cursor in workout_days:
            current += 1
            longest = max(longest, current)
            last_workout = cursor
        elif current > 0:
            if freezes:
                freezes -= 1
                last_freeze = cursor
            else:
                current = 0

    conn.execute(
        "UPDATE inventory SET quantity=%s WHERE user_id=%s AND item_name=%s",
        (freezes, user_id, STREAK_FREEZE),
    )
    conn.execute(
        """INSERT INTO streaks(user_id,current_streak,longest_streak,last_workout_date,last_evaluated_date,last_freeze_date)
           VALUES(%s,%s,%s,%s,%s,%s)
           ON CONFLICT(user_id) DO UPDATE SET current_streak=EXCLUDED.current_streak,
             longest_streak=EXCLUDED.longest_streak,last_workout_date=EXCLUDED.last_workout_date,
             last_evaluated_date=EXCLUDED.last_evaluated_date,last_freeze_date=EXCLUDED.last_freeze_date""",
        (user_id, current, longest, last_workout, cursor, last_freeze),
    )
    return current


def available_streak_freezes(conn, user_id):
    update_streak(conn, user_id)
    row = conn.execute(
        "SELECT quantity FROM inventory WHERE user_id=%s AND item_name=%s",
        (user_id, STREAK_FREEZE),
    ).fetchone()
    return row["quantity"]
