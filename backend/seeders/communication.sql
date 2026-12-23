CREATE TABLE discussion_threads ( 
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(), 
    course_id UUID REFERENCES courses(id), 
    created_by UUID REFERENCES users(id),
    title VARCHAR(200), 
    created_at TIMESTAMPTZ DEFAULT now() 
); 
  
CREATE TABLE discussion_posts ( 
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(), 
    thread_id UUID REFERENCES discussion_threads(id) ON DELETE CASCADE, 
    user_id UUID REFERENCES users(id), 
    content TEXT, 
    is_flagged BOOLEAN DEFAULT FALSE, 
    created_at TIMESTAMPTZ DEFAULT now() 
); 
  
CREATE TABLE announcements ( 
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(), 
    course_id UUID REFERENCES courses(id), 
    posted_by UUID REFERENCES users(id), 
    content TEXT, 
    created_at TIMESTAMPTZ DEFAULT now() 
); 
  
CREATE TABLE notifications ( 
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(), 
    user_id UUID REFERENCES users(id), 
    title VARCHAR(150), 
    body TEXT, 
    is_read BOOLEAN DEFAULT FALSE, 
    created_at TIMESTAMPTZ DEFAULT now() 
); 