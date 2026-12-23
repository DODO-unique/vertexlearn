CREATE TABLE courses ( 
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(), 
    instructor_id UUID REFERENCES users(id), 
    title VARCHAR(200) NOT NULL, 
    description TEXT, 
    category VARCHAR(80), 
    difficulty VARCHAR(20), -- beginner/intermediate/advanced 
    thumbnail_url TEXT, 
    price NUMERIC(10,2) DEFAULT 0, 
    status VARCHAR(20) DEFAULT 'pending', -- pending/approved/rejected/archived 
    created_at TIMESTAMPTZ DEFAULT now() 
); 
  
CREATE TABLE modules ( 
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(), 
    course_id UUID REFERENCES courses(id) ON DELETE CASCADE, 
    title VARCHAR(200) NOT NULL, 
    order_index INT NOT NULL 
); 
  
CREATE TABLE lectures ( 
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(), 
    module_id UUID REFERENCES modules(id) ON DELETE CASCADE, 
    title VARCHAR(200) NOT NULL, 
    video_url TEXT, 
    transcript TEXT, 
    duration_seconds INT, 
    order_index INT NOT NULL, 
    resource_urls TEXT[] -- PDFs, slides 
); 