from onemorerep.database import transaction

DEFAULT_REST_DAYS = [0, 3]  # PostgreSQL day numbers: Sunday and Wednesday.


def get_rest_days(conn, user_id):
    row = conn.execute("SELECT rest_days FROM user_preferences WHERE user_id=%s", (user_id,)).fetchone()
    return sorted(row["rest_days"]) if row else DEFAULT_REST_DAYS.copy()


def is_rest_day(conn, user_id, day):
    # Python weekdays start Monday; PostgreSQL rest-day numbers start Sunday.
    return (day.weekday() + 1) % 7 in get_rest_days(conn, user_id)


def save_rest_days(user_id, days):
    days = sorted(set(int(day) for day in days))
    if len(days) != 2 or any(day < 0 or day > 6 for day in days):
        raise ValueError("Choose exactly two rest days.")
    with transaction() as conn:
        if not conn.execute("SELECT id FROM users WHERE id=%s", (user_id,)).fetchone():
            return None
        saved = conn.execute("""INSERT INTO user_preferences(user_id,rest_days,rest_days_changed)
            VALUES(%s,%s,%s)
            ON CONFLICT(user_id) DO UPDATE SET rest_days=EXCLUDED.rest_days,
              rest_days_changed=(user_preferences.rest_days IS DISTINCT FROM EXCLUDED.rest_days)
            WHERE user_preferences.rest_days_changed=FALSE
            RETURNING rest_days,rest_days_changed""", (user_id, days, days != DEFAULT_REST_DAYS)).fetchone()
        if saved is None:
            raise ValueError("You have already used your one rest-day change.")
    return sorted(saved["rest_days"])


def admin_set_rest_days(user_id, days):
    days = sorted(set(int(day) for day in days))
    if len(days) != 2 or any(day < 0 or day > 6 for day in days):
        raise ValueError("Choose exactly two rest days.")
    with transaction() as conn:
        if not conn.execute("SELECT id FROM users WHERE id=%s", (user_id,)).fetchone():
            return None
        conn.execute("""INSERT INTO user_preferences(user_id,rest_days) VALUES(%s,%s)
            ON CONFLICT(user_id) DO UPDATE SET rest_days=EXCLUDED.rest_days""", (user_id, days))
    return days


def exam_week_list(conn, include_past=False):
    condition = "" if include_past else "WHERE end_date>=current_date"
    return conn.execute(f"""SELECT id,label,start_date,end_date,admin_username,created_at
        FROM exam_weeks {condition} ORDER BY start_date,id""").fetchall()


def add_exam_week(admin_id, admin_username, label, start_date, end_date):
    label = (label or "").strip()
    if not label or len(label) > 80:
        raise ValueError("Enter a label up to 80 characters.")
    if end_date < start_date:
        raise ValueError("The end date must be on or after the start date.")
    with transaction() as conn:
        conflict = conn.execute("""SELECT id FROM exam_weeks
            WHERE start_date<=%s AND end_date>=%s LIMIT 1""", (end_date, start_date)).fetchone()
        if conflict:
            raise ValueError("These dates overlap an existing exam marker.")
        return conn.execute("""INSERT INTO exam_weeks(label,start_date,end_date,created_by,admin_username)
            VALUES(%s,%s,%s,%s,%s) RETURNING id,label,start_date,end_date,admin_username,created_at""",
            (label, start_date, end_date, admin_id, admin_username)).fetchone()


def delete_exam_week(week_id):
    with transaction() as conn:
        return conn.execute("DELETE FROM exam_weeks WHERE id=%s RETURNING id", (week_id,)).fetchone() is not None


def is_exam_date(conn, day):
    return conn.execute("SELECT 1 FROM exam_weeks WHERE start_date<=%s AND end_date>=%s LIMIT 1", (day, day)).fetchone() is not None
