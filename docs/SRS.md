# KES LMS v1.0 - Software Requirements Specification

## Project Overview
- **Project:** KES LMS v1.0
- **Institute:** K.E.S. Shroff College
- **Type:** Learning Management System (LMS) + PWA + AI Assistant
- **Status:** Requirements Frozen

## User Panels
1. **Admin Panel** - Institute management, academic structure, users, monitoring
2. **Teacher Panel** - Classes, students, assignments, exams, resources
3. **Student Panel** - Courses, lectures, assignments, exams, results

## Core Modules
- Authentication (JWT + RBAC + Refresh Token Rotation)
- Academic Structure (Institute → Department → Year → Semester → Course → Subject → Chapter → Topic → Outcomes)
- Student & Teacher Management
- Batch & Timetable Management
- Lecture Management with Recording
- Attendance System (Multi-factor scoring)
- Examination System (MCQ with security)
- Assignment System
- Notice Board & Notifications
- Discussion & Chat
- AI Academic Assistant
- Analytics & Reports
- Mass Mailer
- PWA Support
- Backup & Security

## Technology Stack
- **Backend:** Node.js, Express, TypeScript, Prisma ORM, PostgreSQL, Redis, BullMQ
- **Frontend:** React, TypeScript, Tailwind CSS, ShadCN UI, Redux Toolkit, RTK Query
- **Deployment:** Bare-metal Debian/Ubuntu, Nginx, PM2, Cloudflare
