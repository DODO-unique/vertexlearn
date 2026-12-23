CREATE TABLE study_plans ( 
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(), 
    user_id UUID REFERENCES users(id), 
    course_id UUID REFERENCES courses(id), 
    plan_json JSONB, 
    generated_at TIMESTAMPTZ DEFAULT now() 
); 
  
CREATE TABLE flashcards ( 
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(), 
    module_id UUID REFERENCES modules(id), 
    question TEXT, 
    answer TEXT 
); 
  
CREATE TABLE recommendations ( 
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(), 
    user_id UUID REFERENCES users(id), 
    recommended_course_id UUID REFERENCES courses(id), 
    reason TEXT, 
    score NUMERIC(5,2), 
    created_at TIMESTAMPTZ DEFAULT now() 
); 