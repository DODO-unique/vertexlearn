create table instructor_requests (
  id UUID primary key default gen_random_uuid (),
  user_id UUID not null references users (id) on delete CASCADE,
  reason TEXT not null,
  status VARCHAR(20) not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reviewed_by UUID references users (id) on delete set null,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ not null default NOW()
);

create unique INDEX unique_pending_instructor_request on instructor_requests (user_id)
where
  status = 'pending';