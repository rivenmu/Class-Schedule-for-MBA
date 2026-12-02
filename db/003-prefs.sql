-- user_prefs: 登录后的跨设备偏好（目前只有「所在班级」），整份 JSON 覆盖。
-- 与 study_progress 的区别：键用 Logto sub（不是 username），不含业务进度。
CREATE TABLE IF NOT EXISTS user_prefs (
  user_sub TEXT PRIMARY KEY,          -- Logto ID Token 的 sub
  data JSONB NOT NULL,                -- {classId:"feiji", ...} 前端自己解释
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
