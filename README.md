# MU Jobs — เว็บหางานในมหาวิทยาลัยมหิดล

รวมงานอาสาสมัคร, TA, พิธีกร, staff งานอีเวนต์ และผู้ช่วยวิจัย ภายใน **มหาวิทยาลัยมหิดล ศาลายา**
**Next.js 16 (App Router, Server Actions) + Supabase (Postgres, Auth, RLS)**

## ฟีเจอร์
| ผู้ใช้ | ทำอะไรได้ |
|---|---|
| นักศึกษา | สมัครงาน ยกเลิกหรือสมัครใหม่ ติดตามสถานะที่ "ใบสมัครของฉัน" และแก้ไขโปรไฟล์ |
| ผู้ประกาศ | ล็อกอินแล้วเข้า "ประกาศของฉัน" ทันที เห็นเฉพาะงานของตัวเอง ลงประกาศ แก้ไข เปิด/ปิดรับ และกดรับหรือไม่รับผู้สมัคร |
| แอดมิน | ล็อกอินแล้วเข้าหน้าอนุมัติประกาศทันที อนุมัติหรือไม่อนุมัติพร้อมเหตุผล |

หน้าแรกของเว็บคือหน้า login และ**ต้องล็อกอินก่อนใช้งานทุกหน้า** (ฐานข้อมูลก็ไม่ให้ anon อ่านข้อมูลงาน) แต่ละบทบาทเข้าได้เฉพาะหน้าของตัวเอง มีระบบลืมรหัสผ่าน (ส่งลิงก์ทางอีเมล → `/auth/reset` → ตั้งรหัสใหม่ที่ `/reset-password`) (`src/proxy.ts` redirect ตามบทบาท)

## กฎทางธุรกิจ (บังคับใช้ที่ฐานข้อมูล)
อยู่ใน `supabase/migrations/` และใช้ทั้ง RLS และ trigger:
- สมัครสมาชิกได้เฉพาะอีเมล `@student.mahidol.ac.th`, `@mahidol.ac.th`, `@mahidol.edu`
- ผู้ใช้เลือกบทบาทเป็น admin เองไม่ได้ และเปลี่ยนบทบาทของตัวเองไม่ได้
- ประกาศใหม่มีสถานะ `pending` เสมอ ต้องให้แอดมินอนุมัติก่อนจึงจะแสดง
- สมัครงานที่ปิดแล้ว เลยกำหนด หรือเป็นงานของตัวเองไม่ได้ และสมัครซ้ำไม่ได้
- รับคนเกินจำนวน `slots` ไม่ได้ (lock แถวของงานไว้ กันกดพร้อมกัน)
- ผู้ประกาศเห็นเฉพาะงานของตัวเอง และเห็นโปรไฟล์ได้เฉพาะคนที่สมัครงานของตัวเอง
- สมัครงานได้เฉพาะนักศึกษาเท่านั้น

## เริ่มใช้งาน (local)
ต้องมี Node 20+ และ Docker Desktop

```bash
npm install
npm run db:start          # เปิด Supabase local, รัน migration + seed
npx supabase status       # คัดลอก API URL และ Publishable key
cp .env.example .env.local  # แล้วใส่ค่าที่ได้
npm run dev               # http://localhost:3000
```

บัญชีทดสอบ (รหัสผ่าน `password123`):
| อีเมล | บทบาท |
|---|---|
| admin@mahidol.ac.th | แอดมิน |
| staff.ict@mahidol.ac.th | ผู้ประกาศ (อาจารย์) |
| volunteer.club@student.mahidol.ac.th | ผู้ประกาศ (ชมรม) |
| nida.s@student.mahidol.ac.th | นักศึกษา |
| krit.p@student.mahidol.ac.th | นักศึกษา |

## ทดสอบ
```bash
npm run test:db   # ทดสอบ RLS + trigger 50 กรณีบน PGlite (ไม่ต้องใช้ Docker)
npm run lint && npm run build
```

## Deploy
1. สร้างโปรเจกต์บน supabase.com แล้วรัน `npx supabase link` และ `npx supabase db push`
2. Deploy บน Vercel และตั้ง env ตาม `.env.example` (`NEXT_PUBLIC_SITE_URL` = โดเมนจริง)
3. ใน Supabase ไปที่ Auth → URL Configuration ตั้ง Site URL เป็นโดเมนเว็บ แล้วเพิ่ม `https://<โดเมน>/auth/callback` และ `https://<โดเมน>/auth/reset` ใน Redirect URLs
4. ตั้งแอดมิน: `update profiles set role = 'admin' where email = '...';`

## โครงสร้าง
```
src/app/(auth)/     หน้า login / signup (layout แยกเต็มจอ)
src/app/(main)/     หน้าหลังล็อกอิน (jobs, dashboard, admin, me, profile)
src/app/actions/    Server Actions (auth, jobs, applications, profile)
src/lib/            Supabase client, auth helper, query, label ภาษาไทย
src/proxy.ts        refresh session และกันหน้าที่ต้องล็อกอิน
supabase/           migration, seed, test
```

> โปรเจกต์นักศึกษา ไม่ใช่เว็บไซต์ทางการของมหาวิทยาลัยมหิดล
