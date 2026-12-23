 -- ADMIN / GOVERNANCE ---------------------------------------------------------------- 
CREATE TABLE course_approvals ( 
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(), 
    course_id UUID REFERENCES courses(id), 
    reviewed_by UUID REFERENCES users(id), 
    decision VARCHAR(20), -- approved/rejected 
    comment TEXT, 
    reviewed_at TIMESTAMPTZ DEFAULT now() 
); 
  
CREATE TABLE payments ( 
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(), 
    user_id UUID REFERENCES users(id), 
    course_id UUID REFERENCES courses(id), 
    amount NUMERIC(10,2), 
    status VARCHAR(20), -- success/failed/refunded 
    created_at TIMESTAMPTZ DEFAULT now() 
); 
  
CREATE TABLE audit_logs ( 
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(), 
    actor_id UUID REFERENCES users(id), 
    action VARCHAR(100), 
    entity VARCHAR(50), 
    entity_id UUID, 
    metadata JSONB, 
    created_at TIMESTAMPTZ DEFAULT now() 
); 