CREATE TABLE users ( 
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(), 
    full_name VARCHAR(150) NOT NULL, 
    email VARCHAR(180) UNIQUE NOT NULL, 
    password_hash VARCHAR(255) NOT NULL, 
    avatar_url TEXT, 
    is_active BOOLEAN DEFAULT TRUE, 
    created_at TIMESTAMPTZ DEFAULT now(), 
    updated_at TIMESTAMPTZ DEFAULT now() 
); 
  
CREATE TABLE roles ( 
    id SERIAL PRIMARY KEY, 
    name VARCHAR(30) UNIQUE NOT NULL -- student, instructor, admin 
); 
  
CREATE TABLE user_roles ( 
    user_id UUID REFERENCES users(id) ON DELETE CASCADE, 
    role_id INT REFERENCES roles(id) ON DELETE CASCADE, 
    PRIMARY KEY (user_id, role_id) 
);

CREATE TABLE instructor_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    reason TEXT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'approved', 'rejected')),
    reviewed_by UUID REFERENCES users(id),
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (
        (status = 'pending' AND reviewed_by IS NULL AND reviewed_at IS NULL)
        OR
        (status IN ('approved', 'rejected') AND reviewed_by IS NOT NULL AND reviewed_at IS NOT NULL)
    )
);

CREATE INDEX idx_instructor_requests_status ON instructor_requests(status);
CREATE INDEX idx_instructor_requests_user_id ON instructor_requests(user_id);
CREATE UNIQUE INDEX unique_pending_instructor_request
    ON instructor_requests (user_id)
    WHERE status = 'pending';