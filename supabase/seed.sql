-- Local development seed. Every demo account's password is: password123
-- (Runs automatically on `npx supabase db reset`.)

do $$
declare
  v_admin   uuid := '00000000-0000-0000-0000-00000000a001';
  v_poster  uuid := '00000000-0000-0000-0000-00000000b001';
  v_club    uuid := '00000000-0000-0000-0000-00000000b002';
  v_student uuid := '00000000-0000-0000-0000-00000000c001';
  v_student2 uuid := '00000000-0000-0000-0000-00000000c002';
  r record;
begin
  for r in
    select * from (values
      (v_admin,   'admin@mahidol.ac.th',             '{"full_name":"ผู้ดูแลระบบ","role":"student"}'),
      (v_poster,  'staff.ict@mahidol.ac.th',          '{"full_name":"อ.สมชาย ใจดี","role":"poster","faculty":"คณะ ICT"}'),
      (v_club,    'volunteer.club@student.mahidol.ac.th', '{"full_name":"ชมรมอาสาพัฒนา","role":"poster","faculty":"องค์การนักศึกษา"}'),
      (v_student, 'nida.s@student.mahidol.ac.th',     '{"full_name":"นิดา สุขใจ","role":"student","faculty":"คณะวิทยาศาสตร์"}'),
      (v_student2,'krit.p@student.mahidol.ac.th',     '{"full_name":"กฤต พงษ์ไทย","role":"student","faculty":"คณะวิศวกรรมศาสตร์"}')
    ) as t(id, email, meta)
  loop
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, email_change, email_change_token_new, recovery_token
    ) values (
      '00000000-0000-0000-0000-000000000000', r.id, 'authenticated', 'authenticated', r.email,
      extensions.crypt('password123', extensions.gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}', r.meta::jsonb, now(), now(),
      '', '', '', ''
    );
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), r.id, r.id::text,
            jsonb_build_object('sub', r.id::text, 'email', r.email, 'email_verified', true),
            'email', now(), now(), now());
  end loop;

  update public.profiles set role = 'admin' where id = v_admin;
  update public.profiles set student_id = '6601234', phone = '081-234-5678',
         bio = 'ชอบงานอาสา เคยเป็นพิธีกรงานรับน้องคณะ' where id = v_student;

  insert into public.jobs (poster_id, organizer, title, description, requirements, category, location_detail,
                           compensation_type, pay_amount, pay_unit, activity_hours, slots, start_at, end_at, apply_deadline, contact, status)
  values
    (v_poster, 'คณะเทคโนโลยีสารสนเทศและการสื่อสาร', 'TA วิชา Data Structures (ITCS211)',
     'ช่วยอาจารย์ตรวจแบบฝึกหัด คุมแล็บสัปดาห์ละ 1 ครั้ง (พฤหัส 13:00-16:00) และตอบคำถามนักศึกษาใน Discord',
     'ผ่านวิชา ITCS211 เกรด B+ ขึ้นไป, เขียน Java ได้', 'ta', 'อาคาร ICT ห้อง IT 105',
     'paid', 150, 'บาท/ชั่วโมง', null, 3, now() + interval '20 days', now() + interval '140 days', now() + interval '14 days',
     'somchai.j@mahidol.ac.th', 'open'),
    (v_club, 'ชมรมอาสาพัฒนา มหาวิทยาลัยมหิดล', 'อาสาสมัครสอนหนังสือน้อง ๆ โรงเรียนบ้านทุ่ง',
     'ค่ายอาสา 3 วัน 2 คืน สอนคณิตศาสตร์และภาษาอังกฤษให้นักเรียนประถม พร้อมช่วยทาสีอาคารเรียน มีรถรับส่งจากศาลายา',
     'ไม่จำเป็นต้องมีประสบการณ์ ขอแค่ใจรัก', 'volunteer', 'โรงเรียนบ้านทุ่ง อ.ไทรโยค จ.กาญจนบุรี (รถออกจากหน้าอาคารศูนย์การเรียนรู้)',
     'activity_hours', null, null, 24, 30, now() + interval '30 days', now() + interval '32 days', now() + interval '21 days',
     'LINE: @mu-volunteer', 'open'),
    (v_poster, 'กองกิจการนักศึกษา', 'พิธีกรงานปฐมนิเทศนักศึกษาใหม่',
     'ดำเนินรายการงานปฐมนิเทศ ณ หอประชุมมหิดลสิทธาคาร ทั้งภาษาไทยและภาษาอังกฤษ มีซ้อมก่อนงาน 2 ครั้ง',
     'พูดภาษาไทยและอังกฤษได้คล่อง มีประสบการณ์เป็นพิธีกรจะพิจารณาเป็นพิเศษ', 'mc', 'หอประชุมมหิดลสิทธาคาร',
     'paid', 1500, 'บาท/งาน', null, 2, now() + interval '25 days', now() + interval '25 days', now() + interval '10 days',
     'student-affairs@mahidol.ac.th', 'open'),
    (v_club, 'องค์การนักศึกษา มหาวิทยาลัยมหิดล', 'Staff งานวิ่งการกุศล Mahidol Salaya Run',
     'ช่วยจุดลงทะเบียน แจกน้ำ และดูแลจุดเช็กอิน เริ่มงานตี 4 มีอาหารเช้าและเสื้อ staff ให้',
     null, 'event_staff', 'ลานหน้าหอประชุมมหิดลสิทธาคาร',
     'activity_hours', null, null, 8, 40, now() + interval '12 days', now() + interval '12 days', now() + interval '7 days',
     'IG: @musalayarun', 'open'),
    (v_poster, 'สถาบันวิจัยประชากรและสังคม', 'ผู้ช่วยวิจัย เก็บแบบสอบถามภาคสนาม',
     'ลงพื้นที่เก็บแบบสอบถามผู้สูงอายุในชุมชนรอบศาลายา 5 วัน มีการอบรมก่อนลงพื้นที่',
     'สื่อสารกับผู้สูงอายุได้ดี มีความรับผิดชอบ', 'research_assistant', 'ชุมชนรอบมหาวิทยาลัย',
     'paid', 500, 'บาท/วัน', null, 6, now() + interval '15 days', now() + interval '20 days', now() + interval '9 days',
     'ipsr-research@mahidol.ac.th', 'pending');

  insert into public.applications (job_id, applicant_id, message)
  select id, v_student, 'สนใจมากค่ะ เคยเป็นพิธีกรงานรับน้องคณะมาก่อน'
  from public.jobs where category = 'mc';
end $$;
